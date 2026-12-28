# Visual Storyboard — “He Got Shocked by the Sky”

32 sequences · 76.86 s · 1080 × 1920 · 30 fps. The look, story shape and pacing were decided in docs/creative_brief.md. Timestamps are taken from the recorded narration; the animation code reads the same word timings, so picture and voice cannot drift apart.

## Conventions that apply to every sequence

**Canvas.** 1080 × 1920, designed for 9:16. Every shot fills the frame — a photograph, a film clip or a 3D world — and the camera keeps moving through it. Essential text stays inside x 70–1010, y 270–1470 and left of x 950 below y 1000, clear of the platform's own interface.

**Look.** `crimson-corona` — One light, the aurora: crimson over green over black, with brass and firelight for the people. The grade is in the light itself. White captions, the key word in pale brass.. Every picture, clip and render gets one grade: contrast 1, saturate 1, brightness 1.

**Colour language (overlays).** Crimson and green = the aurora's own colours (oxygen high and low) · Blue-white = the spark · White-gold in a wire = current from the sky · Lamplight and screens = now, until they go out · Pale gold = the key word, and who is speaking down the line.

**Type.** Poppins for numbers, stamps and names; Inter for small print.

**Captions.** Poppins 800, 72 px, centred on y 1400, two to four words at a time (99 phrases); the spoken key word takes the key colour, scales up slightly and lifts.

**Media.** `s01_spark` (cg: “s01_spark”, ?); `s01b_dark` (cg: “s01b_dark”, ?); `s10_sparks` (cg: “s10_sparks”, ?); `s11_jars` (cg: “s11_jars”, ?); `s01c_sky` (cg: “s01c_sky”, ?); `s04b_spots` (cg: “s04b_spots”, ?); `s05_plate` (cg: “s05_plate”, ?); `s06_sun` (cg: “s06_sun”, ?); `s07_cloud` (cg: “s07_cloud”, ?); `s02a_dawn` (cg: “s02a_dawn”, ?); `s02_breakfast` (cg: “s02_breakfast”, ?); `s03_watch` (cg: “s03_watch”, ?); `s01_camp` (cg: “s01_camp”, ?); `s08_strike` (cg: “s08_strike”, ?); `s09_wire` (cg: “s09_wire”, ?); `s01d_again` (cg: “s01d_again”, ?); `s12_boston` (cg: “s12_boston”, ?); `s13_portland` (cg: “s13_portland”, ?); `s14_wakes` (cg: “s14_wakes”, ?); `s14b_reply` (cg: “s14b_reply”, ?); `s15_coast` (cg: “s15_coast”, ?); `s20_room` (cg: “s20_room”, ?); `s16_quebec` (cg: “s16_quebec”, ?); `s18_blackout` (cg: “s18_blackout”, ?); `s20b_dark` (cg: “s20b_dark”, ?); `s21_toilet` (cg: “s21_toilet”, ?); `cme-2012` (video: “NASA's Many Views of a Massive CME (23 July 2012, STEREO-A)”, NASA (public domain)); `cme-2012` (video: “NASA's Many Views of a Massive CME (23 July 2012, STEREO-A)”, NASA (public domain)); `s22_next` (cg: “s22_next”, ?); `s22b_warning` (cg: “s22b_warning”, ?); `s23b_smoke` (cg: “s23b_smoke”, ?); `s23_fine` (cg: “s23_fine”, ?). Credits: docs/credits.md.

**Scene changes.** default `cut` (0.3 s); cuts inside a scene are shots, not transitions.

---

## 01 · The spark

**Time:** 0:00.00 → 0:00.90  (0.90 s)  
**Narration:** “In 1859,”  
**Caption phrases:** In 1859,

| | |
|---|---|
| **What fills the frame** | A telegraph operator of 1859, his brow on a wire, an arc from it to a brass instrument, a red sky in the window. |
| **Media** | Path traced (cg/s01_spark.py); the sky is computed curtain by curtain and lights the scene. |
| **Camera** | Push in. |
| **Overlays** | His name. |
| **Timing** | In the air on frame one; again on “spark” and “forehead”. |
| **Transition out** | Hard cut. |
| **Sound** | Arcs, a hit. |
| **Purpose** | Stop the thumb: how is he not dead? |

