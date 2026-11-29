"""HTTP API: contract H (airtime/contracts/youtube.schema.json)."""

from contextlib import asynccontextmanager
from pathlib import Path
from typing import Annotated, Any

from fastapi import Body, FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse
from starlette.exceptions import HTTPException

from . import __version__
from .browser import ChromeUnreachable
from .config import Settings, get_settings
from .flows.search import InvalidFilter
from .models import CalibrateRequest, SearchRequest, SyncRequest, UploadRequest
from .recorder import NeedsAttention
from .service import Service, error_of


class ApiError(Exception):
    def __init__(self, status: int, code: str, message: str, details: dict[str, Any] | None = None):
        super().__init__(message)
        self.status, self.code, self.message, self.details = status, code, message, details or {}


def _error(status: int, code: str, message: str, details: Any = None) -> JSONResponse:
    return JSONResponse(
        {"error": {"code": code, "message": message, "details": details or {}}}, status_code=status
    )


def create_app(settings: Settings | None = None) -> FastAPI:
    settings = settings or get_settings()
    service = Service(settings)

    @asynccontextmanager
    async def lifespan(app: FastAPI):
        await service.start()
        yield
        await service.stop()

    app = FastAPI(title="Airtime youtube", version=__version__, lifespan=lifespan)
    app.state.service = service

    @app.exception_handler(ApiError)
    async def _api_error(_: Request, e: ApiError) -> JSONResponse:
        return _error(e.status, e.code, e.message, e.details)

    @app.exception_handler(ChromeUnreachable)
    async def _chrome(_: Request, e: ChromeUnreachable) -> JSONResponse:
        return _error(503, "chrome_unreachable", str(e), {"cdp_url": settings.cdp_url})

    @app.exception_handler(NeedsAttention)
    async def _attention(_: Request, e: NeedsAttention) -> JSONResponse:
        return _error(502, e.code, e.message, e.details)

    @app.exception_handler(RequestValidationError)
    async def _invalid(_: Request, e: RequestValidationError) -> JSONResponse:
        details = [{"loc": list(x.get("loc", ())), "msg": x.get("msg")} for x in e.errors()]
        return _error(422, "invalid_request", "the request does not match contract H", {"errors": details})

    @app.exception_handler(HTTPException)
    async def _http(_: Request, e: HTTPException) -> JSONResponse:
        return _error(e.status_code, "http_error", str(e.detail))

    # -- health ---------------------------------------------------------------------------------
    @app.get("/healthz")
    async def healthz() -> dict:
        return {"status": "ok", "service": "youtube", "version": __version__}

    @app.get("/readyz")
    async def readyz() -> JSONResponse:
        """Chrome reachable over CDP and the data folder writable; the YouTube sign-in is
        reported but does not make the service unready (the owner signs in by hand)."""
        session = await service.session()
        writable = _writable(settings.root)
        ok = session["chrome"]["reachable"] and writable
        body = {
            "status": "ok" if ok else "unavailable",
            "fake": settings.fake,
            "data_dir_writable": writable,
            "cdp_url": settings.cdp_url,
            **session,
        }
        return JSONResponse(body, status_code=200 if ok else 503)

    @app.get("/v1/session")
    async def session(fresh: bool = False) -> dict:
        return await service.session(fresh=fresh)

    # -- uploads --------------------------------------------------------------------------------
    @app.post("/v1/uploads", status_code=202)
    async def create_upload(req: UploadRequest) -> JSONResponse:
        missing = [
            p
            for p in [req.video_path, req.thumbnail_path, *[c.path for c in req.captions]]
            if p and not Path(p).is_file()
        ]
        if missing and req.upload_id not in service.uploads:
            raise ApiError(
                422,
                "file_not_found",
                "files to upload are missing (paths must be under "
                "AIRTIME_DATA_DIR, the same path on the host and in the container)",
                {"missing": missing},
            )
        status, created = service.submit_upload(req)
        return JSONResponse(status.model_dump(), status_code=202 if created else 200)

    @app.get("/v1/uploads")
    async def list_uploads() -> dict:
        return {"uploads": [s.model_dump() for s in service.uploads.values()]}

    @app.get("/v1/uploads/{upload_id}")
    async def get_upload(upload_id: str) -> dict:
        if upload_id not in service.uploads:
            raise ApiError(404, "not_found", f"no upload {upload_id}")
        return service.uploads[upload_id].model_dump()

    # -- analytics ------------------------------------------------------------------------------
    @app.post("/v1/analytics/sync", status_code=202)
    async def create_sync(req: SyncRequest) -> dict:
        return {"sync_id": service.submit_sync(req).sync_id}

    @app.get("/v1/analytics/sync/{sync_id}")
    async def get_sync(sync_id: str) -> dict:
        if sync_id not in service.syncs:
            raise ApiError(404, "not_found", f"no analytics sync {sync_id}")
        return service.syncs[sync_id].model_dump()

    # -- search and calibration -----------------------------------------------------------------
    @app.post("/v1/search")
    async def search(req: SearchRequest) -> dict:
        try:
            return await service.search(req)
        except InvalidFilter as e:
            raise ApiError(422, "invalid_filter", str(e)) from e
        except (ChromeUnreachable, NeedsAttention, ApiError):
            raise
        except Exception as e:  # a timeout or a page that did not parse
            _, error = error_of(e)
            raise ApiError(502, error["code"], error["message"]) from e

    @app.post("/v1/calibrate")
    async def calibrate(req: Annotated[CalibrateRequest | None, Body()] = None) -> dict:
        video = req.video_path if req else None
        if video and not Path(video).is_file():
            raise ApiError(422, "file_not_found", f"no such file: {video}")
        calibration_id, steps = await service.calibrate(video)
        return {
            "calibration_id": calibration_id,
            "ok": all(s.ok for s in steps),
            "steps": [s.model_dump() for s in steps],
        }

    return app


def _writable(folder: Path) -> bool:
    try:
        folder.mkdir(parents=True, exist_ok=True)
        probe = folder / ".write-test"
        probe.write_text("ok")
        probe.unlink()
        return True
    except OSError:
        return False
