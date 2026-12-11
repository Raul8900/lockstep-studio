# Visual Storyboard — “The textbook answer for how planes fly is wrong”

11 sequences · 55.01 s · 1080 × 1920 · 30 fps. The look, story shape and pacing were decided in docs/creative_brief.md. Timestamps are taken from the recorded narration; the animation code reads the same word timings, so picture and voice cannot drift apart.

## Conventions that apply to every sequence

**Canvas.** 1080 × 1920, designed for 9:16. Every shot fills the frame — a photograph, a film clip or a 3D world — and the camera keeps moving through it. Essential text stays inside x 70–1010, y 270–1470 and left of x 950 below y 1000, clear of the platform's own interface.

**Look.** `wind-tunnel-dark` — A dark graphite-blue wind tunnel where smoke and pressure glow; the top pulse amber, the bottom pulse cyan; matt wing; white captions with amber key words.. Every picture, clip and render gets one grade: contrast 1.06, saturate 1, brightness 1.

**Colour language (overlays).** Amber = the smoke over the top, lift, and the key words · Blue = the smoke under the wing and air thrown down · Pale blue glow = low pressure · Red = high pressure, the gap, the red line · White = everything else.

**Type.** Inter Display for numbers, stamps and names; Inter for small print.

**Captions.** Inter Display 800, 72 px, centred on y 1265, two to four words at a time (54 phrases); the spoken key word takes the key colour, scales up slightly and lifts.

**3D.** 4 world(s) rendered with three.js; models and skies listed under Media.

**Scene changes.** default `cut` (0.3 s); cuts inside a scene are shots, not transitions.

---

## 01 · Smoke over a wing

**Time:** 0:00.00 → 0:07.03  (7.03 s)  
**Narration:** “In twenty twelve, a Cambridge engineer showed smoke flowing over a wing, and broke the answer most of us learned in school.”  
**Caption phrases:** In twenty twelve, | a Cambridge engineer | showed smoke | flowing over a wing, | and broke the answer | most of us learned | in school.

| | |
|---|---|
| **What fills the frame** | A dark wind-tunnel test section: a pale wing between glass walls, pulses of white smoke pouring over and under it. |
| **Media** | None: the tunnel, the wing and the smoke are built in code; the smoke follows a solved ideal flow round the wing. |
| **Camera** | Starts close on the wing and pulls back to the side view. |
| **Overlays** | Name tag: Cambridge, 2012. |
| **Timing** | The pull-back runs from just after “smoke” to the end of the line. |
| **Transition out** | Hard cut. |
| **Sound** | A swell under the first words; a whoosh into “smoke”. |
| **Purpose** | Open on the evidence itself, moving, in the first second. |

## 02 · The textbook answer

**Time:** 0:07.03 → 0:12.85  (5.82 s)  
**Narration:** “It says air over the curved top has farther to go, so it hurries to meet the air below at the back.”  
**Caption phrases:** It says air over | the curved top | has farther to go, | so it hurries | to meet the air below | at the back.

| | |
|---|---|
| **What fills the frame** | A classroom chalkboard: a wing chalked on, two paths over and under it, two dots that part at the nose and meet at the tail. |
| **Media** | None: drawn in code. |
| **Camera** | Straight on to the board, a slow push in. |
| **Overlays** | Name tag: The textbook answer, “equal transit time”. |
| **Timing** | Each path draws on its own word: “curved”, “farther”, “hurries”, “meet”. |
| **Transition out** | Hard cut. |
| **Sound** | A tick on “curved”; a chime when the dots meet. |
| **Purpose** | State the myth fairly before showing it is wrong. |

## 03 · The race

**Time:** 0:12.85 → 0:17.46  (4.61 s)  
**Narration:** “But the smoke on top doesn't wait. It reaches the back first.”  
**Caption phrases:** But the smoke | on top doesn't wait. | It reaches the back | first.

| | |
|---|---|
| **What fills the frame** | Back in the tunnel: one pulse of smoke, amber over the top, blue underneath. The top reaches the trailing edge first and the flow freezes. |
| **Media** | None: the solver decides who wins. |
| **Camera** | Side view, easing in on the trailing edge. |
| **Overlays** | A hollow ring where the textbook says the top smoke should be; a red bracket for the gap; a pointer: top, already here. |
| **Timing** | The top smoke reaches the trailing edge on “first”; the hold lasts about a second. |
| **Transition out** | Hard cut. |
| **Sound** | A whoosh as the pulse comes in; an impact on “first”. |
| **Purpose** | Show the myth breaking, held long enough to see it. |

## 04 · A Cessna's wing

**Time:** 0:17.46 → 0:21.22  (3.76 s)  
**Narration:** “And a Cessna's wing is barely longer on top. By that”  
**Caption phrases:** And a Cessna's wing | is barely longer | on top. | By that rule,

| | |
|---|---|
| **What fills the frame** | A Cessna 172 on a dark stage; along its wing to the tip, where the section shows; its top and bottom unroll into two nearly equal bars. |
| **Media** | None: modelled in code to the Cessna 172's measured length, span and height. |
| **Camera** | Three-quarter view, then along the wing to the tip. |
| **Overlays** | Name tag: Cessna 172; the two bars; “only about 1.5% longer on top”. |
| **Timing** | The bars unroll on “barely”. |
| **Transition out** | Flash cut on “rule”. |
| **Sound** | A tick on “barely”. |
| **Purpose** | Turn the myth into a number that can be checked. |

## 05 · 700 km/h

**Time:** 0:21.22 → 0:25.09  (3.87 s)  
**Narration:** “rule, it would need seven hundred kilometres an hour just to stay up.”  
**Caption phrases:** it would need | seven hundred | kilometres an hour | just to stay up.

