"""The service: Chrome, the task records (kept on disk) and one Studio flow at a time."""

import asyncio
import json
import logging
import shutil
import subprocess
import time
from collections.abc import Awaitable, Callable
from pathlib import Path
from typing import Any, TypeVar

from playwright.async_api import TimeoutError as PlaywrightTimeout

from . import fake
from .browser import Chrome, ChromeUnreachable, chrome_version
from .config import Settings
from .flows.analytics import run_analytics
from .flows.calibrate import Calibration, run_calibration
from .flows.common import Flow
from .flows.search import run_search
from .flows.upload import run_upload
from .models import CalibrationStep, SearchRequest, SyncRequest, SyncStatus, UploadRequest, UploadStatus
from .recorder import NeedsAttention, Recorder
from .selectors import Selectors
from .util import new_id, write_json

log = logging.getLogger("youtube")
T = TypeVar("T")
SIGNED_OUT = {"logged_in": False, "channel_id": None, "channel_name": None}


def error_of(e: BaseException) -> tuple[str, dict[str, Any]]:
    """(state, error) for a flow that stopped: needs_attention when Studio looked wrong, failed otherwise."""
    if isinstance(e, NeedsAttention):
        return "needs_attention", e.error()
    if isinstance(e, PlaywrightTimeout):
        return "needs_attention", {"code": "timeout", "message": str(e).splitlines()[0], "details": {}}
    if isinstance(e, ChromeUnreachable):
        return "failed", {"code": "chrome_unreachable", "message": str(e), "details": {}}
    if isinstance(e, FileNotFoundError):
        return "failed", {"code": "file_not_found", "message": f"no such file: {e}", "details": {}}
    return "failed", {"code": "flow_error", "message": f"{type(e).__name__}: {e}"[:500], "details": {}}


