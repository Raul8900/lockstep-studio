"""Research, analytics, diagnosis and learning runs (crons and manual buttons).

A task is a row the worker runs. A runner keeps its checkpoints in `task.data` and the brain runs in
flight in `task.pending`, so a task that waits for Claude (claude_unavailable → `waiting` until
`retry_at`) or outlives a restart resumes where it stopped without paying twice.
"""

from __future__ import annotations

import logging
from collections.abc import Awaitable, Callable
from datetime import timedelta

from sqlalchemy import select
from sqlalchemy.orm import Session

from . import config, learning, monitoring, research
from .clients import ClaudeUnavailable, ServiceError
from .core import Ctx, StepFailed, emit, run_role
from .ids import new_id
from .models import Diagnosis, Task
from .timeutil import iso, now, parse_dt

log = logging.getLogger(__name__)

KINDS = ("research", "analytics", "diagnosis", "learning")
OPEN = ("queued", "running", "waiting")
CLAUDE_RETRY_DEFAULT = timedelta(minutes=30)


def enqueue(
    s: Session, kind: str, trigger: str, params: dict | None = None, key: str | None = None
) -> tuple[Task, bool]:
    """A new task, or the open one of the same kind (and key): one at a time."""
    for task in s.scalars(select(Task).where(Task.kind == kind, Task.state.in_(OPEN))):
        if (task.params or {}).get("key") == key:
            return task, False
    task = Task(
        id=new_id("task"),
        kind=kind,
        state="queued",
        trigger=trigger,
        params={**(params or {}), "key": key},
        data={},
        pending={},
        created_at=now(),
    )
    s.add(task)
    emit(s, "task.queued", None, {"task_id": task.id, "kind": kind, "trigger": trigger})
    return task, True


def _finish(
    ctx: Ctx, task_id: str, state: str, *, result: dict | None = None, error: dict | None = None, retry_at=None
) -> None:
    with ctx.session() as s:
        task = s.get(Task, task_id)
        task.state, task.result, task.error, task.retry_at = state, result, error, retry_at
        task.finished_at = None if state == "waiting" else now()
        emit(
            s, f"task.{state}", None, {"task_id": task.id, "kind": task.kind, "error": error, "retry_at": iso(retry_at)}
        )
        s.commit()


async def run(ctx: Ctx, task_id: str) -> None:
    with ctx.session() as s:
        task = s.get(Task, task_id)
        if task is None or task.state not in ("queued", "waiting") or (task.retry_at and task.retry_at > now()):
            return
        task.state, task.retry_at, task.error = "running", None, None
        task.started_at = task.started_at or now()
        emit(s, "task.running", None, {"task_id": task.id, "kind": task.kind})
        s.commit()
        kind = task.kind
    try:
        result = await RUNNERS[kind](ctx, task_id)
    except ClaudeUnavailable as exc:
        _finish(ctx, task_id, "waiting", error=exc.to_dict(), retry_at=exc.retry_at or now() + CLAUDE_RETRY_DEFAULT)
    except StepFailed as exc:
        _finish(ctx, task_id, "failed", error=exc.error)
    except ServiceError as exc:
        _finish(ctx, task_id, "failed", error=exc.to_dict())
    except Exception as exc:
        log.exception("task %s (%s) failed", task_id, kind)
        _finish(ctx, task_id, "failed", error={"code": "internal", "message": f"{type(exc).__name__}: {exc}"})
    else:
        _finish(ctx, task_id, "succeeded", result=result)


# ----------------------------------------------------------------------------- learning (step 9)


async def run_learning(ctx: Ctx, task_id: str) -> dict:
    """Decay and retire, ask the learner (when there is new evidence), calibrate, re-fit markets."""
    with ctx.session() as s:
        task, at = s.get(Task, task_id), now()
        ap = config.autopilot(s, ctx.files)
        retired = learning.decay_and_retire(s, ap, at)
        inp = learning.learner_input(s, ap, at)
        last_run = parse_dt((config.get_setting(s, "learning", {}) or {}).get("learner_ran_at"))
        query = select(Diagnosis.id).limit(1)
        new_evidence = s.scalar(query.where(Diagnosis.created_at > last_run) if last_run else query) is not None
        # The learner costs a Claude run: ask it only when there is something new to learn from (or the
        # owner insists, or a run is already in flight).
        ask = bool((task.params or {}).get("force") or new_evidence or task.pending)
        ask = ask and bool(inp["diagnoses"] or inp["productions"] or inp["learnings"])
        s.commit()
    changes: dict = {"added": [], "confirmed": [], "retired": []}
    if ask:
        out = await run_role(ctx, Task, task_id, "learner", "learner", inp)
        with ctx.session() as s:
            changes = learning.apply_learner(s, out, now())
            config.put_setting(s, "learning", {"learner_ran_at": iso(now())})
            s.commit()
    with ctx.session() as s:
        calibration = learning.calibrate(s, ctx.files, now())
        refit = learning.refit_markets(s, ctx.files, config.autopilot(s, ctx.files), now())
        emit(s, "learning.updated", None, {**changes, "decayed_out": retired})
        s.commit()
    return {
        "learner": "ran" if ask else "skipped (no new diagnoses)",
        **changes,
        "retired": [*retired, *changes["retired"]],
        "calibration": {"active": calibration["active"], "n_videos": calibration["n_videos"]},
        "markets_refit": {"active": refit["active"], "n_videos": refit["n_videos"]},
    }


RUNNERS: dict[str, Callable[[Ctx, str], Awaitable[dict]]] = {
    "research": research.run,
    "analytics": monitoring.run_analytics,
    "diagnosis": monitoring.run_diagnosis,
    "learning": run_learning,
}
