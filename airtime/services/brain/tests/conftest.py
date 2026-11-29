import json
import shutil
import sys
from pathlib import Path

import pytest
import yaml
from fastapi.testclient import TestClient

from brain.app import create_app
from brain.settings import Settings

HERE = Path(__file__).parent
FIXTURE_CONFIG = HERE / "fixtures" / "config"


class Fake:
    """Drives tests/fake_claude.py: who is signed in, what each `claude -p` call does."""

    def __init__(self, state: Path, home: Path):
        self.state, self.home = state, home

    def signed_in(self, *ids: str, email: str = "owner@example.com") -> None:
        accounts = {}
        for acc_id in ids:
            key = "default" if acc_id == "main" else str(self.home / f".claude-{acc_id}")
            accounts[key] = {
                "loggedIn": True,
                "authMethod": "claude.ai",
                "subscriptionType": "team",
                "orgName": "Test org",
                "email": email,
            }
        (self.state / "accounts.json").write_text(json.dumps(accounts))

    def plan(self, *steps: dict) -> None:
        (self.state / "plan.json").write_text(json.dumps(list(steps)))

    def calls(self) -> list[dict]:
        path = self.state / "calls.jsonl"
        return [json.loads(x) for x in path.read_text().splitlines()] if path.exists() else []


@pytest.fixture
def home(tmp_path, monkeypatch) -> Path:
    """A HOME with ~/.claude, ~/.claude-second and ~/.claude-third, each holding a login file."""
    home = tmp_path / "home"
    for name in (".claude", ".claude-second", ".claude-third"):
        (home / name).mkdir(parents=True)
        (home / name / ".credentials.json").write_text("{}")
    monkeypatch.setenv("HOME", str(home))
    return home


@pytest.fixture
def fake(tmp_path, home, monkeypatch) -> Fake:
    state = tmp_path / "fakeclaude"
    state.mkdir()
    bindir = tmp_path / "bin"
    bindir.mkdir()
    exe = bindir / "claude"
    exe.write_text(f"#!{sys.executable}\n" + (HERE / "fake_claude.py").read_text())
    exe.chmod(0o755)
    monkeypatch.setenv("FAKECLAUDE_DIR", str(state))
    monkeypatch.setenv("PATH", f"{bindir}:{Path(sys.executable).parent}:/usr/bin:/bin")
    f = Fake(state, home)
    f.signed_in("main", "second")
    return f


@pytest.fixture
def config_dir(tmp_path) -> Path:
    path = tmp_path / "config"
    shutil.copytree(FIXTURE_CONFIG, path)
    return path


def write_claude_yaml(config_dir: Path, **changes) -> None:
    data = yaml.safe_load((config_dir / "claude.yaml").read_text())
    data.update(changes)
    (config_dir / "claude.yaml").write_text(yaml.safe_dump(data))


@pytest.fixture
def settings(tmp_path, config_dir) -> Settings:
    return Settings(
        airtime_data_dir=tmp_path / "data",
        airtime_config_dir=config_dir,
        airtime_fake=False,
        airtime_claude_bin="claude",
        airtime_model=None,
        airtime_effort=None,
        brain_max_concurrency=2,
    )


@pytest.fixture
def client(settings, fake):
    with TestClient(create_app(settings)) as c:
        yield c
