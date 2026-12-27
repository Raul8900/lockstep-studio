# Visual Storyboard — “The Night the Sky Ran the Telegraph”

21 sequences · 93.07 s · 1080 × 1920 · 30 fps. The look, story shape and pacing were decided in docs/creative_brief.md. Timestamps are taken from the recorded narration; the animation code reads the same word timings, so picture and voice cannot drift apart.

## Conventions that apply to every sequence

**Canvas.** 1080 × 1920, designed for 9:16. Every shot fills the frame — a photograph, a film clip or a 3D world — and the camera keeps moving through it. Essential text stays inside x 70–1010, y 270–1470 and left of x 950 below y 1000, clear of the platform's own interface.

**Look.** `crimson-corona` — One light, the aurora: crimson over green over black, with brass and firelight for the people. The grade is in the light itself. White captions, the key word in pale brass.. Every picture, clip and render gets one grade: contrast 1, saturate 1, brightness 1.

**Colour language (overlays).** Crimson and green = the aurora's own colours (oxygen high and low) · White-gold in a wire = current from the sky · Warm gold = the key word, and who is speaking down the line.

**Type.** Poppins for numbers, stamps and names; Inter for small print.

**Captions.** Poppins 800, 72 px, centred on y 1400, two to four words at a time (102 phrases); the spoken key word takes the key colour, scales up slightly and lifts.

**Media.** `s01_camp` (cg: “s01_camp”, ?); `s02_breakfast` (cg: “s02_breakfast”, ?); `s03_watch` (cg: “s03_watch”, ?); `s04_crown` (cg: “s04_crown”, ?); `s05_plate` (cg: “s05_plate”, ?); `s06_sun` (cg: “s06_sun”, ?); `s07_cloud` (cg: “s07_cloud”, ?); `s08_strike` (cg: “s08_strike”, ?); `s09_wire` (cg: “s09_wire”, ?); `s10_sparks` (cg: “s10_sparks”, ?); `s11_forehead` (cg: “s11_forehead”, ?); `s11b_fight` (cg: “s11b_fight”, ?); `s12_boston` (cg: “s12_boston”, ?); `s13_portland` (cg: “s13_portland”, ?); `s14_wakes` (cg: “s14_wakes”, ?); `s14b_reply` (cg: “s14b_reply”, ?); `s15_coast` (cg: “s15_coast”, ?); `s16_quebec` (cg: “s16_quebec”, ?); `s18_blackout` (cg: “s18_blackout”, ?); `cme-2012` (video: “NASA's Many Views of a Massive CME (23 July 2012, STEREO-A)”, NASA (public domain)); `cme-2012` (video: “NASA's Many Views of a Massive CME (23 July 2012, STEREO-A)”, NASA (public domain)); `s19_window` (cg: “s19_window”, ?). Credits: docs/credits.md.

**Scene changes.** default `cut` (0.3 s); cuts inside a scene are shots, not transitions.

---

## 01 · A wrong morning

**Time:** 0:00.00 → 0:04.96  (4.96 s)  
**Narration:** “In 1859, campers high in the Rockies woke to bright daylight,”  
**Caption phrases:** In 1859, | campers high | in the Rockies | woke to | bright daylight,

| | |
|---|---|
| **What fills the frame** | A camp by a mountain lake at night, bright as day under a crimson and green sky, all of it mirrored in the water. |
| **Media** | Path traced (cg/s01_camp.py); the sky is computed curtain by curtain and lights the scene. |
| **Camera** | Slow push over the lake. |
| **Overlays** | None. |
| **Timing** | Under way on frame one. |
| **Transition out** | Hard cut. |
| **Sound** | Fire, air, a swell. |
| **Purpose** | Stop the thumb: what is wrong with this picture? |

## 02 · Breakfast

**Time:** 0:04.96 → 0:07.05  (2.09 s)  
**Narration:** “and started making breakfast.”  
**Caption phrases:** and started | making breakfast.

| | |
|---|---|
| **What fills the frame** | Bacon in a pan on the fire, a coffee pot, men in 1859 clothes up and pointing. |
| **Media** | Path traced (cg/s02_breakfast.py); the sky is computed curtain by curtain and lights the scene. |
| **Camera** | Low slide. |
| **Overlays** | None. |
| **Timing** | The pan on “breakfast”. |
| **Transition out** | Hard cut. |
| **Sound** | Crackle and sizzle. |
| **Purpose** | The absurd detail that makes it true. |

## 03 · Past midnight

**Time:** 0:07.05 → 0:09.23  (2.18 s)  
**Narration:** “It was just past midnight.”  
**Caption phrases:** It was just | past midnight.

