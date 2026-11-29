"""Shared fixtures: the mock Studio, Playwright's Chromium reached over CDP exactly as the host
Chrome is in production, contract schemas and small media files."""

import asyncio
import json
import os
import socket
import subprocess
import sys
import time
from pathlib import Path

import httpx
import pytest
from jsonschema import Draft202012Validator
from referencing import Registry, Resource

from youtube.config import Settings
from youtube.mockstudio.server import start_in_thread
from youtube.service import Service

CONTRACTS = Path(__file__).resolve().parents[3] / "contracts"
TERMINAL = {"published", "scheduled", "failed", "needs_attention", "succeeded"}


# -- contracts --------------------------------------------------------------------------------------
@pytest.fixture(scope="session")
def contract():
    """contract(defn, instance): validate against a $def of youtube.schema.json (or scout's)."""
    schemas = {p.stem.split(".")[0]: json.loads(p.read_text()) for p in CONTRACTS.glob("*.schema.json")}
    registry = Registry().with_resources([(s["$id"], Resource.from_contents(s)) for s in schemas.values()])

    def check(defn: str, instance, schema: str = "youtube") -> None:
        ref = {"$ref": f"{schemas[schema]['$id']}#/$defs/{defn}"}
        errors = list(Draft202012Validator(ref, registry=registry).iter_errors(instance))
        assert not errors, [f"{list(e.absolute_path)}: {e.message}" for e in errors]

    return check


# -- media ------------------------------------------------------------------------------------------
@pytest.fixture
def media(tmp_path) -> dict[str, str]:
    folder = tmp_path / "publish" / "prd_test"
    folder.mkdir(parents=True)
    video = folder / "video.mp4"
    video.write_bytes(b"\x00\x00\x00\x18ftypmp42" + b"\x00" * 2048)
    thumb = folder / "thumbnail.png"
    thumb.write_bytes(b"\x89PNG\r\n\x1a\n" + b"\x00" * 64)
    srt = "1\n00:00:00,000 --> 00:00:02,000\nHello from Airtime\n"
    (folder / "en.srt").write_text(srt)
    (folder / "hi.srt").write_text(srt.replace("Hello from Airtime", "नमस्ते"))
    return {
        "video": str(video),
        "thumb": str(thumb),
        "en": str(folder / "en.srt"),
        "hi": str(folder / "hi.srt"),
    }


# -- mock Studio and Chromium -----------------------------------------------------------------------
@pytest.fixture(scope="session")
def mock_studio():
    server, state, url = start_in_thread()
    yield state, url
    server.shutdown()


def _free_port() -> int:
    with socket.socket() as s:
        s.bind(("127.0.0.1", 0))
        return s.getsockname()[1]


def _chromium() -> str | None:
    if exe := os.environ.get("TEST_CHROME"):
        return exe
    code = "from playwright.sync_api import sync_playwright\nwith sync_playwright() as p: print(p.chromium.executable_path)"
    out = subprocess.run(
        [sys.executable, "-c", code], capture_output=True, text=True, check=False
    ).stdout.strip()
    return out if out and Path(out).is_file() else None


@pytest.fixture(scope="session")
def chromium(tmp_path_factory) -> str:
    """Playwright's Chromium started with --remote-debugging-port on 127.0.0.1 (one for the session)."""
    exe = _chromium()
    if not exe:
        pytest.skip("no Chromium: run `uv run playwright install chromium` (or set TEST_CHROME)")
    port = _free_port()
    profile = tmp_path_factory.mktemp("chrome-profile")
    proc = subprocess.Popen(
        [
            exe,
            "--headless=new",
            f"--remote-debugging-port={port}",
            "--remote-debugging-address=127.0.0.1",
            f"--user-data-dir={profile}",
            "--no-first-run",
            "--no-default-browser-check",
            "--disable-gpu",
            "--disable-dev-shm-usage",
            "--window-size=1280,900",
            "about:blank",
        ],
        stdout=subprocess.DEVNULL,
        stderr=subprocess.DEVNULL,
    )
    url = f"http://127.0.0.1:{port}"
    deadline = time.monotonic() + 30
    while True:
        try:
            httpx.get(url + "/json/version", timeout=1).raise_for_status()
            break
        except httpx.HTTPError:
            if time.monotonic() > deadline or proc.poll() is not None:
                proc.kill()
                pytest.fail(f"Chromium did not answer on {url}")
            time.sleep(0.2)
    yield url
    proc.terminate()
    try:
        proc.wait(10)
    except subprocess.TimeoutExpired:
        proc.kill()


@pytest.fixture
def settings(tmp_path, chromium, mock_studio) -> Settings:
    state, url = mock_studio
    state.reset({"upload_ms": 800})
    return Settings(
        data_dir=tmp_path,
        fake=False,
        cdp_url=chromium,
        studio_url=url,
        web_url=url,
        pace=0,
        upload_gap_s=0,
        step_timeout_s=10,
        session_ttl_s=0,
        selectors_file=tmp_path / "none.yaml",
    )


@pytest.fixture
async def service(settings):
    svc = Service(settings)
    await svc.start()
    yield svc
    await svc.stop()


@pytest.fixture
def wait_done():
    return _wait_done


async def _wait_done(get, timeout: float = 90):
    """Poll get() (a status object) until it reaches a terminal state."""
    deadline = time.monotonic() + timeout
    while True:
        status = get()
        if status.state in TERMINAL:
            return status
        if time.monotonic() > deadline:
            raise AssertionError(f"still {status.state} after {timeout} s: {status.steps[-1:]}")
        await asyncio.sleep(0.2)
