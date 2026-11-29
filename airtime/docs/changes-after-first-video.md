# Changes after the first real video (29 Nov 2026)

What the first end-to-end run, Super El Niño (https://youtube.com/shorts/34nzt7nxMH8), showed
still needs to change, most important first.

## 1. Speed and Claude usage (the biggest problem)

| Change | Why | Effort |
|---|---|---|
| Give Airtime its own Claude account, one the engine thread and day-to-day work don't use | Shared accounts ran out every ~30 min; revision 1 lost 4 sessions and ~45 min waiting | you: sign in once |
| Engine session at `high`, not `max` (`ENGINE_EFFORT`) | A cut took ~2 h at max; high should take far less (to measure) | small, written |
| Revisions change only what the critic asked: no new research, no re-recording, one final build | Revision 1 re-checked sources nobody questioned | small, written |
| Each engine session keeps `.airtime/progress.md` | After a limit the next session re-read the whole project | small, written |
| Low effort for ideator and strategist too, max kept for brief_writer and critic | 10–13 min each for ranking topics | config line |
| 1 revision round instead of 2 (`max_rounds: 1`) | Each round costs 1–3 h; cut 0 scored 84 and was published anyway | your call |

The engine fixes in that table are written in engine-bridge but not tested or committed; they apply
when it next restarts.

## 2. YouTube upload (Studio automation was never calibrated)

| Change | Status |
|---|---|
| Video given to Chrome by path (Playwright refused 80 MB) | fixed |
| Caption certification is optional | fixed |
| Dropdown options match Studio's wording ("Science and technology") | fixed |
| A failed upload's draft is finished through "Edit draft" and the upload dialog | fixed, not yet seen end to end |
| Publish button, the Shorts thumbnail and translations/captions still untested on real Studio | **run `airtime calibrate` once**, then fix what it reports |
| Before uploading, check the description (YouTube showed it with a red error border) and strip `<` `>` | to do |
| The publish kit's category should use Studio's own wording ("Science and technology") | to do |
| Upload retries should only re-run the step that failed, not the whole form | to do |

## 3. The video itself

| Change | Why |
|---|---|
| Hold the target length: it ran 57 s against a 45 s brief | Shorter Shorts keep more of their viewers |
| Job slugs keep letters like ñ (`el-nino`, not `el-ni-o`) | fixed |
| The critic's lowest scores were retention 79 and visuals 79: tell brief_writer which beats need held moments | Cut 0 scored 84.2 |

## 4. Operations

| Change | Why |
|---|---|
| A **Stop revising, publish this cut** button in the dashboard | I had to edit the database to publish cut 0 |
| "Publish now" (clear the schedule) in the final-kit editor | `schedule_at: null` was ignored |
| A brain restart must not drop a production into needs_attention | Restarting brain left the finalize step stuck until a manual Retry |
| Show live tokens and turns for the engine session | written; shows after the next engine-bridge restart |
| Airtime Chrome runs as its own service, so it survives restarts | fixed |

## Recommended next step

Give Airtime its own Claude account, run `airtime calibrate`, test and apply the engine fixes in
section 1, then produce the second video and compare its time and score with this one.
