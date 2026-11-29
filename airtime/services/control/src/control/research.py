"""Research (Lifecycle step 1): scout's signals → ideator → scout's YouTube probes → strategist.

Each stage's result is checkpointed in the task's data, so a retry (after a Claude cooldown, say)
starts at the first stage not yet done. The strategist's opportunities are stored with the
competitors found by the probes; a topic too close to a recent production or to an open
opportunity is skipped (topic_cooldown_days, rapidfuzz).
"""

from __future__ import annotations

from datetime import timedelta
from statistics import median

from rapidfuzz import fuzz
from sqlalchemy import select

from . import config, planning
from .core import Ctx, brain_learnings, brain_markets, recent_topics, run_role, save_data
from .ids import new_id
from .models import Opportunity, Production, Snapshot, Task, Video
from .timeutil import iso, now, parse_dt

SIGNALS_PER_MARKET = 25
QUERIES_PER_CANDIDATE, MAX_QUERIES = 3, 30
PROBE_RESULTS = 20  # asked of scout per query
RESULTS_TO_STRATEGIST = 5  # per probe
COMPETITORS = 8
SCORES = ("demand", "timeliness", "competition_gap", "channel_fit", "revenue_potential", "explainability")


def compact_signals(body: dict, max_age_days: float) -> tuple[list[dict], list]:
    """Top items per market, no older than max_age_days (role-inputs.md: ideator)."""
    oldest = now() - timedelta(days=max_age_days)
    packs, errors = [], []
    for pack in (body or {}).get("packs") or []:
        errors.extend({"market": pack.get("market"), "error": e} for e in pack.get("errors") or [])
        items = [
            i for i in pack.get("items") or [] if (parse_dt(i.get("first_seen")) or now()) >= oldest and i.get("title")
        ]
        items.sort(key=lambda i: (i.get("rank") is None, i.get("rank") or 0))
        keys = ("source", "title", "rank", "metric", "url", "language")
        packs.append(
            {"market": pack.get("market"), "items": [{k: i.get(k) for k in keys} for i in items[:SIGNALS_PER_MARKET]]}
        )
    return packs, errors


def probe_queries(candidates: list[dict]) -> list[dict]:
    out, seen = [], set()
    for candidate in candidates:
        for q in (candidate.get("queries") or [])[:QUERIES_PER_CANDIDATE]:
            key = (str(q.get("query") or "").strip().lower(), q.get("market"))
            if key[0] and key not in seen:
                seen.add(key)
                out.append({"query": q["query"].strip(), "market": q.get("market"), "language": q.get("language")})
    return out[:MAX_QUERIES]


def channel_stats(s) -> dict:
    snap = s.scalar(select(Snapshot).order_by(Snapshot.taken_at.desc()).limit(1))
    views = [
        v
        for v in (((x.latest or {}).get("metrics") or {}).get("views") for x in s.scalars(select(Video)))
        if v is not None
    ]
    channel = snap.channel if snap else {}
    return {
        "subscribers": channel.get("subscribers"),
        "views_28d": channel.get("views"),
        "median_views_per_video": median(views) if views else None,
    }


def competitors(opp: dict, candidates: list[dict], probes: list[dict]) -> list[dict]:
    """The most-viewed videos the probes found for this opportunity's topic."""
    text = f"{opp.get('topic', '')} {opp.get('angle', '')}".lower()
    best = max(
        candidates,
        key=lambda c: fuzz.token_set_ratio(text, f"{c.get('topic', '')} {c.get('angle', '')}".lower()),
        default=None,
    )
    wanted = {str(q.get("query") or "").strip().lower() for q in (best or {}).get("queries") or []}
    chosen = [p for p in probes if str(p.get("query") or "").strip().lower() in wanted] or [
        p for p in probes if fuzz.token_set_ratio(text, str(p.get("query") or "").lower()) >= 60
    ]
    seen, out = set(), []
    results = [r for p in chosen for r in p.get("results") or [] if r.get("video_id") and r.get("title")]
    for r in sorted(results, key=lambda r: -(r.get("views") or 0)):
        if r["video_id"] in seen:
            continue
        seen.add(r["video_id"])
        path = "shorts/" if r.get("is_short") else "watch?v="
        out.append(
            {
                "title": r["title"],
                "url": f"https://www.youtube.com/{path}{r['video_id']}",
                "views": r.get("views"),
                "age_days": r.get("age_days"),
                "duration_s": r.get("duration_s"),
                "takeaway": takeaway(r),
            }
        )
    return out[:COMPETITORS]


