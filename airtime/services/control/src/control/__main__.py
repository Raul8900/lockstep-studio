"""`airtime-control`: one process serving the API with the worker and crons in its event loop."""

from __future__ import annotations

import logging

import uvicorn

from .app import create_app
from .env import Env


def main() -> None:
    env = Env()
    logging.basicConfig(level=env.control_log_level.upper(), format="%(asctime)s %(levelname)s %(name)s: %(message)s")
    uvicorn.run(
        create_app(env),
        host=env.airtime_host,
        port=env.control_port,
        log_level=env.control_log_level,
        proxy_headers=False,
        timeout_graceful_shutdown=10,
    )


if __name__ == "__main__":
    main()
