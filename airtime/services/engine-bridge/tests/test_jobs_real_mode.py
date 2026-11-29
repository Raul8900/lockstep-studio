"""Real mode with a fake `claude` on PATH: worktrees from the engine repository, the local account
fallback, usage limits mid-session, sign-in failures, cancel and restart recovery."""

import time
from pathlib import Path

import httpx
from conftest import events, example, wait_job

from engine_bridge.accounts import AccountPool

BRIEF = example("growth-brief")


def _create(c, rid="prd_9-0", **opts):
    r = c.post("/v1/jobs", json={"request_id": rid, "brief": BRIEF, "options": opts})
    assert r.status_code == 201, r.text
    return r.json()["job_id"]


def _logs(evs, message):
    return [e["data"] for e in evs if e["type"] == "log" and e["data"].get("message") == message]


def test_real_mode_job(client_for, real_settings, engine_repo):
    c = client_for(real_settings)
    job_id = _create(c, engine_source="working_tree")
    job = wait_job(c, job_id, ("completed", "failed"))
    assert job["state"] == "completed", job["error"]
    wt = Path(job["worktree"])
    assert wt.parent == real_settings.data_dir / "engine/worktrees" and (wt / "models").is_symlink()
    assert (wt / ".airtime/brief.json").exists()
    h = c.get(f"/v1/jobs/{job_id}/revisions/0/handoff").json()
    assert h["engine"]["source"] == "working_tree" and h["engine"]["overlay_files"] == 4
    assert job["claude"]["account_id"] == "alpha"
    started = _logs(events(c, job_id), "session starting")
    assert [s["account_id"] for s in started] == ["alpha"]


def test_rate_limit_resumes_on_another_account(client_for, real_settings, monkeypatch):
    monkeypatch.setenv("AIRTIME_FAKE_SCENARIO", "rate_limit_once")
    c = client_for(real_settings)
    job_id = _create(c)
    job = wait_job(c, job_id, ("completed", "failed"))
    assert job["state"] == "completed", job["error"]
    evs = events(c, job_id)
    ended = _logs(evs, "session ended")
    assert [e["outcome"] for e in ended] == ["rate_limited", "ok"]
    assert ended[0]["resets_at"]  # parsed from "usage limit reached|<epoch>"
    assert [s["account_id"] for s in _logs(evs, "session starting")] == ["alpha", "beta"]
    assert job["claude"]["account_id"] == "beta"
    assert c.get(f"/v1/jobs/{job_id}/revisions/0/handoff").json()["status"] == "completed"


def test_auth_failure_moves_on(client_for, real_settings, monkeypatch):
    monkeypatch.setenv("AIRTIME_FAKE_SCENARIO", "auth_fail_once")
    c = client_for(real_settings)
    job = wait_job(c, _create(c), ("completed", "failed"))
    assert job["state"] == "completed", job["error"]
    assert [e["outcome"] for e in _logs(events(c, job["job_id"]), "session ended")] == ["auth_failed", "ok"]


def test_no_video_fails_cleanly(client_for, real_settings, monkeypatch):
    monkeypatch.setenv("AIRTIME_FAKE_SCENARIO", "no_video")
    c = client_for(real_settings)
    job = wait_job(c, _create(c), ("completed", "failed"))
    assert job["state"] == "failed" and job["error"]["code"] == "engine_failed"
    # one continuation session was tried before giving up
    assert len(_logs(events(c, job["job_id"]), "session starting")) == 2
    assert events(c, job["job_id"])[-1]["type"] == "job.failed"


def test_cancel_running_job(client_for, real_settings, monkeypatch):
    monkeypatch.setenv("AIRTIME_FAKE_STEP_DELAY", "1")
    c = client_for(real_settings)
    job_id = _create(c)
    wait_job(c, job_id, ("running",))
    time.sleep(1)
    assert c.post(f"/v1/jobs/{job_id}/cancel").json()["state"] == "cancelled"
    job = c.get(f"/v1/jobs/{job_id}").json()
    assert job["state"] == "cancelled" and job["revisions"][0]["state"] == "cancelled"
    assert events(c, job_id)[-1]["type"] == "job.cancelled"


def test_restart_resumes_the_job(client_for, real_settings, monkeypatch):
    monkeypatch.setenv("AIRTIME_FAKE_STEP_DELAY", "0.4")
    c = client_for(real_settings)
    job_id = _create(c)
    wait_job(c, job_id, ("running",))
    time.sleep(2)
    c.__exit__(None, None, None)  # engine-bridge stops mid-session
    assert c.app  # noqa: B018
    monkeypatch.setenv("AIRTIME_FAKE_STEP_DELAY", "0.02")
    c2 = client_for(real_settings)
    job = wait_job(c2, job_id, ("completed", "failed"))
    assert job["state"] == "completed", job["error"]
    evs = events(c2, job_id)
    assert _logs(evs, "resuming after an engine-bridge restart")
    assert len(_logs(evs, "session starting")) == 2


def test_brain_lease_and_release(client_for, real_settings):
    calls = []

    def brain(request: httpx.Request) -> httpx.Response:
        calls.append((request.url.path, request.read().decode()))
        if request.url.path == "/v1/accounts/lease":
            return httpx.Response(200, json={"lease_id": "lease_1", "account_id": "second",
                                             "config_dir": "/x/.claude-second",
                                             "set_env": {"CLAUDE_CONFIG_DIR": "/x/.claude-second"},
                                             "unset_env": []})
        return httpx.Response(200, json={"ok": True})

    pool = AccountPool(real_settings, httpx.AsyncClient(transport=httpx.MockTransport(brain)))
    c = client_for(real_settings, pool=pool)
    job = wait_job(c, _create(c), ("completed", "failed"))
    assert job["state"] == "completed" and job["claude"]["account_id"] == "second"
    assert [p for p, _ in calls] == ["/v1/accounts/lease", "/v1/accounts/leases/lease_1/release"]
    assert '"outcome":"ok"' in calls[1][1].replace(" ", "") and '"output_tokens"' in calls[1][1]
