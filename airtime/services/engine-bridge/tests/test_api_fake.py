"""Fake mode (AIRTIME_FAKE=1) through the HTTP API: create → events → handoff → revise → revision 1."""

import json
import subprocess
from pathlib import Path

from conftest import example, wait_job

from engine_bridge.handoff import Schemas

SCHEMAS = Schemas(Path(__file__).resolve().parents[3] / "contracts")


def _size(jpg: str) -> tuple[int, int]:
    out = subprocess.run(["ffprobe", "-v", "error", "-show_entries", "stream=width,height", "-of", "json", jpg],
                         capture_output=True, check=True).stdout
    s = json.loads(out)["streams"][0]
    return s["width"], s["height"]


def test_health_and_engine(client_for, fake_settings):
    c = client_for(fake_settings)
    assert c.get("/healthz").json() == {"status": "ok", "service": "engine-bridge", "version": "0.1.0"}
    eng = c.get("/v1/engine").json()
    assert eng["ref"] == "engine" and eng["doctor"]["status"] == "ok" and "queue" in eng
    ready = c.get("/readyz")
    assert ready.status_code == 200 and ready.json()["doctor"] == "ok"


def test_job_revision_and_handoff(client_for, fake_settings):
    c = client_for(fake_settings)
    brief = example("growth-brief")
    r = c.post("/v1/jobs", json={"request_id": "prd_1-0", "brief": brief})
    assert r.status_code == 201
    job_id = r.json()["job_id"]
    assert job_id.startswith("job_")
    # the same request again is idempotent
    again = c.post("/v1/jobs", json={"request_id": "prd_1-0", "brief": brief})
    assert again.status_code == 200 and again.json()["job_id"] == job_id

    job = wait_job(c, job_id, ("completed", "failed"))
    assert job["state"] == "completed", job["error"]
    assert not SCHEMAS.errors("engine-job", job)
    assert job["claude"]["usage"]["output_tokens"] > 0 and job["claude"]["turns"] > 0

    evs = c.get(f"/v1/jobs/{job_id}/events.json").json()["events"]
    seqs = [e["seq"] for e in evs]
    assert seqs == sorted(seqs) and len(set(seqs)) == len(seqs)
    types = {e["type"] for e in evs}
    for t in ("job.state_changed", "stage.changed", "agent.message", "agent.tool", "file.changed",
              "script.updated", "components.updated", "qa.result", "artifact.created", "revision.completed",
              "job.completed"):
        assert t in types, t
    for e in evs:
        assert not SCHEMAS.errors("engine-job", e, ref="event"), e
    stages = [e["data"]["to"] for e in evs if e["type"] == "stage.changed"]
    assert stages[0] == "briefing" and stages[-1] == "packaging"
    for s in ("media", "scripting", "voicing", "scenes", "rendering"):
        assert s in stages, stages

    h = c.get(f"/v1/jobs/{job_id}/revisions/0/handoff").json()
    assert not SCHEMAS.errors("handoff", h), SCHEMAS.errors("handoff", h)
    assert h["status"] == "completed" and h["qa"]["passed"] and h["revision"] == 0
    rev0 = Path(fake_settings.artifacts_dir) / job_id / "rev-0"
    assert h["video"]["path"] == str(rev0 / "video.mp4") and not Path(h["video"]["path"]).is_symlink()
    assert (h["video"]["width"], h["video"]["height"]) == (1080, 1920)
    assert 0 < len(h["frames"]["keyframes"]) <= 8
    assert _size(h["frames"]["keyframes"][0]["path"]) == (540, 960)
    assert len(h["publish_kit"]["thumbnail_candidates"]) == 2
    assert h["decisions"] and h["sources"] and h["media"] and h["music"]["track"] == "Lightless Dawn"
    assert h["publish_kit"]["credits_text"].startswith("“Lightless Dawn” by Kevin MacLeod")
    assert h["engine"]["ref"] == "engine" and h["script"]["lines"]

    # files: the snapshot (with Range) and the live project folder
    f = c.get(f"/v1/jobs/{job_id}/files/rev-0/video.mp4", headers={"Range": "bytes=0-99"})
    assert f.status_code == 206 and len(f.content) == 100
    assert c.get(f"/v1/jobs/{job_id}/files/script.py").status_code == 200
    assert c.get(f"/v1/jobs/{job_id}/files/../../../etc/passwd").status_code == 404

    # revise → revision 1, a fresh session in the same worktree
    notes = example("review-notes")
    r = c.post(f"/v1/jobs/{job_id}/revise", json={"notes": notes})
    assert r.status_code == 202 and r.json() == {"revision": 1}
    assert c.post(f"/v1/jobs/{job_id}/revise", json={"notes": notes}).json() == {"revision": 1}
    job = wait_job(c, job_id, ("completed", "failed"))
    assert job["state"] == "completed" and job["revision"] == 1, job["error"]
    assert [r["state"] for r in job["revisions"]] == ["completed", "completed"]
    h1 = c.get(f"/v1/jobs/{job_id}/revisions/1/handoff").json()
    assert not SCHEMAS.errors("handoff", h1) and h1["revision"] == 1
    assert h1["video"]["path"].endswith("rev-1/video.mp4")
    assert Path(h["video"]["path"]).exists()  # revision 0's snapshot is kept
    assert (Path(job["worktree"]) / ".airtime/review-1.json").exists()

    listed = c.get("/v1/jobs", params={"state": "completed"}).json()["jobs"]
    assert [j["job_id"] for j in listed] == [job_id]


def test_sse_stream(client_for, fake_settings):
    c = client_for(fake_settings)
    job_id = c.post("/v1/jobs", json={"request_id": "sse", "brief": example("growth-brief")}).json()["job_id"]
    seen = []
    with c.stream("GET", f"/v1/jobs/{job_id}/events") as r:
        assert r.headers["content-type"].startswith("text/event-stream")
        for line in r.iter_lines():
            if line.startswith("data: "):
                seen.append(json.loads(line[6:]))
                if seen[-1]["type"] in ("job.completed", "job.failed"):
                    break
    assert seen[-1]["type"] == "job.completed"
    later = [e for e in seen if e["seq"] > seen[2]["seq"]]
    assert c.get(f"/v1/jobs/{job_id}/events.json", params={"after": seen[2]["seq"]}).json()["events"] == later


def test_bad_requests(client_for, fake_settings):
    c = client_for(fake_settings)
    r = c.post("/v1/jobs", json={"request_id": "x", "brief": {"topic": "no"}})
    assert r.status_code == 422 and r.json()["error"]["code"] == "invalid_brief"
    assert c.get("/v1/jobs/job_nope").json()["error"]["code"] == "job_not_found"
    r = c.post("/v1/jobs", json={"brief": {}})
    assert r.status_code == 422 and r.json()["error"]["code"] == "invalid_request"


def test_revise_needs_a_finished_job(client_for, fake_settings, monkeypatch):
    monkeypatch.setenv("AIRTIME_FAKE_STEP_DELAY", "0.5")
    c = client_for(fake_settings)
    job_id = c.post("/v1/jobs", json={"request_id": "busy", "brief": example("growth-brief")}).json()["job_id"]
    r = c.post(f"/v1/jobs/{job_id}/revise", json={"notes": example("review-notes")})
    assert r.status_code == 409 and r.json()["error"]["code"] == "invalid_state"
    assert c.post(f"/v1/jobs/{job_id}/cancel").json()["state"] == "cancelled"
    evs = c.get(f"/v1/jobs/{job_id}/events.json").json()["events"]
    assert evs[-1]["type"] == "job.cancelled"
