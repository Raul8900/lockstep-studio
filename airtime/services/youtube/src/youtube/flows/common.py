"""What every Studio flow shares: finding, clicking and typing at a person's pace, and the
signed-in check."""

import asyncio
import random
import re
import time
from dataclasses import dataclass
from urllib.parse import parse_qsl, urlencode, urlsplit, urlunsplit

from playwright.async_api import Locator, Page
from playwright.async_api import TimeoutError as PlaywrightTimeout

from ..config import Settings
from ..recorder import NeedsAttention, Recorder
from ..selectors import NotFound, Selectors

CHANNEL_RE = re.compile(r"/channel/(UC[\w-]{22})")


def with_hl(url: str) -> str:
    """The same URL with hl=en, so Studio and YouTube answer in English."""
    parts = urlsplit(url)
    query = [(k, v) for k, v in parse_qsl(parts.query, keep_blank_values=True) if k != "hl"] + [("hl", "en")]
    return urlunsplit((parts.scheme, parts.netloc, parts.path, urlencode(query), parts.fragment))


def _norm(text: str) -> str:
    return " ".join(text.split())


@dataclass
class Flow:
    settings: Settings
    sel: Selectors
    rec: Recorder
    page: Page

    # -- pacing -------------------------------------------------------------------------------
    async def pause(self, low: float = 0.4, high: float = 1.2) -> None:
        if self.settings.pace:
            await asyncio.sleep(random.uniform(low, high) * self.settings.pace)

    def key_delay(self) -> float:
        return random.uniform(30, 90) * self.settings.pace  # milliseconds per key

    # -- finding and acting -------------------------------------------------------------------
    async def find(
        self,
        key: str,
        *,
        scope: Locator | None = None,
        attached: bool = False,
        timeout: float | None = None,
        **subs: str,
    ) -> Locator:
        try:
            _, loc = await self.sel.find(
                scope or self.page,
                key,
                timeout=timeout or self.settings.step_timeout_s,
                attached=attached,
                **subs,
            )
            return loc
        except NotFound as e:
            raise NeedsAttention(
                "selector_not_found",
                f"{key}: none of its {len(e.tried)} selectors matched on {self.page.url}",
                {"key": key, "tried": e.tried, "url": self.page.url},
            ) from e

    async def click(self, key: str, **kwargs) -> Locator:
        loc = await self.find(key, **kwargs)
        await self.pause()
        try:
            await loc.click()
        except PlaywrightTimeout as e:
            raise NeedsAttention(
                "not_clickable",
                f"{key} was found but could not be clicked on {self.page.url}",
                {"key": key, "error": str(e).splitlines()[0]},
            ) from e
        return loc

    async def fill_text(self, key: str, text: str, **kwargs) -> None:
        """Replace a text box's content: typed key by key when short (a title), pasted line by
        line when long (a description). Read back and compared before going on."""
        loc = await self.find(key, **kwargs)
        await self.pause()
        tag = await loc.evaluate("e => e.tagName.toLowerCase()")
        if tag in ("input", "textarea"):
            await loc.fill(text)
            got = await loc.input_value()
        else:  # Studio's contenteditable #textbox
            await loc.click()
            await self.page.keyboard.press("ControlOrMeta+A")
            await self.page.keyboard.press("Delete")
            lines = text.split("\n")
            for i, line in enumerate(lines):
                if len(text) <= 200:
                    await self.page.keyboard.type(line, delay=self.key_delay())
                elif line:
                    await self.page.keyboard.insert_text(line)
                if i < len(lines) - 1:
                    await self.page.keyboard.press("Enter")
            got = await loc.inner_text()
        if _norm(got) != _norm(text):
            raise NeedsAttention("text_mismatch", f"{key} reads {got[:80]!r} after typing", {"key": key})

    async def choose(self, trigger_key: str, option: str) -> None:
        """Open a dropdown and pick the option whose text is exactly `option`."""
        trigger = await self.click(trigger_key)
        try:
            await self.click("details.option", name=option, timeout=4)
        except NeedsAttention:
            # Studio words options its own way ("Science and technology" for "Science & Technology"):
            # match ignoring case, with "&" read as "and".
            option = re.sub(r"\s*&\s*", " and ", option).strip()
            pattern = "^" + re.escape(option) + "$"
            loc = self.page.locator(
                "ytcp-text-menu yt-formatted-string.item-text:visible, tp-yt-paper-item:visible, [role=option]:visible"
            ).filter(has_text=re.compile(pattern, re.I)).first
            await loc.click(timeout=8000)
        await self.wait_for(lambda: _text_has(trigger, option.split(" and ")[0]), f"{trigger_key} shows {option!r}")

    async def checked(self, key: str, **subs: str) -> None:
        loc = await self.click(key, **subs)
        await self.wait_for(
            lambda: loc.evaluate(
                "e => e.getAttribute('aria-checked') === 'true' || e.hasAttribute('checked')"
            ),
            f"{key} is selected",
        )

    async def wait_for(self, check, what: str, timeout: float = 5.0) -> None:
        deadline = time.monotonic() + timeout
        while not await check():
            if time.monotonic() > deadline:
                raise NeedsAttention(
                    "not_confirmed", f"Studio did not confirm: {what}", {"url": self.page.url}
                )
            await asyncio.sleep(0.25)

    async def step(self, name: str, detail: str | None = None, ok: bool = True) -> None:
        await self.rec.step(name, ok, detail, page=self.page)

    # -- the signed-in check --------------------------------------------------------------------
    async def open_studio(self) -> tuple[str | None, str | None]:
        """Open Studio; (channel_id, channel_name), or (None, None) when signed out."""
        await self.page.goto(with_hl(self.settings.studio_url + "/"), wait_until="domcontentloaded")
        signed_out = self.sel.raw("session.signed_out_url")
        deadline = time.monotonic() + self.settings.step_timeout_s
        channel_id = None
        while time.monotonic() < deadline:
            url = self.page.url
            if any(s in url for s in signed_out):
                return None, None
            if m := CHANNEL_RE.search(url):
                channel_id = m.group(1)
                break
            await asyncio.sleep(0.25)
        if not channel_id:
            raise NeedsAttention("studio_not_recognised", f"Studio did not open a channel ({self.page.url})")
        name = None
        try:
            _, loc = await self.sel.find(self.page, "session.channel_name", timeout=5)
            name = _norm(await loc.inner_text()) or None
        except NotFound:
            pass
        return channel_id, name

    async def require_studio(self) -> str:
        channel_id, name = await self.open_studio()
        if not channel_id:
            raise NeedsAttention(
                "not_signed_in", "YouTube is signed out in the Airtime Chrome: sign in by hand"
            )
        lang = (await self.page.evaluate("document.documentElement.lang") or "").lower()
        if lang and not lang.startswith("en"):
            raise NeedsAttention(
                "not_english", f"Studio is in {lang!r}: set the YouTube account language to English"
            )
        await self.step("open_studio", f"channel {channel_id} ({name or 'name not found'})")
        return channel_id


async def _text_has(loc: Locator, text: str) -> bool:
    return _norm(text) in _norm(await loc.inner_text())
