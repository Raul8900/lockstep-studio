# Production Report — “He Cut His Own Elevator Rope in 1854”

All figures in the numbered sections were measured on the delivered file by `engine/validate.py`; none are targets or estimates.

## 1. Deliverable

`otis_elevator_1854_vertical.mp4` — 84.6 MB, 59.23 s (0:59.2).

| Requirement | Measured | Result |
|---|---|---|
| 1080 × 1920, 9:16 portrait | 1080 × 1920, 9:16 | PASS |
| 30 fps or higher | 30 fps constant, 1777 frames | PASS |
| H.264 video | H264 High @ L4.2, yuv420p, bt709/bt709/bt709 tv, 11.15 Mbps | PASS |
| AAC audio | AAC-LC, 48 kHz, 2 ch, 268 kbps | PASS |
| MP4 container | MP4 (ISO BMFF), index at the front for streaming: yes | PASS |
| 60 s maximum | 59.23 s | PASS |
| Plays without error | full decode, 0 errors | PASS |
| No black frames | 0 black segments detected | PASS |
| Audio and picture in sync | narration lag inside the MP4: 0 ms | PASS |
| Complete, intelligible narration | 159 words; speech recognition on the final mix: 0.59 % word error (1 of 170 tokens once numbers are spelled out) | PASS |
| Burned-in captions | 63 phrases, 1–4 words each, within x [149, 931], y [1185, 1345] | PASS |

## 2. How it was made

| Stage | Method |
|---|---|
| Narration | 159 words, recorded with Kokoro-82M (Apache-2.0 neural TTS, voice `af_heart`, speed 1.10) running locally. |
| Word timing | Read from the voice model’s own phoneme durations: every word boundary is exact to one 25 ms model frame. |
| Pictures | 6 scenes of real photographs, film and 3D, composed on an HTML Canvas (3D by three.js); every frame is a pure function of time and of the narration’s word timings. |
| Rendering | Headless Chromium, 1080 × 1920 native, 1777 frames, each leaving the page as a JPEG (q 0.97). |
| Look | `crystal-palace-brass`: one colour grade for every picture; the reasoning behind it and the story is in docs/creative_brief.md. |
| Music | Original, synthesised at per-chapter (auto) BPM (synth kit), arranged per chapter from the moods in video.json, ending on a held major chord. |
| Sound design | 52 synthesised cues, emitted by the animation code at the same cue times as the visuals. |
| Media | 3 picture(s), clip(s) and model(s) from free sources: CC BY 2.0: haughwout; Public domain: otis-portrait, crystal-palace. Every source, author and licence is in media/credits.json; the credit lines for the description are in docs/credits.md. |
| Mix | Voice lightly compressed and peak-controlled; bed ducked under speech; mastered to −14 LUFS with a look-ahead limiter. |
| Encode | FFmpeg libx264 (CRF, preset slow), BT.709 limited range, 2 s keyframe interval; AAC-LC 256 kbps. |

Versions: ffmpeg version 6.1.1-3ubuntu5 · Node v22.23.5 · Python 3.13.18

## 3. Audio

| Measure | Value |
|---|---|
| Integrated loudness | -14.0 LUFS (target −14) |
| True peak | -3.3 dBTP |
| Loudness range | 2.3 LU |
| Voice above music + effects while speaking | 16.9 dB |
| Music level in pauses vs. under speech | +4.0 dB (ducking) |
| Limiter gain reduction at mastering | 0.0 dB |
| Speaking pace | 200 wpm while speaking; 162 wpm including pauses |

Pacing per beat (`lockstep pacing`): the time each beat has on screen, how fast it is spoken and how long the voice is silent in it (held, pauses of 0.6 s or more).

```
  beat             from      to  length  words   wpm   held  speed
  hook             0.31    6.75    6.4s     16   163   0.0s  1.10
  who              6.75   13.98    7.2s     20   180   0.0s  1.15
  stakes          13.98   17.97    4.0s     11   213   0.9s  1.10
  demo            17.97   28.94   11.0s     27   202   3.0s  1.10
  trick           28.94   48.42   19.5s     56   207   3.3s  1.00
  payoff          48.42   59.22   10.8s     29   178   0.8s  1.10
  length: the beat's time on screen. held: the voice silent for 0.6 s or more. wpm: while speaking.
```

The narration was transcribed back by an independent recogniser (Whisper small.en) on the clean voice track and on the finished mix: 0.0 % and 0.59 % word error. Differences on the final mix: rode -> wrote.

## 4. Caption synchronisation

- Caption timing comes from the voice model’s own phoneme durations, not from word counts.
- Cross-check against a second, unrelated model (Zipformer transducer): 151 of 159 words matched; after removing that recogniser’s constant 110 ms emission delay, the mean deviation is 80 ms and 95 % of words are within 190 ms.
- 63 burned-in phrases (0 on two lines), shortest on screen 0.3 s; `dist/subtitles.srt` carries the same text as reading-length cues.

## 5. Mobile viewing

- Layout (1080 × 1920): every shot fills the frame; essential text stays within y 270–1470 and clear of the right-hand buttons; captions y 1185–1345.
- Captions: Inter Display 800, 72 px, highlight mode `color`, widest phrase 782 px.
- `dist/mobile_preview_reels_style.jpg` and `dist/mobile_preview_shorts_style.jpg` show frames at phone size under generic interface overlays. The overlays are approximations built from third-party measurements (neither platform publishes fixed pixel values), drawn conservatively.

## 6. Motion and encode fidelity

FFmpeg’s freeze detector (0.15 % mean change, 0.4 s) reports 2 short holds: 48.0–48.4 s, 54.9–55.3 s.

Encode fidelity against the rendered frames: SSIM 0.9872, PSNR 46.7 dB.

Credit lines the licences require are in docs/credits.md: paste them into the video's description.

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

From the repository root: `bin/lockstep voice otis-elevator-1854` then `bin/lockstep build otis-elevator-1854` (see the repository README for setup).
