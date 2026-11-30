# Production Report — “The Ball That Holds Up Taipei 101”

All figures in the numbered sections were measured on the delivered file by `engine/validate.py`; none are targets or estimates.

## 1. Deliverable

`taipei_101_damper_vertical.mp4` — 84.9 MB, 46.83 s (0:46.8).

| Requirement | Measured | Result |
|---|---|---|
| 1080 × 1920, 9:16 portrait | 1080 × 1920, 9:16 | PASS |
| 30 fps or higher | 30 fps constant, 1405 frames | PASS |
| H.264 video | H264 High @ L4.2, yuv420p, bt709/bt709/bt709 tv, 14.22 Mbps | PASS |
| AAC audio | AAC-LC, 48 kHz, 2 ch, 268 kbps | PASS |
| MP4 container | MP4 (ISO BMFF), index at the front for streaming: yes | PASS |
| 60 s maximum | 46.83 s | PASS |
| Plays without error | full decode, 0 errors | PASS |
| No black frames | 0 black segments detected | PASS |
| Audio and picture in sync | narration lag inside the MP4: 0 ms | PASS |
| Complete narration | 112 words; speech-recognition check not run (speech-recognition models not installed (scripts/setup.sh --with-asr)) | not measured |
| Burned-in captions | 40 phrases, 1–5 words each, within x [148, 932], y [1185, 1345] | PASS |

## 2. How it was made

| Stage | Method |
|---|---|
| Narration | 112 words, recorded with Kokoro-82M (Apache-2.0 neural TTS, voice `af_heart`, speed 1.10) running locally. |
| Word timing | Read from the voice model’s own phoneme durations: every word boundary is exact to one 25 ms model frame. |
| Pictures | 7 scenes of real photographs, film and 3D, composed on an HTML Canvas (3D by three.js); every frame is a pure function of time and of the narration’s word timings. |
| Rendering | Headless Chromium, 1080 × 1920 native, 1405 frames, each leaving the page as a JPEG (q 0.97). |
| Look | `typhoon-gold`: one colour grade for every picture; the reasoning behind it and the story is in docs/creative_brief.md. |
| Music | Original, synthesised at 93 BPM (synth kit), arranged per chapter from the moods in video.json, ending on a held major chord. |
| Sound design | 30 synthesised cues, emitted by the animation code at the same cue times as the visuals. |
| Media | 1 picture(s), clip(s) and model(s) from free sources: CC BY 4.0: damper-real. Every source, author and licence is in media/credits.json; the credit lines for the description are in docs/credits.md. |
| Mix | Voice lightly compressed and peak-controlled; bed ducked under speech; mastered to −14 LUFS with a look-ahead limiter. |
| Encode | FFmpeg libx264 (CRF, preset slow), BT.709 limited range, 2 s keyframe interval; AAC-LC 256 kbps. |

Versions: ffmpeg version 6.1.1-3ubuntu5 · Node v22.23.5 · Python 3.13.18

## 3. Audio

| Measure | Value |
|---|---|
| Integrated loudness | -14.0 LUFS (target −14) |
| True peak | -2.6 dBTP |
| Loudness range | 3.5 LU |
| Voice above music + effects while speaking | 16.7 dB |
| Music level in pauses vs. under speech | +6.5 dB (ducking) |
| Limiter gain reduction at mastering | 0.0 dB |
| Speaking pace | 186 wpm while speaking; 144 wpm including pauses |

Pacing per beat (`lockstep pacing`): the time each beat has on screen, how fast it is spoken and how long the voice is silent in it (held, pauses of 0.6 s or more).

```
  beat             from      to  length  words   wpm   held  speed
  hook             0.33    7.85    7.5s     17   148   0.6s  1.10
  ball             7.85   13.89    6.0s     16   182   0.8s  1.10
  real            13.89   18.30    4.4s      7   207   2.4s  1.10
  sway            18.30   24.63    6.3s     13   143   0.9s  1.10
  mechanism       24.63   35.36   10.7s     30   206   2.0s  1.00
  oil             35.36   40.55    5.2s     13   188   1.0s  1.10
  payoff          40.55   46.82    6.3s     16   225   1.8s  1.10
  length: the beat's time on screen. held: the voice silent for 0.6 s or more. wpm: while speaking.
```

