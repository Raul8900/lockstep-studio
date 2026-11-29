#!/usr/bin/env bash
# chrome-airtime.sh — start the Airtime Chrome: a copy of the owner's "Lockstep-Studio" profile in
# its own user-data-dir, with the DevTools protocol on 127.0.0.1 only (Chrome ≥ 136 ignores
# --remote-debugging-port on the default user-data-dir, hence the copy).
#
#   chrome-airtime.sh            seed the copy once, start Chrome detached, wait for CDP
#   chrome-airtime.sh --reseed   copy the profile again (the Airtime Chrome must be closed)
#   chrome-airtime.sh --dry-run  print what it would copy and start; change nothing
#
# Reads only `Local State` (to find the profile folder by its name) and that profile folder in the
# owner's Chrome folder. If YouTube is not signed in afterwards, sign in by hand once in the window.
#
# Environment: CHROME_PROFILE_NAME (Lockstep-Studio), CHROME_SOURCE_DIR (~/.config/google-chrome),
# AIRTIME_CHROME_USER_DATA_DIR (~/.config/airtime-chrome), CHROME_CDP_PORT (9222),
# CHROME_BIN (google-chrome), CHROME_START_URL (https://studio.youtube.com).
#
# Chrome runs as its own systemd --user unit (airtime-chrome-<port>) when systemd is there, so it
# outlives the terminal or agent that started it; stop it with
# `systemctl --user stop airtime-chrome-9222` or by closing the window.
set -euo pipefail

PROFILE_NAME=${CHROME_PROFILE_NAME:-Lockstep-Studio}
SOURCE_DIR=${CHROME_SOURCE_DIR:-$HOME/.config/google-chrome}
DEST_DIR=${AIRTIME_CHROME_USER_DATA_DIR:-$HOME/.config/airtime-chrome}
PORT=${CHROME_CDP_PORT:-9222}
CHROME_BIN=${CHROME_BIN:-google-chrome}
START_URL=${CHROME_START_URL:-https://studio.youtube.com}
ADDRESS=127.0.0.1 # never 0.0.0.0: this port controls a signed-in browser
EXCLUDES=(Cache "Code Cache" GPUCache "Service Worker/CacheStorage" DawnCache DawnGraphiteCache
  DawnWebGPUCache GrShaderCache ShaderCache "Singleton*" LOCK lockfile "*.lock")

DRY_RUN=0 RESEED=0
for arg in "$@"; do
  case $arg in
    --dry-run) DRY_RUN=1 ;;
    --reseed) RESEED=1 ;;
    -h | --help) sed -n '2,16p' "$0" | sed 's/^# \{0,1\}//'; exit 0 ;;
    *) echo "unknown option: $arg (see --help)" >&2; exit 2 ;;
  esac
done

say() { printf '%s\n' "$*"; }
die() { printf 'chrome-airtime: %s\n' "$*" >&2; exit 1; }

[[ $PORT =~ ^[0-9]+$ ]] || die "CHROME_CDP_PORT must be a number, not '$PORT'"
CDP="http://$ADDRESS:$PORT"
answering() { curl -fsS -m 2 "$CDP/json/version" >/dev/null 2>&1; }

profile_dir() { # the folder of the profile whose display name is $PROFILE_NAME
  local state="$SOURCE_DIR/Local State"
  [[ -f $state ]] || die "no Chrome 'Local State' at $state (set CHROME_SOURCE_DIR)"
  python3 - "$state" "$PROFILE_NAME" <<'PY'
import json, sys
cache = json.load(open(sys.argv[1], encoding="utf-8")).get("profile", {}).get("info_cache", {})
hits = [folder for folder, info in cache.items() if info.get("name") == sys.argv[2]]
if len(hits) != 1:
    names = ", ".join(sorted(repr(i.get("name")) for i in cache.values()))
    sys.exit(f"{len(hits)} Chrome profiles are named {sys.argv[2]!r} (profiles: {names})")
print(hits[0])
PY
}

rsync_args() {
  local args=(-a --delete) x
  for x in "${EXCLUDES[@]}"; do args+=(--exclude "$x"); done
  printf '%s\n' "${args[@]}"
}