## 02 · In the window

**Time:** 0:00.90 → 0:02.54  (1.64 s)  
**Narration:** “a spark shot out”  
**Caption phrases:** a spark shot out

| | |
|---|---|
| **What fills the frame** | The same man, black against the red window, struck twice more. |
| **Media** | Path traced (cg/s01b_dark.py); the sky is computed curtain by curtain and lights the scene. |
| **Camera** | Pull back. |
| **Overlays** | None. |
| **Timing** | The arc on “spark” and “forehead”. |
| **Transition out** | Hard cut. |
| **Sound** | Arcs, a rush. |
| **Purpose** | Where he is: under that sky. |

## 03 · The jolt

**Time:** 0:02.54 → 0:03.82  (1.28 s)  
**Narration:** “of this man's forehead.”  
**Caption phrases:** of this man's | forehead.

| | |
|---|---|
| **What fills the frame** | His face as the last one throws him back, hair on end. |
| **Media** | Path traced (cg/s01_spark.py); the sky is computed curtain by curtain and lights the scene. |
| **Camera** | Follow him. |
| **Overlays** | None. |
| **Timing** | He jumps on “forehead”. |
| **Transition out** | Hard cut. |
| **Sound** | A hit. |
| **Purpose** | It hurt. |

## 04 · Nothing plugged in

**Time:** 0:03.82 → 0:06.23  (2.42 s)  
**Narration:** “There wasn't a single power station on Earth.”  
**Caption phrases:** There wasn't | a single | power station | on Earth.

| | |
|---|---|
| **What fills the frame** | A telegraph key throws sparks under a hand. |
| **Media** | Path traced (cg/s10_sparks.py); the sky is computed curtain by curtain and lights the scene. |
| **Camera** | Macro push. |
| **Overlays** | None. |
| **Timing** | An arc on each break. |
| **Transition out** | Hard cut. |
| **Sound** | Arcs, sizzle. |
| **Purpose** | It is impossible. |

## 05 · Jars of acid

**Time:** 0:06.23 → 0:08.30  (2.06 s)  
**Narration:** “His telegraph ran on jars of acid.”  
**Caption phrases:** His telegraph | ran on | jars of acid.

| | |
|---|---|
| **What fills the frame** | Glass jars, zinc, bubbles, the wire that leaves them. |
| **Media** | Path traced (cg/s11_jars.py); the sky is computed curtain by curtain and lights the scene. |
| **Camera** | Slide along. |
| **Overlays** | None. |
| **Timing** | The jars on “jars”. |
| **Transition out** | Hard cut. |
| **Sound** | Fizz, a hum. |
| **Purpose** | What a telegraph ran on; needed later. |

## 06 · It came from the sky

**Time:** 0:08.30 → 0:11.54  (3.25 s)  
**Narration:** “That spark came from the sky. And that was the small storm.”  
**Caption phrases:** That spark | came from | the sky. | And that was | the small storm.

| | |
|---|---|
| **What fills the frame** | Past his shoulder, out through the window, up into the aurora. |
| **Media** | Path traced (cg/s01c_sky.py); the sky is computed curtain by curtain and lights the scene. |
| **Camera** | One flight. |
| **Overlays** | The date: the first storm. |
| **Timing** | The sky swells on “small”. |
| **Transition out** | Hard cut. |
| **Sound** | Rush, a boom. |
| **Purpose** | The promise of a bigger one. |

## 07 · Sunspots

**Time:** 0:11.54 → 0:12.62  (1.08 s)  
**Narration:** “Four days later,”  
**Caption phrases:** Four days later,

| | |
|---|---|
| **What fills the frame** | The great group of spots itself, laid out from his drawing. |
| **Media** | Computed light (cg/s04b_spots.py, engine/light). |
| **Camera** | Push in. |
| **Overlays** | None. |
| **Timing** | Under way. |
| **Transition out** | Hard cut. |
| **Sound** | A rumble, a rush. |
| **Purpose** | What he was looking at. |

## 08 · His drawing

**Time:** 0:12.62 → 0:15.79  (3.16 s)  
**Narration:** “an astronomer is sketching sunspots, when two blinding lights”  
**Caption phrases:** an astronomer | is sketching | sunspots, | when two | blinding lights

