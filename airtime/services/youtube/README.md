# airtime youtube

Uploads videos to YouTube Studio, reads their analytics and searches YouTube, by driving the
owner's own Google Chrome over the DevTools protocol (CDP) with Playwright. No YouTube API and no
AI: every flow is a fixed script whose selectors live in `src/youtube/selectors.yaml`. Studio is
always opened in English (`hl=en`), every step leaves a screenshot and a DOM dump, and anything
unexpected stops the task at `needs_attention` instead of guessing.

Contract H (`airtime/contracts/youtube.schema.json`), on `127.0.0.1:${YOUTUBE_PORT:-8003}`:

| Endpoint | What it does |
|---|---|
| `GET /healthz` | `{status, service, version}` |
| `GET /readyz` | Chrome reachable and the data folder writable (503 otherwise); also reports the YouTube sign-in |
| `GET /v1/session` | `{chrome:{reachable,version}, youtube:{logged_in,channel_id,channel_name}}` (`?fresh=true` skips the 2-minute cache) |
| `POST /v1/uploads` | queue an upload (202); the same `upload_id` again returns its status. `resume_video_id` continues on that video's edit page instead of uploading again |
| `GET /v1/uploads/{id}` | `{upload_id, state, video_id, url, steps:[{name,ok,screenshot,at,detail}], error}` |
| `POST /v1/analytics/sync` | `{period, video_ids?}` → `{sync_id}` |
| `GET /v1/analytics/sync/{id}` | `{sync_id, state, snapshot, steps, error}` |
| `POST /v1/search` | `{query, market, language, filters:{upload_date,type,sort}, max_results}` → a TopicProbe's `results` and `stats`, signed out |
| `POST /v1/calibrate` | optional `{video_path}` → `{calibration_id, ok, steps:[{name,selector,ok,screenshot,detail}]}` |

Errors are `{"error":{"code","message","details"}}`. A stopped flow's `error.code` says why, for
example `not_signed_in`, `selector_not_found` (with the selectors tried), `not_clickable`,
`daily_upload_limit`, `checks_issue`, `monetization_step`, `no_download`, `chrome_unreachable`.

## What the flows do

- **Upload:** Create → Upload videos → file → details (title, description, thumbnail, playlist,
  made for kids) → Show more (altered content, tags, language, caption certification, category) →
  Next until Visibility → public / unlisted / private, or Schedule (date and time in the browser's
  own time zone) → wait for "Checks complete" → Publish/Save/Schedule → then, on the video's
  Subtitles page, a title and description per language and an SRT per language. `dry_run` saves it
  private. Uploads run one at a time, at least `YOUTUBE_UPLOAD_GAP_S` apart, typed at a person's
  pace. Each attempt is one task; control retries (at most 3) with `resume_video_id` once a
  `video_id` is known.
- **Analytics:** Studio's Advanced mode, exported as CSV (per video; per country and traffic source
  for each requested video) plus Studio's own JSON responses for the retention curve, best effort.
  Anything not found is listed in `snapshot.missing`.
- **Search:** youtube.com in a new, isolated (signed-out, incognito-like) browser context; results
  are read from the page's `ytInitialData`.
- **Calibration:** walks every Studio step against the real page and checks each selector, then
  closes the upload dialog before publishing, so only a **private draft** titled "Airtime
  calibration (delete me)" is left; delete it in Studio afterwards.

## Configuration

| Variable | Default | |
|---|---|---|
| `AIRTIME_DATA_DIR` | `~/.local/share/airtime` | screenshots, DOM dumps and downloads under `youtube/{screens,dom,downloads}/<task_id>/`, task records under `youtube/tasks/` (kept `YOUTUBE_KEEP_DAYS`, 30) |
| `AIRTIME_FAKE` | `0` | `1`: no browser or network; realistic, schema-valid results with a card for every screenshot |
| `CHROME_CDP_URL` | `http://127.0.0.1:9222` | the Airtime Chrome's DevTools address |
| `YOUTUBE_PORT`, `AIRTIME_HOST` | `8003`, `127.0.0.1` | |
| `YOUTUBE_PACE` | `1.0` | scales every pause and key delay (0 in tests) |
| `YOUTUBE_UPLOAD_GAP_S` | `90` | the shortest gap between two uploads |
| `YOUTUBE_STEP_TIMEOUT_S` | `20` | how long one selector is waited for |
| `YOUTUBE_UPLOAD_TIMEOUT_S`, `YOUTUBE_CHECKS_TIMEOUT_S` | `1800`, `900` | the file upload, then YouTube's processing and checks |
| `YOUTUBE_SELECTORS` | `$AIRTIME_DATA_DIR/youtube/selectors.yaml` | selector overrides, merged over the built-in file |
| `YOUTUBE_STUDIO_URL`, `YOUTUBE_WEB_URL` | `https://studio.youtube.com`, `https://www.youtube.com` | point both at the mock Studio to try the flows |

