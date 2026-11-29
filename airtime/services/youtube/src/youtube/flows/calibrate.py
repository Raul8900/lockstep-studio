"""Calibration dry run: walk every Studio step against the real page, check each selector, and
leave only a private draft (the upload dialog is closed before anything is published)."""

from playwright.async_api import Locator

from .. import parse
from ..browser import Chrome
from ..models import CalibrationStep, SearchRequest
from ..recorder import NeedsAttention
from ..selectors import NotFound
from .analytics import _new_file
from .common import Flow, with_hl
from .search import run_search
from .upload import VIDEO_ID_RE


class Calibration:
    def __init__(self, f: Flow):
        self.f = f
        self.steps: list[CalibrationStep] = []

    async def check(
        self,
        name: str,
        key: str,
        *,
        click: bool = False,
        attached: bool = False,
        timeout: float = 10,
        detail: str | None = None,
        **subs: str,
    ) -> Locator | None:
        f = self.f
        try:
            selector, loc = await f.sel.find(f.page, key, timeout=timeout, attached=attached, **subs)
            if click:
                await f.pause()
                await loc.click()
        except NotFound:
            selector, loc = None, None
        except Exception as e:  # found but not clickable
            selector, loc, detail = None, None, f"{detail + '; ' if detail else ''}{e}"
        step = await f.rec.step(name, loc is not None, detail or key, page=f.page)
        self.steps.append(
            CalibrationStep(
                name=name,
                selector=selector or f.sel.candidates(key, **subs)[0],
                ok=loc is not None,
                screenshot=step.screenshot,
                detail=step.detail,
            )
        )
        return loc

    async def note(self, name: str, ok: bool, detail: str, selector: str | None = None) -> None:
        step = await self.f.rec.step(name, ok, detail, page=self.f.page)
        self.steps.append(
            CalibrationStep(name=name, selector=selector, ok=ok, screenshot=step.screenshot, detail=detail)
        )


async def run_calibration(c: Calibration, chrome: Chrome, video_path: str | None) -> list[CalibrationStep]:
    f = c.f
    channel_id, channel_name = await f.open_studio()
    await c.note(
        "signed_in",
        bool(channel_id),
        f"channel {channel_id} ({channel_name})"
        if channel_id
        else "signed out: sign in by hand in the Airtime Chrome",
    )
    if not channel_id:
        return c.steps
    await c.check("channel_name", "session.channel_name")
    await c.check("subscriber_count", "session.subscriber_count", timeout=5)

    video_id = await _upload_dialog(c, video_path)
    if video_id:
        await f.page.goto(
            with_hl(f"{f.settings.studio_url}/video/{video_id}/edit"), wait_until="domcontentloaded"
        )
        for name, key in (
            ("edit_page", "edit.page_ready"),
            ("edit_visibility", "edit.visibility_trigger"),
            ("edit_save", "edit.save"),
        ):
            await c.check(name, key, timeout=30 if name == "edit_page" else 10)
        await f.page.goto(
            with_hl(f"{f.settings.studio_url}/video/{video_id}/translations"), wait_until="domcontentloaded"
        )
        await c.check("translations_add_language", "translations.add_language", timeout=30)

    await _analytics(c, chrome, channel_id)
    try:
        probe = await run_search(
            chrome, f.settings, f.sel, f.rec, SearchRequest(query="space exploration", market="US")
        )
        await c.note("search", bool(probe["results"]), f"{len(probe['results'])} results parsed (signed out)")
    except Exception as e:
        await c.note("search", False, str(e))
    return c.steps


