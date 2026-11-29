# engine-bridge

Airtime's host service that runs the lockstep video engine headlessly through the host's Claude Code
and exposes it as the `/v1/jobs` API ([contract D](../../contracts/engine-job.schema.json)), on
`127.0.0.1:${ENGINE_BRIDGE_PORT:-8004}`. It has no Dockerfile: it starts the host's `claude` itself.

A job is one video: a GrowthBrief in, one Handoff per revision out. For each job the bridge

1. **prepares** its own clone of the engine (`$AIRTIME_DATA_DIR/engine/repo`, fetched from
   `ENGINE_REPO`) and a detached worktree for the job (`engine/worktrees/<job_id>`) at `ENGINE_REF`, or
   at `ENGINE_REPO`'s `HEAD` with its uncommitted work copied over (`ENGINE_SOURCE=working_tree`,
   `videos/` skipped). `.venv`, `node_modules` and `models` are symlinked from `ENGINE_ENV_DIR`.
   `ENGINE_REPO` is only read: no checkout, stash, index or branch change ever happens there;
2. **leases** a Claude account from brain (`POST /v1/accounts/lease`); when brain is unreachable it
   uses `AIRTIME_CLAUDE_CONFIG_DIRS`, or every `~/.claude*` folder with a login;
3. **runs** `claude -p` in the worktree with the brief and the bridge rules (below), streaming its tool
   calls as stages and events and watching `videos/<slug>/` for the script, components and QA;
4. on a **usage limit** (or a signed-out account) it stops the session, releases the lease as
   `rate_limited` (or `auth_failed`), takes another account, or waits until `retry_at`, and continues in
   a fresh session: the files on disk carry the state;
5. **packages** the revision: completes the agent's `videos/<slug>/handoff.json` from the engine's own
   files (ffprobe, `data/validation.json`, `data/words.json`, subtitles, contact sheet, credits,
   sources), extracts up to 8 keyframes at 540×960 and the thumbnail candidates, validates it against
   [handoff.schema.json](../../contracts/handoff.schema.json) and copies everything to
   `$AIRTIME_DATA_DIR/artifacts/<job_id>/rev-<n>/`;
6. **revises** on `POST /v1/jobs/{id}/revise`: a fresh session in the same worktree with the
   ReviewNotes (never `--resume`).

Jobs and events (with a monotonic `seq`) are in SQLite at `$AIRTIME_DATA_DIR/engine/bridge.db`. After
a restart, interrupted jobs are resumed (a new session told to continue from the files) or, when
nothing is left to do, failed with `interrupted`. Session transcripts are kept in
`engine/transcripts/<job_id>/rev-<n>-s<k>.jsonl`.

## The Claude Code command line

```
claude -p --output-format stream-json --verbose --model $AIRTIME_MODEL --effort $AIRTIME_EFFORT
  --permission-mode acceptEdits --permission-prompts none
  --allowedTools Bash,Read,Write,Edit,MultiEdit,Glob,Grep,WebSearch,WebFetch,Skill,Agent,Task,TodoWrite
  --disallowedTools "Bash(git commit:*),Bash(git push:*),…"
  --setting-sources project,local --session-id <uuid> --append-system-prompt <bridge rules>
```

