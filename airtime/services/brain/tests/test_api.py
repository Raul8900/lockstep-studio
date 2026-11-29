import base64
import io
import json
from datetime import timedelta

from fastapi.testclient import TestClient
from jsonschema import Draft202012Validator
from PIL import Image

from brain import fake as canned
from brain import limits
from brain.app import create_app
from brain.util import parse_iso, utcnow

from .conftest import HERE

CONTRACTS = HERE.parents[2] / "contracts"
TRANSLATE = {
    "source_language": "en",
    "languages": ["hi", "es"],
    "lines": [{"i": 0, "text": "This bridge danced."}, {"i": 1, "text": "Then it fell."}],
    "context": {"topic": "Tacoma Narrows", "title": "The bridge that danced"},
}
GOOD = {
    "translations": [
        {
            "language": "hi",
            "lines": [{"i": 0, "text": "यह पुल नाचा।"}, {"i": 1, "text": "फिर गिर गया।"}],
        },
        {
            "language": "es",
            "lines": [{"i": 0, "text": "Este puente bailó."}, {"i": 1, "text": "Luego cayó."}],
        },
    ]
}
LIMIT = "You've hit your 5-hour limit · resets 4:30am (Asia/Kolkata)"


def run(client, role="translator", inp=None, **extra):
    r = client.post("/v1/runs", json={"role": role, "input": inp or TRANSLATE, **extra})
    assert r.status_code in (200, 202), r.text
    return r.json()


def test_translator_run_succeeds_with_the_right_flags_and_a_clean_env(client, fake, monkeypatch):
    monkeypatch.setenv("CLAUDECODE", "1")
    monkeypatch.setenv("CLAUDE_CODE_ENTRYPOINT", "cli")
    monkeypatch.setenv("ANTHROPIC_API_KEY", "sk-test")
    fake.plan({"kind": "ok", "output": GOOD})
    body = run(client)
    assert body["state"] == "succeeded", body["error"]
    assert body["output"] == GOOD and body["account_id"] == "main"
    assert body["usage"]["output_tokens"] == 300 and body["num_turns"] == 2
    call = fake.calls()[0]
    args = call["args"]
    assert "--bare" not in args and args[args.index("--tools") + 1] == ""
    assert args[args.index("--setting-sources") + 1] == ""
    assert args[args.index("--model") + 1] == "claude-opus-5-5"
    for flag in (
        "--json-schema",
        "--exclude-dynamic-system-prompt-sections",
        "--append-system-prompt-file",
        "--no-session-persistence",
    ):
        assert flag in args
    assert call["env"] == [] and call["account"] == "default"
    assert "This bridge danced." in call["message"]["message"]["content"][0]["text"]
    usage = client.get("/v1/usage").json()
    assert usage["by_role"]["translator"]["output_tokens"] == 300


def test_invalid_output_gets_one_repair(client, fake):
    half = {"translations": GOOD["translations"][:1]}  # es missing
    fake.plan(
        {"kind": "ok", "output": {"wrong": True}},
        {"kind": "ok", "output": half},
        {"kind": "ok", "output": GOOD},
    )
    body = run(client)
    assert body["state"] == "failed" and body["error"]["code"] == "invalid_output"
    fake.plan({"kind": "ok", "output": half}, {"kind": "ok", "output": GOOD, "via": "text"})
    body = run(client, inp={**TRANSLATE, "context": {"topic": "again"}})
    assert body["state"] == "succeeded" and body["output"] == GOOD
    repair = fake.calls()[-1]["message"]["message"]["content"][-1]["text"]
    assert "did not pass validation" in repair and "missing language es" in repair


def test_limit_fails_over_and_cools_the_account_down(client, fake):
    fake.plan({"kind": "limit", "message": LIMIT}, {"kind": "ok", "output": GOOD})
    body = run(client)
    assert body["state"] == "succeeded" and body["account_id"] == "second"
    assert [c["account"] for c in fake.calls()][-1].endswith(".claude-second")
    accounts = {a["id"]: a for a in client.get("/v1/accounts").json()["accounts"]}
    expected = limits.parse_reset(LIMIT, utcnow())
    assert parse_iso(accounts["main"]["cooling_down_until"]) == expected.replace(microsecond=0)
    assert accounts["main"]["last_error"].startswith("usage limit")
    assert accounts["third"]["logged_in"] is False and accounts["second"]["usage_5h"]["runs"] == 1


def test_every_account_limited_gives_claude_unavailable_with_retry_at(client, fake):
    fake.plan({"kind": "limit", "message": LIMIT}, {"kind": "limit", "message": "usage limit"})
    body = run(client)
    assert body["state"] == "failed" and body["error"]["code"] == "claude_unavailable"
    retry_at = parse_iso(body["error"]["details"]["retry_at"])
    assert retry_at <= utcnow() + timedelta(minutes=61)  # the earlier of the two cooldowns
    r = client.post("/v1/accounts/lease", json={"purpose": "engine"})
    assert r.status_code == 503 and r.json()["error"]["code"] == "claude_unavailable"


