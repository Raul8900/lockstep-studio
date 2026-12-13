# Production Report — “Each Golden Gate Bridge cable is 27,572 wires”

All figures in the numbered sections were measured on the delivered file by `engine/validate.py`; none are targets or estimates.

## 1. Deliverable

`golden_gate_cables_vertical.mp4` — 108.4 MB, 61.53 s (1:01.5).

| Requirement | Measured | Result |
|---|---|---|
| 1080 × 1920, 9:16 portrait | 1080 × 1920, 9:16 | PASS |
| 30 fps or higher | 30 fps constant, 1846 frames | PASS |
| H.264 video | H264 High @ L4.2, yuv420p, bt709/bt709/bt709 tv, 13.81 Mbps | PASS |
| AAC audio | AAC-LC, 48 kHz, 2 ch, 269 kbps | PASS |
| MP4 container | MP4 (ISO BMFF), index at the front for streaming: yes | PASS |
| 70 s maximum | 61.53 s | PASS |
| Plays without error | full decode, 0 errors | PASS |
| No black frames | 0 black segments detected | PASS |
| Audio and picture in sync | narration lag inside the MP4: 0 ms | PASS |
| Complete, intelligible narration | 178 words; speech recognition on the final mix: 0.0 % word error (0 of 193 tokens once numbers are spelled out) | PASS |
| Burned-in captions | 50 phrases, 1–6 words each, within x [143, 937], y [1185, 1345] | PASS |

## 2. How it was made

| Stage | Method |
|---|---|
| Narration | 178 words, recorded with Kokoro-82M (Apache-2.0 neural TTS, voice `af_heart`, speed 1.15) running locally. |
| Word timing | Read from the voice model’s own phoneme durations: every word boundary is exact to one 25 ms model frame. |
| Pictures | 8 scenes of real photographs, film and 3D, composed on an HTML Canvas (3D by three.js); every frame is a pure function of time and of the narration’s word timings. |
| Rendering | Headless Chromium, 1080 × 1920 native, 1846 frames, each leaving the page as a JPEG (q 0.97). |
| Look | `golden-gate-1936`: one colour grade for every picture; the reasoning behind it and the story is in docs/creative_brief.md. |
| Music | Original, synthesised at 100 BPM (synth kit), arranged per chapter from the moods in video.json, ending on a held major chord. |
| Sound design | 33 synthesised cues, emitted by the animation code at the same cue times as the visuals. |
| Mix | Voice lightly compressed and peak-controlled; bed ducked under speech; mastered to −14 LUFS with a look-ahead limiter. |
| Encode | FFmpeg libx264 (CRF, preset slow), BT.709 limited range, 2 s keyframe interval; AAC-LC 256 kbps. |

Versions: ffmpeg version 6.1.1-3ubuntu5 · Node v22.23.5 · Python 3.13.18

## 3. Audio

| Measure | Value |
|---|---|
| Integrated loudness | -14.0 LUFS (target −14) |
| True peak | -3.1 dBTP |
| Loudness range | 2.5 LU |
| Voice above music + effects while speaking | 17.0 dB |
| Music level in pauses vs. under speech | +4.5 dB (ducking) |
| Limiter gain reduction at mastering | 0.0 dB |
| Speaking pace | 200 wpm while speaking; 174 wpm including pauses |

Pacing per beat (`lockstep pacing`): the time each beat has on screen, how fast it is spoken and how long the voice is silent in it (held, pauses of 0.6 s or more).

```
  beat             from      to  length  words   wpm   held  speed
  hook             0.25    8.70    8.4s     17   128   0.0s  1.15
  problem          8.70   14.70    6.0s     20   220   0.0s  1.15
  wire            14.70   28.60   13.9s     46   205   0.0s  1.10
  shoe            28.60   37.77    9.2s     29   226   1.0s  1.05
  wheels          37.77   45.37    7.6s     23   195   0.0s  1.15
  strands         45.37   53.71    8.3s     17   146   1.4s  1.05
  payoff          53.71   59.32    5.6s     19   245   1.0s  1.15
  loop            59.32   61.53    2.2s      7   213   0.0s  1.15
  length: the beat's time on screen. held: the voice silent for 0.6 s or more. wpm: while speaking.
```

The narration was transcribed back by an independent recogniser (Whisper small.en) on the clean voice track and on the finished mix: 0.0 % and 0.0 % word error. Differences on the final mix: none.

## 4. Caption synchronisation

- Caption timing comes from the voice model’s own phoneme durations, not from word counts.
- Cross-check against a second, unrelated model (Zipformer transducer): 170 of 178 words matched; after removing that recogniser’s constant 110 ms emission delay, the mean deviation is 77 ms and 95 % of words are within 190 ms.
- 50 burned-in phrases (16 on two lines), shortest on screen 0.33 s; `dist/subtitles.srt` carries the same text as reading-length cues.

## 5. Mobile viewing

- Layout (1080 × 1920): every shot fills the frame; essential text stays within y 270–1470 and clear of the right-hand buttons; captions y 1185–1345.
- Captions: Poppins 800, 72 px, highlight mode `color`, widest phrase 793 px.
- `dist/mobile_preview_reels_style.jpg` and `dist/mobile_preview_shorts_style.jpg` show frames at phone size under generic interface overlays. The overlays are approximations built from third-party measurements (neither platform publishes fixed pixel values), drawn conservatively.

## 6. Motion and encode fidelity

FFmpeg’s freeze detector (0.15 % mean change, 0.4 s) reports no holds anywhere in the video.

Encode fidelity against the rendered frames: SSIM 0.9856, PSNR 46.3 dB.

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

From the repository root: `bin/lockstep voice golden-gate-cables` then `bin/lockstep build golden-gate-cables` (see the repository README for setup).
