"""The dashboard API (contract I; web proxies it at /api).

Every route is `async` and does its database work without awaiting in between, so it never
interleaves with the worker, which runs in the same event loop (see productions.py).
"""

from __future__ import annotations

import asyncio
import json
from collections.abc import Callable
from datetime import timedelta
from pathlib import Path
from typing import Any, Literal

import httpx
from fastapi import APIRouter, Body, Request
from fastapi.responses import FileResponse, StreamingResponse
from pydantic import BaseModel, ConfigDict, Field
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from . import config, productions, status, tasks, views
from .clients import ServiceError
from .core import ActionError, Ctx
from .models import Diagnosis, Event, Learning, Opportunity, Production, Revision, Snapshot, Task, Video
from .timeutil import iso, now, parse_dt

router = APIRouter(prefix="/api")
ACTIVE = (
    "briefing",
    "producing",
    "scoring",
    "revising",
    "finalizing",
    "awaiting_approval",
    "uploading",
    "needs_attention",
)
SSE_HEADERS = {"Cache-Control": "no-cache", "X-Accel-Buffering": "no"}


def ctx_of(request: Request) -> Ctx:
    return request.app.state.ctx


def found(s: Session, model: type, key: str, what: str):
    row = s.get(model, key)
    if row is None:
        raise ActionError(404, "not_found", f"no {what} {key}")
    return row


def max_attempts(s: Session, ctx: Ctx) -> int:
    return config.autopilot(s, ctx.files)["upload_max_attempts"]


# ----------------------------------------------------------------------------- request bodies


class Strict(BaseModel):
    model_config = ConfigDict(extra="forbid")


class CreateProduction(Strict):
    topic: str = Field(min_length=2, max_length=300)
    angle: str | None = Field(default=None, max_length=1000)
    markets: list[str | dict] | None = None
    notes: str | None = Field(default=None, max_length=5000)


class Revise(BaseModel):
    notes_md: str | None = Field(default=None, max_length=10000)
    notes: str | None = Field(default=None, max_length=10000)


class RevisionChoice(BaseModel):
    revision: int | None = Field(default=None, ge=0)


class MarkUploaded(BaseModel):
    video_url: str = Field(min_length=11, max_length=500)


class FinalKitEdit(Strict):
    title: str | None = None
    title_alternates: list[str] | None = None
    description: str | None = None
    tags: list[str] | None = None
    hashtags: list[str] | None = None
    category: str | None = None
    default_language: str | None = None
    localizations: list[dict] | None = None
    thumbnail_path: str | None = None
    pinned_comment: str | None = None
    schedule_at: str | None = None
    visibility: Literal["public", "unlisted", "private"] | None = None


class SyncRequest(BaseModel):
    period: Literal["last_7_days", "last_28_days", "last_90_days", "lifetime"] = "last_28_days"
    video_ids: list[str] | None = None


class LearningRun(BaseModel):
    force: bool = False


class LearningPatch(Strict):
    statement: str | None = Field(default=None, min_length=3, max_length=2000)
    scope: str | None = Field(default=None, max_length=64)
    confidence: float | None = Field(default=None, ge=0, le=1)
    applies_to: list[str] | None = None
    status: Literal["active", "retired"] | None = None


class MarketEdit(Strict):
    code: str
    weight: float | None = Field(default=None, ge=0, le=1)
    enabled: bool | None = None


class SettingsEdit(Strict):
    autopilot: dict | None = None
    markets: list[MarketEdit] | None = None


# ----------------------------------------------------------------------------- overview and status


@router.get("/status")
async def get_status(request: Request, fresh: bool = False) -> dict:
    return await status.collect(ctx_of(request), fresh=fresh)