def test_auth_failure_marks_signed_out_and_fails_over(client, fake):
    fake.plan({"kind": "auth"}, {"kind": "ok", "output": GOOD})
    body = run(client)
    assert body["state"] == "succeeded" and body["account_id"] == "second"
    main = client.get("/v1/accounts").json()["accounts"][0]
    assert main["id"] == "main" and main["logged_in"] is False
    assert main["last_error"].startswith("sign-in failed")


def test_same_input_is_served_from_the_cache(client, fake):
    fake.plan({"kind": "ok", "output": GOOD})
    first = run(client)
    second = run(client)
    assert second["cached"] is True and second["output"] == first["output"]
    assert len(fake.calls()) == 1
    third = run(client)
    assert third["cached_from"] == first["run_id"]  # never a copy of a copy
    transcript = client.get(f"/v1/runs/{third['run_id']}/transcript").json()
    assert transcript["source_run_id"] == first["run_id"] and transcript["events"]


def test_critic_gets_a_contact_sheet_and_at_most_8_keyframes(client, fake, settings):
    frames = settings.airtime_data_dir / "artifacts" / "job_1" / "rev-0"
    frames.mkdir(parents=True)
    paths = []
    for n in range(12):
        Image.new("RGB", (1080, 1920), (n * 20, 0, 0)).save(frames / f"kf_{n:02d}.png")
        paths.append(str(frames / f"kf_{n:02d}.png"))
    Image.new("RGB", (2160, 1920), "white").save(frames / "contact_sheet.jpg")
    (frames / "subtitles.srt").write_text("1\n00:00:00,000 --> 00:00:02,000\nThis bridge danced.\n")
    paths += [str(frames / "contact_sheet.jpg"), str(frames / "subtitles.srt")]
    handoff = json.loads((CONTRACTS / "examples" / "handoff.json").read_text())
    inp = {
        "round": 0,
        "handoff": handoff,
        "brief": json.loads((CONTRACTS / "examples" / "growth-brief.json").read_text()),
    }
    fake.plan({"kind": "ok", "output": canned.output("critic", inp, paths)})
    body = run(client, "critic", inp, files=paths)
    assert body["state"] == "succeeded", body["error"]
    assert [d["id"] for d in body["output"]["dimensions"]][0] == "hook"
    call = fake.calls()[0]
    content = call["message"]["message"]["content"]
    images = [b for b in content if b["type"] == "image"]
    assert len(images) == 9
    sizes = [Image.open(io.BytesIO(base64.b64decode(b["source"]["data"]))).size for b in images]
    assert sizes[0][0] == 1568 and all(s == (540, 960) for s in sizes[1:])
    assert "This bridge danced." in content[0]["text"] and "kf_01" in content[0]["text"]
    assert "subtitles.srt" in call["cwd_files"] and "contact_sheet.jpg" in call["cwd_files"]
    args = call["args"]
    assert args[args.index("--tools") + 1] == "Read"
    assert args[args.index("--allowedTools") + 1] == "Read"
    transcript = (settings.brain_dir / "runs" / body["run_id"] / "attempt-1.jsonl").read_text()
    assert "base64" not in transcript or "<base64 omitted>" in transcript


def test_timeout_and_crash_are_reported(client, fake):
    fake.plan({"kind": "sleep", "seconds": 10})
    body = run(client, inp={**TRANSLATE, "context": {"topic": "slow"}}, timeout_s=1)
    assert body["state"] == "failed" and body["error"]["code"] == "timeout"
    fake.plan({"kind": "crash", "message": "Error: unexpected"})
    body = run(client, inp={**TRANSLATE, "context": {"topic": "crash"}})
    assert body["state"] == "failed" and body["error"]["code"] == "claude_error"
    assert "unexpected" in body["error"]["message"]


def test_api_error_is_not_sent_to_repair(client, fake):
    fake.plan({"kind": "apierror"}, {"kind": "ok", "output": GOOD})
    body = run(client, inp={**TRANSLATE, "context": {"topic": "overloaded"}})
    assert body["state"] == "failed" and body["error"]["code"] == "claude_error"
    assert "529" in body["error"]["message"] and len(fake.calls()) == 1


def test_bad_requests(client, settings):
    r = client.post("/v1/runs", json={"role": "translator", "input": {"lines": []}})
    assert r.status_code == 422 and r.json()["error"]["code"] == "invalid_input"
    r = client.post(
        "/v1/runs", json={"role": "translator", "input": TRANSLATE, "files": ["/etc/hostname"]}
    )
    assert r.status_code == 422 and r.json()["error"]["code"] == "invalid_file"
    assert client.get("/v1/runs/run_nope").status_code == 404


