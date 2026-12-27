# Production Report — “The Night the Sky Ran the Telegraph”

All figures in the numbered sections were measured on the delivered file by `engine/validate.py`; none are targets or estimates.

## 1. Deliverable

`sky_telegraph_vertical.mp4` — 186.6 MB, 93.07 s (1:33.1).

| Requirement | Measured | Result |
|---|---|---|
| 1080 × 1920, 9:16 portrait | 1080 × 1920, 9:16 | PASS |
| 30 fps or higher | 30 fps constant, 2792 frames | PASS |
| H.264 video | H264 High @ L4.2, yuv420p, bt709/bt709/bt709 tv, 15.77 Mbps | PASS |
| AAC audio | AAC-LC, 48 kHz, 2 ch, 265 kbps | PASS |
| MP4 container | MP4 (ISO BMFF), index at the front for streaming: yes | PASS |
| 95 s maximum | 93.07 s | PASS |
| Plays without error | full decode, 0 errors | PASS |
| No black frames | 0 black segments detected | PASS |
| Audio and picture in sync | narration lag inside the MP4: 0 ms | PASS |
| Complete, intelligible narration | 236 words; speech recognition on the final mix: 0.4 % word error (1 of 253 tokens once numbers are spelled out) | PASS |
| Burned-in captions | 102 phrases, 1–4 words each, within x [150, 930], y [1320, 1480] | PASS |

## 2. How it was made

| Stage | Method |
|---|---|
| Narration | 236 words, Qwen3-TTS neural TTS (Apache-2.0), voice `designed`, a voice made from a written description, the most natural of several takes kept, synthesised locally. |
| Word timing | Measured on the recording, never estimated from word counts: each take aligned to its own words by a speech model. |
| Path-traced shots | 20 (s01_camp, s02_breakfast, s03_watch, s04_crown, s05_plate, s06_sun, s07_cloud, s08_strike, s09_wire, s10_sparks, s11_forehead, s11b_fight, s12_boston, s13_portland, s14_wakes, s14b_reply, s15_coast, s16_quebec, s18_blackout, s19_window): built in code and rendered with Blender Cycles, on the narration’s word times. |
| Pictures | 7 scenes, composed on an HTML Canvas from path-traced shots, 3D (three.js), drawings and any photographs and film listed under Media; every frame is a pure function of time and of the narration’s word timings. |
| Rendering | Headless Chromium, 1080 × 1920 native, 2792 frames, each leaving the page as a JPEG (q 0.97). |
| Look | `crimson-corona`: one colour grade for every picture; the reasoning behind it and the story is in docs/creative_brief.md. |
| Music | Original score in F# minor, about 86 BPM (wonder palette), written from the moods in video.json and played through the GeneralUser GS sample bank (FluidSynth). |
| Sound design | 565 cues, synthesised (real objects from their physics), emitted by the animation code at the times of the visuals. |
| Media | 1 picture(s), clip(s) and model(s) from free sources: NASA (public domain): cme-2012. Every source, author and licence is in media/credits.json; the credit lines for the description are in docs/credits.md. |
| Mix | Voice lightly compressed and peak-controlled; bed ducked under speech; mastered to −14 LUFS with a look-ahead limiter. |
| Encode | FFmpeg libx264 (CRF, preset slow), BT.709 limited range, 2 s keyframe interval; AAC-LC 256 kbps. |

Versions: ffmpeg version 6.1.1-3ubuntu5 · Node v22.24.0 · Python 3.13.18

## 3. Audio

| Measure | Value |
|---|---|
| Integrated loudness | -14.0 LUFS (target −14) |
| True peak | -4.7 dBTP |
| Loudness range | 3.1 LU |
| Voice above music + effects while speaking | 11.4 dB |
| Music level in pauses vs. under speech | +2.6 dB (ducking) |
| Limiter gain reduction at mastering | 0.0 dB |
| Speaking pace | 180 wpm while speaking; 152 wpm including pauses |

Pacing per beat (`lockstep pacing`): the time each beat has on screen, how fast it is spoken and how long the voice is silent in it (held, pauses of 0.6 s or more).

```
  beat             from      to  length  words   wpm   held  speed
  hook             0.20   13.99   13.8s     34   184   2.7s  1.03
  sun             13.99   28.01   14.0s     39   176   0.7s  1.03
  field           28.01   37.66    9.7s     24   176   1.0s  1.03
  sparks          37.66   49.83   12.2s     29   160   0.8s  1.03
  talk            49.83   72.57   22.7s     55   200   6.3s  1.03
  now             72.57   87.49   14.9s     40   181   1.1s  1.03
  loop            87.49   93.07    5.6s     15   217   1.3s  1.03
  length: the beat's time on screen. held: the voice silent for 0.6 s or more. wpm: while speaking.
```

