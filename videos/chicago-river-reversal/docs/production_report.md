# Production Report — “Chicago Made Its River Run Backwards”

All figures in the numbered sections were measured on the delivered file by `engine/validate.py`; none are targets or estimates.

## 1. Deliverable

`chicago_river_reversal_vertical.mp4` — 58.7 MB, 59.20 s (0:59.2).

| Requirement | Measured | Result |
|---|---|---|
| 1080 × 1920, 9:16 portrait | 1080 × 1920, 9:16 | PASS |
| 30 fps or higher | 30 fps constant, 1776 frames | PASS |
| H.264 video | H264 High @ L4.2, yuv420p, bt709/bt709/bt709 tv, 7.66 Mbps | PASS |
| AAC audio | AAC-LC, 48 kHz, 2 ch, 263 kbps | PASS |
| MP4 container | MP4 (ISO BMFF), index at the front for streaming: yes | PASS |
| 60 s maximum | 59.20 s | PASS |
| Plays without error | full decode, 0 errors | PASS |
| No black frames | 0 black segments detected | PASS |
| Audio and picture in sync | narration lag inside the MP4: 0 ms | PASS |
| Complete, intelligible narration | 151 words; speech recognition on the final mix: 0.64 % word error (1 of 157 tokens once numbers are spelled out) | PASS |
| Burned-in captions | 56 phrases, 1–5 words each, within x [138, 942], y [1185, 1345] | PASS |

## 2. How it was made

| Stage | Method |
|---|---|
| Narration | 151 words, recorded with Kokoro-82M (Apache-2.0 neural TTS, voice `af_heart`, speed 1.15) running locally. |
| Word timing | Read from the voice model’s own phoneme durations: every word boundary is exact to one 25 ms model frame. |
| Pictures | 9 scenes of real photographs, film and 3D, composed on an HTML Canvas (3D by three.js); every frame is a pure function of time and of the narration’s word timings. |
| Rendering | Headless Chromium, 1080 × 1920 native, 1776 frames, each leaving the page as a JPEG (q 0.97). |
| Look | `museum-model-1900`: one colour grade for every picture; the reasoning behind it and the story is in docs/creative_brief.md. |
| Music | Licensed track: “Lightless Dawn” by Kevin MacLeod (CC BY 4.0), from Incompetech, from 0 s; levelled against the voice, ducked under speech, faded in. Chosen from its description, not by ear. |
| Sound design | 24 synthesised cues, emitted by the animation code at the same cue times as the visuals. |
| Media | 4 picture(s), clip(s) and model(s) from free sources: CC BY 3.0: today-timelapse; Public domain: steam-dredge, dynamite-blast, turning-in-1900. Every source, author and licence is in media/credits.json; the credit lines for the description are in docs/credits.md. |
| Mix | Voice lightly compressed and peak-controlled; bed ducked under speech; mastered to −14 LUFS with a look-ahead limiter. |
| Encode | FFmpeg libx264 (CRF, preset slow), BT.709 limited range, 2 s keyframe interval; AAC-LC 256 kbps. |

Versions: ffmpeg version 6.1.1-3ubuntu5 · Node v22.23.5 · Python 3.13.18

## 3. Audio

| Measure | Value |
|---|---|
| Integrated loudness | -14.0 LUFS (target −14) |
| True peak | -2.9 dBTP |
| Loudness range | 2.7 LU |
| Voice above music + effects while speaking | 16.1 dB |
| Music level in pauses vs. under speech | +3.4 dB (ducking) |
| Limiter gain reduction at mastering | 0.0 dB |
| Speaking pace | 190 wpm while speaking; 158 wpm including pauses |

Pacing per beat (`lockstep pacing`): the time each beat has on screen, how fast it is spoken and how long the voice is silent in it (held, pauses of 0.6 s or more).

```
  beat             from      to  length  words   wpm   held  speed
  hook             0.34    5.94    5.6s     12   138   0.0s  1.15
  sewer            5.94   12.79    6.8s     22   205   0.0s  1.15
  typhoid         12.79   16.63    3.8s     10   182   0.0s  1.15
  ridge           16.63   24.42    7.8s     25   206   0.0s  1.15
  cut             24.42   34.76   10.3s     28   192   1.6s  1.03
  dig             34.76   39.52    4.8s     10   212   1.9s  1.15
  dam             39.52   45.18    5.7s     12   167   1.4s  1.15
  missouri        45.18   51.83    6.6s     18   178   0.0s  1.15
  today           51.83   59.19    7.4s     14   192   3.0s  1.15
  length: the beat's time on screen. held: the voice silent for 0.6 s or more. wpm: while speaking.
```

The narration was transcribed back by an independent recogniser (Whisper small.en) on the clean voice track and on the finished mix: 0.64 % and 0.64 % word error. Differences on the final mix: second -> two.

## 4. Caption synchronisation

- Caption timing comes from the voice model’s own phoneme durations, not from word counts.
- Cross-check against a second, unrelated model (Zipformer transducer): 141 of 151 words matched; after removing that recogniser’s constant 115 ms emission delay, the mean deviation is 88 ms and 95 % of words are within 185 ms.
- 56 burned-in phrases (3 on two lines), shortest on screen 0.38 s; `dist/subtitles.srt` carries the same text as reading-length cues.

