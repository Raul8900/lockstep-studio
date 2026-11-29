"""Pure parsers: YouTube search data, Studio's CSV exports and best-effort analytics JSON."""

import base64
import csv
import io
import re
import statistics
import zipfile
from collections.abc import Iterator
from datetime import datetime
from pathlib import Path
from typing import Any

_SUFFIX = {"K": 1e3, "M": 1e6, "B": 1e9}
_AGE_UNITS = [  # (pattern, days) — both "3h ago" and "3 hours ago"
    (r"(\d+)\s*(?:s|sec|secs|seconds?)\b", 1 / 86400),
    (r"(\d+)\s*(?:min|mins|minutes?)\b", 1 / 1440),
    (r"(\d+)\s*(?:h|hr|hrs|hours?)\b", 1 / 24),
    (r"(\d+)\s*(?:d|days?)\b", 1),
    (r"(\d+)\s*(?:w|wk|wks|weeks?)\b", 7),
    (r"(\d+)\s*(?:mo|mos|months?)\b", 30),
    (r"(\d+)\s*(?:y|yr|yrs|years?)\b", 365),
]


def number(text: str | None) -> float | None:
    """'1,234' → 1234; '1.2K' → 1200; '2.9M' → 2900000; '' or '—' → None."""
    if text is None:
        return None
    t = text.strip().replace(",", "").replace("$", "")
    if not t:
        return None
    m = re.fullmatch(r"(-?\d+(?:\.\d+)?)\s*([KMB])?", t, re.I)
    if not m:
        return None
    return float(m.group(1)) * _SUFFIX.get((m.group(2) or "").upper(), 1)


def views(text: str | None) -> int | None:
    if not text:
        return None
    if re.search(r"\bno views\b", text, re.I):
        return 0
    m = re.match(r"\s*([\d.,]+\s*[KMB]?)\s*views?\b", text, re.I)
    value = number(m.group(1)) if m else None
    return round(value) if value is not None else None


def age_days(text: str | None) -> float | None:
    if not text:
        return None
    for pattern, days in _AGE_UNITS:
        if m := re.search(pattern + r".*ago", text, re.I):
            return round(int(m.group(1)) * days, 3)
    return None


def seconds(text: str | None) -> float | None:
    """'1:02:03' → 3723; '0:52' → 52; '31.5' → 31.5."""
    if not text or not text.strip():
        return None
    t = text.strip()
    if ":" in t:
        try:
            total = 0.0
            for part in t.split(":"):
                total = total * 60 + float(part)
            return total
        except ValueError:
            return None
    return number(t)


def _text(node: Any) -> str | None:
    if not isinstance(node, dict):
        return None
    if "simpleText" in node:
        return node["simpleText"]
    if "runs" in node:
        return "".join(r.get("text", "") for r in node["runs"])
    return node.get("content")


def _renderers(node: Any) -> Iterator[tuple[str, dict]]:
    """Every search-result renderer in document order (YouTube's ranking order)."""
    if isinstance(node, dict):
        for key, value in node.items():
            if key in ("videoRenderer", "reelItemRenderer", "shortsLockupViewModel") and isinstance(
                value, dict
            ):
                yield key, value
            else:
                yield from _renderers(value)
    elif isinstance(node, list):
        for value in node:
            yield from _renderers(value)


def search_results(data: dict, limit: int) -> list[dict]:
    out: list[dict] = []
    seen: set[str] = set()
    for kind, r in _renderers(data):
        if kind == "videoRenderer":
            url = (
                r.get("navigationEndpoint", {})
                .get("commandMetadata", {})
                .get("webCommandMetadata", {})
                .get("url", "")
            )
            item = {
                "video_id": r.get("videoId"),
                "title": _text(r.get("title")),
                "channel": _text(r.get("ownerText")) or _text(r.get("longBylineText")),
                "views": views(_text(r.get("viewCountText"))),
                "age_days": age_days(_text(r.get("publishedTimeText"))),
                "duration_s": seconds(_text(r.get("lengthText"))),
                "is_short": url.startswith("/shorts/"),
            }
        elif kind == "reelItemRenderer":
            item = {
                "video_id": r.get("videoId"),
                "title": _text(r.get("headline")),
                "channel": None,
                "views": views(_text(r.get("viewCountText"))),
                "age_days": None,
                "duration_s": None,
                "is_short": True,
            }
        else:  # shortsLockupViewModel
            meta = r.get("overlayMetadata", {})
            endpoint = r.get("onTap", {}).get("innertubeCommand", {}).get("reelWatchEndpoint", {})
            item = {
                "video_id": endpoint.get("videoId"),
                "title": _text(meta.get("primaryText")),
                "channel": None,
                "views": views(_text(meta.get("secondaryText"))),
                "age_days": None,
                "duration_s": None,
                "is_short": True,
            }
        if item["video_id"] and item["title"] and item["video_id"] not in seen:
            seen.add(item["video_id"])
            if isinstance(item["duration_s"], float) and item["duration_s"].is_integer():
                item["duration_s"] = int(item["duration_s"])
            out.append(item)
        if len(out) >= limit:
            break
    return out


