"""The production lifecycle end to end against the stub: revisions, choice, upload attempts, attention."""

from __future__ import annotations

import asyncio
from datetime import timedelta
from pathlib import Path

import stub

from control import timeutil

TOPIC = {"topic": "Voyager 1 is one light-day away", "angle": "a hello takes a day", "markets": ["US", "IN"]}


async def make(h, **autopilot) -> dict:
    if autopilot:
        await h.settings(**autopilot)
    prd = await h.call("POST", "/productions", TOPIC, expect=201)
    await h.settle()
    return await h.call("GET", f"/productions/{prd['production_id']}")


async def test_three_revisions_then_published(harness, validate):
    prd = await make(harness, auto_upload=True, timing={"schedule_strategy": "immediate"})
    assert prd["state"] == "published", prd["timeline"]
    assert [r["scorecard"]["total"] for r in prd["revisions"]] == [84, 88, 91]
    assert prd["chosen_revision"] == 2 and prd["best_score"] == 91
    assert [r["scorecard"]["passed"] for r in prd["revisions"]] == [False, False, True]
    # The critic's notes went to the engine for rounds 1 and 2, in the PROMPTING.md feedback style.
    assert [n["round"] for n in stub.STATE.revise_requests] == [1, 2]
    assert stub.STATE.revise_requests[0]["engine_feedback_md"].startswith("- 0:00")
    # One attempt, published at once; the kit keeps YouTube's limits and carries the credits and captions.
    upload = prd["upload"]
    assert upload["max_attempts"] == 3 and len(upload["attempts"]) == 1 and upload["video_id"] == prd["video_id"]
    kit = prd["final_kit"]
    assert "<" not in kit["title"] and len(kit["title"]) <= 100
    assert "Kevin MacLeod" in kit["description"] and "#space" in kit["description"]
    assert {c["language"] for c in kit["captions"]} == {"en", "hi", "fr", "de", "pt", "es", "ja"}
    assert all(Path(c["path"]).is_file() for c in kit["captions"])
    assert Path(kit["video_path"]).is_file() and Path(kit["thumbnail_path"]).name == "thumbnail.jpg"
    request = stub.STATE.upload_requests[0]
    assert request["resume_video_id"] is None and request["schedule_at"] is None and request["made_for_kids"] is False
    assert stub.STATE.roles == ["brief_writer", "critic", "critic", "critic", "seo", "translator"]
    validate(prd, "control-api.schema.json", "production_detail")
    validate(prd["brief"], "growth-brief.schema.json")
    for rev in prd["revisions"]:
        validate(rev["review_notes"], "review-notes.schema.json")
    states = [t["state"] for t in prd["timeline"]]
    assert states == [
        "queued",
        "briefing",
        "producing",
        "scoring",
        "revising",
        "scoring",
        "revising",
        "scoring",
        "finalizing",
        "uploading",
        "published",
    ]


async def test_best_passing_cut_waits_for_approval_then_schedules(harness):
    stub.SCRIPT.critic_scores = [84, 89, 86]
    prd = await make(harness)
    assert prd["state"] == "awaiting_approval" and prd["chosen_revision"] == 1
    assert prd["final_kit"]["schedule_at"] is not None  # the main market's prime time
    prd = await harness.call("POST", f"/productions/{prd['production_id']}/upload", {})
    assert prd["state"] == "uploading"
    await harness.settle()
    prd = await harness.call("GET", f"/productions/{prd['production_id']}")
    assert prd["state"] == "scheduled" and stub.STATE.upload_requests[0]["schedule_at"]
    timeutil.travel(timedelta(days=2))
    await harness.settle()
    prd = await harness.call("GET", f"/productions/{prd['production_id']}")
    assert prd["state"] == "published"


async def test_one_revision_is_enough_when_it_passes(harness):
    stub.SCRIPT.critic_scores = [84, 92]
    prd = await make(harness)
    assert len(prd["revisions"]) == 2 and prd["chosen_revision"] == 1 and prd["state"] == "awaiting_approval"


