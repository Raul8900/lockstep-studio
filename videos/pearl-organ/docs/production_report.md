# Production Report — “The Wheel That Isn't There”

Stream checks use the encoded MP4. Timing, layout and mix details also use the project timeline, stems and build settings.

## 1. Deliverable

`pearl_organ.mp4` — 39.4 MB, 31.27 s (0:31.3).

| Requirement | Measured | Result |
|---|---|---|
| 1080 × 1920, 9:16 portrait | 1080 × 1920, 9:16 | PASS |
| 30 fps and expected frames | 30 fps constant, 938 frames | PASS |
| H.264 video | H264 High @ L4.2, yuv420p, bt709/bt709/bt709 tv, 9.83 Mbps | PASS |
| AAC audio | AAC-LC, 48 kHz, 2 ch, 252 kbps | PASS |
| MP4 container | MP4 (ISO BMFF), index at the front for streaming: yes | PASS |
| 40 s maximum | 31.27 s | PASS |
| Plays without error | full decode, 0 errors | PASS |
| No black frames | 0 black segments detected | PASS |
| Audio and picture in sync | narration lag inside the MP4: 0 ms | PASS |
| Stream ends within 20 ms | audio minus video +0 ms | PASS |
| Speech recognition in final mix | 62 words; speech recognition on the final mix: 1.61 % word error (1 of 62 tokens once numbers are spelled out) | PASS |
| Burned-in captions | 19 phrases, 1–4 words each, within x [199, 881], y [1270, 1440] | PASS |

## 2. How it was made

| Stage | Method |
|---|---|
| Narration | 62 words, recorded with Kokoro-82M (Apache-2.0 neural TTS, voice `af_heart`, speed 1.02) running locally. |
| Word timing | Estimated from model phoneme durations in 25 ms steps, adjusted for trimming and pauses. Audible onsets can vary. |
| Pictures | 7 scenes composed in Chromium with the narration clock. |
| Rendering | Headless Chromium, 1080 × 1920 native, 938 frames, each leaving the page as a JPEG (q 0.97). |
| Look | `lacquer`. See docs/creative_brief.md for the visual direction and story. |
| Music | No separate bed. The narration and authored sound cues carry the piece. |
| Sound design | 98 synthesised cues registered on the animation timeline. |
| Mix | Voice lightly compressed and peak-controlled; bed ducked under speech; mastered to −14 LUFS with a look-ahead limiter. |
| Encode | FFmpeg libx264 (CRF 15, preset medium), bt709/bt709/bt709 tv, up to 2 s between keyframes. AAC-LC target 256 kbps. |

Versions: ffmpeg version 9.1-full_build-www.gyan.dev · Node v18.13.0 · Python 3.10.11

## 3. Audio

| Measure | Value |
|---|---|
| Integrated loudness | -14.1 LUFS (target −14) |
| True peak | -1.4 dBTP |
| Loudness range | 2.9 LU |
| Voice above music + effects while speaking | 11.9 dB |
| Limiter gain reduction at mastering | 0.4 dB |
| Speaking pace | 211 wpm while speaking; 119 wpm including pauses |

Pacing per beat (`lockstep pacing`): the time each beat has on screen, how fast it is spoken and how long the voice is silent in it (held, pauses of 0.6 s or more).

```
  beat             from      to  length  words   wpm   held  speed
  wheel            0.00    3.01    3.0s      8   204   0.5s  1.02
  one              3.01    5.59    2.6s      7   247   0.9s  1.02
  line             5.59   13.39    7.8s     15   191   3.1s  0.96
  duet            13.39   18.67    5.3s     13   194   1.3s  1.02
  choir           18.67   22.71    4.0s      4   200   2.8s  1.02
  vanish          22.71   26.11    3.4s      4   200   2.2s  1.02
  after           26.11   31.27    5.2s     11   218   2.1s  0.98
  length = scene duration. held = share of gaps ≥ 0.6 s. wpm = rate within the spoken beat.
```

The narration was transcribed back by an independent recogniser (Whisper small.en) on the clean voice track and on the finished mix: 1.61 % and 1.61 % word error. Differences on the final mix: take 6: pearl -> purl.

- Also on the dry voice. Check pronunciation and recogniser spelling. take 6: pearl -> purl

## 4. Caption synchronisation

- The timeline uses estimates from the voice model’s phoneme durations.
- Cross-check against a second, unrelated model (Zipformer transducer): 62 of 62 words matched; after removing a median offset of -115 ms, the mean absolute deviation is 88 ms and 95 % of words are within 185 ms.
- 19 burned-in phrases (6 on two lines), shortest on screen 0.45 s; `dist/subtitles.srt` carries the same text as reading-length cues.

## 5. Mobile viewing

- Layout (1080 × 1920): target essential area y 270–1470, with space reserved on the right. Estimated captions y 1270–1440.
- Captions: DM Sans 800, 73 px, highlight mode `color`, widest phrase 683 px.
- `dist/mobile_preview_reels_style.jpg` and `dist/mobile_preview_shorts_style.jpg` show frames at phone size under generic interface overlays. These overlays approximate interface positions. The layout can vary by device.

Open the encoded film and out/final-review.jpg. Each row includes the cut boundaries and authored review points. See out/final-review.json for timing checks.

## 6. Motion and encode fidelity

FFmpeg’s freeze detector (0.15 % mean change, 0.4 s) reports no holds anywhere in the video.

Encode fidelity against the rendered frames: SSIM 0.9915, PSNR 47.2 dB.

## 7. Watching the stops

At 4.3 s the change in colour gives the eye one pearl to keep. The other seven recede before the narration names the path. The overhead view holds through two complete reversals. The track is an annotation. The motion keeps exactly the same phase when the annotation disappears.

In a 30 fps comparison from 9.57 to 13.7 s, following the red pearl kept it almost centred while the dial slid underneath. The two fixed close views give the eye a place to wait. At 10.93 and 12.87 s the bead reaches the ends, the brass lights and the notes ring. The final film uses those fixed views. Around 21 s the sound fills in as the six remaining voices join. Once the lines fade there is a second chance to solve the illusion by following the red pearl.

## 8. What the check covers

[The derivation](sources.md) explains the moving circle. Run `node videos/pearl-organ/verify_motion.js` from the repository root after the build. It samples the animation's phase and lens across 938 frames and compares the 98 scheduled notes, including lower doublings, to endpoint times. The largest timing difference from rounding the scheduled cues was under 0.5 ms. The nearest centres were 0.383 track radii apart. A full pearl spans 0.232. See [motion_check.json](motion_check.json). This is a geometry and cue test. It does not measure acoustic latency.

I inspected decoded images, motion strips and generic phone overlays and listened to the encoded audio in mono excerpts. The recognizer substituted “purl” in the line “Start its pearl one beat later” on both the dry and mixed takes. The word sounds clear in context. The keys and peripheral glints can fall under app controls. The reversals and captions remain visible in the previews. The opening camera and motion return at the end. The sound has a release, so this is a visual return. Physical phone playback, platform recompression and audience response remain untested.

## Rebuild

From the repository root in Bash, run `bin/lockstep voice pearl-organ` then `bin/lockstep build pearl-organ --preset medium --crf 15` (see the repository README for setup).
