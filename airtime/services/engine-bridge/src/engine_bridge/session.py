"""One `claude -p` engine session: the command line, the stream-json reader (tool calls → stages and
events), the video-folder watcher, and how the session ended (ok, usage limit, sign-in, error)."""

import asyncio
import json
import os
import re
import signal
import time
from collections import deque
from collections.abc import Callable
from dataclasses import dataclass, field
from datetime import UTC, datetime
from pathlib import Path

from .accounts import classify_failure
from .util import clip

Emit = Callable[..., None]  # emit(type, data=None, stage=None)

# Tools the session may use without asking (nobody can answer a prompt); everything else that would
# prompt is denied by --permission-prompts none. Deny rules win over allow rules.
ALLOWED_TOOLS = ["Bash", "Read", "Write", "Edit", "MultiEdit", "Glob", "Grep", "WebSearch", "WebFetch",
                 "Skill", "Agent", "Task", "TodoWrite"]
DENIED_TOOLS = [f"Bash(git {c}:*)" for c in ("commit", "push", "reset", "checkout", "switch", "stash", "rebase",
                                              "merge", "branch", "worktree", "clean", "tag", "remote", "config",
                                              "gc", "restore", "am", "cherry-pick", "revert")]


def claude_command(claude_bin: list[str], *, model: str, effort: str, session_id: str, rules: str) -> list[str]:
    """Headless, unattended, with the repository's CLAUDE.md, skills and project settings (never --bare,
    which would disable the subscription's OAuth sign-in). The prompt goes in on stdin."""
    return [*claude_bin, "-p", "--output-format", "stream-json", "--verbose",
            "--model", model, "--effort", effort,
            "--permission-mode", "acceptEdits", "--permission-prompts", "none",
            "--allowedTools", ",".join(ALLOWED_TOOLS), "--disallowedTools", ",".join(DENIED_TOOLS),
            "--setting-sources", "project,local",
            "--session-id", session_id,
            "--append-system-prompt", rules]


# --- stages ----------------------------------------------------------------------------------------
_LOCKSTEP = re.compile(r"\blockstep\s+([a-z][a-z-]*)")
COMMAND_STAGES = {
    **dict.fromkeys(("new", "brief"), "briefing"),
    **dict.fromkeys(("find", "take", "cutout", "look", "media", "sources", "style-check", "tile", "palettes",
                     "styles", "save-style", "fonts", "icons"), "media"),
    **dict.fromkeys(("voice", "check-voice", "words", "captions", "pacing"), "voicing"),
    **dict.fromkeys(("lint", "still", "sheet", "preview", "filmstrip", "transitions"), "scenes"),
    **dict.fromkeys(("build", "render", "assemble", "audio", "meta", "direction", "scan", "srt"), "rendering"),
    **dict.fromkeys(("validate", "report", "share", "docs"), "qa"),
}
PATH_STAGES = [
    (re.compile(r"handoff\.json$"), "packaging"),
    (re.compile(r"docs/(creative_brief|sources)\.md$"), "briefing"),
    (re.compile(r"(^|/)media/|style\.json$"), "media"),
    (re.compile(r"script\.py$"), "scripting"),
    (re.compile(r"caption_phrases\.json$"), "voicing"),
    (re.compile(r"(^|/)scenes/|components\.js$|storyboard\.py$"), "scenes"),
    (re.compile(r"docs/report_notes\.md$"), "qa"),
]
EDIT_TOOLS = ("Write", "Edit", "MultiEdit", "NotebookEdit")


def stage_for_tool(name: str, inp: dict, current: str | None) -> str | None:
    """The stage a tool call shows the session is in (None: no change)."""
    if name == "Bash":
        stages = [COMMAND_STAGES[c] for c in _LOCKSTEP.findall(str(inp.get("command", ""))) if c in COMMAND_STAGES]
        return stages[-1] if stages else None
    if name in EDIT_TOOLS:
        path = str(inp.get("file_path") or inp.get("notebook_path") or "")
        return next((st for rx, st in PATH_STAGES if rx.search(path)), None)
    if name in ("WebSearch", "WebFetch") and current is None:
        return "briefing"
    return None