The narration was transcribed back by an independent recogniser (Whisper small.en) on the clean voice track and on the finished mix: 0.0 % and 0.4 % word error. Differences on the final mix: theyd -> theyve.

## 4. Caption synchronisation

- Caption timing is measured on the recording (each take aligned to its own words by a speech model), not estimated from word counts.
- Cross-check against a second, unrelated model (Zipformer transducer): 231 of 236 words matched; after removing that recogniser’s constant 96 ms emission delay, the mean deviation is 78 ms and 95 % of words are within 204 ms.
- 102 burned-in phrases (0 on two lines), shortest on screen 0.3 s; `dist/subtitles.srt` carries the same text as reading-length cues.

## 5. Mobile viewing

- Layout (1080 × 1920): every shot fills the frame; essential text stays within y 270–1470 and clear of the right-hand buttons; captions y 1320–1480.
- Captions: Poppins 800, 72 px, highlight mode `color`, widest phrase 780 px.
- `dist/mobile_preview_reels_style.jpg` and `dist/mobile_preview_shorts_style.jpg` show frames at phone size under generic interface overlays. The overlays are approximations built from third-party measurements (neither platform publishes fixed pixel values), drawn conservatively.

## 6. Motion and encode fidelity

FFmpeg’s freeze detector (0.15 % mean change, 0.4 s) reports no holds anywhere in the video.

Encode fidelity against the rendered frames: SSIM 0.9821, PSNR 44.0 dB.

## Technical accuracy review

