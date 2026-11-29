"""Monitoring (Lifecycle step 8): analytics syncs, checkpoints and the analyst's diagnoses.

- A sync exports a snapshot through youtube, stores it, and moves an uploaded production to
  `monitoring` once its video shows up in the analytics.
- At each checkpoint (autopilot.yaml `analytics_checkpoints_h`, hours after publishing) the analyst
  diagnoses the video once; after the last checkpoint the production is `done`. A sync that finds
  several checkpoints passed diagnoses only the latest.
- A retention drop is mapped to the script line and beat on screen at that moment.
"""

from __future__ import annotations

import os
from itertools import pairwise
from statistics import median

from sqlalchemy import func, select
from sqlalchemy.orm import Session

from . import config
from .core import Ctx, StepFailed, emit, poll, run_role, save_data
from .ids import new_id
from .models import Diagnosis, Production, Revision, Snapshot, Task, Video, VideoSnapshot
from .productions import move
from .timeutil import iso, now, parse_dt

SYNC_FINAL = ("succeeded", "failed", "needs_attention")
UPLOADED = ("scheduled", "published", "monitoring")
METRICS = (
    "views",
    "engaged_views",
    "watch_hours",
    "avg_view_duration_s",
    "avg_view_pct",
    "impressions",
    "ctr_pct",
    "viewed_vs_swiped_pct",
    "likes",
    "comments",
    "shares",
    "subscribers_gained",
    "estimated_revenue_usd",
    "rpm_usd",
)


def store_snapshot(s: Session, task_id: str | None, period_name: str, snap: dict) -> Snapshot:
    taken_at = parse_dt(snap.get("taken_at")) or now()
    row = Snapshot(
        id=new_id("snp"),
        task_id=task_id,
        period_name=period_name,
        taken_at=taken_at,
        period=snap.get("period") or {},
        channel=snap.get("channel") or {},
        missing=list(snap.get("missing") or []),
        created_at=now(),
    )
    s.add(row)
    for v in snap.get("videos") or []:
        vid = v.get("video_id")
        if not vid:
            continue
        prd = s.scalar(select(Production).where(Production.video_id == vid))
        video = s.get(Video, vid) or Video(video_id=vid, created_at=now())
        video.title = v.get("title") or video.title
        video.published_at = (
            parse_dt(v.get("published_at")) or video.published_at or (prd.published_at if prd else None)
        )
        video.is_short = v.get("is_short") if v.get("is_short") is not None else video.is_short
        video.production_id = prd.id if prd else video.production_id
        latest = {
            "taken_at": iso(taken_at),
            "period": row.period,
            "metrics": v.get("metrics") or {},
            "by_country": v.get("by_country") or [],
            "traffic_sources": v.get("traffic_sources") or [],
            "retention": v.get("retention") or [],
        }
        video.latest, video.last_snapshot_at = latest, taken_at
        s.add(video)
        s.add(
            VideoSnapshot(
                video_id=vid,
                snapshot_id=row.id,
                taken_at=taken_at,
                period=row.period,
                metrics=latest["metrics"],
                by_country=latest["by_country"],
                traffic_sources=latest["traffic_sources"],
                retention=latest["retention"],
            )
        )
        if prd is not None and prd.state in ("scheduled", "published") and (video.published_at or now()) <= now():
            move(s, prd, "monitoring", "the video shows up in the analytics", published_at=video.published_at)
    return row


def due_checkpoint(video: Video, checkpoints: list[float], last: float | None) -> float | None:
    """The latest checkpoint passed and not yet diagnosed, if any."""
    if video.published_at is None:
        return None
    hours = (now() - video.published_at).total_seconds() / 3600
    passed = [c for c in checkpoints if c <= hours]
    if not passed or (last is not None and max(passed) <= last):
        return None
    return float(max(passed))


def _due(s: Session, checkpoints: list[float]) -> list[tuple[str, float]]:
    rows = s.execute(
        select(Video, Production)
        .join(Production, Production.id == Video.production_id)
        .where(Production.state == "monitoring")
    ).all()
    out = []
    for video, _prd in rows:
        last = s.scalar(select(func.max(Diagnosis.checkpoint_h)).where(Diagnosis.video_id == video.video_id))
        if (cp := due_checkpoint(video, checkpoints, last)) is not None:
            out.append((video.video_id, cp))
    return out