def test_lease_and_release(client, fake):
    lease = client.post("/v1/accounts/lease", json={"purpose": "engine job_1"}).json()
    assert lease["account_id"] == "main" and lease["set_env"] == {}
    assert "CLAUDECODE" in lease["unset_env"] and "CLAUDE_CODE_*" in lease["unset_env"]
    r = client.post(
        f"/v1/accounts/leases/{lease['lease_id']}/release",
        json={
            "outcome": "rate_limited",
            "message": LIMIT,
            "usage": {"input_tokens": 10, "output_tokens": 20},
        },
    )
    assert r.status_code == 200
    accounts = {a["id"]: a for a in client.get("/v1/accounts").json()["accounts"]}
    assert accounts["main"]["cooling_down_until"] and accounts["main"]["usage_5h"]["runs"] == 1
    lease = client.post("/v1/accounts/lease", json={"purpose": "engine job_2"}).json()
    assert lease["account_id"] == "second"
    assert lease["set_env"] == {"CLAUDE_CONFIG_DIR": lease["config_dir"]}
    assert (
        client.post(
            f"/v1/accounts/leases/{lease['lease_id']}/release", json={"outcome": "ok"}
        ).status_code
        == 200
    )
    assert (
        client.post(
            f"/v1/accounts/leases/{lease['lease_id']}/release", json={"outcome": "ok"}
        ).status_code
        == 404
    )
    lease = client.post("/v1/accounts/lease", json={"purpose": "engine job_3"}).json()
    bad = client.post(
        f"/v1/accounts/leases/{lease['lease_id']}/release",
        json={"outcome": "ok", "usage": {"input_tokens": "n/a"}},
    )
    assert bad.status_code == 422
    refreshed = client.post("/v1/accounts/second/refresh").json()
    assert refreshed["logged_in"] is True and "discovered" in refreshed


def test_a_lease_survives_a_restart(settings, fake):
    with TestClient(create_app(settings)) as client:
        lease = client.post("/v1/accounts/lease", json={"purpose": "engine"}).json()
    with TestClient(create_app(settings)) as client:
        r = client.post(
            f"/v1/accounts/leases/{lease['lease_id']}/release",
            json={"outcome": "auth_failed", "message": "Please run /login"},
        )
        assert r.status_code == 200
        main = client.get("/v1/accounts").json()["accounts"][0]
        assert main["last_error"].startswith("sign-in failed")


def test_fake_mode_answers_every_role_with_contract_valid_output(settings, fake):
    contract = json.loads((CONTRACTS / "role-outputs.schema.json").read_text())["$defs"]
    accounts_schema = json.loads((CONTRACTS / "accounts.schema.json").read_text())
    examples = CONTRACTS / "examples"
    brief = json.loads((examples / "growth-brief.json").read_text())
    handoff = json.loads((examples / "handoff.json").read_text())
    inputs = {
        "ideator": {"signals": [{"market": "US", "items": [{"title": "Volcano erupts"}]}]},
        "strategist": {"candidates": [{"topic": "Volcanoes", "angle": "Why some explode"}]},
        "brief_writer": {
            "opportunity": {
                "topic": "Volcanoes",
                "angle": "Why some explode",
                "opportunity_id": "opp_1",
            }
        },
        "critic": {"round": 1, "brief": brief, "handoff": handoff},
        "seo": {
            "brief": brief,
            "publish_kit": handoff.get("publish_kit"),
            "script": {"title": "t", "text": "x"},
        },
        "translator": TRANSLATE,
        "analyst": {
            "video": {"video_id": "abc123", "title": "t"},
            "script": {
                "lines": [{"id": "l1", "beat": "hook", "text": "x", "start_s": 0, "end_s": 2}]
            },
        },
        "learner": {"learnings": [{"id": "lrn_1", "statement": "Open on motion"}]},
    }
    settings.airtime_fake = True
    with TestClient(create_app(settings)) as client:
        for role, inp in inputs.items():
            body = run(client, role, inp)
            assert body["state"] == "succeeded", (role, body["error"])
            errors = list(Draft202012Validator(contract[role]).iter_errors(body["output"]))
            assert not errors, (role, errors[0].message)
        accounts = client.get("/v1/accounts").json()
        assert accounts["accounts"][0]["id"] == "fake"
        ref = {"$ref": "#/$defs/accounts", "$defs": accounts_schema["$defs"]}
        assert not list(Draft202012Validator(ref).iter_errors(accounts))
        assert len(client.get("/v1/runs?role=critic").json()["items"]) == 1
        assert len(client.get("/v1/roles").json()["roles"]) == 8
    assert fake.calls() == []
