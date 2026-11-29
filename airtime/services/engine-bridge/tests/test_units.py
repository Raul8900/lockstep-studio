"""Small pure pieces: limit messages, the child environment, the local pool, stages, the stream reader,
the command line, and the handoff helpers."""

import asyncio
import json
from datetime import UTC, datetime
from pathlib import Path

import pytest

from engine_bridge.accounts import (
    AccountPool,
    Lease,
    NoAccount,
    child_env,
    classify_failure,
    local_config_dirs,
    parse_reset,
)
from engine_bridge.handoff import credits_text, script_lines, sources_from_md
from engine_bridge.session import StreamReader, Watcher, claude_command, stage_for_tool
from engine_bridge.settings import Settings

REF = datetime(2026, 11, 29, 12, 0, tzinfo=UTC)  # 17:30 in Asia/Kolkata


def test_parse_reset():
    assert parse_reset("Claude AI usage limit reached|1764432000", REF) == datetime(2025, 11, 29, 16, 0, tzinfo=UTC)
    # the next 2:10am in Kolkata after 17:30 there is tomorrow, 20:40 UTC today
    t = parse_reset("You've hit your 5-hour limit · resets 2:10am (Asia/Kolkata)", REF)
    assert t == datetime(2026, 11, 29, 20, 40, tzinfo=UTC)
    assert parse_reset("resets 6pm (UTC)", REF) == datetime(2026, 11, 29, 18, 0, tzinfo=UTC)
    assert parse_reset("something else", REF) is None


def test_classify_failure():
    assert classify_failure(["You've hit your limit · resets 3am (UTC)"], errored=True)[0] == "rate_limited"
    # a finished session may quote a limit message (a video about rate limits): not a limit
    assert classify_failure(["You've hit your limit · resets 3am (UTC)"], errored=False)[0] == "error"
    assert classify_failure(["HTTP 429 Too Many Requests"], errored=True)[0] == "rate_limited"
    assert classify_failure(["the rate_limit section of the docs"], errored=False)[0] == "error"
    assert classify_failure(["Invalid API key · Please run /login"], errored=True)[0] == "auth_failed"
    assert classify_failure([""], errored=True, api_error="rate_limit")[0] == "rate_limited"
    assert classify_failure(["done"], errored=False)[0] == "error"  # the caller turns this into ok


def test_child_env():
    base = {"PATH": "/bin", "HOME": "/h", "ANTHROPIC_API_KEY": "k", "ANTHROPIC_BASE_URL": "u", "CLAUDECODE": "1",
            "CLAUDE_CONFIG_DIR": "/old", "CLAUDE_CODE_ENTRYPOINT": "cli", "CLAUDE_AGENT_SDK_VERSION": "1",
            "ANTHROPIC_AUTH_TOKEN": "t"}
    env = child_env(base, Lease("second", "/h/.claude-second", set_env={"CLAUDE_CONFIG_DIR": "/h/.claude-second"}))
    assert env["CLAUDE_CONFIG_DIR"] == "/h/.claude-second" and env["PATH"] == "/bin"
    assert not {"ANTHROPIC_API_KEY", "ANTHROPIC_BASE_URL", "ANTHROPIC_AUTH_TOKEN", "CLAUDECODE",
                "CLAUDE_CODE_ENTRYPOINT", "CLAUDE_AGENT_SDK_VERSION"} & set(env)
    env = child_env(base, Lease("main", "/h/.claude", unset_env=["CLAUDE_CONFIG_DIR"]))
    assert "CLAUDE_CONFIG_DIR" not in env  # the default ~/.claude: left unset
    assert int(env["BASH_MAX_TIMEOUT_MS"]) >= 30 * 60_000


def test_local_pool(tmp_path, monkeypatch):
    home = tmp_path / "home"
    for name, login in ((".claude", ".credentials.json"), (".claude-second", None), (".claude-third", ".claude.json")):
        (home / name).mkdir(parents=True)
        if login:
            (home / name / login).write_text("{}")
    monkeypatch.setenv("HOME", str(home))
    assert [p.name for p in local_config_dirs("")] == [".claude", ".claude-third"]
    s = Settings(AIRTIME_DATA_DIR=tmp_path, BRAIN_URL="http://127.0.0.1:9", AIRTIME_CLAUDE_CONFIG_DIRS="")
    pool = AccountPool(s)

    async def go():
        a = await pool.lease("t", [])
        assert (a.account_id, a.set_env, a.unset_env) == ("main", {}, ["CLAUDE_CONFIG_DIR"])
        await pool.release(a, "rate_limited", resets_at=datetime(2099, 1, 1, tzinfo=UTC))
        b = await pool.lease("t", [])
        assert b.account_id == "third" and b.set_env == {"CLAUDE_CONFIG_DIR": str(home / ".claude-third")}
        with pytest.raises(NoAccount) as e:
            await pool.lease("t", ["third"])
        assert e.value.retry_at == datetime(2099, 1, 1, tzinfo=UTC)
        await pool.aclose()

    asyncio.run(go())


