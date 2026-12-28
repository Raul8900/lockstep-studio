# Production Report — “He Got Shocked by the Sky”

All figures in the numbered sections were measured on the delivered file by `engine/validate.py`; none are targets or estimates.

## 1. Deliverable

`sky_telegraph_vertical.mp4` — 154.3 MB, 76.87 s (1:16.9).

| Requirement | Measured | Result |
|---|---|---|
| 1080 × 1920, 9:16 portrait | 1080 × 1920, 9:16 | PASS |
| 30 fps or higher | 30 fps constant, 2306 frames | PASS |
| H.264 video | H264 High @ L4.2, yuv420p, bt709/bt709/bt709 tv, 15.79 Mbps | PASS |
| AAC audio | AAC-LC, 48 kHz, 2 ch, 264 kbps | PASS |
| MP4 container | MP4 (ISO BMFF), index at the front for streaming: yes | PASS |
| 88 s maximum | 76.87 s | PASS |
| Plays without error | full decode, 0 errors | PASS |
| No black frames | 0 black segments detected | PASS |
| Audio and picture in sync | narration lag inside the MP4: 0 ms | PASS |
| Complete, intelligible narration | 231 words; speech recognition on the final mix: 2.01 % word error (5 of 249 tokens once numbers are spelled out) | PASS |
| Burned-in captions | 99 phrases, 1–4 words each, within x [141, 939], y [1320, 1480] | PASS |

## 2. How it was made

| Stage | Method |
|---|---|
| Narration | 231 words, Qwen3-TTS neural TTS (Apache-2.0), voice `aiden`, the most natural of several takes kept, synthesised locally. |
| Word timing | Measured on the recording, never estimated from word counts: each take aligned to its own words by a speech model. |
| Path-traced shots | 30 (s01_spark, s01c_sky, s01d_again, s01e_crown, s02_breakfast, s02a_dawn, s03_watch, s04b_spots, s05_plate, s06_sun, s07_cloud, s08_strike, s09_wire, s10b_unlit, s11_jars, s12_boston, s13_portland, s13b_idle, s14_wakes, s14b_reply, s15_coast, s16_quebec, s18_blackout, s20_room, s20b_dark, s21_toilet, s22_next, s22b_warning, s23_fine, s23b_smoke): built in code and rendered with Blender Cycles, on the narration’s word times. |
| Pictures | 6 scenes, composed on an HTML Canvas from path-traced shots, 3D (three.js), drawings and any photographs and film listed under Media; every frame is a pure function of time and of the narration’s word timings. |
| Rendering | Headless Chromium, 1080 × 1920 native, 2306 frames, each leaving the page as a JPEG (q 0.97). |
| Look | `crimson-corona`: one colour grade for every picture; the reasoning behind it and the story is in docs/creative_brief.md. |
| Music | Original score in F# minor, about 87 BPM (wonder palette), written from the moods in video.json and played through the GeneralUser GS sample bank (FluidSynth). |
| Sound design | 538 cues, synthesised (real objects from their physics), emitted by the animation code at the times of the visuals. |
| Media | 1 picture(s), clip(s) and model(s) from free sources: NASA (public domain): cme-2012. Every source, author and licence is in media/credits.json; the credit lines for the description are in docs/credits.md. |
| Mix | Voice lightly compressed and peak-controlled; bed ducked under speech; mastered to −14 LUFS with a look-ahead limiter. |
| Encode | FFmpeg libx264 (CRF, preset slow), BT.709 limited range, 2 s keyframe interval; AAC-LC 256 kbps. |

Versions: ffmpeg version 6.1.1-3ubuntu5 · Node v22.24.0 · Python 3.13.18

## 3. Audio

| Measure | Value |
|---|---|
| Integrated loudness | -14.0 LUFS (target −14) |
| True peak | -4.1 dBTP |
| Loudness range | 2.1 LU |
| Voice above music + effects while speaking | 10.7 dB |
| Music level in pauses vs. under speech | +2.1 dB (ducking) |
| Limiter gain reduction at mastering | 0.0 dB |
| Speaking pace | 208 wpm while speaking; 181 wpm including pauses |

Pacing per beat (`lockstep pacing`): the time each beat has on screen, how fast it is spoken and how long the voice is silent in it (held, pauses of 0.6 s or more).

```
  beat             from      to  length  words   wpm   held  speed
  hook             0.13   11.64   11.5s     37   200   0.0s  1.12
  sun             11.64   20.97    9.3s     29   196   0.0s  1.12
  night           20.97   34.23   13.3s     38   200   1.6s  1.12
  talk            34.23   52.15   17.9s     48   179   1.3s  1.12
  now             52.15   69.66   17.5s     56   197   0.0s  1.12
  loop            69.66   76.86    7.2s     23   195   0.0s  1.12
  length: the beat's time on screen. held: the voice silent for 0.6 s or more. wpm: while speaking.
```

