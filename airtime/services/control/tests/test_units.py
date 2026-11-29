"""The deterministic parts: scoring, gates, learning decay, calibration, market re-fit, the kit, timing."""

from __future__ import annotations

import json
from datetime import UTC, datetime, timedelta
from pathlib import Path

import pytest
import yaml

from control import kit, learning, planning, scoring
from control.models import Learning
from control.monitoring import retention_drops
from control.productions import normalize_markets, parse_video_id

EXAMPLES = Path(__file__).parents[3] / "contracts" / "examples"
RUBRIC = yaml.safe_load((Path(__file__).parent / "fixtures/config/rubric.yaml").read_text())


def example(name: str) -> dict:
    return json.loads((EXAMPLES / name).read_text())


def test_technical_from_the_example_handoff():
    score, issues = scoring.technical(example("handoff.json")["qa"])
    assert score == 98 and issues == ["1 lint warning(s)"]
    assert scoring.technical({"passed": False, "summary": {}}) == (59.0, ["the engine's own QA did not pass"])
    assert scoring.technical(None)[0] == 0
    bad = scoring.technical(
        {"passed": True, "summary": {"loudness_lufs": -20, "decode_errors": 2, "freeze_segments": 1}}
    )
    assert bad[0] == 100 - 16 - 40 - 10


def test_scorecard_weights_and_hard_gates():
    critic, handoff = example("critic-output.json"), example("handoff.json")
    card = scoring.scorecard(critic, handoff, RUBRIC)
    expected = sum(d["weight"] * d["score"] for d in card["dimensions"]) / 100
    assert card["total"] == round(expected, 1) and card["gates_passed"] and not card["passed"]
    assert [d["id"] for d in card["dimensions"]] == [d["id"] for d in RUBRIC["dimensions"]]
    critic["dimensions"] = [
        {**d, "score": 99} if d["id"] != "policy" else {**d, "score": 60} for d in critic["dimensions"]
    ]
    card = scoring.scorecard(critic, handoff, RUBRIC)
    assert card["raw_total"] > 89 and card["total"] == 89 and card["failed_gates"] == ["policy 60 < 70"]
    missing = scoring.scorecard({"dimensions": []}, handoff, RUBRIC)
    assert missing["total"] < 10 and not missing["gates_passed"]


def test_choose_the_best_cut_that_passes_the_gates():
    cards = [
        (0, {"total": 88, "gates_passed": True}),
        (1, {"total": 89, "gates_passed": False}),
        (2, {"total": 88, "gates_passed": True}),
    ]
    assert scoring.choose(cards) == 2  # a tie goes to the later cut
    assert scoring.choose([(0, {"total": 80, "gates_passed": False})]) is None
    assert scoring.best_by_total(cards) == 1


def test_learning_weight_decays_and_retires():
    at = datetime(2026, 11, 29, tzinfo=UTC)
    x = Learning(confidence=0.8, last_confirmed_at=at - timedelta(days=42))
    assert learning.current_weight(x, 21, at) == pytest.approx(0.2)
    assert learning.expires_in_days(x, 60, at) == 18


def test_calibration_stays_within_half_of_the_defaults():
    defaults = {"hook": 15, "seo": 10, "policy": 5}
    rows = [({"hook": h, "seo": 50, "policy": 100 - h}, h * 1000.0) for h in range(60, 100, 4)]
    weights, rho = learning.calibrated_weights(rows, defaults, 0.5)
    assert rho == {"hook": 1.0, "seo": 0.0, "policy": -1.0}
    assert weights == {"hook": 22.5, "seo": 10, "policy": 2.5}


def test_market_refit_is_normalised_and_bounded():
    defaults = {"US": 0.5, "IN": 0.3, "JP": 0.2}
    weights = learning.refit_weights({"US": 100.0, "IN": 0.0, "JP": 0.0}, defaults, 0.5)
    assert weights == {"US": 0.75, "IN": 0.15, "JP": 0.1}
    assert learning.refit_weights({}, defaults, 0.5) == defaults