def probe_stats(results: list[dict]) -> dict:
    """result_count; median_views; recent_breakouts = results from the last 30 days with at least
    3 × the median views (and 10,000); shorts_share = Shorts / results."""
    counted = [r["views"] for r in results if r["views"] is not None]
    median = statistics.median(counted) if counted else None
    breakouts = None
    if median is not None:
        breakouts = sum(
            1
            for r in results
            if r["age_days"] is not None
            and r["age_days"] <= 30
            and r["views"] is not None
            and r["views"] >= max(3 * median, 10_000)
        )
    return {
        "result_count": len(results),
        "median_views": median,
        "recent_breakouts": breakouts,
        "shorts_share": round(sum(1 for r in results if r["is_short"]) / len(results), 3)
        if results
        else None,
    }


def _varint(n: int) -> bytes:
    out = bytearray()
    while True:
        byte, n = n & 0x7F, n >> 7
        out.append(byte | (0x80 if n else 0))
        if not n:
            return bytes(out)


def search_sp(sort: str | None, upload_date: str | None, kind: str | None, maps: dict) -> str | None:
    """YouTube's sp= filter: protobuf {1: sort, 2: {1: upload date, 2: type}}, base64."""
    msg = b""
    if sort and maps["sort"][sort]:
        msg += b"\x08" + _varint(maps["sort"][sort])
    inner = b""
    if upload_date:
        inner += b"\x08" + _varint(maps["upload_date"][upload_date])
    if kind:
        inner += b"\x10" + _varint(maps["type"][kind])
    if inner:
        msg += b"\x12" + _varint(len(inner)) + inner
    return base64.b64encode(msg).decode() if msg else None


# -- Studio exports -----------------------------------------------------------------------------


def read_export(path: Path) -> dict[str, list[dict[str, str]]]:
    """Studio's 'Export current view' → {table, chart, totals} rows (a .zip of CSVs, or one CSV)."""
    files: dict[str, str] = {}
    if zipfile.is_zipfile(path):
        with zipfile.ZipFile(path) as z:
            for name in z.namelist():
                if name.lower().endswith(".csv"):
                    files[name] = z.read(name).decode("utf-8-sig")
    else:
        files[path.name] = path.read_text(encoding="utf-8-sig")
    out: dict[str, list[dict[str, str]]] = {"table": [], "chart": [], "totals": []}
    for name, text in files.items():
        low = name.lower()
        key = "totals" if "total" in low else "chart" if "chart" in low else "table"
        out[key] = [
            {k.strip(): (v or "").strip() for k, v in row.items() if k}
            for row in csv.DictReader(io.StringIO(text))
        ]
    return out


def column(row: dict[str, str], names: list[str]) -> str | None:
    for name in names:
        if name in row:
            return row[name]
    return None


def metrics(row: dict[str, str], columns: dict[str, list[str]]) -> dict[str, float | None]:
    out: dict[str, float | None] = {}
    for field, names in columns.items():
        raw = column(row, names)
        out[field] = seconds(raw) if field == "avg_view_duration_s" else number(raw)
    return out


def studio_date(text: str | None) -> str | None:
    for fmt in ("%b %d, %Y", "%Y-%m-%d", "%d %b %Y"):
        try:
            return datetime.strptime((text or "").strip(), fmt).strftime("%Y-%m-%dT00:00:00Z")
        except ValueError:
            continue
    return None


def _curve(value: Any) -> list[dict] | None:
    if not isinstance(value, list) or len(value) < 5:
        return None
    if all(isinstance(v, (int, float)) and not isinstance(v, bool) for v in value):
        pts = [(i / (len(value) - 1), float(v)) for i, v in enumerate(value)]
    elif all(isinstance(v, dict) for v in value):
        pairs = []
        for v in value:
            nums = [float(x) for x in v.values() if isinstance(x, (int, float)) and not isinstance(x, bool)]
            if len(nums) < 2:
                return None
            pairs.append((nums[0], nums[1]))
        xs = [x for x, _ in pairs]
        if xs != sorted(xs) or xs[-1] <= 0:
            return None
        pts = [(x / xs[-1], y) for x, y in pairs]
    else:
        return None
    scale = 100.0 if max(y for _, y in pts) > 3 else 1.0
    return [{"t_ratio": round(x, 4), "audience_watch_ratio": round(y / scale, 4)} for x, y in pts]


def find_retention(node: Any, inside: bool = False) -> list[dict] | None:
    """Best effort: the first list below a key named like 'retention' that reads as a curve,
    either plain ratios or {x, y}-like pairs. Values above 3 are taken as percentages."""
    if inside and (found := _curve(node)):
        return found
    items = node.items() if isinstance(node, dict) else enumerate(node) if isinstance(node, list) else []
    for key, value in items:
        here = inside or (isinstance(key, str) and "retention" in key.lower())
        if isinstance(value, (dict, list)) and (found := find_retention(value, here)):
            return found
    return None
