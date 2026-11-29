"""Research, analytics, diagnosis, learning, settings, status, crons and files against the stub."""

from __future__ import annotations

from datetime import timedelta

import stub

from control import timeutil


async def published(h) -> dict:
    await h.settings(auto_upload=True, timing={"schedule_strategy": "immediate"})
    prd = await h.call("POST", "/productions", {"topic": "Voyager 1 is one light-day away"}, expect=201)
    await h.settle()
    return await h.call("GET", f"/productions/{prd['production_id']}")


async def test_research_finds_opportunities_and_skips_duplicates(harness):
    task = await harness.call("POST", "/research/run", {}, expect=202)
    again = await harness.call("POST", "/research/run", {}, expect=202)
    assert again["task_id"] == task["task_id"]  # one research run at a time
    await harness.settle()
    task = await harness.call("GET", f"/tasks/{task['task_id']}")
    assert task["state"] == "succeeded", task
    assert task["result"]["signals"] > 0 and task["result"]["candidates"] == 2 and task["result"]["probes"] == 2
    opps = await harness.call("GET", "/opportunities")
    assert len(opps) == 2 and opps[0]["status"] == "new"
    voyager = next(o for o in opps if o["topic"].startswith("Voyager"))
    assert voyager["competitors"] and voyager["competitors"][0]["url"].startswith("https://www.youtube.com/shorts/")
    assert voyager["competitors"][0]["views"] == 300000  # the most viewed first
    assert await harness.call("GET", "/opportunities?market=IN") and not await harness.call(
        "GET", "/opportunities?market=JP"
    )
    # The stale signal (2020) never reaches the ideator.
    run = next(r for r in stub.STATE.runs.values() if r["role"] == "ideator")
    assert run["state"] == "succeeded"
    # The same topics again are duplicates of the open opportunities.
    task = await harness.call("POST", "/research/run", {}, expect=202)
    await harness.settle()
    task = await harness.call("GET", f"/tasks/{task['task_id']}")
    assert task["result"]["opportunities"] == [] and len(task["result"]["skipped"]) == 2
    # Produce one, dismiss the other.
    prd = await harness.call("POST", f"/opportunities/{voyager['opportunity_id']}/produce", {}, expect=201)
    assert prd["opportunity"]["opportunity_id"] == voyager["opportunity_id"]
    assert prd["markets"] == [{"code": "US", "weight": 0.6}, {"code": "IN", "weight": 0.4}]
    await harness.call("POST", f"/opportunities/{voyager['opportunity_id']}/produce", {}, expect=409)
    other = next(o for o in opps if o is not voyager)
    assert (await harness.call("POST", f"/opportunities/{other['opportunity_id']}/dismiss"))["status"] == "dismissed"
    await harness.settle()
    prd = await harness.call("GET", f"/productions/{prd['production_id']}")
    assert prd["state"] == "awaiting_approval"
    assert prd["brief"]["competitors"] and prd["brief"]["opportunity_id"] == voyager["opportunity_id"]


async def test_analytics_diagnosis_learning_and_calibration(harness, validate):
    prd = await published(harness)
    pid, vid = prd["production_id"], prd["video_id"]
    task = await harness.call("POST", "/analytics/sync", {"period": "last_28_days"}, expect=202)
    await harness.settle()
    task = await harness.call("GET", f"/tasks/{task['task_id']}")
    assert task["state"] == "succeeded" and task["result"]["diagnosed"] == [{"video_id": vid, "checkpoint_h": 24.0}]
    prd = await harness.call("GET", f"/productions/{pid}")
    assert prd["state"] == "monitoring"
    videos = await harness.call("GET", "/videos")
    assert [v["video_id"] for v in videos] == [vid] and videos[0]["verdict"] == "on_track"
    video = await harness.call("GET", f"/videos/{vid}")
    assert video["metrics"]["views"] == 18400 and video["by_country"] and video["retention"]
    assert [x["id"] for x in video["script_lines"]] == ["l1", "l2", "l3"]
    drop = video["diagnosis"]["retention_drops"][0]
    assert drop["line_id"] == "l1" and drop["beat"] == "hook"  # mapped by control
    # A second sync in the same checkpoint does not diagnose again; the owner's button does.
    task = await harness.call("POST", "/analytics/sync", {}, expect=202)
    await harness.settle()
    assert (await harness.call("GET", f"/tasks/{task['task_id']}"))["result"]["diagnosed"] == []
    await harness.call("POST", f"/videos/{vid}/diagnose", {}, expect=202)
    await harness.settle()
    assert len((await harness.call("GET", f"/videos/{vid}"))["diagnoses"]) == 2
    # Learning: one learning added; nothing new afterwards means the learner is not asked again.
    task = await harness.call("POST", "/learning/run", {}, expect=202)
    await harness.settle()
    result = (await harness.call("GET", f"/tasks/{task['task_id']}"))["result"]
    assert result["learner"] == "ran" and len(result["added"]) == 1
    learnings = await harness.call("GET", "/learnings")
    assert learnings[0]["current_weight"] == 0.7 and learnings[0]["expires_in_days"] == 60
    task = await harness.call("POST", "/learning/run", {}, expect=202)
    await harness.settle()
    assert (await harness.call("GET", f"/tasks/{task['task_id']}"))["result"]["learner"].startswith("skipped")
    # Decay: 21 days halve the weight; 61 days without confirmation retire it.
    timeutil.travel(timedelta(days=21))
    assert abs((await harness.call("GET", "/learnings"))[0]["current_weight"] - 0.35) < 0.001
    await harness.call("POST", "/learning/run", {}, expect=202)
    await harness.settle()
    calibration = await harness.call("GET", "/calibration")
    assert set(calibration) >= {"rubric", "calibration", "markets_refit", "videos"}
    assert calibration["calibration"]["active"] is False and calibration["calibration"]["n_videos"] == 1
    assert calibration["videos"][0]["total"] == 91 and calibration["videos"][0]["actual"]["views"] == 18400
    timeutil.travel(timedelta(days=40))
    task = await harness.call("POST", "/learning/run", {}, expect=202)
    await harness.settle()
    assert (await harness.call("GET", "/learnings"))[0]["status"] == "retired"
    lid = learnings[0]["id"]
    back = await harness.call("PATCH", f"/learnings/{lid}", {"status": "active", "confidence": 0.9})
    assert back["status"] == "active" and back["current_weight"] == 0.9
    # The last checkpoint (28 days) ends monitoring.
    await harness.call("POST", "/analytics/sync", {}, expect=202)
    stub.SCRIPT.analytics_age_h = 700
    await harness.settle()
    assert (await harness.call("GET", f"/productions/{pid}"))["state"] == "done"
    validate(await harness.call("GET", "/overview"), "control-api.schema.json", "overview")