## 4. Caption synchronisation

- Caption timing comes from the voice model’s own phoneme durations, not from word counts.
- 40 burned-in phrases (0 on two lines), shortest on screen 0.4 s; `dist/subtitles.srt` carries the same text as reading-length cues.

## 5. Mobile viewing

- Layout (1080 × 1920): every shot fills the frame; essential text stays within y 270–1470 and clear of the right-hand buttons; captions y 1185–1345.
- Captions: Inter Display 800, 72 px, highlight mode `color`, widest phrase 785 px.
- `dist/mobile_preview_reels_style.jpg` and `dist/mobile_preview_shorts_style.jpg` show frames at phone size under generic interface overlays. The overlays are approximations built from third-party measurements (neither platform publishes fixed pixel values), drawn conservatively.

## 6. Motion and encode fidelity

FFmpeg’s freeze detector (0.15 % mean change, 0.4 s) reports no holds anywhere in the video.

Encode fidelity against the rendered frames: SSIM 0.9861, PSNR 46.8 dB.

Credit lines the licences require are in docs/credits.md: paste them into the video's description.

## Technical accuracy review

| On screen / spoken | Status |
|---|---|
| Typhoon Soudelor, 2015; the ball swung a full metre ("1 m") | CTBUH, Focus Taiwan, Guinness (docs/sources.md, 1): 100 cm on 8 August 2015 |
| "660 tonnes" | Guinness, CTBUH, Taiwan News (2) |
| Hangs on steel cables near the top | Guinness (92nd to 87th floor), Cambridge (eight cables) (3) |
| The real one, painted gold (photograph) | Wpcpey, CC BY 4.0, November 2019; Cambridge (4) |
| Pendulum tuned to the sway; swings against the tower, pulls it back | Taiwan News; the definition of a tuned mass damper (6) |
| Pistons push oil through tiny holes, motion into heat | Cambridge, Bhadeshia (7) |
| "Up to 40 percent" less sway | CTBUH, Taiwan News (8) |
| The tower's lean and the "no damper" tower | Exaggerated many times so the motion reads; the real top moves well under a metre. A drawing, not a measurement |
| The piston cross-section | A schematic of how a hydraulic damper works, not the real part's drawing |

## Defects found during QA and fixed

| Found | Cause | Fix |
|---|---|---|
| Lint: sound 'shutter' does not exist | Wrong sound name | 'flip' |
| "world3d() called after loading" | World built inside the draw function | Built in each scene's setup |
| Facade windows read as noise | One lit/unlit coin toss per window bay | Lit windows grouped in runs per floor, fewer and dimmer |
| Tower lean invisible in the mechanism beat; TOWER arrow off screen | Close camera at the ball; arrow pinned to the crown, above the frame | Camera pulled back to the top of the tower, lean raised, arrows pinned to screen rows |
| Oil beat unreadable (cut-open 3D piston lost among the others) | Small part, oriented away from the camera | A drawn cross-section panel over the 3D pistons |
| "No damper" ghost tower drawn on top of the real one | Same position | Ghost stands beside the tower, labels under each |
| "1 m" measure hidden behind the number; STEEL CABLES and PENDULUM pointers off target or off screen | Overlay positions | Number moved up, camera closer, pointers re-aimed |

## Creative self-assessment

The storm hook and the loop back into "Typhoon Soudelor hit Taiwan in 2015" are the strongest parts: the first sentence states a dated event and the last line runs straight into it. The weakest part is the mechanism beat: the idea (tower one way, ball the other) depends on watching two motions at once, and the arrows carry more of it than the picture does. A second pass would build a side-on cutaway of the whole upper tower for that beat, and model the real damper's viewing floors more closely.

## What was not verified

The pronunciation of "Soudelor" (no speech-recognition check was available in this build); playback inside the platform apps; loudness on real devices.

## Rebuild

From the repository root: `bin/lockstep voice taipei-101-damper` then `bin/lockstep build taipei-101-damper` (see the repository README for setup).