def test_command_line():
    cmd = claude_command(["claude"], model="claude-opus-5-5", effort="max", session_id="s", rules="R")
    assert cmd[:5] == ["claude", "-p", "--output-format", "stream-json", "--verbose"]
    assert "--bare" not in cmd and "--dangerously-skip-permissions" not in cmd
    assert cmd[cmd.index("--permission-prompts") + 1] == "none"
    assert cmd[cmd.index("--setting-sources") + 1] == "project,local"
    assert "Bash(git push:*)" in cmd[cmd.index("--disallowedTools") + 1]


@pytest.mark.parametrize("tool,inp,stage", [
    ("Bash", {"command": "bin/lockstep new voyager \"Voyager\""}, "briefing"),
    ("Bash", {"command": "bin/lockstep find v photo earth && bin/lockstep take v last 1"}, "media"),
    ("Bash", {"command": "bin/lockstep voice v"}, "voicing"),
    ("Bash", {"command": "bin/lockstep build v --preset veryfast"}, "rendering"),
    ("Bash", {"command": "bin/lockstep validate v"}, "qa"),
    ("Bash", {"command": "ls videos"}, None),
    ("Write", {"file_path": "/w/videos/v/script.py"}, "scripting"),
    ("Edit", {"file_path": "/w/videos/v/scenes/s01.js"}, "scenes"),
    ("Write", {"file_path": "/w/videos/v/docs/creative_brief.md"}, "briefing"),
    ("Write", {"file_path": "/w/videos/v/handoff.json"}, "packaging"),
    ("Read", {"file_path": "/w/videos/v/script.py"}, None),
])
def test_stage_for_tool(tool, inp, stage):
    assert stage_for_tool(tool, inp, "media") == stage


def test_stream_reader_limit():
    seen, stages = [], []
    r = StreamReader(lambda t, d=None, stage=None: seen.append(t), lambda st, why: stages.append(st), lambda: None)
    for msg in (
        {"type": "system", "subtype": "init", "session_id": "abc", "model": "claude-opus-5-5"},
        {"type": "assistant", "message": {"id": "m1", "usage": {"input_tokens": 5, "output_tokens": 7},
                                          "content": [{"type": "tool_use", "name": "Bash", "id": "t",
                                                       "input": {"command": "bin/lockstep voice v"}}]}},
        {"type": "assistant", "error": "rate_limit", "message": {"id": "m2", "content": [
            {"type": "text", "text": "You've hit your 5-hour limit · resets 2:10am (Asia/Kolkata)"}]}},
    ):
        r.feed(json.dumps(msg))
    r.feed("not json")
    assert r.stop and stages == ["voicing"] and seen.count("agent.tool") == 1
    res = r.finish(1, "")
    assert res.outcome == "rate_limited" and res.resets_at and res.session_id == "abc"
    assert res.usage["output_tokens"] == 7



def test_stream_reader_rate_limit_event_and_http_status():
    """Claude Code's own signals, as brain reads them: a rejected rate_limit_event (with resetsAt)
    and the result's api_error_status."""
    r = StreamReader(lambda *a, **k: None, lambda *a: None, lambda: None)
    r.feed(json.dumps({"type": "rate_limit_event", "rate_limit_info": {"status": "allowed_warning"}}))
    assert not r.stop
    r.feed(json.dumps({"type": "rate_limit_event",
                       "rate_limit_info": {"status": "rejected", "resetsAt": 1796000000}}))
    assert r.stop
    r.feed(json.dumps({"type": "result", "subtype": "success", "is_error": True, "result": "limit"}))
    res = r.finish(1, "")
    assert res.outcome == "rate_limited" and int(res.resets_at.timestamp()) == 1796000000

    r = StreamReader(lambda *a, **k: None, lambda *a: None, lambda: None)
    r.feed(json.dumps({"type": "result", "subtype": "success", "is_error": True,
                       "api_error_status": 401, "result": "Failed to authenticate"}))
    assert r.finish(1, "").outcome == "auth_failed"