| | |
|---|---|
| **What fills the frame** | A gold watch: five past twelve. |
| **Media** | Path traced (cg/s03_watch.py); the sky is computed curtain by curtain and lights the scene. |
| **Camera** | Macro push. |
| **Overlays** | None. |
| **Timing** | Read on “midnight”. |
| **Transition out** | Cut on an indrawn breath. |
| **Sound** | Ticking, one heartbeat. |
| **Purpose** | The trap closes. |

## 04 · The crown

**Time:** 0:09.23 → 0:12.91  (3.68 s)  
**Narration:** “They'd been woken by the northern lights, so bright you could read by them.”  
**Caption phrases:** They'd been | woken by | the northern lights, | so bright | you could | read by them.

| | |
|---|---|
| **What fills the frame** | Straight up: rays closing on one point overhead. |
| **Media** | Path traced (cg/s04_crown.py); the sky is computed curtain by curtain and lights the scene. |
| **Camera** | Tilt up and slow roll. |
| **Overlays** | None. |
| **Timing** | Held after “lights”. |
| **Transition out** | Hard cut. |
| **Sound** | The widest swell. |
| **Purpose** | Awe. |

## 05 · His drawing

**Time:** 0:12.91 → 0:17.72  (4.81 s)  
**Narration:** “The day before, an astronomer had seen two beads of white fire”  
**Caption phrases:** The day before, | an astronomer | had seen | two beads | of white fire

| | |
|---|---|
| **What fills the frame** | Carrington's own drawing of the spots; the two patches he marked take light. |
| **Media** | carrington-plate (1859, public domain), lit and filmed in 3D. |
| **Camera** | Push into the spots. |
| **Overlays** | His name and the date. |
| **Timing** | They light on “beads”. |
| **Transition out** | Match cut: the two patches become the two ribbons. |
| **Sound** | Paper, two glass notes. |
| **Purpose** | Evidence. |

## 06 · Two beads of fire

**Time:** 0:17.72 → 0:22.05  (4.33 s)  
**Narration:** “burst from the Sun. With them came a cloud of electrified gas,”  
**Caption phrases:** burst from | the Sun. | With them came | a cloud of | electrified gas,

| | |
|---|---|
| **What fills the frame** | The Sun's surface with the spot group he drew: two ribbons of white fire between the spots, loops, the cloud thrown off. |
| **Media** | Computed light (cg/s06_sun.py, engine/light). |
| **Camera** | Pull back fast. |
| **Overlays** | None. |
| **Timing** | The fire on “burst”; the cloud leaves on “came”. |
| **Transition out** | Hard cut. |
| **Sound** | Breath, hit, rush. |
| **Purpose** | Scale. |

## 07 · Eighteen hours

**Time:** 0:22.05 → 0:28.16  (6.12 s)  
**Narration:** “aimed at Earth. It usually takes days to get here. This one took eighteen hours. When”  
**Caption phrases:** aimed at Earth. | It usually | takes days | to get here. | This one took | eighteen hours. | When it hit,

| | |
|---|---|
| **What fills the frame** | The cloud crossing the dark, from the Sun's side, to a small blue Earth. |
| **Media** | Computed light (cg/s07_cloud.py, engine/light). |
| **Camera** | Rides the front. |
| **Overlays** | Hours counting to 18. |
| **Timing** | 18 on “eighteen”. |
| **Transition out** | Hard cut on the hit. |
| **Sound** | Eighteen ticks, a rise. |
| **Purpose** | Speed, felt. |

## 08 · The hit

**Time:** 0:28.16 → 0:32.51  (4.35 s)  
**Narration:** “it hit, Earth's magnetic field shook. And a shaking magnetic field”  
**Caption phrases:** Earth's magnetic | field shook. | And a shaking | magnetic field

| | |
|---|---|
| **What fills the frame** | The cloud piles up in a bright bow in front of the field; the field is pressed in on that side and rings like a struck bell (held). |
| **Media** | Computed light (cg/s08_strike.py, engine/light). |
| **Camera** | Orbit in. |
| **Overlays** | None. |
| **Timing** | The hit on “hit”; it rings after “shook”. |
| **Transition out** | Hard cut. |
| **Sound** | The one great hit, then a long rumble. |
| **Purpose** | The cause, seen. |

## 09 · Any long wire

**Time:** 0:32.51 → 0:37.31  (4.80 s)  
**Narration:** “pushes electricity through any long wire. In 1859, that meant the telegraph.”  
**Caption phrases:** pushes electricity | through any | long wire. | In 1859, | that meant | the telegraph.