def _alerts(s: Session, st: dict) -> list[dict]:
    alerts = []
    for prd in s.scalars(
        select(Production)
        .where(Production.state.in_(("needs_attention", "awaiting_approval")))
        .order_by(Production.updated_at.desc())
    ):
        link = f"/productions/{prd.id}"
        if prd.state == "awaiting_approval":
            alerts.append({"level": "info", "message": f"{prd.topic}: ready to upload", "link": link})
            continue
        message = (prd.error or {}).get("message") or prd.attention_reason
        level = "warning" if prd.attention_reason == "claude_unavailable" else "error"
        alerts.append({"level": level, "message": f"{prd.topic}: {prd.attention_reason} — {message}", "link": link})
    for name, svc in st["services"].items():
        if not svc["ok"]:
            alerts.append({"level": "error", "message": f"{name} does not answer", "link": "/settings"})
    accounts = (st.get("claude") or {}).get("accounts")
    if accounts is not None and not any(a.get("logged_in") and not _cooling(a) for a in accounts):
        alerts.append({"level": "warning", "message": "no Claude account is signed in and free", "link": "/settings"})
    if st.get("youtube") and not (st["youtube"].get("youtube") or {}).get("logged_in"):
        alerts.append(
            {"level": "warning", "message": "YouTube is not signed in in the Airtime Chrome", "link": "/settings"}
        )
    for task in s.scalars(select(Task).where(Task.state == "failed", Task.finished_at >= now() - timedelta(days=1))):
        alerts.append(
            {
                "level": "warning",
                "message": f"the {task.kind} run failed: {(task.error or {}).get('message')}",
                "link": None,
            }
        )
    return alerts


def _cooling(account: dict) -> bool:
    until = parse_dt(account.get("cooling_down_until"))
    return until is not None and until > now()


@router.get("/overview")
async def overview(request: Request) -> dict:
    ctx = ctx_of(request)
    st = await status.collect(ctx)
    with ctx.session() as s:
        active = list(
            s.scalars(select(Production).where(Production.state.in_(ACTIVE)).order_by(Production.created_at.desc()))
        )
        queued = s.scalar(select(func.count()).select_from(Production).where(Production.state == "queued"))
        snap = s.scalar(select(Snapshot).order_by(Snapshot.taken_at.desc()).limit(1))
        per_market: dict[str, dict] = {}
        if snap is not None:
            for video in s.scalars(select(Video).where(Video.last_snapshot_at == snap.taken_at)):
                for row in (video.latest or {}).get("by_country") or []:
                    m = per_market.setdefault(row.get("country"), {"views": 0.0, "revenue": 0.0})
                    m["views"] += row.get("views") or 0
                    m["revenue"] += row.get("estimated_revenue_usd") or 0
        channel = snap.channel if snap else {}
        views_, revenue = channel.get("views"), channel.get("estimated_revenue_usd")
        session = ((st.get("youtube") or {}).get("youtube")) or {}
        return {
            "pipeline": {
                "active": views.summaries(s, active),
                "queued": queued,
                "next_runs": ctx.worker.next_runs() if ctx.worker else [],
                "last_research_at": (config.get_setting(s, "research", {}) or {}).get("last_research_at"),
            },
            "channel": {
                "connected": bool(session.get("logged_in")),
                "channel_name": session.get("channel_name"),
                "subscribers": channel.get("subscribers"),
                "views_28d": views_,
                "watch_hours_28d": channel.get("watch_hours"),
                "revenue_28d_usd": revenue,
                "rpm_28d_usd": round(revenue / views_ * 1000, 3) if revenue is not None and views_ else None,
                "as_of": iso(snap.taken_at) if snap else None,
            },
            "markets": [
                {
                    "code": m["code"],
                    "name": m["name"],
                    "weight": m["weight"],
                    "enabled": m["enabled"],
                    "views_28d": per_market.get(m["code"], {}).get("views") if snap else None,
                    "revenue_28d_usd": per_market.get(m["code"], {}).get("revenue") if snap else None,
                }
                for m in config.markets(s, ctx.files)
            ],
            "alerts": _alerts(s, st),
        }


@router.post("/claude/accounts/{account_id}/refresh")
async def refresh_account(request: Request, account_id: str) -> Any:
    ctx = ctx_of(request)
    body = await ctx.clients.brain.post(f"/v1/accounts/{account_id}/refresh", timeout=60)
    ctx.status_cache = {}
    return body


@router.get("/claude/accounts")
async def claude_accounts(request: Request) -> Any:
    return await ctx_of(request).clients.brain.get("/v1/accounts")


@router.post("/youtube/calibrate")
async def calibrate_youtube(request: Request) -> Any:
    """The calibration dry run (addendum G): every Studio selector checked; leaves a private draft."""
    return await ctx_of(request).clients.youtube.post("/v1/calibrate", timeout=900)


# ----------------------------------------------------------------------------- tasks (manual buttons)


