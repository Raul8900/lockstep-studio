"""Analytics: Studio's Advanced mode, exported as CSV, plus best-effort JSON for retention."""

import asyncio
import json
import time
from datetime import timedelta
from pathlib import Path
from typing import Any

from playwright.async_api import Response
from playwright.async_api import TimeoutError as PlaywrightTimeout

from .. import parse
from ..browser import Chrome
from ..models import SyncRequest
from ..recorder import NeedsAttention
from ..selectors import NotFound
from ..util import iso, now
from .common import Flow, with_hl

PERIOD_DAYS = {"last_7_days": 7, "last_28_days": 28, "last_90_days": 90}


async def run_analytics(f: Flow, chrome: Chrome, req: SyncRequest) -> dict[str, Any]:
    cfg = f.sel.raw("analytics")
    channel_id = await f.require_studio()
    missing: list[str] = []
    subscribers = await _subscribers(f)
    if subscribers is None:
        missing.append("channel subscribers (not shown on the dashboard)")

    captured: list[tuple[str, Any]] = []

    async def keep_json(response: Response) -> None:
        if cfg["json_url_contains"] in response.url:
            try:
                data = await response.json()
            except Exception:
                return
            captured.append((response.url, data))
            (f.rec.downloads / "json").mkdir(parents=True, exist_ok=True)
            (f.rec.downloads / "json" / f"{len(captured):03d}.json").write_text(json.dumps(data))

    f.page.on("response", keep_json)
    await chrome.downloads_to(f.rec.downloads)
    try:
        table = await _export(f, cfg, req.period, "CHANNEL", channel_id, channel_id, "video")
        rows = [
            r
            for r in table["table"]
            if (parse.column(r, cfg["id_columns"]["video_id"]) or "").lower() != "total"
        ]
        total_row = next(
            (
                r
                for r in table["table"]
                if (parse.column(r, cfg["id_columns"]["video_id"]) or "").lower() == "total"
            ),
            None,
        )
        missing += [
            f"{name} (not in the export)"
            for name, cols in cfg["columns"].items()
            if rows and parse.column(rows[0], cols) is None
        ]
        videos = {}
        for row in rows:
            vid = parse.column(row, cfg["id_columns"]["video_id"])
            if not vid or (req.video_ids is not None and vid not in req.video_ids):
                continue
            duration = parse.seconds(parse.column(row, cfg["id_columns"]["duration_s"]))
            videos[vid] = {
                "video_id": vid,
                "title": parse.column(row, cfg["id_columns"]["title"]) or None,
                "published_at": parse.studio_date(parse.column(row, cfg["id_columns"]["published_at"])),
                "is_short": duration <= 180 if duration is not None else None,
                "metrics": parse.metrics(row, cfg["columns"]),
                "by_country": [],
                "traffic_sources": [],
                "retention": [],
            }
        for vid in req.video_ids or []:
            if vid not in videos:
                missing.append(f"{vid}: no row in this period")
                videos[vid] = {
                    "video_id": vid,
                    "title": None,
                    "published_at": None,
                    "is_short": None,
                    "metrics": dict.fromkeys(cfg["columns"]),
                    "by_country": [],
                    "traffic_sources": [],
                    "retention": [],
                }
            await _breakdowns(f, cfg, req.period, channel_id, videos[vid], captured, missing)
        if req.video_ids is None:
            missing.append("per-video countries, traffic sources and retention: only for requested video_ids")
    finally:
        f.page.remove_listener("response", keep_json)
        await chrome.downloads_to(None)

    channel = {"subscribers": subscribers, "views": None, "watch_hours": None, "estimated_revenue_usd": None}
    totals = parse.metrics(total_row, cfg["columns"]) if total_row else None
    for key in ("views", "watch_hours", "estimated_revenue_usd"):
        if totals:
            channel[key] = totals[key]
        else:  # no Total row: add the rows up
            values = [v["metrics"][key] for v in videos.values() if v["metrics"][key] is not None]
            channel[key] = round(sum(values), 3) if values else None
    dates = sorted(d for r in table["chart"] if (d := parse.column(r, cfg["id_columns"]["date"])))
    end = now().date()
    start = end - timedelta(days=PERIOD_DAYS.get(req.period, 0))
    return {
        "taken_at": iso(),
        "period": {
            "start": dates[0][:10] if dates else start.isoformat(),
            "end": dates[-1][:10] if dates else end.isoformat(),
        },
        "channel": channel,
        "videos": list(videos.values()),
        "missing": missing,
    }