| | |
|---|---|
| **What fills the frame** | Poles and wire under the red sky; the wire brightens and dims as the current swings. |
| **Media** | Path traced (cg/s09_wire.py); the sky is computed curtain by curtain and lights the scene. |
| **Camera** | Low flight along the line. |
| **Overlays** | None. |
| **Timing** | It glows from “electricity”. |
| **Transition out** | Hard cut. |
| **Sound** | A hum and three passes. |
| **Purpose** | From space to a thing you can touch. |

## 10 · Spitting sparks

**Time:** 0:37.31 → 0:41.31  (3.99 s)  
**Narration:** “That week, telegraph machines had been spitting sparks.”  
**Caption phrases:** That week, | telegraph machines | had been | spitting sparks.

| | |
|---|---|
| **What fills the frame** | A telegraph key under an operator's hand; each time it opens, a white arc and a shower of sparks between its contacts. |
| **Media** | Path traced (cg/s10_sparks.py); the sky is computed curtain by curtain and lights the scene. |
| **Camera** | Close. |
| **Overlays** | None. |
| **Timing** | An arc on each break. |
| **Transition out** | Hard cut. |
| **Sound** | Arcs, sizzle. |
| **Purpose** | Danger. |

## 11 · The forehead

**Time:** 0:41.31 → 0:44.23  (2.92 s)  
**Narration:** “One jumped from an operator's forehead. The”  
**Caption phrases:** One jumped from | an operator's | forehead. | The storm

| | |
|---|---|
| **What fills the frame** | An operator against a red window, a hand on the sounder's iron plate, his brow at the ground wire; a spark two or three centimetres long. |
| **Media** | Path traced (cg/s11_forehead.py); the sky is computed curtain by curtain and lights the scene. |
| **Camera** | Slow push. |
| **Overlays** | Place and date. |
| **Timing** | The spark on “jumped”. |
| **Transition out** | Hard cut. |
| **Sound** | A crack and a low hit. |
| **Purpose** | The detail they will repeat. |

## 12 · The fight

**Time:** 0:44.23 → 0:46.25  (2.02 s)  
**Narration:** “storm kept fighting their batteries.”  
**Caption phrases:** kept fighting | their batteries.

| | |
|---|---|
| **What fills the frame** | The battery's wire over a compass: the needle swings east, west, east as the storm pulls with and against the battery. |
| **Media** | Path traced (cg/s11b_fight.py); the sky is computed curtain by curtain and lights the scene. |
| **Camera** | Push in from above. |
| **Overlays** | None. |
| **Timing** | It turns over on “fighting”. |
| **Transition out** | Hard cut. |
| **Sound** | Hum, a needle's tick. |
| **Purpose** | The question behind the idea. |

## 13 · Boston asks

**Time:** 0:46.25 → 0:51.68  (5.43 s)  
**Narration:** “So that Friday morning, Boston asked Portland something strange. Please cut off your battery.”  
**Caption phrases:** So that | Friday morning, | Boston asked | Portland | something strange. | “Please cut off | your battery.”

| | |
|---|---|
| **What fills the frame** | Friday, half past eight in the morning: a hand on a brass key taps the words in American Morse. |
| **Media** | Path traced (cg/s12_boston.py); the sky is computed curtain by curtain and lights the scene. |
| **Camera** | Macro slide. |
| **Overlays** | Place, date, and who speaks. |
| **Timing** | The key sends the very words. |
| **Transition out** | Hard cut. |
| **Sound** | The key, and nothing else. |
| **Purpose** | A calm after the fire. |

## 14 · The dead line

**Time:** 0:51.68 → 0:57.97  (6.29 s)  
**Narration:** “I will do so. With no battery, the line should have gone dead.”  
**Caption phrases:** “I will do so.” | With no battery, | the line | should have | gone dead.

| | |
|---|---|
| **What fills the frame** | Portland: the wire is lifted off the battery and set on the post that goes to the ground. Everything still (held). |
| **Media** | Path traced (cg/s13_portland.py); the sky is computed curtain by curtain and lights the scene. |
| **Camera** | Hold. |
| **Overlays** | Place, “to the ground”, and who speaks. |
| **Timing** | The wire lands on “battery”; silence through “dead”. |
| **Transition out** | Hard cut. |
| **Sound** | No music at all. |
| **Purpose** | The question: will it work? |

## 15 · It wakes

**Time:** 0:57.97 → 1:03.56  (5.59 s)  
**Narration:** “We are working with the aid of the aurora alone. How do you receive my writing?”  
**Caption phrases:** “We are working | with the aid of | the aurora alone. | How do you | receive my writing?”

| | |
|---|---|
| **What fills the frame** | The sounder hammers with no battery; the current comes in along the street's line, down to the desk. |
| **Media** | Path traced (cg/s14_wakes.py); the sky is computed curtain by curtain and lights the scene. |
| **Camera** | Along the wire, out. |
| **Overlays** | FROM BOSTON. |
| **Timing** | The first click breaks the silence. |
| **Transition out** | Hard cut. |
| **Sound** | Morse; the music returns under it. |
| **Purpose** | The payoff. |

