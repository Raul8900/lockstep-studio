# Visual Storyboard — “The Night the Sky Ran the Telegraph”

20 sequences · 86.86 s · 1080 × 1920 · 30 fps. The look, story shape and pacing were decided in docs/creative_brief.md. Timestamps are taken from the recorded narration; the animation code reads the same word timings, so picture and voice cannot drift apart.

## Conventions that apply to every sequence

**Canvas.** 1080 × 1920, designed for 9:16. Every shot fills the frame — a photograph, a film clip or a 3D world — and the camera keeps moving through it. Essential text stays inside x 70–1010, y 270–1470 and left of x 950 below y 1000, clear of the platform's own interface.

**Look.** `crimson-corona` — One light, the aurora: crimson over green over black, with brass and firelight for the people. The grade is in the light itself. White captions, the key word in pale brass.. Every picture, clip and render gets one grade: contrast 1, saturate 1, brightness 1.

**Colour language (overlays).** Crimson and green = the aurora's own colours (oxygen high and low) · White-gold in a wire = current from the sky · Warm gold = the key word, and who is speaking down the line.

**Type.** Poppins for numbers, stamps and names; Inter for small print.

**Captions.** Poppins 800, 72 px, centred on y 1400, two to four words at a time (95 phrases); the spoken key word takes the key colour, scales up slightly and lifts.

**Media.** `s01_camp` (cg: “s01_camp”, ?); `s02_breakfast` (cg: “s02_breakfast”, ?); `s03_watch` (cg: “s03_watch”, ?); `s04_crown` (cg: “s04_crown”, ?); `s05_plate` (cg: “s05_plate”, ?); `s06_sun` (cg: “s06_sun”, ?); `s07_cloud` (cg: “s07_cloud”, ?); `s08_strike` (cg: “s08_strike”, ?); `s09_wire` (cg: “s09_wire”, ?); `s10_sparks` (cg: “s10_sparks”, ?); `s11_forehead` (cg: “s11_forehead”, ?); `s11b_fight` (cg: “s11b_fight”, ?); `s12_boston` (cg: “s12_boston”, ?); `s13_portland` (cg: “s13_portland”, ?); `s14_wakes` (cg: “s14_wakes”, ?); `s14b_reply` (cg: “s14b_reply”, ?); `s15_coast` (cg: “s15_coast”, ?); `s16_quebec` (cg: “s16_quebec”, ?); `s18_blackout` (cg: “s18_blackout”, ?); `cme-2012` (video: “NASA's Many Views of a Massive CME (23 July 2012, STEREO-A)”, NASA (public domain)); `cme-2012` (video: “NASA's Many Views of a Massive CME (23 July 2012, STEREO-A)”, NASA (public domain)); `s19_window` (cg: “s19_window”, ?). Credits: docs/credits.md.

**Scene changes.** default `cut` (0.3 s); cuts inside a scene are shots, not transitions.

---

## 01 · A wrong morning

**Time:** 0:00.00 → 0:04.16  (4.16 s)  
**Narration:** “In 1859, campers high in the Rockies woke to bright daylight.”  
**Caption phrases:** In 1859, | campers high | in the Rockies | woke to | bright daylight.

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

**Time:** 0:04.16 → 0:05.93  (1.77 s)  
**Narration:** “They started making breakfast.”  
**Caption phrases:** They started | making breakfast.

| | |
|---|---|
| **What fills the frame** | Bacon in a pan on the fire, a coffee pot, people up and dressed. |
| **Media** | Path traced (cg/s02_breakfast.py); the sky is computed curtain by curtain and lights the scene. |
| **Camera** | Low slide. |
| **Overlays** | None. |
| **Timing** | The pan on “breakfast”. |
| **Transition out** | Hard cut. |
| **Sound** | Crackle and sizzle. |
| **Purpose** | The absurd detail that makes it true. |

## 03 · Past midnight

**Time:** 0:05.93 → 0:08.11  (2.18 s)  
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

**Time:** 0:08.11 → 0:12.23  (4.11 s)  
**Narration:** “It was the northern lights, so bright you could read by them.”  
**Caption phrases:** It was the | northern lights, | so bright | you could | read by them.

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

**Time:** 0:12.23 → 0:17.26  (5.04 s)  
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

**Time:** 0:17.26 → 0:21.37  (4.11 s)  
**Narration:** “burst out of the Sun. It had fired a cloud of electrified gas at”  
**Caption phrases:** burst out | of the Sun. | It had fired | a cloud of | electrified gas | at Earth,