async def test_every_cut_fails_a_hard_gate(harness):
    stub.SCRIPT.gate_fail = True
    stub.SCRIPT.critic_scores = [95, 96, 97]
    prd = await make(harness)
    assert prd["state"] == "needs_attention" and prd["attention_reason"] == "hard_gate"
    assert all(not r["scorecard"]["gates_passed"] and r["scorecard"]["total"] == 89 for r in prd["revisions"])
    assert prd["revisions"][0]["scorecard"]["failed_gates"] == ["accuracy 50 < 70"]
    # The owner uploads anyway: the best cut by total goes through finalizing and uploads.
    pid = prd["production_id"]
    await harness.settings(timing={"schedule_strategy": "immediate"})
    await harness.call("POST", f"/productions/{pid}/upload", {})
    await harness.settle()
    prd = await harness.call("GET", f"/productions/{pid}")
    assert prd["state"] == "published" and prd["chosen_revision"] == 2


async def test_upload_retries_resume_the_created_video(harness):
    stub.SCRIPT.upload_failures = 2
    prd = await make(harness, auto_upload=True, timing={"schedule_strategy": "immediate"})
    assert prd["state"] == "published"
    attempts = prd["upload"]["attempts"]
    assert [a["state"] for a in attempts] == ["failed", "failed", "published"]
    first = attempts[0]["video_id"]
    assert [r["resume_video_id"] for r in stub.STATE.upload_requests] == [None, first, first]
    assert prd["video_id"] == first and attempts[0]["error"]["code"] == "selector_timeout"


async def test_three_failed_uploads_then_marked_by_hand(harness, validate):
    stub.SCRIPT.upload_failures = 3
    prd = await make(harness, auto_upload=True, timing={"schedule_strategy": "immediate"})
    pid = prd["production_id"]
    assert prd["state"] == "needs_attention" and prd["attention_reason"] == "upload_failed"
    assert len(prd["upload"]["attempts"]) == 3 and len(stub.STATE.upload_requests) == 3
    validate(prd, "control-api.schema.json", "production_detail")
    await harness.call("POST", f"/productions/{pid}/mark-uploaded", {"video_url": "https://example.com/x"}, expect=422)
    prd = await harness.call("POST", f"/productions/{pid}/mark-uploaded", {"video_url": "https://youtu.be/dQw4w9WgXcQ"})
    assert prd["state"] == "monitoring" and prd["video_id"] == "dQw4w9WgXcQ"
    assert prd["upload"]["manual"] is True and len(prd["upload"]["attempts"]) == 3
    await harness.call("POST", f"/productions/{pid}/mark-uploaded", {"video_url": "dQw4w9WgXcQ"}, expect=409)


async def test_claude_unavailable_waits_then_resumes(harness):
    stub.SCRIPT.claude_unavailable = 1
    prd = await make(harness)
    assert prd["state"] == "needs_attention" and prd["attention_reason"] == "claude_unavailable"
    assert prd["retry_at"] and prd["error"]["code"] == "claude_unavailable"
    await harness.settle()  # not before retry_at
    assert (await harness.call("GET", f"/productions/{prd['production_id']}"))["state"] == "needs_attention"
    timeutil.travel(timedelta(minutes=11))
    await harness.settle()
    prd = await harness.call("GET", f"/productions/{prd['production_id']}")
    assert prd["state"] == "awaiting_approval" and prd["chosen_revision"] == 2


async def test_one_production_at_a_time(harness):
    first = await harness.call("POST", "/productions", TOPIC, expect=201)
    second = await harness.call("POST", "/productions", {"topic": "Why the Moon drifts away"}, expect=201)
    await harness.ctx.worker.tick()
    states = {p["production_id"]: p["state"] for p in await harness.call("GET", "/productions")}
    assert states == {first["production_id"]: "briefing", second["production_id"]: "queued"}
    await harness.settle()
    states = {p["production_id"]: p["state"] for p in await harness.call("GET", "/productions")}
    assert set(states.values()) == {"awaiting_approval"}