def tool_summary(name: str, inp: dict) -> str:
    for key in ("command", "file_path", "pattern", "query", "url", "skill", "description", "prompt"):
        if inp.get(key):
            return clip(str(inp[key]), 300)
    return ""


# --- the stream ------------------------------------------------------------------------------------
@dataclass
class SessionResult:
    outcome: str  # ok | rate_limited | auth_failed | error | timeout | stopped
    message: str | None = None
    resets_at: datetime | None = None
    session_id: str | None = None
    model: str | None = None
    turns: int | None = None
    duration_ms: int | None = None
    usage: dict = field(default_factory=dict)
    exit_code: int | None = None


class StreamReader:
    """Turns stream-json lines into job events and remembers what the session reported."""

    USAGE_KEYS = ("input_tokens", "output_tokens", "cache_read_input_tokens", "cache_creation_input_tokens")

    def __init__(self, emit: Emit, set_stage: Callable[[str, dict], None], get_stage: Callable[[], str | None]):
        self.emit, self.set_stage, self.get_stage = emit, set_stage, get_stage
        self.session_id = self.model = self.result_text = self.api_error = None
        self.result: dict | None = None
        self.texts: deque[str] = deque(maxlen=5)
        self._msg_usage: dict[str, dict] = {}
        self.stop = False  # a usage limit or sign-in failure was seen: no point going on
        self.rejected_until: datetime | None = None  # from a rejected rate_limit_event

    def feed(self, line: str) -> None:
        try:
            msg = json.loads(line)
        except ValueError:
            return
        kind = msg.get("type")
        if kind == "system" and msg.get("subtype") == "init":
            self.session_id, self.model = msg.get("session_id"), msg.get("model")
            self.emit("log", {"message": "session started", "session_id": self.session_id, "model": self.model,
                              "tools": len(msg.get("tools") or []), "skills": msg.get("skills")})
        elif kind == "assistant":
            self._assistant(msg)
        elif kind == "rate_limit_event":
            # Claude Code reports the subscription's limits here; `rejected` means this account is out
            # until `resetsAt` (epoch seconds), the same signal brain acts on.
            info = msg.get("rate_limit_info") or {}
            if info.get("status") == "rejected":
                resets = info.get("resetsAt")
                if isinstance(resets, int | float):
                    self.rejected_until = datetime.fromtimestamp(resets, UTC)
                self.api_error = self.api_error or "rate_limit"
                self.stop = True
        elif kind == "result":
            self.result = msg
            self.result_text = msg.get("result") if isinstance(msg.get("result"), str) else None
            self.session_id = msg.get("session_id") or self.session_id
            if msg.get("permission_denials"):
                self.emit("log", {"message": "permission denials",
                                  "denials": [clip(json.dumps(d), 300) for d in msg["permission_denials"][:10]]})

    def _assistant(self, msg: dict) -> None:
        m = msg.get("message") or {}
        if msg.get("error"):
            self.api_error = msg["error"]
            if self.api_error in ("rate_limit", "authentication_failed"):
                self.stop = True
        if m.get("id") and isinstance(m.get("usage"), dict):
            self._msg_usage[m["id"]] = m["usage"]
        for block in m.get("content") or []:
            if block.get("type") == "text" and block.get("text", "").strip():
                self.texts.append(block["text"])
                self.emit("agent.message", {"text": clip(block["text"], 4000)})
            elif block.get("type") == "tool_use":
                name, inp = block.get("name", "?"), block.get("input") or {}
                self.emit("agent.tool", {"tool": name, "id": block.get("id"), "summary": tool_summary(name, inp)})
                stage = stage_for_tool(name, inp, self.get_stage())
                if stage and stage != self.get_stage():
                    self.set_stage(stage, {"tool": name, "summary": tool_summary(name, inp)})

    def turns(self) -> int:
        """Model turns so far (one per assistant message id), before the final result reports them."""
        return len(self._msg_usage)

    def usage(self) -> dict:
        u = (self.result or {}).get("usage")
        if isinstance(u, dict) and u:
            return {k: int(u.get(k) or 0) for k in self.USAGE_KEYS}
        return {k: sum(int(x.get(k) or 0) for x in self._msg_usage.values()) for k in self.USAGE_KEYS}

    def finish(self, exit_code: int | None, stderr: str) -> SessionResult:
        r = self.result or {}
        errored = self.result is None or bool(r.get("is_error")) or r.get("subtype") not in (None, "success")
        texts = [self.result_text or "", *list(self.texts)[-2:], stderr[-4000:]]
        status = r.get("api_error_status")  # the HTTP status of a failed API call
        api_error = self.api_error or {429: "rate_limit", 401: "authentication_failed"}.get(status)
        outcome, resets_at = classify_failure(texts, errored, api_error)
        if outcome == "rate_limited" and self.rejected_until:
            resets_at = self.rejected_until
        if outcome == "error" and not errored and exit_code == 0:
            outcome = "ok"
        message = self.result_text or (self.texts[-1] if self.texts else None) or stderr.strip()[-1000:] or None
        return SessionResult(outcome=outcome, message=clip(message, 2000), resets_at=resets_at,
                             session_id=self.session_id, model=self.model, turns=r.get("num_turns"),
                             duration_ms=r.get("duration_ms"), usage=self.usage(), exit_code=exit_code)


