"""A stub of brain, scout, youtube and engine-bridge for control's tests and its end-to-end run.

One app serves all four (their paths do not overlap), so BRAIN_URL, SCOUT_URL, YOUTUBE_URL and
ENGINE_URL can all point at it. Shapes follow airtime/contracts. What it does is scripted by
`SCRIPT` (tests set it directly; the e2e run uses POST /stub/config):

- the critic scores the cuts SCRIPT.critic_scores (84 → 88 → 91 by default) and can fail a gate;
- the first SCRIPT.upload_failures upload attempts fail after creating the video;
- the next SCRIPT.claude_unavailable brain runs answer 503 claude_unavailable;
- analytics report every uploaded video as published SCRIPT.analytics_age_h hours ago.

Engine revisions write real files (video, captions, frames) under AIRTIME_DATA_DIR, like the bridge.
Run standalone: AIRTIME_DATA_DIR=… uvicorn stub:app --app-dir tests --port 8000
"""

from __future__ import annotations

import json
import os
import random
import string
from dataclasses import dataclass, field
from datetime import UTC, datetime, timedelta
from pathlib import Path

from fastapi import FastAPI, Request
from fastapi.responses import JSONResponse, StreamingResponse

RUBRIC = ("hook", "retention", "visuals", "demand", "packaging", "seo", "accuracy", "policy")


@dataclass
class Script:
    critic_scores: list[float] = field(default_factory=lambda: [84, 88, 91])
    gate_fail: bool = False
    upload_failures: int = 0
    claude_unavailable: int = 0
    analytics_age_h: float = 25
    engine_polls: int = 1
    run_polls: int = 1


@dataclass
class State:
    data_dir: Path = field(default_factory=lambda: Path(os.environ.get("AIRTIME_DATA_DIR", "/tmp/airtime-stub")))
    runs: dict = field(default_factory=dict)
    jobs: dict = field(default_factory=dict)
    uploads: dict = field(default_factory=dict)
    upload_requests: list = field(default_factory=list)
    revise_requests: list = field(default_factory=list)
    syncs: dict = field(default_factory=dict)
    roles: list = field(default_factory=list)
    cancelled: list = field(default_factory=list)


SCRIPT, STATE = Script(), State()


def reset(data_dir: Path | None = None) -> None:
    global SCRIPT, STATE
    SCRIPT, STATE = Script(), State()
    if data_dir is not None:
        STATE.data_dir = Path(data_dir)


def utcnow() -> datetime:
    return datetime.now(UTC)


def iso(t: datetime) -> str:
    return t.isoformat().replace("+00:00", "Z")


def new_id(prefix: str, n: int = 20) -> str:
    return prefix + "".join(random.choices(string.ascii_uppercase + string.digits, k=n))


def video_id() -> str:
    return "".join(random.choices(string.ascii_letters + string.digits, k=11))


def err(status: int, code: str, message: str, details=None) -> JSONResponse:
    return JSONResponse({"error": {"code": code, "message": message, "details": details}}, status_code=status)


app = FastAPI(title="airtime stub")


@app.get("/healthz")
async def healthz():
    return {"status": "ok", "service": "stub", "version": "0"}


@app.post("/stub/config")
async def configure(request: Request):
    for key, value in (await request.json()).items():
        setattr(SCRIPT, key, value)
    return SCRIPT.__dict__


@app.get("/stub/state")
async def state():
    return {
        "script": SCRIPT.__dict__,
        "roles": STATE.roles,
        "upload_requests": STATE.upload_requests,
        "revise_requests": STATE.revise_requests,
        "cancelled": STATE.cancelled,
    }


# ----------------------------------------------------------------------------- brain


def critic(inp: dict) -> dict:
    scores = SCRIPT.critic_scores
    target = scores[min(int(inp.get("round") or 0), len(scores) - 1)]
    each = round((target * 100 - 5 * 100) / 95, 4)  # technical is 100 (clean QA), weight 5
    dims = [
        {
            "id": d,
            "score": 50.0 if SCRIPT.gate_fail and d == "accuracy" else each,
            "evidence": f"{d} looks like {each}",
            "issues": [] if each >= 90 else [f"{d} could be stronger"],
        }
        for d in RUBRIC
    ]
    return {
        "dimensions": dims,
        "predicted": {"avg_view_pct": 70, "viewed_vs_swiped_pct": 65},
        "review_notes": {
            "summary": f"round {inp.get('round')}: tighten the opening",
            "notes": [
                {
                    "priority": 1,
                    "dimension": "hook",
                    "at_s": 0,
                    "beat": "hook",
                    "issue": "static first frame",
                    "change": "open on motion",
                    "expected_gain": 3,
                }
            ],
            "keep": ["the 3D world"],
            "engine_feedback_md": "- 0:00, the opening: open on the light pulse, not a title card.",
        },
    }