| | |
|---|---|
| **What fills the frame** | The Sun's surface: two ribbons of white fire, loops, the cloud thrown off. |
| **Media** | Computed light (cg/s06_sun.py, engine/light). |
| **Camera** | Pull back fast. |
| **Overlays** | None. |
| **Timing** | The flash on “burst”; the cloud leaves on “fired”. |
| **Transition out** | Hard cut. |
| **Sound** | Breath, hit, rush. |
| **Purpose** | Scale. |

## 07 · Eighteen hours

**Time:** 0:21.37 → 0:25.50  (4.13 s)  
**Narration:** “Earth, so fast it got here in eighteen hours. When”  
**Caption phrases:** so fast | it got here | in eighteen hours. | When it hit,

| | |
|---|---|
| **What fills the frame** | The cloud crossing the dark to a small blue Earth. |
| **Media** | Computed light (cg/s07_cloud.py, engine/light). |
| **Camera** | Rides the front. |
| **Overlays** | Hours counting to 18. |
| **Timing** | 18 on “eighteen”. |
| **Transition out** | Hard cut on the hit. |
| **Sound** | Eighteen ticks, a rise. |
| **Purpose** | Speed, felt. |

## 08 · The hit

**Time:** 0:25.50 → 0:29.72  (4.22 s)  
**Narration:** “it hit, Earth's magnetic field shook. And every shake shoved”  
**Caption phrases:** Earth's magnetic | field shook. | And every shake | shoved electricity

| | |
|---|---|
| **What fills the frame** | The field crushed, ringing like a struck bell; the crowns light (held). |
| **Media** | Computed light (cg/s08_strike.py, engine/light). |
| **Camera** | Orbit in. |
| **Overlays** | None. |
| **Timing** | The hit on “hit”; it rings after “shook”. |
| **Transition out** | Hard cut. |
| **Sound** | The one great hit, then a long rumble. |
| **Purpose** | The cause, seen. |

## 09 · The longest wires

**Time:** 0:29.72 → 0:33.25  (3.52 s)  
**Narration:** “electricity into the longest wires ever built. The telegraph.”  
**Caption phrases:** into the longest | wires ever built. | The telegraph.

| | |
|---|---|
| **What fills the frame** | Poles and wire under the red sky; light races along the wire over our heads. |
| **Media** | Path traced (cg/s09_wire.py); the sky is computed curtain by curtain and lights the scene. |
| **Camera** | Low flight along the line. |
| **Overlays** | None. |
| **Timing** | A pulse on “electricity”, “longest”, “telegraph”. |
| **Transition out** | Hard cut. |
| **Sound** | A hum and three passes. |
| **Purpose** | From space to a thing you can touch. |

## 10 · Machines spat fire

**Time:** 0:33.25 → 0:35.46  (2.22 s)  
**Narration:** “That week, machines spat fire.”  
**Caption phrases:** That week, | machines | spat fire.

| | |
|---|---|
| **What fills the frame** | A telegraph sounder throws arcs and sparks. |
| **Media** | Path traced (cg/s10_sparks.py); the sky is computed curtain by curtain and lights the scene. |
| **Camera** | Close, unsteady. |
| **Overlays** | None. |
| **Timing** | An arc on each word. |
| **Transition out** | Hard cut. |
| **Sound** | Arcs, sizzle. |
| **Purpose** | Danger. |

## 11 · The forehead

**Time:** 0:35.46 → 0:38.17  (2.70 s)  
**Narration:** “A spark leapt from one operator's forehead.”  
**Caption phrases:** A spark leapt | from one operator's | forehead.

| | |
|---|---|
| **What fills the frame** | An operator in silhouette against a red window; the arc from his forehead. |
| **Media** | Path traced (cg/s11_forehead.py); the sky is computed curtain by curtain and lights the scene. |
| **Camera** | Slow push. |
| **Overlays** | Place and date. |
| **Timing** | The arc on “leapt” and “forehead”. |
| **Transition out** | Hard cut. |
| **Sound** | A crack and a low hit. |
| **Purpose** | The detail they will repeat. |

## 12 · Boston asks

**Time:** 0:38.17 → 0:45.57  (7.41 s)  
**Narration:** “The storm was fighting their batteries. So the next morning, Boston asked Portland something strange. Please cut off your battery.”  
**Caption phrases:** The storm was | fighting their | batteries. | So the next | morning, | Boston asked | Portland | something strange. | “Please cut off | your battery.”