| | |
|---|---|
| **What fills the frame** | A Cessna-style airspeed dial in km/h with its real arcs; the needle sweeps past the red line to 700. |
| **Media** | None. |
| **Camera** | Straight on to the dial, a slow push in. |
| **Overlays** | Big number 700 km/h; never exceed 302 km/h. |
| **Timing** | The needle rests at cruise on “rule” and sweeps on “seven”, landing on “stay”. |
| **Transition out** | Hard cut. |
| **Sound** | A riser under the sweep; an impact as it lands. |
| **Purpose** | Show how absurd the textbook rule is. |

## 06 · Bending the air

**Time:** 0:25.09 → 0:30.78  (5.69 s)  
**Narration:** “What really holds it up: the wing is tilted and curved, so it bends the air downward.”  
**Caption phrases:** What really | holds it up: | the wing is tilted | and curved, | so it bends | the air downward.

| | |
|---|---|
| **What fills the frame** | The tunnel without smoke: streamlines draw themselves round the wing and leave it bent down. |
| **Media** | None. |
| **Camera** | Wide, a slow drift. |
| **Overlays** | The tilt drawn against the oncoming air; a pointer: air bent down. |
| **Timing** | The streamlines draw from “tilted” to “downward”. |
| **Transition out** | Hard cut. |
| **Sound** | A swell on “bends”. |
| **Purpose** | The real cause, in one picture. |

## 07 · Pressure

**Time:** 0:30.78 → 0:37.46  (6.68 s)  
**Narration:** “Air only follows that curve if the pressure on top drops. Less pressure above, more below.”  
**Caption phrases:** Air only follows | that curve | if the pressure | on top drops. | Less pressure above, | more below.

| | |
|---|---|
| **What fills the frame** | The pressure field glows on the tunnel's back wall; arrows pull on the top and push on the bottom, then merge into one lift arrow. |
| **Media** | None: the colours are the solver's pressure. |
| **Camera** | Wide, easing in to the side view. |
| **Overlays** | Labels: less pressure, more pressure, LIFT. |
| **Timing** | The field rises on “drops”; the arrows on “less” and “more”; they merge after “below”, in the hold. |
| **Transition out** | Hard cut. |
| **Sound** | A swell on “drops”; ticks on “less” and “more”; an impact as the lift arrow lands. |
| **Purpose** | The mechanism, with time to see it. |

## 08 · Pulled faster

**Time:** 0:37.46 → 0:42.62  (5.15 s)  
**Narration:** “That low pressure also pulls the top air faster. That's why it wins the race.”  
**Caption phrases:** That low pressure | also pulls | the top air faster. | That's why | it wins the race.

| | |
|---|---|
| **What fills the frame** | The race replayed slower: the top smoke drawn ahead by the low pressure, reaching the trailing edge first. |
| **Media** | None. |
| **Camera** | Side view, easing in. |
| **Overlays** | Pointers: pulled along; first, again. |
| **Timing** | The top smoke reaches the trailing edge on “wins”. |
| **Transition out** | Hard cut. |
| **Sound** | A chime on “wins”. |
| **Purpose** | Close the loop on the race: speed is the result, not the cause. |

## 09 · Push down, pushed up

**Time:** 0:42.62 → 0:46.18  (3.56 s)  
**Narration:** “Push air down, and the air pushes the wing up. On an”  
**Caption phrases:** Push air down, | and the air pushes | the wing up. | On an A three-eighty

| | |
|---|---|
| **What fills the frame** | The tunnel: a broad blue arrow of air thrown down behind the wing, the amber lift arrow up. |
| **Media** | None. |
| **Camera** | Wide, turning to a three-quarter view. |
| **Overlays** | Labels: air pushed down; wing pushed up. |
| **Timing** | The arrows grow on “down” and “up”. |
| **Transition out** | Flash cut on “A”. |
| **Sound** | A whoosh on “down”; an impact on “up”. |
| **Purpose** | Newton's version of the same lift. |

## 10 · 680 kg on a square metre

**Time:** 0:46.18 → 0:51.19  (5.01 s)  
**Narration:** “A three-eighty at takeoff, that's six hundred and eighty kilograms on every square metre.”  
**Caption phrases:** at takeoff, | that's six hundred | and eighty kilograms | on every square metre.

| | |
|---|---|
| **What fills the frame** | An A380 from above on a concrete apron; down to a lit square metre of its wing where weights stack. |
| **Media** | None: modelled in code to the A380's measured span and length. |
| **Camera** | Top view of the whole plane, then down to the tile. |
| **Overlays** | Name tag: Airbus A380, 575 tonnes at takeoff; big number 680 kg on every square metre. |
| **Timing** | The weights drop in from “six” to “kilograms”. |
| **Transition out** | Hard cut. |
| **Sound** | A tick for each weight. |
| **Purpose** | Make the force tangible. |

## 11 · Back to the start

**Time:** 0:51.19 → 0:55.01  (3.82 s)  
**Narration:** “So when someone says the air has to catch up, remember that”  
**Caption phrases:** So when someone says | the air has to | catch up, | remember that

| | |
|---|---|
| **What fills the frame** | The tunnel with smoke pouring over the wing again. |
| **Media** | None. |
| **Camera** | From wide back in to the hook's opening framing. |
| **Overlays** | “the air has to catch up”, struck through. |
| **Timing** | The last frame matches the first. |
| **Transition out** | Loops to the start. |
| **Sound** | A tick on “catch”. |
| **Purpose** | Send the viewer back into the first line. |
