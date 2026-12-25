# Production Report — “The Night the Sky Ran the Telegraph”

All figures in the numbered sections were measured on the delivered file by `engine/validate.py`; none are targets or estimates.

## 1. Deliverable

`sky_telegraph_vertical.mp4` — 173.3 MB, 86.87 s (1:26.9).

| Requirement | Measured | Result |
|---|---|---|
| 1080 × 1920, 9:16 portrait | 1080 × 1920, 9:16 | PASS |
| 30 fps or higher | 30 fps constant, 2606 frames | PASS |
| H.264 video | H264 High @ L4.2, yuv420p, bt709/bt709/bt709 tv, 15.68 Mbps | PASS |
| AAC audio | AAC-LC, 48 kHz, 2 ch, 265 kbps | PASS |
| MP4 container | MP4 (ISO BMFF), index at the front for streaming: yes | PASS |
| 90 s maximum | 86.87 s | PASS |
| Plays without error | full decode, 0 errors | PASS |
| No black frames | 0 black segments detected | PASS |
| Audio and picture in sync | narration lag inside the MP4: 0 ms | PASS |
| Complete, intelligible narration | 224 words; speech recognition on the final mix: 1.27 % word error (3 of 236 tokens once numbers are spelled out) | PASS |
| Burned-in captions | 95 phrases, 1–4 words each, within x [150, 930], y [1320, 1480] | PASS |

## 2. How it was made

| Stage | Method |
|---|---|
| Narration | 224 words, Qwen3-TTS neural TTS (Apache-2.0), voice `aiden`, directed line by line, the best of several takes kept, synthesised locally. |
| Word timing | Measured on the recording, never estimated from word counts: each take aligned to its own words by a speech model. |
| Path-traced shots | 20 (s01_camp, s02_breakfast, s03_watch, s04_crown, s05_plate, s06_sun, s07_cloud, s08_strike, s09_wire, s10_sparks, s11_forehead, s11b_fight, s12_boston, s13_portland, s14_wakes, s14b_reply, s15_coast, s16_quebec, s18_blackout, s19_window): built in code and rendered with Blender Cycles, on the narration’s word times. |
| Pictures | 7 scenes, composed on an HTML Canvas from path-traced shots, 3D (three.js), drawings and any photographs and film listed under Media; every frame is a pure function of time and of the narration’s word timings. |
| Rendering | Headless Chromium, 1080 × 1920 native, 2606 frames, each leaving the page as a JPEG (q 0.97). |
| Look | `crimson-corona`: one colour grade for every picture; the reasoning behind it and the story is in docs/creative_brief.md. |
| Music | Original score in F# minor, about 86 BPM (wonder palette), written from the moods in video.json and played through the GeneralUser GS sample bank (FluidSynth). |
| Sound design | 599 cues, synthesised (real objects from their physics), emitted by the animation code at the times of the visuals. |
| Media | 1 picture(s), clip(s) and model(s) from free sources: NASA (public domain): cme-2012. Every source, author and licence is in media/credits.json; the credit lines for the description are in docs/credits.md. |
| Mix | Voice lightly compressed and peak-controlled; bed ducked under speech; mastered to −14 LUFS with a look-ahead limiter. |
| Encode | FFmpeg libx264 (CRF, preset slow), BT.709 limited range, 2 s keyframe interval; AAC-LC 256 kbps. |

Versions: ffmpeg version 6.1.1-3ubuntu5 · Node v22.24.0 · Python 3.13.18

## 3. Audio

| Measure | Value |
|---|---|
| Integrated loudness | -14.0 LUFS (target −14) |
| True peak | -4.5 dBTP |
| Loudness range | 2.4 LU |
| Voice above music + effects while speaking | 11.5 dB |
| Music level in pauses vs. under speech | +2.3 dB (ducking) |
| Limiter gain reduction at mastering | 0.0 dB |
| Speaking pace | 180 wpm while speaking; 155 wpm including pauses |

Pacing per beat (`lockstep pacing`): the time each beat has on screen, how fast it is spoken and how long the voice is silent in it (held, pauses of 0.6 s or more).

```
  beat             from      to  length  words   wpm   held  speed
  hook             0.20   13.18   13.0s     32   161   1.1s  1.05
  sun             13.18   25.31   12.1s     35   184   0.7s  1.08
  field           25.31   33.59    8.3s     20   174   0.9s  1.04
  sparks          33.59   43.48    9.9s     27   170   0.0s  1.08
  talk            43.48   67.34   23.9s     55   166   4.0s  1.00
  now             67.34   81.81   14.5s     40   186   1.1s  1.07
  loop            81.81   86.86    5.1s     15   183   0.0s  1.05
  length: the beat's time on screen. held: the voice silent for 0.6 s or more. wpm: while speaking.
```

The narration was transcribed back by an independent recogniser (Whisper small.en) on the clean voice track and on the finished mix: 0.85 % and 1.27 % word error. Differences on the final mix: week machines -> weak machine, leapt -> left.

## 4. Caption synchronisation

- Caption timing is measured on the recording (each take aligned to its own words by a speech model), not estimated from word counts.
- Cross-check against a second, unrelated model (Zipformer transducer): 219 of 224 words matched; after removing that recogniser’s constant 105 ms emission delay, the mean deviation is 73 ms and 95 % of words are within 195 ms.
- 95 burned-in phrases (0 on two lines), shortest on screen 0.34 s; `dist/subtitles.srt` carries the same text as reading-length cues.

## 5. Mobile viewing

