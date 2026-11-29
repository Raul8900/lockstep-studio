"""GET /api/status: every service's health, the Claude accounts (brain), the YouTube session and the engine.

Asked in parallel with short timeouts and cached for a few seconds, so the overview can use it too.
"""

from __future__ import annotations

import asyncio
import time
from typing import Any

from . import __version__
from .clients import ServiceError
from .core import Ctx

TTL_S, TIMEOUT_S = 15.0, 5.0


async def _ask(ctx: Ctx, service: str, path: str) -> tuple[bool, Any]:
    try:
        return True, await ctx.clients.all()[service].get(path, timeout=TIMEOUT_S)
    except ServiceError as exc:
        return False, exc.to_dict()


async def collect(ctx: Ctx, *, fresh: bool = False) -> dict:
    cached = ctx.status_cache
    if not fresh and cached and time.monotonic() - cached["at"] < TTL_S:
        return cached["value"]
    names = list(ctx.clients.all())
    checks = [_ask(ctx, name, "/healthz") for name in names]
    details = [
        _ask(ctx, "brain", "/v1/accounts"),
        _ask(ctx, "youtube", "/v1/session"),
        _ask(ctx, "engine", "/v1/engine"),
    ]
    results = await asyncio.gather(*checks, *details)
    services = {
        "control": {
            "ok": True,
            "url": f"http://{ctx.env.airtime_host}:{ctx.env.control_port}",
            "detail": {"version": __version__, "fake": ctx.env.airtime_fake},
        }
    }
    for name, (ok, body) in zip(names, results, strict=False):
        services[name] = {"ok": ok, "url": ctx.clients.all()[name].url, "detail": body}
    (claude_ok, claude), (yt_ok, youtube), (engine_ok, engine) = results[len(names) :]
    value = {
        "services": services,
        "claude": claude if claude_ok else None,
        "youtube": youtube if yt_ok else None,
        "engine": engine if engine_ok else None,
        "errors": {
            k: v for k, (ok, v) in zip(("claude", "youtube", "engine"), results[len(names) :], strict=True) if not ok
        },
    }
    ctx.status_cache = {"at": time.monotonic(), "value": value}
    return value
