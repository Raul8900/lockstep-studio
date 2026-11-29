"""A task's steps, each with a screenshot and a DOM dump under $AIRTIME_DATA_DIR/youtube/."""

import gzip
import re
from collections.abc import Callable
from html import escape
from pathlib import Path
from typing import Any

from PIL import Image, ImageDraw, ImageFont
from playwright.async_api import Page

from .models import Step
from .util import iso


class NeedsAttention(Exception):
    """Studio did not look as expected: stop and let a person look, never guess."""

    def __init__(self, code: str, message: str, details: dict[str, Any] | None = None):
        super().__init__(message)
        self.code, self.message, self.details = code, message, details or {}

    def error(self) -> dict[str, Any]:
        return {"code": self.code, "message": self.message, "details": self.details}


class Recorder:
    def __init__(self, root: Path, task_id: str, on_change: Callable[[], None] | None = None):
        self.task_id = task_id
        self.screens = root / "screens" / task_id
        self.dom = root / "dom" / task_id
        self.downloads = root / "downloads" / task_id
        self.steps: list[Step] = []
        self.video_id: str | None = None
        self.on_change = on_change or (lambda: None)

    def set_video(self, video_id: str) -> None:
        self.video_id = video_id
        self.on_change()

    async def step(
        self, name: str, ok: bool = True, detail: str | None = None, page: Page | None = None
    ) -> Step:
        stem = f"{len(self.steps) + 1:02d}-{re.sub(r'[^a-z0-9_-]+', '-', name.lower())}"
        shot = self.screens / f"{stem}.png"
        self.screens.mkdir(parents=True, exist_ok=True)
        self.dom.mkdir(parents=True, exist_ok=True)
        try:
            if page is None:  # fake mode: a card standing in for the page
                _card(shot, [name, "ok" if ok else "FAILED", detail or "", self.task_id])
                html = f"<html><body><h1>fake studio</h1><p>{escape(name)}</p><p>{escape(detail or '')}</p></body></html>"
            else:
                await page.screenshot(path=str(shot), timeout=15_000)
                html = f"<!-- {page.url} -->\n" + await page.content()
            (self.dom / f"{stem}.html.gz").write_bytes(gzip.compress(html.encode()))
            screenshot: str | None = str(shot)
        except Exception as e:  # a lost tab must not hide the step itself
            screenshot, detail = None, f"{detail + '; ' if detail else ''}no screenshot: {e}"
        step = Step(name=name, ok=ok, screenshot=screenshot, at=iso(), detail=detail)
        self.steps.append(step)
        self.on_change()
        return step


def _card(path: Path, lines: list[str]) -> None:
    img = Image.new("RGB", (540, 960), (24, 24, 28))
    draw = ImageDraw.Draw(img)
    big, small = ImageFont.load_default(36), ImageFont.load_default(22)
    draw.text((32, 48), "FAKE STUDIO", fill=(255, 64, 64), font=big)
    y = 130
    for line in lines:
        for chunk in [line[i : i + 38] for i in range(0, len(line), 38)][:6] or [""]:
            draw.text((32, y), chunk, fill=(235, 235, 235), font=small)
            y += 32
        y += 16
    img.save(path)
