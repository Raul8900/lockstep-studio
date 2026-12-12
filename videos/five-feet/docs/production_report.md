# Production Report — “Five Feet at a Time”

Stream checks use the encoded MP4. Timing, layout and mix details also use the project timeline, stems and build settings.

## 1. Deliverable

`five_feet.mp4` — 69.5 MB, 41.90 s (0:41.9).

| Requirement | Measured | Result |
|---|---|---|
| 1080 × 1920, 9:16 portrait | 1080 × 1920, 9:16 | PASS |
| 30 fps and expected frames | 30 fps constant, 1257 frames | PASS |
| H.264 video | H264 High @ L4.2, yuv420p, bt709/bt709/bt709 tv, 13.0 Mbps | PASS |
| AAC audio | AAC-LC, 48 kHz, 2 ch, 256 kbps | PASS |
| MP4 container | MP4 (ISO BMFF), index at the front for streaming: yes | PASS |
| 50 s maximum | 41.90 s | PASS |
| Plays without error | full decode, 0 errors | PASS |
| No black frames | 0 black segments detected | PASS |
| Audio and picture in sync | narration lag inside the MP4: 0 ms | PASS |
| Stream ends within 20 ms | audio minus video +0 ms | PASS |
| Speech recognition in final mix | 88 words; speech recognition on the final mix: 0.0 % word error (0 of 93 tokens once numbers are spelled out) | PASS |
| Burned-in captions | 30 phrases, 1–5 words each, within x [196, 884], y [1281, 1439] | PASS |

## 2. How it was made

| Stage | Method |
|---|---|
| Narration | 88 words, recorded with Kokoro-82M (Apache-2.0 neural TTS, voice `am_michael`, speed 1.04) running locally. |
| Word timing | Estimated from model phoneme durations in 25 ms steps, adjusted for trimming and pauses. Audible onsets can vary. |
| Pictures | 7 scenes composed in Chromium with the narration clock. |
| Rendering | Headless Chromium, 1080 × 1920 native, 1257 frames, each leaving the page as a JPEG (q 0.97). |
| Look | `Outer Banks`. See docs/creative_brief.md for the visual direction and story. |
| Music | Original score rendered through FluidSynth. Arrangement in data/music_plan.json. |
| Sound design | 33 synthesised cues registered on the animation timeline. |
| Media | 1 picture(s), clip(s) and model(s) with media records. Licences include Public domain: crossing. Every source, author and licence is in media/credits.json; the credit lines for the description are in docs/credits.md. |
| Mix | Voice lightly compressed and peak-controlled; bed ducked under speech; mastered to −14 LUFS with a look-ahead limiter. |
| Encode | FFmpeg libx264 (CRF 15, preset medium), bt709/bt709/bt709 tv, up to 2 s between keyframes. AAC-LC target 256 kbps. |

Versions: ffmpeg version 9.1-full_build-www.gyan.dev · Node v18.13.0 · Python 3.10.11

## 3. Audio

| Measure | Value |
|---|---|
| Integrated loudness | -14.0 LUFS (target −14) |
| True peak | -2.6 dBTP |
| Loudness range | 2.0 LU |
| Voice above music + effects while speaking | 16.2 dB |
| Music level in pauses vs. under speech | +2.7 dB (including arrangement changes) |
| Limiter gain reduction at mastering | 0.0 dB |
| Speaking pace | 166 wpm while speaking; 126 wpm including pauses |

Pacing per beat (`lockstep pacing`): the time each beat has on screen, how fast it is spoken and how long the voice is silent in it (held, pauses of 0.6 s or more).

```
  beat             from      to  length  words   wpm   held  speed
  walk             0.00    3.27    3.3s     10   229   0.5s  1.04
  beach            3.27    7.39    4.1s     10   166   0.2s  1.04
  lift             7.39   15.82    8.4s     19   162   1.2s  1.04
  step            15.82   25.37    9.5s     21   154   1.3s  0.98
  again           25.37   28.81    3.4s      3   185   2.5s  1.04
  real            28.81   34.13    5.3s     10   162   1.1s  1.04
  home            34.13   41.90    7.8s     15   164   2.2s  0.98
  length = scene duration. held = share of gaps ≥ 0.6 s. wpm = rate within the spoken beat.
```

