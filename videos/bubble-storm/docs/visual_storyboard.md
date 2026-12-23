# Visual Storyboard — “The Storm on a Soap Bubble”

9 sequences · 59.47 s · 1080 × 1920 · 30 fps. The look, story shape and pacing were decided in docs/creative_brief.md. Timestamps are taken from the recorded narration; the animation code reads the same word timings, so picture and voice cannot drift apart.

## Conventions that apply to every sequence

**Canvas.** 1080 × 1920, designed for 9:16. Every shot fills the frame — a photograph, a film clip or a 3D world — and the camera keeps moving through it. Essential text stays inside x 70–1010, y 270–1470 and left of x 950 below y 1000, clear of the platform's own interface.

**Look.** `dusk-iridescent` — The film's own colours are the only strong ones: everything else is violet dusk and near-black. White captions, the key word in the pale gold of a thinning film.. Every picture, clip and render gets one grade: contrast 1, saturate 1, brightness 1.

**Colour language (overlays).** The film's colours are computed from its thickness and mean nothing else. White = the few labels · Warm gold = the key word in a caption.

**Type.** Poppins for numbers, stamps and names; Inter for small print.

**Captions.** Poppins 800, 72 px, centred on y 1400, two to four words at a time (47 phrases); the spoken key word takes the key colour, scales up slightly and lifts.

**Media.** `s1_planet` (cg: “s1_planet”, ?); `s2_reveal` (cg: “s2_reveal”, ?); `s3_vortex` (cg: “s3_vortex”, ?); `s3b_match` (cg: “s3b_match”, ?); `florence` (video: “Space Station Cameras Capture Views of Hurricane Florence at Landfall (2018)”, Public domain); `s4_drain` (cg: “s4_drain”, ?); `s4b_black` (cg: “s4b_black”, ?); `s5_pop` (cg: “s5_pop”, ?); `s6_field` (cg: “s6_field”, ?). Credits: docs/credits.md.

**Scene changes.** default `cut` (0.3 s); cuts inside a scene are shots, not transitions.

---

## 01 · A planet

**Time:** 0:00.00 → 0:07.94  (7.94 s)  
**Narration:** “This planet has less than a minute to live. Storms are tearing around it, swallowing each other whole. But”  
**Caption phrases:** This planet has | less than a minute | to live. | Storms are tearing | around it, | swallowing each other | whole. | But you could hold

| | |
|---|---|
| **What fills the frame** | A storm world in black space, lit from one side: jets, spirals, eddies merging. |
| **Media** | Path traced (cg/s1_planet.py): the simulated flow, coloured by thin-film interference. |
| **Camera** | Low over the lit limb, then down and close over the storms, never stopping. |
| **Overlays** | None. |
| **Timing** | Under way on frame one; at its closest on “whole”. |
| **Transition out** | Hidden cut: the storm fills the frame on both sides of it. |
| **Sound** | A deep swell, wind that grows with the dive. |
| **Purpose** | Stop the thumb with a world nobody has seen, and start its clock. |

## 02 · It is a bubble

**Time:** 0:07.94 → 0:14.22  (6.29 s)  
**Narration:** “you could hold the whole thing in one hand. It's a soap bubble.”  
**Caption phrases:** the whole thing | in one hand. | It's a soap bubble.

| | |
|---|---|
| **What fills the frame** | The edge comes in, the planet trembles like jelly, and it hangs over a field at dusk. |
| **Media** | Path traced (cg/s2_reveal.py): the simulated flow, coloured by thin-film interference. Reflects a Poly Haven sky (CC0); the field is built in code. |
| **Camera** | Straight back, from the storm to the whole bubble. |
| **Overlays** | None. |
| **Timing** | The tremble starts on “hand”; silence before “It's a soap bubble”. |
| **Transition out** | Hard cut. |
| **Sound** | The music leaves; three glass notes; a swell on “bubble”. |
| **Purpose** | Change what they think they are looking at. |

## 03 · Those storms are real

**Time:** 0:14.22 → 0:22.01  (7.78 s)  
**Narration:** “And those storms are real. Physicists watched them spin up on a bubble. The faster one grew, the stronger it got.”  
**Caption phrases:** And those storms | are real. | Physicists | watched them spin up | on a bubble. | The faster one grew, | the stronger it got.

| | |
|---|---|
| **What fills the frame** | Close on the film, in a dark room: one storm winds itself up until it has an eye. |
| **Media** | Path traced (cg/s3_vortex.py): the simulated flow, coloured by thin-film interference. |
| **Camera** | Straight down towards the eye. |
| **Overlays** | None. |
| **Timing** | Closest on “stronger”. |
| **Transition out** | Hard cut. |
| **Sound** | Air, then a rush under “faster”. |
| **Purpose** | Give the claim a picture. |

## 04 · The real thing

