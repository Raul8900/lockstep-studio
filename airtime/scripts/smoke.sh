#!/usr/bin/env bash
# smoke.sh — the whole Airtime pipeline end to end in fake mode: research → production → revisions
# → upload to the fake Studio → analytics → diagnosis → learning. No real Claude, YouTube, engine or
# network. Starts the `airtime-fake` stack on a fresh database and data folder, and stops it again
# unless --keep is given.
#   airtime/scripts/airtime smoke [--keep]
set -euo pipefail

ROOT="$(cd "$(dirname "$(readlink -f "${BASH_SOURCE[0]}")")/.." && pwd)"
CLI="$ROOT/scripts/airtime"
KEEP=0
[[ ${1:-} == --keep ]] && KEEP=1
export DOCKER_CONTEXT="${DOCKER_CONTEXT:-default}"

[[ -f $ROOT/.env.fake ]] || "$CLI" init
set -a
# shellcheck disable=SC1091
source "$ROOT/.env.fake"
set +a
API="http://127.0.0.1:${CONTROL_PORT:-8000}/api"
WEB="http://127.0.0.1:${WEB_PORT:-8080}"

step() { printf '\n\033[1m== %s\033[0m\n' "$*"; }
fail() { echo "SMOKE FAILED: $*" >&2; exit 1; }
api() {  # api <METHOD> <path> [json]
  local method=$1 path=$2 body=${3:-}
  if [[ -n $body ]]; then
    curl -fsS -m 120 -X "$method" -H 'content-type: application/json' -d "$body" "$API$path"
  else
    curl -fsS -m 120 -X "$method" "$API$path"
  fi
}
wait_until() {  # wait_until <seconds> <what> <command that succeeds when done>
  local limit=$1 what=$2 deadline=$((SECONDS + $1)); shift 2
  until "$@" >/dev/null 2>&1; do
    ((SECONDS < deadline)) || fail "timed out after ${limit}s waiting for $what"
    sleep 3
  done
}
finish() {
  local status=$?
  if ((KEEP == 0)); then "$CLI" --fake down >/dev/null 2>&1 || true; fi
  ((status == 0)) && echo "SMOKE PASSED" || echo "logs: airtime/scripts/airtime --fake logs <service>"
}
trap finish EXIT

step "fresh fake stack"
"$CLI" --fake down >/dev/null 2>&1 || true
docker volume rm -f airtime-fake_pgdata >/dev/null 2>&1 || true
rm -rf "${AIRTIME_DATA_DIR:?}"
mkdir -p "$AIRTIME_DATA_DIR"
"$CLI" --fake up
curl -fsS -m 10 "$WEB/" >/dev/null || fail "the dashboard does not answer at $WEB"
api GET /status | jq -c '{services: (.services | map_values(.ok))}'

step "research"
api POST /research/run '{}' | jq -c .
opportunities() { api GET '/opportunities' | jq -e 'if type == "array" then . else .items end | length > 0'; }
wait_until 300 "opportunities" opportunities
OPP="$(api GET '/opportunities' | jq -r 'if type == "array" then . else .items end | .[0].opportunity_id // .[0].id')"
echo "opportunity: $OPP"

step "production"
PRD="$(api POST "/opportunities/$OPP/produce" '{}' | jq -r '.production_id // .id')"
[[ $PRD == prd_* ]] || fail "produce did not return a production id: $PRD"
echo "production: $PRD"
state() { api GET "/productions/$PRD" | jq -r '.state'; }
settled() { [[ $(state) =~ ^(awaiting_approval|uploading|scheduled|published|monitoring|done|needs_attention|failed|cancelled)$ ]]; }
wait_until 900 "the production to settle" settled
api GET "/productions/$PRD" | jq -c '{state, attention_reason, chosen_revision,
  revisions: [.revisions[] | {revision, total: .scorecard.total, gates: .scorecard.gates_passed}]}'
[[ $(state) =~ ^(failed|cancelled|needs_attention)$ ]] && fail "production ended in $(state)"

if [[ $(state) == awaiting_approval ]]; then
  step "upload (the owner's one click)"
  api POST "/productions/$PRD/upload" '{}' | jq -c '{state}'
