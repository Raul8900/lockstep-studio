# Production Report — “The Storm on a Soap Bubble”

All figures in the numbered sections were measured on the delivered file by `engine/validate.py`; none are targets or estimates.

## 1. Deliverable

`bubble_storm_vertical.mp4` — 110.0 MB, 59.47 s (0:59.5).

| Requirement | Measured | Result |
|---|---|---|
| 1080 × 1920, 9:16 portrait | 1080 × 1920, 9:16 | PASS |
| 30 fps or higher | 30 fps constant, 1784 frames | PASS |
| H.264 video | H264 High @ L4.2, yuv420p, bt709/bt709/bt709 tv, 14.53 Mbps | PASS |
| AAC audio | AAC-LC, 48 kHz, 2 ch, 259 kbps | PASS |
| MP4 container | MP4 (ISO BMFF), index at the front for streaming: yes | PASS |
| 65 s maximum | 59.47 s | PASS |
| Plays without error | full decode, 0 errors | PASS |
| No black frames | 0 black segments detected | PASS |
| Audio and picture in sync | narration lag inside the MP4: 0 ms | PASS |
| Complete, intelligible narration | 130 words; speech recognition on the final mix: 1.54 % word error (2 of 130 tokens once numbers are spelled out) | PASS |
| Burned-in captions | 47 phrases, 1–4 words each, within x [131, 949], y [1320, 1480] | PASS |

## 2. How it was made

| Stage | Method |
|---|---|
| Narration | 130 words, Qwen3-TTS neural TTS (Apache-2.0), voice `aiden`, directed line by line, the best of several takes kept, synthesised locally. |
| Word timing | Measured on the recording, never estimated from word counts: each take aligned to its own words by a speech model. |
| Path-traced shots | 8 (s1_planet, s2_reveal, s3_vortex, s3b_match, s4_drain, s4b_black, s5_pop, s6_field): built in code and rendered with Blender Cycles, on the narration’s word times. |
| Pictures | 7 scenes, composed on an HTML Canvas from path-traced shots, 3D (three.js), drawings and any photographs and film listed under Media; every frame is a pure function of time and of the narration’s word timings. |
| Rendering | Headless Chromium, 1080 × 1920 native, 1784 frames, each leaving the page as a JPEG (q 0.97). |
| Look | `dusk-iridescent`: one colour grade for every picture; the reasoning behind it and the story is in docs/creative_brief.md. |
| Music | Original score in A major, about 86 BPM (wonder palette), written from the moods in video.json and played through the GeneralUser GS sample bank (FluidSynth). |
| Sound design | 75 cues, synthesised (real objects from their physics), emitted by the animation code at the times of the visuals. |
| Media | 1 picture(s), clip(s) and model(s) from free sources: Public domain: florence. Every source, author and licence is in media/credits.json; the credit lines for the description are in docs/credits.md. |
| Mix | Voice lightly compressed and peak-controlled; bed ducked under speech; mastered to −14 LUFS with a look-ahead limiter. |
| Encode | FFmpeg libx264 (CRF, preset slow), BT.709 limited range, 2 s keyframe interval; AAC-LC 256 kbps. |

Versions: ffmpeg version 6.1.1-3ubuntu5 · Node v22.24.0 · Python 3.13.18

## 3. Audio

| Measure | Value |
|---|---|
| Integrated loudness | -14.1 LUFS (target −14) |
| True peak | -2.2 dBTP |
| Loudness range | 2.5 LU |
| Voice above music + effects while speaking | 14.9 dB |
| Music level in pauses vs. under speech | +2.8 dB (ducking) |
| Limiter gain reduction at mastering | 0.0 dB |
| Speaking pace | 170 wpm while speaking; 132 wpm including pauses |

Pacing per beat (`lockstep pacing`): the time each beat has on screen, how fast it is spoken and how long the voice is silent in it (held, pauses of 0.6 s or more).

```
  beat             from      to  length  words   wpm   held  speed
  hook             0.22    4.03    3.8s      9   176   0.7s  1.05
  storms           4.03    7.82    3.8s      9   168   0.0s  1.08
  reveal           7.82   14.28    6.5s     14   190   2.1s  1.05
  real            14.28   28.32   14.0s     34   159   1.2s  1.08
  colour          28.32   37.34    9.0s     17   136   1.5s  1.03
  drain           37.34   53.27   15.9s     31   170   5.0s  1.00
  loop            53.27   59.47    6.2s     16   159   0.0s  1.05
  length: the beat's time on screen. held: the voice silent for 0.6 s or more. wpm: while speaking.
```

The narration was transcribed back by an independent recogniser (Whisper small.en) on the clean voice track and on the finished mix: 0.0 % and 1.54 % word error. Differences on the final mix: thinner -> dinner, thinner -> dinner.

## 4. Caption synchronisation

