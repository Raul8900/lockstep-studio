"""The `/v1/jobs` API (contract D, mirroring the engine design's job harness §3.8) on
127.0.0.1:${ENGINE_BRIDGE_PORT:-8004}."""

import json
import logging
import shutil
from contextlib import asynccontextmanager
from pathlib import Path
from typing import Literal

import httpx
import uvicorn
from fastapi import FastAPI, Header, Request
from fastapi.exceptions import RequestValidationError
from fastapi.responses import FileResponse, JSONResponse, StreamingResponse
from pydantic import BaseModel, Field
from starlette.exceptions import HTTPException

from . import SERVICE, __version__
from .accounts import AccountPool
from .db import Store
from .engine import Engine
from .handoff import Schemas
from .jobs import JobError, JobManager
from .settings import Settings
from .util import read_json

log = logging.getLogger("engine_bridge")


class JobOptions(BaseModel):
    engine_ref: str | None = None
    engine_source: Literal["ref", "working_tree"] | None = None


class CreateJob(BaseModel):
    request_id: str = Field(min_length=1)
    brief: dict
    options: JobOptions = JobOptions()


class Revise(BaseModel):
    notes: dict


def _error(status: int, code: str, message: str, details=None) -> JSONResponse:
    return JSONResponse({"error": {"code": code, "message": message, "details": details}}, status_code=status)


