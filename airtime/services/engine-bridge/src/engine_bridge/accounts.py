"""Claude accounts: a lease from brain for every engine session (addendum B), a local fallback when
brain is unreachable, the child environment rules (addendum A) and usage-limit detection."""

import logging
import os
import re
from collections.abc import Mapping
from dataclasses import dataclass, field
from datetime import UTC, datetime, timedelta
from pathlib import Path
from zoneinfo import ZoneInfo, ZoneInfoNotFoundError

import httpx

from .settings import Settings
from .util import iso, now, parse_iso

log = logging.getLogger("engine_bridge.accounts")

# Never let an API key or a parent Claude session leak into a child `claude` (addendum A).
STRIP_VARS = ("ANTHROPIC_API_KEY", "ANTHROPIC_AUTH_TOKEN", "ANTHROPIC_BASE_URL", "CLAUDECODE",
              "CLAUDE_CONFIG_DIR")
STRIP_PREFIXES = ("CLAUDE_CODE_", "CLAUDE_AGENT_")


# A build of a minute of 3D takes 15-20 minutes: let the session's Bash tool wait for it.
SESSION_ENV = {"BASH_DEFAULT_TIMEOUT_MS": str(30 * 60_000), "BASH_MAX_TIMEOUT_MS": str(60 * 60_000)}


def child_env(base: Mapping[str, str], lease: "Lease | None") -> dict[str, str]:
    env = {k: v for k, v in base.items() if k not in STRIP_VARS and not k.startswith(STRIP_PREFIXES)}
    env.update(SESSION_ENV)
    if lease:
        for k in lease.unset_env:
            env.pop(k, None)
        env.update(lease.set_env)
    return env


@dataclass
class Lease:
    account_id: str
    config_dir: str
    set_env: dict[str, str] = field(default_factory=dict)
    unset_env: list[str] = field(default_factory=list)
    lease_id: str | None = None
    source: str = "brain"  # brain | local | fake


class NoAccount(Exception):
    def __init__(self, retry_at: datetime | None, message: str = "no Claude account is available"):
        super().__init__(message)
        self.retry_at = retry_at


# --- usage limits and sign-in failures ----------------------------------------------------------
# Claude's own limit messages: safe to match anywhere in a session's final result.
LIMIT_SPECIFIC = re.compile(r"usage limit reached|hit your [\w -]{0,20}limit|limit\s*·\s*resets", re.I)
# Broader signals: only trusted when the session ended in an error.
LIMIT_GENERIC = re.compile(r"usage limit|rate[_ ]limit|\b429\b|too many requests", re.I)
AUTH_FAILED = re.compile(
    r"please run /login|invalid api key|oauth token (?:has )?expired|\b401\b|authentication_error|"
    r"not logged in|authentication failed", re.I)
