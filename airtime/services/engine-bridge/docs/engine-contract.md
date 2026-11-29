# What the engine must write (engine-bridge's side of the engine contract)

Today engine-bridge drives the engine through a Claude Code session and builds the Handoff
([schema](../../../contracts/handoff.schema.json)) itself from the files the engine already writes.
When the engine writes these natively (for example from its future job harness,
`docs/architecture/03-architecture.md` §3.8 on the `engine` branch), the bridge keeps working
unchanged and can stop guessing. Paths are relative to `videos/<slug>/`.

## Files the bridge reads today

| File | Used for | What the bridge relies on |
|---|---|---|
| `video.json` | `video.path`, title, limits | `output` (the MP4 is `dist/<output>.mp4`), `title`, `max_seconds` |
| `dist/<output>.mp4` | `video` (ffprobe: duration, size, fps, bytes), keyframes, thumbnails | 1080×1920 H.264 + AAC; rebuilt in this revision (its mtime is after the session started) |
| `dist/<output>_phone.mp4` | `video.phone_path` | made by `bin/lockstep share` |
| `data/validation.json` | `qa` | `file.{duration_s,faststart}`, `video.{width,height,fps,codec}`, `audio.codec`, `decode_errors`, `black_segments[]`, `freeze_segments[]`, `encode_fidelity.ssim_all`, `loudness.{integrated_lufs,true_peak_dbtp}`, `sync.narration_lag_ms_in_mp4`, `final_mix_asr.{wer_percent,errors}`, `captions.x_extent` |
| `data/words.json` | `script.lines`, `script.text`, `words_path` | a list of `{w, t0, t1, beat, take}`; a line is a run of words with the same beat and take |
| `data/takes.json` | `beats` | `beats[] {id, title, t0, t1}` |
| `dist/subtitles.srt` | `captions.srt` | |
| `dist/contact_sheet.jpg` | `frames.contact_sheet` | |
| `media/credits.json` | `media`, `music` | `{key: {file, kind, title, author, licence, page, download}}`; `kind: "music"` is the track |
| `docs/credits.md` | `publish_kit.credits_text` | list items ending in `— *credit required*` |
| `docs/sources.md` | `sources` | a `Claim | Source` table or list items, each with a URL |
| `style.json`, `data/timeline.json` | `style` | `name`, `palette` (role → hex); fonts from `timeline.style.fonts` |
| `components.js` | `components` (fallback) | exported functions and classes |
| `handoff.json` | everything only the author knows | see below |

The QA verdict is the engine's own hard requirements (as in `engine/summary.py`): 1080×1920, 30 fps,
H.264 + AAC, faststart, within `max_seconds`, no decode errors or black frames, sync within 20 ms,
−14 ± 1 LUFS, true peak ≤ −1 dBTP, captions inside x 60–1020, SSIM ≥ 0.98, WER < 3 % (or ≤ 2 errors).
A revision whose MP4 was not rebuilt, whose QA fails, or whose session reported `unfinished` is
handed off with `status: unfinished`.

## The agent's `handoff.json`

Written last in each session (`"revision"` is the revision being made); every key except `status` is
optional, and the bridge fills or overrides the measured facts:

```json
{"schema_version": "1", "slug": "voyager-light-day", "revision": 0, "status": "completed",
 "script": {"title": "Voyager 1 Is Now One Light-Day Away"},
 "beats": [{"id": "hook", "summary": "what the viewer sees and learns"}],
 "components": [{"name": "LightPulse", "kind": "custom", "source": "videos/voyager-light-day/components.js",
                 "used_in": ["hook"]}],
 "publish_kit": {"title_options": ["…"], "description": "…", "tags": ["…"], "hashtags": ["#shorts"],
                 "category": "Science & Technology", "language": "en", "altered_content": false,
                 "thumbnail_candidates": [{"t": 3.2, "why": "the pulse leaving Earth"}],
                 "chapters": [], "pinned_comment": "…"},
 "decisions": [{"question": "Which photograph for the payoff?", "choice": "Pale Blue Dot",
                "alternatives": ["Earthrise"]}],
 "qa": {"issues": ["anything still wrong"], "summary": {"lint_warnings": 0}},
 "notes": "anything Airtime should know"}
```

## What would let the bridge stop inferring

- `handoff.json` written by the engine itself (`bin/lockstep handoff <slug>`), with the measured
  facts above already filled in, `qa.passed` from the engine's verdict, and `lint_warnings` counted.
- An explicit lines file (`data/lines.json`: `{id, beat, text, start_s, end_s}`) instead of grouping
  words by beat and take.
- `docs/sources.md` as data (`data/sources.json`: `[{claim, url}]`).
- A machine-readable decisions log the skill appends to whenever it would have asked the owner.
- A non-zero exit and a one-line reason from `bin/lockstep build` when the verdict fails, so a
  session cannot end believing a failed build passed.