minimal_local_state() {
  python3 - "$PROFILE_NAME" <<'PY'
import json, sys
print(json.dumps({"profile": {"info_cache": {"Default": {"name": sys.argv[1]}}, "last_used": "Default",
                              "last_active_profiles": ["Default"]}}))
PY
}

chrome_cmd=("$CHROME_BIN" "--user-data-dir=$DEST_DIR" --profile-directory=Default
  "--remote-debugging-port=$PORT" "--remote-debugging-address=$ADDRESS"
  --no-first-run --no-default-browser-check "$START_URL")

seed_needed=0
if ((RESEED)) || [[ ! -d $DEST_DIR/Default ]]; then seed_needed=1; fi

if ((DRY_RUN)); then
  say "profile name:  $PROFILE_NAME"
  if ((seed_needed)); then
    folder=$(profile_dir)
    src="$SOURCE_DIR/$folder/"
    mapfile -t args < <(rsync_args)
    say "would copy:    $src → $DEST_DIR/Default/"
    say "excluding:     ${EXCLUDES[*]}"
    rsync -n --stats "${args[@]}" "$src" "$DEST_DIR/Default/" 2>/dev/null |
      grep -E '^(Number of files|Total file size)' | sed 's/^/               /' || true
    say "would write:   $DEST_DIR/Local State (only the one profile)"
  else
    say "profile copy:  $DEST_DIR/Default exists (no copy; --reseed copies it again)"
  fi
  if answering; then
    say "would start:   nothing, Chrome already answers on $CDP"
  else
    say "would start:   ${chrome_cmd[*]}"
    say "then wait for: $CDP/json/version"
  fi
  exit 0
fi

command -v rsync >/dev/null || die "rsync is not installed"
command -v curl >/dev/null || die "curl is not installed"

if ((seed_needed)); then
  if answering; then die "Chrome is running on $CDP: close it before --reseed"; fi
  folder=$(profile_dir)
  mapfile -t args < <(rsync_args)
  say "copying profile '$PROFILE_NAME' ($folder) to $DEST_DIR/Default (close your Chrome first for a clean copy)"
  mkdir -p "$DEST_DIR/Default"
  chmod 700 "$DEST_DIR"
  rsync "${args[@]}" "$SOURCE_DIR/$folder/" "$DEST_DIR/Default/"
  minimal_local_state >"$DEST_DIR/Local State"
fi

if answering; then
  say "Chrome already answers on $CDP"
  exit 0
fi
command -v "$CHROME_BIN" >/dev/null || die "$CHROME_BIN not found (set CHROME_BIN)"
log="$DEST_DIR/chrome-airtime.log"
say "starting Chrome on $CDP (log: $log)"
unit="airtime-chrome-$PORT"
if command -v systemd-run >/dev/null && systemctl --user show-environment >/dev/null 2>&1; then
  # A unit of its own: a Chrome started from a terminal or an agent's shell would otherwise die with
  # that shell's process group (or its cgroup, when the agent restarts).
  envs=()
  for v in DISPLAY WAYLAND_DISPLAY XAUTHORITY XDG_RUNTIME_DIR DBUS_SESSION_BUS_ADDRESS XDG_SESSION_TYPE \
    XDG_CURRENT_DESKTOP XDG_DATA_DIRS LANG; do
    if [[ -n ${!v:-} ]]; then envs+=("--setenv=$v=${!v}"); fi
  done
  systemctl --user stop "$unit" >/dev/null 2>&1 || true
  systemctl --user reset-failed "$unit" >/dev/null 2>&1 || true
  chrome_cmd[0]=$(command -v "${chrome_cmd[0]}")
  systemd-run --user --quiet --collect --unit="$unit" --description="Airtime Chrome (CDP $CDP)" \
    "${envs[@]}" --property=StandardOutput="append:$log" --property=StandardError="append:$log" \
    -- "${chrome_cmd[@]}"
else
  nohup "${chrome_cmd[@]}" >"$log" 2>&1 </dev/null &
  disown || true
fi
for _ in $(seq 60); do
  if answering; then
    say "ready: $(curl -fsS -m 2 "$CDP/json/version" | python3 -c 'import json,sys; print(json.load(sys.stdin).get("Browser",""))')"
    say "if YouTube Studio shows a sign-in page, sign in by hand once in that window"
    exit 0
  fi
  sleep 0.5
done
die "Chrome did not answer on $CDP within 30 s (see $log)"