def takeaway(result: dict) -> str:
    age, channel = result.get("age_days"), result.get("channel") or "a channel"
    return f"{channel}: {result.get('views') or 0:,} views in {'?' if age is None else age} days"


def _priority(opp: dict) -> float:
    try:
        return float(opp["priority"])
    except (KeyError, TypeError, ValueError):
        scores = [v for k, v in (opp.get("scores") or {}).items() if k in SCORES and isinstance(v, int | float)]
        return sum(scores) / len(scores) if scores else 0.0


async def run(ctx: Ctx, task_id: str) -> dict:
    with ctx.session() as s:
        data = dict(s.get(Task, task_id).data or {})
        ap = config.autopilot(s, ctx.files)
        markets, learnings, recent = brain_markets(s, ctx.files), brain_learnings(s, ctx.files, ap), recent_topics(s)
        channel = channel_stats(s)
    max_age_days = ap["timing"]["signal_max_age_days"]

    if "signals" not in data:
        body = await ctx.clients.scout.get(
            "/v1/signals", params={"markets": ",".join(m["code"] for m in markets), "max_age_h": int(max_age_days * 24)}
        )
        signals, errors = compact_signals(body, max_age_days)
        data = save_data(ctx, Task, task_id, signals=signals, signal_errors=errors)
    if "candidates" not in data:
        out = await run_role(
            ctx,
            Task,
            task_id,
            "ideator",
            "ideator",
            {
                "now": iso(now()),
                "markets": markets,
                "signals": data["signals"],
                "recent_topics": recent,
                "learnings": learnings,
                "max_candidates": 15,
            },
        )
        data = save_data(
            ctx,
            Task,
            task_id,
            candidates=[c for c in out.get("candidates") or [] if isinstance(c, dict) and c.get("topic")][:15],
        )
    if "probes" not in data:
        queries = probe_queries(data["candidates"])
        body = (
            await ctx.clients.scout.post("/v1/probe", {"queries": queries, "max_results": PROBE_RESULTS}, timeout=900)
            if queries
            else {}
        )
        data = save_data(ctx, Task, task_id, probes=(body or {}).get("probes") or [])
    opportunities: list[dict] = []
    if data["candidates"]:
        probes = [{**p, "results": (p.get("results") or [])[:RESULTS_TO_STRATEGIST]} for p in data["probes"]]
        out = await run_role(
            ctx,
            Task,
            task_id,
            "strategist",
            "strategist",
            {
                "now": iso(now()),
                "markets": markets,
                "candidates": data["candidates"],
                "probes": probes,
                "channel": channel,
                "recent_topics": recent,
                "learnings": learnings,
                "max_opportunities": 5,
            },
        )
        opportunities = [o for o in out.get("opportunities") or [] if isinstance(o, dict) and o.get("topic")][:5]

    with ctx.session() as s:
        at = now()
        for old in s.scalars(select(Opportunity).where(Opportunity.status == "new", Opportunity.expires_at < at)):
            old.status = "expired"
        since = at - timedelta(days=ap["timing"]["topic_cooldown_days"])
        taken = [
            *s.scalars(select(Production.topic).where(Production.created_at >= since, Production.state != "cancelled")),
            *s.scalars(select(Opportunity.topic).where(Opportunity.status.in_(("new", "producing")))),
        ]
        created, skipped = [], []
        for opp in opportunities:
            if same := planning.duplicate_of(opp["topic"], taken):
                skipped.append({"topic": opp["topic"], "duplicate_of": same})
                continue
            days = opp.get("expires_in_days")
            row = Opportunity(
                id=new_id("opp"),
                task_id=task_id,
                status="new",
                topic=str(opp["topic"]).strip(),
                angle=str(opp.get("angle") or "").strip(),
                format=opp.get("format") if opp.get("format") in ("short", "long") else "short",
                priority=_priority(opp),
                data={**opp, "competitors": competitors(opp, data["candidates"], data["probes"])},
                expires_at=at + timedelta(days=float(days) if isinstance(days, int | float) and days > 0 else 7),
                created_at=at,
                updated_at=at,
            )
            s.add(row)
            taken.append(row.topic)
            created.append(row.id)
        config.put_setting(s, "research", {"last_research_at": iso(at)})
        s.commit()
    return {
        "signals": sum(len(p["items"]) for p in data["signals"]),
        "signal_errors": len(data.get("signal_errors") or []),
        "candidates": len(data["candidates"]),
        "probes": len(data["probes"]),
        "opportunities": created,
        "skipped": skipped,
    }
