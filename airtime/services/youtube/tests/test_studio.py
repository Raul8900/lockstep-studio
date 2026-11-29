"""The real flows against the mock Studio, in Chromium reached over CDP."""

from datetime import timedelta
from pathlib import Path
from zoneinfo import ZoneInfo

import pytest

from youtube.models import SearchRequest, SyncRequest, UploadRequest
from youtube.util import new_id, now

pytestmark = pytest.mark.browser


def _norm(text: str) -> str:
    return " ".join(text.split())


def request(media: dict[str, str], **over) -> UploadRequest:
    data = {
        "upload_id": new_id("upl"),
        "video_path": media["video"],
        "title": "Voyager 1 is one light-day away",
        "description": "Voyager 1 just crossed one light-day from Earth.\n\nMusic: Kevin MacLeod (CC BY 4.0)",
        "tags": ["voyager 1", "nasa", "light day"],
        "category": "Science & Technology",
        "language": "en",
        "made_for_kids": False,
        "altered_content": False,
        "visibility": "public",
    } | over
    return UploadRequest(**data)


async def test_session_signed_in_and_out(service, mock_studio):
    state, _ = mock_studio
    session = await service.session(fresh=True)
    assert session["chrome"]["reachable"] and session["chrome"]["version"]
    assert session["youtube"] == {
        "logged_in": True,
        "channel_id": "UCmockAirtimeChannel0000",
        "channel_name": "Lockstep Studio Mock",
    }
    state.reset({"signed_in": False})
    session = await service.session(fresh=True)
    assert session["youtube"]["logged_in"] is False


async def test_upload_everything_scheduled(service, mock_studio, media, wait_done, contract):
    state, _ = mock_studio
    when = (now() + timedelta(days=2)).replace(second=0, microsecond=0, minute=30)
    req = request(
        media,
        thumbnail_path=media["thumb"],
        playlist="Space Shorts",
        schedule_at=when,
        captions=[{"language": "en", "path": media["en"]}, {"language": "hi", "path": media["hi"]}],
        localizations=[
            {"language": "hi", "title": "वॉयजर 1 अब एक प्रकाश-दिवस दूर है", "description": "हिंदी"},
            {"language": "es", "title": "La Voyager 1 está a un día luz"},
        ],
    )
    status, created = service.submit_upload(req)
    assert created and status.state == "queued"
    status = await wait_done(lambda: service.uploads[req.upload_id])
    assert status.state == "scheduled", (status.error, [(s.name, s.detail) for s in status.steps][-3:])
    assert status.video_id == "mockvid0001" and status.url == "https://youtube.com/shorts/mockvid0001"
    contract("upload_status", status.model_dump())

    video = state.snapshot()["videos"]["mockvid0001"]
    assert video["title"] == req.title
    assert _norm(video["description"]) == _norm(req.description)
    assert video["tags"] == req.tags
    assert video["thumbnail"] == "thumbnail.png" and video["playlists"] == ["Space Shorts"]
    assert video["made_for_kids"] is False and video["altered_content"] is False
    assert video["language"] == "English" and video["category"] == "Science & Technology"
    assert video["caption_certification"] == "This content has never aired on television in the U.S."
    local = when.astimezone(ZoneInfo(video["schedule"]["tz"]))
    assert video["visibility"] == "scheduled"
    assert video["schedule"]["date"] == f"{local:%b} {local.day}, {local.year}"
    assert video["schedule"]["time"] == local.strftime("%I:%M %p").lstrip("0")
    assert video["localizations"]["Hindi"] == {
        "title": "वॉयजर 1 अब एक प्रकाश-दिवस दूर है",
        "description": "हिंदी",
    }
    assert video["localizations"]["Spanish"] == {"title": "La Voyager 1 está a un día luz", "description": ""}
    assert "Hello from Airtime" in video["captions"]["English"]["text"]
    assert video["captions"]["Hindi"]["timing"] is True

    names = [s.name for s in status.steps]
    assert names[:3] == ["open_studio", "open_upload_dialog", "select_file"]
    for expected in (
        "details",
        "more_options",
        "schedule",
        "checks",
        "publish",
        "localization_hi",
        "localization_es",
        "captions_en",
        "captions_hi",
    ):
        assert expected in names
    for step in status.steps:
        assert step.ok and step.screenshot and Path(step.screenshot).is_file()
    dom = Path(service.settings.root / "dom" / req.upload_id)
    assert len(list(dom.glob("*.html.gz"))) == len(status.steps)
    # the record survives a restart of the service
    assert (service.tasks_dir / f"{req.upload_id}.json").is_file()


async def test_dry_run_saves_private(service, mock_studio, media, wait_done):
    state, _ = mock_studio
    req = request(media, dry_run=True, schedule_at=now() + timedelta(days=1))
    service.submit_upload(req)
    status = await wait_done(lambda: service.uploads[req.upload_id])
    assert status.state == "published", status.error
    assert state.snapshot()["videos"][status.video_id]["visibility"] == "private"