def create_app(settings: Settings | None = None, pool: AccountPool | None = None) -> FastAPI:
    settings = settings or Settings()

    @asynccontextmanager
    async def lifespan(app: FastAPI):
        store = Store(settings.engine_dir / "bridge.db")
        accounts = pool or AccountPool(settings)
        manager = JobManager(settings, store, accounts, Engine(settings), Schemas(settings.contracts_dir))
        app.state.m = manager
        await manager.start()
        try:
            yield
        finally:
            await manager.stop()
            await accounts.aclose()
            store.close()

    app = FastAPI(title="Airtime engine-bridge", version=__version__, lifespan=lifespan)

    @app.exception_handler(JobError)
    async def _job_error(_: Request, e: JobError):
        return _error(e.status, e.code, e.message, e.details)

    @app.exception_handler(RequestValidationError)
    async def _invalid(_: Request, e: RequestValidationError):
        return _error(422, "invalid_request", "the request does not match the API", json.loads(json.dumps(
            e.errors(), default=str)))

    @app.exception_handler(HTTPException)
    async def _http(_: Request, e: HTTPException):
        return _error(e.status_code, "not_found" if e.status_code == 404 else "http_error", str(e.detail))

    def m(request: Request) -> JobManager:
        return request.app.state.m

    @app.get("/healthz")
    async def healthz():
        return {"status": "ok", "service": SERVICE, "version": __version__}

    @app.get("/readyz")
    async def readyz(request: Request):
        mgr = m(request)
        mgr.engine.doctor_soon()
        doctor = mgr.engine.doctor_result
        claude = "fake" if settings.fake else shutil.which(settings.claude_bin)
        try:
            async with httpx.AsyncClient(timeout=2) as c:
                brain = "ok" if (await c.get(f"{settings.brain_url.rstrip('/')}/healthz")).status_code == 200 \
                    else "error"
        except httpx.HTTPError:
            brain = "unreachable"  # not fatal: the bridge falls back to the local accounts
        ok = bool(claude) and doctor is not None and doctor["status"] == "ok"
        return JSONResponse({
            "status": "ok" if ok else "degraded", "service": SERVICE, "version": __version__, "fake": settings.fake,
            "doctor": (doctor or {}).get("status", "pending") if not doctor or doctor["status"] != "missing"
            else doctor["summary"],
            "engine": {k: (doctor or {}).get(k) for k in ("ref", "commit", "source", "checked_at")},
            "claude": {"bin": settings.claude_bin, "found": bool(claude)}, "brain": brain,
            "queue": mgr.queue_info()}, status_code=200 if ok else 503)

    @app.get("/v1/engine")
    async def engine(request: Request, refresh: bool = False):
        mgr = m(request)
        if refresh or mgr.engine.doctor_result is None:
            await mgr.engine.doctor()
        d = mgr.engine.doctor_result or {}
        return {"ref": d.get("ref") or settings.engine_ref, "commit": d.get("commit"),
                "source": d.get("source") or settings.engine_source,
                "doctor": {k: d.get(k) for k in ("status", "summary", "checked_at", "overlay_files", "output")},
                "queue": mgr.queue_info()}

    @app.post("/v1/jobs", status_code=201)
    async def create_job(body: CreateJob, request: Request):
        job, created = m(request).create(body.request_id, body.brief, body.options.model_dump(exclude_none=True))
        return JSONResponse({"job_id": job["job_id"], "state": job["state"]}, status_code=201 if created else 200)

    @app.get("/v1/jobs")
    async def list_jobs(request: Request, state: str | None = None, limit: int = 50):
        mgr = m(request)
        return {"jobs": [mgr.view(j) for j in mgr.store.list_jobs(state, max(1, min(limit, 500)))]}

    @app.get("/v1/jobs/{job_id}")
    async def get_job(job_id: str, request: Request):
        mgr = m(request)
        return mgr.view(mgr.get(job_id))

    @app.get("/v1/jobs/{job_id}/events.json")
    async def events_json(job_id: str, request: Request, after: int = 0, wait: float = 0):
        mgr = m(request)
        mgr.get(job_id)
        evs = await mgr.events_after(job_id, after, min(max(wait, 0), 30))
        return {"events": evs, "last_seq": evs[-1]["seq"] if evs else after}

    @app.get("/v1/jobs/{job_id}/events")
    async def events_sse(job_id: str, request: Request, after: int = 0,
                         last_event_id: str | None = Header(None)):
        mgr = m(request)
        mgr.get(job_id)
        start = int(last_event_id) if last_event_id and last_event_id.isdigit() else after

        async def stream():
            seq = start
            yield "retry: 3000\n\n"
            while not await request.is_disconnected():
                evs = await mgr.events_after(job_id, seq, 15)
                if not evs:
                    yield ": keepalive\n\n"
                for e in evs:
                    seq = e["seq"]
                    yield f"id: {seq}\ndata: {json.dumps(e, ensure_ascii=False)}\n\n"

        return StreamingResponse(stream(), media_type="text/event-stream",
                                 headers={"Cache-Control": "no-cache", "X-Accel-Buffering": "no"})

    @app.post("/v1/jobs/{job_id}/revise", status_code=202)
    async def revise(job_id: str, body: Revise, request: Request):
        return {"revision": m(request).revise(job_id, body.notes)}

    @app.post("/v1/jobs/{job_id}/cancel")
    async def cancel(job_id: str, request: Request):
        job = await m(request).cancel(job_id)
        return {"job_id": job["job_id"], "state": job["state"]}

    @app.get("/v1/jobs/{job_id}/revisions/{n}/handoff")
    async def handoff(job_id: str, n: int, request: Request):
        mgr = m(request)
        mgr.get(job_id)
        data = read_json(settings.artifacts_dir / job_id / f"rev-{n}" / "handoff.json")
        if data is None:
            raise JobError("handoff_not_found", f"revision {n} of {job_id} has no handoff yet", 404)
        return data

    @app.get("/v1/jobs/{job_id}/files/{path:path}")
    async def files(job_id: str, path: str, request: Request):
        """`rev-<n>/…` is a snapshot under artifacts/<job_id>/; anything else is the live project folder."""
        job = m(request).get(job_id)
        if path.startswith("rev-"):
            base = settings.artifacts_dir / job_id
        elif job.get("worktree") and job.get("slug"):
            base = Path(job["worktree"]) / "videos" / job["slug"]
        else:
            raise JobError("file_not_found", "this job has no project folder yet", 404)
        target = (base / path).resolve()
        if not target.is_relative_to(base.resolve()) or not target.is_file():
            raise JobError("file_not_found", f"no file {path}", 404)
        return FileResponse(target)

    return app


def main() -> None:
    logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s %(name)s: %(message)s")
    s = Settings()
    uvicorn.run(create_app(s), host=s.host, port=s.port, log_level="info")
