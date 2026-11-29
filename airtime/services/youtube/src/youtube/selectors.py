"""Selectors from selectors.yaml (plus the optional override), tried in order until one matches."""

import asyncio
import json
import re
import time
from importlib import resources
from pathlib import Path
from typing import Any

import yaml
from playwright.async_api import Error as PlaywrightError
from playwright.async_api import Locator, Page


class NotFound(Exception):
    def __init__(self, key: str, tried: list[str]):
        super().__init__(f"no selector for {key} matched")
        self.key, self.tried = key, tried


def _merge(base: dict, over: dict) -> dict:
    for key, value in over.items():
        if isinstance(value, dict) and isinstance(base.get(key), dict):
            _merge(base[key], value)
        else:
            base[key] = value
    return base


def _xpath_literal(text: str) -> str:
    if '"' not in text:
        return f'"{text}"'
    if "'" not in text:
        return f"'{text}'"
    return "concat(" + ", '\"', ".join(f'"{part}"' for part in text.split('"')) + ")"


class Selectors:
    def __init__(self, data: dict[str, Any]):
        self.data = data

    @classmethod
    def load(cls, override: Path | None = None) -> "Selectors":
        data = yaml.safe_load(resources.files("youtube").joinpath("selectors.yaml").read_text())
        if override and override.is_file():
            _merge(data, yaml.safe_load(override.read_text()) or {})
        return cls(data)

    def raw(self, key: str) -> Any:
        node: Any = self.data
        for part in key.split("."):
            node = node[part]
        return node

    def candidates(self, key: str, **subs: str) -> list[str]:
        """The key's selectors with {placeholders} filled; {name} is inserted as a quoted string."""
        value = self.raw(key)
        out = []
        for sel in [value] if isinstance(value, str) else value:
            for k, v in subs.items():
                if k == "name":
                    v = _xpath_literal(v) if sel.startswith("xpath=") else json.dumps(v, ensure_ascii=False)
                sel = sel.replace("{" + k + "}", v)
            out.append(sel)
        return out

    def text(self, key: str) -> re.Pattern[str]:
        return re.compile(self.data["texts"][key])

    def language_name(self, code: str) -> str | None:
        names = self.data["languages"]
        return names.get(code) or names.get(code.split("-")[0].lower())

    async def probe(
        self, scope: Page | Locator, key: str, *, attached: bool = False, **subs: str
    ) -> tuple[str, Locator] | None:
        """The first selector that matches now (visible, or only attached), without waiting."""
        for sel in self.candidates(key, **subs):
            # Studio keeps hidden copies of many elements: only a visible match counts.
            base = scope.locator(sel)
            loc = (base if attached else base.filter(visible=True)).first
            try:
                if await loc.count():
                    return sel, loc
            except PlaywrightError:  # an invalid selector or a page that navigated away
                continue
        return None

    async def find(
        self, scope: Page | Locator, key: str, *, timeout: float, attached: bool = False, **subs: str
    ) -> tuple[str, Locator]:
        deadline = time.monotonic() + timeout
        while True:
            hit = await self.probe(scope, key, attached=attached, **subs)
            if hit:
                return hit
            if time.monotonic() >= deadline:
                raise NotFound(key, self.candidates(key, **subs))
            await asyncio.sleep(0.25)