async def test_resume_continues_on_the_edit_page(service, mock_studio, media, wait_done):
    state, _ = mock_studio
    state.reset(
        {
            "upload_ms": 800,
            "videos": {
                "mockvid0042": {
                    "video_id": "mockvid0042",
                    "filename": "video.mp4",
                    "status": "draft",
                    "visibility": "private",
                    "title": "video",
                    "description": "",
                    "tags": ["old tag"],
                    "localizations": {},
                    "captions": {},
                    "language": None,
                    "saves": 1,
                }
            },
        }
    )
    req = request(
        media, resume_video_id="mockvid0042", localizations=[{"language": "hi", "title": "हिंदी शीर्षक"}]
    )
    service.submit_upload(req)
    status = await wait_done(lambda: service.uploads[req.upload_id])
    assert status.state == "published", status.error
    assert status.video_id == "mockvid0042"
    snap = state.snapshot()
    assert list(snap["videos"]) == ["mockvid0042"]  # nothing uploaded again
    video = snap["videos"]["mockvid0042"]
    assert video["visibility"] == "public" and video["tags"] == req.tags and video["title"] == req.title
    assert video["localizations"]["Hindi"]["title"] == "हिंदी शीर्षक"
    assert [s.name for s in status.steps][:3] == ["open_studio", "open_edit_page", "details"]


async def test_daily_limit_needs_attention(service, mock_studio, media, wait_done):
    state, _ = mock_studio
    state.reset({"daily_limit": True})
    req = request(media)
    service.submit_upload(req)
    status = await wait_done(lambda: service.uploads[req.upload_id])
    assert status.state == "needs_attention"
    assert status.error["code"] == "daily_upload_limit"
    assert status.steps[-1].name == "stopped" and not status.steps[-1].ok
    assert Path(status.steps[-1].screenshot).is_file()


async def test_signed_out_upload_needs_attention(service, mock_studio, media, wait_done):
    state, _ = mock_studio
    state.reset({"signed_in": False})
    req = request(media)
    service.submit_upload(req)
    status = await wait_done(lambda: service.uploads[req.upload_id])
    assert status.state == "needs_attention" and status.error["code"] == "not_signed_in"


async def test_analytics_csv_export_and_retention(service, mock_studio, media, wait_done, contract):
    state, _ = mock_studio
    state.reset(
        {
            "videos": {
                "mockvid0007": {
                    "video_id": "mockvid0007",
                    "title": "A Short",
                    "filename": "a.mp4",
                    "localizations": {},
                    "captions": {},
                    "tags": [],
                    "saves": 0,
                }
            }
        }
    )
    sync = service.submit_sync(SyncRequest(period="last_28_days", video_ids=["mockvid0007"]))
    sync = await wait_done(lambda: service.syncs[sync.sync_id])
    assert sync.state == "succeeded", sync.error
    contract("analytics_sync_status", sync.model_dump())
    snap = sync.snapshot
    assert snap["channel"]["subscribers"] == 1234 and snap["channel"]["views"] == 1000
    (video,) = snap["videos"]
    assert video["video_id"] == "mockvid0007" and video["title"] == "A Short" and video["is_short"] is True
    assert video["published_at"] == "2026-11-28T00:00:00Z"
    m = video["metrics"]
    assert m["views"] == 1000 and m["avg_view_duration_s"] == 30 and m["viewed_vs_swiped_pct"] == 71.5
    assert m["impressions"] is None and m["rpm_usd"] == 0.12
    assert [c["country"] for c in video["by_country"]] == ["US", "IN", "GB", "DE"]
    assert next(s["source"] for s in video["traffic_sources"]) == "Shorts feed"
    assert len(video["retention"]) == 11 and video["retention"][0] == {
        "t_ratio": 0.0,
        "audience_watch_ratio": 1.0,
    }
    assert snap["period"] == {"start": "2026-11-27", "end": "2026-11-28"}
    downloads = service.settings.root / "downloads" / sync.sync_id
    assert len(list(downloads.glob("*.zip"))) == 3


async def test_search_signed_out_context(service, contract):
    probe = await service.search(SearchRequest(query="voyager 1", market="US", filters={"type": "video"}))
    contract("probes", {"probes": [probe]}, schema="scout")
    assert len(probe["results"]) == 9
    first = probe["results"][0]
    assert first == {
        "video_id": "mocksrch000",
        "title": "voyager 1 explained, part 0",
        "channel": "Mock Channel",
        "views": 12345,
        "age_days": 1,
        "duration_s": 754,
        "is_short": False,
    }
    assert sum(r["is_short"] for r in probe["results"]) == 6
    assert probe["stats"]["result_count"] == 9 and probe["stats"]["shorts_share"] == round(6 / 9, 3)


async def test_calibration_checks_every_selector(service, mock_studio, contract):
    state, _ = mock_studio
    _calibration_id, steps = await service.calibrate(None)
    contract("calibration", {"steps": [s.model_dump() for s in steps]})
    failed = [(s.name, s.detail) for s in steps if not s.ok]
    assert not failed
    assert len(steps) > 40
    videos = state.snapshot()["videos"]
    assert [v["status"] for v in videos.values()] == ["draft"]  # only a private draft is left
    assert all(Path(s.screenshot).is_file() for s in steps if s.screenshot)