The narration was transcribed back by an independent recogniser (Whisper small.en) on the clean voice track and on the finished mix: 2.41 % and 2.01 % word error. Differences on the final mix: ∅ -> and that spark came from.

## 4. Caption synchronisation

- Caption timing is measured on the recording (each take aligned to its own words by a speech model), not estimated from word counts.
- Cross-check against a second, unrelated model (Zipformer transducer): 218 of 231 words matched; after removing that recogniser’s constant 100 ms emission delay, the mean deviation is 66 ms and 95 % of words are within 200 ms.
- 99 burned-in phrases (0 on two lines), shortest on screen 0.27 s; `dist/subtitles.srt` carries the same text as reading-length cues.

## 5. Mobile viewing

- Layout (1080 × 1920): every shot fills the frame; essential text stays within y 270–1470 and clear of the right-hand buttons; captions y 1320–1480.
- Captions: Poppins 800, 72 px, highlight mode `color`, widest phrase 798 px.
- `dist/mobile_preview_reels_style.jpg` and `dist/mobile_preview_shorts_style.jpg` show frames at phone size under generic interface overlays. The overlays are approximations built from third-party measurements (neither platform publishes fixed pixel values), drawn conservatively.

## 6. Motion and encode fidelity

FFmpeg’s freeze detector (0.15 % mean change, 0.4 s) reports no holds anywhere in the video.

Encode fidelity against the rendered frames: SSIM 0.9821, PSNR 44.2 dB.

## Technical accuracy review

