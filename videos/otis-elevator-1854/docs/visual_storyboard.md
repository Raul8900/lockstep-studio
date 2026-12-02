# Visual Storyboard — “He Cut His Own Elevator Rope in 1854”

8 sequences · 59.22 s · 1080 × 1920 · 30 fps. The look, story shape and pacing were decided in docs/creative_brief.md. Timestamps are taken from the recorded narration; the animation code reads the same word timings, so picture and voice cannot drift apart.

## Conventions that apply to every sequence

**Canvas.** 1080 × 1920, designed for 9:16. Every shot fills the frame — a photograph, a film clip or a 3D world — and the camera keeps moving through it. Essential text stays inside x 70–1010, y 270–1470 and left of x 950 below y 1000, clear of the platform's own interface.

**Look.** `crystal-palace-brass` — An 1850s exhibition hall in warm paper and cast-iron tones, like the lithograph it is built from: soft daylight through the dome, matt timber and iron, one bright brass hero (the spring and its teeth). The film world does its own light, so the 2D finish is light: a small warm tint that also pulls the 2010 photograph of the Broadway store toward the period. White captions with the key word in brass.. Every picture, clip and render gets one grade: contrast 1.04, saturate 0.9, brightness 1, tint #8A6A3A, tintAmount 0.05.

**Colour language (overlays).** Brass = the key word, the spring's ends, the teeth and the number to remember · Blue = the rope's pull · Red = the hoist with no brake · White = everything else.

**Type.** Inter Display for numbers, stamps and names; Inter for small print.

**Captions.** Inter Display 800, 72 px, centred on y 1265, two to four words at a time (63 phrases); the spoken key word takes the key colour, scales up slightly and lifts.

**Media.** `otis-portrait` (image: “Elisha Graves Otis, portrait engraving”, Public domain); `crystal-palace` (image: “Interior view of the New York Crystal Palace, 1853 (Library of Congress)”, Public domain); `haughwout` (image: “Cast Iron Haughwout Building (2010)”, CC BY 2.0). Credits: docs/credits.md.

**3D.** 1 world(s) rendered with three.js; models and skies listed under Media.

**Scene changes.** default `cut` (0.3 s); cuts inside a scene are shots, not transitions.

---

## 01 · The axe in the rope

**Time:** 0:00.00 → 0:06.25  (6.25 s)  
**Narration:** “In 1854, Elisha Otis rode a platform above a crowd, and ordered its only rope cut.”  
**Caption phrases:** In 1854, | Elisha Otis | rode a platform | above a crowd, | and ordered | its only rope cut.

| | |
|---|---|
| **What fills the frame** | Looking down past the axeman's blade in the rope to Otis on the platform, the bent wagon spring and both toothed posts; then the crowd below and Otis giving the signal. |
| **Media** | None: built in 3D (animated Otis, axeman, about 150 spectators). |
| **Camera** | Slow motion on the first frames, a crane up from the crowd, a close shot of Otis's raised arm. |
| **Overlays** | 1854 (brass); name tag: Elisha Otis, New York, 1854; pointer: THE ONLY ROPE. |
| **Timing** | The rope parts in the first second; we cut away before the catch. |
| **Transition out** | Flash. |
| **Sound** | A slice, a rope rip, crowd murmur. |
| **Purpose** | Show the payoff moving and leave the question open: does he fall? |

## 02 · The mechanic

**Time:** 0:06.25 → 0:13.48  (7.22 s)  
**Narration:** “He wasn't a showman. He was a bed-factory mechanic, with a hoist he said couldn't fall. Almost nobody bought one.”  
**Caption phrases:** He wasn't | a showman. | He was a | bed-factory mechanic, | with a hoist | he said | couldn't fall. | Almost nobody | bought one.

| | |
|---|---|
| **What fills the frame** | His real engraved portrait, then Otis in his bed-factory workshop beside a small hoist nobody buys. |
| **Media** | otis-portrait (public domain engraving); the rest built in 3D. |
| **Camera** | Slow push on the portrait; a slow dolly round the workshop. |
| **Overlays** | Name tag: Elisha Graves Otis, 1811-1861, engraving; stamp: MECHANIC. |
| **Timing** | Portrait until “mechanic”; the workshop after. |
| **Transition out** | Cut. |
| **Sound** | A page flip; a soft tick on “nobody”. |
| **Purpose** | Put the man on screen and why nobody trusted hoists. |

## 03 · No brake

**Time:** 0:13.48 → 0:17.47  (3.99 s)  
**Narration:** “Back then, if a hoist rope snapped, the platform just fell.”  
**Caption phrases:** Back then, | if a hoist rope | snapped, | the platform | just fell.

| | |
|---|---|
| **What fills the frame** | An old hoist with no spring: its rope snaps and the platform falls the whole way, a worker below. |
| **Media** | None: built in 3D. |
| **Camera** | Wide and side on, tilting down with the fall. |
| **Overlays** | Pointer: NO BRAKE (red). |
| **Timing** | Rope snaps on “snapped”; the crash on “fell”. |
| **Transition out** | Cut. |
| **Sound** | A rip and a heavy impact. |
| **Purpose** | Raise the stakes before the demo. |

