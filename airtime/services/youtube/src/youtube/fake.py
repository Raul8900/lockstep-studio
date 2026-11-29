"""AIRTIME_FAKE=1: no browser and no network, but realistic, schema-valid behaviour: the same
step names as the real flows, a card for every screenshot, deterministic ids and numbers."""

import asyncio
import base64
import hashlib
import random
import re
from pathlib import Path

from .models import CalibrationStep, SearchRequest, SyncRequest, UploadRequest
from .parse import probe_stats
from .recorder import NeedsAttention, Recorder
from .util import iso, now

CHANNEL_ID = "UCFakeAirtimeChannel0001"
SESSION = {
    "chrome": {"reachable": True, "version": "FakeChrome/158.0"},
    "youtube": {"logged_in": True, "channel_id": CHANNEL_ID, "channel_name": "Lockstep Studio (fake)"},
}
COUNTRIES = [
    ("US", 0.34),
    ("IN", 0.22),
    ("GB", 0.09),
    ("CA", 0.07),
    ("DE", 0.06),
    ("AU", 0.05),
    ("BR", 0.04),
    ("MX", 0.04),
    ("ID", 0.03),
    ("FR", 0.03),
    ("ES", 0.03),
]
SOURCES = [
    ("Shorts feed", 0.86),
    ("YouTube search", 0.06),
    ("Browse features", 0.04),
    ("Channel pages", 0.03),
    ("Other YouTube features", 0.01),
]
PERIOD_DAYS = {"last_7_days": 7, "last_28_days": 28, "last_90_days": 90, "lifetime": 365}


# Fake mode only: a title carrying "[fake-fail-upload]" makes every attempt stop at the Visibility step,
# and "[fake-fail-upload:N]" the first N attempts of one video, after the video exists (so control learns
# its id and retries with resume_video_id). The smoke test drives control's three-attempt rule with it.
FAIL_MARK = re.compile(r"\[fake-fail-upload(?::(\d+))?\]")
_attempts: dict[str, int] = {}  # video id -> attempts seen


def video_id(seed: str) -> str:
    return base64.urlsafe_b64encode(hashlib.sha256(seed.encode()).digest()).decode()[:11]


def _rng(*parts: str) -> random.Random:
    return random.Random(hashlib.sha256("|".join(parts).encode()).hexdigest())


async def upload(rec: Recorder, req: UploadRequest, delay: float) -> dict:
    for path in [req.video_path, req.thumbnail_path, *[c.path for c in req.captions]]:
        if path and not Path(path).is_file():
            raise FileNotFoundError(path)

    async def step(name: str, detail: str | None = None) -> None:
        await asyncio.sleep(delay)
        await rec.step(name, True, detail)

    await step("open_studio", f"channel {CHANNEL_ID} (fake)")
    if req.resume_video_id:
        vid = req.resume_video_id
        rec.set_video(vid)
        await step("open_edit_page", f"resuming video {vid}")
    else:
        vid = video_id(req.upload_id)
        await step("open_upload_dialog")
        rec.set_video(vid)
        await step("select_file", f"video {vid} is uploading ({Path(req.video_path).stat().st_size} bytes)")
    await step("details", req.title)
    mark = FAIL_MARK.search(req.title)
    if mark:
        n = _attempts[vid] = _attempts.get(vid, 0) + 1
        if mark.group(1) is None or n <= int(mark.group(1)):
            await rec.step("visibility", False, "fake: the Visibility step did not appear")
            raise NeedsAttention("selector_not_found", f"fake upload failure on attempt {n} (the title asks for it)",
                                 {"step": "visibility", "attempt": n})
    await step("more_options", f"{len(req.tags)} tags, language {req.language}, category {req.category}")
    schedule = req.publish_at(now())
    if schedule:
        await step("schedule", f"scheduled for {iso(schedule)}")
    else:
        await step("visibility", "private" if req.dry_run else req.visibility)
    if req.resume_video_id:
        await step("save", "saved")
    else:
        await step("upload_complete", "Upload complete")
        await step("checks", "Checks complete. No issues found.")
        await step("publish", "dry run: saved as private" if req.dry_run else None)
    for loc in req.localizations:
        await step(f"localization_{loc.language}", loc.title)
    for cap in req.captions:
        await step(f"captions_{cap.language}", Path(cap.path).name)
    return {
        "state": "scheduled" if schedule else "published",
        "video_id": vid,
        "url": f"https://youtube.com/shorts/{vid}",
    }


