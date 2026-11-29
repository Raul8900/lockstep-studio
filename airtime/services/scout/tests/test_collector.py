"""SignalPacks from the recordings: the cache, TTLs, stale answers, the refetch floor, health."""

import httpx

from conftest import validate
from scout.core import Scout

TEN = ["US", "IN", "GB", "CA", "DE", "AU", "BR", "MX", "JP", "PH"]


async def test_packs_for_every_market_match_the_contract(scout, transport):
    response = await scout.signals(None)
    assert [pack.market for pack in response.packs] == TEN
    body = response.model_dump(mode="json")
    validate(body, "signals")
    for pack in response.packs:
        sources = {item.source for item in pack.items}
        assert {"google_trends", "wikimedia_country", "wikimedia_language"} <= sources, pack.market
        assert "youtube_autocomplete" in sources and not pack.errors
        assert all(part.state == "fresh" for part in pack.sources)
    india = next(pack for pack in response.packs if pack.market == "IN")
    assert {item.language for item in india.items if item.source == "wikimedia_language"} == {
        "en",
        "hi",
    }
    assert "hacker_news" in {item.source for item in india.items}
    japan = next(pack for pack in response.packs if pack.market == "JP")
    assert "hacker_news" not in {item.source for item in japan.items}
    assert all(
        not url.startswith("http://") for url in map(str, (r.url for r in transport.requests))
    )


async def test_cache_ttl_and_max_age(scout, transport, clock):
    await scout.signals(["US"])
    first = len(transport.requests)
    await scout.signals(["US"])
    assert len(transport.requests) == first  # all cached
    clock.advance(hours=2)  # Trends (1 h) and HN (30 min) expire; Wikimedia, autocomplete do not
    response = await scout.signals(["US"])
    states = {part.source: part.state for part in response.packs[0].sources}
    assert states["google_trends"] == "fresh" and states["hacker_news"] == "fresh"
    assert states["wikimedia_country"] == "cached"
    assert set(transport.hosts()[first:]) == {"trends.google.com", "hn.algolia.com"}
    response = await scout.signals(["US"], max_age_h=1)  # asks for fresher than Wikimedia's age
    assert {part.state for part in response.packs[0].sources} == {"fresh", "cached"}
    assert "wikimedia.org" in transport.hosts()[first:]


async def test_failure_serves_stale_then_fails_and_is_not_hammered(scout, transport, clock):
    await scout.signals(["US"])
    transport.override = lambda r: (
        httpx.Response(503) if r.url.host == "trends.google.com" else None
    )
    clock.advance(hours=2)
    pack = (await scout.signals(["US"])).packs[0]
    trends = next(part for part in pack.sources if part.source == "google_trends")
    assert trends.state == "stale" and trends.item_count == 10
    assert [(e.source, e.code) for e in pack.errors] == [("google_trends", "http_503")]
    count = transport.hosts().count("trends.google.com")
    pack = (await scout.signals(["US"])).packs[0]  # within the refetch floor: no new request
    assert transport.hosts().count("trends.google.com") == count
    assert pack.errors[0].code == "http_503"
    clock.advance(hours=30)  # older than max_age_h (24): nothing to serve
    pack = (await scout.signals(["US"])).packs[0]
    trends = next(part for part in pack.sources if part.source == "google_trends")
    assert trends.state == "failed" and trends.item_count == 0
    health = {source.id: source for source in scout.sources().sources}
    assert health["google_trends"].status == "down"
    assert health["wikimedia_country"].status == "ok"
    assert health["youtube_search"].status == "unknown"


async def test_first_seen_is_kept_across_fetches(scout, clock):
    pack = (await scout.signals(["US"])).packs[0]
    before = {i.title: i.first_seen for i in pack.items if i.source == "youtube_autocomplete"}
    clock.advance(hours=4)
    pack = (await scout.signals(["US"])).packs[0]
    after = {i.title: i.first_seen for i in pack.items if i.source == "youtube_autocomplete"}
    assert after == before


async def test_fake_mode_needs_no_network(settings):
    settings.fake = True
    scout = Scout.open(settings)
    try:
        response = await scout.signals(None)
        assert all(pack.items and not pack.errors for pack in response.packs)
    finally:
        await scout.aclose()


async def test_an_unexpected_error_costs_only_its_key(scout, transport):
    transport.override = lambda r: (
        httpx.Response(200, json={"items": [{"articles": ["not a dict"]}]})
        if "top-per-country" in r.url.path else None
    )  # fmt: skip
    pack = (await scout.signals(["US"])).packs[0]
    assert [(e.source, e.code) for e in pack.errors] == [("wikimedia_country", "bad_response")]
    assert {item.source for item in pack.items} >= {"google_trends", "wikimedia_language"}
