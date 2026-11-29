"""Upload → details → more options → visibility or schedule → localizations → captions.
With resume_video_id the same steps run on that video's edit page instead of a new upload."""

import asyncio
import re
import time

from playwright.async_api import TimeoutError as PlaywrightTimeout

from ..models import UploadRequest
from ..recorder import NeedsAttention
from ..util import now
from .common import Flow, with_hl

VIDEO_ID_RE = re.compile(r"(?:youtu\.be/|/shorts/|[?&]v=|/video/)([A-Za-z0-9_-]{11})")
# Studio shows the schedule in the browser's own time zone: let the browser convert it, as
# "Nov 30, 2026" and "9:30 PM" (no time zone database needed here).
LOCAL_TIME_JS = """(iso) => {
  const d = new Date(iso), months = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
  const h = d.getHours() % 12 || 12, m = String(d.getMinutes()).padStart(2, "0");
  return [`${months[d.getMonth()]} ${d.getDate()}, ${d.getFullYear()}`, `${h}:${m} ${d.getHours() < 12 ? "AM" : "PM"}`,
          Intl.DateTimeFormat().resolvedOptions().timeZone];
}"""


async def run_upload(f: Flow, req: UploadRequest) -> dict:
    """Returns {state, video_id, url}; raises NeedsAttention when Studio does not look as expected."""
    await f.require_studio()
    visibility = "private" if req.dry_run else req.visibility
    schedule = req.publish_at(now())

    if req.resume_video_id:
        video_id = req.resume_video_id
        f.rec.set_video(video_id)
        await f.page.goto(
            with_hl(f"{f.settings.studio_url}/video/{video_id}/edit"), wait_until="domcontentloaded"
        )
        await f.find("edit.page_ready")
        if await f.sel.probe(f.page, "edit.processing_error"):
            raise NeedsAttention(
                "video_broken", f"video {video_id} shows a processing error; upload it again"
            )
        await f.step("open_edit_page", f"resuming video {video_id}")
        draft = await f.sel.probe(f.page, "edit.edit_draft")
        if draft:
            # A draft (the upload stopped before Publish) has no visibility control on its edit page:
            # reopen it in the upload dialog and finish the same wizard a new upload goes through.
            await draft[1].click()
            await wait_details(f)
            url = await video_url(f, video_id)
            await f.step("edit_draft", f"draft {video_id} reopened")
            await finish_wizard(f, req, visibility, schedule)
        else:
            await fill_details(f, req, edit=True)
            await set_visibility(f, visibility, schedule, edit=True)
            await f.click("edit.save")
            await f.find("edit.saved", timeout=60)
            await f.step("save", "saved")
            url = await video_url(f, video_id)
    else:
        await f.click("upload.create_button")
        await f.click("upload.upload_menu_item")
        file_input = await f.find("upload.file_input", attached=True)
        await f.step("open_upload_dialog")
        await f.pause(1, 2.5)
        await set_file_by_path(f.page, file_input, req.video_path)
        await wait_details(f)
        url, video_id = await read_video_link(f)
        f.rec.set_video(video_id)
        await f.step("select_file", f"video {video_id} is uploading")
        await finish_wizard(f, req, visibility, schedule)

    for item in req.localizations:
        await add_localization(f, video_id, item.language, item.title, item.description)
    for caption in req.captions:
        await add_captions(f, video_id, caption.language, caption.path)
    return {"state": "scheduled" if schedule else "published", "video_id": video_id, "url": url}


async def finish_wizard(f: Flow, req: UploadRequest, visibility: str, schedule) -> None:
    """The upload dialog from the details form to Publish: details, visibility, checks, done."""
    await fill_details(f, req, edit=False)
    await to_visibility_step(f)
    await set_visibility(f, visibility, schedule, edit=False)
    await wait_processing(f)
    await f.click("upload.done_button")
    await f.click("upload.finished_close", timeout=90)
    await f.wait_for(lambda: _hidden(f, "upload.dialog"), "the upload dialog closed", timeout=30)
    await f.step("publish", "dry run: saved as private" if req.dry_run else None)


async def _hidden(f: Flow, key: str) -> bool:
    return await f.sel.probe(f.page, key) is None


async def wait_details(f: Flow) -> None:
    """After the file is chosen: the details form, or an error such as the daily upload limit."""
    deadline = time.monotonic() + max(f.settings.step_timeout_s, 60)
    while time.monotonic() < deadline:
        if await f.sel.probe(f.page, "upload.details_ready"):
            return
        if hit := await f.sel.probe(f.page, "upload.error"):
            text = (await hit[1].inner_text()).strip()
            if text:
                code = "daily_upload_limit" if f.sel.text("daily_limit").search(text) else "upload_error"
                raise NeedsAttention(code, f"Studio says: {text[:300]}")
        await asyncio.sleep(0.5)
    raise NeedsAttention("selector_not_found", "the details form did not appear after choosing the file")


