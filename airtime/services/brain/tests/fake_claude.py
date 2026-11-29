"""A stand-in for the Claude Code CLI, installed as `claude` on PATH by conftest.py.

Its state lives in $FAKECLAUDE_DIR:
- accounts.json  {"default" | "<CLAUDE_CONFIG_DIR>": <what `claude auth status --json` prints>}
- plan.json      [step, ...]: one step is consumed by every `claude -p` call (default: ok)
- calls.jsonl    one record per `claude -p` call: args, account, env names, the stdin message

A step is {"kind": "ok" | "limit" | "auth" | "crash" | "sleep", ...}:
- ok:    {"output": {...}, "via": "result" | "tool" | "text"} — how the structured output appears
- limit: {"message": "You've hit your 5-hour limit · resets 4:30am (Asia/Kolkata)"}
- auth:  an expired login; crash: plain stderr and exit 1; sleep: {"seconds": 5}
"""

import json
import os
import sys
import time
from pathlib import Path

STATE = Path(os.environ["FAKECLAUDE_DIR"])
ACCOUNT = os.environ.get("CLAUDE_CONFIG_DIR") or "default"
USAGE = {
    "input_tokens": 40,
    "output_tokens": 300,
    "cache_read_input_tokens": 9000,
    "cache_creation_input_tokens": 1200,
}


def emit(event: dict) -> None:
    print(json.dumps(event, ensure_ascii=False), flush=True)


def load(name: str, default):
    path = STATE / name
    return json.loads(path.read_text()) if path.exists() else default


def main() -> int:
    args = sys.argv[1:]
    if args[:2] == ["auth", "status"]:
        print(
            json.dumps(
                load("accounts.json", {}).get(ACCOUNT, {"loggedIn": False, "authMethod": "none"})
            )
        )
        return 0
    lines = [line for line in sys.stdin.read().splitlines() if line.strip()]
    record = {
        "args": args,
        "account": ACCOUNT,
        "env": sorted(k for k in os.environ if k.startswith(("CLAUDE", "ANTHROPIC"))),
        "cwd_files": sorted(os.listdir(".")),
        "message": json.loads(lines[0]) if lines else None,
    }
    with (STATE / "calls.jsonl").open("a") as f:
        f.write(json.dumps(record, ensure_ascii=False) + "\n")
    plan = load("plan.json", [])
    step = plan.pop(0) if plan else {"kind": "ok"}
    (STATE / "plan.json").write_text(json.dumps(plan))

    kind = step["kind"]
    emit(
        {
            "type": "system",
            "subtype": "init",
            "session_id": "sess-1",
            "model": "claude-opus-5-5",
            "tools": [],
            "permissionMode": "dontAsk",
        }
    )
    if kind == "sleep":
        time.sleep(step.get("seconds", 5))
        return 0
    if kind == "apierror":  # the API failed (overloaded): no answer, not a limit
        emit(
            {
                "type": "result",
                "subtype": "success",
                "is_error": True,
                "result": "API Error: 529 Overloaded",
                "session_id": "sess-1",
            }
        )
        return 1
    if kind == "crash":
        print(step.get("message", "Error: something broke"), file=sys.stderr)
        return 1
    if kind in ("limit", "auth"):
        text = step.get("message") or (
            "You've hit your 5-hour limit · resets 4:30am (Asia/Kolkata)"
            if kind == "limit"
            else "Invalid API key · Please run /login"
        )
        error = "rate_limit" if kind == "limit" else "authentication_failed"
        emit(
            {
                "type": "assistant",
                "error": error,
                "message": {
                    "id": "msg-err",
                    "role": "assistant",
                    "content": [{"type": "text", "text": text}],
                },
            }
        )
        emit(
            {
                "type": "result",
                "subtype": "success",
                "is_error": True,
                "result": text,
                "session_id": "sess-1",
                "num_turns": 1,
                "usage": dict.fromkeys(USAGE, 0),
            }
        )
        return 1
    output = step.get("output", {})
    via = step.get("via", "result")
    content = (
        [{"type": "text", "text": json.dumps(output)}]
        if via == "text"
        else [{"type": "tool_use", "id": "tu-1", "name": "StructuredOutput", "input": output}]
    )
    emit(
        {
            "type": "assistant",
            "message": {"id": "msg-1", "role": "assistant", "content": content, "usage": USAGE},
        }
    )
    result = {
        "type": "result",
        "subtype": "success",
        "is_error": False,
        "num_turns": 2,
        "result": json.dumps(output) if via == "text" else "",
        "session_id": "sess-1",
        "usage": USAGE,
    }
    if via == "result":
        result["structured_output"] = output
    emit(result)
    return 0


if __name__ == "__main__":
    sys.exit(main())