| | |
|---|---|
| **What fills the frame** | Carrington's own drawing of the spots; two patches take light. |
| **Media** | carrington-plate (1859, public domain), lit and filmed in 3D. |
| **Camera** | Push into the spots. |
| **Overlays** | His name and the date. |
| **Timing** | They light on “two”. |
| **Transition out** | Match cut to the Sun. |
| **Sound** | Paper, two glass notes. |
| **Purpose** | Evidence. |

## 09 · Two blinding lights

**Time:** 0:15.79 → 0:17.56  (1.78 s)  
**Narration:** “burst out of the Sun. It's just thrown”  
**Caption phrases:** burst out of | the Sun. | It's just thrown

| | |
|---|---|
| **What fills the frame** | The spots he drew: ribbons of white fire, loops, the cloud thrown off. |
| **Media** | Computed light (cg/s06_sun.py, engine/light). |
| **Camera** | Pull back fast. |
| **Overlays** | None. |
| **Timing** | The fire on “burst”. |
| **Transition out** | Hard cut. |
| **Sound** | Breath, hit, rush. |
| **Purpose** | Scale. |

## 10 · Straight at us

**Time:** 0:17.56 → 0:20.87  (3.30 s)  
**Narration:** “a billion tons of electrified gas. Straight at us.”  
**Caption phrases:** a billion tons | of electrified gas. | Straight at us.

| | |
|---|---|
| **What fills the frame** | The cloud falls on a small blue Earth. |
| **Media** | Computed light (cg/s07_cloud.py, engine/light). |
| **Camera** | Rides the front. |
| **Overlays** | “Reaches Earth in” 18 hours, running down. |
| **Timing** | One hour left at the cut. |
| **Transition out** | Hard cut. |
| **Sound** | Ticks, a rise. |
| **Purpose** | A countdown. |

## 11 · Daylight

**Time:** 0:20.87 → 0:23.45  (2.58 s)  
**Narration:** “That night, campers in the Rockies wake up to daylight,”  
**Caption phrases:** That night, | campers in | the Rockies | wake up | to daylight,

| | |
|---|---|
| **What fills the frame** | The camp lit like morning under the brightest sky. |
| **Media** | Path traced (cg/s02a_dawn.py); the sky is computed curtain by curtain and lights the scene. |
| **Camera** | Down from the sky. |
| **Overlays** | Place and date. |
| **Timing** | Under way. |
| **Transition out** | Hard cut. |
| **Sound** | A swell, a fire. |
| **Purpose** | Why they thought it was day. |

## 12 · Breakfast

**Time:** 0:23.45 → 0:24.91  (1.46 s)  
**Narration:** “and start making breakfast.”  
**Caption phrases:** and start making | breakfast.

| | |
|---|---|
| **What fills the frame** | Bacon in a pan, a coffee pot, men up and pointing. |
| **Media** | Path traced (cg/s02_breakfast.py); the sky is computed curtain by curtain and lights the scene. |
| **Camera** | Low slide. |
| **Overlays** | None. |
| **Timing** | The pan on “breakfast”. |
| **Transition out** | Hard cut. |
| **Sound** | Crackle and sizzle. |
| **Purpose** | The absurd detail. |

## 13 · Midnight

**Time:** 0:24.91 → 0:25.78  (0.87 s)  
**Narration:** “It's midnight.”  
**Caption phrases:** It's midnight.

| | |
|---|---|
| **What fills the frame** | A gold watch: just past twelve. |
| **Media** | Path traced (cg/s03_watch.py); the sky is computed curtain by curtain and lights the scene. |
| **Camera** | Macro push. |
| **Overlays** | None. |
| **Timing** | Read on “midnight”. |
| **Transition out** | Cut on an indrawn breath. |
| **Sound** | Ticking, one heartbeat. |
| **Purpose** | The trap closes. |

## 14 · That sky

**Time:** 0:25.78 → 0:27.11  (1.33 s)  
**Narration:** “(no narration)”  
**Caption phrases:** —