The narration was transcribed back by an independent recogniser (Whisper small.en) on the clean voice track and on the finished mix: 0.0 % and 0.0 % word error. Differences on the final mix: none.

## 4. Caption synchronisation

- The timeline uses estimates from the voice model’s phoneme durations.
- Cross-check against a second, unrelated model (Zipformer transducer): 85 of 88 words matched; after removing a median offset of -115 ms, the mean absolute deviation is 82 ms and 95 % of words are within 185 ms.
- 30 burned-in phrases (4 on two lines), shortest on screen 0.6 s; `dist/subtitles.srt` carries the same text as reading-length cues.

## 5. Mobile viewing

- Layout (1080 × 1920): target essential area y 270–1470, with space reserved on the right. Estimated captions y 1281–1439.
- Captions: Archivo 800, 68 px, highlight mode `color`, widest phrase 688 px.
- `dist/mobile_preview_reels_style.jpg` and `dist/mobile_preview_shorts_style.jpg` show frames at phone size under generic interface overlays. These overlays approximate interface positions. The layout can vary by device.

Open the encoded film and out/final-review.jpg. Each row includes the cut boundaries and authored review points. See out/final-review.json for timing checks.

## 6. Motion and encode fidelity

FFmpeg’s freeze detector (0.15 % mean change, 0.4 s) reports 7 short holds: 11.8–12.3 s, 12.6–13.1 s, 13.7–14.3 s, 16.8–17.3 s, 17.3–17.9 s, 21.3–22.0 s, 22.0–23.0 s.

Encode fidelity against the rendered frames: SSIM 0.9903, PSNR 46.4 dB.

## 7. From a print to a record

The change in scale was the hard part of the edit. In the early pass the jack moved without a clear point of reference. The revised close view keeps the camera still. A white stripe on the support travels to the right during the push. The red shoe stays put. While the jack resets, the shoe catches up and the stripe stays put. The seven low-motion intervals are concentrated around the lift, the roller reveal and the pause between these two actions. The waiting time lets the viewer pick a reference point.

At 28.81 s the picture changes from a drawing to the National Park Service photograph. I matched the height and placement of the tower more closely and moved the date away from the silhouette. The short keeps one real image for the point where it answers a question about the whole trip. The site, hydraulic assembly and the final light in the keeper's house are illustrations. See [sources and simplifications](sources.md).

The first pass called out more than a hundred literal colours in the drawing. The coast, masonry, machinery and evening light now use named inks in `style.json`. Captions have their own high-contrast treatment.

## 8. Motion and sound checks

Run `python videos/five-feet/verify_step.py` after the build. In the 194 decoded frames from 551 through 744, both markers travel 254 pixels in sequence. The red shoe drifts at most 1 pixel during the push. The support holds within the same pixel during the reset. [Measurements](motion_check.json) test what the illustration shows. The historical distances come from the records.

A bright strike under “mid-stride” caused trouble for the speech recognizer in an early mix. I moved the accent beyond the phrase and pulled back the surf. I compared a cue-only version with a scored version. The final mix drops the instrumental bed 9 dB for the jack and 3 dB for the photograph, then lets the strings resolve at dusk. In the mono review the motor, catch and narrator remain distinct. The mix and dry voice each returned zero recognition differences.

I checked decoded frames, timing strips, captions, generic phone overlays and consecutive audio excerpts. The supplied film was checked locally. Physical phone playback, downstream platform processing and audience response remain untested.

## Rebuild

Restore the credited media first with `bin/lockstep media five-feet restore`. Local-only assets require their original files.

From the repository root in Bash, run `bin/lockstep voice five-feet` then `bin/lockstep build five-feet --preset medium --crf 15` (see the repository README for setup).
