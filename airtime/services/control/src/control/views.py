"""The JSON the dashboard reads (contract I, contracts/control-api.schema.json)."""

from __future__ import annotations

from datetime import datetime

from sqlalchemy import select
from sqlalchemy.orm import Session

from . import learning as learning_mod
from .models import Diagnosis, Learning, Opportunity, Production, Revision, Task, Video, VideoSnapshot
from .timeutil import iso


def summary(prd: Production, revs: list[Revision]) -> dict:
    scores = [r.scorecard["total"] for r in revs if r.scorecard]
    return {
        "production_id": prd.id,
        "state": prd.state,
        "attention_reason": prd.attention_reason,
        "topic": prd.topic,
        "angle": prd.angle,
        "markets": prd.markets or [],
        "source": prd.source,
        "opportunity_id": prd.opportunity_id,
        "revision": revs[-1].revision if revs else None,
        "best_score": max(scores) if scores else None,
        "video_id": prd.video_id,
        "retry_at": iso(prd.retry_at),
        "created_at": iso(prd.created_at),
        "updated_at": iso(prd.updated_at),
    }


def summaries(s: Session, prds: list[Production]) -> list[dict]:
    by_prd: dict[str, list[Revision]] = {p.id: [] for p in prds}
    if prds:
        for rev in s.scalars(
            select(Revision).where(Revision.production_id.in_(list(by_prd))).order_by(Revision.revision)
        ):
            by_prd[rev.production_id].append(rev)
    return [summary(p, by_prd[p.id]) for p in prds]


def upload(prd: Production, max_attempts: int) -> dict | None:
    if prd.upload is None:
        return None
    return {
        "max_attempts": max_attempts,
        "video_id": prd.video_id,
        "url": prd.video_url,
        "manual": False,
        **prd.upload,
        "attempts": prd.upload.get("attempts") or [],
    }


def detail(s: Session, prd: Production, max_attempts: int) -> dict:
    revs = list(s.scalars(select(Revision).where(Revision.production_id == prd.id).order_by(Revision.revision)))
    opp = s.get(Opportunity, prd.opportunity_id) if prd.opportunity_id else None
    return {
        **summary(prd, revs),
        "notes": prd.notes,
        "opportunity": opportunity(opp) if opp else None,
        "brief": prd.brief,
        "engine": prd.engine or ({"job_id": prd.job_id} if prd.job_id else None),
        "revisions": [
            {
                "revision": r.revision,
                "state": r.state,
                "handoff": r.handoff,
                "scorecard": r.scorecard,
                "review_notes": r.review_notes,
                "critic": r.critic,
                "created_at": iso(r.created_at),
            }
            for r in revs
        ],
        "chosen_revision": prd.chosen_revision,
        "approved": prd.approved,
        "final_kit": prd.final_kit,
        "upload": upload(prd, max_attempts),
        "video_url": prd.video_url,
        "schedule_at": iso(prd.schedule_at),
        "published_at": iso(prd.published_at),
        "error": prd.error,
        "timeline": prd.timeline or [],
    }


def opportunity(o: Opportunity) -> dict:
    return {
        **o.data,
        "opportunity_id": o.id,
        "status": o.status,
        "topic": o.topic,
        "angle": o.angle,
        "format": o.format,
        "priority": o.priority,
        "task_id": o.task_id,
        "expires_at": iso(o.expires_at),
        "created_at": iso(o.created_at),
        "updated_at": iso(o.updated_at),
    }


def task(t: Task) -> dict:
    return {
        "task_id": t.id,
        "kind": t.kind,
        "state": t.state,
        "trigger": t.trigger,
        "params": {k: v for k, v in (t.params or {}).items() if k != "key"},
        "result": t.result,
        "error": t.error,
        "retry_at": iso(t.retry_at),
        "created_at": iso(t.created_at),
        "started_at": iso(t.started_at),
        "finished_at": iso(t.finished_at),
    }


def _diagnosis(d: Diagnosis | None) -> dict | None:
    return None if d is None else {**d.data, "checkpoint_h": d.checkpoint_h, "created_at": iso(d.created_at)}


def video_summary(v: Video, latest: Diagnosis | None) -> dict:
    return {
        "video_id": v.video_id,
        "title": v.title,
        "published_at": iso(v.published_at),
        "is_short": v.is_short,
        "production_id": v.production_id,
        "metrics": (v.latest or {}).get("metrics") or {},
        "last_snapshot_at": iso(v.last_snapshot_at),
        "verdict": (latest.data or {}).get("verdict") if latest else None,
        "url": f"https://youtube.com/shorts/{v.video_id}" if v.is_short else f"https://youtu.be/{v.video_id}",
    }


def video_detail(s: Session, v: Video) -> dict:
    diagnoses = list(
        s.scalars(select(Diagnosis).where(Diagnosis.video_id == v.video_id).order_by(Diagnosis.created_at))
    )
    snaps = s.scalars(
        select(VideoSnapshot).where(VideoSnapshot.video_id == v.video_id).order_by(VideoSnapshot.taken_at)
    )
    prd = s.get(Production, v.production_id) if v.production_id else None
    rev = (
        s.scalar(select(Revision).where(Revision.production_id == prd.id, Revision.revision == prd.chosen_revision))
        if prd and prd.chosen_revision is not None
        else None
    )
    handoff = rev.handoff if rev else {}
    latest = v.latest or {}
    return {
        **video_summary(v, diagnoses[-1] if diagnoses else None),
        "snapshots": [{"taken_at": iso(x.taken_at), "period": x.period, "metrics": x.metrics} for x in snaps],
        "by_country": latest.get("by_country") or [],
        "traffic": latest.get("traffic_sources") or [],
        "retention": latest.get("retention") or [],
        "duration_s": (handoff.get("video") or {}).get("duration_s"),
        "script_lines": (handoff.get("script") or {}).get("lines") or [],
        "beats": handoff.get("beats") or [],
        "predicted": (rev.scorecard or {}).get("predicted") if rev else None,
        "diagnosis": _diagnosis(diagnoses[-1] if diagnoses else None),
        "diagnoses": [_diagnosis(d) for d in diagnoses],
    }


def learning(x: Learning, half_life_days: float, max_age_days: float, at: datetime) -> dict:
    active = x.status == "active"
    return {
        "id": x.id,
        "learning_id": x.id,
        "status": x.status,
        "scope": x.scope,
        "statement": x.statement,
        "evidence": x.evidence,
        "effect": x.effect,
        "confidence": x.confidence,
        "applies_to": x.applies_to,
        "source": x.source,
        "confirmations": x.confirmations,
        "current_weight": round(learning_mod.current_weight(x, half_life_days, at), 4) if active else 0.0,
        "expires_in_days": learning_mod.expires_in_days(x, max_age_days, at) if active else None,
        "created_at": iso(x.created_at),
        "last_confirmed_at": iso(x.last_confirmed_at),
        "retired_at": iso(x.retired_at),
        "retired_reason": x.retired_reason,
    }
