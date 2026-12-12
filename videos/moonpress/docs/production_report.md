# Production Report — “Which moon is brighter?”

Stream checks use the encoded MP4. Timing, layout and mix details also use the project timeline, stems and build settings.

## 1. Deliverable

`moonpress_vertical.mp4` — 10.7 MB, 28.13 s (0:28.1).

| Requirement | Measured | Result |
|---|---|---|
| 1080 × 1920, 9:16 portrait | 1080 × 1920, 9:16 | PASS |
| 30 fps and expected frames | 30 fps constant, 844 frames | PASS |
| H.264 video | H264 High @ L4.2, yuv420p, bt709/bt709/bt709 tv, 2.78 Mbps | PASS |
| AAC audio | AAC-LC, 48 kHz, 2 ch, 243 kbps | PASS |
| MP4 container | MP4 (ISO BMFF), index at the front for streaming: yes | PASS |
| 35 s maximum | 28.13 s | PASS |
| Plays without error | full decode, 0 errors | PASS |
| No black frames | 0 black segments detected | PASS |
| Audio and picture in sync | narration lag inside the MP4: 0 ms | PASS |
| Stream ends within 20 ms | audio minus video +0 ms | PASS |
| Speech recognition in final mix | 67 words; speech recognition on the final mix: 0.0 % word error (0 of 67 tokens once numbers are spelled out) | PASS |
| Burned-in captions | 18 phrases, 1–5 words each, within x [202, 878], y [1282, 1442] | PASS |

## 2. How it was made

| Stage | Method |
|---|---|
| Narration | 67 words, recorded with Kokoro-82M (Apache-2.0 neural TTS, voice `af_heart`, speed 1.01) running locally. |
| Word timing | Estimated from model phoneme durations in 25 ms steps, adjusted for trimming and pauses. Audible onsets can vary. |
| Pictures | 5 scenes composed in Chromium with the narration clock. |
| Rendering | Headless Chromium, 1080 × 1920 native, 844 frames, each leaving the page as a JPEG (q 0.97). |
| Look | `gilt-night`. See docs/creative_brief.md for the visual direction and story. |
| Music | No separate bed. The narration and authored sound cues carry the piece. |
| Sound design | 45 synthesised cues registered on the animation timeline. |
| Mix | Voice lightly compressed and peak-controlled; bed ducked under speech; mastered to −14 LUFS with a look-ahead limiter. |
| Encode | FFmpeg libx264 (CRF 15, preset medium), bt709/bt709/bt709 tv, up to 2 s between keyframes. AAC-LC target 256 kbps. |

Versions: ffmpeg version 9.1-full_build-www.gyan.dev · Node v18.13.0 · Python 3.10.11

## 3. Audio

| Measure | Value |
|---|---|
| Integrated loudness | -14.0 LUFS (target −14) |
| True peak | -2.9 dBTP |
| Loudness range | 2.2 LU |
| Voice above music + effects while speaking | 15.7 dB |
| Limiter gain reduction at mastering | 0.0 dB |
| Speaking pace | 213 wpm while speaking; 143 wpm including pauses |

Pacing per beat (`lockstep pacing`): the time each beat has on screen, how fast it is spoken and how long the voice is silent in it (held, pauses of 0.6 s or more).

```
  beat             from      to  length  words   wpm   held  speed
  choose           0.00    5.10    5.1s     11   218   1.4s  1.01
  turn             5.10   10.14    5.0s     10   214   2.1s  1.01
  proof           10.14   18.27    8.1s     20   211   2.5s  1.01
  cause           18.27   24.50    6.2s     18   189   0.1s  1.01
  return          24.50   28.13    3.6s      8   229   1.4s  1.01
  length = scene duration. held = share of gaps ≥ 0.6 s. wpm = rate within the spoken beat.
```

The narration was transcribed back by an independent recogniser (Whisper small.en) on the clean voice track and on the finished mix: 0.0 % and 0.0 % word error. Differences on the final mix: none.

## 4. Caption synchronisation

- The timeline uses estimates from the voice model’s phoneme durations.
- Cross-check against a second, unrelated model (Zipformer transducer): 65 of 67 words matched; after removing a median offset of -100 ms, the mean absolute deviation is 82 ms and 95 % of words are within 200 ms.
- 18 burned-in phrases (6 on two lines), shortest on screen 0.5 s; `dist/subtitles.srt` carries the same text as reading-length cues.

## 5. Mobile viewing