**Time:** 0:22.01 → 0:26.14  (4.13 s)  
**Narration:** “Then they looked at a hundred and seventy-one hurricanes and typhoons.”  
**Caption phrases:** Then they looked at | a hundred and seventy-one | hurricanes and typhoons.

| | |
|---|---|
| **What fills the frame** | Hurricane Florence from the space station, 2018. |
| **Media** | florence (NASA Johnson Space Center, public domain), turned on its side: from orbit there is no up. |
| **Camera** | The station's own drift. |
| **Overlays** | Name, place, year and source. |
| **Timing** | Held through the number of storms. |
| **Transition out** | Dissolve, eye on eye. |
| **Sound** | A breath, a low hit, long wind. |
| **Purpose** | Evidence, at the scale it deserves. |

## 05 · Same pattern

**Time:** 0:26.14 → 0:28.24  (2.10 s)  
**Narration:** “Same pattern.”  
**Caption phrases:** Same pattern.

| | |
|---|---|
| **What fills the frame** | The bubble's storm lies over the hurricane, eye on eye, still turning. |
| **Media** | Path traced (cg/s3b_match.py): the simulated flow, coloured by thin-film interference. |
| **Camera** | Holds as the two eyes meet. |
| **Overlays** | None. |
| **Timing** | The match lands on “same”. |
| **Transition out** | Hard cut. |
| **Sound** | A swell and one glass note. |
| **Purpose** | The point, seen. |

## 06 · The countdown

**Time:** 0:28.24 → 0:36.84  (8.60 s)  
**Narration:** “And the colours? They're its countdown. There's no dye. Each one is a thickness. Blue. Gold. Silver.”  
**Caption phrases:** And the colours? | They're its countdown. | There's no dye. | Each one is | a thickness. | Blue. | Gold. | Silver.

| | |
|---|---|
| **What fills the frame** | The bubble drains: blue below, then gold, then silver near the top. |
| **Media** | Path traced (cg/s4_drain.py): the simulated flow, coloured by thin-film interference. |
| **Camera** | Rising towards the top of the bubble. |
| **Overlays** | The thickness of each colour, pinned to a place on the film that is that thick (found by the same sum the picture uses). |
| **Timing** | Each number on its colour's name (captions step aside). |
| **Transition out** | None: one take. |
| **Sound** | A heartbeat; three glass notes going down. |
| **Purpose** | One idea: colour is thickness. |

## 07 · Black

**Time:** 0:36.84 → 0:50.95  (14.10 s)  
**Narration:** “Thinner and thinner, as the soap slides down. Until the top turns black. That's not a hole. It's soap so thin, light stops bouncing off it. And once the black spreads”  
**Caption phrases:** Thinner and thinner, | as the soap | slides down. | Until the top | turns black. | That's not a hole. | It's soap so thin, | light stops bouncing | off it. | And once the black | spreads

| | |
|---|---|
| **What fills the frame** | The top turns black and the black runs down. |
| **Media** | Path traced (cg/s4_drain.py): the simulated flow, coloured by thin-film interference. |
| **Camera** | Up to the black, then back as it spreads. |
| **Overlays** | “under 30 nm”, pinned to the black. |
| **Timing** | The black arrives on “black”. |
| **Transition out** | None: the same framing. |
| **Sound** | The floor falls away; two heartbeats; a rise. |
| **Purpose** | The strangest true thing in the video. |

## 08 · The pop

**Time:** 0:50.95 → 0:53.62  (2.67 s)  
**Narration:** “Every”  
**Caption phrases:** Every bubble

| | |
|---|---|
| **What fills the frame** | A hole opens, its rim runs round the bubble throwing off drops, and the drops hang in the light. |
| **Media** | Path traced (cg/s5_pop.py): the simulated flow, coloured by thin-film interference. |
| **Camera** | In through the spray. |
| **Overlays** | “slowed down about 100 times”. |
| **Timing** | 0.28 s after the last word; two seconds with nobody talking. |
| **Transition out** | Dissolve. |
| **Sound** | No music: a breath, the pop, hundreds of tiny glass notes. |
| **Purpose** | The held moment of the video. |

## 09 · Every bubble you ever popped

**Time:** 0:53.62 → 0:59.47  (5.85 s)  
**Narration:** “bubble you ever popped had its own weather. So next time you blow one, remember:”  
**Caption phrases:** you ever popped | had its own weather. | So next time | you blow one, | remember:

| | |
|---|---|
| **What fills the frame** | Bubbles on the wind over the field, each with its own storms; one comes to meet us and becomes the planet of the first frame. |
| **Media** | Path traced (cg/s6_field.py): the simulated flow, coloured by thin-film interference. |
| **Camera** | Forward to meet it, ending on the first frame's view. |
| **Overlays** | None. |
| **Timing** | The dissolve ends with the last word. |
| **Transition out** | Loops. |
| **Sound** | A wide swell, soft glass, a rush. |
| **Purpose** | Hand them the line they will repeat, and send them round again. |