def _start_task(request: Request, kind: str, params: dict | None = None, key: str | None = None) -> dict:
    ctx = ctx_of(request)
    with ctx.session() as s:
        task, _ = tasks.enqueue(s, kind, "manual", params, key)
        s.commit()
        out = views.task(task)
    if ctx.worker:
        ctx.worker.kick()
    return out


@router.post("/research/run", status_code=202)
async def run_research(request: Request) -> dict:
    return _start_task(request, "research")


@router.post("/analytics/sync", status_code=202)
async def sync_analytics(request: Request, body: SyncRequest | None = Body(default=None)) -> dict:
    return _start_task(request, "analytics", (body or SyncRequest()).model_dump(exclude_none=True))


@router.post("/learning/run", status_code=202)
async def run_learning(request: Request, body: LearningRun | None = Body(default=None)) -> dict:
    return _start_task(request, "learning", {"force": (body or LearningRun()).force})


@router.post("/videos/{video_id}/diagnose", status_code=202)
async def diagnose_video(request: Request, video_id: str) -> dict:
    with ctx_of(request).session() as s:
        found(s, Video, video_id, "video")
    return _start_task(request, "diagnosis", {"video_id": video_id}, key=video_id)


@router.get("/tasks")
async def list_tasks(request: Request, kind: str | None = None, limit: int = 50) -> list[dict]:
    with ctx_of(request).session() as s:
        query = select(Task).order_by(Task.created_at.desc()).limit(min(max(limit, 1), 500))
        if kind:
            query = query.where(Task.kind == kind)
        return [views.task(t) for t in s.scalars(query)]


@router.get("/tasks/{task_id}")
async def get_task(request: Request, task_id: str) -> dict:
    with ctx_of(request).session() as s:
        return views.task(found(s, Task, task_id, "task"))


# ----------------------------------------------------------------------------- opportunities


@router.get("/opportunities")
async def list_opportunities(request: Request, status: str | None = None, market: str | None = None) -> list[dict]:
    with ctx_of(request).session() as s:
        query = select(Opportunity).order_by(Opportunity.created_at.desc(), Opportunity.priority.desc()).limit(500)
        if status:
            query = query.where(Opportunity.status == status)
        rows = [views.opportunity(o) for o in s.scalars(query)]
    if market:
        rows = [o for o in rows if any((m or {}).get("code") == market.upper() for m in o.get("markets") or [])]
    return rows


@router.post("/opportunities/{opportunity_id}/produce", status_code=201)
async def produce(request: Request, opportunity_id: str) -> dict:
    ctx = ctx_of(request)
    with ctx.session() as s:
        prd = productions.from_opportunity(s, ctx, found(s, Opportunity, opportunity_id, "opportunity"))
        s.commit()
        out = views.detail(s, prd, max_attempts(s, ctx))
    if ctx.worker:
        ctx.worker.kick()
    return out


@router.post("/opportunities/{opportunity_id}/dismiss")
async def dismiss(request: Request, opportunity_id: str) -> dict:
    with ctx_of(request).session() as s:
        opp = found(s, Opportunity, opportunity_id, "opportunity")
        if opp.status not in ("new", "expired"):
            raise ActionError(409, "invalid_state", f"the opportunity is {opp.status}")
        opp.status = "dismissed"
        s.commit()
        return views.opportunity(opp)


@router.get("/signals")
async def signals(request: Request, market: str | None = None, max_age_h: int | None = None) -> Any:
    ctx = ctx_of(request)
    with ctx.session() as s:
        codes = (
            market.upper() if market else ",".join(m["code"] for m in config.markets(s, ctx.files, enabled_only=True))
        )
    params = {"markets": codes, **({"max_age_h": max_age_h} if max_age_h else {})}
    return await ctx.clients.scout.get("/v1/signals", params=params)


# ----------------------------------------------------------------------------- productions


@router.post("/productions", status_code=201)
async def create_production(request: Request, body: CreateProduction) -> dict:
    ctx = ctx_of(request)
    with ctx.session() as s:
        prd = productions.create(s, ctx, topic=body.topic, angle=body.angle, markets=body.markets, notes=body.notes)
        s.commit()
        out = views.detail(s, prd, max_attempts(s, ctx))
    if ctx.worker:
        ctx.worker.kick()
    return out


