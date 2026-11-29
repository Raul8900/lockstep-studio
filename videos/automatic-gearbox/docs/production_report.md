# Production Report — “Gears Inside Gears”

All figures in the numbered sections were measured on the delivered file by `engine/validate.py`; none are targets or estimates.

## 1. Deliverable

`automatic_gearbox_vertical.mp4` — 65.7 MB, 50.03 s (0:50.0).

| Requirement | Measured | Result |
|---|---|---|
| 1080 × 1920, 9:16 portrait | 1080 × 1920, 9:16 | PASS |
| 30 fps or higher | 30 fps constant, 1501 frames | PASS |
| H.264 video | H264 High @ L4.2, yuv420p, bt709/bt709/bt709 tv, 10.22 Mbps | PASS |
| AAC audio | AAC-LC, 48 kHz, 2 ch, 269 kbps | PASS |
| MP4 container | MP4 (ISO BMFF), index at the front for streaming: yes | PASS |
| 60 s maximum | 50.03 s | PASS |
| Plays without error | full decode, 0 errors | PASS |
| No black frames | 0 black segments detected | PASS |
| Audio and picture in sync | narration lag inside the MP4: 0 ms | PASS |
| Complete, intelligible narration | 132 words; speech recognition on the final mix: 1.45 % word error (2 of 138 tokens once numbers are spelled out) | PASS |
| Burned-in captions | 49 phrases, 1–5 words each, within x [136, 944], y [1185, 1345] | PASS |

## 2. How it was made

| Stage | Method |
|---|---|
| Narration | 132 words, recorded with Kokoro-82M (Apache-2.0 neural TTS, voice `af_heart`, speed 1.15) running locally. |
| Word timing | Read from the voice model’s own phoneme durations: every word boundary is exact to one 25 ms model frame. |
| Pictures | 8 scenes of real photographs, film and 3D, composed on an HTML Canvas (3D by three.js); every frame is a pure function of time and of the narration’s word timings. |
| Rendering | Headless Chromium, 1080 × 1920 native, 1501 frames, each leaving the page as a JPEG (q 0.97). |
| Look | `graphite-bench`: one colour grade for every picture; the reasoning behind it and the story is in docs/creative_brief.md. |
| Music | Composed for this video by the score engine: palette `cinematic`, E minor, about 92 BPM, a chord plan per chapter from its mood (drone → mystery → wonder → mechanical → build → groove → tense → finale), played through the GeneralUser GS sample bank; ducked under speech. Checked by its plan and by measurement, not by ear. |
| Sound design | 58 synthesised cues, emitted by the animation code at the same cue times as the visuals. |
| Media | 2 picture(s), clip(s) and model(s) from free sources: CC BY 2.0: olds-1940-tan; CC0: hydramatic-cutaway. Every source, author and licence is in media/credits.json; the credit lines for the description are in docs/credits.md. |
| Mix | Voice lightly compressed and peak-controlled; bed ducked under speech; mastered to −14 LUFS with a look-ahead limiter. |
| Encode | FFmpeg libx264 (CRF, preset slow), BT.709 limited range, 2 s keyframe interval; AAC-LC 256 kbps. |

Versions: ffmpeg version 6.1.1-3ubuntu5 · Node v22.23.5 · Python 3.13.18

## 3. Audio

| Measure | Value |
|---|---|
| Integrated loudness | -14.0 LUFS (target −14) |
| True peak | -3.0 dBTP |
| Loudness range | 2.5 LU |
| Voice above music + effects while speaking | 16.6 dB |
| Music level in pauses vs. under speech | +3.6 dB (ducking) |
| Limiter gain reduction at mastering | 0.0 dB |
| Speaking pace | 201 wpm while speaking; 164 wpm including pauses |

Pacing per beat (`lockstep pacing`): the time each beat has on screen, how fast it is spoken and how long the voice is silent in it (held, pauses of 0.6 s or more).

```
  beat             from      to  length  words   wpm   held  speed
  hook             0.30    5.68    5.4s     14   171   0.0s  1.20
  inside           5.68   10.95    5.3s     11   161   1.2s  1.15
  set             10.95   15.02    4.1s     14   233   0.0s  1.10
  low             15.02   22.94    7.9s     19   174   1.4s  1.00
  direct          22.94   28.86    5.9s     16   186   0.7s  1.00
  clutch          28.86   35.86    7.0s     20   187   0.0s  1.15
  converter       35.86   43.27    7.4s     24   234   1.3s  1.15
  payoff          43.27   50.02    6.8s     14   166   1.7s  1.15
  length: the beat's time on screen. held: the voice silent for 0.6 s or more. wpm: while speaking.
```

The narration was transcribed back by an independent recogniser (Whisper small.en) on the clean voice track and on the finished mix: 1.45 % and 1.45 % word error. Differences on the final mix: valves -> valve; brake -> break.

## 4. Caption synchronisation

- Caption timing comes from the voice model’s own phoneme durations, not from word counts.
- Cross-check against a second, unrelated model (Zipformer transducer): 122 of 132 words matched; after removing that recogniser’s constant 103 ms emission delay, the mean deviation is 74 ms and 95 % of words are within 197 ms.
- 49 burned-in phrases (0 on two lines), shortest on screen 0.4 s; `dist/subtitles.srt` carries the same text as reading-length cues.

## 5. Mobile viewing