def brain_output(role: str, inp: dict) -> dict:
    if role == "ideator":
        return {
            "candidates": [
                {
                    "topic": "Voyager 1 is one light-day away",
                    "angle": "a hello takes a full day to arrive",
                    "queries": [{"market": "US", "language": "en", "query": "voyager 1 light day"}],
                    "source_items": ["voyager 1"],
                    "why": "NASA milestone this week",
                },
                {
                    "topic": "Why the Moon drifts 3.8 cm a year",
                    "angle": "tides are slowly pushing it away",
                    "queries": [{"market": "IN", "language": "en", "query": "moon moving away"}],
                    "source_items": [],
                    "why": "evergreen, high search demand",
                },
            ]
        }
    if role == "strategist":
        return {
            "opportunities": [
                {
                    "topic": c["topic"],
                    "angle": c["angle"],
                    "format": "short",
                    "markets": [
                        {"code": "US", "weight": 0.6, "evidence": []},
                        {"code": "IN", "weight": 0.4, "evidence": []},
                    ],
                    "scores": {
                        k: 80 - i * 5
                        for k in (
                            "demand",
                            "timeliness",
                            "competition_gap",
                            "channel_fit",
                            "revenue_potential",
                            "explainability",
                        )
                    },
                    "priority": 85 - i * 10,
                    "evidence": [
                        {
                            "source": "google_trends",
                            "title": c["topic"],
                            "url": "https://trends.google.com",
                            "metric": "200K",
                        }
                    ],
                    "why": c["why"],
                    "risks": [],
                    "expires_in_days": 5,
                }
                for i, c in enumerate(inp.get("candidates") or [])
            ]
        }
    if role == "brief_writer":
        opp = inp.get("opportunity") or {}
        return {
            "format": "short",
            "duration_s": {"target": 45, "max": 58},
            "topic": opp.get("topic"),
            "angle": opp.get("angle") or "the surprising part",
            "why_now": "it is in the news",
            "audience": "curious adults",
            "markets": [{"code": "US", "weight": 0.7}, {"code": "IN", "weight": 0.3}],
            "language": "en",
            "tone": ["curious"],
            "hook_options": ["If you said hello right now…"],
            "title_options": [f"{opp.get('topic')}"],
            "keywords": {"primary": ["voyager 1"], "secondary": []},
            "must_include": ["the real NASA photo"],
            "avoid": ["made-up numbers"],
            "visual_direction": "3D world",
            "give_time_to": ["the real footage"],
            "music_mood": "wonder",
            "competitors": inp.get("competitors") or [],
            "engine_request_md": f"Make a 45-second short about {opp.get('topic')}.\n\nAngle: {opp.get('angle')}",
        }
    if role == "critic":
        return critic(inp)
    if role == "seo":
        langs = inp.get("languages") or []
        return {
            "title": "Voyager 1 Is Now One Light-Day Away <3",
            "title_alternates": ["A Day to Say Hello"],
            "description": "Voyager 1 just crossed one light-day from Earth.",
            "tags": ["voyager 1", "nasa", "space"],
            "hashtags": ["#space", "#nasa", "#shorts"],
            "category": "Science & Technology",
            "default_language": "en",
            "localizations": [
                {"language": lang, "title": f"[{lang}] Voyager 1", "description": f"[{lang}] …"} for lang in langs
            ],
            "thumbnail": {"path": "t01.jpg", "why": "the pulse leaving Earth"},
            "pinned_comment": "What would you say?",
            "schedule": {"market": "US", "why": "largest market"},
        }
    if role == "translator":
        return {
            "translations": [
                {
                    "language": lang,
                    "lines": [{"i": x["i"], "text": f"[{lang}] {x['text']}"} for x in inp.get("lines") or []],
                }
                for lang in inp.get("languages") or []
            ]
        }
    if role == "analyst":
        video = inp.get("video") or {}
        return {
            "video_id": video.get("video_id"),
            "as_of": iso(utcnow()),
            "verdict": "on_track",
            "percentile_vs_channel": 62,
            "primary_cause": "hook",
            "findings": [{"metric": "viewed_vs_swiped_pct", "value": 68.5, "baseline": 60, "interpretation": "good"}],
            "retention_drops": [{"t_s": 2.0, "drop_pct": 9.0, "line_id": None, "beat": None, "on_screen": None}],
            "actions": ["open on motion"],
            "hypotheses": [{"statement": "motion in the first second helps", "confidence": 0.6}],
        }
    if role == "learner":
        return {
            "add": [
                {
                    "scope": "hook",
                    "statement": "Open on motion, never on a title card",
                    "evidence": ["diagnoses"],
                    "effect": "+5 % viewed vs swiped",
                    "confidence": 0.7,
                    "applies_to": ["short"],
                }
            ],
            "confirm": [x["id"] for x in inp.get("learnings") or []],
            "retire": [],
        }
    return {}


