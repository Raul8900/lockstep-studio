import json
import os
from collections.abc import Callable
from datetime import UTC, datetime, timedelta
from pathlib import Path

import httpx
import pytest

from scout.core import Scout
from scout.fake import fake_transport
from scout.settings import Settings

FIXTURES = Path(__file__).parent / "fixtures"
# airtime/contracts in the repository (not in the image: schema checks are skipped there).
CONTRACTS = Path(__file__).resolve().parents[3] / "contracts"
START = datetime(2026, 11, 28, 18, 0, tzinfo=UTC)


@pytest.fixture(autouse=True)
def _clean_env(monkeypatch):
    """The developer's own AIRTIME_*, SCOUT_* or YOUTUBE_URL must not leak into the tests."""
    for name in list(os.environ):
        if name.startswith(("AIRTIME_", "SCOUT_")) or name == "YOUTUBE_URL":
            monkeypatch.delenv(name)


@pytest.fixture
def settings(tmp_path) -> Settings:
    return Settings(data_dir=tmp_path, config_dir=FIXTURES / "config", http_retries=0)


class Clock:
    def __init__(self) -> None:
        self.at = START

    def __call__(self) -> datetime:
        return self.at

    def advance(self, **delta: float) -> None:
        self.at += timedelta(**delta)


@pytest.fixture
def clock() -> Clock:
    return Clock()


class Recorder(httpx.AsyncBaseTransport):
    """The fake transport (recordings), counting requests; `override` may answer first."""

    def __init__(self) -> None:
        self.inner = fake_transport()
        self.requests: list[httpx.Request] = []
        self.override: Callable[[httpx.Request], httpx.Response | None] | None = None

    async def handle_async_request(self, request: httpx.Request) -> httpx.Response:
        self.requests.append(request)
        if self.override and (response := self.override(request)) is not None:
            return response
        return await self.inner.handle_async_request(request)

    def hosts(self) -> list[str]:
        return [request.url.host for request in self.requests]


@pytest.fixture
def transport() -> Recorder:
    return Recorder()


@pytest.fixture
async def scout(settings, transport, clock):
    scout = Scout.open(settings, transport, now=clock)
    yield scout
    await scout.aclose()


def validate(instance: object, definition: str) -> None:
    """Check against a definition in airtime/contracts/scout.schema.json."""
    jsonschema = pytest.importorskip("jsonschema")
    path = CONTRACTS / "scout.schema.json"
    if not path.is_file():
        pytest.skip("airtime/contracts is not available")
    schema = json.loads(path.read_text(encoding="utf-8"))
    jsonschema.Draft202012Validator({**schema, "$ref": f"#/$defs/{definition}"}).validate(instance)