## 04 · The demonstration

**Time:** 0:17.47 → 0:28.44  (10.98 s)  
**Narration:** “So at New York's Crystal Palace, he went up, and gave the signal. It dropped a few inches, and stopped. He bowed. All safe, gentlemen. All safe.”  
**Caption phrases:** So at New York's | Crystal Palace, | he went up, | and gave the signal. | It dropped | a few inches, | and stopped. | He bowed. | All safe, | gentlemen. | All safe.

| | |
|---|---|
| **What fills the frame** | The 1853 Crystal Palace lithograph, then the platform rising above the crowd; the signal, the axe, the drop and the catch; Otis bows and doffs his hat. |
| **Media** | crystal-palace (Library of Congress, public domain); the rest built in 3D. |
| **Camera** | Pan on the print; a crane up from the crowd; a long-lens drop; a close shot of the end on its tooth; over his shoulder to the cheering crowd. |
| **Overlays** | A brass measure and the stamp A FEW INCHES; the quote “All safe, gentlemen.” |
| **Timing** | The axe hits just before “dropped”; the catch on “stopped”; the bow on “bowed”. |
| **Transition out** | Cut. |
| **Sound** | A slice, a clack on the catch, cheering on “safe”. |
| **Purpose** | Answer the hook. |

## 05 · The trick

**Time:** 0:28.44 → 0:47.92  (19.48 s)  
**Narration:** “The trick: a steel wagon spring on top, the rope tied to its middle. The rope's pull bent it into an arch, keeping its ends clear. Each post had a row of iron teeth. Cut the rope, and the spring snaps flat. Its ends shoot out, and catch a tooth. Losing the rope sets the brake.”  
**Caption phrases:** The trick: | a steel | wagon spring | on top, | the rope tied | to its middle. | The rope's pull | bent it | into an arch, | keeping its ends | clear. | Each post had | a row of | iron teeth. | Cut the rope, | and the spring | snaps flat. | Its ends shoot out, | and catch a tooth. | Losing the rope | sets the brake.

| | |
|---|---|
| **What fills the frame** | The mechanism alone on a plain backdrop: the leaf spring, the knot, the arch, the gap, the teeth, the cut, the snap flat; a slowed front close-up of an end landing on a tooth; then the whole hoist again. |
| **Media** | None: built in 3D. |
| **Camera** | High three-quarter shots, a wide square-on view of both posts, a slow front close-up. |
| **Overlays** | WAGON SPRING, ROPE TIED HERE, PULL (blue), CLEAR, IRON TEETH, a cut slash, SNAP, LOCKED, NO ROPE = BRAKE ON. |
| **Timing** | Each step is on screen just before it is said. |
| **Transition out** | Flash. |
| **Sound** | A creak on the pull, a slice, a flip on the snap, a clack on “tooth”. |
| **Purpose** | Make the mechanism plain, one step at a time. |

## 06 · Broadway, 1857

**Time:** 0:47.92 → 0:53.09  (5.17 s)  
**Narration:** “In 1857, a Broadway store put one in for its shoppers.”  
**Caption phrases:** In 1857, | a Broadway store | put one in | for its shoppers.

| | |
|---|---|
| **What fills the frame** | The Haughwout Building's cast-iron facade. |
| **Media** | haughwout (Tony Hisgett, CC BY 2.0). |
| **Camera** | Slow tilt up the facade. |
| **Overlays** | 1857 (brass); name tag: Haughwout Building, Broadway, Photo: Tony Hisgett, CC BY 2.0. |
| **Timing** | 1857 on “1857”; the tag on “Broadway”. |
| **Transition out** | Cut. |
| **Sound** | A page flip; a chime on 1857. |
| **Purpose** | Show the first customer. |

## 07 · Still grabbing the rails

**Time:** 0:53.09 → 0:57.30  (4.21 s)  
**Narration:** “Today's elevators still grab their rails if a car falls too fast.”  
**Caption phrases:** Today's elevators | still grab | their rails | if a car | falls too fast.

| | |
|---|---|
| **What fills the frame** | A modern car in its shaft; the safety wedges grab the guide rail with sparks. |
| **Media** | None: built in 3D. |
| **Camera** | Riding beside the car, then pushing in to the safety gear. |
| **Overlays** | Pointer: GRABS THE RAIL (brass). |
| **Timing** | The wedges close on “grab”. |
| **Transition out** | Cut. |
| **Sound** | A whoosh; a clack and sparks on “grab”. |
| **Purpose** | Tie 1854 to today. |

## 08 · Back to the stunt

**Time:** 0:57.30 → 0:59.22  (1.91 s)  
**Narration:** “It all started with one stunt.”  
**Caption phrases:** It all started | with one stunt.

| | |
|---|---|
| **What fills the frame** | Back in the hall, rising to the opening frame as the axe swings into the rope. |
| **Media** | None: built in 3D. |
| **Camera** | Wide of the hall pushing in to the first frame's composition. |
| **Overlays** | None. |
| **Timing** | Lands on the opening frame at the last frame. |
| **Transition out** | Loops to the first frame. |
| **Sound** | A whoosh and a short riser. |
| **Purpose** | Loop into the first line. |