def run_view(run: dict) -> dict:
    return {k: v for k, v in run.items() if k not in ("polls", "_output")}


@app.post("/v1/runs")
async def create_run(request: Request):
    body = await request.json()
    if SCRIPT.claude_unavailable > 0:
        SCRIPT.claude_unavailable -= 1
        return err(
            503,
            "claude_unavailable",
            "every Claude account is cooling down",
            {"retry_at": iso(utcnow() + timedelta(minutes=10))},
        )
    STATE.roles.append(body["role"])
    run = {
        "run_id": new_id("run_"),
        "role": body["role"],
        "state": "running",
        "output": None,
        "error": None,
        "usage": {
            "input_tokens": 100,
            "output_tokens": 50,
            "cache_read_input_tokens": 0,
            "cache_creation_input_tokens": 0,
        },
        "model": "claude-opus-5-5",
        "effort": "max",
        "num_turns": 1,
        "duration_ms": 10,
        "session_id": None,
        "created_at": iso(utcnow()),
        "finished_at": None,
        "polls": SCRIPT.run_polls,
        "_output": brain_output(body["role"], body.get("input") or {}),
    }
    STATE.runs[run["run_id"]] = run
    return run_view(run)


@app.get("/v1/runs/{run_id}")
async def get_run(run_id: str):
    run = STATE.runs.get(run_id)
    if run is None:
        return err(404, "not_found", "no such run")
    run["polls"] -= 1
    if run["polls"] <= 0 and run["state"] == "running":
        run.update(state="succeeded", output=run["_output"], finished_at=iso(utcnow()))
    return run_view(run)


ACCOUNTS = {
    "strategy": "least_used",
    "accounts": [
        {
            "id": "main",
            "config_dir": "~/.claude",
            "enabled": True,
            "discovered": True,
            "logged_in": True,
            "subscription_type": "team",
            "org_name": "Team",
            "cooling_down_until": None,
            "last_error": None,
            "last_used_at": None,
            "usage_5h": {"input_tokens": 0, "output_tokens": 0, "runs": 0},
            "usage_7d": {"input_tokens": 0, "output_tokens": 0, "runs": 0},
        }
    ],
}


@app.get("/v1/accounts")
async def accounts():
    return ACCOUNTS


@app.post("/v1/accounts/{account_id}/refresh")
async def refresh(account_id: str):
    account = next((a for a in ACCOUNTS["accounts"] if a["id"] == account_id), None)
    return account if account else err(404, "not_found", "no such account")


# ----------------------------------------------------------------------------- scout


@app.get("/v1/signals")
async def signals(markets: str = "US"):
    return {
        "packs": [
            {
                "market": m,
                "collected_at": iso(utcnow()),
                "errors": [],
                "items": [
                    {
                        "source": "google_trends",
                        "title": "voyager 1",
                        "url": "https://trends.google.com",
                        "language": "en",
                        "rank": 1,
                        "metric": {"name": "approx_traffic", "value": 200000},
                        "first_seen": iso(utcnow()),
                        "category": None,
                    },
                    {
                        "source": "wikimedia",
                        "title": "Old news",
                        "url": "https://en.wikipedia.org/wiki/Old",
                        "language": "en",
                        "rank": 2,
                        "metric": {"name": "views", "value": 1},
                        "first_seen": "2020-01-01T00:00:00Z",
                        "category": None,
                    },
                ],
            }
            for m in markets.split(",")
            if m
        ]
    }