class Service:
    def __init__(self, settings: Settings):
        self.settings = settings
        self.sel = Selectors.load(settings.selectors_file or settings.root / "selectors.yaml")
        self.chrome = Chrome(settings.cdp_url, settings.root / "tmp")
        self.studio = asyncio.Lock()  # one Studio flow at a time, like one person
        self.searching = asyncio.Lock()
        self.uploads: dict[str, UploadStatus] = {}
        self.requests: dict[str, UploadRequest] = {}
        self.syncs: dict[str, SyncStatus] = {}
        self.queue: asyncio.Queue[str] = asyncio.Queue()
        self._session: tuple[float, dict] | None = None
        self._last_upload = 0.0
        self._background: set[asyncio.Task] = set()

    @property
    def tasks_dir(self) -> Path:
        return self.settings.root / "tasks"

    # -- lifecycle ------------------------------------------------------------------------------
    async def start(self) -> None:
        self.tasks_dir.mkdir(parents=True, exist_ok=True)
        self._clean_old()
        for path in sorted(self.tasks_dir.glob("*.json")):
            try:
                self._load(json.loads(path.read_text()))
            except (OSError, ValueError, KeyError, TypeError) as e:  # ValidationError is a ValueError
                log.warning("skipping unreadable task record %s: %s", path.name, e)
                path.rename(path.with_suffix(".bad"))
        self._spawn(self._upload_worker())

    def _load(self, record: dict) -> None:
        if "upload" in record:
            status = UploadStatus(**record["upload"])
            request = UploadRequest(**record["request"])
            self.requests[status.upload_id], self.uploads[status.upload_id] = request, status
            if status.state == "queued":
                self.queue.put_nowait(status.upload_id)
            elif status.state == "running":
                self._stopped(status, "the youtube service restarted during the upload")
        elif "sync" in record:
            sync = SyncStatus(**record["sync"])
            self.syncs[sync.sync_id] = sync
            if sync.state in ("queued", "running"):
                sync.state = "failed"
                sync.error = {"code": "interrupted", "message": "the service restarted", "details": {}}
                self._save_sync(sync)

    async def stop(self) -> None:
        for task in list(self._background):
            task.cancel()
        await asyncio.gather(*self._background, return_exceptions=True)
        await self.chrome.close()

    def _spawn(self, coro: Awaitable[Any]) -> None:
        task = asyncio.ensure_future(coro)
        self._background.add(task)
        task.add_done_callback(self._background.discard)

    def _clean_old(self) -> None:
        cutoff = time.time() - self.settings.keep_days * 86400
        for kind in ("screens", "dom", "downloads"):
            for folder in (self.settings.root / kind).glob("*"):
                if folder.is_dir() and folder.stat().st_mtime < cutoff:
                    shutil.rmtree(folder, ignore_errors=True)
        for path in self.tasks_dir.glob("*.json"):
            if path.stat().st_mtime < cutoff:
                path.unlink(missing_ok=True)

    def _stopped(self, status: UploadStatus, message: str) -> None:
        status.state = "failed"
        status.error = {"code": "interrupted", "message": message, "details": {}}
        self._save_upload(status)

    def _save_upload(self, status: UploadStatus) -> None:
        write_json(
            self.tasks_dir / f"{status.upload_id}.json",
            {
                "upload": status.model_dump(),
                "request": self.requests[status.upload_id].model_dump(mode="json"),
            },
        )

    def _save_sync(self, sync: SyncStatus) -> None:
        write_json(self.tasks_dir / f"{sync.sync_id}.json", {"sync": sync.model_dump()})

    def recorder(self, task_id: str, on_change: Callable[[], None] | None = None) -> Recorder:
        return Recorder(self.settings.root, task_id, on_change)

    async def in_studio(self, rec: Recorder, run: Callable[[Flow], Awaitable[T]]) -> T:
        """Run a flow in a new tab of the signed-in profile; on any error the last step is a
        screenshot of where it stopped."""
        page = await self.chrome.studio_page(self.settings.step_timeout_s)
        try:
            return await run(Flow(self.settings, self.sel, rec, page))
        except Exception as e:
            await rec.step("stopped", False, error_of(e)[1]["message"][:300], page=page)
            raise
        finally:
            await page.close()

    # -- session --------------------------------------------------------------------------------
    def _session_ttl(self, result: dict) -> float:
        """A connected session is trusted for session_ttl_s; an unreachable Chrome or a signed-out
        YouTube only briefly, so starting Chrome or signing in shows up within seconds."""
        ok = result["chrome"]["reachable"] and result["youtube"].get("logged_in")
        return self.settings.session_ttl_s if ok else min(10.0, self.settings.session_ttl_s)

    async def session(self, fresh: bool = False) -> dict:
        if self.settings.fake:
            return fake.SESSION
        if self._session and (
            self.studio.locked()
            or (not fresh and time.monotonic() - self._session[0] < self._session_ttl(self._session[1]))
        ):
            return self._session[1]  # while a flow runs, never open a second Studio tab
        try:
            info = await chrome_version(self.settings.cdp_url)
        except Exception:
            result = {"chrome": {"reachable": False, "version": None}, "youtube": SIGNED_OUT}
        else:
            youtube = dict(SIGNED_OUT)
            page = None
            try:
                page = await self.chrome.studio_page(self.settings.step_timeout_s)
                channel_id, name = await Flow(
                    self.settings, self.sel, self.recorder("session"), page
                ).open_studio()
                youtube = {"logged_in": bool(channel_id), "channel_id": channel_id, "channel_name": name}
            except Exception as e:  # unknown, not signed out: say why
                log.warning("session check: %s", e)
                youtube["error"] = f"the sign-in could not be checked: {str(e).splitlines()[0]}"
            finally:
                if page:
                    await page.close()
            result = {"chrome": {"reachable": True, "version": info.get("Browser")}, "youtube": youtube}
        self._session = (time.monotonic(), result)
        return result

    # -- uploads --------------------------------------------------------------------------------
    def submit_upload(self, req: UploadRequest) -> tuple[UploadStatus, bool]:
        """(status, created); the same upload_id twice returns the first one's status."""
        if req.upload_id in self.uploads:
            return self.uploads[req.upload_id], False
        status = UploadStatus(upload_id=req.upload_id, state="queued", video_id=req.resume_video_id)
        self.requests[req.upload_id] = req
        self.uploads[req.upload_id] = status
        self._save_upload(status)
        self.queue.put_nowait(req.upload_id)
        return status, True

    async def _upload_worker(self) -> None:
        while True:
            upload_id = await self.queue.get()
            try:
                wait = self.settings.upload_gap_s - (time.monotonic() - self._last_upload)
                if wait > 0 and self._last_upload and not self.settings.fake:
                    await asyncio.sleep(wait)  # a person does not upload back to back
                async with self.studio:
                    await self._run_upload(self.requests[upload_id], self.uploads[upload_id])
            except Exception:
                log.exception("upload %s", upload_id)
            finally:
                self._last_upload = time.monotonic()

    async def _run_upload(self, req: UploadRequest, status: UploadStatus) -> None:
        def changed() -> None:
            status.steps = list(rec.steps)
            status.video_id = rec.video_id or status.video_id
            self._save_upload(status)

        rec = self.recorder(req.upload_id, changed)
        status.state, status.steps, status.error = "running", [], None
        self._save_upload(status)
        try:
            if self.settings.fake:
                result = await fake.upload(rec, req, delay=0.2 * self.settings.pace)
            else:
                result = await self.in_studio(rec, lambda f: run_upload(f, req))
            status.state, status.video_id, status.url = result["state"], result["video_id"], result["url"]
        except Exception as e:
            status.state, status.error = error_of(e)
            log.warning("upload %s stopped: %s", req.upload_id, status.error["message"])
        changed()

    # -- analytics ------------------------------------------------------------------------------
    def submit_sync(self, req: SyncRequest) -> SyncStatus:
        sync = SyncStatus(sync_id=new_id("syn"), state="queued")
        self.syncs[sync.sync_id] = sync
        self._save_sync(sync)
        self._spawn(self._run_sync(sync, req))
        return sync

    async def _run_sync(self, sync: SyncStatus, req: SyncRequest) -> None:
        def changed() -> None:
            sync.steps = list(rec.steps)
            self._save_sync(sync)

        rec = self.recorder(sync.sync_id, changed)
        try:
            async with self.studio:
                sync.state = "running"
                self._save_sync(sync)
                if self.settings.fake:
                    known = {
                        s.video_id: self.requests[s.upload_id].title
                        for s in self.uploads.values()
                        if s.video_id and s.state in ("published", "scheduled")
                    }
                    sync.snapshot = await fake.analytics(rec, req, known, delay=0.2 * self.settings.pace)
                else:
                    sync.snapshot = await self.in_studio(rec, lambda f: run_analytics(f, self.chrome, req))
                sync.state = "succeeded"
        except Exception as e:
            state, sync.error = error_of(e)
            sync.state = state  # type: ignore[assignment]
        changed()

    # -- search and calibration -----------------------------------------------------------------
    async def search(self, req: SearchRequest) -> dict:
        rec = self.recorder(new_id("task"))
        if self.settings.fake:
            return await fake.search(rec, req)
        async with self.searching:
            return await run_search(self.chrome, self.settings, self.sel, rec, req)

    def _calibration_video(self, given: str | None) -> str | None:
        if given:
            return given
        default = self.settings.root / "calibration.mp4"
        if not default.is_file() and shutil.which("ffmpeg"):
            subprocess.run(
                [
                    "ffmpeg",
                    "-loglevel",
                    "error",
                    "-y",
                    "-f",
                    "lavfi",
                    "-i",
                    "color=c=black:s=1080x1920:d=3",
                    "-c:v",
                    "libx264",
                    "-pix_fmt",
                    "yuv420p",
                    str(default),
                ],
                check=False,
                timeout=60,
            )
        return str(default) if default.is_file() else None

    async def calibrate(self, video_path: str | None) -> tuple[str, list[CalibrationStep]]:
        calibration_id = new_id("task")
        rec = self.recorder(calibration_id)
        if self.settings.fake:
            return calibration_id, await fake.calibrate(rec, self.sel)
        holder: list[Calibration] = []

        async def run(f: Flow) -> list[CalibrationStep]:
            holder.append(Calibration(f))
            return await run_calibration(
                holder[0], self.chrome, await asyncio.to_thread(self._calibration_video, video_path)
            )

        async with self.studio:
            try:
                return calibration_id, await self.in_studio(rec, run)
            except ChromeUnreachable:
                raise
            except Exception as e:
                steps = holder[0].steps if holder else []
                last = rec.steps[-1] if rec.steps else None
                steps.append(
                    CalibrationStep(
                        name="stopped",
                        ok=False,
                        detail=error_of(e)[1]["message"],
                        screenshot=last.screenshot if last else None,
                    )
                )
                return calibration_id, steps
