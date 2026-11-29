"""AIRTIME_FAKE=1: canned, schema-valid outputs for every role, shaped by the input.

The critic's scores rise with the round (a weighted total of about 85, 88 and 91 with a technical
score of 95), so a fake production goes through two revisions and then passes.
"""

from pathlib import Path

from .util import iso, utcnow

_SCORES = {  # hook, retention, visuals, demand, packaging, seo, accuracy, policy
    0: (78, 82, 86, 85, 82, 84, 92, 95),
    1: (83, 87, 89, 86, 86, 87, 94, 96),
    2: (90, 92, 92, 87, 90, 90, 95, 97),
}
_DIMS = ("hook", "retention", "visuals", "demand", "packaging", "seo", "accuracy", "policy")
_TOPICS = [
    ("Tacoma Narrows Bridge collapse", "A bridge that danced itself to death in a steady wind"),
    ("Why volcanoes explode", "Two volcanoes, the same lava, and only one explodes"),
    ("Voyager 1 one light-day away", "A message you send today arrives tomorrow"),
]


def _markets(inp: dict, k: int = 3) -> list[dict]:
    markets = sorted(inp.get("markets") or [], key=lambda m: -(m.get("weight") or 0))[:k]
    return markets or [{"code": "US", "languages": ["en"], "weight": 1.0}]


def _weights(markets: list[dict]) -> list[dict]:
    total = sum(m.get("weight") or 0 for m in markets) or len(markets)
    return [
        {"code": m["code"], "weight": round((m.get("weight") or 1) / total, 3)} for m in markets
    ]


def ideator(inp):
    titles = [
        i.get("title")
        for p in inp.get("signals") or []
        for i in p.get("items") or []
        if i.get("title")
    ]
    out = []
    for n, (topic, angle) in enumerate(_TOPICS[: int(inp.get("max_candidates") or 15)]):
        queries = [
            {
                "market": m["code"],
                "language": (m.get("languages") or ["en"])[0],
                "query": topic.lower(),
            }
            for m in _markets(inp)
        ]
        out.append(
            {
                "topic": topic,
                "angle": angle,
                "queries": queries,
                "source_items": titles[n : n + 1],
                "why": "Fake: a live signal and an evergreen question.",
            }
        )
    return {"candidates": out}


def strategist(inp):
    cands = inp.get("candidates") or []
    if isinstance(cands, dict):
        cands = cands.get("candidates") or []
    cands = cands or [{"topic": t, "angle": a} for t, a in _TOPICS]
    out = []
    for n, c in enumerate(cands[: int(inp.get("max_opportunities") or 5)][:3]):
        scores = dict(
            demand=82 - 6 * n,
            timeliness=75,
            competition_gap=70,
            channel_fit=88,
            revenue_potential=72,
            explainability=85,
        )
        markets = [
            {**w, "evidence": ["fake probe: autocomplete hit"]} for w in _weights(_markets(inp))
        ]
        out.append(
            {
                "topic": c.get("topic", "topic"),
                "angle": c.get("angle", "angle"),
                "format": "short",
                "markets": markets,
                "scores": scores,
                "priority": 80 - 6 * n,
                "evidence": [
                    {
                        "source": "probe",
                        "title": c.get("topic", "topic"),
                        "url": "https://www.youtube.com/results?search_query=fake",
                        "metric": "fake: 3 Shorts > 1M views",
                    }
                ],
                "why": "Fake: demand in high-RPM markets and no good Short on this angle.",
                "risks": ["fake risk: footage availability"],
                "expires_in_days": 14,
            }
        )
    return {"opportunities": out}


def brief_writer(inp):
    opp = inp.get("opportunity") or {}
    topic, angle = opp.get("topic") or _TOPICS[0][0], opp.get("angle") or _TOPICS[0][1]
    dur = (inp.get("format") or {}).get("duration_s") or {"target": 50, "max": 60}
    markets = _weights(opp.get("markets") or _markets(inp))
    request = (
        f"Make a {int(dur['target'])}-second short about {topic}.\n\nAngle: {angle}\n"
        "Audience: curious 16–35 year olds.\nPlatform: YouTube Shorts\nTone: dramatic, curious\n\n"
        "Visuals: animation built in code with three.js; real archival film only as evidence.\n"
        "Give time to: the mechanism at its peak; the real footage.\nMusic: tense, building\n\n"
        "Must include: the date and the key number [https://example.org/source]\nAvoid: myths\n"
    )
    return {
        "format": "short",
        "duration_s": {"target": dur["target"], "max": dur["max"]},
        "topic": topic,
        "angle": angle,
        "why_now": "Fake: a live signal in three markets.",
        "audience": "Curious 16–35 year olds",
        "markets": markets,
        "language": "en",
        "tone": ["dramatic", "curious"],
        "hook_options": [f"{angle} — the hero object moving at 0:00"],
        "title_options": [topic[:90]],
        "keywords": {"primary": [topic.lower()], "secondary": []},
        "must_include": ["the key number [https://example.org/source]"],
        "avoid": ["myths"],
        "visual_direction": "One 3D world built in code; real film as evidence.",
        "give_time_to": ["the mechanism at its peak"],
        "music_mood": "tense, building",
        "competitors": [],
        "engine_request_md": request,
    }


