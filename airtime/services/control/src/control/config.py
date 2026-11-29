"""The config YAMLs (AIRTIME_CONFIG_DIR) and what the database lays over them.

The YAMLs are the defaults. The owner's edits from the dashboard are kept in the `settings` table
and merged over them key by key, so a later change to a YAML still applies to every key the owner
has not edited. Calibrated rubric weights and re-fitted market weights are stored there too.
"""

from __future__ import annotations

import copy
from dataclasses import dataclass
from pathlib import Path
from typing import Any

import yaml
from sqlalchemy.orm import Session

from .models import Setting


@dataclass(frozen=True)
class Files:
    autopilot: dict
    rubric: dict
    markets: list[dict]
    translate_to: list[str]


def load_files(config_dir: Path) -> Files:
    def read(name: str) -> dict:
        return yaml.safe_load((Path(config_dir) / name).read_text(encoding="utf-8")) or {}

    markets = read("markets.yaml")
    return Files(
        read("autopilot.yaml"), read("rubric.yaml"), markets.get("markets", []), list(markets.get("translate_to", []))
    )


def deep_merge(base: Any, over: Any) -> Any:
    if isinstance(base, dict) and isinstance(over, dict):
        out = dict(base)
        for key, value in over.items():
            out[key] = deep_merge(base.get(key), value)
        return out
    return copy.deepcopy(over if over is not None else base)


def get_setting(s: Session, key: str, default: Any = None) -> Any:
    row = s.get(Setting, key)
    return copy.deepcopy(row.value) if row is not None else default


def put_setting(s: Session, key: str, value: dict) -> None:
    row = s.get(Setting, key)
    if row is None:
        s.add(Setting(key=key, value=value))
    else:
        row.value = value


def autopilot(s: Session, files: Files) -> dict:
    return deep_merge(files.autopilot, get_setting(s, "autopilot", {}))


def markets(s: Session, files: Files, *, enabled_only: bool = False) -> list[dict]:
    """Markets with their effective weight: the owner's override, else the re-fit, else the default."""
    overrides = get_setting(s, "markets", {})
    refit = get_setting(s, "market_refit", {}) or {}
    fitted = refit.get("weights", {}) if refit.get("active") else {}
    out = []
    for market in files.markets:
        code = market["code"]
        override = overrides.get(code, {})
        row = {
            **market,
            "default_weight": market["weight"],
            "refit_weight": fitted.get(code),
            "override_weight": override.get("weight"),
        }
        if override.get("weight") is not None:
            row["weight"] = override["weight"]
        elif code in fitted:
            row["weight"] = fitted[code]
        if "enabled" in override:
            row["enabled"] = bool(override["enabled"])
        if row["enabled"] or not enabled_only:
            out.append(row)
    return out


def rubric(s: Session, files: Files) -> dict:
    """The rubric with calibrated weights once calibration is active."""
    calibration = get_setting(s, "calibration", {}) or {}
    weights = calibration.get("weights", {}) if calibration.get("active") else {}
    dims = [
        {**d, "default_weight": d["weight"], "weight": weights.get(d["id"], d["weight"])}
        for d in files.rubric["dimensions"]
    ]
    return {**files.rubric, "dimensions": dims}


def diff(value: Any, base: Any) -> Any:
    """What `value` changes in `base` (so only the owner's edits are stored)."""
    if isinstance(value, dict) and isinstance(base, dict):
        return {k: diff(v, base.get(k)) for k, v in value.items() if v != base.get(k)}
    return value


def autopilot_errors(ap: dict) -> list[str]:
    """What is wrong with an edited autopilot document (empty when it is valid)."""
    from zoneinfo import ZoneInfo

    from apscheduler.triggers.cron import CronTrigger

    def number(path: str, value: Any, low: float, high: float = float("inf"), integer: bool = False) -> None:
        ok = isinstance(value, int if integer else int | float) and not isinstance(value, bool) and low <= value <= high
        if not ok:
            errors.append(f"{path} must be {'an integer' if integer else 'a number'} from {low:g} to {high:g}")

    errors: list[str] = []
    if ap.get("mode") not in ("off", "assist", "auto"):
        errors.append("mode must be off, assist or auto")
    if not isinstance(ap.get("auto_upload"), bool):
        errors.append("auto_upload must be true or false")
    if ap.get("upload_visibility") not in ("public", "unlisted", "private"):
        errors.append("upload_visibility must be public, unlisted or private")
    number("upload_max_attempts", ap.get("upload_max_attempts"), 1, 3, integer=True)
    try:
        ZoneInfo(str(ap.get("timezone")))
    except (KeyError, ValueError):
        errors.append(f"timezone {ap.get('timezone')!r} is not a known time zone")
    for key in ("research_cron", "production_cron", "analytics_cron", "learning_cron"):
        try:
            CronTrigger.from_crontab(str((ap.get("schedules") or {}).get(key)))
        except ValueError:
            errors.append(f"schedules.{key} is not a valid cron expression")
    limits, timing, refit = ap.get("limits") or {}, ap.get("timing") or {}, ap.get("markets_refit") or {}
    number("limits.max_productions_per_day", limits.get("max_productions_per_day"), 0, 50, integer=True)
    number("limits.max_concurrent", limits.get("max_concurrent"), 1, 10, integer=True)
    if timing.get("schedule_strategy") not in ("market_prime_time", "immediate"):
        errors.append("timing.schedule_strategy must be market_prime_time or immediate")
    for key in ("half_life_days", "max_age_days", "signal_max_age_days"):
        number(f"timing.{key}", timing.get(key), 0.1)
    number("timing.topic_cooldown_days", timing.get("topic_cooldown_days"), 0)
    checkpoints = ap.get("analytics_checkpoints_h")
    if (
        not isinstance(checkpoints, list)
        or not checkpoints
        or not all(isinstance(c, int | float) and not isinstance(c, bool) and c > 0 for c in checkpoints)
    ):
        errors.append("analytics_checkpoints_h must be a list of hours above 0")
    number("markets_refit.min_videos", refit.get("min_videos"), 1, integer=True)
    number("markets_refit.max_weight_change", refit.get("max_weight_change"), 0, 1)
    number("markets_refit.window_days", refit.get("window_days"), 1)
    return errors