| | |
|---|---|
| **What fills the frame** | Next morning: a brass key on a desk taps by itself to an unseen hand. |
| **Media** | Path traced (cg/s12_boston.py); the sky is computed curtain by curtain and lights the scene. |
| **Camera** | Macro slide. |
| **Overlays** | Place, date, and who speaks. |
| **Timing** | The key sends the very words. |
| **Transition out** | Hard cut. |
| **Sound** | The key, and nothing else. |
| **Purpose** | A calm after the fire. |

## 13 · The dead line

**Time:** 0:45.57 → 0:52.39  (6.81 s)  
**Narration:** “I will do so. With no battery, the line should have gone dead.”  
**Caption phrases:** “I will do so.” | With no battery, | the line | should have | gone dead.

| | |
|---|---|
| **What fills the frame** | Portland: the battery's wire is lifted off and falls to the desk. Everything still (held). |
| **Media** | Path traced (cg/s13_portland.py); the sky is computed curtain by curtain and lights the scene. |
| **Camera** | Hold. |
| **Overlays** | Place, and who speaks. |
| **Timing** | The wire falls after “so”; silence through “dead”. |
| **Transition out** | Hard cut. |
| **Sound** | No music at all. |
| **Purpose** | The question: will it work? |

## 14 · It wakes

**Time:** 0:52.39 → 0:58.12  (5.73 s)  
**Narration:** “We are working with the aid of the aurora alone. How do you receive my writing?”  
**Caption phrases:** “We are working | with the aid of | the aurora alone. | How do you | receive my writing?”

| | |
|---|---|
| **What fills the frame** | The sounder hammers with no battery; the line glows, out of the window to the pole. |
| **Media** | Path traced (cg/s14_wakes.py); the sky is computed curtain by curtain and lights the scene. |
| **Camera** | Along the wire, out. |
| **Overlays** | BOSTON. |
| **Timing** | The first click breaks the silence. |
| **Transition out** | Hard cut. |
| **Sound** | Morse; the music returns under it. |
| **Purpose** | The payoff. |

## 15 · Very well indeed

**Time:** 0:58.12 → 0:59.90  (1.78 s)  
**Narration:** “Very well indeed.”  
**Caption phrases:** “Very well indeed.

| | |
|---|---|
| **What fills the frame** | Boston's sounder answers. |
| **Media** | Path traced (cg/s14b_reply.py); the sky is computed curtain by curtain and lights the scene. |
| **Camera** | Close. |
| **Overlays** | PORTLAND. |
| **Timing** | The clicks spell the words. |
| **Transition out** | Hard cut. |
| **Sound** | Morse. |
| **Purpose** | Delight. |

## 16 · Nothing but the sky

**Time:** 0:59.90 → 1:07.24  (7.34 s)  
**Narration:** “Much better than when the batteries were on. For two hours, they talked on nothing but the sky.”  
**Caption phrases:** Much better | than when | the batteries | were on.” | For two hours, | they talked | on nothing | but the sky.

| | |
|---|---|
| **What fills the frame** | The coast from space: Boston and Portland joined by one thread of light under the aurora (held). |
| **Media** | Computed light (cg/s15_coast.py, engine/light). |
| **Camera** | Glide. |
| **Overlays** | Two names. |
| **Timing** | Held after “sky”. |
| **Transition out** | Hard cut. |
| **Sound** | The widest swell since the crown. |
| **Purpose** | Wonder. |

## 17 · Quebec

**Time:** 1:07.24 → 1:11.37  (4.14 s)  
**Narration:** “In 1989, a solar storm half as strong blacked out Quebec.”  
**Caption phrases:** In 1989, | a solar storm | half as strong | blacked out | Quebec.

| | |
|---|---|
| **What fills the frame** | A winter city under the aurora goes dark block by block. |
| **Media** | Path traced (cg/s16_quebec.py); the sky is computed curtain by curtain and lights the scene. |
| **Camera** | Crane up. |
| **Overlays** | Place and date. |
| **Timing** | The dark starts on “blacked”. |
| **Transition out** | Hard cut. |
| **Sound** | A hum that stops; breakers. |
| **Purpose** | It is about us. |

## 18 · 2012

**Time:** 1:11.37 → 1:17.31  (5.94 s)  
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

## 19 · Everything that plugs in

**Time:** 1:17.31 → 1:21.69  (4.38 s)  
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

## 20 · Check the clock

**Time:** 1:21.69 → 1:26.86  (5.17 s)  
**Narration:** “So if you ever wake up, and it looks like morning, check the clock. Because”  
**Caption phrases:** So if you | ever wake up, | and it looks | like morning, | check the clock. | Because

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