## 5. Mobile viewing

- Layout (1080 × 1920): every shot fills the frame; essential text stays within y 270–1470 and clear of the right-hand buttons; captions y 1185–1345.
- Captions: Poppins 800, 70 px, highlight mode `color`, widest phrase 804 px.
- `dist/mobile_preview_reels_style.jpg` and `dist/mobile_preview_shorts_style.jpg` show frames at phone size under generic interface overlays. The overlays are approximations built from third-party measurements (neither platform publishes fixed pixel values), drawn conservatively.

## 6. Motion and encode fidelity

FFmpeg’s freeze detector (0.15 % mean change, 0.4 s) reports no holds anywhere in the video.

Encode fidelity against the rendered frames: SSIM 0.9934, PSNR 49.8 dB.

Credit lines the licences require are in docs/credits.md: paste them into the video's description.

## Technical accuracy review

Every line is in the facts table in docs/sources.md, each checked against a page that was read.

| On screen / spoken | Status |
|---|---|
| “January second, 1900” / JAN 2, 1900 | The dam was cut and river water first flowed into the canal on 2 Jan 1900 (MWRD, PBS/WTTW, 99% Invisible; the 1900 plate “Turning in of the water, Jan. 2nd, 1900”). Full flow at Lockport: 17 Jan (the date the Supreme Court gives). |
| “two miles out” / 2 MILES | The 1867 crib, two miles offshore (Wikipedia, 99PI, 1911 Britannica; the stereograph card) |
| “nearly two thousand” / ≈2,000 typhoid deaths in a single year | 1891: 1,997 (Health Department records via the Tribune, Northwestern Public Health Review) |
| “about fifteen feet high” / ≈15 FT | 1911 Britannica “about 15 ft”; ISGS via Wikipedia 12–14 ft. Heights exaggerated in the model, said on screen |
| “twenty-eight miles” / 28 MILES | MWRD, Linda Hall, Shaw Local; Britannica 28.5 |
| “dug below the level of the lake … water runs downhill” | Popular history (Amusing Planet) in so many words; consistent with every other source; a schematic cutaway |
| “Giant machines and dynamite took eight years” / 8 YEARS | PBS/WTTW “eight years”; 99PI dynamite and machines; the 1900 plates (steam dredge, 1000 lb. blast). Sep 1892 – Jan 1900 is 7 y 4 m |
| “fifteen hundred tons of filth a day” | Missouri's claim, quoted from Missouri v. Illinois (1906) |
| “The Supreme Court threw the case out” / CASE DISMISSED | “Bill dismissed without prejudice”, 19 Feb 1906 |
| “A hundred and twenty-six years” / 126 YEARS | 2 Jan 1900 → Nov 2026. Becomes 127 on 2 Jan 2027 |
| The map | A schematic: distances to St. Louis compressed; the ridge's gap along the canal is the Chicago Portage |

## Defects found during QA and fixed

| Found | Cause | Fix |
|---|---|---|
| Rivers invisible from above | the ribbon triangles faced downward and were culled | reversed their winding |
| Typhoid markers, sewage plume, rain and tons never drawn | three.js measures an instanced mesh's bounds once, on the first frame drawn, when they were parked out of sight, then culls them | `frustumCulled = false` on every moving instance set (worth fixing in the engine's `w.instances`) |
| The lake showing through the river channels and the valley | carving 0.16-wide channels into a ground mesh with 0.5-unit vertices; land below lake level | rivers lie flat on the land like a map; the lake sheet covers only the lake |
| A 15-ft ridge unreadable in plan | 15 ft in a 30-mile view | moved the ridge beat into the cutaway, where the hump reads at once |
| The canal hidden under the ridge in plan | the ridge's terrain covered it | a gap in the ridge along the canal's line (the Chicago Portage) |
| Crib read as a silo | from memory | rebuilt from the 1870s stereograph's proportions |
| The 1900 photo and credit lines under the captions | print too tall; credits placed under the prints | smaller print; credits above the prints |
| Video at 60.8 s | pauses | trimmed setup pauses and the tail; every held moment kept ≥ 1.2 s |
| “January 2nd” | possible misreading | written out “second” (the transcriber still prints “2”; the word lasts 0.63 s, i.e. “second”) |
| Real footage under 4 s and talked over | first plan | the time-lapse now runs about 4 s with a 1.1 s held moment |
| Missouri opened on ~0.5 s of near-empty ground | the pull-out started too low | starts high over the city and canal |
| Water under “runs downhill” caption; “126 YEARS” touching the footage | framing | camera raised; footage moved down, credit between |

## Creative self-assessment

Strongest: the real 2 January 1900 photograph landing on “That January morning”, and the cutaway
that shows the lake level carried inland above the canal water — the mechanism in one picture.
Weakest: the Missouri pull-out is a plain beige map (it reads, but it is the least interesting
frame), and the city blocks are a uniform grid. A second pass would give the map a little relief
and texture, and model the canal's stone walls for a closer shot.

## What was not verified

Playback inside the platform apps; loudness on real devices; the mix by ear (measured only).

## Rebuild

From the repository root: `bin/lockstep voice chicago-river-reversal` then `bin/lockstep build chicago-river-reversal` (see the repository README for setup).