## 16 · Very well indeed

**Time:** 1:03.56 → 1:05.69  (2.14 s)  
**Narration:** “Very well indeed.”  
**Caption phrases:** “Very well indeed.

| | |
|---|---|
| **What fills the frame** | Boston's sounder answers. |
| **Media** | Path traced (cg/s14b_reply.py); the sky is computed curtain by curtain and lights the scene. |
| **Camera** | Close. |
| **Overlays** | FROM PORTLAND. |
| **Timing** | The clicks spell the words. |
| **Transition out** | Hard cut. |
| **Sound** | Morse. |
| **Purpose** | Delight. |

## 17 · Nothing but the sky

**Time:** 1:05.69 → 1:12.47  (6.78 s)  
**Narration:** “Much better than when the batteries were on. For two hours, they talked on nothing but the sky.”  
**Caption phrases:** Much better | than when | the batteries | were on.” | For two hours, | they talked | on nothing | but the sky.

| | |
|---|---|
| **What fills the frame** | The coast from space that morning: Boston and Portland joined by one thread of light, the aurora drawn in to the north (held). |
| **Media** | Computed light (cg/s15_coast.py, engine/light). |
| **Camera** | Glide. |
| **Overlays** | Two names; “the aurora is drawn in: daylight hid it”. |
| **Timing** | Held after “sky”. |
| **Transition out** | Hard cut. |
| **Sound** | The widest swell since the crown. |
| **Purpose** | Wonder. |

## 18 · Quebec

**Time:** 1:12.47 → 1:17.20  (4.73 s)  
**Narration:** “In 1989, a solar storm half as strong blacked out Quebec.”  
**Caption phrases:** In 1989, | a solar storm | half as strong | blacked out | Quebec.

| | |
|---|---|
| **What fills the frame** | Quebec's old town and the Chateau Frontenac under the aurora, in winter, go dark block by block. |
| **Media** | Path traced (cg/s16_quebec.py); the sky is computed curtain by curtain and lights the scene. |
| **Camera** | Crane up. |
| **Overlays** | Place and date. |
| **Timing** | The dark starts on “blacked”. |
| **Transition out** | Hard cut. |
| **Sound** | A hum that stops; breakers. |
| **Purpose** | It is about us. |

## 19 · 2012

**Time:** 1:17.20 → 1:22.93  (5.73 s)  
**Narration:** “In 2012, one just as strong crossed Earth's path. A week earlier, it would have”  
**Caption phrases:** In 2012, | one just | as strong | crossed | Earth's path. | A week earlier, | it would have

| | |
|---|---|
| **What fills the frame** | The eruption of 23 July 2012. |
| **Media** | cme-2012 (NASA, STEREO-A, public domain). |
| **Camera** | The film's own. |
| **Overlays** | Date and source. |
| **Timing** | The blast on “crossed”. |
| **Transition out** | Hard cut. |
| **Sound** | Rumble, a rise. |
| **Purpose** | Evidence. |

## 20 · Everything that plugs in

**Time:** 1:22.93 → 1:27.37  (4.44 s)  
**Narration:** “hit us, and it could have shut down everything that plugs into a wall.”  
**Caption phrases:** hit us, | and it could have | shut down | everything | that plugs | into a wall.

| | |
|---|---|
| **What fills the frame** | The night side of the Earth; its city lights go out in a wave. |
| **Media** | Computed light (cg/s18_blackout.py, engine/light). City lights: NASA Black Marble. |
| **Camera** | Slow orbit. |
| **Overlays** | None. |
| **Timing** | The wave starts on “shut”. |
| **Transition out** | Hard cut. |
| **Sound** | Breakers, falling. |
| **Purpose** | The stake. |

## 21 · Check the clock

**Time:** 1:27.37 → 1:33.07  (5.71 s)  
**Narration:** “So if you ever wake up and it looks like morning, check the clock. Because”  
**Caption phrases:** So if you | ever wake up | and it looks | like morning, | check the clock. | Because

| | |
|---|---|
| **What fills the frame** | A clock on a dark sill at five past midnight, a red morning in the window; out over the sill to the first frame. |
| **Media** | Path traced (cg/s19_window.py); the sky is computed curtain by curtain and lights the scene. |
| **Camera** | Push through the window. |
| **Overlays** | None. |
| **Timing** | Arrives on frame one on “because”. |
| **Transition out** | Loop. |
| **Sound** | Ticking; the fire again. |
| **Purpose** | Send them round once more. |