fi
uploaded() { [[ $(state) =~ ^(scheduled|published|monitoring|done)$ ]]; }
wait_until 300 "the upload" uploaded
api GET "/productions/$PRD" | jq -c '{state, upload: {video_id: .upload.video_id, attempts: (.upload.attempts | length)}}'

step "analytics"
api POST /analytics/sync '{"period":"last_28_days"}' | jq -c '{task_id, state}'
videos() { api GET /videos | jq -e 'if type == "array" then . else .items end | length > 0'; }
wait_until 300 "analytics for the video" videos
VID="$(api GET /videos | jq -r 'if type == "array" then . else .items end | .[0].video_id')"
api GET "/videos/$VID" | jq -c '{video_id, views: (.snapshots[-1].metrics.views // .metrics.views // null)}'

step "diagnosis (analyst)"
api POST "/videos/$VID/diagnose" '{}' | jq -c '{task_id, state}'
diagnosed() { api GET "/videos/$VID" | jq -e '.diagnosis != null'; }
wait_until 300 "the diagnosis" diagnosed
api GET "/videos/$VID" | jq -c '.diagnosis | {verdict, primary_cause, retention_drops: (.retention_drops | length)}'

step "learning (learner)"
TASK="$(api POST /learning/run '{"force":true}' | jq -r '.task_id')"
learned() { [[ $(api GET "/tasks/$TASK" | jq -r '.state') =~ ^(succeeded|failed)$ ]]; }
wait_until 300 "the learning run" learned
[[ $(api GET "/tasks/$TASK" | jq -r '.state') == succeeded ]] || fail "learning failed: $(api GET "/tasks/$TASK" | jq -c '.error')"
api GET /learnings | jq -e 'if type == "array" then . else .items end | length > 0' >/dev/null || fail "no learnings after a forced run"
api GET /learnings | jq -c 'if type == "array" then . else .items end | {learnings: length, first: (.[0] | {statement, current_weight, expires_in_days})}'
api GET /calibration | jq -c 'keys'

step "three failed uploads, then the owner uploads by hand"
# Fake youtube fails every attempt whose title carries "[fake-fail-upload]" (fake mode only).
PRD2="$(api POST /productions '{"topic":"Smoke test: an upload that keeps failing"}' | jq -r '.production_id // .id')"
[[ $PRD2 == prd_* ]] || fail "no production id for the upload-failure run: $PRD2"
state2() { api GET "/productions/$PRD2" | jq -r '.state'; }
ready2() { [[ $(state2) =~ ^(awaiting_approval|needs_attention|failed|cancelled)$ ]]; }
wait_until 900 "the second production to be ready" ready2
[[ $(state2) == awaiting_approval ]] || fail "second production ended in $(state2)"
api PUT "/productions/$PRD2/final-kit" '{"title":"Smoke: an upload that keeps failing [fake-fail-upload]"}' >/dev/null
api POST "/productions/$PRD2/upload" '{}' | jq -c '{state}'
gave_up() { [[ $(state2) =~ ^(needs_attention|failed|scheduled|published|monitoring)$ ]]; }
wait_until 600 "three upload attempts" gave_up
api GET "/productions/$PRD2" | jq -c '{state, attention_reason, attempts: [.upload.attempts[] | {n, state, video_id}]}'
[[ $(api GET "/productions/$PRD2" | jq -r '.attention_reason') == upload_failed ]] || fail "expected needs_attention: upload_failed"
api GET "/productions/$PRD2" | jq -e '(.upload.attempts | length) == 3 and ([.upload.attempts[].video_id] | unique | length) == 1' >/dev/null \
  || fail "expected 3 attempts on one video (resume_video_id), not new uploads"
VID2="$(api GET "/productions/$PRD2" | jq -r '.upload.attempts[0].video_id')"
api POST "/productions/$PRD2/mark-uploaded" "{\"video_url\":\"https://youtube.com/shorts/$VID2\"}" | jq -c '{state}'
[[ $(state2) =~ ^(published|monitoring|scheduled)$ ]] || fail "mark-uploaded left the production in $(state2)"
api GET "/productions/$PRD2" | jq -c '{state, upload: {video_id: .upload.video_id, manual: .upload.manual}}'

step "events"
curl -fsS -m 5 -N "$API/events?after=0" 2>/dev/null | head -c 600 || true
echo