**File paths** (`video_path`, `thumbnail_path`, captions) must be absolute paths under
`AIRTIME_DATA_DIR`. The folder is mounted at the same path in the container, so the host Chrome
reads the same path when the file chooser is answered. Downloads land in the same folder for the
same reason: the Playwright driver's temporary folder is `$AIRTIME_DATA_DIR/youtube/tmp`.

## The Airtime Chrome

Chrome ≥ 136 refuses remote debugging on its default user-data-dir, so YouTube runs in a copy of the
owner's **Lockstep-Studio** profile:

```bash
airtime/scripts/airtime chrome            # = services/youtube/scripts/chrome-airtime.sh
scripts/chrome-airtime.sh --dry-run       # print what it would copy and start; change nothing
scripts/chrome-airtime.sh --reseed        # copy the profile again (close the Airtime Chrome first)
```

The script finds the profile folder by its display name (`CHROME_PROFILE_NAME`, default
`Lockstep-Studio`) in `~/.config/google-chrome/Local State`, copies it once with rsync (without
caches and lock files) to `${AIRTIME_CHROME_USER_DATA_DIR:-~/.config/airtime-chrome}/Default`, writes
a minimal `Local State`, and starts `google-chrome` there with `--remote-debugging-port`
(`CHROME_CDP_PORT`, 9222) on **127.0.0.1 only**, then waits for `/json/version`. It reads nothing else
in the owner's Chrome folder. Close your own Chrome before the first copy for a clean copy of the
cookies. If Studio then shows a sign-in page, sign in by hand once in that window; Google may not
accept a copied sign-in, and never signing in from an automated browser is deliberate.

## Calibration

After signing in, run `airtime/scripts/airtime calibrate` (or Settings → Calibrate). It needs a short
MP4: the service makes `$AIRTIME_DATA_DIR/youtube/calibration.mp4` with ffmpeg when ffmpeg is on its
PATH; the container has no ffmpeg, so make it once on the host:

```bash
ffmpeg -f lavfi -i color=c=black:s=1080x1920:d=3 -c:v libx264 -pix_fmt yuv420p \
  "$AIRTIME_DATA_DIR/youtube/calibration.mp4"
```

Each step reports the selector that matched (or the first one tried) and a screenshot. To fix a
failing step, open its screenshot and DOM dump (`youtube/dom/<calibration_id>/NN-<step>.html.gz`),
find the element, and put only the changed keys in `$AIRTIME_DATA_DIR/youtube/selectors.yaml`, for
example:

```yaml
upload:
  create_button: ["#create-icon", "ytcp-button[aria-label='Create']"]
```

then restart the service and calibrate again. Only visible matches count, so hidden copies of an
element (Studio keeps many) are skipped. `selectors.yaml` marks each selector `[seen]` (used by
maintained open-source Studio uploaders) or `[guess]` (not yet checked against the real Studio).

## Development

```bash
uv sync
uv run pytest            # starts Playwright's Chromium with --remote-debugging-port and the mock Studio
uv run airtime-mock-studio --port 18090    # the mock, to try the flows by hand
AIRTIME_FAKE=1 uv run airtime-youtube
```

The tests drive the real flows against the mock Studio (`src/youtube/mockstudio/`): the same
element names and URLs as Studio, closely enough for the selectors, and it records what each flow
did at `GET /__mock/state`. Chromium for the tests: `uv run playwright install chromium` (or
`TEST_CHROME=/path/to/chrome`).
