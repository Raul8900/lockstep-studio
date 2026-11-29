# Visual Storyboard — “Chicago Made Its River Run Backwards”

9 sequences · 59.19 s · 1080 × 1920 · 30 fps. The look, story shape and pacing were decided in docs/creative_brief.md. Timestamps are taken from the recorded narration; the animation code reads the same word timings, so picture and voice cannot drift apart.

## Conventions that apply to every sequence

**Canvas.** 1080 × 1920, designed for 9:16. Every shot fills the frame — a photograph, a film clip or a 3D world — and the camera keeps moving through it. Essential text stays inside x 70–1010, y 270–1470 and left of x 950 below y 1000, clear of the platform's own interface.

**Look.** `museum-model-1900` — A clean, matte relief model of Chicago in 1900 under soft daylight, like a museum table model seen by a moving camera; the 1900 photogravures and today's river get a warm, slightly desaturated grade so they sit in the same film. White captions, key words in warm yellow (skill defaults otherwise).. Every picture, clip and render gets one grade: contrast 1.06, saturate 0.9, brightness 1.

**Colour language (overlays).** Yellow = dates, distances and the key word · Red = deaths, filth and the court's verdict · Blue = water and run-off · White = everything else.

**Type.** Poppins for numbers, stamps and names; Inter for small print.

**Captions.** Poppins 800, 70 px, centred on y 1265, two to four words at a time (56 phrases); the spoken key word takes the key colour, scales up slightly and lifts.

**Media.** `steam-dredge` (image: ““Sec. 5. Lidgerwood steam dredge and hoist at work”, Souvenir of the Chicago Drainage Canal (1900), plate n42”, Public domain); `dynamite-blast` (image: ““1000 lb. dynamite blast”, Souvenir of the Chicago Drainage Canal (1900), plate n18”, Public domain); `turning-in-1900` (image: ““Turning in of the water, Jan. 2nd, 1900”, Souvenir of the Chicago Drainage Canal (1900), plate n30”, Public domain); `today-timelapse` (video: “Chicago River time lapse.webm”, CC BY 3.0). Credits: docs/credits.md.

**3D.** 2 world(s) rendered with three.js; models and skies listed under Media.

**Scene changes.** default `cut` (0.3 s); cuts inside a scene are shots, not transitions.

---

## 01 · The river runs backwards

**Time:** 0:00.00 → 0:05.44  (5.44 s)  
**Narration:** “January second, 1900. That's the day Chicago made its river flow backwards.”  
**Caption phrases:** January second, 1900. | That's the day | Chicago made its river | flow backwards.

| | |
|---|---|
| **What fills the frame** | The 1900 relief model seen from the west: the city's blocks, the river's chevrons running east into Lake Michigan, the crib offshore. |
| **Media** | built in code (components.js: chicagoWorld) |
| **Camera** | A slow dolly down the river toward the lake. |
| **Overlays** | Stamp “JAN 2, 1900”. |
| **Timing** | The stamp lands on “January”; the chevrons stop and run west on “backwards”. |
| **Transition out** | Hard cut. |
| **Sound** | A stamp on “January”; a whoosh into “backwards”. |
| **Purpose** | Open cold on the dated fact, the subject moving from frame one. |

## 02 · The sewer and the tap

**Time:** 0:05.44 → 0:12.29  (6.85 s)  
**Narration:** “For decades, the river carried the city's sewage into Lake Michigan. And two miles out, the city drank from the same lake.”  
**Caption phrases:** For decades, | the river carried | the city's sewage | into Lake Michigan. | And two miles out, | the city drank | from the same lake.

| | |
|---|---|
| **What fills the frame** | The river turns brown and pours a plume of sewage into the lake, drifting toward the two-mile crib. |
| **Media** | built in code (components.js: chicagoWorld) |
| **Camera** | Follow the flow out of the mouth, then rise and pull out to show the crib and its tunnel. |
| **Overlays** | Yellow dashes shore → crib, “2 MILES”; a pointer “DRINKING-WATER INTAKE”. |
| **Timing** | The dashes draw from “two” to “miles”; the pointer on “drank”. |
| **Transition out** | Hard cut. |
| **Sound** | A whoosh; a slide on “two”. |
| **Purpose** | Show the problem: the sewer and the tap are the same lake. |

## 03 · The cost

**Time:** 0:12.29 → 0:16.13  (3.84 s)  
**Narration:** “In one year, typhoid killed nearly two thousand people here.”  
**Caption phrases:** In one year, | typhoid killed | nearly two thousand | people here.

| | |
|---|---|
| **What fills the frame** | Back over the city: about 2,000 small red markers rise across the blocks. |
| **Media** | built in code (components.js: chicagoWorld) |
| **Camera** | A slow push in, tilting down. |
| **Overlays** | “≈2,000 — typhoid deaths in a single year” counts up. |
| **Timing** | The markers rise from “typhoid”; the number lands on “two”. |
| **Transition out** | Hard cut. |
| **Sound** | A thump on “two”. |
| **Purpose** | Make the cost physical: one marker a death (1891: 1,997). |

## 04 · The ridge

**Time:** 0:16.13 → 0:23.92  (7.79 s)  
**Narration:** “But just west of the city ran a ridge only about fifteen feet high. One side drained to the lake. The other, to the Mississippi.”  
**Caption phrases:** But just west | of the city | ran a ridge | only about | fifteen feet high. | One side drained | to the lake. | The other, | to the Mississippi.

