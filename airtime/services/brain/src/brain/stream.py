"""Parse `claude -p --output-format stream-json --verbose`: one JSON event per line.

The events that matter: `system/init` (session, model, tools), `assistant` (text, tool calls,
`error` on API failures), `rate_limit_event` (`status: rejected` with `resetsAt`) and the final
`result` (`subtype`, `is_error`, `result`, `structured_output`, `usage`, `num_turns`).
"""

import json
import re
from dataclasses import dataclass, field
from datetime import UTC, datetime

from .store import USAGE_KEYS

_FENCE = re.compile(r"^```(?:json)?\s*|\s*```$")


def extract_json(text: str | None):
    """A JSON object from text, tolerating code fences and prose around it."""
    if not text:
        return None
    text = _FENCE.sub("", text.strip())
    start, end = text.find("{"), text.rfind("}")
    if start == -1 or end <= start:
        return None
    try:
        value = json.loads(text[start : end + 1])
    except ValueError:
        return None
    return value if isinstance(value, dict) else None


@dataclass
class StreamParser:
    session_id: str | None = None
    model: str | None = None
    init: dict | None = None
    result: dict | None = None
    structured: object = None
    tool_output: object = None
    texts: list[str] = field(default_factory=list)
    error_texts: list[str] = field(default_factory=list)
    api_error: str | None = None  # assistant.error: rate_limit | authentication_failed | ...
    rejected_until: datetime | None = None
    events: int = 0
    _usage: dict = field(default_factory=dict)

    def feed(self, line: str) -> None:
        line = line.strip()
        if not line:
            return
        try:
            ev = json.loads(line)
        except ValueError:
            self.error_texts.append(line[:2000])  # plain text on stdout is an error message
            return
        if not isinstance(ev, dict):
            return
        self.events += 1
        kind = ev.get("type")
        if kind == "system" and ev.get("subtype") == "init":
            self.session_id = ev.get("session_id") or self.session_id
            self.model = ev.get("model")
            self.init = {k: ev.get(k) for k in ("model", "tools", "mcp_servers", "permissionMode")}
        elif kind == "assistant":
            self._assistant(ev)
        elif kind == "rate_limit_event":
            info = ev.get("rate_limit_info") or {}
            if info.get("status") == "rejected":
                resets = info.get("resetsAt")
                self.rejected_until = (
                    datetime.fromtimestamp(resets, UTC) if isinstance(resets, int | float) else None
                )
                self.api_error = self.api_error or "rate_limit"
        elif kind == "result":
            self.result = ev
            self.session_id = ev.get("session_id") or self.session_id
            if ev.get("structured_output") is not None:
                self.structured = ev["structured_output"]

    def _assistant(self, ev: dict) -> None:
        msg = ev.get("message") or {}
        text = []
        for block in msg.get("content") or []:
            if not isinstance(block, dict):
                continue
            if block.get("type") == "text":
                text.append(block.get("text") or "")
            elif block.get("type") == "tool_use":
                name = (block.get("name") or "").lower().replace("_", "")
                if name == "structuredoutput":
                    self.tool_output = block.get("input")
        self.texts.extend(text)
        if msg.get("id") and isinstance(msg.get("usage"), dict):
            self._usage[msg["id"]] = msg["usage"]  # repeated per content block: keep the last
        if ev.get("error"):
            self.api_error = str(ev["error"])
            self.error_texts.extend(text)

    # --- results ------------------------------------------------------------------------------

    @property
    def succeeded(self) -> bool:
        r = self.result or {}
        return r.get("subtype") == "success" and not r.get("is_error")

    @property
    def subtype(self) -> str | None:
        return (self.result or {}).get("subtype")

    def output(self):
        for value in (self.structured, self.tool_output):
            if isinstance(value, dict):
                return value
            if isinstance(value, str):  # some versions serialise it
                parsed = extract_json(value)
                if parsed is not None:
                    return parsed
        if self.succeeded:
            return extract_json((self.result or {}).get("result"))
        return None

    def usage(self) -> dict:
        source = (self.result or {}).get("usage")
        items = [source] if isinstance(source, dict) else list(self._usage.values())
        return {k: sum(int(u.get(k) or 0) for u in items) for k in USAGE_KEYS}

    def failure_text(self, stderr: str = "") -> str:
        """What to search for a limit or sign-in message when the run did not succeed."""
        parts = list(self.error_texts)
        r = self.result or {}
        if r.get("is_error") or (r and r.get("subtype") != "success"):
            parts.append(str(r.get("result") or ""))
            parts.extend(str(e) for e in r.get("errors") or [])
        parts.append(stderr)
        return "\n".join(p for p in parts if p)