def test_watcher(tmp_path):
    v = tmp_path / "videos/v"
    (v / "data").mkdir(parents=True)
    got = []
    w = Watcher(v, lambda t, d=None, stage=None: got.append((t, d)), lambda d: {"passed": True})
    (v / "script.py").write_text("BEATS = []\n")
    (v / "components.js").write_text("export function Wave(ctx) {}\nclass Bridge {}\n")
    (v / "data/validation.json").write_text("{}")
    (v / "out").mkdir()
    (v / "out/frame.png").write_text("x")  # bulky folders are ignored
    w.poll()
    kinds = [t for t, _ in got]
    assert kinds.count("file.changed") == 3 and "script.updated" in kinds and "qa.result" in kinds
    comp = next(d for t, d in got if t == "components.updated")
    assert comp["names"] == ["Wave", "Bridge"]
    got.clear()
    w.poll()
    assert got == []


def test_handoff_helpers():
    words = [{"w": "One", "t0": 0.1, "t1": 0.3, "beat": "hook", "take": 0},
             {"w": "two.", "t0": 0.3, "t1": 0.6, "beat": "hook", "take": 0},
             {"w": "Three", "t0": 1.0, "t1": 1.4, "beat": "idea", "take": 0}]
    assert [(ln["beat"], ln["text"]) for ln in script_lines(words)] == [("hook", "One two."), ("idea", "Three")]
    md = ("# Media credits\n\nPaste the lines marked *credit required* into the video's description.\n\n"
          "- **a**: “A” by X, Public domain, https://a\n"
          "- **song**: “Song” by Kevin MacLeod, CC BY 4.0, https://incompetech.com — *credit required*\n")
    assert credits_text(md) == "“Song” by Kevin MacLeod, CC BY 4.0, https://incompetech.com"
    src = ("| Claim | Source |\n|---|---|\n| It fell | NASA — https://nasa.gov/x. |\n| No url | a book |\n"
           "- Drag rises with solar activity: https://swpc.noaa.gov/drag\n")
    assert sources_from_md(src) == [{"claim": "It fell", "url": "https://nasa.gov/x"},
                                    {"claim": "Drag rises with solar activity", "url": "https://swpc.noaa.gov/drag"}]


def test_stale_validation_is_not_a_pass(tmp_path):
    import os
    import time

    from engine_bridge.fake_claude import Project
    from engine_bridge.handoff import build_handoff

    p = Project(tmp_path, "v", {"topic": "t", "language": "en"})
    for step in (p.new, p.docs, p.style, p.script, p.voice, lambda: p.build(0)):
        step()
    t0 = time.time() - 60

    def handoff(n):
        return build_handoff(job_id="job_x", revision=n, slug="v", worktree=tmp_path, brief={"topic": "t"},
                             engine={"ref": "engine", "commit": "c"}, started_at=t0, out_dir=tmp_path / f"rev-{n}",
                             build_seconds=None)

    h = handoff(0)
    assert h["qa"]["passed"] and h["status"] == "completed"
    mp4 = Path(h["video"]["path"]).name and next((tmp_path / "videos/v/dist").glob("*_vertical.mp4"))
    later = time.time() + 5
    os.utime(mp4, (later, later))  # re-assembled after the last validation
    h = handoff(1)
    assert not h["qa"]["passed"] and h["status"] == "unfinished"
    assert any("older than this cut" in i for i in h["qa"]["issues"])


def test_slugify_folds_accents():
    from engine_bridge.util import slugify

    assert slugify("Super El Niño 2026: the Pacific just sloshed east") == "super-el-nino-2026-the-pacific-just"
    assert slugify("日本語だけ") == "video"


def test_stream_reader_live_turns_and_usage():
    r = StreamReader(lambda *a, **k: None, lambda *a: None, lambda: None)
    for i in (1, 1, 2):  # two events of message 1 (streamed blocks), one of message 2
        r.feed(json.dumps({"type": "assistant", "message": {"id": f"m{i}", "usage": {"input_tokens": 10 * i,
                                                                                    "output_tokens": i},
                                                            "content": []}}))
    assert r.turns() == 2
    assert r.usage()["input_tokens"] == 30 and r.usage()["output_tokens"] == 3
