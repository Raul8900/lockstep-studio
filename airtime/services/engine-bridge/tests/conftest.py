"""Shared fixtures: a tiny engine repository, a fake `claude` on PATH, settings and a running app."""

import json
import subprocess
import sys
import time
from pathlib import Path

import pytest
from fastapi.testclient import TestClient

from engine_bridge.app import create_app
from engine_bridge.settings import Settings

CONTRACTS = Path(__file__).resolve().parents[3] / "contracts"
EXAMPLES = CONTRACTS / "examples"


def example(name: str) -> dict:
    return json.loads((EXAMPLES / f"{name}.json").read_text())


@pytest.fixture(autouse=True)
def _quick_fake(monkeypatch):
    monkeypatch.setenv("AIRTIME_FAKE_STEP_DELAY", "0.02")
    monkeypatch.setenv("AIRTIME_FAKE_VIDEO_S", "3")
    monkeypatch.delenv("AIRTIME_FAKE_SCENARIO", raising=False)
    # Leaks the bridge must strip from every child `claude` (the fake refuses to run with them).
    monkeypatch.setenv("ANTHROPIC_API_KEY", "sk-must-not-leak")
    monkeypatch.setenv("CLAUDECODE", "1")


def git(cwd: Path, *args: str) -> str:
    return subprocess.run(["git", *args], cwd=cwd, check=True, capture_output=True, text=True).stdout.strip()


DOCTOR = """#!/usr/bin/env bash
# a stand-in for the engine's bin/lockstep
case "$1" in
  doctor) for t in python3 ffmpeg; do command -v $t >/dev/null && echo "  ok       $t" || echo "  MISSING  $t"; done
          [ -d "$(dirname "$0")/../models" ] && echo "  ok       models" || { echo "  MISSING  models"; exit 1; } ;;
  *) echo "lockstep $*" ;;
esac
"""


@pytest.fixture
def engine_repo(tmp_path) -> Path:
    """A git repository shaped like the engine on branch `engine`, plus uncommitted work."""
    repo = tmp_path / "lockstep"
    (repo / "bin").mkdir(parents=True)
    (repo / "engine").mkdir()
    (repo / "videos/old-video").mkdir(parents=True)
    (repo / "bin/lockstep").write_text(DOCTOR)
    (repo / "bin/lockstep").chmod(0o755)
    (repo / "CLAUDE.md").write_text("# engine\n")
    (repo / "engine/render.js").write_text("// v1\n")
    (repo / "engine/gone.py").write_text("# deleted in the working tree\n")
    (repo / "videos/old-video/video.json").write_text("{}\n")
    (repo / ".gitignore").write_text(".venv/\nnode_modules/\nmodels/\n")
    git(repo, "init", "-q", "-b", "engine")
    git(repo, "-c", "user.email=t@t", "-c", "user.name=t", "add", "-A")
    git(repo, "-c", "user.email=t@t", "-c", "user.name=t", "commit", "-q", "-m", "engine v1")
    # the environment `bin/lockstep setup` would have made (git-ignored)
    for d in (".venv/bin", "node_modules/playwright", "models/asr"):
        (repo / d).mkdir(parents=True)
    # the engine thread's uncommitted work
    (repo / "engine/render.js").write_text("// v2, uncommitted\n")
    (repo / "engine/new.js").write_text("// untracked\n")
    (repo / "engine/gone.py").unlink()
    (repo / "engine/staged.py").write_text("# new and staged\n")
    git(repo, "add", "engine/staged.py")
    (repo / "videos/wip-video").mkdir()
    (repo / "videos/wip-video/script.py").write_text("# another production\n")
    return repo


@pytest.fixture
def fake_claude_bin(tmp_path) -> Path:
    """A `claude` executable that runs the fake (what a test machine puts on PATH)."""
    d = tmp_path / "fakebin"
    d.mkdir()
    exe = d / "claude"
    exe.write_text(f'#!/bin/sh\nexec "{sys.executable}" -m engine_bridge.fake_claude "$@"\n')
    exe.chmod(0o755)
    return exe


@pytest.fixture
def claude_dirs(tmp_path) -> list[Path]:
    dirs = []
    for name in (".claude-alpha", ".claude-beta"):
        d = tmp_path / "home" / name
        d.mkdir(parents=True)
        (d / ".credentials.json").write_text("{}")
        dirs.append(d)
    return dirs


@pytest.fixture
def fake_settings(tmp_path) -> Settings:
    return Settings(AIRTIME_DATA_DIR=tmp_path / "data", AIRTIME_FAKE=True, BRAIN_URL="http://127.0.0.1:9",
                    AIRTIME_CONTRACTS_DIR=CONTRACTS)


@pytest.fixture
def real_settings(tmp_path, engine_repo, fake_claude_bin, claude_dirs) -> Settings:
    """Real mode: the bridge's own clone and worktrees, the local account fallback (brain unreachable),
    and the fake `claude`."""
    return Settings(AIRTIME_DATA_DIR=tmp_path / "data", AIRTIME_FAKE=False, BRAIN_URL="http://127.0.0.1:9",
                    AIRTIME_CONTRACTS_DIR=CONTRACTS, ENGINE_REPO=engine_repo,
                    AIRTIME_CLAUDE_BIN=str(fake_claude_bin),
                    AIRTIME_CLAUDE_CONFIG_DIRS=",".join(map(str, claude_dirs)))


@pytest.fixture
def client_for():
    clients = []

    def make(settings: Settings, **kw) -> TestClient:
        c = TestClient(create_app(settings, **kw))
        c.__enter__()
        clients.append(c)
        return c

    yield make
    for c in clients:
        try:
            c.__exit__(None, None, None)
        except RuntimeError:
            pass


def wait_job(client: TestClient, job_id: str, states: tuple[str, ...], timeout: float = 60) -> dict:
    end = time.time() + timeout
    while time.time() < end:
        job = client.get(f"/v1/jobs/{job_id}").json()
        if job["state"] in states:
            return job
        time.sleep(0.1)
    raise AssertionError(f"job {job_id} is {job['state']}, not {states}: {job.get('error')}")


def events(client: TestClient, job_id: str, after: int = 0) -> list[dict]:
    return client.get(f"/v1/jobs/{job_id}/events.json", params={"after": after}).json()["events"]
