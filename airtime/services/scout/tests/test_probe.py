"""Probes: autocomplete suggestions plus the youtube search, and what happens without it."""

import json

import httpx
import pytest
from fastapi.testclient import TestClient

from conftest import validate
from scout.api import create_app
from scout.core import UnknownMarket
from scout.models import ProbeRequest, SearchResponse, VideoResult
from scout.probe import probe_stats

REQUEST = ProbeRequest.model_validate(
    {"queries": [{"query": "voyager 1", "market": "us"}, {"query": "chandrayaan", "market": "IN",
     "language": "hi"}], "max_results": 5}
)  # fmt: skip


async def test_probe_with_youtube(scout, transport):
    response = await scout.probe(REQUEST)
    validate(response.model_dump(mode="json"), "probes")
    us, india = response.probes
    assert (us.market, us.language, india.language) == ("US", "en", "hi")
    assert len(us.results) == 5 and us.stats.result_count == 20
    assert us.stats.median_views and 0 <= us.stats.shorts_share <= 1
    assert us.suggestions and not us.missing and not us.errors
    [search] = [r for r in transport.requests if r.url.path == "/v1/search"][:1]
    assert json.loads(search.content) == {"query": "voyager 1", "market": "US", "language": "en"}
    assert str(search.url).startswith("http://127.0.0.1:8003/")
    before = len(transport.requests)
    await scout.probe(REQUEST)  # both parts cached
    assert len(transport.requests) == before


async def test_probe_without_youtube_keeps_suggestions(scout, transport):
    def down(request):
        if request.url.path == "/v1/search":
            raise httpx.ConnectError("connection refused", request=request)
        return None

    transport.override = down
    response = await scout.probe(REQUEST)
    validate(response.model_dump(mode="json"), "probes")
    for probe in response.probes:
        assert probe.suggestions and probe.results == []
        assert probe.missing == ["results", "stats"]
        assert probe.errors[0].code == "unreachable"
        assert probe.stats.median_views is None
    assert sum(r.url.path == "/v1/search" for r in transport.requests) == 1  # not asked twice
    health = {source.id: source.status for source in scout.sources().sources}
    assert health["youtube_search"] == "down"


async def test_service_error_envelope_is_reported(scout, transport):
    transport.override = lambda r: (
        httpx.Response(503, json={"error": {"code": "chrome_unreachable", "message": "no CDP"}})
        if r.url.path == "/v1/search" else None
    )  # fmt: skip
    probe = (await scout.probe(REQUEST)).probes[0]
    assert probe.errors[0].code == "chrome_unreachable" and "no CDP" in probe.errors[0].message


def test_stats_prefer_reported_values(settings):
    results = [
        VideoResult(video_id="a", title="a", views=100_000, age_days=3, is_short=True),
        VideoResult(video_id="b", title="b", views=2_000, age_days=400, is_short=False),
        VideoResult(video_id="c", title="c", views=None, age_days=1, is_short=None),
    ]
    stats = probe_stats(SearchResponse(results=results), settings)
    assert (stats.result_count, stats.median_views, stats.recent_breakouts) == (3, 51_000, 1)
    assert stats.shorts_share == 0.5
    reported = SearchResponse.model_validate(
        {"results": [r.model_dump() for r in results], "stats": {"result_count": 480}}
    )
    assert probe_stats(reported, settings).result_count == 480


def test_api(settings, transport):
    with TestClient(create_app(settings, transport)) as client:
        assert client.get("/healthz").json()["status"] == "ok"
        assert client.get("/readyz").status_code == 200
        body = client.get("/v1/signals", params={"markets": "US,in"}).json()
        validate(body, "signals")
        assert [pack["market"] for pack in body["packs"]] == ["US", "IN"]
        assert body["packs"][0]["collected_at"].endswith("Z")
        error = client.get("/v1/signals", params={"markets": "US,XX"})
        assert error.status_code == 400 and error.json()["error"]["code"] == "unknown_market"
        probes = client.post("/v1/probe", json={"queries": [{"query": "aurora", "market": "GB"}]})
        validate(probes.json(), "probes")
        bad = client.post("/v1/probe", json={"queries": []})
        assert bad.status_code == 422 and bad.json()["error"]["code"] == "invalid_request"
        sources = client.get("/v1/sources").json()["sources"]
        assert {s["id"]: s["status"] for s in sources}["google_trends"] == "ok"


async def test_unknown_probe_market_is_refused(scout):
    with pytest.raises(UnknownMarket):
        await scout.probe(
            ProbeRequest.model_validate({"queries": [{"query": "x", "market": "UK"}]})
        )


async def test_stale_suggestions_when_autocomplete_fails(scout, transport, clock):
    await scout.probe(REQUEST)
    clock.advance(hours=7)  # past the suggestions TTL (6 h), within the search TTL (12 h)
    transport.override = lambda r: (
        httpx.Response(429) if r.url.host == "suggestqueries.google.com" else None
    )
    probe = (await scout.probe(REQUEST)).probes[0]
    assert probe.suggestions and probe.missing == []
    assert [(e.source, e.code) for e in probe.errors] == [("probe_suggestions", "http_429")]
    health = {source.id: source.status for source in scout.sources().sources}
    assert health["probe_suggestions"] == "down" and health["youtube_autocomplete"] == "unknown"