# --- the process -----------------------------------------------------------------------------------
async def terminate(proc: asyncio.subprocess.Process, grace: float = 10) -> None:
    """SIGTERM the session's process group (claude and every command it started, even when claude itself
    has already exited), then SIGKILL whatever is left of it."""
    try:
        os.killpg(proc.pid, signal.SIGTERM)
    except ProcessLookupError:
        return  # nothing is left in the group
    try:
        await asyncio.wait_for(proc.wait(), grace)
    except TimeoutError:
        pass
    await asyncio.sleep(1)  # the rest of the group gets a moment to exit on SIGTERM
    try:
        os.killpg(proc.pid, signal.SIGKILL)
    except ProcessLookupError:
        pass
    if proc.returncode is None:
        await proc.wait()


def kill_strays(root: Path) -> int:
    """Kill processes still running inside a worktree after its session ended (a preview server, a
    background render); also used after a restart."""
    root_s, n = str(root.resolve()), 0
    for p in Path("/proc").iterdir():
        if not p.name.isdigit() or int(p.name) == os.getpid():
            continue
        try:
            cwd = os.readlink(p / "cwd")
        except OSError:
            continue
        if cwd == root_s or cwd.startswith(root_s + "/"):
            try:
                os.kill(int(p.name), signal.SIGTERM)
                n += 1
            except OSError:
                pass
    return n


async def run_session(cmd: list[str], *, cwd: Path, env: dict, prompt: str, transcript: Path,
                      reader: StreamReader, timeout_s: float, on_start: Callable[[int], None] | None = None,
                      watcher: "Watcher | None" = None) -> SessionResult:
    transcript.parent.mkdir(parents=True, exist_ok=True)
    proc = await asyncio.create_subprocess_exec(
        *cmd, cwd=cwd, env=env, stdin=asyncio.subprocess.PIPE, stdout=asyncio.subprocess.PIPE,
        stderr=asyncio.subprocess.PIPE, start_new_session=True, limit=64 * 1024 * 1024)
    if on_start:
        on_start(proc.pid)
    err_tail: deque[str] = deque(maxlen=200)

    async def feed_stdin() -> None:
        try:
            proc.stdin.write(prompt.encode())
            await proc.stdin.drain()
            proc.stdin.close()
        except (BrokenPipeError, ConnectionResetError):
            pass

    async def read_err() -> None:
        async for raw in proc.stderr:
            err_tail.append(raw.decode("utf-8", "replace"))

    async def read_out() -> None:
        with transcript.open("ab") as f:
            async for raw in proc.stdout:
                f.write(raw)
                f.flush()
                reader.feed(raw.decode("utf-8", "replace"))
                if reader.stop:
                    await terminate(proc, grace=5)
                    return

    async def watch() -> None:
        while watcher:
            await asyncio.sleep(2)
            watcher.poll()

    timed_out = False
    watch_task = asyncio.create_task(watch())
    t0 = time.monotonic()
    try:
        try:
            await asyncio.wait_for(asyncio.gather(feed_stdin(), read_out(), read_err()), timeout_s)
        except TimeoutError:
            timed_out = True
        else:
            try:
                await asyncio.wait_for(proc.wait(), 30)
            except TimeoutError:
                pass
    finally:
        watch_task.cancel()
        await terminate(proc)
        if watcher:
            watcher.poll()
    res = reader.finish(proc.returncode, "".join(err_tail))
    if res.duration_ms is None:
        res.duration_ms = int((time.monotonic() - t0) * 1000)
    if timed_out:
        res.outcome, res.message = "timeout", f"the session ran out of time ({timeout_s / 60:.0f} min)"
    return res