async def test_settings_and_crons(harness):
    worker = harness.ctx.worker
    settings = await harness.call("GET", "/settings")
    assert settings["autopilot"]["mode"] == "assist" and settings["edited"] == {}
    bad = await harness.call("PUT", "/settings", {"autopilot": {"schedules": {"research_cron": "nope"}}}, expect=422)
    assert bad["error"]["code"] == "invalid_settings" and "research_cron" in bad["error"]["message"]
    await harness.call("PUT", "/settings", {"autopilot": {"upload_max_attempts": 5}}, expect=422)
    out = await harness.call(
        "PUT",
        "/settings",
        {
            "autopilot": {**settings["autopilot"], "mode": "auto"},
            "markets": [{"code": "JP", "weight": 0.2}, {"code": "PH", "enabled": False}],
        },
    )
    assert out["edited"] == {"mode": "auto"}  # only what differs from the YAML is kept
    markets = {m["code"]: m for m in out["markets"]}
    assert (
        markets["JP"]["weight"] == 0.2 and markets["JP"]["override_weight"] == 0.2 and markets["PH"]["enabled"] is False
    )
    out = await harness.call("PUT", "/settings", {"markets": [{"code": "JP", "weight": None}]})
    assert {m["code"]: m for m in out["markets"]}["JP"]["weight"] == 0.05
    # Crons by mode: auto researches and starts productions from the best opportunities (2 a day).
    await worker.fire("research")
    await harness.settle()
    assert len(await harness.call("GET", "/opportunities?status=new")) == 2
    await worker.fire("production")
    prds = await harness.call("GET", "/productions")
    assert len(prds) == 2 and {p["source"] for p in prds} == {"autopilot"}
    await worker.fire("production")
    assert len(await harness.call("GET", "/productions")) == 2
    await harness.settings(mode="off")
    await worker.fire("research")
    assert len(await harness.call("GET", "/tasks?kind=research")) == 1


async def test_status_accounts_and_overview(harness, validate):
    st = await harness.call("GET", "/status")
    validate(st, "control-api.schema.json", "status")
    assert all(s["ok"] for s in st["services"].values())
    assert st["claude"]["accounts"][0]["id"] == "main" and st["youtube"]["youtube"]["logged_in"]
    assert st["engine"]["doctor"] == "ok"
    assert (await harness.call("POST", "/claude/accounts/main/refresh"))["id"] == "main"
    err = await harness.call("POST", "/claude/accounts/nope/refresh", expect=502)
    assert err["error"]["code"] == "not_found"
    overview = await harness.call("GET", "/overview")
    validate(overview, "control-api.schema.json", "overview")
    assert overview["channel"]["connected"] and overview["channel"]["channel_name"]
    assert (await harness.call("GET", "/signals?market=US"))["packs"][0]["market"] == "US"


async def test_files_are_served_from_the_data_dir_only(harness, env, tmp_path):
    path = env.airtime_data_dir / "publish" / "x" / "video.mp4"
    path.parent.mkdir(parents=True)
    path.write_bytes(bytes(range(256)) * 4)
    response = await harness.client.get("/api/files", params={"path": str(path)}, headers={"Range": "bytes=10-19"})
    assert response.status_code == 206 and response.content == bytes(range(10, 20))
    outside = tmp_path / "secret.txt"
    outside.write_text("no")
    for p in (str(outside), str(env.airtime_data_dir / ".." / "secret.txt"), "/etc/passwd"):
        assert (await harness.client.get("/api/files", params={"path": p})).status_code == 404


async def test_live_proxies_the_engine_events(harness):
    prd = await harness.call("POST", "/productions", {"topic": "Voyager 1 is one light-day away"}, expect=201)
    await harness.call("GET", f"/productions/{prd['production_id']}/live", expect=404)
    await harness.settle()
    response = await harness.client.get(f"/api/productions/{prd['production_id']}/live", params={"after": 5})
    assert response.status_code == 200 and "id: 6\n" in response.text and '"type": "log"' in response.text