| | |
|---|---|
| **What fills the frame** | The camp under a crimson sky, mirrored in the lake (held). |
| **Media** | Path traced (cg/s01_camp.py); the sky is computed curtain by curtain and lights the scene. |
| **Camera** | Tilt up. |
| **Overlays** | None. |
| **Timing** | No words. |
| **Transition out** | Hard cut. |
| **Sound** | The widest swell. |
| **Purpose** | Awe. |

## 15 · The hit

**Time:** 0:27.11 → 0:30.08  (2.97 s)  
**Narration:** “The storm's shaking Earth's magnetic field so hard,”  
**Caption phrases:** The storm's shaking | Earth's | magnetic field | so hard,

| | |
|---|---|
| **What fills the frame** | The cloud crushes the lines of the Earth's field, which ring. |
| **Media** | Computed light (cg/s08_strike.py, engine/light). |
| **Camera** | Orbit in. |
| **Overlays** | None. |
| **Timing** | The hit before “shaking”. |
| **Transition out** | Hard cut. |
| **Sound** | The one great hit. |
| **Purpose** | The cause, seen. |

## 16 · The wires fill

**Time:** 0:30.08 → 0:32.64  (2.57 s)  
**Narration:** “the telegraph wires are filling up with electricity.”  
**Caption phrases:** the telegraph wires | are filling up | with electricity.

| | |
|---|---|
| **What fills the frame** | Poles and wire under the red sky; the current swells, dies, turns. |
| **Media** | Path traced (cg/s09_wire.py); the sky is computed curtain by curtain and lights the scene. |
| **Camera** | Low flight along the line. |
| **Overlays** | None. |
| **Timing** | It glows on “filling” and “electricity”. |
| **Transition out** | Hard cut. |
| **Sound** | A hum and two passes. |
| **Purpose** | From space to a thing you can touch. |

## 17 · He got the small one

**Time:** 0:32.64 → 0:34.13  (1.49 s)  
**Narration:** “Our guy got the small one.”  
**Caption phrases:** Our guy got | the small one.

| | |
|---|---|
| **What fills the frame** | His eye, his brow, the arc. |
| **Media** | Path traced (cg/s01d_again.py); the sky is computed curtain by curtain and lights the scene. |
| **Camera** | Push. |
| **Overlays** | None. |
| **Timing** | The arc on “guy”. |
| **Transition out** | Hard cut. |
| **Sound** | A crack. |
| **Purpose** | One more turn of the screw. |

## 18 · Boston asks

**Time:** 0:34.13 → 0:38.30  (4.16 s)  
**Narration:** “Next morning, Boston messages Portland. Please cut off your battery.”  
**Caption phrases:** Next morning, | Boston messages | Portland. | Please cut off | your battery.

| | |
|---|---|
| **What fills the frame** | Half past eight in the morning: a hand on a brass key. |
| **Media** | Path traced (cg/s12_boston.py); the sky is computed curtain by curtain and lights the scene. |
| **Camera** | Macro slide. |
| **Overlays** | Boston; “their real words, from 1859”. |
| **Timing** | The key sends the very words. |
| **Transition out** | Hard cut. |
| **Sound** | The key, and nothing else. |
| **Purpose** | A calm after the fire. |

## 19 · The dead wire

**Time:** 0:38.30 → 0:43.06  (4.76 s)  
**Narration:** “I will do so. No battery. That wire should be dead.”  
**Caption phrases:** I will do so. | No battery. | That wire | should be dead.

| | |
|---|---|
| **What fills the frame** | Portland: the wire comes off the battery and goes to the ground's post. Nothing moves (held). |
| **Media** | Path traced (cg/s13_portland.py); the sky is computed curtain by curtain and lights the scene. |
| **Camera** | Hold. |
| **Overlays** | Boston: “working with the aid of the aurora alone”. |
| **Timing** | Silence after “dead”. |
| **Transition out** | Hard cut. |
| **Sound** | No music at all. |
| **Purpose** | Will it work? |

## 20 · It wakes

**Time:** 0:43.06 → 0:45.10  (2.05 s)  
**Narration:** “How do you receive my writing?”  
**Caption phrases:** How do you receive | my writing?

