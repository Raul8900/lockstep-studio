"""brain's HTTP API (contracts E and the account pool of addendum B)."""

import asyncio
import json
import logging
import shutil
from contextlib import asynccontextmanager
from pathlib import Path
from typing import Literal

import uvicorn
from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse
from pydantic import BaseModel, Field, ValidationError
from starlette.exceptions import HTTPException

from . import __version__
from .accounts import Pool, Unavailable
from .config import ROLE_NAMES
from .roles import INPUT_MODELS, load_roles, prepare_input
from .runner import Runner
from .settings import Settings
from .store import Store
from .util import parse_iso

log = logging.getLogger("brain")


class ApiError(Exception):
    def __init__(self, status: int, code: str, message: str, details=None):
        super().__init__(message)
        self.status, self.code, self.message, self.details = status, code, message, details or {}


def _error(status: int, code: str, message: str, details=None) -> JSONResponse:
    return JSONResponse(
        {"error": {"code": code, "message": message, "details": details or {}}}, status
    )


class RunOptions(BaseModel):
    model: str | None = None
    effort: Literal["low", "medium", "high", "xhigh", "max"] | None = None


class RunRequest(BaseModel):
    role: Literal[ROLE_NAMES]  # type: ignore[valid-type]
    input: dict
    files: list[str] = []
    wait: bool = True
    timeout_s: int | None = Field(None, gt=0)
    options: RunOptions = RunOptions()


class LeaseRequest(BaseModel):
    purpose: str
    exclude: list[str] = []


class Usage(BaseModel):
    input_tokens: int = Field(0, ge=0)
    output_tokens: int = Field(0, ge=0)
    cache_read_input_tokens: int = Field(0, ge=0)
    cache_creation_input_tokens: int = Field(0, ge=0)


class ReleaseRequest(BaseModel):
    outcome: Literal["ok", "rate_limited", "auth_failed", "error"]
    resets_at: str | None = None
    message: str | None = None
    usage: Usage | None = None


