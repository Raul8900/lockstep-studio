# Airtime control: FastAPI + worker + crons in one process. Migrations run at start.
FROM python:3.12-slim-bookworm

# uv from PyPI: no registry login is needed to build (ghcr.io pulls go through Docker's
# credential helper, which is not set up on every machine)
RUN pip install --no-cache-dir uv==0.7.19

ARG AIRTIME_UID=1000
ARG AIRTIME_GID=1000
ENV UV_COMPILE_BYTECODE=1 UV_LINK_MODE=copy UV_PYTHON_DOWNLOADS=never UV_PROJECT_ENVIRONMENT=/app/.venv \
    PATH=/app/.venv/bin:$PATH PYTHONUNBUFFERED=1 \
    AIRTIME_HOST=127.0.0.1 CONTROL_PORT=8000 AIRTIME_CONFIG_DIR=/config

WORKDIR /app
COPY pyproject.toml uv.lock ./
RUN uv sync --frozen --no-dev --no-install-project
COPY src ./src
RUN uv sync --frozen --no-dev && \
    groupadd -g "$AIRTIME_GID" airtime && \
    useradd -u "$AIRTIME_UID" -g "$AIRTIME_GID" -M -d /app -s /usr/sbin/nologin airtime

USER ${AIRTIME_UID}:${AIRTIME_GID}
HEALTHCHECK --interval=15s --timeout=5s --start-period=30s --retries=3 \
  CMD python -c "import os,urllib.request; urllib.request.urlopen('http://127.0.0.1:%s/healthz' % os.environ.get('CONTROL_PORT', '8000'), timeout=4)"
CMD ["airtime-control"]