| | |
|---|---|
| **What fills the frame** | The sounder hammers with no battery. |
| **Media** | Path traced (cg/s14_wakes.py); the sky is computed curtain by curtain and lights the scene. |
| **Camera** | Along the wire, out. |
| **Overlays** | BOSTON. |
| **Timing** | The first click breaks the silence. |
| **Transition out** | Hard cut. |
| **Sound** | Morse; the music returns. |
| **Purpose** | The payoff. |

## 21 · Much better

**Time:** 0:45.10 → 0:49.55  (4.45 s)  
**Narration:** “Very well indeed. Much better than when the batteries were on.”  
**Caption phrases:** Very well indeed. | Much better | than when | the batteries | were on.

| | |
|---|---|
| **What fills the frame** | Boston's sounder answers. |
| **Media** | Path traced (cg/s14b_reply.py); the sky is computed curtain by curtain and lights the scene. |
| **Camera** | Slow slide. |
| **Overlays** | PORTLAND. |
| **Timing** | The clicks spell the words. |
| **Transition out** | Hard cut. |
| **Sound** | Morse. |
| **Purpose** | Delight. |

## 22 · On the sky

**Time:** 0:49.55 → 0:52.07  (2.53 s)  
**Narration:** “For two hours, they ran the telegraph on the sky.”  
**Caption phrases:** For two hours, | they ran | the telegraph | on the sky.

| | |
|---|---|
| **What fills the frame** | The coast from space: Boston and Portland joined by one thread of light. |
| **Media** | Computed light (cg/s15_coast.py, engine/light). |
| **Camera** | Glide. |
| **Overlays** | Two names; “the aurora, hidden by daylight”. |
| **Timing** | The thread on “telegraph”. |
| **Transition out** | Hard cut. |
| **Sound** | The widest swell since the camp. |
| **Purpose** | Wonder. |

## 23 · Everything plugged in

**Time:** 0:52.07 → 0:55.88  (3.80 s)  
**Narration:** “Which was great, in 1859. Now look at everything plugged in around you.”  
**Caption phrases:** Which was great, | in 1859. | Now look at | everything | plugged in | around you.

| | |
|---|---|
| **What fills the frame** | Plug by plug along a power strip; then a laptop, a phone, a lamp, a city. |
| **Media** | Path traced (cg/s20_room.py); the sky is computed curtain by curtain and lights the scene. |
| **Camera** | Slide, then rises off the plugs. |
| **Overlays** | None. |
| **Timing** | The room opens on “around you”. |
| **Transition out** | Hard cut. |
| **Sound** | A hum, a switch. |
| **Purpose** | It is about you. |

## 24 · Quebec

**Time:** 0:55.88 → 1:01.86  (5.98 s)  
**Narration:** “In 1989, a smaller storm hit Quebec. Six million people went dark, in under two minutes.”  
**Caption phrases:** In 1989, | a smaller storm | hit Quebec. | Six million people | went dark, | in under | two minutes.

| | |
|---|---|
| **What fills the frame** | Quebec's old town goes dark block by block. |
| **Media** | Path traced (cg/s16_quebec.py); the sky is computed curtain by curtain and lights the scene. |
| **Camera** | Crane up. |
| **Overlays** | Place and date. |
| **Timing** | The dark starts on “went”. |
| **Transition out** | Hard cut. |
| **Sound** | Breakers. |
| **Purpose** | It has happened. |

## 25 · 2012

**Time:** 1:01.86 → 1:05.54  (3.69 s)  
**Narration:** “In 2012, the Sun threw a full-size one. It missed us by a week.”  
**Caption phrases:** In 2012, | the Sun threw | a full-size one. | It missed us | by a week.

| | |
|---|---|
| **What fills the frame** | The eruption of 23 July 2012. |
| **Media** | cme-2012 (NASA, public domain). |
| **Camera** | The film's own. |
| **Overlays** | Date and source. |
| **Timing** | The cloud on “missed”. |
| **Transition out** | Hard cut. |
| **Sound** | Rumble, a rush. |
| **Purpose** | Evidence. |

## 26 · If it hadn't

**Time:** 1:05.54 → 1:06.24  (0.70 s)  
**Narration:** “If it hadn't?”  
**Caption phrases:** If it hadn't?

