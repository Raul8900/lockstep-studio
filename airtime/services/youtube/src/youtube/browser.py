"""The connection to the owner's Chrome over the DevTools protocol (CDP)."""

import asyncio
import ipaddress
from pathlib import Path
from typing import Any
from urllib.parse import urlsplit, urlunsplit

import httpx
from playwright.async_api import Browser, BrowserContext, Page, Playwright, async_playwright

ENGLISH = {"Accept-Language": "en-US,en;q=0.9"}


class ChromeUnreachable(Exception):
    pass


def _host_header(cdp_url: str) -> dict[str, str]:
    """Chrome's DevTools server only answers Host: localhost or an IP address (its DNS-rebinding
    guard), so a name such as host.docker.internal is sent as localhost."""
    host = urlsplit(cdp_url).hostname or ""
    if host == "localhost":
        return {}
    try:
        ipaddress.ip_address(host)
        return {}
    except ValueError:
        return {"Host": "localhost"}


async def chrome_version(cdp_url: str, timeout: float = 3.0) -> dict[str, Any]:
    """GET /json/version, with the websocket URL pointed at the address we reached Chrome on."""
    async with httpx.AsyncClient(timeout=timeout) as client:
        r = await client.get(cdp_url.rstrip("/") + "/json/version", headers=_host_header(cdp_url))
        r.raise_for_status()
        info = r.json()
    ws = urlsplit(info["webSocketDebuggerUrl"])
    info["webSocketDebuggerUrl"] = urlunsplit((ws.scheme, urlsplit(cdp_url).netloc, ws.path, ws.query, ""))
    return info


class Chrome:
    """One Playwright connection, made on first use and again after Chrome restarts."""

    def __init__(self, cdp_url: str):
        self.cdp_url = cdp_url
        self._pw: Playwright | None = None
        self._browser: Browser | None = None
        self._lock = asyncio.Lock()

    async def browser(self) -> Browser:
        async with self._lock:
            if self._browser and self._browser.is_connected():
                return self._browser
            try:
                info = await chrome_version(self.cdp_url)
            except Exception as e:
                raise ChromeUnreachable(f"Chrome is not reachable at {self.cdp_url}: {e}") from e
            if self._pw is None:
                self._pw = await async_playwright().start()
            self._browser = await self._pw.chromium.connect_over_cdp(
                info["webSocketDebuggerUrl"], headers=_host_header(self.cdp_url) or None, timeout=20_000
            )
            return self._browser

    async def studio_page(self, timeout_s: float) -> Page:
        """A new tab in the signed-in profile (the browser's default context)."""
        browser = await self.browser()
        if not browser.contexts:
            raise ChromeUnreachable("Chrome has no default browser context")
        return await self._prepare(await browser.contexts[0].new_page(), timeout_s)

    async def isolated_context(self, locale: str) -> BrowserContext:
        """A fresh, signed-out context (like an incognito window); close it when done."""
        browser = await self.browser()
        return await browser.new_context(locale=locale, viewport={"width": 1280, "height": 900})

    async def _prepare(self, page: Page, timeout_s: float) -> Page:
        page.set_default_timeout(timeout_s * 1000)
        await page.set_extra_http_headers(ENGLISH)
        return page

    async def downloads_to(self, folder: Path | None) -> None:
        """Send the default context's downloads straight into a shared folder (the same absolute
        path on the host and in the container), or back to Chrome's default with None."""
        browser = await self.browser()
        cdp = await browser.new_browser_cdp_session()
        try:
            if folder is None:
                await cdp.send("Browser.setDownloadBehavior", {"behavior": "default"})
            else:
                folder.mkdir(parents=True, exist_ok=True)
                await cdp.send(
                    "Browser.setDownloadBehavior",
                    {"behavior": "allow", "downloadPath": str(folder), "eventsEnabled": True},
                )
        finally:
            await cdp.detach()

    async def close(self) -> None:
        if self._browser and self._browser.is_connected():
            await self._browser.close()  # over CDP this only disconnects; Chrome keeps running
        if self._pw:
            await self._pw.stop()
        self._browser, self._pw = None, None
