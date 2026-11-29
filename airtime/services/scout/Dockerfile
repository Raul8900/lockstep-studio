# Airtime scout. Compose runs it with network_mode: host; it binds 127.0.0.1:${SCOUT_PORT:-8002}.
FROM python:3.12-slim-bookworm

# uv from PyPI: no registry login is needed to build (ghcr.io pulls go through Docker's
# credential helper, which is not set up on every machine)
RUN pip install --no-cache-dir uv==0.7.19

ARG AIRTIME_UID=1000
ARG AIRTIME_GID=1000
ENV UV_COMPILE_BYTECODE=1 UV_LINK_MODE=copy UV_PROJECT_ENVIRONMENT=/app/.venv \
    PYTHONUNBUFFERED=1 PATH="/app/.venv/bin:$PATH" AIRTIME_CONFIG_DIR=/config

WORKDIR /app
COPY pyproject.toml uv.lock ./
RUN uv sync --frozen --no-dev --no-install-project
COPY README.md ./
COPY src ./src
RUN uv sync --frozen --no-dev \
    && groupadd -g "${AIRTIME_GID}" airtime \
    && useradd -u "${AIRTIME_UID}" -g "${AIRTIME_GID}" -M -d /app -s /usr/sbin/nologin airtime

USER ${AIRTIME_UID}:${AIRTIME_GID}
HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
    CMD python -c "import os,urllib.request; urllib.request.urlopen(f'http://127.0.0.1:{os.environ.get(\"SCOUT_PORT\",\"8002\")}/healthz', timeout=4)"
CMD ["scout", "serve"]