| On screen / spoken | Status |
|---|---|
| The campers' clothes | Coats, waistcoats, shirtsleeves, loose trousers, soft hats, boots: the gold country's dress of 1859 in general, not a record of this party (docs/sources.md) |
| The camp, breakfast, just past midnight | A newspaper letter of 17 September 1859, quoted in Green et al. 2006 (docs/sources.md). The witness slept "in the open air", so there are no tents; the report does not say gold miners, so neither does the script |
| The place | The letter says only the Rocky Mountains. The peaks are the Maroon Bells, from US elevation data: a real place in that range, not a claim that the camp was there |
| The red sky | Red, crimson, white and green streamers and a crown overhead are in the reports. The curtains are computed: oxygen green about 100 to 150 km up, red above it, violet at the lower edge. Their shapes that night are not recorded |
| Carrington's drawing | His own plate, his two patches where he marked them. The fire on them is added |
| The Sun close to, the cloud, the field lines | Built from what is known of such storms; no picture of the 1859 flare exists. The field lines are traced through a real model (tipped dipole, the solar wind's push, a tail), squeezed to 4.3 Earth radii as a simulation of this storm has it, and the Sun stands where it stood at that hour, over Asia. Sizes and speeds are not to scale, and field lines are a way of drawing, not things |
| "a billion tons of electrified gas", "straight at us", the hours running out | A large eruption carries about that much; this one took about 17.6 hours (docs/sources.md). The counter on screen runs from 18 |
| "a spark shot out of this man's forehead" | F. W. Royce, Washington, 28 August 1859: the first storm of that week, so it is dated on screen. He wrote that he leaned to the sounder against the wall, his brow grazed a ground wire, he had "a very severe electric shock, which stunned me for an instant", and a man facing him "saw a spark of fire jump from my forehead to the sounder". So it is drawn. Three liberties: the arc is nearly five centimetres long so that it can be seen (its length was not recorded and it was probably shorter); it strikes more than once; and his hair standing on end is a joke. His face, moustache and clothes are invented: no portrait was found |
| "There wasn't a single power station on Earth", "jars of acid" | The first public power stations are of 1881 and 1882. The jars are Grove cells: zinc in dilute sulphuric acid, platinum in nitric. Their green is the light's, not the acid's |
| "that was the small storm", "our guy got the small one" | The storm of 28 August, before the great one of 2 and 3 September |
| The spots on the Sun before the flare | Laid out from Carrington's own drawing: the same spots in the same places. Their texture is what such spots look like, not a record |
| The crown of rays over the spruces | Reports of those nights describe rays closing on a point overhead. Computed, not a record of that night's shapes |
| Smoke off his hair, hair on end | A joke. He wrote of a severe shock that stunned him for an instant, nothing about his hair |
| Boston and Portland | Their messages as printed in 1860, shortened, no word changed; the screen says "shortened". The message thread and its battery icon are a modern way of showing a real exchange: the battery falls to 0% as Portland's wire comes off, not as a measurement. The voices are actors |
| The lit-up Earth that goes dark on "a single" | Today's city lights (NASA Black Marble), taken away to show what 1859 had. The red ring is an illustration of that week's aurora, not a map of it |
| "the telegraph wires are filling up with electricity" | A changing field drives a current through a long wire joined to the ground at both ends |
| Current shown as light | The wires did not glow. Their light is as strong as the current, the same along the whole line, dark at zero |
| The code | The key and sounder spell the words in American Morse, the code those lines used. Which hand, which speed: unknown |
| The desks | A key, a sounder and Grove cells of the period's kind, not those offices' own. Portland's wire goes from the battery to a post for the ground, as Prescott has it. It is full morning, as it was. The steeple in Boston's window is of the Old North Church's kind, simplified: the church had one from about 1806 to 1954. The view is composed, not the office's own |
| "In 1989, a smaller storm hit Quebec. Six million people went dark, in under two minutes" | NASA has the province dark within two minutes, and six million people without power; it rates 1989 below 1859 (docs/sources.md). The hotel is the Chateau Frontenac, drawn after its general plan, not measured; the town is a model. That it was floodlit that night and went out at that second is the picture's |
| "In 2012, the Sun threw a full-size one. It missed us by a week" | NASA on the eruption of 23 July 2012: a week earlier, and the Earth would have been in the way. The film is that eruption, seen from the STEREO-A spacecraft |
| "No lights. No phone. You couldn't even flush the toilet" | What a long power cut takes: city water stands on electric pumps (NASA: "most people wouldn't even be able to flush their toilet"). A tank flushes once; the picture is of the day after |
| "maybe eighteen hours' warning" | The 1859 storm's own travel time, as the shortest a forecast would have. The phone's alert is invented |
| New England from space, that morning | Daylight, as it was. The aurora is drawn faint over it, since daylight hid it, and the screen says it is drawn in. The words on screen are Boston's own, 2 September 1859 |
| The night side going dark | An illustration on NASA's map of city lights, not a forecast |

## What the second version got wrong, corrected in the third

The person who asked for it said the second version changed a voice they liked when only its intonation was wrong, that the script was bland, and that people would skip it. All three were right.

| Second version | Third version |
|---|---|
| Another narrator, lower and flatter | The first version's narrator. His recordings are settled: each sentence kept near his own pitch and its big swings held in, his voice, timing and breath untouched |
| A lesson in order: camp, astronomer, field, wires, call, warning | A man with a spark coming out of his forehead, the question of whether he lived, and the answer in the last line |
| The operator a dark shape at 0:50 | His face, in the first frame |
| Four spoken quotes with name tags | A message thread, his words and theirs, with a battery that empties |
| "Everything that plugs into a wall" | A desk like the viewer's, a phone going dark, a toilet that will not flush |
| Lights that were meant to flicker, swell or go out in step with a cue but froze at one value (an engine fault: only registered ones were recorded) | Every light and glow is recorded as it changes (engine/blender/stage.py) |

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
| The spark started inside his head | its contact point was two centimetres under the skin of the mesh | put on the skin, at the edge of the forehead, so that it crosses open air |
| He sat through an electric shock without noticing | one expression for the whole shot | wide eyes on the arc, then a flinch, then he is thrown back with his eyes screwed up |
| Brows and lashes stayed where they were when the face moved | hair rooted on the resting face | they ride on the skin |
| Bubbles like claw marks in black glass | streaks in three columns, a liquid with no light in it | round bubbles, one by one, in acid lit from behind |
| A wire that lifted itself off its post | nobody in the shot | a hand |
| A toilet lid through the cistern | drawn too long | shorter, hinged |
| A desk with nothing in focus where the story turns to the viewer | the camera went past the power strip | the strip is the subject, everything it feeds behind it |
| Every finished frame refused at the build | the two renderers each kept their own rule for "out of date" (engine) | one rule, engine/blender/stamps.py |
| Grain round every soft edge over a painted sky | the mask was never denoised | denoised in the compositor (engine) |
| A film clip that stepped like slides and turned blue halfway | the wrong stretch of it | another stretch, cropped to the eruption |

## Creative self-assessment

**What works.** The first frame and the first line (both test viewers stopped); the breakfast at midnight; the operators' real words as a message thread; the turn to the viewer's own desk, phone and toilet; the joke and the loop at the end.

**What the viewer's test said.** Two rounds, four fresh AI viewers in all, on filmstrips and subtitles; none of them heard it. The third version beat the second and the first in both rounds. The cold viewer of the last round would stop, would send it to a friend, and might
leave at 0:35, where the story moves to a new place. That spot, and five others, were changed after the round and have been seen by no fresh viewer.

**What is still weak.** The middle, from 0:34 to 0:49, is two desks and a conversation: it depends on the words. The astronomer is never seen, only his drawing. The operator is a computer-made face, good for a second or two, waxy when held. The town of Quebec is a model and looks it.

**The number to read.** "Stayed to watch" at 48 hours for the opening; "Average % viewed" at 7 days for the middle and the loop.

## What was not verified

The mix was measured, not heard. Nobody has listened to the narration for this report: the settled takes were checked by their measured pitch, range, pace and words, not by ear, and not against recordings of real narrators. Playback inside YouTube's own app, and loudness on a real phone, were not checked.

## Rebuild

From the repository root: `bin/lockstep voice sky-telegraph` then `bin/lockstep build sky-telegraph` (see the repository README for setup).
