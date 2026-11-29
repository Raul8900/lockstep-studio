"""Jobs: the queue, the state machine, the Claude sessions of each revision, the handoff, and recovery
after a restart. One job = one worktree; revision 0 makes the video, each later revision is a fresh
session in the same worktree with the ReviewNotes (the files on disk carry the state)."""

import asyncio
import logging
import os
import shutil
import sys
import time
import uuid
from datetime import timedelta
from pathlib import Path

from .accounts import AccountPool, NoAccount, child_env
from .db import Store
from .engine import Engine, EngineError
from .handoff import HandoffError, Schemas, build_handoff, qa_from_validation
from .prompts import BRIDGE_RULES, production_prompt, resume_note, revision_prompt
from .session import StreamReader, Watcher, claude_command, kill_strays, run_session
from .settings import Settings
from .util import iso, new_id, now, parse_iso, slugify, write_json

log = logging.getLogger("engine_bridge.jobs")

ACTIVE = ("queued", "preparing", "running", "revising", "packaging")
USAGE_KEYS = ("input_tokens", "output_tokens", "cache_read_input_tokens", "cache_creation_input_tokens")
RESUME_REASONS = {"rate_limited": "its Claude account hit a usage limit",
                  "auth_failed": "its Claude account was signed out"}


ACCOUNT_RECHECK_S = 300  # how often a job waiting for a Claude account asks again

class JobError(Exception):
    def __init__(self, code: str, message: str, status: int = 409, details=None):
        super().__init__(message)
        self.code, self.message, self.status, self.details = code, message, status, details


