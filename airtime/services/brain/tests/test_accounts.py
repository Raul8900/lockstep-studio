import asyncio
from datetime import timedelta

import pytest

from brain.accounts import Pool, Unavailable, child_env, discover_accounts
from brain.config import load_claude
from brain.store import Store
from brain.util import parse_iso, utcnow

from .conftest import write_claude_yaml


def test_child_env_strips_parent_session_and_api_keys(home):
    base = {
        "PATH": "/bin",
        "HOME": str(home),
        "ANTHROPIC_API_KEY": "k",
        "ANTHROPIC_BASE_URL": "u",
        "CLAUDECODE": "1",
        "CLAUDE_CODE_ENTRYPOINT": "sdk",
        "CLAUDE_AGENT_SDK_VERSION": "1",
        "CLAUDE_CONFIG_DIR": "/elsewhere",
        "CLAUDE_PID": "1",
        "CLAUDE_EFFORT": "max",
    }
    assert child_env(home / ".claude", base) == {"PATH": "/bin", "HOME": str(home)}
    env = child_env(home / ".claude-second", base)
    assert env["CLAUDE_CONFIG_DIR"] == str(home / ".claude-second") and "CLAUDECODE" not in env


def test_discovery_finds_logins_and_explicit_entries_override(home, config_dir):
    (home / ".claude-work").mkdir()
    (home / ".claude-work" / ".claude.json").write_text("{}")
    (home / ".claude-empty").mkdir()  # no login: not an account
    (home / ".claude-notes.txt").write_text("a file, not a folder")
    write_claude_yaml(
        config_dir, accounts=[{"id": "second", "config_dir": "~/.claude-second", "enabled": False}]
    )
    accounts = discover_accounts(load_claude(config_dir))
    got = [(a.id, a.enabled, a.discovered) for a in accounts]
    assert got == [
        ("second", False, False),
        ("main", True, True),
        ("third", True, True),
        ("work", True, True),
    ]
    assert accounts[1].config_dir == "~/.claude"


@pytest.fixture
def pool(settings, fake):
    store = Store(settings.brain_dir / "brain.db")
    return Pool(settings, store)


def test_status_never_keeps_the_email(pool, fake):
    asyncio.run(pool.refresh(force=True))
    described = pool.describe()
    assert "owner@example.com" not in str(described)
    state = {a["id"]: a["logged_in"] for a in described["accounts"]}
    assert state == {"main": True, "second": True, "third": False}
    assert described["accounts"][0]["subscription_type"] == "team"


def test_least_used_then_cooldown_then_unavailable(pool, settings):
    pool.store.add_usage("main", {"input_tokens": 500, "output_tokens": 50})
    chosen = asyncio.run(pool.choose(set()))
    assert chosen.id == "second"  # fewer tokens in the last 5 hours
    resets = utcnow() + timedelta(hours=2)
    pool.mark_limited(chosen, resets, "You've hit your 5-hour limit")
    assert asyncio.run(pool.choose(set())).id == "main"
    pool.mark_limited(pool.get("main"), None, "usage limit")  # no reset: cooldown_default_min
    with pytest.raises(Unavailable) as exc:
        asyncio.run(pool.choose(set()))
    err = exc.value.error()
    assert err["code"] == "claude_unavailable"
    retry_at = parse_iso(err["details"]["retry_at"])
    assert utcnow() + timedelta(minutes=58) < retry_at < utcnow() + timedelta(minutes=61)


def test_works_with_exactly_one_signed_in_account(pool, fake):
    fake.signed_in("third")
    assert asyncio.run(pool.choose(set())).id == "third"
    with pytest.raises(Unavailable):
        asyncio.run(pool.choose({"third"}))


def test_ordered_strategy_and_rescan_finds_a_new_login(settings, fake, config_dir, home):
    write_claude_yaml(config_dir, strategy="ordered")
    pool = Pool(settings, Store(settings.brain_dir / "brain.db"))
    pool.store.add_usage("main", {"input_tokens": 10**6})
    assert asyncio.run(pool.choose(set())).id == "main"
    (home / ".claude-fourth").mkdir()
    (home / ".claude-fourth" / ".credentials.json").write_text("{}")
    asyncio.run(pool.refresh())
    assert [a.id for a in pool.accounts][-1] == "fourth"


def test_cooldowns_survive_a_restart(settings, fake):
    store = Store(settings.brain_dir / "brain.db")
    pool = Pool(settings, store)
    pool.mark_limited(pool.get("main"), utcnow() + timedelta(hours=1), "limit")
    again = Pool(settings, Store(settings.brain_dir / "brain.db"))
    assert again.get("main").cooling_down_until is not None


def test_auth_failure_marks_signed_out_until_next_check(pool):
    asyncio.run(pool.refresh())
    pool.mark_auth_failed(pool.get("main"), "OAuth token has expired")
    assert pool.get("main").logged_in is False
    assert asyncio.run(pool.choose(set())).id == "second"
    asyncio.run(pool.refresh(force=True))
    assert pool.get("main").logged_in is True and pool.get("main").last_error is None