- Layout (1080 × 1920): target essential area y 270–1470, with space reserved on the right. Estimated captions y 1282–1442.
- Captions: Fraunces 650, 68 px, highlight mode `color`, widest phrase 676 px.
- `dist/mobile_preview_reels_style.jpg` and `dist/mobile_preview_shorts_style.jpg` show frames at phone size under generic interface overlays. These overlays approximate interface positions. The layout can vary by device.

Open the encoded film and out/final-review.jpg. Each row includes the cut boundaries and authored review points. See out/final-review.json for timing checks.

## 6. Motion and encode fidelity

FFmpeg’s freeze detector (0.15 % mean change, 0.4 s) reports 22 short holds: 0.2–1.9 s, 1.9–3.0 s, 3.0–3.7 s, 3.7–5.1 s, 7.0–7.6 s, 7.6–8.3 s, 8.3–9.7 s, 9.7–10.2 s, 10.2–11.0 s, 11.0–12.0 s, 12.0–12.5 s, 14.3–14.8 s, 14.8–15.4 s, 15.4–16.5 s, 16.5–18.1 s, 18.3–18.7 s, 18.7–19.6 s, 21.1–21.5 s, 21.5–22.4 s, 22.8–24.5 s, 24.6–25.5 s, 27.1–28.0 s.

Encode fidelity against the rendered frames: SSIM 0.9985, PSNR 54.2 dB.

## 7. What changed in the edit

The first draft put day and night on opposite sides of a hard vertical line. The line dominated the comparison during the turn at 6.2 s. A continuous gradient now rotates behind two stationary circles. A single gradient surface also removes a hairline that appeared on the diagonal join in a full-size test.

At 15.3–17.9 s the first draft held an unmarked bar for the whole explanation. It was easy to look away before checking both ends. In the revision, the same two brass pointers that picked out the left moon travel along the exposed gray from left to right. Three repetitions of one pitch trace their path.

The question stays on a nearly still picture for a reason. The viewer gets a choice before the left-hand pointer appears. The 5.1 s opening includes that choice, a pause and the instruction for the next turn. The 1.4 s word-free gap after the final line lets the dial settle back into place. The last shot returns to the composition of the first. There is no claim of a frame-perfect loop.

## 8. How to check the demonstration

The illustration shows simultaneous brightness contrast. The disks and connector use the same opaque sRGB fill. The sky changes underneath. The exact magnitude of the illusion will vary with the viewer and screen. See [sources](sources.md) for the underlying result and the construction.

FFmpeg returned RGB (147, 147, 147) for every pixel in both center regions in all 844 frames. The entire 496 by 64 pixel strip between and through them had that same value in all 114 frames from 14.50 s through 18.27 s. The source was (148, 148, 148). A one-level shift affected both sides equally after encoding and decoding. These checks exclude antialiased outlines.

The project includes `verify_gray.py`. It decodes the movie with FFmpeg and compares 64 by 64 pixel regions centered on the two moons in every frame. It also checks a strip through both centers while the skies are open. Run it in the project folder. It writes [measurements](gray_check.json). This checks the delivered file. Platform re-encoding and phone brightness settings remain untested.

## 9. Review method

I compared the first 15 fps drafts with the revised 30 fps cuts using the clean and captioned review sheets, consecutive frame samples, full-resolution stills and safe-area previews. I listened to the full encoded mix in three consecutive mono excerpts. The reversed bell pair is clear after the dial stops. The swish behind the sky change leaves the words intelligible. Raising the effects and adding the three proof notes reduced the gap between the voice and the effects from 22.9 dB to 15.7 dB.

I checked the midpoint of all 22 low-motion intervals flagged by FFmpeg. The pauses keep the two moons available for inspection. A few of the flagged spans include the moving connector or the brass pointers. Those changes occupy a small part of the image. The dial ornament extends into the generic phone overlays. The moons, strip and caption lines stay clear of both sets of controls.

I inspected decoded images and audio in separate passes. I did not check uninterrupted playback on a physical phone, test an audience or upload to a platform.

The color comparison uses Canvas fills directly. The image grade setting concerns imported images, and the film uses none. The voice model estimates word boundaries at its own resolution. Its timestamps are useful for animation, with some uncertainty about exactly where a listener hears each word begin.

## Rebuild

From the repository root in Bash, run `bin/lockstep voice moonpress` then `bin/lockstep build moonpress --preset medium --crf 15` (see the repository README for setup).
