"""Fixtures: control on SQLite (or on Postgres with CONTROL_TEST_DATABASE_URL) against the stub server.

The stub (tests/stub.py) answers in the same process through httpx's ASGI transport; control's
HTTP clients are the real ones. Tests drive the worker themselves with `harness.settle()`.
"""

from __future__ import annotations

import asyncio
import json
import os
import sys
from dataclasses import dataclass
from pathlib import Path

import httpx
import pytest
from sqlalchemy import create_engine, text

sys.path.insert(0, str(Path(__file__).parent))

import stub  # noqa: E402

from control import timeutil  # noqa: E402
from control.app import create_app  # noqa: E402
from control.env import Env  # noqa: E402

HERE = Path(__file__).parent
CONTRACTS = HERE.parents[2] / "contracts"


@pytest.fixture
def database_url(tmp_path):
    url = os.environ.get("CONTROL_TEST_DATABASE_URL")
    if not url:
        return f"sqlite:///{tmp_path}/control.db"
    engine = create_engine(url)
    with engine.begin() as conn:
        conn.execute(text("DROP SCHEMA public CASCADE"))
        conn.execute(text("CREATE SCHEMA public"))
    engine.dispose()
    return url


@pytest.fixture
def env(tmp_path, database_url) -> Env:
    return Env(database_url=database_url, airtime_data_dir=tmp_path / "data",
               airtime_config_dir=HERE / "fixtures" / "config", airtime_fake=True, control_worker=False,
               control_poll_s=0.001, control_upload_retry_s=0, brain_url="http://stub", scout_url="http://stub",
               youtube_url="http://stub", engine_url="http://stub")


@dataclass
class Harness:
    app: object
    client: httpx.AsyncClient

    @property
    def ctx(self):
        return self.app.state.ctx

    async def settle(self, limit: int = 300) -> None:
        """Tick the worker until nothing is left to drive now."""
        worker = self.ctx.worker
        for _ in range(limit):
            await worker.tick()
            if not worker.running:
                return
            await asyncio.gather(*list(worker.running.values()), return_exceptions=True)
            await asyncio.sleep(0)
        raise AssertionError("the worker did not settle")

    async def call(self, method: str, path: str, body=None, expect: int | tuple = (200, 201, 202)):
        response = await self.client.request(method, f"/api{path}", json=body)
        expected = expect if isinstance(expect, tuple) else (expect,)
        assert response.status_code in expected, f"{method} {path}: {response.status_code} {response.text[:500]}"
        return response.json()

    async def settings(self, **autopilot) -> dict:
        return await self.call("PUT", "/settings", {"autopilot": autopilot})


@pytest.fixture
async def harness(env):
    env.airtime_data_dir.mkdir(parents=True, exist_ok=True)
    stub.reset(env.airtime_data_dir)
    timeutil.reset_clock()
    app = create_app(env, transport=httpx.ASGITransport(app=stub.app))
    async with app.router.lifespan_context(app):
        async with httpx.AsyncClient(transport=httpx.ASGITransport(app=app), base_url="http://control") as client:
            yield Harness(app, client)
    timeutil.reset_clock()


@pytest.fixture(scope="session")
def validate():
    """validate(instance, schema_file, def_name=None): check a document against airtime/contracts."""
    import jsonschema
    from referencing import Registry, Resource

    schemas = {p.name: json.loads(p.read_text()) for p in CONTRACTS.glob("*.schema.json")}
    registry = Registry().with_resources(
        [(name, Resource.from_contents(s)) for name, s in schemas.items()]
        + [(s["$id"], Resource.from_contents(s)) for s in schemas.values() if "$id" in s])

    def check(instance, schema_file: str, def_name: str | None = None) -> None:
        schema = schemas[schema_file]
        target = {"$ref": f"{schema['$id']}#/$defs/{def_name}"} if def_name else schema
        jsonschema.Draft202012Validator(target, registry=registry).validate(instance)

    return check
