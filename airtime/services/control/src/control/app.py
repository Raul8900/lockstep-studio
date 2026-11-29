"""The FastAPI app: migrations at start, the worker and crons in the same event loop, error envelopes.

Run it as one process (`airtime-control`): the worker and the API share the event loop and its
database discipline (see productions.py).
"""

from __future__ import annotations

import logging
from contextlib import asynccontextmanager

import httpx
from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse
from sqlalchemy import text
from starlette.exceptions import HTTPException

from . import __version__, config
from .api import router
from .clients import Clients, ServiceError
from .core import ActionError, Ctx
from .db import make_engine, make_sessionmaker, migrate, wait_for_database
from .env import Env
from .worker import Worker

log = logging.getLogger(__name__)


def error(status: int, code: str, message: str, details=None) -> JSONResponse:
    return JSONResponse({"error": {"code": code, "message": message, "details": details}}, status_code=status)


def create_app(env: Env | None = None, *, transport: httpx.AsyncBaseTransport | None = None) -> FastAPI:
    env = env or Env()

    @asynccontextmanager
    async def lifespan(app: FastAPI):
        engine = make_engine(env.database_url)
        wait_for_database(engine)
        migrate(env.database_url)
        ctx = Ctx(
            env=env,
            files=config.load_files(env.airtime_config_dir),
            sessions=make_sessionmaker(engine),
            clients=Clients(env, transport),
        )
        ctx.worker = Worker(ctx)
        app.state.ctx = ctx
        await ctx.worker.start(loop=env.control_worker)
        log.info("control %s ready (fake=%s, worker=%s)", __version__, env.airtime_fake, env.control_worker)
        try:
            yield
        finally:
            await ctx.worker.stop()
            await ctx.clients.aclose()
            engine.dispose()

    app = FastAPI(title="Airtime control", version=__version__, lifespan=lifespan)
    app.include_router(router)

    @app.get("/healthz")
    async def healthz() -> dict:
        return {"status": "ok", "service": "control", "version": __version__}

    @app.get("/readyz")
    async def readyz(request: Request):
        ctx: Ctx = request.app.state.ctx
        try:
            with ctx.session() as s:
                s.execute(text("SELECT 1"))
        except Exception as exc:
            return error(503, "not_ready", f"the database does not answer ({type(exc).__name__})")
        return {
            "status": "ok",
            "service": "control",
            "version": __version__,
            "database": "ok",
            "worker": bool(ctx.worker and ctx.worker.scheduler),
        }

    @app.exception_handler(ActionError)
    async def _action(_: Request, exc: ActionError):
        return error(exc.status, exc.code, exc.message, exc.details)

    @app.exception_handler(ServiceError)
    async def _service(_: Request, exc: ServiceError):
        status = 503 if exc.code == "claude_unavailable" else 502
        return error(
            status, exc.code, exc.message, {"service": exc.service, "status": exc.status, "details": exc.details}
        )

    @app.exception_handler(RequestValidationError)
    async def _invalid(_: Request, exc: RequestValidationError):
        return error(
            422,
            "invalid_request",
            "the request is not valid",
            [{"loc": list(e.get("loc", [])), "msg": e.get("msg")} for e in exc.errors()],
        )

    @app.exception_handler(HTTPException)
    async def _http(_: Request, exc: HTTPException):
        return error(
            exc.status_code, "not_found" if exc.status_code == 404 else f"http_{exc.status_code}", str(exc.detail)
        )

    return app
