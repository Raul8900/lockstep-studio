import json
from datetime import UTC, datetime, timedelta
from zoneinfo import ZoneInfo

from brain import limits
from brain.stream import StreamParser, extract_json

NOW = datetime(2026, 11, 29, 20, 0, tzinfo=UTC)  # 01:30 on Nov 30 in Asia/Kolkata


def test_five_hour_limit_resets_at_next_clock_time_in_its_zone():
    f = limits.classify("You've hit your 5-hour limit · resets 4:30am (Asia/Kolkata)", NOW)
    assert f.kind == "rate_limited"
    assert f.resets_at == datetime(2026, 11, 30, 4, 30, tzinfo=ZoneInfo("Asia/Kolkata"))


def test_reset_time_already_passed_today_moves_to_tomorrow():
    when = limits.parse_reset("resets 1am (Asia/Kolkata)", NOW)
    assert when == datetime(2026, 12, 1, 1, 0, tzinfo=ZoneInfo("Asia/Kolkata"))


def test_weekly_limit_with_a_date_and_24h_clock():
    when = limits.parse_reset(
        "You've hit your weekly limit · resets Dec 2, 5pm (Asia/Kolkata)", NOW
    )
    assert when == datetime(2026, 12, 2, 17, 0, tzinfo=ZoneInfo("Asia/Kolkata"))
    assert limits.parse_reset("limit · resets 15:40 (UTC)", NOW) == datetime(
        2026, 11, 30, 15, 40, tzinfo=UTC
    )


def test_zone_names_are_not_weekdays_but_weekdays_count():
    when = limits.parse_reset("resets 3:40am (America/Montevideo)", NOW)
    assert when - NOW < timedelta(days=1)
    when = limits.parse_reset("resets Mon 9am (UTC)", NOW)  # NOW is a Sunday
    assert when == datetime(2026, 11, 30, 9, 0, tzinfo=UTC)


def test_epoch_form_and_plain_429():
    f = limits.classify("Claude AI usage limit reached|1764459000", NOW)
    assert f.kind == "rate_limited" and f.resets_at == datetime.fromtimestamp(1764459000, UTC)
    f = limits.classify('API Error: 429 {"type":"error","error":{"type":"rate_limit_error"}}', NOW)
    assert f.kind == "rate_limited" and f.resets_at is None


def test_auth_failures_and_ordinary_errors():
    for text in ("Invalid API key · Please run /login", "OAuth token has expired", "status 401"):
        assert limits.classify(text, NOW).kind == "auth_failed"
    assert limits.classify("Error: tool failed: file not found", NOW) is None
    assert limits.classify("", NOW) is None


def _lines(*events):
    return [json.dumps(e) for e in events]


def test_structured_output_from_result_and_usage():
    p = StreamParser()
    for line in _lines(
        {"type": "system", "subtype": "init", "session_id": "s", "model": "claude-opus-5-5"},
        {
            "type": "assistant",
            "message": {
                "id": "m1",
                "content": [{"type": "text", "text": "x"}],
                "usage": {"input_tokens": 1, "output_tokens": 2},
            },
        },
        {
            "type": "result",
            "subtype": "success",
            "is_error": False,
            "num_turns": 1,
            "structured_output": {"a": 1},
            "usage": {"input_tokens": 5, "output_tokens": 7, "cache_read_input_tokens": 100},
        },
    ):
        p.feed(line)
    assert p.succeeded and p.output() == {"a": 1} and p.session_id == "s"
    assert p.usage() == {
        "input_tokens": 5,
        "output_tokens": 7,
        "cache_read_input_tokens": 100,
        "cache_creation_input_tokens": 0,
    }


def test_structured_output_from_tool_call_or_text():
    p = StreamParser()
    p.feed(
        json.dumps(
            {
                "type": "assistant",
                "message": {
                    "id": "m",
                    "content": [
                        {"type": "tool_use", "name": "StructuredOutput", "input": {"b": 2}}
                    ],
                },
            }
        )
    )
    p.feed(json.dumps({"type": "result", "subtype": "success", "is_error": False}))
    assert p.output() == {"b": 2}
    assert extract_json('Here it is:\n```json\n{"c": [1]}\n```') == {"c": [1]}


def test_rate_limit_event_and_failure_text():
    p = StreamParser()
    p.feed(
        json.dumps(
            {
                "type": "rate_limit_event",
                "rate_limit_info": {"status": "rejected", "resetsAt": 1764459000},
            }
        )
    )
    p.feed("Claude AI usage limit reached|1764459000")  # plain text on stdout
    p.feed(
        json.dumps({"type": "result", "subtype": "success", "is_error": True, "result": "limit"})
    )
    assert not p.succeeded and p.api_error == "rate_limit"
    assert p.rejected_until == datetime.fromtimestamp(1764459000, UTC)
    assert "usage limit reached" in p.failure_text("stderr text")
