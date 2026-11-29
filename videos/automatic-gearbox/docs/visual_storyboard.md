# Visual Storyboard — “Gears Inside Gears”

8 sequences · 50.02 s · 1080 × 1920 · 30 fps. The look, story shape and pacing were decided in docs/creative_brief.md. Timestamps are taken from the recorded narration; the animation code reads the same word timings, so picture and voice cannot drift apart.

## Conventions that apply to every sequence

**Canvas.** 1080 × 1920, designed for 9:16. Every shot fills the frame — a photograph, a film clip or a 3D world — and the camera keeps moving through it. Essential text stays inside x 70–1010, y 270–1470 and left of x 950 below y 1000, clear of the platform's own interface.

**Look.** `graphite-bench` — A clean engineering bench: matt painted gears on a dark blue-graphite stage, a colour code for the parts (amber sun, blue planets, violet carrier, red = held, green = locked), one restrained cool grade so a car-show photo and a museum cutaway sit with the renders; white captions with the key word in amber.. Every picture, clip and render gets one grade: contrast 1.06, saturate 0.92, brightness 1, tint #3A5A7A, tintAmount 0.05.

**Colour language (overlays).** Amber = the sun gear, the input shaft and the key word · Blue = the planets · Violet = the carrier (the output) · Red = held still (the brake band, the caliper) · Green = locked together (a clutch) · Teal = oil · White = everything else.

**Type.** Inter Display for numbers, stamps and names; Inter for small print.

**Captions.** Inter Display 800, 72 px, centred on y 1265, two to four words at a time (49 phrases); the spoken key word takes the key colour, scales up slightly and lifts.

**Media.** `olds-1940-tan` (image: “1940 Oldsmobile Dynamic Series 70 Sedan (12492572503).jpg”, CC BY 2.0); `hydramatic-cutaway` (image: “GM Hydra-Matic Transmission, 1947, General Motors - Museum of Science and Industry (Chicago) - DSC06796.JPG”, CC0). Credits: docs/credits.md.

**3D.** 1 world(s) rendered with three.js; models and skies listed under Media.

**Scene changes.** default `cut` (0.3 s); cuts inside a scene are shots, not transitions.

---

## 01 · The first one

**Time:** 0:00.00 → 0:05.18  (5.18 s)  
**Narration:** “The 1940 Oldsmobile was the first mass-produced car that could change gear by itself.”  
**Caption phrases:** The 1940 | Oldsmobile | was the first | mass-produced car | that could change | gear by itself.

| | |
|---|---|
| **What fills the frame** | The real car: a 1940 Oldsmobile Series 70 sedan at a car show, its OLDSMOBILE banner beside it. |
| **Media** | olds-1940-tan (Sicnag, Wikimedia Commons, CC BY 2.0). |
| **Camera** | A slow push from the whole front three-quarter in to the grille. |
| **Overlays** | “1940” with OLDSMOBILE under it, landing on its word. |
| **Timing** | The push spans the whole line; the number lands on “1940”. |
| **Transition out** | Flash cut. |
| **Sound** | A boot under the first frame, an impact on “1940”, a lock click on “itself”. |
| **Purpose** | A dated, concrete fact and the real car inside two seconds: how did it change gear by itself? |

## 02 · Cut open

**Time:** 0:05.18 → 0:10.45  (5.26 s)  
**Narration:** “Cut it open: no sliding gears. Just gears, hidden inside gears.”  
**Caption phrases:** Cut it open: | no sliding gears. | Just gears, | hidden inside gears.

| | |
|---|---|
| **What fills the frame** | The real thing: a sectioned 1947 GM Hydra-Matic in a museum case. |
| **Media** | hydramatic-cutaway (Daderot, Wikimedia Commons, CC0). |
| **Camera** | A pan from the fluid coupling across the case to the planetary gears, pushing in; held after “hidden inside gears”. |
| **Overlays** | A name tag (GM Hydra-Matic, 1947 · Museum of Science and Industry, Chicago); an amber ring drawn round the gears on “hidden”. |
| **Timing** | The pan arrives on “hidden”; about 1 s held before the dive. |
| **Transition out** | Zoom into the gears, into the world built in code. |
| **Sound** | A slide in, a pop on the ring, a riser into the dive. |
| **Purpose** | Proof that the inside really is gears inside gears. |

## 03 · Sun, planets, ring

**Time:** 0:10.45 → 0:14.52  (4.07 s)  
**Narration:** “A sun gear in the middle. Planets around it. And a ring around them.”  
**Caption phrases:** A sun gear | in the middle. | Planets around it. | And a ring | around them.

| | |
|---|---|
| **What fills the frame** | The code-built planetary gearset (24-tooth sun, three 12-tooth planets on a carrier, a 48-tooth ring) on a dark bench, turning slowly as one. |
| **Media** | Built in code (components.js). |
| **Camera** | From face on, the camera drifts round and up. |
| **Overlays** | Three labels, each on its word: SUN, PLANETS, RING. |
| **Timing** | Labels on “sun”, “planets”, “ring”. |
| **Transition out** | Continuous. |
| **Sound** | A rising blip per label. |
| **Purpose** | Name the three parts before using them. |

## 04 · Hold the ring

