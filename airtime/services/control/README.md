# control

Airtime's orchestrator: FastAPI + SQLAlchemy 2 + Alembic (Postgres; the tests also run on SQLite),
the production and research state machines, APScheduler crons, deterministic scoring, learning, and
the dashboard API (contract I, `airtime/contracts/control-api.schema.json`). It never calls Claude,
YouTube or the engine itself: it talks to brain, scout, youtube and engine-bridge over HTTP — in fake
mode too, where each of those fakes its own dependency.

One process (`airtime-control`) serves the API and runs the worker and the crons in the same event
loop; database work never awaits in the middle, so the API and the worker never interleave. Run it
with a single uvicorn worker (the default).

## Run

```bash
uv sync
DATABASE_URL=sqlite:///control.db AIRTIME_CONFIG_DIR=../../config uv run airtime-control   # dev
uv run pytest                                                                              # SQLite
CONTROL_TEST_DATABASE_URL=postgresql+psycopg://airtime:airtime@127.0.0.1:15432/airtime_test uv run pytest
```

Migrations (`src/control/migrations`) run at every start. A new one:
`uv run python -c "from alembic import command; from control.db import alembic_config; command.revision(alembic_config('sqlite:///gen.db'), message='…', autogenerate=True)"`
against a database at head, then replace `control.db.UTCDateTime` with `sa.DateTime(timezone=True)`.

## Environment

| Variable | Default | |
|---|---|---|
| `DATABASE_URL` | `postgresql+psycopg://airtime:airtime@127.0.0.1:5433/airtime` | |
| `AIRTIME_DATA_DIR` | `~/.local/share/airtime` | the shared data folder; control writes `publish/<production_id>/` |
| `AIRTIME_CONFIG_DIR` | `/config` | `markets.yaml`, `rubric.yaml`, `autopilot.yaml` (the dashboard's edits are stored over them) |
| `AIRTIME_FAKE` | `0` | only reported in `/api/status` and `/api/settings`; the other services fake themselves |
| `AIRTIME_HOST`, `CONTROL_PORT` | `127.0.0.1`, `8000` | where the API listens |
| `BRAIN_URL`, `SCOUT_URL`, `YOUTUBE_URL`, `ENGINE_URL` | `http://127.0.0.1:800{1,2,3,4}` | |
| `CONTROL_TICK_S` | `5` | how often the worker looks for work (actions wake it at once) |
| `CONTROL_POLL_S` | `3` | how often a brain run, engine job, upload or analytics export in flight is polled |
| `CONTROL_UNREACHABLE_GRACE_S` | `300` | how long a service that stopped answering is waited for during a poll |
| `CONTROL_UPLOAD_RETRY_S` | `30` | pause between a failed upload attempt and the next |
| `CONTROL_WORKER` | `1` | `0` serves the API only (tests drive the worker themselves) |
| `CONTROL_LOG_LEVEL` | `info` | |
| `ENGINE_PROMPTING_MD` | unset | the engine's `PROMPTING.md`; its template block goes to brief_writer (a bundled copy otherwise) |

## Lifecycle

`queued → briefing → producing → scoring ⇄ revising → finalizing → awaiting_approval → uploading →
scheduled → published → monitoring → done`, plus `needs_attention` (with `attention_reason`),
`failed` and `cancelled`.

- **Production.** At most `limits.max_concurrent` productions are in a work state (or waiting for
  Claude in one); the rest wait in `queued`. brief_writer → engine job (revision 0) → critic → up to
  `max_rounds` revisions (the critic's `ReviewNotes` go to the engine's `revise`). A cut with a total
  ≥ threshold and no failed gate passes; after the last round the best cut that passes the gates is
  chosen; if none does → `needs_attention` (`hard_gate`).
- **Scoring** is deterministic here: `technical` from the handoff's QA (loudness, true peak, sync,
  WER, frozen/black segments, decode errors, lint; a failed engine QA stays below the gate), the
  total is the weighted mean over `rubric.yaml` (calibrated weights once active), a failed hard
  gate caps the total at threshold − 1.
- **Finalising.** seo, then translator on the captions; control enforces YouTube's limits (title
  100, description 5000 with the CC BY credits never cut, tags 500, ≤ 15 hashtags, no `<` `>`)
  and places the video, thumbnail and caption files in `publish/<production_id>/`. The publish time
  is the main market's next prime time (`timing.schedule_strategy`), unless `immediate`.