| On screen / spoken | Status |
|---|---|
| The campers' clothes | Coats, waistcoats, shirtsleeves, loose trousers, soft hats, boots: the gold country's dress of 1859 in general, not a record of this party (docs/sources.md) |
| The camp, breakfast, just past midnight | A newspaper letter of 17 September 1859, quoted in Green et al. 2006 (docs/sources.md). The witness slept "in the open air", so there are no tents; the report does not say gold miners, so neither does the script |
| The place | The letter says only the Rocky Mountains. The peaks are the Maroon Bells, from US elevation data: a real place in that range, not a claim that the camp was there |
| The red sky | Red, crimson, white and green streamers and a crown overhead are in the reports. The curtains are computed: oxygen green about 100 to 150 km up, red above it, violet at the lower edge. Their shapes that night are not recorded |
| Carrington's drawing | His own plate, his two patches where he marked them. The fire on them is added |
| The Sun close to, the cloud, the field lines | Built from what is known of such storms; no picture of the 1859 flare exists. The field lines are traced through a real model (tipped dipole, the solar wind's push, a tail), squeezed to 4.3 Earth radii as a simulation of this storm has it, and the Sun stands where it stood at that hour, over Asia. Sizes and speeds are not to scale, and field lines are a way of drawing, not things |
| "electrified gas", eighteen hours | About 17.6 hours |
| "One jumped from an operator's forehead" | F. W. Royce, Washington, 28 August 1859: the first storm of that week, so it is dated on screen. He wrote that he leaned to the sounder against the wall, a hand on its iron plate, his brow on a ground wire: so it is drawn, the spark two or three centimetres long. The face is invented |
| Boston and Portland | Their messages as printed in 1860, shortened, no word changed. The voices are actors |
| Sparks at the key | Prescott's reports have flashes and flame at contacts as they opened. They come only there, only as the lever lifts |
| The storm kept fighting their batteries | One wire, one current: the battery's, then none, then the other way, then both together, along the whole wire at once, and a compass needle under it turning as it would. That a compass lay under that wire is invented; that one swung west and then east during the storm of 28 August is Prescott's |
| Current shown as light | The wires did not glow. Their light is as strong as the current, the same along the whole line, dark at zero |
| The code | The key and sounder spell the words in American Morse, the code those lines used. Which hand, which speed: unknown |
| The desks | A key, a sounder and Grove cells of the period's kind, not those offices' own. Portland's wire goes from the battery to a post for the ground, as Prescott has it. It is full morning, as it was. The steeple in Boston's window is of the Old North Church's kind, simplified: the church had one from about 1806 to 1954. The view is composed, not the office's own |
| "half as strong ... blacked out Quebec" | NASA: a Carrington-class storm is "twice as bad as the March 1989 Quebec blackout". The hotel on the cliff is the Chateau Frontenac, drawn after its general plan, not measured; the town around it is a model, low roofs and few towers as in 1989, not a survey. NASA's account has the whole province dark; that it was floodlit that night, and went dark at that second, is the picture's guess |
| 2012, "a week earlier", "everything that plugs into a wall" | The same NASA page, which says such a storm "could cause" it; the script says "could have". The film is that eruption |
| New England from space, that morning | Daylight, as it was. The aurora is drawn faint over it and labelled as hidden by daylight |
| The night side going dark | An illustration on NASA's map of city lights, not a forecast. The aurora stands over the United States, as far south as such storms bring it |

## Wrong in the first version, corrected in the second

The first version was delivered with the narration directed line by line and with pictures nobody had checked against the sources one by one. The person who asked for it said so:
"the voice intonation is too much and feels very AI", and "there are inaccuracies in the animations". Every shot was then compared with the record.

| It showed | It should show |
|---|---|
| Campers in hoodies | Men dressed as in 1859 |
| A brass-tipped cable for Carrington's pen | A pencil |
| The Sun lighting the Earth from one side and the cloud arriving from another; field lines bent by hand, some crossing | One direction for both, where the Sun stood; lines traced through a model of the field |
| Pulses racing along the telegraph wires | A current that swells, dies and turns round in the whole line at once |
| Arcs a foot long ending in the air | A flash and a flame between the key's contacts as they part |
| A bolt half a metre long from a man at an open desk | Two or three centimetres, from a brow touching the ground wire to the sounder beside it: a few hundred volts leap no further |
| A blue current and a red one meeting in one wire | One current, stronger, null, reversed; a compass that shows it |
| The international Morse code; a spark at every press | American Morse; the spark as the key lifts |
| Portland's wire left hanging, then lying on the desk (no circuit, so no current) | On the post to the ground |
| Low red sun at half past eight; a night sky over New England for a talk that ended at eleven | Full morning in both offices and from space |
| Wires passing through window glass | A porcelain tube through the frame |
| Downtown skyscrapers behind the Chateau Frontenac | The low town that was there |
| The last aurora round the pole only | Over the United States |
| Men of 1859 round a fire outside a present-day window | The same valley, empty |
| Two bright ribbons on an almost unspotted Sun | The spot group Carrington drew, laid out from his drawing, the fire starting between its spots as he marked it |
| A sounder whose lever stopped short of the arch it should strike; keys that pressed themselves | The lever between its two stops; a hand on each key |
| A ring of aurora one colour | Green on the pole's side, red reaching further towards the equator |
| Alpine peaks behind Quebec; loose houses | A low line of hills; closed rows of steep-roofed houses |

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
| Six seconds on one brass key on a grey desk (both cold viewers nearly left there) | the line about the batteries had no picture of its own, and the key's shot no light and no event | a shot of its own (now the compass); the key close, sun on the brass, every tap light down the line |
| Quebec was plain boxes | nothing in it was anywhere | the Chateau Frontenac on its cliff, floodlit, going dark on the word |
| Lights still on while the voice said "shut down everything" | the wave was timed to the end of the shot | timed to the words |
| Every finished frame refused at the build | the two renderers each kept their own rule for "out of date" (engine) | one rule, engine/blender/stamps.py |
| Grain round every soft edge over a painted sky | the mask was never denoised | denoised in the compositor (engine) |
| A film clip that stepped like slides and turned blue halfway | the wrong stretch of it | another stretch, cropped to the eruption |

## Creative self-assessment

These are of the first version; the second was checked shot by shot by a reviewer who knew the subject's sources, not by new viewers. Two cold viewers saw stills every 1.5 s and the subtitles, nothing else. Both stayed to the end, and both told it back in one sentence as it was meant:
operators unplugged their batteries and went on talking on the power of the northern lights. Both liked the loop into the first line.

- Strongest: the first frame, the breakfast at midnight, the spark from the forehead, the glowing wire after the silence, NASA's film.
- Weakest, by both: the calm desk before the request, 0:40 to 0:45 of that version. It was rebuilt after the second test (macro, low sun, a spark at every tap); no third viewer has
  judged the new one.
- Left as they are, knowingly: "bright daylight" is said over a red night (the witnesses' own puzzle, answered at "midnight"); the operator is a silhouette; the coast shot
  holds still for the line it carries; Quebec opens a second chapter after the story's peak; "a week earlier" is said once and not explained.
- 93 s is long for a Short. The length is the calmer reading, the dialogue and its two silences. If retention falls, look first at 1:10.

## What was not verified

The mix was measured, not heard. The voice was chosen by its measured pitch, pace and words, and not by ear, nor set against recordings of real narrators. Playback inside YouTube's own app, and loudness on a real phone, were not checked.

## Rebuild

From the repository root: `bin/lockstep voice sky-telegraph` then `bin/lockstep build sky-telegraph` (see the repository README for setup).