async def _upload_dialog(c: Calibration, video_path: str | None) -> str | None:
    f = c.f
    await c.check("create_button", "upload.create_button", click=True)
    await c.check("upload_menu_item", "upload.upload_menu_item", click=True)
    file_input = await c.check("file_input", "upload.file_input", attached=True)
    if not file_input or not video_path:
        if not video_path:
            await c.note(
                "calibration_video",
                False,
                "no calibration video: put a short MP4 at "
                "$AIRTIME_DATA_DIR/youtube/calibration.mp4 or pass video_path",
            )
        await c.check("close_dialog", "upload.close_dialog", click=True)
        return None
    await file_input.set_input_files(video_path)
    await c.check("details_form", "upload.details_ready", timeout=60)
    link = await c.check("video_link", "upload.video_link", timeout=60)
    video_id = None
    if link:
        href = await link.get_attribute("href") or ""
        video_id = m.group(1) if (m := VIDEO_ID_RE.search(href)) else None
        await c.note("draft_video", bool(video_id), f"draft {video_id}: delete it in Studio when done")
    title = await c.check("title", "details.title")
    if title:
        await title.click()
        await f.page.keyboard.press("ControlOrMeta+A")
        await f.page.keyboard.type("Airtime calibration (delete me)")
    await c.check("description", "details.description")
    await c.check(
        "thumbnail_input",
        "details.thumbnail_input",
        attached=True,
        timeout=5,
        detail="optional: absent for Shorts and unverified channels",
    )
    await c.check("playlist_trigger", "details.playlist_trigger")
    await c.check("made_for_kids_no", "details.made_for_kids_no", click=True)
    await c.check("made_for_kids_yes", "details.made_for_kids_yes")
    await c.check("show_more", "details.show_more", click=True)
    await c.check("advanced", "details.advanced")
    await c.check("altered_no", "details.altered_no", click=True)
    await c.check("altered_yes", "details.altered_yes")
    await c.check("tags_input", "details.tags_input")
    language = await c.check("language_trigger", "details.language_trigger", click=True)
    if language:
        await c.check("language_option", "details.option", click=True, name="English")
    await c.check("category_trigger", "details.category_trigger")
    await c.check("caption_cert_trigger", "details.caption_cert_trigger")
    for i in range(1, 6):
        if await f.sel.probe(f.page, "upload.visibility_step"):
            break
        if await f.sel.probe(f.page, "upload.monetization_step"):
            await c.note("monetization_step", False, "the dialog asks about monetization: not automated yet")
            break
        if not await c.check(f"next_{i}", "upload.next_button", click=True):
            break
    await c.check("visibility_step", "upload.visibility_step")
    await c.check("schedule_expand", "visibility.schedule_expand", click=True)
    await c.check("date_trigger", "visibility.date_trigger")
    await c.check("time_input", "visibility.time_input")
    await c.check("visibility_private", "visibility.radio", click=True, visibility="PRIVATE")
    await c.check("visibility_public", "visibility.radio", visibility="PUBLIC")
    await c.check("progress_label", "upload.progress_label")
    await c.check("done_button", "upload.done_button", detail="found, not clicked")
    await c.check(
        "close_dialog", "upload.close_dialog", click=True, detail="closed: the video stays a private draft"
    )
    return video_id


async def _analytics(c: Calibration, chrome: Chrome, channel_id: str) -> None:
    f = c.f
    cfg = f.sel.raw("analytics")
    url = cfg["explore_url"].format(
        studio=f.settings.studio_url,
        channel_id=channel_id,
        entity_type="CHANNEL",
        entity_id=channel_id,
        time_period=cfg["periods"]["last_28_days"],
        metrics="".join(f"&t_metrics={m}" for m in cfg["metrics"]),
        dimension=cfg["dimensions"]["video"],
    )
    await f.page.goto(url, wait_until="domcontentloaded")
    if not await c.check("analytics_table", "analytics.table_ready", timeout=60):
        return
    if not await c.check("export_button", "analytics.export_button", click=True):
        return
    f.rec.downloads.mkdir(parents=True, exist_ok=True)
    before = set(f.rec.downloads.iterdir())
    await chrome.downloads_to(f.rec.downloads)
    try:
        if await c.check("export_csv", "analytics.export_csv", click=True):
            path = await _new_file(f.rec.downloads, before, timeout=60)
            rows = parse.read_export(path)["table"]
            known = [
                k for k, cols in cfg["columns"].items() if rows and parse.column(rows[0], cols) is not None
            ]
            await c.note(
                "export_columns",
                bool(known),
                f"{path.name}: {len(rows)} rows; columns found: {', '.join(known) or 'none'}",
            )
    except NeedsAttention as e:
        await c.note("export_download", False, e.message)
    finally:
        await chrome.downloads_to(None)