@app.post("/v1/probe")
async def probe(request: Request):
    body = await request.json()
    return {
        "probes": [
            {
                **q,
                "probed_at": iso(utcnow()),
                "suggestions": [],
                "missing": [],
                "results": [
                    {
                        "video_id": video_id(),
                        "title": f"{q['query']} explained #{i}",
                        "channel": "Space Daily",
                        "views": 100000 * (i + 1),
                        "age_days": 10 + i,
                        "duration_s": 50,
                        "is_short": True,
                    }
                    for i in range(3)
                ],
                "stats": {"result_count": 3, "median_views": 200000, "recent_breakouts": 1, "shorts_share": 1.0},
            }
            for q in body.get("queries") or []
        ]
    }


# ----------------------------------------------------------------------------- engine-bridge


def write_revision(job: dict, n: int) -> dict:
    """The files and handoff of one revision, as engine-bridge leaves them."""
    root = STATE.data_dir / "artifacts" / job["job_id"] / f"rev-{n}"
    (root / "keyframes").mkdir(parents=True, exist_ok=True)
    (root / "thumbs").mkdir(parents=True, exist_ok=True)
    (root / "video.mp4").write_bytes(b"\x00\x00\x00\x18ftypmp42" + bytes(2048))
    lines = [
        {"id": "l1", "beat": "hook", "text": "If you said hello to Voyager 1 now,", "start_s": 0.0, "end_s": 3.0},
        {"id": "l2", "beat": "setup", "text": "it would hear you tomorrow.", "start_s": 3.0, "end_s": 6.0},
        {"id": "l3", "beat": "payoff", "text": "One light-day away.", "start_s": 6.0, "end_s": 9.0},
    ]
    (root / "subtitles.srt").write_text(
        "".join(
            f"{i}\n00:00:0{int(x['start_s'])},000 --> 00:00:0{int(x['end_s'])},000\n{x['text']}\n\n"
            for i, x in enumerate(lines, 1)
        ),
        encoding="utf-8",
    )
    for name in ("contact_sheet.jpg", "keyframes/0001.jpg", "keyframes/0002.jpg", "thumbs/t01.jpg", "thumbs/t02.jpg"):
        (root / name).write_bytes(b"\xff\xd8\xff\xe0fakejpeg")
    return {
        "schema_version": "1",
        "job_id": job["job_id"],
        "revision": n,
        "slug": job["slug"],
        "status": "completed",
        "video": {
            "path": str(root / "video.mp4"),
            "phone_path": str(root / "video.mp4"),
            "duration_s": 9.0,
            "width": 1080,
            "height": 1920,
            "fps": 30,
            "size_mb": 0.01,
        },
        "script": {
            "title": "Voyager 1 is one light-day away",
            "text": " ".join(x["text"] for x in lines),
            "lines": lines,
            "words_path": str(root / "words.json"),
        },
        "beats": [{"id": x["beat"], "start_s": x["start_s"], "end_s": x["end_s"], "summary": x["text"]} for x in lines],
        "components": [{"name": "LightPulse", "kind": "three", "source": "components.js", "used_in": ["hook"]}],
        "style": {
            "name": "dusk",
            "palette": {"subject": "#ffcc00"},
            "fonts": ["Inter"],
            "path": str(root / "style.json"),
        },
        "media": [
            {
                "file": "earth.jpg",
                "title": "Pale Blue Dot",
                "licence": "Public domain",
                "author": "NASA/JPL",
                "source_url": "https://photojournal.jpl.nasa.gov/catalog/PIA00452",
            }
        ],
        "music": {"track": "Lightless Dawn", "credit": '"Lightless Dawn" Kevin MacLeod (incompetech.com), CC BY 4.0'},
        "sources": [{"claim": "one light-day", "url": "https://science.nasa.gov/mission/voyager/"}],
        "qa": {
            "passed": True,
            "validation_path": str(root / "validation.json"),
            "summary": {
                "loudness_lufs": -14.0,
                "true_peak_dbtp": -1.5,
                "sync_ms": 10,
                "wer_percent": 1.0,
                "freeze_segments": 0,
                "black_segments": 0,
                "decode_errors": 0,
                "lint_warnings": 0,
            },
            "issues": [],
        },
        "frames": {
            "contact_sheet": str(root / "contact_sheet.jpg"),
            "keyframes": [
                {"t": 0.5, "path": str(root / "keyframes/0001.jpg")},
                {"t": 4.0, "path": str(root / "keyframes/0002.jpg")},
            ],
        },
        "captions": {"srt": str(root / "subtitles.srt"), "language": "en"},
        "publish_kit": {
            "title_options": ["Voyager 1 Is Now One Light-Day Away"],
            "description": "Voyager 1 …",
            "tags": ["voyager 1"],
            "hashtags": ["#space"],
            "category": "Science & Technology",
            "language": "en",
            "made_for_kids": False,
            "altered_content": False,
            "thumbnail_candidates": [
                {"path": str(root / "thumbs/t01.jpg"), "t": 4.0, "why": "pulse"},
                {"path": str(root / "thumbs/t02.jpg"), "t": 6.0, "why": "dot"},
            ],
            "chapters": [],
            "credits_text": "",
            "pinned_comment": "What would you say?",
        },
        "decisions": [],
        "engine": {"ref": "engine", "commit": "0123abc", "build_seconds": 1},
        "notes": "",
    }


