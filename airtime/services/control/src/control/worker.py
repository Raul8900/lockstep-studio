"""The worker: one loop in the API's event loop that moves productions and runs tasks, plus the crons.

Every tick (or sooner, when an action kicks it):
- a production waiting for Claude (needs_attention, claude_unavailable) goes back to its step once
  `retry_at` has passed; a scheduled video becomes `published` at its time;
- the oldest queued production starts when fewer than `limits.max_concurrent` are in production;
- each production in a driven state, and each queued or waiting task, gets one driver coroutine.

Crons (autopilot.yaml `schedules`, read in its `timezone`) fire by mode: `off` runs nothing on its
own, `assist` researches, syncs analytics and learns, `auto` also starts the day's productions.
"""

from __future__ import annotations

import asyncio
import logging
from collections.abc import Coroutine
from zoneinfo import ZoneInfo

from apscheduler.schedulers.asyncio import AsyncIOScheduler
from apscheduler.triggers.cron import CronTrigger
from sqlalchemy import or_, select

from . import config, productions, tasks
from .core import Ctx
from .models import Production, Task
from .timeutil import iso, now

log = logging.getLogger(__name__)

CRONS = {
    "research": "research_cron",
    "production": "production_cron",
    "analytics": "analytics_cron",
    "learning": "learning_cron",
}
MODES = {
    "off": (),
    "assist": ("research", "analytics", "learning"),
    "auto": ("research", "production", "analytics", "learning"),
}


def in_production(s) -> int:
    """Productions holding an engine slot: in a work state, or waiting for Claude in one."""
    rows = s.scalars(
        select(Production).where(
            or_(
                Production.state.in_(productions.WORK),
                (Production.state == "needs_attention") & (Production.attention_reason == "claude_unavailable"),
            )
        )
    )
    return sum(1 for p in rows if p.state in productions.WORK or p.resume_state in productions.WORK)


class Worker:
    def __init__(self, ctx: Ctx):
        self.ctx = ctx
        self.running: dict[str, asyncio.Task] = {}
        self.scheduler: AsyncIOScheduler | None = None
        self._wake = asyncio.Event()
        self._loop: asyncio.Task | None = None

    # ------------------------------------------------------------------ lifecycle

    async def start(self, *, loop: bool = True) -> None:
        self.recover()
        if loop:
            self.scheduler = AsyncIOScheduler(timezone="UTC")
            self.scheduler.start()
            self.reschedule()
            self._loop = asyncio.create_task(self._run(), name="control-worker")

    async def stop(self) -> None:
        if self.scheduler is not None:
            self.scheduler.shutdown(wait=False)
        pending = [t for t in [self._loop, *self.running.values()] if t is not None]
        for t in pending:
            t.cancel()
        await asyncio.gather(*pending, return_exceptions=True)

    def recover(self) -> None:
        """A task that was running when control stopped runs again (its checkpoints and run ids are kept)."""
        with self.ctx.session() as s:
            for task in s.scalars(select(Task).where(Task.state == "running")):
                task.state = "queued"
            s.commit()

    def kick(self) -> None:
        self._wake.set()

    async def _run(self) -> None:
        while True:
            try:
                await self.tick()
            except Exception:
                log.exception("worker tick failed")
            try:
                await asyncio.wait_for(self._wake.wait(), self.ctx.env.control_tick_s)
            except TimeoutError:
                pass
            self._wake.clear()

    # ------------------------------------------------------------------ one tick

    async def tick(self) -> None:
        at = now()
        with self.ctx.session() as s:
            ap = config.autopilot(s, self.ctx.files)
            for prd in s.scalars(
                select(Production).where(
                    Production.state == "needs_attention",
                    Production.attention_reason == "claude_unavailable",
                    Production.retry_at <= at,
                )
            ):
                productions.move(s, prd, prd.resume_state or "queued", "trying again: Claude may be available")
            for prd in s.scalars(
                select(Production).where(Production.state == "scheduled", Production.schedule_at <= at)
            ):
                productions.move(s, prd, "published", "the scheduled time has come", published_at=prd.schedule_at)
            room = ap["limits"]["max_concurrent"] - in_production(s)
            if room > 0:
                for prd in s.scalars(
                    select(Production).where(Production.state == "queued").order_by(Production.created_at).limit(room)
                ):
                    productions.move(s, prd, "briefing", "started")
            driven = [
                p.id
                for p in s.scalars(select(Production).where(Production.state.in_(productions.DRIVEN)))
                if p.retry_at is None or p.retry_at <= at
            ]
            runnable = [
                t.id
                for t in s.scalars(select(Task).where(Task.state.in_(("queued", "waiting"))))
                if t.retry_at is None or t.retry_at <= at
            ]
            s.commit()
        for pid in driven:
            self.spawn(f"prd:{pid}", productions.drive(self.ctx, pid))
        for tid in runnable:
            self.spawn(f"task:{tid}", tasks.run(self.ctx, tid))

    def spawn(self, key: str, coro: Coroutine) -> None:
        if key in self.running:
            coro.close()
            return
        task = asyncio.create_task(coro, name=key)
        self.running[key] = task

        def done(t: asyncio.Task) -> None:
            if self.running.get(key) is t:
                del self.running[key]
            if not t.cancelled() and t.exception() is not None:
                log.error("%s failed", key, exc_info=t.exception())
            self.kick()

        task.add_done_callback(done)

    def cancel(self, key: str) -> None:
        if (task := self.running.get(key)) is not None:
            task.cancel()

    # ------------------------------------------------------------------ crons

    def reschedule(self) -> None:
        if self.scheduler is None:
            return
        with self.ctx.session() as s:
            ap = config.autopilot(s, self.ctx.files)
        tz = ZoneInfo(ap["timezone"])
        for job, key in CRONS.items():
            self.scheduler.add_job(
                self.fire,
                CronTrigger.from_crontab(ap["schedules"][key], timezone=tz),
                args=[job],
                id=job,
                replace_existing=True,
                coalesce=True,
                max_instances=1,
                misfire_grace_time=3600,
            )

    def next_runs(self) -> list[dict]:
        if self.scheduler is None:
            return []
        with self.ctx.session() as s:
            mode = config.autopilot(s, self.ctx.files)["mode"]
        jobs = [j for j in self.scheduler.get_jobs() if j.id in MODES.get(mode, ())]
        return sorted(
            ({"job": j.id, "at": iso(j.next_run_time)} for j in jobs if j.next_run_time), key=lambda r: r["at"]
        )

    async def fire(self, job: str) -> None:
        with self.ctx.session() as s:
            ap = config.autopilot(s, self.ctx.files)
            if job not in MODES.get(ap["mode"], ()):
                return
            if job == "production":
                made = productions.autopilot(s, self.ctx, ap)
                log.info("autopilot started %d production(s)", len(made))
            else:
                tasks.enqueue(s, job, "cron", {"period": "last_28_days"} if job == "analytics" else None)
            s.commit()
        self.kick()