@router.get("/productions")
async def list_productions(request: Request, state: str | None = None, limit: int = 100) -> list[dict]:
    with ctx_of(request).session() as s:
        query = select(Production).order_by(Production.created_at.desc()).limit(min(max(limit, 1), 500))
        if state:
            query = query.where(Production.state.in_(state.split(",")))
        return views.summaries(s, list(s.scalars(query)))


@router.get("/productions/{pid}")
async def get_production(request: Request, pid: str) -> dict:
    ctx = ctx_of(request)
    with ctx.session() as s:
        return views.detail(s, found(s, Production, pid, "production"), max_attempts(s, ctx))


async def _act(request: Request, pid: str, action: Callable[[Session, Ctx, Production], None]) -> dict:
    ctx = ctx_of(request)
    with ctx.session() as s:
        prd = found(s, Production, pid, "production")
        before, job_id = prd.state, prd.job_id
        action(s, ctx, prd)
        s.commit()
        out = views.detail(s, prd, max_attempts(s, ctx))
    if ctx.worker and prd.state != before:
        if before in productions.DRIVEN:
            ctx.worker.cancel(f"prd:{pid}")  # its step is over: stop waiting for it
        ctx.worker.kick()
    if prd.state == "cancelled" and job_id and before in productions.WORK:
        try:
            await ctx.clients.engine.post(f"/v1/jobs/{job_id}/cancel", timeout=10)
        except ServiceError:
            pass  # the job is finished or the bridge is down; nothing waits for it any more
    return out


@router.post("/productions/{pid}/cancel")
async def cancel(request: Request, pid: str) -> dict:
    return await _act(request, pid, lambda s, ctx, prd: productions.cancel(s, prd))


@router.post("/productions/{pid}/retry")
async def retry(request: Request, pid: str) -> dict:
    return await _act(request, pid, lambda s, ctx, prd: productions.retry(s, ctx, prd))


@router.post("/productions/{pid}/upload")
async def upload(request: Request, pid: str, body: RevisionChoice | None = Body(default=None)) -> dict:
    revision = (body or RevisionChoice()).revision
    return await _act(request, pid, lambda s, ctx, prd: productions.approve_upload(s, ctx, prd, revision))


@router.post("/productions/{pid}/choose")
async def choose(request: Request, pid: str, body: RevisionChoice) -> dict:
    if body.revision is None:
        raise ActionError(422, "invalid_request", "revision is required")
    return await _act(request, pid, lambda s, ctx, prd: productions.choose(s, prd, body.revision))


@router.post("/productions/{pid}/revise")
async def revise(request: Request, pid: str, body: Revise | None = Body(default=None)) -> dict:
    notes = (body.notes_md or body.notes) if body else None
    return await _act(request, pid, lambda s, ctx, prd: productions.request_revision(s, prd, notes))


@router.post("/productions/{pid}/rescore")
async def rescore(request: Request, pid: str, body: RevisionChoice | None = Body(default=None)) -> dict:
    revision = (body or RevisionChoice()).revision
    return await _act(request, pid, lambda s, ctx, prd: productions.rescore(s, prd, revision))


@router.put("/productions/{pid}/final-kit")
async def edit_final_kit(request: Request, pid: str, body: FinalKitEdit) -> dict:
    edit = body.model_dump(exclude_unset=True)
    if edit.get("thumbnail_path") and not _under_data(ctx_of(request), edit["thumbnail_path"]):
        raise ActionError(422, "invalid_request", "thumbnail_path must be a file under the data folder")
    return await _act(request, pid, lambda s, ctx, prd: productions.edit_final_kit(s, prd, edit))


@router.post("/productions/{pid}/mark-uploaded")
async def mark_uploaded(request: Request, pid: str, body: MarkUploaded) -> dict:
    return await _act(request, pid, lambda s, ctx, prd: productions.mark_uploaded(s, ctx, prd, body.video_url))