class JobManager:
    def __init__(self, settings: Settings, store: Store, pool: AccountPool, engine: Engine, schemas: Schemas):
        self.s, self.store, self.pool, self.engine, self.schemas = settings, store, pool, engine, schemas
        self._queue: asyncio.Queue[str] = asyncio.Queue()
        self._tasks: dict[str, asyncio.Task] = {}
        self._workers: list[asyncio.Task] = []
        self._wake = asyncio.Event()
        self._stopping = False
        self._live: dict[str, tuple[StreamReader, float]] = {}  # job id -> the session in flight

    # --- lifecycle --------------------------------------------------------------------------------
    async def start(self) -> None:
        self._recover()
        self._workers = [asyncio.create_task(self._worker()) for _ in range(self.s.max_concurrency)]
        self._workers.append(asyncio.create_task(self._housekeeping()))
        self.engine.doctor_soon(0)

    async def stop(self) -> None:
        """Stop sessions (their jobs stay active in the database and resume at the next start)."""
        self._stopping = True
        for t in self._tasks.values():
            t.cancel()
        await asyncio.gather(*self._tasks.values(), return_exceptions=True)
        for w in self._workers:
            w.cancel()
        await asyncio.gather(*self._workers, return_exceptions=True)

    def _recover(self) -> None:
        for job in reversed(self.store.list_jobs(state=",".join(ACTIVE), limit=100000)):
            work = job.get("pending")
            if job.get("worktree") and Path(job["worktree"]).is_dir():
                kill_strays(Path(job["worktree"]))
            if not work:
                self._fail(job, JobError("interrupted", "interrupted by a restart with nothing left to do"))
                continue
            if job["state"] == "preparing":
                job["prepared"] = False
            elif job["state"] == "packaging":
                work["package_only"] = True
            elif job["state"] in ("running", "revising") and self._rev(job, work["revision"]).get("_sessions"):
                work["resume"] = "engine-bridge restarted"
            job["retry_at"] = None
            self.store.save_job(job)
            self.emit(job, "log", {"message": "resuming after an engine-bridge restart"})
            self._queue.put_nowait(job["job_id"])

    async def _housekeeping(self) -> None:
        """Remove the worktrees of jobs that ended more than ENGINE_WORKTREE_TTL_DAYS ago (their revisions
        are snapshotted under artifacts/)."""
        while True:
            cutoff = now() - timedelta(days=self.s.worktree_ttl_days)
            for old in self.store.list_jobs(state="completed,failed,cancelled", limit=100000):
                job = self.store.get_job(old["job_id"])  # fresh: an earlier removal may have taken a while
                wt = job.get("worktree")
                if (job["state"] in ACTIVE or job["job_id"] in self._tasks or not wt or job.get("worktree_removed")
                        or (parse_iso(job["updated_at"]) or now()) >= cutoff):
                    continue
                try:
                    await self.engine.remove(Path(wt))
                except (EngineError, OSError, TimeoutError) as e:
                    log.warning("could not remove the worktree of %s: %s", job["job_id"], e)
                    continue
                job = self.store.get_job(job["job_id"])
                if job["state"] not in ACTIVE:
                    job["worktree_removed"] = True
                    self.store.save_job(job)
            await asyncio.sleep(6 * 3600)

    # --- the API's operations ----------------------------------------------------------------------
    def create(self, request_id: str, brief: dict, options: dict) -> tuple[dict, bool]:
        existing = self.store.job_by_request(request_id)
        if existing:
            return existing, False
        errors = self.schemas.errors("growth-brief", brief)
        if errors:
            raise JobError("invalid_brief", "the brief does not match growth-brief.schema.json", 422, errors)
        t = iso()
        job = {"job_id": new_id("job"), "request_id": request_id, "state": "queued", "stage": None,
               "revision": 0, "revisions": [{"revision": 0, "state": "queued", "started_at": None,
                                             "finished_at": None}],
               "slug": None, "error": None, "retry_at": None,
               "claude": {"account_id": None, "session_id": None, "model": self.s.model, "effort": self.s.effort,
                          "turns": 0, "usage": dict.fromkeys(USAGE_KEYS, 0), "duration_ms": 0},
               "created_at": t, "updated_at": t, "engine": None, "worktree": None,
               "brief": brief, "options": options, "pending": {"revision": 0}}
        self.store.insert_job(job)
        self.emit(job, "job.state_changed", {"from": None, "to": "queued"})
        self._queue.put_nowait(job["job_id"])
        return job, True

    def revise(self, job_id: str, notes: dict) -> int:
        job = self.get(job_id)
        errors = self.schemas.errors("review-notes", notes)
        if errors:
            raise JobError("invalid_notes", "the notes do not match review-notes.schema.json", 422, errors)
        for r in job["revisions"]:
            if r.get("round") == notes["round"] and r["revision"] > 0:
                return r["revision"]  # the same round again: idempotent
        if job["state"] not in ("completed", "failed") or job.get("pending"):
            raise JobError("invalid_state", f"a job that is {job['state']} cannot be revised")
        if not any(r.get("handoff") for r in job["revisions"]):
            raise JobError("nothing_to_revise", "no revision of this job has a finished handoff")
        if job.get("worktree_removed") or not job.get("worktree") or not Path(job["worktree"]).is_dir():
            raise JobError("worktree_missing", "this job's worktree no longer exists")
        rev = job["revisions"][-1]["revision"] + 1
        job["revisions"].append({"revision": rev, "state": "queued", "started_at": None, "finished_at": None,
                                 "round": notes["round"], "_notes": notes})
        job["revision"], job["error"], job["pending"] = rev, None, {"revision": rev}
        self._set_state(job, "revising")
        self._queue.put_nowait(job_id)
        return rev

    async def cancel(self, job_id: str) -> dict:
        job = self.get(job_id)
        task = self._tasks.get(job_id)
        if task:
            task.cancel()
            await asyncio.wait({task})  # its own cleanup is bounded (terminate, release); it must not save later
            job = self.get(job_id)
        if job["state"] not in ACTIVE:
            return job  # already finished: nothing to cancel
        job["pending"], job["retry_at"] = None, None
        rec = job["revisions"][-1]
        if rec["state"] not in ("completed", "failed"):
            rec.update(state="cancelled", finished_at=iso())
        self._set_state(job, "cancelled")
        self.emit(job, "job.cancelled", {"revision": job["revision"]})
        return job

    def get(self, job_id: str) -> dict:
        job = self.store.get_job(job_id)
        if not job:
            raise JobError("job_not_found", f"no job {job_id}", 404)
        return job

    def view(self, job: dict) -> dict:
        out = {k: job.get(k) for k in ("job_id", "request_id", "state", "stage", "revision", "slug", "error",
                                        "retry_at", "claude", "created_at", "updated_at", "engine", "worktree")}
        live = self._live.get(job["job_id"])
        if live and out.get("claude"):
            # The session in flight: add what its stream has reported so far, so the dashboard shows
            # tokens, turns and time while the engine works (the job record holds finished sessions).
            reader, t0 = live
            c, usage = dict(out["claude"]), reader.usage()
            c["usage"] = {k: (c.get("usage") or {}).get(k, 0) + usage.get(k, 0) for k in USAGE_KEYS}
            c["turns"] = (c.get("turns") or 0) + reader.turns()
            c["duration_ms"] = (c.get("duration_ms") or 0) + int((time.monotonic() - t0) * 1000)
            out["claude"] = c
        out["revisions"] = [{k: v for k, v in r.items() if not k.startswith("_")} for r in job["revisions"]]
        out["artifacts_dir"] = str(self.s.artifacts_dir / job["job_id"])
        return out

    def queue_info(self) -> dict:
        return {"max_concurrency": self.s.max_concurrency, "running": sorted(self._tasks),
                "queued": self._queue.qsize()}

    # --- events -------------------------------------------------------------------------------------
    def emit(self, job: dict, type_: str, data: dict | None = None, stage: str | None = None) -> dict:
        ev = self.store.add_event(job["job_id"], job.get("revision"), type_, stage or job.get("stage"), data)
        self._wake.set()
        self._wake = asyncio.Event()
        return ev

    async def events_after(self, job_id: str, after: int, wait_s: float = 0) -> list[dict]:
        evs = self.store.events(job_id, after)
        if evs or wait_s <= 0:
            return evs
        wake = self._wake
        try:
            await asyncio.wait_for(wake.wait(), wait_s)
        except TimeoutError:
            pass
        return self.store.events(job_id, after)

    def _set_state(self, job: dict, state: str) -> None:
        prev = job["state"]
        job["state"] = state
        rec = job["revisions"][-1] if job["revisions"] else None
        if rec and state in ("preparing", "running", "revising", "packaging", "completed", "failed"):
            rec["state"] = "running" if state == "revising" else state
        self.store.save_job(job)
        if prev != state:
            self.emit(job, "job.state_changed", {"from": prev, "to": state})

    def _set_stage(self, job: dict, stage: str | None, why: dict | None = None) -> None:
        prev = job.get("stage")
        job["stage"] = stage
        self.store.save_job(job)
        if stage and prev != stage:
            self.emit(job, "stage.changed", {"from": prev, "to": stage, **(why or {})}, stage=stage)

    def _fail(self, job: dict, err: Exception) -> None:
        code = getattr(err, "code", None) or ("handoff_failed" if isinstance(err, HandoffError) else "internal")
        details = getattr(err, "details", None)
        job["error"] = {"code": code, "message": str(err)[:2000], "details": details}
        job["pending"], job["retry_at"] = None, None
        rec = job["revisions"][-1]
        rec.update(state="failed", finished_at=iso())
        self._set_state(job, "failed")
        self.emit(job, "job.failed", {"revision": job["revision"], "error": job["error"]})

    @staticmethod
    def _rev(job: dict, n: int) -> dict:
        return next(r for r in job["revisions"] if r["revision"] == n)

    # --- processing ---------------------------------------------------------------------------------
    async def _worker(self) -> None:
        while True:
            job_id = await self._queue.get()
            job = self.store.get_job(job_id)
            if not job or not job.get("pending") or job["state"] not in ACTIVE:
                continue
            task = asyncio.create_task(self._process(job_id))
            self._tasks[job_id] = task
            try:
                await task
            except asyncio.CancelledError:
                if asyncio.current_task().cancelling():
                    raise
            except Exception:  # _process records its own failures; this is a last resort
                log.exception("job %s crashed", job_id)
            finally:
                self._tasks.pop(job_id, None)

    async def _process(self, job_id: str) -> None:
        job = self.get(job_id)
        work = job["pending"]
        n = work["revision"]
        rec = self._rev(job, n)
        try:
            if not job.get("prepared"):
                await self._prepare(job)
            elif not Path(job["worktree"]).is_dir():
                raise JobError("worktree_missing", "this job's worktree no longer exists")
            if not rec.get("started_at"):
                rec.update(started_at=iso(), _t0=time.time())
            if not work.get("package_only"):
                self._set_state(job, "running" if n == 0 else "revising")
                await self._sessions(job, n, work)
                work["package_only"] = True  # a restart from here only packages
                self.store.save_job(job)
            await self._package(job, n)
        except asyncio.CancelledError:
            raise
        except (JobError, EngineError, HandoffError, OSError) as e:
            self._fail(job, e)
        except Exception as e:
            log.exception("job %s failed", job_id)
            self._fail(job, e)

    async def _prepare(self, job: dict) -> None:
        self._set_state(job, "preparing")
        opts = job.get("options") or {}
        wt, info = await self.engine.prepare(job["job_id"], opts.get("engine_ref"), opts.get("engine_source"))
        brief = job["brief"]
        base = slugify((brief.get("title_options") or [brief["topic"]])[0])
        slug, i = base, 2
        while (wt / "videos" / slug).exists():
            slug, i = f"{base}-{i}", i + 1
        write_json(wt / ".airtime/brief.json", brief)
        job.update(worktree=str(wt), engine=info, slug=slug, prepared=True)
        self.store.save_job(job)
        self.emit(job, "log", {"message": "worktree ready", "worktree": str(wt), "engine": info, "slug": slug})

    def _claude_bin(self) -> list[str]:
        if self.s.fake:
            return [sys.executable, "-m", "engine_bridge.fake_claude"]
        return [shutil.which(self.s.claude_bin) or self.s.claude_bin]

    async def _sessions(self, job: dict, n: int, work: dict) -> None:
        """Run sessions until the revision has a video: on a usage limit, release the account as
        rate_limited, take another (or wait for retry_at) and continue in a fresh session."""
        wt, slug, rec = Path(job["worktree"]), job["slug"], self._rev(job, n)
        if n == 0:
            task = production_prompt(job["job_id"], slug, job["brief"])
        else:
            write_json(wt / f".airtime/review-{n}.json", rec["_notes"])
            task = revision_prompt(job["job_id"], slug, n, rec["_notes"])
        resume, exclude = work.get("resume"), []
        while True:
            budget = self.s.job_timeout_min * 60 - rec.get("_run_s", 0)
            if budget <= 0:
                raise JobError("timeout", f"revision {n} used its {self.s.job_timeout_min:.0f} minutes")
            if rec.get("_sessions", 0) >= self.s.max_sessions:
                raise JobError("too_many_sessions", f"revision {n} needed more than {self.s.max_sessions} sessions")
            try:
                lease = await self.pool.lease(f"engine {job['job_id']} rev {n}", exclude)
            except NoAccount as e:
                await self._wait_for_account(job, e)
                exclude = []
                continue
            if job.get("retry_at"):
                job["retry_at"] = None
                self.store.save_job(job)
            rec["_sessions"] = rec.get("_sessions", 0) + 1
            result = await self._one_session(job, n, wt, slug, task + (resume_note(resume, slug) if resume else ""),
                                             lease)
            if result.outcome in RESUME_REASONS:
                exclude.append(lease.account_id)
                resume = RESUME_REASONS[result.outcome]
                continue
            if result.outcome == "timeout":
                raise JobError("timeout", result.message or "the session ran out of time")
            vdir = wt / "videos" / slug
            if self._videos(vdir, rec["_t0"]):
                return
            if not rec.get("_continued"):
                rec["_continued"] = True
                resume = "it ended without a finished video"
                continue
            if self._videos(vdir, 0):
                return  # an earlier cut is still there: packaged as unfinished ("not rebuilt")
            raise JobError("engine_failed", result.message or "the session ended without a video",
                           details={"outcome": result.outcome, "exit_code": result.exit_code})

    async def _wait_for_account(self, job: dict, e: NoAccount) -> None:
        """Wait for an account, but ask again every few minutes: another account may be signed in
        or come back from its cooldown long before the earliest known reset."""
        retry_at = e.retry_at or now() + timedelta(minutes=self.s.cooldown_default_min)
        if job.get("retry_at") != iso(retry_at):
            job["retry_at"] = iso(retry_at)
            self.store.save_job(job)
            self.emit(job, "log", {"message": "waiting for a Claude account", "reason": str(e),
                                   "retry_at": job["retry_at"]})
        await asyncio.sleep(min(ACCOUNT_RECHECK_S, max(5.0, (retry_at - now()).total_seconds())))

    async def _one_session(self, job: dict, n: int, wt: Path, slug: str, prompt: str, lease):
        rec = self._rev(job, n)
        session_id = str(uuid.uuid4())
        cmd = claude_command(self._claude_bin(), model=self.s.model, effort=self.s.effort, session_id=session_id,
                             rules=BRIDGE_RULES)
        env = self.engine.engine_env(wt, child_env(os.environ, lease))
        reader = StreamReader(emit=lambda t, d=None, stage=None: self.emit(job, t, d, stage),
                              set_stage=lambda st, why: self._set_stage(job, st, why),
                              get_stage=lambda: job.get("stage"))
        watcher = Watcher(wt / "videos" / slug, lambda t, d=None, stage=None: self.emit(job, t, d, stage),
                          qa_from_validation)
        job["claude"].update(account_id=lease.account_id, session_id=session_id)
        self.store.save_job(job)
        self.emit(job, "log", {"message": "session starting", "account_id": lease.account_id,
                               "session": rec["_sessions"], "session_id": session_id})
        transcript = self.s.engine_dir / "transcripts" / job["job_id"] / f"rev-{n}-s{rec['_sessions']}.jsonl"
        t0, result = time.monotonic(), None
        self._live[job["job_id"]] = (reader, t0)
        try:
            result = await run_session(cmd, cwd=wt, env=env, prompt=prompt, transcript=transcript, reader=reader,
                                       timeout_s=self.s.job_timeout_min * 60 - rec.get("_run_s", 0), watcher=watcher)
        finally:
            self._live.pop(job["job_id"], None)
            rec["_run_s"] = rec.get("_run_s", 0) + time.monotonic() - t0
            usage = result.usage if result else reader.usage()
            outcome = result.outcome if result and result.outcome in ("ok", "rate_limited", "auth_failed") else (
                "ok" if result is None else "error")
            await self.pool.release(lease, outcome, resets_at=result.resets_at if result else None,
                                    message=result.message if result else "stopped", usage=usage)
            c = job["claude"]
            c["usage"] = {k: c["usage"].get(k, 0) + usage.get(k, 0) for k in USAGE_KEYS}
            c["turns"] = (c.get("turns") or 0) + ((result.turns if result else None) or 0)
            c["duration_ms"] = (c.get("duration_ms") or 0) + int((time.monotonic() - t0) * 1000)
            c["model"] = (result.model if result else None) or c.get("model")
            kill_strays(wt)
            self.store.save_job(job)
        self.emit(job, "log", {"message": "session ended", "outcome": result.outcome, "detail": result.message,
                               "resets_at": iso(result.resets_at) if result.resets_at else None,
                               "turns": result.turns, "usage": result.usage})
        return result

    @staticmethod
    def _videos(vdir: Path, since: float) -> list[Path]:
        """The cuts in dist/ (not the phone copies) written at or after `since`."""
        return [p for p in (vdir / "dist").glob("*.mp4") if not p.stem.endswith("_phone")
                and p.stat().st_mtime >= since]

    async def _package(self, job: dict, n: int) -> None:
        self._set_state(job, "packaging")
        self._set_stage(job, "packaging", {"by": "engine-bridge"})
        rec = self._rev(job, n)
        out_dir = self.s.artifacts_dir / job["job_id"] / f"rev-{n}"
        handoff = await asyncio.to_thread(
            build_handoff, job_id=job["job_id"], revision=n, slug=job["slug"], worktree=Path(job["worktree"]),
            brief=job["brief"], engine=job["engine"], started_at=rec["_t0"], out_dir=out_dir,
            build_seconds=rec.get("_run_s"))
        errors = self.schemas.errors("handoff", handoff)
        if errors:
            raise JobError("handoff_invalid", "the handoff does not match handoff.schema.json", details=errors)
        path = str(out_dir / "handoff.json")
        self.emit(job, "artifact.created", {"kind": "revision", "dir": str(out_dir), "handoff": path,
                                            "video": handoff["video"]["path"],
                                            "keyframes": len(handoff["frames"]["keyframes"]),
                                            "thumbnails": len(handoff["publish_kit"]["thumbnail_candidates"])})
        rec.update(state="completed", finished_at=iso(), handoff=path, status=handoff["status"],
                   qa_passed=handoff["qa"]["passed"])
        job["pending"] = None
        job["stage"] = None
        self._set_state(job, "completed")
        done = {"revision": n, "handoff": path, "status": handoff["status"], "qa_passed": handoff["qa"]["passed"]}
        self.emit(job, "revision.completed", done)
        self.emit(job, "job.completed", done)