async def test_owner_actions(harness):
    prd = await make(harness)
    pid = prd["production_id"]
    # Choose another cut: its kit is rebuilt.
    prd = await harness.call("POST", f"/productions/{pid}/choose", {"revision": 0})
    assert prd["state"] == "finalizing" and prd["chosen_revision"] == 0
    await harness.settle()
    prd = await harness.call("GET", f"/productions/{pid}")
    assert prd["state"] == "awaiting_approval" and prd["chosen_revision"] == 0
    # Edit the kit within YouTube's limits.
    prd = await harness.call("PUT", f"/productions/{pid}/final-kit", {"title": "x" * 150, "tags": ["a", "a", "b"]})
    assert len(prd["final_kit"]["title"]) == 100 and prd["final_kit"]["tags"] == ["a", "b"]
    await harness.call("PUT", f"/productions/{pid}/final-kit", {"schedule_at": "2000-01-01T00:00:00Z"}, expect=422)
    # Rescore the latest cut, then ask for one more revision with the owner's notes first.
    prd = await harness.call("POST", f"/productions/{pid}/rescore", {})
    assert prd["state"] == "scoring"
    await harness.settle()
    prd = await harness.call("POST", f"/productions/{pid}/revise", {"notes_md": "0:05, hold the payoff longer"})
    assert prd["state"] == "revising"
    await harness.settle()
    prd = await harness.call("GET", f"/productions/{pid}")
    assert len(prd["revisions"]) == 4 and prd["state"] == "awaiting_approval"
    assert stub.STATE.revise_requests[-1]["engine_feedback_md"].startswith("0:05, hold the payoff longer")
    assert stub.STATE.revise_requests[-1]["round"] == 3
    await harness.call("POST", f"/productions/{pid}/retry", {}, expect=409)
    prd = await harness.call("POST", f"/productions/{pid}/cancel", {})
    assert prd["state"] == "cancelled"
    await harness.call("POST", f"/productions/{pid}/cancel", {}, expect=409)
    await harness.call("GET", "/productions/prd_nope", expect=404)


async def test_cancel_stops_the_engine_job(harness):
    stub.SCRIPT.engine_polls = 10**6
    prd = await harness.call("POST", "/productions", TOPIC, expect=201)
    pid = prd["production_id"]
    for _ in range(20):
        await harness.ctx.worker.tick()
        await asyncio.sleep(0.01)
        prd = await harness.call("GET", f"/productions/{pid}")
        if prd["engine"] and prd["engine"].get("job_id"):
            break
    prd = await harness.call("POST", f"/productions/{pid}/cancel", {})
    assert prd["state"] == "cancelled" and stub.STATE.cancelled == [prd["engine"]["job_id"]]
    await harness.settle()


async def test_engine_failure_needs_attention_and_retry_starts_a_new_job(harness):
    prd = await harness.call("POST", "/productions", TOPIC, expect=201)
    pid = prd["production_id"]
    stub.SCRIPT.engine_polls = 10**6
    await harness.ctx.worker.tick()
    for _ in range(50):
        await asyncio.sleep(0.005)
        if stub.STATE.jobs:
            break
    job = next(iter(stub.STATE.jobs.values()))
    job.update(state="failed", error={"code": "build_failed", "message": "the render crashed"})
    await harness.settle()
    prd = await harness.call("GET", f"/productions/{pid}")
    assert prd["state"] == "needs_attention" and prd["attention_reason"] == "engine_failed"
    assert prd["error"]["message"] == "the render crashed"
    stub.SCRIPT.engine_polls = 1
    await harness.call("POST", f"/productions/{pid}/retry", {})
    await harness.settle()
    prd = await harness.call("GET", f"/productions/{pid}")
    assert prd["state"] == "awaiting_approval" and len(stub.STATE.jobs) == 2