@router.get("/productions/{pid}/live")
async def live(request: Request, pid: str, after: int | None = None) -> StreamingResponse:
    """The engine job's events (contract D), passed through as server-sent events."""
    ctx = ctx_of(request)
    with ctx.session() as s:
        job_id = found(s, Production, pid, "production").job_id
    if not job_id:
        raise ActionError(404, "no_job", "the engine has not started on this production")
    if after is None:
        after = int(request.headers.get("last-event-id") or 0)
    engine = ctx.clients.engine

    async def stream():
        try:
            async with engine.http.stream(
                "GET", f"/v1/jobs/{job_id}/events", params={"after": after}, timeout=httpx.Timeout(10, read=None)
            ) as response:
                if response.status_code >= 400:
                    yield _sse({"type": "error", "data": {"status": response.status_code}})
                    return
                async for chunk in response.aiter_raw():
                    yield chunk
        except httpx.HTTPError as exc:
            yield _sse({"type": "error", "data": {"message": f"the engine stream ended ({type(exc).__name__})"}})

    return StreamingResponse(stream(), media_type="text/event-stream", headers=SSE_HEADERS)


# ----------------------------------------------------------------------------- videos and analytics


@router.get("/videos")
async def list_videos(request: Request) -> list[dict]:
    with ctx_of(request).session() as s:
        videos = list(s.scalars(select(Video).order_by(Video.published_at.desc().nulls_last()).limit(500)))
        latest: dict[str, Diagnosis] = {}
        for d in s.scalars(select(Diagnosis).order_by(Diagnosis.created_at)):
            latest[d.video_id] = d
        return [views.video_summary(v, latest.get(v.video_id)) for v in videos]


@router.get("/videos/{video_id}")
async def get_video(request: Request, video_id: str) -> dict:
    with ctx_of(request).session() as s:
        return views.video_detail(s, found(s, Video, video_id, "video"))


# ----------------------------------------------------------------------------- playbook and calibration


@router.get("/learnings")
async def list_learnings(request: Request, status: str | None = None) -> list[dict]:
    ctx = ctx_of(request)
    with ctx.session() as s:
        timing, at = config.autopilot(s, ctx.files)["timing"], now()
        query = select(Learning).order_by(Learning.created_at.desc())
        if status:
            query = query.where(Learning.status == status)
        rows = [views.learning(x, timing["half_life_days"], timing["max_age_days"], at) for x in s.scalars(query)]
    return sorted(rows, key=lambda r: (r["status"] != "active", -r["current_weight"]))


@router.patch("/learnings/{learning_id}")
async def edit_learning(request: Request, learning_id: str, body: LearningPatch) -> dict:
    ctx = ctx_of(request)
    with ctx.session() as s:
        x = found(s, Learning, learning_id, "learning")
        edit = body.model_dump(exclude_unset=True)
        for key in ("statement", "scope", "confidence", "applies_to"):
            if key in edit and edit[key] is not None:
                setattr(x, key, edit[key])
        if edit.get("status") == "retired" and x.status == "active":
            x.status, x.retired_at, x.retired_reason = "retired", now(), "retired by the owner"
        elif edit.get("status") == "active" and x.status == "retired":  # the owner vouches for it again
            x.status, x.retired_at, x.retired_reason, x.last_confirmed_at = "active", None, None, now()
        s.commit()
        timing = config.autopilot(s, ctx.files)["timing"]
        return views.learning(x, timing["half_life_days"], timing["max_age_days"], now())


@router.get("/calibration")
async def calibration(request: Request) -> dict:
    ctx = ctx_of(request)
    with ctx.session() as s:
        rubric = config.rubric(s, ctx.files)
        rows = []
        for prd, video in s.execute(
            select(Production, Video)
            .join(Video, Video.video_id == Production.video_id)
            .order_by(Video.published_at.desc().nulls_last())
            .limit(100)
        ).all():
            card = s.scalar(
                select(Revision.scorecard).where(
                    Revision.production_id == prd.id, Revision.revision == prd.chosen_revision
                )
            )
            metrics = (video.latest or {}).get("metrics") or {}
            rows.append(
                {
                    "production_id": prd.id,
                    "video_id": video.video_id,
                    "title": video.title,
                    "published_at": iso(video.published_at),
                    "total": (card or {}).get("total"),
                    "scores": {d["id"]: d["score"] for d in (card or {}).get("dimensions") or []},
                    "predicted": (card or {}).get("predicted"),
                    "actual": {
                        k: metrics.get(k)
                        for k in ("views", "avg_view_pct", "viewed_vs_swiped_pct", "estimated_revenue_usd")
                    },
                }
            )
        return {
            "rubric": rubric,
            "calibration": config.get_setting(s, "calibration")
            or {"active": False, "n_videos": 0, "min_videos": ctx.files.rubric["calibration"]["min_videos"]},
            "markets_refit": config.get_setting(s, "market_refit") or {"active": False, "n_videos": 0},
            "markets": config.markets(s, ctx.files),
            "videos": rows,
        }