async def read_video_link(f: Flow) -> tuple[str, str]:
    link = await f.find("upload.video_link", timeout=60)
    deadline = time.monotonic() + 60
    while time.monotonic() < deadline:  # the link is filled in once Studio has created the video
        href = (await link.get_attribute("href")) or ""
        if m := VIDEO_ID_RE.search(href):
            return href, m.group(1)
        await asyncio.sleep(0.5)
    raise NeedsAttention("no_video_id", "Studio showed no video link")


async def video_url(f: Flow, video_id: str) -> str:
    hit = await f.sel.probe(f.page, "upload.video_link")
    href = (await hit[1].get_attribute("href")) if hit else None
    return href if href and video_id in href else f"https://youtu.be/{video_id}"


async def fill_details(f: Flow, req: UploadRequest, edit: bool) -> None:
    notes = []
    await f.fill_text("details.title", req.title)
    await f.fill_text("details.description", req.description)
    if req.thumbnail_path:
        if hit := await f.sel.probe(f.page, "details.thumbnail_input", attached=True):
            await f.pause()
            await hit[1].set_input_files(req.thumbnail_path)
            notes.append("thumbnail set")
        else:
            notes.append("no thumbnail input (Shorts, or the channel is not verified): skipped")
    if req.playlist:
        notes.append(await choose_playlist(f, req.playlist))
    await f.checked("details.made_for_kids_yes" if req.made_for_kids else "details.made_for_kids_no")
    await f.step("details", "; ".join(notes) or None, ok=not any("not found" in n for n in notes))

    if not await f.sel.probe(f.page, "details.advanced"):
        await f.click("details.show_more")
        await f.find("details.advanced")
    await f.checked("details.altered_yes" if req.altered_content else "details.altered_no")
    if edit:  # tags from an earlier attempt are removed first
        if hit := await f.sel.probe(f.page, "details.tags_clear"):
            await hit[1].click()
        for _ in range(100):
            if not (hit := await f.sel.probe(f.page, "details.tag_remove")):
                break
            await hit[1].click()
    if req.tags:
        tags = await f.find("details.tags_input")
        await f.pause()
        await tags.press_sequentially(",".join(req.tags) + ",", delay=f.key_delay() / 3)
    if req.language:
        name = f.sel.language_name(req.language)
        if not name:
            raise NeedsAttention(
                "unknown_language", f"no Studio name for language {req.language!r} in selectors.yaml"
            )
        await f.choose("details.language_trigger", name)
    # Caption certification only shows on some videos (US TV rules); it is optional, so skip it when absent.
    if req.captions and await f.sel.probe(f.page, "details.caption_cert_trigger"):
        await f.choose("details.caption_cert_trigger", f.sel.raw("texts.caption_certification"))
    if req.category:
        await f.choose("details.category_trigger", req.category)
    await f.step("more_options", f"{len(req.tags)} tags, language {req.language}, category {req.category}")


async def choose_playlist(f: Flow, playlist: str) -> str:
    await f.click("details.playlist_trigger")
    if hit := await f.sel.probe(f.page, "details.playlist_search"):
        await hit[1].fill(playlist)
    try:
        await f.click("details.playlist_item", name=playlist, timeout=8)
        note = f"playlist {playlist!r}"
    except NeedsAttention:
        note = f"playlist {playlist!r} not found: skipped"
    await f.click("details.playlist_done")
    return note


async def to_visibility_step(f: Flow) -> None:
    for i in range(1, 6):
        if await f.sel.probe(f.page, "upload.visibility_step"):
            return
        if await f.sel.probe(f.page, "upload.monetization_step"):
            raise NeedsAttention("monetization_step", "the dialog asks about monetization: not automated yet")
        await f.click("upload.next_button")
        await f.pause(0.8, 1.6)
        await f.step(f"next_{i}")
    raise NeedsAttention("selector_not_found", "the visibility step did not appear after 5 × Next")


async def set_visibility(f: Flow, visibility: str, schedule, edit: bool) -> None:
    if edit:
        await f.click("edit.visibility_trigger")
    if schedule:
        await f.click("visibility.schedule_expand")
        date_text, time_text, tz = await f.page.evaluate(LOCAL_TIME_JS, schedule.isoformat())
        trigger = await f.click("visibility.date_trigger")
        date_input = await f.find("visibility.date_input")
        await date_input.fill(date_text)
        await date_input.press("Enter")
        time_input = await f.find("visibility.time_input")
        await f.pause()
        await time_input.fill(time_text)
        await time_input.press("Enter")
        await f.wait_for(
            lambda: _schedule_shows(trigger, time_input, date_text, time_text),
            f"the schedule {date_text} {time_text}",
        )
        detail = f"scheduled for {date_text} {time_text} ({tz})"
    else:
        await f.checked("visibility.radio", visibility=visibility.upper())
        detail = visibility
    await f.step("schedule" if schedule else "visibility", detail)
    if edit:
        await f.click("edit.visibility_done")


