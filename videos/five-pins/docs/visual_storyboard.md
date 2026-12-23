# Visual Storyboard — “Five Pins Hold Your Door Shut”

9 sequences · 57.29 s · 1080 × 1920 · 30 fps. The look, story shape and pacing were decided in docs/creative_brief.md. Timestamps are taken from the recorded narration; the animation code reads the same word timings, so picture and voice cannot drift apart.

## Conventions that apply to every sequence

**Canvas.** 1080 × 1920, designed for 9:16. Every shot fills the frame — a photograph, a film clip or a 3D world — and the camera keeps moving through it. Essential text stays inside x 70–1010, y 270–1470 and left of x 950 below y 1000, clear of the platform's own interface.

**Look.** `brass-noir` — One lit object in the dark: warm key light on brass, a cool rim on steel, everything else falling into near-black. White captions, the key word in the brass's own gold; red only for jammed, green only for free.. Every picture, clip and render gets one grade: contrast 1.05, saturate 0.9, brightness 0.92, sepia 0.12.

**Colour language (overlays).** Gold = the piece of a pin below its cut (and the key words) · Steel = the piece above it · Red line = blocked · Green line = free.

**Type.** Poppins for numbers, stamps and names; Inter for small print.

**Captions.** Poppins 800, 74 px, centred on y 1330, two to four words at a time (51 phrases); the spoken key word takes the key colour, scales up slightly and lifts.

**Media.** `s1_hook` (cg: “s1_hook”, ?); `s2_cuts` (cg: “s2_cuts”, ?); `s3_wrong` (cg: “s3_wrong”, ?); `s4_paper` (cg: “s4_paper”, ?); `s5_right` (cg: “s5_right”, ?); `s6_turn` (cg: “s6_turn”, ?); `s8_yale` (cg: “s8_yale”, ?); `s7_twist` (cg: “s7_twist”, ?); `s9_loop` (cg: “s9_loop”, ?). Credits: docs/credits.md.

**Scene changes.** default `cut` (0.3 s); cuts inside a scene are shots, not transitions.

---

## 01 · The keyhole opens

**Time:** 0:00.00 → 0:08.04  (8.04 s)  
**Narration:** “Right now, five tiny pins are keeping your front door locked. And every one of them is already cut in two.”  
**Caption phrases:** Right now, | five tiny pins | are keeping your | front door locked. | And every one of them | is already | cut in two.

| | |
|---|---|
| **What fills the frame** | A brass keyhole with something glowing inside; the lock splits open and five pins stand in the dark; each parts at its cut. |
| **Media** | Path traced from code (cg/s1_hook.py): nothing downloaded. |
| **Camera** | Already moving: past the keyhole, round to the side, then a push in on “cut in two”. |
| **Overlays** | Five short marks, one at each cut, each at its own height. |
| **Timing** | The pins light on “five tiny pins”; the cuts part on “cut”; the marks land in the held second. |
| **Transition out** | Hard cut. |
| **Sound** | A rush in, five clicks, a clack and a ring on “cut”, five glass taps. |
| **Purpose** | A stake that is theirs, then a paradox. |

## 02 · Jammed

**Time:** 0:08.04 → 0:13.79  (5.75 s)  
**Narration:** “Springs shove the top pieces down, into the part that turns, and jam it.”  
**Caption phrases:** Springs shove | the top pieces down, | into the part | that turns, | and jam it.

| | |
|---|---|
| **What fills the frame** | Springs draw the steel pieces back and drive them down across the edge of the cylinder. |
| **Media** | Path traced from code (cg/s2_cuts.py): nothing downloaded. |
| **Camera** | Close on the springs, down with the strike, then round to the open end of the cylinder, where its turning shows. |
| **Overlays** | None. |
| **Timing** | Five strikes from “down”; the red edge draws on “part that turns”; two knocks on “jam”. |
| **Transition out** | Hard cut. |
| **Sound** | Coils, five clacks, dull knocks. |
| **Purpose** | Show the cut doing its job. |

## 03 · The wrong key

**Time:** 0:13.79 → 0:22.23  (8.43 s)  
**Narration:** “Slide in the wrong key. Every cut has to land on one line. This one's too high. This one's too low.”  
**Caption phrases:** Slide in | the wrong key. | Every cut | has to land | on one line. | This one's too high. | This one's too low.

| | |
|---|---|
| **What fills the frame** | The key slides in; the pins ride its teeth and miss the line. |
| **Media** | Path traced from code (cg/s3_wrong.py): nothing downloaded. |
| **Camera** | With the tip of the key, then in to each miss. |
| **Overlays** | TOO HIGH and TOO LOW, pinned to the two cuts. |
| **Timing** | The line flares on “land”; each word lands on “high” and “low”. |
| **Transition out** | Hard cut. |
| **Sound** | A scrape with nine small clicks; two dead knocks. |
| **Purpose** | State the goal, then miss it. |