| | |
|---|---|
| **What fills the frame** | The night side of the Earth; its lights go out. |
| **Media** | Computed light (cg/s18_blackout.py, engine/light). City lights: NASA Black Marble. |
| **Camera** | Slow orbit. |
| **Overlays** | None. |
| **Timing** | The wave starts at once. |
| **Transition out** | Hard cut. |
| **Sound** | Breakers, falling. |
| **Purpose** | The stake. |

## 27 · No lights, no phone

**Time:** 1:06.24 → 1:07.97  (1.73 s)  
**Narration:** “No lights. No phone.”  
**Caption phrases:** No lights. | No phone.

| | |
|---|---|
| **What fills the frame** | The same desk: the lamp and the city go, then the phone. |
| **Media** | Path traced (cg/s20b_dark.py); the sky is computed curtain by curtain and lights the scene. |
| **Camera** | Push. |
| **Overlays** | None. |
| **Timing** | Each goes on its word. |
| **Transition out** | Hard cut. |
| **Sound** | A clunk, a click. |
| **Purpose** | Your room. |

## 28 · No flush

**Time:** 1:07.97 → 1:09.56  (1.59 s)  
**Narration:** “You couldn't even flush the toilet.”  
**Caption phrases:** You couldn't | even flush | the toilet.

| | |
|---|---|
| **What fills the frame** | A toilet under a red window; the lever goes down, nothing comes. |
| **Media** | Path traced (cg/s21_toilet.py); the sky is computed curtain by curtain and lights the scene. |
| **Camera** | Hold. |
| **Overlays** | “No power, no pumps”. |
| **Timing** | The lever on “flush” and “toilet”. |
| **Transition out** | Hard cut. |
| **Sound** | The lever, and silence. |
| **Purpose** | The laugh that makes it stick. |

## 29 · Another one

**Time:** 1:09.56 → 1:10.78  (1.21 s)  
**Narration:** “There will be another one.”  
**Caption phrases:** There will be | another one.

| | |
|---|---|
| **What fills the frame** | The Sun, close, loading up. |
| **Media** | Computed light (cg/s22_next.py, engine/light). |
| **Camera** | Push. |
| **Overlays** | None. |
| **Timing** | Under way. |
| **Transition out** | Hard cut. |
| **Sound** | A low swell. |
| **Purpose** | It is coming. |

## 30 · Eighteen hours

**Time:** 1:10.78 → 1:13.03  (2.26 s)  
**Narration:** “We'd get maybe eighteen hours' warning.”  
**Caption phrases:** We'd get maybe | eighteen hours' | warning.

| | |
|---|---|
| **What fills the frame** | The phone: a solar storm, eighteen hours. |
| **Media** | Path traced (cg/s22b_warning.py); the sky is computed curtain by curtain and lights the scene. |
| **Camera** | Push. |
| **Overlays** | None. |
| **Timing** | The alert on “maybe”. |
| **Transition out** | Hard cut. |
| **Sound** | An alert's chime. |
| **Purpose** | What it would look like. |

## 31 · Smoking

**Time:** 1:13.03 → 1:14.34  (1.31 s)  
**Narration:** “And the guy with the spark?”  
**Caption phrases:** And the guy | with the spark?

| | |
|---|---|
| **What fills the frame** | The man against the window as at the start, his hair on end and smoking. |
| **Media** | Path traced (cg/s23b_smoke.py); the sky is computed curtain by curtain and lights the scene. |
| **Camera** | Push. |
| **Overlays** | None. |
| **Timing** | Under way. |
| **Transition out** | Hard cut. |
| **Sound** | A sizzle. |
| **Purpose** | Was he all right? |

## 32 · Totally fine

**Time:** 1:14.34 → 1:16.86  (2.52 s)  
**Narration:** “Totally fine. Which is insane, because”  
**Caption phrases:** Totally fine. | Which is insane, | because

| | |
|---|---|
| **What fills the frame** | The man, hair on end, blinks, and leans in again. |
| **Media** | Path traced (cg/s23_fine.py); the sky is computed curtain by curtain and lights the scene. |
| **Camera** | Back to the first frame. |
| **Overlays** | None. |
| **Timing** | The arc on the last frame. |
| **Transition out** | Loop. |
| **Sound** | A rise, an arc. |
| **Purpose** | The answer, the joke, and round again. |