- Layout (1080 × 1920): every shot fills the frame; essential text stays within y 270–1470 and clear of the right-hand buttons; captions y 1185–1345.
- Captions: Inter Display 800, 72 px, highlight mode `color`, widest phrase 808 px.
- `dist/mobile_preview_reels_style.jpg` and `dist/mobile_preview_shorts_style.jpg` show frames at phone size under generic interface overlays. The overlays are approximations built from third-party measurements (neither platform publishes fixed pixel values), drawn conservatively.

## 6. Motion and encode fidelity

FFmpeg’s freeze detector (0.15 % mean change, 0.4 s) reports no holds anywhere in the video.

Encode fidelity against the rendered frames: SSIM 0.9920, PSNR 47.6 dB.

Credit lines the licences require are in docs/credits.md: paste them into the video's description.

## Technical accuracy review

| On screen / spoken | Status |
|---|---|
| "The 1940 Oldsmobile was the first mass-produced car that could change gear by itself" | Hydra-Matic, introduced for the 1940 model year (Wikipedia "Hydramatic"; Jalopnik). "Could": it was an option. |
| The real cutaway, labelled "GM Hydra-Matic, 1947 · Museum of Science and Industry, Chicago" | The file's own title and description (Daderot, CC0). It is a 1947 unit, labelled as one, not passed off as the 1940 car's. |
| "Hold the ring still… three turns in, one turn out" | 1 + R/S for ring held, sun in, carrier out (COMSOL; Princeton). The set on screen has 24/12/48 teeth, so exactly 3; the gauges count the sun's and the carrier's real turns from the animation. Said of this set, not of any production first gear. |
| "Lock any two parts together, and it all spins as one. One turn in, one out." | Direct drive, 1 : 1 (BYU-Idaho Automotive 366). |
| "Valves sense speed and throttle, and send oil to squeeze clutch plates" | Hydra-Matic's shift valves worked from a governor (road speed) and throttle pressure (Ate Up With Motor); clutch packs are applied by a hydraulic piston (BYU-Idaho). |
| "One lets go, another grabs. That's a shift." | Clutch-to-clutch shift (BYU-Idaho). |
| "At a red light, the engine just flings oil at a second fan. At idle, that push is too weak to beat your brake." | HowStuffWorks, "How Torque Converters Work". Set today ("at a red light"); the 1940 Hydra-Matic had a fluid coupling, and the video does not say otherwise. |
| "Ford and GM's ten-speed uses just four of these sets." 10 / 1–4 on screen | Four simple planetary gearsets, six clutches, ten forward gears (SAE Mobility Engineering; Wikipedia). Product named in the line. |

## Defects found during QA and fixed

| Found | Cause | Fix |
|---|---|---|
| First recording 55.7 s, 10 s over the aim | Too many words in the setup and the converter beat | Cut three phrases and one sentence (brief, Pacing); 50.0 s |
| "can't beat your brake" heard as "can beat your break" | The TTS swallowed the "t" of "can't" | Rewritten as "is too weak to beat your brake"; heard correctly |
| "Valves read" heard as "red" | Homograph | "Valves sense" |
| The wheel sat between the camera and the gearset in every face-on shot | The bench was laid out output-end first | The wheel arrives only for the converter beat and leaves for the payoff |
| Labels off-frame, under the buttons or crossing each other | `pointer` draws a left label to the left of its x; labels placed by hand | `gbTag`: the plate placed from its measured width inside the safe area; flipped beside its target when it does not fit |
| The held ring read as salmon plastic; pastel parts | AgX tone mapping lifts and greys bright base colours | Deeper paint for each role (`gbPaint`), the ring stays steel, only the band turns red |
| Teeth would strobe at 30 fps | 36-tooth sun at the speed needed for three turns | 24/12/48 teeth (same 3 : 1), sun at 0.57 rev/s: under half a tooth a frame |
| The floor's far edge showed as a horizon line | The studio floor is 60 m and the long lens sees past it | A 600 m floor under it |
| The brake caliper hidden behind the tyre | Disc too close to the tyre; camera on the outboard side | Disc moved inboard, the shot tracks down the shaft side on |
| Engine: instances that start out of view never drawn (last video) | three.js caches an InstancedMesh's bounds on first draw | `w.instances().commit()` now clears the cached bounds (kit3d.js); the oil and feed-line drops start parked out of view and are drawn |

## Creative self-assessment

What works: the gearset is a real mechanism, not an illustration — the teeth mesh at every frame
and the gauges count the parts' actual turns, so "three in, one out" is something the viewer
watches happen. One bench, one shaft, one colour code (amber in, violet out, red held, green
locked, teal oil) carries the viewer from the gears to the clutches to the converter to the wheel
without a cut to a new world. The real Hydra-Matic cutaway is the right proof: the gears and the
fluid coupling are visibly there.

Weakest: the converter's oil is a cloud of particles in a cut-away; its circulation is clearer in
motion than in a still. The clutch beat asks the viewer to accept that C1's drum belongs to the
carrier (shown only by colour and the rods). The video is 50 s against a 45 s aim.

A second pass would: draw the oil as streamlines rather than dots; show the shift on the gearset
itself (C1 releasing changes the carrier's speed on screen) instead of only in the packs.

## What was not verified

The mix was checked by measurement and speech recognition, not by listening. Playback inside the
YouTube app and loudness on real phones were not checked. Re-running `lockstep media
automatic-gearbox restore` downloads the photos at 2,600 px; this build used Wikimedia's 3,840 px
copies of the same two files (same credits) for a sharper push-in.

## Rebuild

From the repository root: `bin/lockstep voice automatic-gearbox` then `bin/lockstep build automatic-gearbox` (see the repository README for setup).