The prompt (the brief's `engine_request_md`, its structured evidence, or the review notes) goes in on
stdin. Never `--bare` (it disables the subscription's OAuth sign-in). `--setting-sources project,local`
loads the repository's `CLAUDE.md`, the `explainer-video` skill and project settings, but not the
owner's personal settings and hooks. `--permission-prompts none` denies anything that would ask, since
nobody is there to answer. The child environment drops `ANTHROPIC_API_KEY`, `ANTHROPIC_AUTH_TOKEN`,
`ANTHROPIC_BASE_URL`, `CLAUDECODE`, `CLAUDE_CONFIG_DIR` and every `CLAUDE_CODE_*` / `CLAUDE_AGENT_*`
variable, sets `CLAUDE_CONFIG_DIR` from the lease (unset for `~/.claude`), puts the worktree's `.venv`
first on `PATH`, and raises the Bash tool's timeouts (`BASH_DEFAULT_TIMEOUT_MS` 30 min,
`BASH_MAX_TIMEOUT_MS` 60 min) so a 15–20 minute build can run in one call.

The bridge rules ([prompts.py](src/engine_bridge/prompts.py)): the owner is not present, so decide
and record each choice in `handoff.decisions`; skip checkpoints; no share-alike media; follow
`CLAUDE.md` and the skill fully (story, brief, voice, build, QA, report, share); never commit, push or
touch anything outside the worktree; write `videos/<slug>/handoff.json` last.

## Stages

| Stage | Shown by |
|---|---|
| `briefing` | `lockstep new`, `brief`; writing `docs/creative_brief.md` or `docs/sources.md`; the first web search |
| `media` | `lockstep find`, `take`, `cutout`, `media`, `look`, `sources`, `style-check`, `fonts`, `icons`; writing `media/` or `style.json` |
| `scripting` | writing `script.py` |
| `voicing` | `lockstep voice`, `check-voice`, `words`, `captions`, `pacing`; `caption_phrases.json` |
| `scenes` | `lockstep lint`, `still`, `sheet`, `preview`, `filmstrip`, `transitions`; writing `scenes/` or `components.js` |
| `rendering` | `lockstep build`, `render`, `assemble`, `audio`, `meta`, `scan`, `srt` |
| `qa` | `lockstep validate`, `report`, `share`, `docs`; writing `docs/report_notes.md` |
| `packaging` | writing `handoff.json`; the bridge's own packaging |

## Running it on the host

```sh
cd airtime/services/engine-bridge
uv sync
AIRTIME_FAKE=1 uv run airtime-engine-bridge          # fake mode: no Claude, no engine
ENGINE_REPO=~/Documents/development/lockstep-studio uv run airtime-engine-bridge
```

In production `airtime/scripts/airtime up` starts it as the systemd user unit `airtime-engine-bridge`
(`airtime serve engine-bridge`, with `airtime/.env`). `GET /readyz` reports `bin/lockstep doctor` run in
a freshly prepared worktree (`engine/worktrees/_probe`).

```sh
curl -s localhost:8004/v1/jobs -H 'content-type: application/json' \
  -d "{\"request_id\":\"try-1\",\"brief\":$(cat ../../contracts/examples/growth-brief.json)}"
curl -N localhost:8004/v1/jobs/<job_id>/events                 # SSE; or /events.json?after=<seq>
curl -s localhost:8004/v1/jobs/<job_id>/revisions/0/handoff
curl -s localhost:8004/v1/jobs/<job_id>/revise -H 'content-type: application/json' \
  -d "{\"notes\":$(cat ../../contracts/examples/review-notes.json)}"
```

`GET /v1/jobs/{id}/files/rev-<n>/<path>` serves a revision's snapshot (with Range);
`/files/<path>` serves the live project folder `videos/<slug>/` in the worktree.

## Environment

| Variable | Default | Meaning |
|---|---|---|
| `AIRTIME_DATA_DIR` | `~/.local/share/airtime` | `engine/` (clone, worktrees, `bridge.db`, transcripts) and `artifacts/` |
| `AIRTIME_FAKE` | `0` | `1`: no Claude and no engine; a fake session makes a small real MP4 and a valid handoff |
| `AIRTIME_HOST`, `ENGINE_BRIDGE_PORT` | `127.0.0.1`, `8004` | where it listens |
| `AIRTIME_CONTRACTS_DIR` | `airtime/contracts` | the JSON Schemas it validates against |
| `AIRTIME_CLAUDE_BIN` | `claude` | the Claude Code CLI |
| `AIRTIME_MODEL`, `AIRTIME_EFFORT` | `claude-opus-5-5`, `max` | `--model`, `--effort` |
| `BRAIN_URL` | `http://127.0.0.1:8001` | account leases |
| `AIRTIME_CLAUDE_CONFIG_DIRS` | empty | fallback accounts when brain is unreachable (comma-separated, in order; empty: every `~/.claude*` folder holding `.credentials.json` or `.claude.json`) |
| `ENGINE_COOLDOWN_DEFAULT_MIN` | `60` | fallback cooldown when a limit message has no reset time |
| `ENGINE_REPO` | — | the engine checkout (read only) |
| `ENGINE_REF` | `engine` | branch or commit for `ENGINE_SOURCE=ref` (a job can pass `options.engine_ref`) |
| `ENGINE_SOURCE` | `ref` | `ref` or `working_tree` (a job can pass `options.engine_source`) |
| `ENGINE_ENV_DIR` | `ENGINE_REPO` | where `.venv`, `node_modules` and `models` are linked from |
| `ENGINE_MAX_CONCURRENCY` | `1` | jobs running at once |
| `ENGINE_JOB_TIMEOUT_MIN` | `240` | Claude time per revision, across its sessions |
| `ENGINE_MAX_SESSIONS` | `6` | sessions per revision (limits and continuations) |
| `ENGINE_WORKTREE_TTL_DAYS` | `7` | finished jobs' worktrees are removed after this (snapshots stay) |

## Fake mode and tests

`AIRTIME_FAKE=1` runs [fake_claude.py](src/engine_bridge/fake_claude.py) instead of `claude`: it prints
the stream-json of a real session (tool calls in the skill's order) and writes what the engine would
(brief, sources, credits, script, word timings, scenes, a 3–4 s 1080×1920 MP4 made with ffmpeg, its
phone copy, subtitles, contact sheet, `data/validation.json`, `handoff.json`).
`AIRTIME_FAKE_SCENARIO=rate_limit_once|auth_fail_once|no_video` exercises the failure paths. The same
fake can stand in for `claude` on `PATH` (`exec python -m engine_bridge.fake_claude "$@"`), which is how
the tests run the real code path against a small git repository shaped like the engine:

```sh
uv run pytest
```

The engine contract (what the engine must write for the handoff) is in
[docs/engine-contract.md](docs/engine-contract.md).
