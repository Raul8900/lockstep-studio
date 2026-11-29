# brain

Every AI call Airtime makes, through the host's Claude Code CLI, and the pool of Claude accounts
it runs them on. A host service (no Docker): FastAPI on `127.0.0.1:8001`, started with `uv run`.

## Run it

```bash
cd airtime/services/brain
uv sync
AIRTIME_DATA_DIR=$HOME/airtime-data uv run airtime-brain            # real Claude
AIRTIME_FAKE=1 AIRTIME_DATA_DIR=/tmp/airtime uv run airtime-brain   # canned outputs, no Claude
uv run pytest                                                       # tests (a fake `claude`)
```

In the full stack, `airtime/scripts/airtime serve brain` (or its systemd `--user` unit) runs it
with the values from `airtime/.env`, after removing any API key and parent-session variables.

## Environment

| Variable | Default | |
|---|---|---|
| `AIRTIME_DATA_DIR` | `~/.local/share/airtime` | runs, transcripts and `brain/brain.db` go under `brain/` |
| `AIRTIME_CONFIG_DIR` | `airtime/config` of this checkout | `roles.yaml`, `claude.yaml`, `markets.yaml`, `rubric.yaml` |
| `AIRTIME_FAKE` | `0` | `1`: canned, schema-valid outputs for every role; no `claude` process |
| `AIRTIME_CLAUDE_BIN` | `claude` | the Claude Code CLI on the host |
| `AIRTIME_MODEL`, `AIRTIME_EFFORT` | from `roles.yaml` | override the defaults (a role's own entry still wins) |
| `AIRTIME_HOST`, `BRAIN_PORT` | `127.0.0.1`, `8001` | where it listens |
| `BRAIN_MAX_CONCURRENCY` | `2` | `claude` processes at once; more runs wait in `queued` |
| `BRAIN_CACHE_TTL_H` | `168` | a run with the same role, prompt, input and files returns the earlier output |

## API

- `GET /healthz`, `GET /readyz` (the `claude` binary and at least one signed-in account).
- `POST /v1/runs {role, input, files, wait, timeout_s, options:{model, effort}}` → a BrainRun
  (contract E). `wait: false` returns `202` at once; poll `GET /v1/runs/{id}`. A run with no usable
  account fails with `error.code: claude_unavailable` and `error.details.retry_at`.
- `GET /v1/runs?role=&limit=`, `GET /v1/runs/{id}/transcript`, `GET /v1/roles` (tools, model,
  effort, input keys and output schema of each role), `GET /v1/usage?since=`.
- `GET /v1/accounts`, `POST /v1/accounts/lease {purpose, exclude}`,
  `POST /v1/accounts/leases/{lease_id}/release {outcome, resets_at, message, usage}`,
  `POST /v1/accounts/{id}/refresh` (addendum B).

`files` are absolute paths under `AIRTIME_DATA_DIR`. Images become one contact sheet (a file whose
name contains `contact` or `sheet`, fitted in 1568 px) and at most 8 other images at 540 × 960
JPEG, attached to the first message; text files (subtitles, JSON) are inlined; all are also copied
into the run's empty working directory for the Read tool.

## Roles

`ideator`, `strategist`, `brief_writer`, `critic`, `seo`, `translator`, `analyst`, `learner`. Each
has a system prompt (`src/brain/prompts/_channel.md` + `<role>.md`), an input model
(`src/brain/roles.py`, lenient; `airtime/contracts/role-inputs.md` says what control sends) and an
output JSON Schema (`src/brain/schemas.py`, contract F made stricter). Missing `now`, `markets`,
`rubric` and `languages` are filled from the config.

## How a run works

`claude -p` in an empty temp dir, with the input as one stream-json user message:

```
claude -p --output-format stream-json --input-format stream-json --verbose
  --model <model> --effort <effort> --max-turns <n> --json-schema '<role schema>'
  --tools <role tools | ""> --allowedTools <role tools> --permission-mode dontAsk
  --setting-sources "" --strict-mcp-config --disable-slash-commands
  --exclude-dynamic-system-prompt-sections --no-session-persistence
  --append-system-prompt-file $AIRTIME_DATA_DIR/brain/prompts/<role>.md
```

Never `--bare` (it would not use the subscription). The child environment drops `ANTHROPIC_*`,
`CLAUDECODE`, `CLAUDE_CODE_*`, `CLAUDE_AGENT_*`, `CLAUDE_CONFIG_DIR`, `CLAUDE_PID` and
`CLAUDE_EFFORT`, then sets `CLAUDE_CONFIG_DIR` for any account but `~/.claude`.

The structured output (`result.structured_output`) is validated against the role's schema and its
extra checks (every language translated, every rubric dimension scored, …); a failure gets one
repair attempt. Every attempt's stream is saved, without e-mails or image data, under
`$AIRTIME_DATA_DIR/brain/runs/<run_id>/`; token usage goes to the ledger in `brain/brain.db`.

## Accounts

Every `~/.claude*` folder matching `discover` in `claude.yaml` that holds a login is an account
(`~/.claude` is `main`, `~/.claude-third` is `third`), found again at every status refresh, so an
account signed in later is used without a restart. Explicit `accounts` entries override a
discovered folder (to disable it or fix its order). Status comes from `claude auth status`, kept
for `status_ttl_s`; only `loggedIn`, `subscriptionType` and `orgName` are kept, never the e-mail.

Each run takes a signed-in account that is not cooling down (`least_used`: fewest tokens in the
last 5 hours; `ordered`: the first). A usage limit (`You've hit your 5-hour limit · resets 4:30am
(Asia/Kolkata)`, `Claude AI usage limit reached|<epoch>`, a rejected `rate_limit_event`, 429) cools
the account down until the reset time (or `cooldown_default_min`) and the run moves to the next
account; a sign-in failure marks the account signed out until its next status check.
engine-bridge leases an account for each engine session and releases it with the outcome and usage.