async def run_analytics(ctx: Ctx, task_id: str) -> dict:
    with ctx.session() as s:
        task = s.get(Task, task_id)
        data, period = dict(task.data or {}), (task.params or {}).get("period") or "last_28_days"
    youtube = ctx.clients.youtube
    if "snapshot_id" not in data:
        if not data.get("sync_id"):
            body = {"period": period}
            if video_ids := (task.params or {}).get("video_ids"):
                body["video_ids"] = video_ids
            data = save_data(ctx, Task, task_id, sync_id=(await youtube.post("/v1/analytics/sync", body))["sync_id"])
        status = await poll(
            lambda: youtube.get(f"/v1/analytics/sync/{data['sync_id']}"),
            lambda st: st.get("state") in SYNC_FINAL,
            interval=ctx.env.control_poll_s,
            grace_s=ctx.env.control_unreachable_grace_s,
        )
        if status.get("state") != "succeeded" or not status.get("snapshot"):
            error = status.get("error")
            raise StepFailed(
                "other",
                {
                    "code": f"sync_{status.get('state')}",
                    "service": "youtube",
                    "message": (error.get("message") if isinstance(error, dict) else error)
                    or "the analytics export failed",
                },
            )
        with ctx.session() as s:
            snap = store_snapshot(s, task_id, period, status["snapshot"])
            emit(
                s,
                "analytics.synced",
                None,
                {"snapshot_id": snap.id, "videos": len(status["snapshot"].get("videos") or [])},
            )
            s.commit()
            data = save_data(
                ctx, Task, task_id, snapshot_id=snap.id, videos=len(status["snapshot"].get("videos") or [])
            )
    with ctx.session() as s:
        due = _due(s, config.autopilot(s, ctx.files)["analytics_checkpoints_h"])
    diagnosed = []
    for vid, cp in due:
        await diagnose(ctx, Task, task_id, vid, cp)
        diagnosed.append({"video_id": vid, "checkpoint_h": cp})
    return {"snapshot_id": data["snapshot_id"], "videos": data.get("videos"), "diagnosed": diagnosed}


async def run_diagnosis(ctx: Ctx, task_id: str) -> dict:
    """The owner's button: diagnose one video now (the latest checkpoint passed, or its age in hours)."""
    with ctx.session() as s:
        vid = (s.get(Task, task_id).params or {}).get("video_id")
        video = s.get(Video, vid)
        if video is None:
            raise StepFailed("other", {"code": "not_found", "message": f"no analytics for {vid} yet"})
        hours = (now() - video.published_at).total_seconds() / 3600 if video.published_at else 0.0
        passed = [c for c in config.autopilot(s, ctx.files)["analytics_checkpoints_h"] if c <= hours]
    checkpoint = float(max(passed)) if passed else round(max(hours, 0.0), 1)
    return await diagnose(ctx, Task, task_id, vid, checkpoint)


def retention_drops(retention: list[dict], duration_s: float | None, lines: list[dict], top: int = 3) -> list[dict]:
    """The steepest falls in the audience-retention curve, with the script line on screen then."""
    points = sorted(
        (p["t_ratio"], p["audience_watch_ratio"])
        for p in retention or []
        if isinstance(p.get("t_ratio"), int | float) and isinstance(p.get("audience_watch_ratio"), int | float)
    )
    if not duration_s or len(points) < 2:
        return []
    drops = [((a[1] - b[1]) / max(b[0] - a[0], 1e-6), a, b) for a, b in pairwise(points) if a[1] > b[1]]
    out = []
    for _, a, b in sorted(drops, key=lambda d: -d[0])[:top]:
        t_s = round(a[0] * duration_s, 1)
        out.append({"t_s": t_s, "drop_pct": round((a[1] - b[1]) * 100, 1), **line_at(lines, t_s)})
    return sorted(out, key=lambda d: d["t_s"])


def line_at(lines: list[dict], t_s: float) -> dict:
    line = next((x for x in lines if (x.get("start_s") or 0) <= t_s < (x.get("end_s") or 0)), None)
    line = line or min(lines, key=lambda x: abs((x.get("start_s") or 0) - t_s), default=None)
    return (
        {"line_id": line.get("id"), "beat": line.get("beat"), "on_screen": line.get("text")}
        if line
        else {"line_id": None, "beat": None, "on_screen": None}
    )