**Time:** 0:14.52 → 0:22.44  (7.92 s)  
**Narration:** “Hold the ring still, and the planets crawl around inside it. Three turns in, one turn out. First gear.”  
**Caption phrases:** Hold the ring still, | and the planets | crawl around | inside it. | Three turns in, | one turn out. | First gear.

| | |
|---|---|
| **What fills the frame** | The red band clamps the ring's drum; the sun spins up; the planets crawl round inside the still ring, dragging the carrier at a third of the sun's speed. |
| **Media** | Built in code. |
| **Camera** | Three-quarter view, rising a little as the planets crawl, settling for the held moment. |
| **Overlays** | HELD on the band; two ring gauges, IN (sun turns) and OUT (carrier turns), counting from the motion itself: 3 and 1. |
| **Timing** | The band snaps on “hold”; the counters land 3 / 1 just after “First gear”, in the held 1.2 s. |
| **Transition out** | Continuous. |
| **Sound** | A lock on “hold”, a tick per input turn, a chime on 3 / 1. |
| **Purpose** | The mechanism, given time: holding one part makes a low gear. |

## 05 · Lock two parts

**Time:** 0:22.44 → 0:28.36  (5.91 s)  
**Narration:** “Lock any two parts together, and it all spins as one. One turn in, one out.”  
**Caption phrases:** Lock any two | parts together, | and it all | spins as one. | One turn in, | one out.

| | |
|---|---|
| **What fills the frame** | The band lets go; clutch C1 behind the set locks the sun's shaft to the carrier's drum (green); the set turns as one block. |
| **Media** | Built in code. |
| **Camera** | The camera swings round to the side so C1 is in view. |
| **Overlays** | LOCKED on C1; IN and OUT gauges each count one turn together. |
| **Timing** | The lock on “lock”; one turn each lands on “one turn in”. |
| **Transition out** | Continuous. |
| **Sound** | A lock and a flip on “lock”, a whoosh on “spins”, a chime on the count. |
| **Purpose** | Locking a different part changes the ratio: 1 : 1. |

## 06 · Oil does the holding

**Time:** 0:28.36 → 0:35.36  (7.01 s)  
**Narration:** “Valves sense speed and throttle, and send oil to squeeze clutch plates. One lets go, another grabs. That's a shift.”  
**Caption phrases:** Valves sense speed | and throttle, | and send oil | to squeeze | clutch plates. | One lets go, | another grabs. | That's a shift.

| | |
|---|---|
| **What fills the frame** | The two clutch packs cut open: friction discs on the input hub, steel plates in a drum, a piston, the oil chamber; a valve block feeds them through lines. |
| **Media** | Built in code. |
| **Camera** | Down the shaft to the packs, side on, drifting along to C2. |
| **Overlays** | VALVES, OIL, CLUTCH PLATES in turn; then LETS GO (red) on C1 and GRABS (green) on C2. |
| **Timing** | Oil runs up the line on “oil”; C1's chamber drains on “lets go” while C2's fills on “grabs”. |
| **Transition out** | Cut. |
| **Sound** | Blip, slide, thump on “squeeze”, a stall on “lets go”, a lock on “grabs”, an impact on “shift”. |
| **Purpose** | Show what physically holds and locks, and what a shift is. |

## 07 · Sitting still in Drive

**Time:** 0:35.36 → 0:42.77  (7.41 s)  
**Narration:** “At a red light, the engine just flings oil at a second fan. At idle, that push is too weak to beat your brake.”  
**Caption phrases:** At a red light, | the engine just | flings oil | at a second fan. | At idle, | that push is too weak | to beat your brake.

| | |
|---|---|
| **What fills the frame** | The torque converter cut open: the engine's fan turning at idle, oil flung round into the second fan, which strains but does not turn; then a track down the shaft past the held band to the wheel, its red caliper clamped on the disc. |
| **Media** | Built in code. |
| **Camera** | Side on to the converter, pushing in; a flash, then a tracking move along the whole shaft to the brake, held. |
| **Overlays** | A name tag (TORQUE CONVERTER); ENGINE'S FAN and SECOND FAN; BRAKE. |
| **Timing** | The track starts on “idle” and arrives on “brake”; held 1.1 s. |
| **Transition out** | Continuous into the payoff. |
| **Sound** | A low buzz on “red light”, a splash on “flings”, straining thumps under “too weak”, a stamp on “brake”. |
| **Purpose** | Why the car can sit still in gear. |

## 08 · Ten from four

**Time:** 0:42.77 → 0:50.02  (7.26 s)  
**Narration:** “Ford and GM's ten-speed uses just four of these sets. Ten gears, from four.”  
**Caption phrases:** Ford and GM's | ten-speed uses | just four | of these sets. | Ten gears, | from four.

| | |
|---|---|
| **What fills the frame** | The wheel rolls away; three more gearsets pop into line behind the first; held (red) and locked (green) parts change with every gear. |
| **Media** | Built in code. |
| **Camera** | A pull back and round to see all four sets, still turning at the end. |
| **Overlays** | A gear counter 1 → 10 (10 in amber on “ten”); the sets numbered 1–4 on “four”. |
| **Timing** | Ten ticks, the tenth on “ten”; the numbers pop in on the first “four”. |
| **Transition out** | End of video. |
| **Sound** | Pops as the sets arrive, a tick per gear, a riser and an impact on “ten”, a chime on “four”, a swell at the end. |
| **Purpose** | The payoff: the same trick, four times over, makes ten gears. |