async def _schedule_shows(trigger, time_input, date_text: str, time_text: str) -> bool:
    return date_text in await trigger.inner_text() and (await time_input.input_value()).strip() == time_text


async def wait_processing(f: Flow) -> None:
    """Wait for the file to finish uploading and for YouTube's checks, reading the progress label."""
    uploading, done, issue = f.sel.text("uploading"), f.sel.text("checks_done"), f.sel.text("checks_issue")
    label = await f.find("upload.progress_label")
    start = time.monotonic()
    uploaded = False
    while True:
        text = " ".join((await label.inner_text()).split())
        if f.sel.text("daily_limit").search(text):
            raise NeedsAttention("daily_upload_limit", f"Studio says: {text}")
        if issue.search(text):
            raise NeedsAttention("checks_issue", f"YouTube's checks: {text}")
        if done.search(text):
            await f.step("checks", text)
            return
        if not uploaded and not uploading.search(text):
            uploaded = True
            await f.step("upload_complete", text)
        limit = f.settings.checks_timeout_s + (f.settings.upload_timeout_s if not uploaded else 0)
        if time.monotonic() - start > limit:
            raise NeedsAttention("processing_timeout", f"still waiting after {limit:.0f} s: {text}")
        await asyncio.sleep(2)


async def _row(f: Flow, language: str):
    """The language's row on the video's Subtitles page, added if it is not there yet."""
    name = f.sel.language_name(language)
    if not name:
        raise NeedsAttention(
            "unknown_language", f"no Studio name for language {language!r} in selectors.yaml"
        )
    if not await f.sel.probe(f.page, "translations.row", name=name):
        await f.click("translations.add_language")
        await f.click("details.option", name=name)
    return name, await f.find("translations.row", name=name)


async def _open_translations(f: Flow, video_id: str) -> None:
    url = with_hl(f"{f.settings.studio_url}/video/{video_id}/translations")
    if not f.page.url.startswith(url.split("?")[0]):
        await f.page.goto(url, wait_until="domcontentloaded")
    await f.find("translations.add_language")


async def add_localization(f: Flow, video_id: str, language: str, title: str, description: str) -> None:
    await _open_translations(f, video_id)
    name, row = await _row(f, language)
    await f.click("translations.metadata_add", scope=row)
    await f.fill_text("translations.title_input", title)
    if description:
        await f.fill_text("translations.description_input", description)
    await f.click("translations.publish")
    await f.wait_for(
        lambda: _hidden(f, "translations.title_input"), "the translation was published", timeout=30
    )
    await f.step(f"localization_{language}", f"{name}: title and description")


async def add_captions(f: Flow, video_id: str, language: str, path: str) -> None:
    await _open_translations(f, video_id)
    name, row = await _row(f, language)
    await f.click("translations.captions_add", scope=row)
    await f.click("translations.upload_file")
    await f.checked("translations.with_timing")
    try:  # Continue opens the file chooser: answer it, so no native dialog is left open
        async with f.page.expect_file_chooser(timeout=10_000) as chooser:
            await f.click("translations.continue")
        await (await chooser.value).set_files(path)
    except PlaywrightTimeout:  # no chooser: set the file on the input itself
        file_input = await f.find("translations.file_input", attached=True)
        await file_input.set_input_files(path)
    await f.click("translations.publish")
    await f.wait_for(lambda: _hidden(f, "translations.publish"), "the subtitles were published", timeout=60)
    await f.step(f"captions_{language}", f"{name}: {path.rsplit('/', 1)[-1]}")


async def set_file_by_path(page, file_input, path: str) -> None:
    """Give Chrome the file by its path over CDP (DOM.setFileInputFiles), so Chrome reads it itself.
    Playwright's set_input_files streams the bytes when it thinks the browser is elsewhere and refuses
    files over 50 MB; here Chrome runs on this machine and the data folder has the same path for both."""
    await file_input.evaluate("el => { window.__airtimeFileInput = el; }")
    cdp = await page.context.new_cdp_session(page)
    try:
        ref = await cdp.send("Runtime.evaluate", {"expression": "window.__airtimeFileInput"})
        object_id = ref["result"]["objectId"]
        await cdp.send("DOM.setFileInputFiles", {"files": [path], "objectId": object_id})
    finally:
        await page.evaluate("() => { delete window.__airtimeFileInput; }")
        await cdp.detach()