## 04 · Four sheets of paper

**Time:** 0:22.23 → 0:27.45  (5.23 s)  
**Narration:** “One pin off by four sheets of paper, and the lock won't budge.”  
**Caption phrases:** One pin off | by four sheets of paper, | and the lock | won't budge.

| | |
|---|---|
| **What fills the frame** | One pin a hair over the line, four sheets of paper beside the gap. |
| **Media** | Path traced from code (cg/s4_paper.py): nothing downloaded. |
| **Camera** | The closest shot of the video. |
| **Overlays** | A pointer: 0.38 mm. |
| **Timing** | A sheet for each step after “four”. |
| **Transition out** | Hard cut. |
| **Sound** | Four paper slides, two knocks. |
| **Purpose** | Make the size of a miss something they have held. |

## 05 · Your key

**Time:** 0:27.45 → 0:37.37  (9.91 s)  
**Narration:** “Now, your key. Each notch fits one pin. One. Two. Three. Four. Five. Five cuts. One straight line.”  
**Caption phrases:** Now, | your key. | Each notch | fits one pin. | One. | Two. | Three. | Four. | Five. | Five cuts. | One straight line.

| | |
|---|---|
| **What fills the frame** | The right key; five cuts come onto one line; the line turns green. |
| **Media** | Path traced from code (cg/s5_right.py): nothing downloaded. |
| **Camera** | With the key, then along the count, then back to all five. |
| **Overlays** | The numbers 1 to 5 over their pins (captions step aside). |
| **Timing** | Each number on its word; the green runs across on “one straight line”, then holds. |
| **Transition out** | Hard cut. |
| **Sound** | Five clicks up a scale; the music leaves; a breath, a low hit and two glass notes. |
| **Purpose** | The payoff, counted. |

## 06 · It turns

**Time:** 0:37.37 → 0:41.73  (4.36 s)  
**Narration:** “And suddenly, nothing is in the way.”  
**Caption phrases:** And suddenly, | nothing is in the way.

| | |
|---|---|
| **What fills the frame** | The cylinder rolls: gold goes with it, steel stays behind. |
| **Media** | Path traced from code (cg/s6_turn.py): nothing downloaded. |
| **Camera** | Round to the front three-quarter. |
| **Overlays** | None. |
| **Timing** | Turns from “nothing”; home after the last word. |
| **Transition out** | Hard cut. |
| **Sound** | A long scrape and one deep clunk. |
| **Purpose** | The most satisfying move in the video, with nobody talking over it. |

## 07 · 1861

**Time:** 0:41.73 → 0:44.93  (3.20 s)  
**Narration:** “It's the same trick Linus Yale drew in 1861.”  
**Caption phrases:** It's the same trick | Linus Yale drew | in 1861.

| | |
|---|---|
| **What fills the frame** | Yale's own patent as a sheet of paper under the same lamp, a real pin lying on it. |
| **Media** | yale-patent-1861 (US patent 31,278, public domain), path traced as paper (cg/s8_yale.py). |
| **Camera** | From the drawing of the pins to the date. |
| **Overlays** | A ring round the date. |
| **Timing** | The ring closes on “1861”. |
| **Transition out** | Hard cut. |
| **Sound** | Paper, a tap. |
| **Purpose** | One breath of proof. |

## 08 · The lock never saw your key

**Time:** 0:44.93 → 0:53.34  (8.41 s)  
**Narration:** “But the lock never saw your key. It only felt five pins line up. Whatever lines them up opens it.”  
**Caption phrases:** But the lock | never saw your key. | It only felt | five pins line up. | Whatever | lines them up | opens it.

| | |
|---|---|
| **What fills the frame** | The key fades away; the pins stay lined up; the cylinder turns by itself. |
| **Media** | Path traced from code (cg/s7_twist.py): nothing downloaded. |
| **Camera** | In to the pins, then round to the front. |
| **Overlays** | None. |
| **Timing** | Gone by “key”; turns on “lines them up”. |
| **Transition out** | Hard cut. |
| **Sound** | The music drops away; five clicks; a clunk and a low hit. |
| **Purpose** | The thing they will tell someone. |

## 09 · Lock up

**Time:** 0:53.34 → 0:57.29  (3.95 s)  
**Narration:** “So lock up, walk away, and try not to think about it, because”  
**Caption phrases:** So lock up, | walk away, | and try not | to think about it, | because

| | |
|---|---|
| **What fills the frame** | The cylinder turns back, the pins drop, the lock closes, and we are at the keyhole again. |
| **Media** | Path traced from code (cg/s9_loop.py): nothing downloaded. |
| **Camera** | The opening move, backwards. |
| **Overlays** | None. |
| **Timing** | The last frame is the first. |
| **Transition out** | Loops. |
| **Sound** | Clunk, five falling clicks, a breath in. |
| **Purpose** | Send them round again. |
