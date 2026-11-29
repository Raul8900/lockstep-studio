# Airtime youtube: drives the owner's Chrome on the host over CDP, so the image needs no browser,
# only the playwright package (its driver ships with the wheel).
FROM python:3.12-slim-bookworm

ARG AIRTIME_UID=1000
ARG AIRTIME_GID=1000

# libatomic1: the Node.js that the playwright wheel bundles as its driver needs it
RUN apt-get update && apt-get install -y --no-install-recommends libatomic1 \
    && rm -rf /var/lib/apt/lists/* && pip install --no-cache-dir uv==0.7.19
ENV UV_COMPILE_BYTECODE=1 UV_LINK_MODE=copy UV_PYTHON_DOWNLOADS=never PYTHONUNBUFFERED=1 \
    PATH=/app/.venv/bin:$PATH YOUTUBE_PORT=8003

WORKDIR /app
COPY pyproject.toml uv.lock README.md ./
RUN uv sync --frozen --no-dev --no-install-project
COPY src ./src
RUN uv sync --frozen --no-dev

RUN (getent group "$AIRTIME_GID" || groupadd -g "$AIRTIME_GID" airtime) \
    && (getent passwd "$AIRTIME_UID" || useradd -u "$AIRTIME_UID" -g "$AIRTIME_GID" -M -d /tmp -s /usr/sbin/nologin airtime)
USER ${AIRTIME_UID}:${AIRTIME_GID}

HEALTHCHECK --interval=30s --timeout=5s --start-period=15s --retries=3 \
    CMD python -c "import os, urllib.request; urllib.request.urlopen('http://127.0.0.1:%s/healthz' % os.environ.get('YOUTUBE_PORT', '8003'), timeout=4)"

CMD ["airtime-youtube"]