- Layout (1080 × 1920): every shot fills the frame; essential text stays within y 270–1470 and clear of the right-hand buttons; captions y 1320–1480.
- Captions: Poppins 800, 72 px, highlight mode `color`, widest phrase 780 px.
- `dist/mobile_preview_reels_style.jpg` and `dist/mobile_preview_shorts_style.jpg` show frames at phone size under generic interface overlays. The overlays are approximations built from third-party measurements (neither platform publishes fixed pixel values), drawn conservatively.

## 6. Motion and encode fidelity

FFmpeg’s freeze detector (0.15 % mean change, 0.4 s) reports no holds anywhere in the video.

Encode fidelity against the rendered frames: SSIM 0.9812, PSNR 44.1 dB.

## Technical accuracy review

| On screen / spoken | Status |
|---|---|
| The camp, breakfast, just past midnight | A newspaper letter of 17 September 1859, quoted in Green et al. 2006 (docs/sources.md). The witness slept "in the open air", so there are no tents; the report does not say gold miners, so neither does the script |
| The place | The letter says only the Rocky Mountains. The peaks are the Maroon Bells, from US elevation data: a real place in that range, not a claim that the camp was there |
| The red sky | Red, crimson, white and green streamers and a crown overhead are in the reports. The curtains are computed: oxygen green about 100 to 150 km up, red above it, violet at the lower edge. Their shapes that night are not recorded |
| Carrington's drawing | His own plate, his two patches where he marked them. The fire on them is added |
| The Sun close to, the cloud, the field lines | Built from what is known of such storms; no picture of the 1859 flare exists. Sizes and speeds are not to scale, and field lines are a way of drawing, not things |
| "electrified gas", eighteen hours | About 17.6 hours |
| "a spark leapt from one operator's forehead" | F. W. Royce, Washington, 28 August 1859: the first storm of that week, so it is dated on screen. The face is invented |
| Boston and Portland | Their messages as printed in 1860, shortened, no word changed. The voices are actors |
| The storm fighting the batteries | Two currents on one wire, coloured to tell them apart. Real currents add or cancel along the whole wire; they do not meet at a point. A way of drawing it |
| The desks | A key, a sounder and Grove cells of the period's kind, not those offices' own. The wire is lit so it can be followed; it did not glow. The steeple in Boston's window is of the Old North Church's kind, simplified: the church had one from about 1806 to 1954. The view is composed, not the office's own |
| "half as strong ... blacked out Quebec" | NASA: a Carrington-class storm is "twice as bad as the March 1989 Quebec blackout". The hotel on the cliff is the Chateau Frontenac, drawn after its general plan, not measured; the town around it is a model, not a survey. NASA's account has the whole province dark; that it was floodlit that night, and went dark at that second, is the picture's guess |
| 2012, "a week earlier", "everything that plugs into a wall" | The same NASA page, which says such a storm "could cause" it; the script says "could have". The film is that eruption |
| The night side going dark | An illustration on NASA's map of city lights, not a forecast |

## Defects found during QA and fixed

| Found | Cause | Fix |
|---|---|---|
| Tents in the camp | invented | taken out; bedrolls and packs |
| A dome over Boston, first gold (a later century's), then one a cold viewer took for a mosque | the wrong landmark for a glance | a white New England steeple |
| The dead sounder could not be seen, and the lifted wire was not in the picture | the twist's two shots were lit for mood | a wire that hangs clear of its post, a sounder turned to show its lever and lit, one unbroken wire to the pole outside |
| The crown was the darkest part of its own sky | curtains stop short of the point their rays meet in | light added where every ray points |
| Two glowing ropes on the Sun | ribbons of even width | ragged strips burning outward |
| Sparks like wood shavings | wide and dim | a third of the size, six times as bright |
| A blackout that looked like an unfinished model | windows vanished with the light, snow got brighter | dark glass that reflects the sky, less light, cars still moving |
| Six seconds on one brass key on a grey desk (both cold viewers nearly left there) | the line about the batteries had no picture of its own, and the key's shot no light and no event | a new shot of the two currents fighting on one wire; the key close, in low sun, every tap a spark and light down the line |
| Quebec was plain boxes | nothing in it was anywhere | the Chateau Frontenac on its cliff, floodlit, going dark on the word |
| Lights still on while the voice said "shut down everything" | the wave was timed to the end of the shot | timed to the words |
| Every finished frame refused at the build | the two renderers each kept their own rule for "out of date" (engine) | one rule, engine/blender/stamps.py |
| Grain round every soft edge over a painted sky | the mask was never denoised | denoised in the compositor (engine) |
| A film clip that stepped like slides and turned blue halfway | the wrong stretch of it | another stretch, cropped to the eruption |

## Creative self-assessment

Two cold viewers saw stills every 1.5 s and the subtitles, nothing else. Both stayed to the end, and both told it back in one sentence as it was meant:
operators unplugged their batteries and went on talking on the power of the northern lights. Both liked the loop into the first line.

- Strongest: the first frame, the breakfast at midnight, the spark from the forehead, the glowing wire after the silence, NASA's film.
- Weakest, by both: the calm desk before the request, 0:40 to 0:45. It was rebuilt after the second test (macro, low sun, a spark at every tap); no third viewer has
  judged the new one.
- Left as they are, knowingly: "bright daylight" is said over a red night (the witnesses' own puzzle, answered at "midnight"); the operator is a silhouette; the coast shot
  holds still for the line it carries; Quebec opens a second chapter after the story's peak; "a week earlier" is said once and not explained.
- 87 s is long for a Short. The length is the dialogue and its two silences. If retention falls, look first at 1:07.

## What was not verified

The mix was measured, not heard. Playback inside YouTube's own app, and loudness on a real phone, were not checked.

## Rebuild

From the repository root: `bin/lockstep voice sky-telegraph` then `bin/lockstep build sky-telegraph` (see the repository README for setup).