_MONTHS = {m: i for i, m in enumerate(
    ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"], 1)}
_RESETS = re.compile(
    r"resets?\s+(?:at\s+)?(?:(?P<mon>[A-Za-z]{3})[a-z]*\s+(?P<day>\d{1,2}),?\s+(?:at\s+)?)?"
    r"(?P<h>\d{1,2})(?::(?P<m>\d{2}))?\s*(?P<ap>[ap]\.?m\.?)?\s*(?:\((?P<tz>[^)]+)\))?", re.I)


def parse_reset(text: str, ref: datetime | None = None, default_tz: str | None = None) -> datetime | None:
    """The reset time in a limit message: `…limit reached|<epoch>` or `resets 2:10am (Asia/Kolkata)`
    (the next occurrence of that clock time in that zone)."""
    ref = ref or now()
    m = re.search(r"limit reached\|(\d{9,13})", text, re.I)
    if m:
        n = int(m.group(1))
        return datetime.fromtimestamp(n / 1000 if n > 10**11 else n, UTC)
    m = _RESETS.search(text)
    if not m:
        return None
    try:
        tz = ZoneInfo((m.group("tz") or default_tz or os.environ.get("TZ") or "UTC").strip())
    except (ZoneInfoNotFoundError, ValueError):
        tz = UTC
    hour, minute = int(m.group("h")), int(m.group("m") or 0)
    ap = (m.group("ap") or "").lower().replace(".", "")
    if ap == "pm" and hour < 12:
        hour += 12
    if ap == "am" and hour == 12:
        hour = 0
    if hour > 23 or minute > 59:
        return None
    local = ref.astimezone(tz)
    if m.group("mon") and m.group("mon").lower()[:3] in _MONTHS:
        try:
            t = local.replace(month=_MONTHS[m.group("mon").lower()[:3]], day=int(m.group("day")), hour=hour,
                              minute=minute, second=0, microsecond=0)
        except ValueError:
            return None
        if t < local - timedelta(days=1):
            t = t.replace(year=t.year + 1)
    else:
        t = local.replace(hour=hour, minute=minute, second=0, microsecond=0)
        if t <= local:
            t += timedelta(days=1)
    return t.astimezone(UTC)


def classify_failure(texts: list[str], errored: bool, api_error: str | None = None) -> tuple[str, datetime | None]:
    """→ (outcome, resets_at): outcome is rate_limited | auth_failed | error."""
    blob = "\n".join(t for t in texts if t)
    if api_error == "rate_limit" or LIMIT_SPECIFIC.search(blob) or (errored and LIMIT_GENERIC.search(blob)):
        return "rate_limited", parse_reset(blob)
    if api_error == "authentication_failed" or (errored and AUTH_FAILED.search(blob)):
        return "auth_failed", None
    return "error", None


# --- the pool -----------------------------------------------------------------------------------
def account_id_for(path: Path) -> str:
    name = path.name
    if path == Path.home() / ".claude":
        return "main"
    return name[len(".claude-"):] if name.startswith(".claude-") else name.lstrip(".")


def local_config_dirs(spec: str) -> list[Path]:
    """AIRTIME_CLAUDE_CONFIG_DIRS (comma-separated, in order), or every ~/.claude* folder with a login."""
    if spec.strip():
        return [Path(p.strip()).expanduser() for p in spec.split(",") if p.strip()]
    home = Path.home()
    found = []
    for p in sorted(home.glob(".claude*"), key=lambda p: (p.name != ".claude", p.name)):
        if not p.is_dir():
            continue
        if (p / ".credentials.json").exists() or (p / ".claude.json").exists() or (
                p.name == ".claude" and (home / ".claude.json").exists()):
            found.append(p)
    return found


class AccountPool:
    def __init__(self, settings: Settings, http: httpx.AsyncClient | None = None):
        self.s = settings
        self.http = http or httpx.AsyncClient(timeout=15)
        self._cooling: dict[str, datetime] = {}  # local fallback only: config_dir -> until

    async def aclose(self) -> None:
        await self.http.aclose()

    async def lease(self, purpose: str, exclude: list[str]) -> Lease:
        if self.s.fake:
            return Lease(account_id="fake", config_dir="", source="fake")
        try:
            r = await self.http.post(f"{self.s.brain_url.rstrip('/')}/v1/accounts/lease",
                                     json={"purpose": purpose, "exclude": exclude})
        except httpx.HTTPError as e:
            log.warning("brain unreachable (%s); using the local account list", e.__class__.__name__)
            return self._local_lease(exclude)
        if r.status_code == 200:
            d = r.json()
            return Lease(account_id=d["account_id"], config_dir=d.get("config_dir", ""),
                         set_env=dict(d.get("set_env") or {}), unset_env=list(d.get("unset_env") or []),
                         lease_id=d.get("lease_id"), source="brain")
        err = _error_of(r)
        if r.status_code == 503 and err.get("code") == "claude_unavailable":
            raise NoAccount(parse_iso((err.get("details") or {}).get("retry_at")), err.get("message") or "")
        log.warning("brain lease failed (%s %s); using the local account list", r.status_code, err.get("code"))
        return self._local_lease(exclude)

    async def release(self, lease: Lease, outcome: str, *, resets_at: datetime | None = None,
                      message: str | None = None, usage: dict | None = None) -> None:
        if lease.source == "brain" and lease.lease_id:
            body = {"outcome": outcome, "resets_at": iso(resets_at) if resets_at else None,
                    "message": (message or "")[:500] or None, "usage": usage or {}}
            try:
                await self.http.post(
                    f"{self.s.brain_url.rstrip('/')}/v1/accounts/leases/{lease.lease_id}/release", json=body)
            except httpx.HTTPError as e:
                log.warning("could not release lease %s: %s", lease.lease_id, e.__class__.__name__)
        elif lease.source == "local" and outcome in ("rate_limited", "auth_failed"):
            minutes = self.s.cooldown_default_min if outcome == "rate_limited" else 5
            self._cooling[lease.config_dir] = resets_at or now() + timedelta(minutes=minutes)

    def _local_lease(self, exclude: list[str]) -> Lease:
        dirs = local_config_dirs(self.s.claude_config_dirs)
        t = now()
        waits = []
        for d in dirs:
            aid = account_id_for(d)
            until = self._cooling.get(str(d))
            if until and until > t:
                waits.append(until)
                continue
            if aid in exclude:
                continue
            default = d == Path.home() / ".claude"
            return Lease(account_id=aid, config_dir=str(d), source="local",
                         set_env={} if default else {"CLAUDE_CONFIG_DIR": str(d)},
                         unset_env=["CLAUDE_CONFIG_DIR"] if default else [])
        if not dirs:
            raise NoAccount(None, "no Claude config folder with a login (~/.claude*)")
        retry = min(waits) if waits else t + timedelta(minutes=self.s.cooldown_default_min)
        raise NoAccount(retry, "every local Claude account is cooling down or was excluded")


def _error_of(r: httpx.Response) -> dict:
    try:
        return (r.json() or {}).get("error") or {}
    except ValueError:
        return {}