- **Upload** (addendum F). Without `auto_upload` the production waits in `awaiting_approval` for
  the owner's click. Each attempt is a new youtube upload; once a video id is known, later attempts
  send `resume_video_id`. After `upload_max_attempts` (3) failures → `needs_attention`
  (`upload_failed`); `POST /api/productions/{id}/mark-uploaded {video_url}` → `monitoring`.
- **Claude unavailable.** When brain answers `claude_unavailable`, the production goes to
  `needs_attention` (`claude_unavailable`) with `retry_at` and resumes that step by itself after it;
  a task (research, analytics, learning) waits in `waiting` the same way. A brain run in flight is
  remembered, so a restart waits for it instead of paying for a new one.
- **Monitoring.** An analytics sync stores the snapshot and moves an uploaded production to
  `monitoring` once its video appears. At each `analytics_checkpoints_h` the analyst diagnoses the
  video once (retention drops are mapped to the script line and beat on screen); after the last
  checkpoint the production is `done`.
- **Learning.** A learning's weight is confidence × 0.5^(age / half_life_days), age from its last
  confirmation; it retires after `max_age_days` unconfirmed. The learner is asked only when there
  are diagnoses newer than its last run (or `{"force": true}`). Then rubric calibration (Spearman
  correlation of each dimension's score with views over `window_days`, weight = default × (1 + 0.5 ×
  ρ), once `min_videos` videos are at least 3 days old) and the market re-fit (share of revenue,
  else views × rpm_index; ±50 % of the default, normalised).
- **Crons** (`schedules`, in `timezone`): `off` runs nothing on its own; `assist` researches, syncs
  analytics and learns; `auto` also starts up to `max_productions_per_day` productions a day from
  the best opportunities, skipping topics within `topic_cooldown_days` of a recent one.

## API

Errors are `{"error": {"code", "message", "details"}}`. Lists are JSON arrays.

| Endpoint | |
|---|---|
| `GET /healthz`, `GET /readyz` | |
| `GET /api/overview`, `GET /api/status?fresh=` | status includes brain's `GET /v1/accounts` as `claude`, youtube's session and the engine |
| `GET /api/claude/accounts`, `POST /api/claude/accounts/{id}/refresh` | proxied to brain |
| `POST /api/youtube/calibrate` | the calibration dry run (proxied to youtube) |
| `POST /api/research/run`, `GET /api/signals?market=` | |
| `GET /api/opportunities?status=&market=`, `POST /api/opportunities/{id}/produce\|dismiss` | |
| `POST /api/productions {topic, angle?, markets?, notes?}`, `GET /api/productions?state=` | |
| `GET /api/productions/{id}` | ProductionDetail; `upload` is `{attempts:[{n, upload_id, state, error, steps, video_id}], max_attempts, video_id, url, manual}` |
| `GET /api/productions/{id}/live?after=` | the engine job's events (SSE, proxied) |
| `POST /api/productions/{id}/upload {revision?}` | the owner's click; after `hard_gate` it uploads anyway (best total), after `upload_failed` it tries again |
| `POST /api/productions/{id}/choose {revision}`, `/revise {notes_md?}`, `/rescore {revision?}`, `/retry`, `/cancel` | |
| `PUT /api/productions/{id}/final-kit`, `POST /api/productions/{id}/mark-uploaded {video_url}` | |
| `POST /api/analytics/sync {period?}`, `GET /api/videos`, `GET /api/videos/{id}`, `POST /api/videos/{id}/diagnose` | |
| `POST /api/learning/run {force?}`, `GET /api/learnings?status=`, `PATCH /api/learnings/{id}`, `GET /api/calibration` | |
| `GET /api/tasks?kind=`, `GET /api/tasks/{id}` | research, analytics, diagnosis and learning runs |
| `GET /api/settings`, `PUT /api/settings {autopilot?, markets?:[{code, weight?, enabled?}]}` | edits merge; only differences from the YAML are stored; `weight: null` clears an override |
| `GET /api/events?after=` | SSE `{seq, at, type, production_id, data}` (unnamed events, `id:` = seq) |
| `GET /api/files?path=` | a file under the data folder, with Range |

## Docker

`docker build --build-arg AIRTIME_UID=$(id -u) --build-arg AIRTIME_GID=$(id -g) -t airtime/control .`
Compose runs it with `network_mode: host`, binding `127.0.0.1:${CONTROL_PORT:-8000}`.