def test_kit_limits_and_credits():
    assert len(kit.title("word " * 40)) == 100 and kit.title("<b>Hi</b>") == "bHi/b"
    tags = kit.tags(["a b", "A B", "#c", *[f"tag{i:03d}" for i in range(200)]])
    assert tags[:2] == ["a b", "c"] and len(",".join(f'"{t}"' if " " in t else t for t in tags)) <= 500
    assert len(kit.hashtags([f"t{i}" for i in range(20)])) == 15
    text = kit.description("x" * 6000, ["#space"], "Music: Kevin MacLeod, CC BY 4.0")
    assert len(text) == 5000 and text.endswith("Music: Kevin MacLeod, CC BY 4.0") and "#space" in text
    handoff = example("handoff.json")
    assert kit.credits_text(handoff).startswith("Music:")
    handoff["publish_kit"]["credits_text"] = ""
    assert "Kevin MacLeod" in kit.credits_text(handoff) and "Media:" in kit.credits_text(handoff)
    assert kit.complete_translations(
        {
            "translations": [
                {"language": "hi", "lines": [{"i": 0, "text": "a"}]},
                {"language": "es", "lines": [{"i": 0, "text": "b"}, {"i": 1, "text": "c"}]},
            ]
        },
        2,
    ) == {"es": ["b", "c"]}


def test_upload_request_matches_the_contract():
    request = kit.upload_request(
        {
            "video_path": "/data/publish/p/video.mp4",
            "title": "T",
            "description": "D",
            "tags": [],
            "captions": [],
            "localizations": [],
        },
        upload_id="upl_01ABC",
        resume_video_id="dQw4w9WgXcQ",
        visibility="public",
        schedule_at=None,
    )
    assert request["resume_video_id"] == "dQw4w9WgXcQ" and request["made_for_kids"] is False


def test_prime_time_scheduling():
    us = {"code": "US", "tz": "America/New_York", "prime_time": "19:00", "weight": 0.3}
    after = datetime(2026, 11, 29, 12, 0, tzinfo=UTC)  # 07:00 in New York
    assert planning.next_prime_time(us, after) == datetime(2026, 11, 30, 0, 0, tzinfo=UTC)
    late = datetime(2026, 11, 29, 23, 30, tzinfo=UTC)  # 18:30 there: less than the upload lead
    assert planning.next_prime_time(us, late) == datetime(2026, 12, 1, 0, 0, tzinfo=UTC)
    assert planning.schedule_time("immediate", us, after) is None
    markets = [us, {"code": "IN", "weight": 0.2}]
    assert planning.main_market([{"code": "IN", "weight": 0.9}], markets)["code"] == "IN"
    assert planning.main_market([], markets, preferred="US")["code"] == "US"


def test_topic_duplicates():
    assert planning.duplicate_of("Voyager 1 is one light day away", ["voyager 1 is one light-day away!"])
    assert planning.duplicate_of("Why the Moon drifts away", ["Voyager 1 is one light-day away"]) is None


def test_video_urls():
    for url in (
        "https://www.youtube.com/watch?v=dQw4w9WgXcQ&t=3",
        "https://youtu.be/dQw4w9WgXcQ",
        "youtube.com/shorts/dQw4w9WgXcQ",
        "https://studio.youtube.com/video/dQw4w9WgXcQ/edit",
        "dQw4w9WgXcQ",
    ):
        assert parse_video_id(url) == "dQw4w9WgXcQ", url
    for url in ("https://example.com/watch?v=dQw4w9WgXcQ", "https://youtu.be/short", "not a url"):
        assert parse_video_id(url) is None


def test_markets_normalised():
    assert normalize_markets(["us", "IN"]) == [{"code": "US", "weight": 0.5}, {"code": "IN", "weight": 0.5}]
    assert normalize_markets([{"code": "US", "weight": 3}, {"code": "GB", "weight": 1}]) == [
        {"code": "US", "weight": 0.75},
        {"code": "GB", "weight": 0.25},
    ]


def test_retention_drops_map_to_script_lines():
    lines = [
        {"id": "l1", "beat": "hook", "text": "a", "start_s": 0, "end_s": 5},
        {"id": "l2", "beat": "payoff", "text": "b", "start_s": 5, "end_s": 10},
    ]
    curve = [
        {"t_ratio": 0, "audience_watch_ratio": 1},
        {"t_ratio": 0.6, "audience_watch_ratio": 0.9},
        {"t_ratio": 0.7, "audience_watch_ratio": 0.5},
        {"t_ratio": 1, "audience_watch_ratio": 0.45},
    ]
    drops = retention_drops(curve, 10, lines, top=1)
    assert drops == [{"t_s": 6.0, "drop_pct": 40.0, "line_id": "l2", "beat": "payoff", "on_screen": "b"}]