def _video(vid: str, period: str, title: str | None) -> dict:
    r = _rng(vid, period)
    views = round(r.uniform(800, 60_000) * PERIOD_DAYS[period] / 28)
    duration = r.uniform(18, 45)
    rpm = round(r.uniform(0.05, 0.3), 3)
    revenue = round(views / 1000 * rpm, 2)
    return {
        "video_id": vid,
        "title": title,
        "published_at": iso(now().replace(hour=0, minute=0, second=0)),
        "is_short": True,
        "metrics": {
            "views": views,
            "engaged_views": round(views * 0.82),
            "watch_hours": round(views * duration / 3600, 1),
            "avg_view_duration_s": round(duration, 1),
            "avg_view_pct": round(min(duration / 50 * 100, 140), 1),
            "impressions": None,
            "ctr_pct": None,
            "viewed_vs_swiped_pct": round(r.uniform(55, 80), 1),
            "likes": round(views * 0.04),
            "comments": round(views * 0.002),
            "shares": round(views * 0.004),
            "subscribers_gained": round(views * 0.003),
            "estimated_revenue_usd": revenue,
            "rpm_usd": rpm,
        },
        "by_country": [
            {
                "country": c,
                "views": round(views * w),
                "watch_hours": round(views * w * duration / 3600, 1),
                "estimated_revenue_usd": round(revenue * w, 2),
            }
            for c, w in COUNTRIES
        ],
        "traffic_sources": [{"source": s, "views": round(views * w)} for s, w in SOURCES],
        "retention": [
            {"t_ratio": i / 20, "audience_watch_ratio": round(1.0 - 0.6 * (i / 20) ** 0.7, 3)}
            for i in range(21)
        ],
    }


async def analytics(rec: Recorder, req: SyncRequest, known: dict[str, str | None], delay: float) -> dict:
    ids = req.video_ids if req.video_ids is not None else list(known)
    await asyncio.sleep(delay)
    await rec.step("open_studio", True, f"channel {CHANNEL_ID} (fake)")
    await rec.step("export_video", True, "Table data.csv (fake)")
    videos = [_video(v, req.period, known.get(v)) for v in ids]
    end = now().date()
    return {
        "taken_at": iso(),
        "period": {
            "start": end.fromordinal(end.toordinal() - PERIOD_DAYS[req.period]).isoformat(),
            "end": end.isoformat(),
        },
        "channel": {
            "subscribers": 1500 + sum(v["metrics"]["subscribers_gained"] for v in videos),
            "views": sum(v["metrics"]["views"] for v in videos),
            "watch_hours": round(sum(v["metrics"]["watch_hours"] for v in videos), 1),
            "estimated_revenue_usd": round(sum(v["metrics"]["estimated_revenue_usd"] for v in videos), 2),
        },
        "videos": videos,
        "missing": ["impressions and CTR are not reported for Shorts"],
    }


async def search(rec: Recorder, req: SearchRequest) -> dict:
    r = _rng(req.query, req.market)
    q = req.query.strip()
    patterns = [
        "{q} explained",
        "{Q} in 60 seconds",
        "Why {q} matters",
        "The truth about {q}",
        "{Q}: what happened",
        "{q} #shorts",
        "How {q} works",
        "{Q} in 3 minutes",
        "Nobody talks about {q}",
        "{Q}, visualised",
    ]
    channels = ["Space Daily", "Curious Minds", "Science Bite", "The Explainer", "Quick Facts", "Orbit Lab"]
    results = []
    for i in range(req.max_results):
        short = r.random() < 0.6
        results.append(
            {
                "video_id": video_id(f"{q}|{req.market}|{i}"),
                "title": patterns[i % len(patterns)].format(q=q, Q=q[:1].upper() + q[1:]),
                "channel": r.choice(channels),
                "views": round(10 ** r.uniform(3, 6.5)),
                "age_days": round(r.uniform(0.5, 400), 1),
                "duration_s": r.randint(15, 175) if short else r.randint(240, 1500),
                "is_short": short,
            }
        )
    await rec.step("search", True, f"{len(results)} results for {q!r} in {req.market} (fake)")
    return {
        "query": req.query,
        "market": req.market,
        "language": req.language,
        "probed_at": iso(),
        "results": results,
        "stats": probe_stats(results),
        "suggestions": [],
        "missing": [],
    }


async def calibrate(rec: Recorder, sel) -> list[CalibrationStep]:
    keys = [
        "upload.create_button",
        "upload.upload_menu_item",
        "upload.file_input",
        "details.title",
        "details.description",
        "details.made_for_kids_no",
        "details.show_more",
        "details.altered_no",
        "details.tags_input",
        "details.language_trigger",
        "details.category_trigger",
        "upload.next_button",
        "visibility.radio",
        "visibility.schedule_expand",
        "upload.done_button",
        "edit.save",
        "translations.add_language",
        "analytics.export_button",
        "analytics.export_csv",
    ]
    steps = []
    for key in keys:
        step = await rec.step(key.split(".")[-1], True, f"{key} (fake)")
        steps.append(
            CalibrationStep(
                name=step.name,
                selector=sel.candidates(key, visibility="PRIVATE")[0],
                ok=True,
                screenshot=step.screenshot,
                detail=step.detail,
            )
        )
    return steps