def job_view(job: dict) -> dict:
    return {k: v for k, v in job.items() if k not in ("polls", "handoffs")}


@app.post("/v1/jobs", status_code=201)
async def create_job(request: Request):
    body = await request.json()
    for job in STATE.jobs.values():
        if job["request_id"] == body["request_id"]:
            return job_view(job)
    job = {
        "job_id": new_id("job_"),
        "request_id": body["request_id"],
        "state": "running",
        "stage": "scripting",
        "revision": 0,
        "revisions": [{"revision": 0, "state": "running", "started_at": iso(utcnow()), "finished_at": None}],
        "slug": "voyager-light-day",
        "error": None,
        "retry_at": None,
        "claude": {"account_id": "main", "model": "claude-opus-5-5", "effort": "max", "turns": 3},
        "created_at": iso(utcnow()),
        "updated_at": iso(utcnow()),
        "polls": SCRIPT.engine_polls,
        "handoffs": {},
    }
    STATE.jobs[job["job_id"]] = job
    return job_view(job)


@app.get("/v1/jobs/{job_id}")
async def get_job(job_id: str):
    job = STATE.jobs.get(job_id)
    if job is None:
        return err(404, "not_found", "no such job")
    if job["state"] in ("running", "revising"):
        job["polls"] -= 1
        if job["polls"] <= 0:
            n = job["revision"]
            job["handoffs"][n] = write_revision(job, n)
            job["revisions"][-1].update(state="completed", finished_at=iso(utcnow()))
            job.update(state="completed", stage=None, updated_at=iso(utcnow()))
    return job_view(job)


@app.post("/v1/jobs/{job_id}/revise", status_code=202)
async def revise(job_id: str, request: Request):
    job = STATE.jobs[job_id]
    if job["state"] != "completed":
        return err(409, "busy", "the job is not idle")
    STATE.revise_requests.append((await request.json())["notes"])
    job["revision"] += 1
    job["revisions"].append(
        {"revision": job["revision"], "state": "running", "started_at": iso(utcnow()), "finished_at": None}
    )
    job.update(state="revising", stage="scripting", polls=SCRIPT.engine_polls)
    return {"revision": job["revision"]}


@app.post("/v1/jobs/{job_id}/cancel")
async def cancel(job_id: str):
    job = STATE.jobs[job_id]
    job["state"] = "cancelled"
    STATE.cancelled.append(job_id)
    return job_view(job)


@app.get("/v1/jobs/{job_id}/revisions/{n}/handoff")
async def handoff(job_id: str, n: int):
    job = STATE.jobs.get(job_id)
    if job is None or n not in job["handoffs"]:
        return err(404, "not_found", "no such revision")
    return job["handoffs"][n]


@app.get("/v1/jobs/{job_id}/events")
async def job_events(job_id: str, after: int = 0):
    async def stream():
        for seq in range(after + 1, after + 4):
            event = {
                "seq": seq,
                "ts": iso(utcnow()),
                "job_id": job_id,
                "revision": 0,
                "type": "log",
                "stage": None,
                "data": {"line": f"event {seq}"},
            }
            yield f"id: {seq}\ndata: {json.dumps(event)}\n\n"

    return StreamingResponse(stream(), media_type="text/event-stream")


@app.get("/v1/engine")
async def engine():
    return {"ref": "engine", "commit": "0123abc", "source": "ref", "doctor": "ok", "queue": {"running": 0, "queued": 0}}


# ----------------------------------------------------------------------------- youtube