- Caption timing is measured on the recording (each take aligned to its own words by a speech model), not estimated from word counts.
- Cross-check against a second, unrelated model (Zipformer transducer): 124 of 130 words matched; after removing that recogniser’s constant 110 ms emission delay, the mean deviation is 88 ms and 95 % of words are within 208 ms.
- 47 burned-in phrases (5 on two lines), shortest on screen 0.56 s; `dist/subtitles.srt` carries the same text as reading-length cues.

## 5. Mobile viewing

- Layout (1080 × 1920): every shot fills the frame; essential text stays within y 270–1470 and clear of the right-hand buttons; captions y 1320–1480.
- Captions: Poppins 800, 72 px, highlight mode `color`, widest phrase 818 px.
- `dist/mobile_preview_reels_style.jpg` and `dist/mobile_preview_shorts_style.jpg` show frames at phone size under generic interface overlays. The overlays are approximations built from third-party measurements (neither platform publishes fixed pixel values), drawn conservatively.

## 6. Motion and encode fidelity

FFmpeg’s freeze detector (0.15 % mean change, 0.4 s) reports no holds anywhere in the video.

Encode fidelity against the rendered frames: SSIM 0.9850, PSNR 45.4 dB.

## Technical accuracy review

| On screen / spoken | Status |
|---|---|
| “less than a minute to live” | A soap bubble in open air usually lasts seconds to a minute; true of the kind of bubble shown, not a law |
| “Physicists watched them spin up on a bubble. The faster one grew, the stronger it got.” | Meuel et al. 2013 (docs/sources.md): vortices on heated half bubbles; peak intensity tied to the rate of strengthening |
| “a hundred and seventy-one hurricanes and typhoons. Same pattern.” | The same paper's count and claim |
| 250 / 150 / 100 / under 30 nm | Computed: reflectance of a water film (n 1.33) in air at normal incidence. Each label points at a spot whose film, in the simulation, is within a few nanometres of that and is looked at nearly straight, so it also shows that thickness's colour |
| The storms on the bubble | A simulation (two-dimensional flow), not footage. The planet and the dusk field are built in code |
| The one storm that spins up | The same film wound by the turning of a single ideal vortex (Lamb and Oseen's formula), its eye thinned; a picture of the experiment, not its data |
| “slowed down about 100 times” | For a bubble 10 cm across whose film tears at about 10 m/s the hole takes about 16 ms to run round it; here it takes 1.5 s |
| The pop | Built in code from how a soap film bursts (a rim collecting the film's water, shedding drops); slowed, and the drops drawn larger than life |
| The film's colours | Real hues for each thickness; brighter against the background than a camera would record |

## Defects found during QA and fixed

| Found | Cause | Fix |
|---|---|---|
| A film of black and white streaks | the stock thin-film material at a refractive index of 1 | a film written from the interference sum |
| Landscape rendered with the bubble in it | the surround was taken with the shot's own objects showing | they are hidden while it is rendered |
| The sun's glow looked like a giant disc | a light with an edge | a glow that fades with no edge |
| Fireflies broke into grain | points far out of focus at few samples | drawn as the discs they would be |
| The planet looked like a marble | no air, big stars, storms without order | a skin of air, finer stars, one great storm and a smaller one that winds into it |
| The black film looked salmon, then like a broken bowl | a bright sky, then a brown field, behind a clear film; a level edge cut by mirrored trees | a shot of its own, from low down against the night, stars showing through; an edge that runs like ink |
| Two storms for a moment at the reveal | a dissolve between two shots of one planet | one camera move, the surroundings changing round the same planet |
| Grain along thin bands in the dive | a fast camera at few samples | more samples for that second only |
| Thin bands broke into beads | the wound flow was finer than its own grid | computed at twice the grid, softer where it is drawn out |
| Drops smeared into pink cloud | thousands of refracting drops at a few samples | each drop's picture worked out as a ball lens |
| White dashes mirrored in the film | far lamps on the free sky's horizon | single hot pixels taken out of the sky once |
| “250 nm” pinned to violet | a film seen at a slant has the colour of a thinner one | the label's place is searched for both: that thick, and seen straight enough to look it |

## Creative self-assessment

What works: the first frame (a planet with weather nobody has seen), space turning into dusk round it as it clears into a bubble, the
black coming over the film like ink with the stars behind it, the tear, and an end that is the first frame again. What is weakest: the
narration's delivery (left as it is, this pass was for the picture) and the field of grass close to, which one viewer found a little like a
video game.

Two rounds with a fresh reviewer on stills passed 2 of 16 frames, then 3 of 17; every fault named was worked on afterwards. A cold
viewer of the first full build stayed for the hook, said in one sentence what it was about and would watch the start again, but would
have left at 0:39, in the long explanation on one framing. That stretch was made again as a new shot. In a blind
comparison with the old one, shown to another fresh viewer, the new one won clearly, with no second at which they would leave; their one
complaint, left as it is: the silver band under the black is thick and bright, a little like torn paper.

## What was not verified

Playback inside the platform apps; loudness on real devices. The mix was measured, not heard.

## Rebuild

From the repository root: `bin/lockstep voice bubble-storm` then `bin/lockstep build bubble-storm` (see the repository README for setup).
