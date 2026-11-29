"""The HTTP API in fake mode (AIRTIME_FAKE=1): contract H shapes, no browser."""

import time
from pathlib import Path

import pytest
from fastapi.testclient import TestClient

from youtube.api import create_app
from youtube.config import Settings
from youtube.util import new_id


@pytest.fixture
def client(tmp_path):
    settings = Settings(data_dir=tmp_path, fake=True, pace=0, selectors_file=tmp_path / "none.yaml")
    with TestClient(create_app(settings)) as c:
        yield c


def poll(client: TestClient, url: str, timeout: float = 20) -> dict:
    deadline = time.monotonic() + timeout
    while True:
        body = client.get(url).json()
        if body["state"] not in ("queued", "running"):
            return body
        assert time.monotonic() < deadline, body
        time.sleep(0.05)


def upload_body(media, **over) -> dict:
    return {
        "upload_id": new_id("upl"),
        "video_path": media["video"],
        "title": "A title",
        "description": "Text",
        "tags": ["a", "b c"],
        "visibility": "public",
        "captions": [{"language": "en", "path": media["en"]}],
        "localizations": [{"language": "hi", "title": "शीर्षक", "description": ""}],
    } | over


def test_health_and_session(client, contract):
    assert client.get("/healthz").json() == {"status": "ok", "service": "youtube", "version": "0.1.0"}
    ready = client.get("/readyz")
    assert ready.status_code == 200 and ready.json()["chrome"]["reachable"] is True
    session = client.get("/v1/session").json()
    contract("session", session)
    assert session["youtube"]["logged_in"] is True


def test_upload_publishes_with_screenshots(client, media, contract):
    body = upload_body(media)
    contract("upload_request", body)
    r = client.post("/v1/uploads", json=body)
    assert r.status_code == 202 and r.json()["state"] == "queued"
    status = poll(client, f"/v1/uploads/{body['upload_id']}")
    contract("upload_status", status)
    assert (
        status["state"] == "published" and status["video_id"] and status["url"].endswith(status["video_id"])
    )
    assert all(Path(s["screenshot"]).is_file() for s in status["steps"])
    assert [s["name"] for s in status["steps"]][-2:] == ["localization_hi", "captions_en"]
    # the same upload_id again: the first upload's status, not a second upload
    again = client.post("/v1/uploads", json=body)
    assert again.status_code == 200 and again.json()["video_id"] == status["video_id"]
    assert [u["upload_id"] for u in client.get("/v1/uploads").json()["uploads"]] == [body["upload_id"]]


def test_schedule_and_resume(client, media):
    body = upload_body(media, schedule_at="2099-01-01T10:00:00Z")
    client.post("/v1/uploads", json=body)
    assert poll(client, f"/v1/uploads/{body['upload_id']}")["state"] == "scheduled"
    resume = upload_body(media, resume_video_id="dQw4w9WgXcQ")
    client.post("/v1/uploads", json=resume)
    status = poll(client, f"/v1/uploads/{resume['upload_id']}")
    assert status["state"] == "published" and status["video_id"] == "dQw4w9WgXcQ"
    assert "open_edit_page" in [s["name"] for s in status["steps"]]



def test_fake_failure_marker_then_resume(client, media):
    """Fake mode only: "[fake-fail-upload:2]" fails the first two attempts after the video exists, so
    the third attempt resumes that same video and succeeds (what control's three-attempt rule does)."""
    first = upload_body(media, title="A title [fake-fail-upload:2]")
    client.post("/v1/uploads", json=first)
    s1 = poll(client, f"/v1/uploads/{first['upload_id']}")
    assert s1["state"] == "needs_attention" and s1["error"]["code"] == "selector_not_found"
    vid = s1["video_id"]
    assert vid
    second = upload_body(media, title=first["title"], resume_video_id=vid)
    client.post("/v1/uploads", json=second)
    assert poll(client, f"/v1/uploads/{second['upload_id']}")["state"] == "needs_attention"
    third = upload_body(media, title=first["title"], resume_video_id=vid)
    client.post("/v1/uploads", json=third)
    s3 = poll(client, f"/v1/uploads/{third['upload_id']}")
    assert s3["state"] == "published" and s3["video_id"] == vid

def test_upload_validation(client, media):
    r = client.post("/v1/uploads", json=upload_body(media, video_path="/nonexistent/video.mp4"))
    assert r.status_code == 422 and r.json()["error"]["code"] == "file_not_found"
    r = client.post("/v1/uploads", json=upload_body(media, title="<b>bold</b>"))
    assert r.status_code == 422 and r.json()["error"]["code"] == "invalid_request"
    r = client.post("/v1/uploads", json=upload_body(media, schedule_at="2099-01-01T10:00:00"))
    assert r.status_code == 422
    r = client.get("/v1/uploads/upl_missing")
    assert r.status_code == 404 and r.json()["error"]["code"] == "not_found"


def test_analytics_sync(client, media, contract):
    body = upload_body(media)
    client.post("/v1/uploads", json=body)
    video_id = poll(client, f"/v1/uploads/{body['upload_id']}")["video_id"]
    r = client.post("/v1/analytics/sync", json={"period": "last_28_days"})
    assert r.status_code == 202
    sync = poll(client, f"/v1/analytics/sync/{r.json()['sync_id']}")
    contract("analytics_sync_status", sync)
    assert sync["state"] == "succeeded"
    assert [v["video_id"] for v in sync["snapshot"]["videos"]] == [video_id]
    assert sync["snapshot"]["videos"][0]["title"] == "A title"


def test_search_and_calibrate(client, contract):
    probe = client.post("/v1/search", json={"query": "voyager", "market": "US", "max_results": 5}).json()
    contract("probes", {"probes": [probe]}, schema="scout")
    assert len(probe["results"]) == 5
    bad = client.post("/v1/search", json={"query": "voyager", "market": "usa"})
    assert bad.status_code == 422
    calibration = client.post("/v1/calibrate").json()
    contract("calibration", calibration)
    assert calibration["ok"] is True and len(calibration["steps"]) > 10


def test_records_survive_a_restart(tmp_path, media):
    settings = Settings(data_dir=tmp_path, fake=True, pace=0, selectors_file=tmp_path / "none.yaml")
    body = upload_body(media)
    with TestClient(create_app(settings)) as c:
        c.post("/v1/uploads", json=body)
        first = poll(c, f"/v1/uploads/{body['upload_id']}")
    with TestClient(create_app(settings)) as c:
        assert c.get(f"/v1/uploads/{body['upload_id']}").json() == first