def create_app(settings: Settings | None = None, status_fn=None) -> FastAPI:
    settings = settings or Settings()

    @asynccontextmanager
    async def lifespan(app: FastAPI):
        settings.brain_dir.mkdir(parents=True, exist_ok=True)
        store = Store(settings.brain_dir / "brain.db")
        interrupted = store.fail_interrupted()
        if interrupted:
            log.warning("%d runs were interrupted by a restart", interrupted)
        pool = Pool(settings, store, status_fn=status_fn)
        app.state.store, app.state.pool = store, pool
        app.state.runner = runner = Runner(settings, store, pool, load_roles(settings))
        yield
        for task in list(runner.tasks):  # stop the claude processes with the service
            task.cancel()
        await asyncio.gather(*runner.tasks, return_exceptions=True)

    app = FastAPI(title="airtime-brain", version=__version__, lifespan=lifespan)

    @app.exception_handler(ApiError)
    async def _api_error(_: Request, exc: ApiError):
        return _error(exc.status, exc.code, exc.message, exc.details)

    @app.exception_handler(RequestValidationError)
    async def _invalid(_: Request, exc: RequestValidationError):
        return _error(
            422,
            "invalid_request",
            "the request does not match the API",
            {"errors": _errs(exc.errors())},
        )

    @app.exception_handler(HTTPException)
    async def _http(_: Request, exc: HTTPException):
        return _error(
            exc.status_code,
            "not_found" if exc.status_code == 404 else "http_error",
            str(exc.detail),
        )

    @app.get("/healthz")
    async def healthz():
        return {"status": "ok", "service": "brain", "version": __version__}

    @app.get("/readyz")
    async def readyz(request: Request):
        pool: Pool = request.app.state.pool
        checks = {"fake": settings.airtime_fake, "data_dir": str(settings.airtime_data_dir)}
        claude = shutil.which(settings.airtime_claude_bin)
        checks["claude_bin"] = claude
        if not settings.airtime_fake and not claude:
            return JSONResponse(
                {"status": "error", "service": "brain", "version": __version__, "checks": checks},
                503,
            )
        await pool.refresh()
        signed_in = [a.id for a in pool.accounts if a.enabled and a.logged_in]
        checks["accounts_signed_in"] = signed_in
        status = "ok" if signed_in else "degraded"
        return {"status": status, "service": "brain", "version": __version__, "checks": checks}

    # --- runs ---------------------------------------------------------------------------------

    @app.get("/v1/roles")
    async def roles(request: Request):
        runner: Runner = request.app.state.runner
        return {
            "roles": [
                {
                    "role": r.name,
                    "tools": list(r.config.tools),
                    "model": r.config.model,
                    "effort": r.config.effort,
                    "max_turns": r.config.max_turns,
                    "timeout_s": r.config.timeout_s,
                    "version": r.version,
                    "input_keys": list(INPUT_MODELS[r.name].model_fields),
                    "output_schema": r.schema,
                }
                for r in runner.roles.values()
            ]
        }

    @app.post("/v1/runs")
    async def create_run(body: RunRequest, request: Request):
        runner: Runner = request.app.state.runner
        try:
            inp = prepare_input(body.role, body.input, settings.airtime_config_dir)
        except ValidationError as exc:
            raise ApiError(
                422,
                "invalid_input",
                f"input does not fit the {body.role} role",
                {"errors": _errs(exc.errors())},
            ) from exc
        paths = [_check_file(settings, f) for f in body.files]
        run = await runner.submit(
            body.role,
            inp,
            paths,
            body.wait,
            body.timeout_s,
            body.options.model_dump(exclude_none=True),
        )
        return JSONResponse(run, 200 if body.wait else 202)

    @app.get("/v1/runs")
    async def list_runs(request: Request, role: str | None = None, limit: int = 50):
        return {"items": request.app.state.store.list_runs(role, max(1, min(limit, 500)))}

    @app.get("/v1/runs/{run_id}")
    async def get_run(run_id: str, request: Request):
        return _run_or_404(request, run_id)

    @app.get("/v1/runs/{run_id}/transcript")
    async def transcript(run_id: str, request: Request):
        run = _run_or_404(request, run_id)
        source = run.get("cached_from") or run_id
        events = []
        for path in sorted(
            (settings.brain_dir / "runs" / source).glob("attempt-*.jsonl"),
            key=lambda p: int(p.stem.split("-")[1]),
        ):
            n = int(path.stem.split("-")[1])
            for line in path.read_text().splitlines():
                try:
                    events.append({"attempt": n, **json.loads(line)})
                except ValueError:
                    events.append({"attempt": n, "type": "text", "text": line})
        return {"run_id": run_id, "source_run_id": source, "events": events}

    @app.get("/v1/usage")
    async def usage(request: Request, since: str | None = None):
        when = parse_iso(since) if since else None
        if since and when is None:
            raise ApiError(422, "invalid_request", "since must be an ISO-8601 time")
        return request.app.state.store.usage_summary(when)

    # --- accounts -----------------------------------------------------------------------------

    @app.get("/v1/accounts")
    async def accounts(request: Request):
        pool: Pool = request.app.state.pool
        await pool.refresh()
        return pool.describe()

    @app.post("/v1/accounts/lease")
    async def lease(body: LeaseRequest, request: Request):
        pool: Pool = request.app.state.pool
        try:
            return await pool.lease(body.purpose, body.exclude)
        except Unavailable as u:
            err = u.error()
            return _error(503, err["code"], err["message"], err["details"])

    @app.post("/v1/accounts/leases/{lease_id}/release")
    async def release(lease_id: str, body: ReleaseRequest, request: Request):
        pool: Pool = request.app.state.pool
        try:
            usage = body.usage.model_dump() if body.usage else None
            return pool.release(lease_id, body.outcome, body.resets_at, body.message, usage)
        except KeyError as exc:
            raise ApiError(404, "lease_not_found", f"no open lease {lease_id}") from exc

    @app.post("/v1/accounts/{account_id}/refresh")
    async def refresh(account_id: str, request: Request):
        pool: Pool = request.app.state.pool
        await pool.refresh(force=True, account_id=account_id)
        acc = next((a for a in pool.describe()["accounts"] if a["id"] == account_id), None)
        if acc is None:
            raise ApiError(404, "account_not_found", f"no account {account_id}")
        return acc

    return app


def _errs(errors) -> list[dict]:
    return [{"loc": [str(x) for x in e.get("loc", ())], "msg": e.get("msg")} for e in errors][:20]


def _run_or_404(request: Request, run_id: str) -> dict:
    run = request.app.state.store.get_run(run_id)
    if run is None:
        raise ApiError(404, "run_not_found", f"no run {run_id}")
    return run


def _check_file(settings: Settings, value: str) -> str:
    """Only absolute files under AIRTIME_DATA_DIR go to Claude."""
    path = Path(value)
    root = settings.airtime_data_dir.resolve()
    if not path.is_absolute():
        raise ApiError(422, "invalid_file", f"not an absolute path: {value}")
    real = path.resolve()
    if not real.is_relative_to(root):
        raise ApiError(422, "invalid_file", f"not under AIRTIME_DATA_DIR: {value}")
    if not real.is_file():
        raise ApiError(422, "file_not_found", f"no such file: {value}")
    return str(real)


def main() -> None:
    settings = Settings()
    logging.basicConfig(
        level=logging.INFO, format="%(asctime)s %(levelname)s %(name)s: %(message)s"
    )
    uvicorn.run(
        create_app(settings), host=settings.airtime_host, port=settings.brain_port, log_level="info"
    )