@app.get("/v1/session")
async def session():
    return {
        "chrome": {"reachable": True, "version": "158.0"},
        "youtube": {"logged_in": True, "channel_id": "UCstub", "channel_name": "Lockstep Studio (stub)"},
    }


@app.post("/v1/uploads", status_code=201)
async def create_upload(request: Request):
    body = await request.json()
    STATE.upload_requests.append(body)
    if not Path(body["video_path"]).is_file():
        return err(422, "no_video", f"{body['video_path']} does not exist")
    fail = len(STATE.upload_requests) <= SCRIPT.upload_failures
    vid = body.get("resume_video_id") or video_id()
    upload = {
        "upload_id": body["upload_id"],
        "state": "running",
        "video_id": vid,
        "url": None,
        "error": None,
        "steps": [{"name": "open_upload_dialog", "ok": True, "screenshot": None, "at": iso(utcnow()), "detail": None}],
        "_final": ("failed" if fail else "scheduled" if body.get("schedule_at") else "published"),
        "_title": body["title"],
    }
    STATE.uploads[body["upload_id"]] = upload
    return {k: v for k, v in upload.items() if not k.startswith("_")}


@app.get("/v1/uploads/{upload_id}")
async def get_upload(upload_id: str):
    upload = STATE.uploads.get(upload_id)
    if upload is None:
        return err(404, "not_found", "no such upload")
    upload["state"] = upload["_final"]
    if upload["state"] == "failed":
        upload["error"] = {"code": "selector_timeout", "message": "the visibility step timed out"}
        upload["steps"].append(
            {"name": "visibility", "ok": False, "screenshot": None, "at": iso(utcnow()), "detail": "timeout"}
        )
    else:
        upload["url"] = f"https://youtube.com/shorts/{upload['video_id']}"
    return {k: v for k, v in upload.items() if not k.startswith("_")}


@app.post("/v1/analytics/sync")
async def sync(request: Request):
    sync_id = new_id("syn_")
    STATE.syncs[sync_id] = (await request.json()).get("period")
    return {"sync_id": sync_id}


@app.get("/v1/analytics/sync/{sync_id}")
async def get_sync(sync_id: str):
    published = {u["video_id"]: u["_title"] for u in STATE.uploads.values() if u["state"] in ("published", "scheduled")}
    at = utcnow()
    videos = [
        {
            "video_id": vid,
            "title": title,
            "published_at": iso(at - timedelta(hours=SCRIPT.analytics_age_h)),
            "is_short": True,
            "metrics": {
                "views": 18400,
                "engaged_views": 15100,
                "watch_hours": 160.2,
                "avg_view_duration_s": 6.3,
                "avg_view_pct": 67.8,
                "impressions": None,
                "ctr_pct": None,
                "viewed_vs_swiped_pct": 68.5,
                "likes": 950,
                "comments": 41,
                "shares": 77,
                "subscribers_gained": 63,
                "estimated_revenue_usd": 2.6,
                "rpm_usd": 0.14,
            },
            "by_country": [
                {"country": "US", "views": 7300, "watch_hours": 64.1, "estimated_revenue_usd": 1.7},
                {"country": "IN", "views": 5100, "watch_hours": 40.0, "estimated_revenue_usd": 0.3},
            ],
            "traffic_sources": [{"source": "Shorts feed", "views": 16900}],
            "retention": [
                {"t_ratio": 0.0, "audience_watch_ratio": 1.0},
                {"t_ratio": 0.2, "audience_watch_ratio": 0.8},
                {"t_ratio": 0.5, "audience_watch_ratio": 0.62},
                {"t_ratio": 1.0, "audience_watch_ratio": 0.41},
            ],
        }
        for vid, title in published.items()
    ]
    return {
        "sync_id": sync_id,
        "state": "succeeded",
        "error": None,
        "snapshot": {
            "taken_at": iso(at),
            "period": {"start": (at - timedelta(days=28)).date().isoformat(), "end": at.date().isoformat()},
            "channel": {"subscribers": 1520, "views": 241000, "watch_hours": 1310.5, "estimated_revenue_usd": 41.2},
            "videos": videos,
            "missing": ["impressions and CTR are not reported for Shorts"],
        },
    }


@app.post("/v1/calibrate")
async def calibrate():
    return {"steps": [{"name": "open_upload_dialog", "selector": "#upload-icon", "ok": True, "screenshot": None}]}