# --- the video folder ------------------------------------------------------------------------------
class Watcher:
    """Polls videos/<slug>/ and streams what changed (outside the bulky out/ and audio/ folders)."""

    SKIP = ("out", "audio", "__pycache__", ".cache")

    def __init__(self, video_dir: Path, emit: Emit, qa_from: Callable[[dict], dict]):
        self.dir, self.emit, self.qa_from = video_dir, emit, qa_from
        self.seen = self.scan()  # a revision starts from what is already there

    def scan(self) -> dict[str, tuple[int, int]]:
        found: dict[str, tuple[int, int]] = {}
        if not self.dir.is_dir():
            return found
        for root, dirs, files in os.walk(self.dir):
            rel_root = os.path.relpath(root, self.dir)
            if rel_root == ".":
                dirs[:] = [d for d in dirs if d not in self.SKIP]
            dirs[:] = [d for d in dirs if d != "__pycache__"]
            for name in files:
                p = os.path.join(root, name)
                try:
                    st = os.stat(p)
                except OSError:
                    continue
                found[os.path.normpath(os.path.join(rel_root, name))] = (st.st_mtime_ns, st.st_size)
        return found

    def poll(self) -> None:
        cur = self.scan()
        for rel in sorted(set(cur) | set(self.seen)):
            if cur.get(rel) == self.seen.get(rel) or rel.endswith((".tmp", ".part", "~")):
                continue
            change = "deleted" if rel not in cur else "created" if rel not in self.seen else "modified"
            self.emit("file.changed", {"path": rel, "change": change, "size": cur.get(rel, (0, 0))[1]})
            if change != "deleted":
                self._specific(rel)
        self.seen = cur

    def _specific(self, rel: str) -> None:
        if rel == "script.py":
            self.emit("script.updated", {"path": rel, "content": _head(self.dir / rel)}, stage="scripting")
        elif rel == "components.js" or (rel.startswith("scenes/") and rel.endswith(".js")):
            text = _head(self.dir / rel) or ""
            names = re.findall(_JS_NAME, text, re.M)
            self.emit("components.updated", {"path": rel, "names": names[:50], "content": text})
        elif rel == "data/validation.json":
            try:
                self.emit("qa.result", self.qa_from(json.loads((self.dir / rel).read_text())))
            except (OSError, ValueError):
                pass
        elif rel.startswith("dist/") and rel.endswith((".mp4", ".srt", "contact_sheet.jpg")):
            self.emit("artifact.created", {"path": rel, "where": "worktree"})


_JS_NAME = r"^\s*(?:export\s+)?(?:async\s+)?(?:function\s*\*?\s*|class\s+|const\s+)([A-Za-z_$][\w$]*)"


def _head(path: Path, n: int = 20000) -> str | None:
    try:
        return clip(path.read_text(encoding="utf-8", errors="replace"), n)
    except OSError:
        return None
