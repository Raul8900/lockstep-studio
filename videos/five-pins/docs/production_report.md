# Production Report — “Five Pins Hold Your Door Shut”

All figures in the numbered sections were measured on the delivered file by `engine/validate.py`; none are targets or estimates.

## 1. Deliverable

`five_pins_vertical.mp4` — 117.8 MB, 57.30 s (0:57.3).

| Requirement | Measured | Result |
|---|---|---|
| 1080 × 1920, 9:16 portrait | 1080 × 1920, 9:16 | PASS |
| 30 fps or higher | 30 fps constant, 1719 frames | PASS |
| H.264 video | H264 High @ L4.2, yuv420p, bt709/bt709/bt709 tv, 16.18 Mbps | PASS |
| AAC audio | AAC-LC, 48 kHz, 2 ch, 263 kbps | PASS |
| MP4 container | MP4 (ISO BMFF), index at the front for streaming: yes | PASS |
| 70 s maximum | 57.30 s | PASS |
| Plays without error | full decode, 0 errors | PASS |
| No black frames | 0 black segments detected | PASS |
| Audio and picture in sync | narration lag inside the MP4: 0 ms | PASS |
| Complete, intelligible narration | 136 words; speech recognition on the final mix: 0.0 % word error (0 of 141 tokens once numbers are spelled out) | PASS |
| Burned-in captions | 51 phrases, 1–5 words each, within x [135, 945], y [1250, 1410] | PASS |

## 2. How it was made

| Stage | Method |
|---|---|
| Narration | 136 words, Qwen3-TTS neural TTS (Apache-2.0), voice `aiden`, directed line by line, the best of several takes kept, synthesised locally. |
| Word timing | Measured on the recording, never estimated from word counts: each take aligned to its own words by a speech model. |
| Path-traced shots | 9 (s1_hook, s2_cuts, s3_wrong, s4_paper, s5_right, s6_turn, s7_twist, s8_yale, s9_loop): built in code and rendered with Blender Cycles, on the narration’s word times. |
| Pictures | 8 scenes, composed on an HTML Canvas from path-traced shots, 3D (three.js), drawings and any photographs and film listed under Media; every frame is a pure function of time and of the narration’s word timings. |
| Rendering | Headless Chromium, 1080 × 1920 native, 1719 frames, each leaving the page as a JPEG (q 0.97). |
| Look | `brass-noir`: one colour grade for every picture; the reasoning behind it and the story is in docs/creative_brief.md. |
| Music | Original score in C minor, about 81 BPM (dark palette), written from the moods in video.json and played through the GeneralUser GS sample bank (FluidSynth). |
| Sound design | 139 cues, synthesised (real objects from their physics), emitted by the animation code at the times of the visuals. |
| Mix | Voice lightly compressed and peak-controlled; bed ducked under speech; mastered to −14 LUFS with a look-ahead limiter. |
| Encode | FFmpeg libx264 (CRF, preset slow), BT.709 limited range, 2 s keyframe interval; AAC-LC 256 kbps. |

Versions: ffmpeg version 6.1.1-3ubuntu5 · Node v22.24.0 · Python 3.13.18

## 3. Audio

| Measure | Value |
|---|---|
| Integrated loudness | -14.0 LUFS (target −14) |
| True peak | -2.4 dBTP |
| Loudness range | 2.7 LU |
| Voice above music + effects while speaking | 14.7 dB |
| Music level in pauses vs. under speech | +5.2 dB (ducking) |
| Limiter gain reduction at mastering | 0.0 dB |
| Speaking pace | 183 wpm while speaking; 143 wpm including pauses |

Pacing per beat (`lockstep pacing`): the time each beat has on screen, how fast it is spoken and how long the voice is silent in it (held, pauses of 0.6 s or more).

```
  beat             from      to  length  words   wpm   held  speed
  hook             0.20    8.16    8.0s     21   184   1.1s  1.15
  cuts             8.16   13.89    5.7s     14   182   1.1s  1.05
  wrong           13.89   27.57   13.7s     34   176   2.1s  1.08
  right           27.57   37.67   10.1s     18   144   2.6s  1.00
  turn            37.67   41.85    4.2s      7   216   2.2s  1.05
  yale            41.85   45.23    3.4s      9   194   0.0s  1.12
  twist           45.23   53.44    8.2s     20   166   1.0s  1.05
  loop            53.44   57.29    3.9s     13   212   0.0s  1.12
  length: the beat's time on screen. held: the voice silent for 0.6 s or more. wpm: while speaking.
```

## 4. Caption synchronisation

- Caption timing is measured on the recording (each take aligned to its own words by a speech model), not estimated from word counts.
- Cross-check against a second, unrelated model (Zipformer transducer): 133 of 136 words matched; after removing that recogniser’s constant 105 ms emission delay, the mean deviation is 83 ms and 95 % of words are within 195 ms.
- 51 burned-in phrases (4 on two lines), shortest on screen 0.33 s; `dist/subtitles.srt` carries the same text as reading-length cues.

## 5. Mobile viewing

- Layout (1080 × 1920): every shot fills the frame; essential text stays within y 270–1470 and clear of the right-hand buttons; captions y 1250–1410.
- Captions: Poppins 800, 74 px, highlight mode `color`, widest phrase 810 px.
- `dist/mobile_preview_reels_style.jpg` and `dist/mobile_preview_shorts_style.jpg` show frames at phone size under generic interface overlays. The overlays are approximations built from third-party measurements (neither platform publishes fixed pixel values), drawn conservatively.

## 6. Motion and encode fidelity

FFmpeg’s freeze detector (0.15 % mean change, 0.4 s) reports no holds anywhere in the video.

Encode fidelity against the rendered frames: SSIM 0.9849, PSNR 45.3 dB.

## Technical accuracy review

| On screen / spoken | Status |
|---|---|
| Five pins; “your front door” | Five is the common number for house locks (the SC1 key: docs/sources.md). A generalisation: some have six, some doors have electronic or other locks. The description should say so |
| Each pin is cut in two, the cuts at different heights; springs push the upper pieces into the cylinder | US 12037811 and others; Wikipedia. The upper pieces are drawn equal, the lower ones to the key |
| Four sheets of paper; 0.38 mm | Schlage's depth step is .015 in = 0.381 mm (Allegion). Four sheets of ordinary 80 g paper are about 0.4 mm. It is the smallest wrong cut a key of this kind can have, not the limit of what the lock tolerates |
| “The same trick Linus Yale drew in 1861” | US patent 31,278, January 29, 1861, shown. It is a drawer lock with a round key; the flat key is later and his father had patented a pin tumbler lock in 1848, so the line says “drew”, not “invented” |
| The patent's Fig. 8 on screen | The real drawing, turned so that its springs are on top like the lock's (on the sheet they are below), with colour and a green line laid over it by this video |
| DO NOT DUPLICATE and HOME on the keys | Lettering made for the video, not a real maker's |
| “Whatever lines them up opens it” | How the mechanism works. Nothing shows how to do it without the key |
| The locked cylinder wrenches over about 9° before it stops | Exaggerated so that it can be seen. In a real lock the play is a small fraction of that: the pins stop it almost at once |
| The 3D lock | Pin spacing, depths and lengths follow common trade dimensions; the cylinder's diameter and the pins' width are from general knowledge, not from a source found for this video. The pins' motion is computed from the key's profile |

## What was not verified

The mix was checked by measurement and speech recognition, not by listening. How the video does with real viewers is
unknown until it is posted.

## Rebuild

From the repository root: `bin/lockstep voice five-pins` then `bin/lockstep build five-pins` (see the repository README for setup).
