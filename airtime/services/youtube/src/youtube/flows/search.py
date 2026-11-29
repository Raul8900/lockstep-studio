"""Signed-out YouTube search in an isolated browser context → a TopicProbe's results and stats."""

import json
import re
from urllib.parse import urlencode

from .. import parse
from ..browser import ENGLISH, Chrome
from ..config import Settings
from ..models import SearchRequest
from ..recorder import NeedsAttention, Recorder
from ..selectors import Selectors
from ..util import iso
from .common import Flow

INITIAL_DATA = re.compile(r"var ytInitialData\s*=\s*(\{.*?\});\s*</script>", re.S)


class InvalidFilter(ValueError):
    pass


def search_url(settings: Settings, sel: Selectors, req: SearchRequest) -> str:
    maps = sel.raw("search")
    for name, value, table in (
        ("sort", req.filters.sort, "sort"),
        ("upload_date", req.filters.upload_date, "upload_date"),
        ("type", req.filters.type, "type"),
    ):
        if value and value not in maps[table]:
            raise InvalidFilter(f"unknown {name} filter {value!r}; one of {sorted(maps[table])}")
    params = {"search_query": req.query, "hl": "en", "gl": req.market}
    if sp := parse.search_sp(req.filters.sort, req.filters.upload_date, req.filters.type, maps):
        params["sp"] = sp
    return f"{settings.web_url}/results?{urlencode(params)}"


async def run_search(
    chrome: Chrome, settings: Settings, sel: Selectors, rec: Recorder, req: SearchRequest
) -> dict:
    url = search_url(settings, sel, req)
    context = await chrome.isolated_context(locale=f"{req.language}-{req.market}")
    try:
        page = await context.new_page()
        page.set_default_timeout(settings.step_timeout_s * 1000)
        await page.set_extra_http_headers(ENGLISH)
        f = Flow(settings, sel, rec, page)
        await page.goto(url, wait_until="domcontentloaded")
        if "consent." in page.url:  # Europe: the cookie interstitial, answered "Reject all"
            await f.click("search.consent_reject")
            await page.wait_for_url(re.compile(r"/results\?"), timeout=settings.step_timeout_s * 1000)
        data = await page.evaluate("() => window.ytInitialData || null")
        if not data and (m := INITIAL_DATA.search(await page.content())):
            data = json.loads(m.group(1))
        if not data:
            await f.step("search", "no ytInitialData on the results page", ok=False)
            raise NeedsAttention("no_search_data", f"the results page had no ytInitialData ({page.url})")
        results = parse.search_results(data, req.max_results)
        await f.step("search", f"{len(results)} results for {req.query!r} in {req.market}")
    finally:
        await context.close()
    return {
        "query": req.query,
        "market": req.market,
        "language": req.language,
        "probed_at": iso(),
        "results": results,
        "stats": parse.probe_stats(results),
        "suggestions": [],
        "missing": [] if results else ["no results parsed"],
    }