async def _subscribers(f: Flow) -> float | None:
    """The dashboard's "Current subscribers" card, which loads after the page itself."""
    try:
        _, loc = await f.sel.find(f.page, "session.subscriber_count", timeout=10)
    except NotFound:
        return None
    words = (await loc.inner_text()).split()
    return parse.number(words[0]) if words else None


async def _export(
    f: Flow, cfg: dict, period: str, entity_type: str, entity_id: str, channel_id: str, dim: str
) -> dict:
    url = cfg["explore_url"].format(
        studio=f.settings.studio_url,
        channel_id=channel_id,
        entity_type=entity_type,
        entity_id=entity_id,
        time_period=cfg["periods"][period],
        metrics="".join(f"&t_metrics={m}" for m in cfg["metrics"]),
        dimension=cfg["dimensions"][dim],
    )
    before = set(f.rec.downloads.iterdir())
    await f.page.goto(with_hl(url), wait_until="domcontentloaded")
    await f.find("analytics.table_ready", timeout=60)
    await f.pause(1, 2.5)
    await f.click("analytics.export_button")
    await f.click("analytics.export_csv")
    path = await _new_file(f.rec.downloads, before, timeout=90)
    await f.step(f"export_{dim}" + ("" if entity_type == "CHANNEL" else f"_{entity_id}"), path.name)
    return parse.read_export(path)


async def _new_file(folder: Path, before: set[Path], timeout: float) -> Path:
    deadline = time.monotonic() + timeout
    while time.monotonic() < deadline:
        done = [
            p
            for p in folder.iterdir()
            if p not in before and p.is_file() and not p.name.endswith((".crdownload", ".tmp"))
        ]
        if done:
            return done[0]
        await asyncio.sleep(0.5)
    raise NeedsAttention("no_download", "the CSV export did not arrive in the downloads folder")


async def _breakdowns(
    f: Flow, cfg: dict, period: str, channel_id: str, video: dict, captured: list, missing: list[str]
) -> None:
    vid, ids = video["video_id"], cfg["id_columns"]
    try:
        rows = (await _export(f, cfg, period, "VIDEO", vid, channel_id, "country"))["table"]
        video["by_country"] = [
            {
                "country": c,
                "views": m["views"],
                "watch_hours": m["watch_hours"],
                "estimated_revenue_usd": m["estimated_revenue_usd"],
            }
            for r in rows
            if (c := parse.column(r, ids["country"])) and c.lower() != "total"
            for m in [parse.metrics(r, cfg["columns"])]
        ]
        rows = (await _export(f, cfg, period, "VIDEO", vid, channel_id, "traffic"))["table"]
        video["traffic_sources"] = [
            {"source": s, "views": parse.number(parse.column(r, cfg["columns"]["views"]))}
            for r in rows
            if (s := parse.column(r, ids["source"])) and s.lower() != "total"
        ]
    except NeedsAttention as e:
        missing.append(f"{vid}: countries and traffic sources ({e.message})")
    first = len(captured)
    try:
        await f.page.goto(
            cfg["engagement_url"].format(studio=f.settings.studio_url, video_id=vid),
            wait_until="domcontentloaded",
        )
        try:  # let the report's JSON arrive
            await f.page.wait_for_load_state("networkidle", timeout=15_000)
        except PlaywrightTimeout:
            pass
        await f.pause(1, 2)
        await f.step(f"engagement_{vid}")
    except Exception as e:
        missing.append(f"{vid}: retention (engagement page: {e})")
        return
    for _, data in captured[first:]:
        if curve := parse.find_retention(data):
            video["retention"] = curve
            return
    missing.append(f"{vid}: retention (not found in Studio's JSON)")
