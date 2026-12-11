# Production Report — “The textbook answer for how planes fly is wrong”

All figures in the numbered sections were measured on the delivered file by `engine/validate.py`; none are targets or estimates.

## 1. Deliverable

`how_planes_fly_vertical.mp4` — 44.6 MB, 55.00 s (0:55.0).

| Requirement | Measured | Result |
|---|---|---|
| 1080 × 1920, 9:16 portrait | 1080 × 1920, 9:16 | PASS |
| 30 fps or higher | 30 fps constant, 1650 frames | PASS |
| H.264 video | H264 High @ L4.2, yuv420p, bt709/bt709/bt709 tv, 6.21 Mbps | PASS |
| AAC audio | AAC-LC, 48 kHz, 2 ch, 268 kbps | PASS |
| MP4 container | MP4 (ISO BMFF), index at the front for streaming: yes | PASS |
| 75 s maximum | 55.00 s | PASS |
| Plays without error | full decode, 0 errors | PASS |
| No black frames | 0 black segments detected | PASS |
| Audio and picture in sync | narration lag inside the MP4: 0 ms | PASS |
| Complete, intelligible narration | 166 words; speech recognition on the final mix: 2.41 % word error (4 of 166 tokens once numbers are spelled out) | PASS |
| Burned-in captions | 54 phrases, 1–5 words each, within x [141, 939], y [1185, 1345] | PASS |

## 2. How it was made

| Stage | Method |
|---|---|
| Narration | 166 words, recorded with Kokoro-82M (Apache-2.0 neural TTS, voice `af_heart`, speed 1.12) running locally. |
| Word timing | Read from the voice model’s own phoneme durations: every word boundary is exact to one 25 ms model frame. |
| Pictures | 9 scenes of real photographs, film and 3D, composed on an HTML Canvas (3D by three.js); every frame is a pure function of time and of the narration’s word timings. |
| Rendering | Headless Chromium, 1080 × 1920 native, 1650 frames, each leaving the page as a JPEG (q 0.97). |
| Look | `wind-tunnel-dark`: one colour grade for every picture; the reasoning behind it and the story is in docs/creative_brief.md. |
| Music | Original, synthesised at 87 BPM (synth kit), arranged per chapter from the moods in video.json, ending on a held major chord. |
| Sound design | 38 synthesised cues, emitted by the animation code at the same cue times as the visuals. |
| Mix | Voice lightly compressed and peak-controlled; bed ducked under speech; mastered to −14 LUFS with a look-ahead limiter. |
| Encode | FFmpeg libx264 (CRF, preset slow), BT.709 limited range, 2 s keyframe interval; AAC-LC 256 kbps. |

Versions: ffmpeg version 6.1.1-3ubuntu5 · Node v22.23.5 · Python 3.13.18

## 3. Audio

| Measure | Value |
|---|---|
| Integrated loudness | -14.0 LUFS (target −14) |
| True peak | -3.7 dBTP |
| Loudness range | 2.3 LU |
| Voice above music + effects while speaking | 20.7 dB |
| Music level in pauses vs. under speech | +3.4 dB (ducking) |
| Limiter gain reduction at mastering | 0.0 dB |
| Speaking pace | 213 wpm while speaking; 182 wpm including pauses |

Pacing per beat (`lockstep pacing`): the time each beat has on screen, how fast it is spoken and how long the voice is silent in it (held, pauses of 0.6 s or more).

```
  beat             from      to  length  words   wpm   held  speed
  hook             0.24    7.53    7.3s     22   194   0.0s  1.12
  myth             7.53   13.35    5.8s     22   250   0.0s  1.12
  race            13.35   17.96    4.6s     12   213   1.2s  1.12
  numbers         17.96   25.59    7.6s     24   206   0.6s  1.12
  turning         25.59   31.28    5.7s     17   211   0.9s  1.04
  pressure        31.28   37.96    6.7s     16   171   1.1s  1.04
  faster          37.96   43.12    5.2s     15   198   0.6s  1.04
  push            43.12   51.69    8.6s     26   200   0.8s  1.12
  loop            51.69   55.01    3.3s     12   234   0.0s  1.12
  length: the beat's time on screen. held: the voice silent for 0.6 s or more. wpm: while speaking.
```

The narration was transcribed back by an independent recogniser (Whisper small.en) on the clean voice track and on the finished mix: 2.41 % and 2.41 % word error. Differences on the final mix: twenty -> two thousand; an -> ∅, ∅ -> hundred.

## 4. Caption synchronisation

- Caption timing comes from the voice model’s own phoneme durations, not from word counts.
- Cross-check against a second, unrelated model (Zipformer transducer): 159 of 166 words matched; after removing that recogniser’s constant 105 ms emission delay, the mean deviation is 82 ms and 95 % of words are within 196 ms.
- 54 burned-in phrases (2 on two lines), shortest on screen 0.45 s; `dist/subtitles.srt` carries the same text as reading-length cues.

## 5. Mobile viewing

- Layout (1080 × 1920): every shot fills the frame; essential text stays within y 270–1470 and clear of the right-hand buttons; captions y 1185–1345.
- Captions: Inter Display 800, 72 px, highlight mode `color`, widest phrase 797 px.
- `dist/mobile_preview_reels_style.jpg` and `dist/mobile_preview_shorts_style.jpg` show frames at phone size under generic interface overlays. The overlays are approximations built from third-party measurements (neither platform publishes fixed pixel values), drawn conservatively.

## 6. Motion and encode fidelity

FFmpeg’s freeze detector (0.15 % mean change, 0.4 s) reports 5 short holds: 7.0–7.5 s, 16.9–17.4 s, 17.5–17.9 s, 20.0–20.8 s, 30.8–31.2 s.

Encode fidelity against the rendered frames: SSIM 0.9948, PSNR 50.0 dB.

## Technical accuracy review

| On screen / spoken | Status |
|---|---|
| “almost four centimetres” / 3.8 cm a year | Eos and JPL (docs/sources.md): 3.8 and 3.7 cm |
| “pushed by the tides it raises on Earth” | NASA tides page; a simplification of the angular-momentum exchange |
| Apollo mirrors, lasers still fired at them | NASA GSFC; Eos |

## Defects found during QA and fixed

| Found | Cause | Fix |
|---|---|---|
| | | |

## Creative self-assessment

_What works, what is weakest, what a second pass would change._

## What was not verified

_Playback inside the platform apps; loudness on real devices._

## Rebuild

From the repository root: `bin/lockstep voice how-planes-fly` then `bin/lockstep build how-planes-fly` (see the repository README for setup).