def _baseline(s: Session, exclude: str) -> dict:
    since = now().timestamp() - 60 * 86400
    rows = [
        v.latest.get("metrics") or {}
        for v in s.scalars(select(Video).where(Video.video_id != exclude))
        if v.published_at and v.published_at.timestamp() >= since
    ]
    out = {}
    for key in METRICS:
        values = [r[key] for r in rows if isinstance(r.get(key), int | float)]
        out[key] = median(values) if values else None
    return out


async def diagnose(ctx: Ctx, owner: type, owner_id: str, vid: str, checkpoint_h: float) -> dict:
    with ctx.session() as s:
        video = s.get(Video, vid)
        prd = s.get(Production, video.production_id) if video.production_id else None
        rev = (
            s.scalar(select(Revision).where(Revision.production_id == prd.id, Revision.revision == prd.chosen_revision))
            if prd and prd.chosen_revision is not None
            else None
        )
        handoff = rev.handoff if rev else {}
        snaps = list(
            s.scalars(
                select(VideoSnapshot)
                .where(VideoSnapshot.video_id == vid)
                .order_by(VideoSnapshot.taken_at.desc())
                .limit(10)
            )
        )
        baseline = _baseline(s, vid)
        brief = (prd.brief or {}) if prd else {}
    lines = (handoff.get("script") or {}).get("lines") or []
    duration = (handoff.get("video") or {}).get("duration_s")
    latest = video.latest or {}
    keyframes = [k.get("path") for k in ((handoff.get("frames") or {}).get("keyframes") or [])[:8]]
    files = [p for p in keyframes if p and os.path.isfile(p)]
    inp = {
        "video": {
            "video_id": vid,
            "title": video.title,
            "published_at": iso(video.published_at),
            "duration_s": duration,
            "is_short": video.is_short,
        },
        "snapshot": latest,
        "history": [{"taken_at": iso(x.taken_at), "metrics": x.metrics} for x in snaps[1:]],
        "channel_baseline": baseline,
        "script": {"lines": lines},
        "beats": handoff.get("beats") or [],
        "brief": {
            "topic": brief.get("topic") or (prd.topic if prd else video.title),
            "angle": brief.get("angle"),
            "markets": brief.get("markets") or (prd.markets if prd else []),
            "hook": (brief.get("hook_options") or [None])[0],
        },
        "predicted": (rev.scorecard or {}).get("predicted") if rev else None,
        "retention_drops": retention_drops(latest.get("retention") or [], duration, lines),
        "checkpoint_h": checkpoint_h,
    }
    out = await run_role(ctx, owner, owner_id, f"analyst:{vid}:{checkpoint_h:g}", "analyst", inp, files)
    out = {**out, "video_id": vid}
    for drop in out.get("retention_drops") or []:  # the analyst may leave the mapping to control
        if isinstance(drop, dict) and isinstance(drop.get("t_s"), int | float) and lines and not drop.get("line_id"):
            drop.update({k: v for k, v in line_at(lines, drop["t_s"]).items() if not drop.get(k)})
    with ctx.session() as s:
        row = Diagnosis(
            video_id=vid,
            production_id=prd.id if prd else None,
            checkpoint_h=checkpoint_h,
            as_of=parse_dt(out.get("as_of")) or now(),
            data=out,
            created_at=now(),
        )
        s.add(row)
        emit(
            s,
            "video.diagnosed",
            prd.id if prd else None,
            {"video_id": vid, "checkpoint_h": checkpoint_h, "verdict": out.get("verdict")},
        )
        checkpoints = config.autopilot(s, ctx.files)["analytics_checkpoints_h"]
        current = s.get(Production, prd.id) if prd else None
        if current is not None and current.state == "monitoring" and checkpoints and checkpoint_h >= max(checkpoints):
            move(s, current, "done", f"diagnosed at the last checkpoint ({checkpoint_h:g} h)")
        s.commit()
    return {"video_id": vid, "checkpoint_h": checkpoint_h, "verdict": out.get("verdict")}
