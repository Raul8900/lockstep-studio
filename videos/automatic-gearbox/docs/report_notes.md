## Technical accuracy review

| On screen / spoken | Status |
|---|---|
| "The 1940 Oldsmobile was the first mass-produced car that could change gear by itself" | Hydra-Matic, introduced for the 1940 model year (Wikipedia "Hydramatic"; Jalopnik). "Could": it was an option. |
| The real cutaway, labelled "GM Hydra-Matic, 1947 · Museum of Science and Industry, Chicago" | The file's own title and description (Daderot, CC0). It is a 1947 unit, labelled as one, not passed off as the 1940 car's. |
| "Hold the ring still… three turns in, one turn out" | 1 + R/S for ring held, sun in, carrier out (COMSOL; Princeton). The set on screen has 24/12/48 teeth, so exactly 3; the gauges count the sun's and the carrier's real turns from the animation. Said of this set, not of any production first gear. |
| "Lock any two parts together, and it all spins as one. One turn in, one out." | Direct drive, 1 : 1 (BYU-Idaho Automotive 366). |
| "Valves sense speed and throttle, and send oil to squeeze clutch plates" | Hydra-Matic's shift valves worked from a governor (road speed) and throttle pressure (Ate Up With Motor); clutch packs are applied by a hydraulic piston (BYU-Idaho). |
| "One lets go, another grabs. That's a shift." | Clutch-to-clutch shift (BYU-Idaho). |
| "At a red light, the engine just flings oil at a second fan. At idle, that push is too weak to beat your brake." | HowStuffWorks, "How Torque Converters Work". Set today ("at a red light"); the 1940 Hydra-Matic had a fluid coupling, and the video does not say otherwise. |
| "Ford and GM's ten-speed uses just four of these sets." 10 / 1–4 on screen | Four simple planetary gearsets, six clutches, ten forward gears (SAE Mobility Engineering; Wikipedia). Product named in the line. |

## Defects found during QA and fixed

| Found | Cause | Fix |
|---|---|---|
| First recording 55.7 s, 10 s over the aim | Too many words in the setup and the converter beat | Cut three phrases and one sentence (brief, Pacing); 50.0 s |
| "can't beat your brake" heard as "can beat your break" | The TTS swallowed the "t" of "can't" | Rewritten as "is too weak to beat your brake"; heard correctly |
| "Valves read" heard as "red" | Homograph | "Valves sense" |
| The wheel sat between the camera and the gearset in every face-on shot | The bench was laid out output-end first | The wheel arrives only for the converter beat and leaves for the payoff |
| Labels off-frame, under the buttons or crossing each other | `pointer` draws a left label to the left of its x; labels placed by hand | `gbTag`: the plate placed from its measured width inside the safe area; flipped beside its target when it does not fit |
| The held ring read as salmon plastic; pastel parts | AgX tone mapping lifts and greys bright base colours | Deeper paint for each role (`gbPaint`), the ring stays steel, only the band turns red |
| Teeth would strobe at 30 fps | 36-tooth sun at the speed needed for three turns | 24/12/48 teeth (same 3 : 1), sun at 0.57 rev/s: under half a tooth a frame |
| The floor's far edge showed as a horizon line | The studio floor is 60 m and the long lens sees past it | A 600 m floor under it |
| The brake caliper hidden behind the tyre | Disc too close to the tyre; camera on the outboard side | Disc moved inboard, the shot tracks down the shaft side on |
| Engine: instances that start out of view never drawn (last video) | three.js caches an InstancedMesh's bounds on first draw | `w.instances().commit()` now clears the cached bounds (kit3d.js); the oil and feed-line drops start parked out of view and are drawn |

## Creative self-assessment

What works: the gearset is a real mechanism, not an illustration — the teeth mesh at every frame
and the gauges count the parts' actual turns, so "three in, one out" is something the viewer
watches happen. One bench, one shaft, one colour code (amber in, violet out, red held, green
locked, teal oil) carries the viewer from the gears to the clutches to the converter to the wheel
without a cut to a new world. The real Hydra-Matic cutaway is the right proof: the gears and the
fluid coupling are visibly there.

Weakest: the converter's oil is a cloud of particles in a cut-away; its circulation is clearer in
motion than in a still. The clutch beat asks the viewer to accept that C1's drum belongs to the
carrier (shown only by colour and the rods). The video is 50 s against a 45 s aim.

A second pass would: draw the oil as streamlines rather than dots; show the shift on the gearset
itself (C1 releasing changes the carrier's speed on screen) instead of only in the packs.

## What was not verified

The mix was checked by measurement and speech recognition, not by listening. Playback inside the
YouTube app and loudness on real phones were not checked. Re-running `lockstep media
automatic-gearbox restore` downloads the photos at 2,600 px; this build used Wikimedia's 3,840 px
copies of the same two files (same credits) for a sharper push-in.