def critic(inp):
    rnd = max(0, min(2, int(inp.get("round") or 0)))
    dims = [
        {
            "id": d,
            "score": s,
            "evidence": f"Fake round {rnd}: {d} observed in the keyframes.",
            "issues": [] if s >= 90 else [f"fake: {d} could be stronger"],
        }
        for d, s in zip(_DIMS, _SCORES[rnd], strict=True)
    ]
    notes = (
        []
        if rnd == 2
        else [
            {
                "priority": 1,
                "dimension": "hook",
                "at_s": 0,
                "beat": "hook",
                "issue": "the first frame is static",
                "change": "open on the hero object already moving",
                "expected_gain": 1.5,
            }
        ]
    )
    feedback = (
        "- 0:00, the opening: open on the hero object already moving.\n"
        "Keep: the 3D world.\nRebuild with these changes."
    )
    return {
        "dimensions": dims,
        "review_notes": {
            "summary": f"Fake round {rnd} review.",
            "notes": notes,
            "keep": ["the 3D world"],
            "engine_feedback_md": feedback,
        },
        "predicted": {"avg_view_pct": 70 + 5 * rnd, "viewed_vs_swiped_pct": 65 + 4 * rnd},
    }


def seo(inp, paths):
    brief = inp.get("brief") or {}
    kit = inp.get("publish_kit") or {}
    title = ((brief.get("title_options") or kit.get("title_options") or ["A fake title"])[0])[:100]
    desc = f"{title}.\n\nFake description of what the video shows."
    thumbs = paths or [
        c.get("path") for c in kit.get("thumbnail_candidates") or [] if c.get("path")
    ]
    market = (_markets(inp, 1)[0])["code"]
    return {
        "title": title,
        "title_alternates": [],
        "description": desc[:5000],
        "tags": [title.lower()[:60], "science"],
        "hashtags": ["#science", "#shorts"],
        "category": "Science & Technology",
        "default_language": "en",
        "localizations": [
            {
                "language": lang,
                "title": f"[{lang}] {title}"[:100],
                "description": f"[{lang}] {desc}"[:5000],
            }
            for lang in inp.get("languages") or []
        ],
        "thumbnail": {"path": thumbs[0], "why": "Fake: the subject is big and sharp."}
        if thumbs
        else None,
        "pinned_comment": "Fake: what should we explain next?",
        "schedule": {"market": market, "why": "Fake: the highest weight × RPM."},
    }


def translator(inp):
    return {
        "translations": [
            {
                "language": lang,
                "lines": [
                    {"i": line["i"], "text": f"[{lang}] {line['text']}"}
                    for line in inp.get("lines") or []
                ],
            }
            for lang in inp.get("languages") or []
        ]
    }


def analyst(inp):
    video = inp.get("video") or {}
    snap = inp.get("snapshot") or {}
    metrics = snap.get("metrics") or snap
    base = inp.get("channel_baseline") or {}
    views, base_views = metrics.get("views"), base.get("views")
    if views is None:
        verdict = "too_early"
    elif base_views:
        verdict = (
            "outperforming"
            if views > 1.5 * base_views
            else "underperforming"
            if views < 0.6 * base_views
            else "on_track"
        )
    else:
        verdict = "on_track"
    drops = []
    retention = snap.get("retention") or []
    duration = video.get("duration_s") or 50
    if len(retention) > 1:
        fall, t = max(
            (a["audience_watch_ratio"] - b["audience_watch_ratio"], b["t_ratio"])
            for a, b in zip(retention, retention[1:], strict=False)
        )
        t_s = round(t * duration, 1)
        line = next(
            (
                ln
                for ln in (inp.get("script") or {}).get("lines") or []
                if ln.get("start_s", 0) <= t_s < ln.get("end_s", 0)
            ),
            {},
        )
        drops.append(
            {
                "t_s": t_s,
                "drop_pct": round(fall * 100, 1),
                "line_id": line.get("id"),
                "beat": line.get("beat"),
                "on_screen": None,
            }
        )
    return {
        "video_id": video.get("video_id") or "fake",
        "as_of": snap.get("taken_at") or iso(utcnow()),
        "verdict": verdict,
        "percentile_vs_channel": None,
        "primary_cause": "unknown" if verdict == "too_early" else "hook",
        "findings": [
            {
                "metric": "views",
                "value": views,
                "baseline": base_views,
                "interpretation": "Fake finding.",
            }
        ],
        "retention_drops": drops,
        "actions": ["Fake: open on motion."],
        "hypotheses": [
            {
                "statement": "Fake: motion in the first frame lifts viewed vs swiped.",
                "confidence": 0.3,
            }
        ],
    }


def learner(inp):
    learnings = inp.get("learnings") or []
    add = []
    if inp.get("diagnoses"):
        add.append(
            {
                "scope": "brief_writer",
                "statement": "Fake: open on the hero object already moving.",
                "evidence": ["fake diagnosis"],
                "effect": "+5 pts viewed vs swiped",
                "confidence": 0.3,
                "applies_to": [],
            }
        )
    return {
        "add": add,
        "confirm": [learnings[0]["id"]] if learnings and learnings[0].get("id") else [],
        "retire": [],
    }


def output(role: str, inp: dict, paths: list[str]) -> dict:
    if role == "seo":
        return seo(
            inp, [p for p in paths if Path(p).suffix.lower() in (".jpg", ".jpeg", ".png", ".webp")]
        )
    return globals()[role](inp)