| | |
|---|---|
| **What fills the frame** | The ground cut open along the canal's line: the lake, the plain, the low ridge, the Des Plaines valley. Rain on the ridge; run-off chevrons split both ways. |
| **Media** | built in code (components.js: sectionWorld) |
| **Camera** | A slow track along the slice. |
| **Overlays** | Height bracket “≈15 FT”; “TO THE LAKE →”, “← TO THE MISSISSIPPI”; “heights exaggerated”. |
| **Timing** | The bracket on “fifteen”; the run-off east from “one”, west from “other”. |
| **Transition out** | Continuous into the cut. |
| **Sound** | A blip on “fifteen”; a swell on the run-off. |
| **Purpose** | The clue: only a fifteen-foot ridge separates the lake from the Mississippi. |

## 05 · The cut

**Time:** 0:23.92 → 0:34.26  (10.34 s)  
**Narration:** “So they cut through it: a canal twenty-eight miles long, dug below the level of the lake. Now the lake was the high ground. And water runs downhill.”  
**Caption phrases:** So they cut | through it: | a canal | twenty-eight miles long, | dug below | the level of the lake. | Now the lake | was the high ground. | And water | runs downhill.

| | |
|---|---|
| **What fills the frame** | The same slice: the canal is dug down through the ridge below a dashed lake-level line; then lake water runs in and downhill to the west. |
| **Media** | built in code (components.js: sectionWorld) |
| **Camera** | Tracking west along the slice, rising slightly. |
| **Overlays** | “28 MILES of canal, through the ridge”; then a pointer “LAKE LEVEL” on the dashed line. |
| **Timing** | The digging spans “cut” to “dug”; the water runs from “high” and plays on through a 1.6 s held moment. |
| **Transition out** | Flash. |
| **Sound** | A rip as the canal is dug; a swell on “high ground”. |
| **Purpose** | The mechanism in one picture: the lake becomes the high ground. |

## 06 · The real dig

**Time:** 0:34.26 → 0:39.02  (4.76 s)  
**Narration:** “Giant machines and dynamite took eight years to carve it.”  
**Caption phrases:** Giant machines | and dynamite | took eight years | to carve it.

| | |
|---|---|
| **What fills the frame** | Two 1900 photogravures as prints over the dimmed model: steam dredges cutting the canal, then a 1,000 lb dynamite blast. |
| **Media** | steam-dredge, dynamite-blast (I. W. Powell, Souvenir of the Chicago Drainage Canal, 1900; public domain) |
| **Camera** | A pan across the dredge panorama; a push into the blast with a short shake. |
| **Overlays** | Stamp “8 YEARS”; source lines above the prints. |
| **Timing** | The blast cuts in on “took” and holds 1.9 s. |
| **Transition out** | Slide. |
| **Sound** | A slide in; an impact on the blast; a stamp on “eight”. |
| **Purpose** | Proof it was real, and how big a job. |

## 07 · The last dam

**Time:** 0:39.02 → 0:44.68  (5.66 s)  
**Narration:** “That January morning, they broke the last dam. The river turned around.”  
**Caption phrases:** That January morning, | they broke | the last dam. | The river | turned around.

| | |
|---|---|
| **What fills the frame** | The photogravure “Turning in of the water, Jan. 2nd, 1900”: the crowd at the cut, the water pouring in. Then the hook's own shot, the chevrons reversing. |
| **Media** | turning-in-1900 (same book, public domain) + built in code (components.js: chicagoWorld) |
| **Camera** | A push into the print; then the hook's dolly. |
| **Overlays** | A ring round the water; the plate's caption as the source line. |
| **Timing** | The model returns on “river”; the chevrons turn on “turned” (held 1.2 s). |
| **Transition out** | Hard cut. |
| **Sound** | A splash on “broke”; a whoosh into “turned”. |
| **Purpose** | The reveal: the moment of the hook, in a photograph of that morning. |

## 08 · Downstream

**Time:** 0:44.68 → 0:51.33  (6.65 s)  
**Narration:** “Downstream, Missouri sued, claiming fifteen hundred tons of filth a day. The Supreme Court threw the case out.”  
**Caption phrases:** Downstream, | Missouri sued, | claiming | fifteen hundred tons | of filth a day. | The Supreme Court | threw the case out.

| | |
|---|---|
| **What fills the frame** | Pull up and away over the route: the canal, the Des Plaines, the Illinois and the Mississippi to a pin at St. Louis (schematic); brown blocks ride the current. |
| **Media** | built in code (components.js: chicagoWorld) |
| **Camera** | A fast pull-out to a high view looking south-west. |
| **Overlays** | “1,500 TONS of filth a day, Missouri claimed”; tag “ST. LOUIS”; stamp “CASE DISMISSED”. |
| **Timing** | The tag on “sued”; the number on “fifteen”; the stamp on “out”. |
| **Transition out** | Slide. |
| **Sound** | A whoosh; a thump on the number; a stamp on “out”. |
| **Purpose** | The twist: the sewage went somewhere — and the court let it. |

## 09 · Still backwards

**Time:** 0:51.33 → 0:59.19  (7.87 s)  
**Narration:** “Today, it still flows the wrong way. A hundred and twenty-six years, and counting.”  
**Caption phrases:** Today, | it still flows | the wrong way. | A hundred and | twenty-six years, | and counting.

| | |
|---|---|
| **What fills the frame** | The real Chicago River today (time-lapse), then the 1900 model again, the camera settling on the hook's first framing. |
| **Media** | today-timelapse (Michael Pilat, CC BY 3.0) + built in code (components.js: chicagoWorld) |
| **Camera** | A gentle push on the footage; then a dolly to the first frame. |
| **Overlays** | “126 YEARS and counting”. |
| **Timing** | The footage holds 1.1 s silent after “wrong way”; the number on “hundred”; the model returns on “counting”. |
| **Transition out** | End of video (loops into the hook). |
| **Sound** | A slide; a tick on “hundred”; a whoosh into the model. |
| **Purpose** | Pay off and loop: the number runs straight into “January second, 1900”. |