# ----------------------------------------------------------------------------- settings


def _settings(s: Session, ctx: Ctx) -> dict:
    return {
        "autopilot": config.autopilot(s, ctx.files),
        "edited": config.get_setting(s, "autopilot", {}),
        "defaults": {"autopilot": ctx.files.autopilot},
        "markets": config.markets(s, ctx.files),
        "rubric": config.rubric(s, ctx.files),
        "translate_to": ctx.files.translate_to,
        "fake": ctx.env.airtime_fake,
    }


@router.get("/settings")
async def get_settings(request: Request) -> dict:
    ctx = ctx_of(request)
    with ctx.session() as s:
        return _settings(s, ctx)


@router.put("/settings")
async def put_settings(request: Request, body: SettingsEdit) -> dict:
    """Edits merge over the current settings; only what differs from the YAML defaults is stored."""
    ctx = ctx_of(request)
    with ctx.session() as s:
        if body.autopilot is not None:
            merged = config.deep_merge(config.autopilot(s, ctx.files), body.autopilot)
            if errors := config.autopilot_errors(merged):
                raise ActionError(422, "invalid_settings", "; ".join(errors), {"errors": errors})
            config.put_setting(s, "autopilot", config.diff(merged, ctx.files.autopilot))
        if body.markets is not None:
            current = {m["code"]: m for m in config.markets(s, ctx.files)}
            overrides = config.get_setting(s, "markets", {}) or {}
            for edit in body.markets:
                code = edit.code.upper()
                if code not in current:
                    raise ActionError(422, "invalid_settings", f"unknown market {code}")
                row = dict(overrides.get(code, {}))
                fields = edit.model_dump(exclude_unset=True)
                if "weight" in fields and (fields["weight"] is None or fields["weight"] != current[code]["weight"]):
                    row["weight"] = fields["weight"]  # None clears the override
                if fields.get("enabled") is not None:
                    row["enabled"] = fields["enabled"]
                overrides[code] = {k: v for k, v in row.items() if v is not None}
            config.put_setting(s, "markets", {k: v for k, v in overrides.items() if v})
        s.commit()
        out = _settings(s, ctx)
    if ctx.worker:
        ctx.worker.reschedule()
        ctx.worker.kick()
    return out


# ----------------------------------------------------------------------------- streams and files


def _sse(event: dict, seq: int | None = None) -> str:
    head = f"id: {seq}\n" if seq is not None else ""
    return f"{head}data: {json.dumps(event, separators=(',', ':'), default=str)}\n\n"


@router.get("/events")
async def events(request: Request, after: int | None = None) -> StreamingResponse:
    """Server-sent events {seq, at, type, production_id, data} after `after` (or Last-Event-ID)."""
    ctx = ctx_of(request)
    if after is None:
        after = int(request.headers.get("last-event-id") or 0)

    async def stream():
        last, idle = after, 0
        yield ": connected\n\n"
        while not await request.is_disconnected():
            with ctx.session() as s:
                rows = list(s.scalars(select(Event).where(Event.seq > last).order_by(Event.seq).limit(200)))
            for e in rows:
                last = e.seq
                yield _sse(
                    {"seq": e.seq, "at": iso(e.at), "type": e.type, "production_id": e.production_id, "data": e.data},
                    e.seq,
                )
            if not rows:
                idle += 1
                if idle % 15 == 0:
                    yield ": keep-alive\n\n"
                await asyncio.sleep(1)

    return StreamingResponse(stream(), media_type="text/event-stream", headers=SSE_HEADERS)


def _under_data(ctx: Ctx, path: str) -> Path | None:
    root = ctx.env.airtime_data_dir.resolve()
    target = (root / path).resolve() if not Path(path).is_absolute() else Path(path).resolve()
    return target if target.is_relative_to(root) and target.is_file() else None


@router.get("/files")
async def files(request: Request, path: str) -> FileResponse:
    """A file under the data folder (Range requests work, so video can be scrubbed)."""
    target = _under_data(ctx_of(request), path)
    if target is None:
        raise ActionError(404, "not_found", "no such file under the data folder")
    return FileResponse(target)
