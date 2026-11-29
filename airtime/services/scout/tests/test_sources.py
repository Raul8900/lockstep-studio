"""The parsers, on recorded answers of the real sources (src/scout/recordings)."""

import json
from datetime import UTC, date, datetime

import pytest

from scout.fake import RECORDINGS
from scout.http import FetchError
from scout.markets import load_markets
from scout.sources import (
    _rfc822,
    _traffic,
    is_article,
    parse_autocomplete,
    parse_hacker_news,
    parse_trends,
    parse_wikimedia,
)

NOW = datetime(2026, 11, 29, 12, 0, tzinfo=UTC)


def recording(name: str) -> str:
    return (RECORDINGS / name).read_text(encoding="utf-8")


def test_trends_ranked_by_traffic_with_news_context():
    items = parse_trends(recording("trends_US.xml"), "US", NOW)
    assert len(items) == 10
    assert [item.rank for item in items] == list(range(1, 11))
    traffic = [item.metric.value for item in items]
    assert traffic == sorted(traffic, reverse=True) and all(isinstance(v, int) for v in traffic)
    for item in items:
        assert item.source == "google_trends" and item.title
        assert item.url.startswith("https://")
        assert item.first_seen.tzinfo is not None and item.first_seen <= NOW
    assert any(item.detail for item in items)


@pytest.mark.parametrize(
    ("text", "value"),
    [
        ("2000+", 2000),
        ("20K+", 20_000),
        ("1M+", 1_000_000),
        ("1,000+", 1000),
        ("", None),
        ("x", None),
    ],
)
def test_traffic(text, value):
    assert _traffic(text) == value


def test_trends_rejects_non_rss():
    with pytest.raises(FetchError) as caught:
        parse_trends("<html><body>consent</body></html>", "US", NOW)
    assert caught.value.code == "bad_response"
    with pytest.raises(FetchError):
        parse_trends("not xml at all", "US", NOW)


def test_wikimedia_country_keeps_wikipedia_articles_only():
    data = json.loads(recording("wikimedia_country_US.json"))
    items = parse_wikimedia(data, "wikimedia_country", "views_ceil", None, date(2026, 11, 27))
    titles = [item.title for item in items]
    assert items and "Main Page" not in titles
    assert not any(title.startswith(("Special:", "Wikipedia:", "Wikipédia:")) for title in titles)
    assert [item.rank for item in items] == list(range(1, len(items) + 1))
    first = items[0]
    assert first.url.startswith(f"https://{first.language}.wikipedia.org/wiki/")
    assert first.metric.name == "views" and first.metric.value > 0
    assert first.first_seen == datetime(2026, 11, 27, tzinfo=UTC)


def test_wikimedia_language_project():
    data = json.loads(recording("wikimedia_language_hi.json"))
    items = parse_wikimedia(data, "wikimedia_language", "views", "hi.wikipedia", date(2026, 11, 27))
    assert items and all(item.language == "hi" for item in items)
    assert "मुखपृष्ठ" not in [item.title for item in items]
    assert not any(item.title.startswith("विशेष:") for item in items)


@pytest.mark.parametrize(
    ("title", "article"),
    [
        ("Mission:_Impossible", True),
        ("Joe_Milton", True),
        ("Special:Search", False),
        ("Wikipedia:首页", False),
        ("विशेष:खोज", False),
        ("メインページ", False),
        ("Main_Page", False),
        ("-", False),
    ],
)
def test_is_article(title, article):
    assert is_article(title) is article


def test_wikimedia_without_articles_is_bad_response():
    with pytest.raises(FetchError) as caught:
        parse_wikimedia({"detail": "nope"}, "wikimedia_country", "views", None, date(2026, 11, 27))
    assert caught.value.code == "bad_response"


def test_autocomplete():
    recorded = json.loads(recording("autocomplete.json"))["US|en|how does"]
    suggestions = parse_autocomplete(recorded, "how does")
    assert len(suggestions) >= 5 and "how does" not in suggestions
    assert parse_autocomplete(
        '["Voyager 1",["voyager 1","voyager 1 sound","Voyager 1 SOUND"]]', "Voyager 1"
    ) == ["voyager 1 sound"]
    with pytest.raises(FetchError):
        parse_autocomplete("<html>blocked</html>", "x")


def test_hacker_news_by_points():
    items = parse_hacker_news(json.loads(recording("hacker_news.json")), NOW)
    points = [item.metric.value for item in items]
    assert items and points == sorted(points, reverse=True)
    assert all(
        item.url and item.language == "en" and item.category == "technology" for item in items
    )
    ask = parse_hacker_news({"hits": [{"title": "Ask HN: x", "objectID": "7", "points": 3}]}, NOW)
    assert ask[0].url == "https://news.ycombinator.com/item?id=7" and ask[0].first_seen == NOW
    with pytest.raises(FetchError):
        parse_hacker_news({"message": "rate limited"}, NOW)


@pytest.mark.parametrize("title", ["User_talk:Jimbo_Wales", "Wikipedia_talk:Requests"])
def test_namespaces_with_underscores_are_not_articles(title):
    assert not is_article(title)


def test_rfc822_minus_zero_is_utc():
    assert _rfc822("Sun, 29 Nov 2026 10:00:00 -0000") == datetime(2026, 11, 29, 10, 0, tzinfo=UTC)


@pytest.mark.parametrize("text", ["- {code: US, languages: [en]}\n", "markets: [US, IN]\n"])
def test_markets_of_the_wrong_shape(tmp_path, text):
    (tmp_path / "markets.yaml").write_text(text)
    with pytest.raises(ValueError):
        load_markets(tmp_path / "markets.yaml")
