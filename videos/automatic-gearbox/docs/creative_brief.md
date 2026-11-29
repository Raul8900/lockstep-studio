# Creative brief — “Gears Inside Gears”

## Audience and promise

People scrolling YouTube Shorts who drive an automatic every day and have never wondered what
happens when it "changes gear", or who assume it works like a manual with a robot moving the
stick. In about 45 seconds they see the trick for themselves: one set of gears hidden inside a ring
gives a low gear or a direct gear depending only on which part is held still; oil pressure does the
holding; and a fan of oil is why the car can sit at a red light in Drive without stalling. They
leave able to say "it's gears inside gears, and the shift is just which part gets held."

## Angle

1. **The first one (kept):** the 1940 Oldsmobile was the first mass-produced car that changed gear
   by itself — and the answer to "how?" is a gearset that has been the core of every conventional
   automatic since. Dated, concrete, true, and it hands over to the mechanism in one line.
2. **The number that sounds wrong:** "a ten-speed automatic has only four sets of gears." Strong,
   but it opens on a product spec; kept as the payoff instead, where it lands as the twist.
3. **"You" at a red light:** the car in Drive, foot on the brake, engine running — why doesn't it
   stall? Good mystery, but it only covers the torque converter, the smallest part of the story.
4. **No gears move in or out:** a manual slides gears into mesh; an automatic's gears never let go
   of each other. True and visual, but abstract as a first line; it becomes the second beat.
5. **The robot hand myth:** "there's no robot moving a stick." A myth few people actually hold.

The first wins: a date and a real car in the first two seconds (the channel's best openers), then
the real cutaway as proof, then the mechanism. The ten-speed number is saved for the end.

## Story

The hero is one planetary gearset, built in code: an amber sun, three blue planets on a violet
carrier, a steel ring. It acts out every line.

The 1940 Oldsmobile could change gear by itself (the real car). Cut its gearbox open (the real
sectioned Hydra-Matic): no sliding gears, just gears hidden inside gears. We dive into the photo
and into the code-built set: sun, planets, ring, each lighting as it is named. **The mechanism, given
time:** a brake clamps the ring; the sun spins and the planets crawl round inside the ring, dragging
their carrier — three turns in, one out: first gear (held). Release the brake, lock two parts
together, and the whole set spins as one: one in, one out. **How it holds and locks:** valves read
speed and throttle and send oil to a piston that squeezes a stack of clutch plates; a shift is one
clutch letting go as another grabs. **The turn:** at a red light the engine is still turning — the
torque converter: the engine flings oil at a second fan; at idle that push can't beat the brake
(held, the turbine straining, the wheel still); press the gas and the oil shoves the car forward.
**Payoff:** today Ford and GM's ten-speed uses just four of these sets — ten gears, from four. Ends
on the number, on the four gearsets spinning.

Beats: hook (the 1940 car), inside (the real cutaway), set (sun, planets, ring), low (ring held, 3:1),
direct (locked, 1:1), clutch (oil squeezes plates; a shift), converter (sitting still in Drive),
payoff (ten from four).

## Hook

1. The real 1940 Oldsmobile, camera pushing in on its grille: "The 1940 Oldsmobile was the first
   mass-produced car that could change gear by itself." — **kept.** A dated, concrete fact; the real
   car on screen from frame one; it opens the question "how?", answered by beats set → clutch.
2. The code-built gearset already spinning, a ring sliding over it: "A ten-speed gearbox has only
   four sets of gears." Strong, but abstract without a car; saved for the payoff.
3. A wheel at a red light, engine humming: "Your car is in gear right now, and the engine is
   running." Good tension, but it answers only the converter.

## World and hero

One world built in code with three.js: a dark graphite stage (seamless floor into fog, soft key
light), and on it a transmission laid out along one shaft, unboxed, the way an engineer would lay
it out on a bench: the torque converter at the engine end, a clutch pack, the planetary gearset,
and a wheel with its brake at the output end. The camera travels along that shaft from beat to
beat, so the video never leaves one place.

- **Hero:** the planetary gearset — real gear geometry (24-tooth sun, 12-tooth planets, 48-tooth
  ring, module 0.075, three planets on a carrier — few, large teeth so they read on a phone and do
  not strobe at 30 fps), meshing exactly: every part turns at the speed the
  gear maths gives, so "three in, one out" is literally what the viewer sees (marker notches on the
  sun and the carrier make the turns countable).
- **Colour code (roles, by style.json):** sun = accent (amber), planets = subject (blue), carrier =
  data (violet), ring and casing = steel, *held* = alert (red: the brake band, the caliper),
  *locked* = good (green: the clutch that joins two parts), oil = teal glow.
- **Abstract things made physical:** "held" is a brake band clamping the ring's drum; "locked" is a
  green clutch collar joining sun and carrier; oil pressure is glowing teal fluid filling behind a
  piston; the torque converter is cut open so its two fans and the oil circulating between them are
  visible; "can't beat your brake" is the turbine twitching against a red caliper clamped on the
  wheel's disc; "ten from four" is four gearsets in a row with a gear counter ticking 1 → 10.
- **Real pictures, only as evidence:** the real 1940 Oldsmobile (the date and the car are the
  claim), and the real sectioned Hydra-Matic (proof that the inside really is gears inside gears —
  something animation could only assert). Nothing else real; no people.
- Left out: hydraulic valve bodies, the stator's one-way clutch, lock-up clutches, Ravigneaux sets.

## Shot plan

- **hook** (real photo): `olds-1940-tan` — find photo "1940 Oldsmobile" → Wikimedia, "1940 Oldsmobile
  Dynamic Series 70 Sedan" by Sicnag, CC BY 2.0. Push in from the whole front three-quarter (the
  OLDSMOBILE banner in frame) to the grille; `1940` big number on "1940"; name tag "1940 Oldsmobile".
  Out: zoom transition into the car's front.
- **inside** (real photo): `hydramatic-cutaway` — find photo "Hydra-Matic" → Wikimedia, "GM Hydra-Matic
  Transmission, 1947… Museum of Science and Industry (Chicago)" by Daderot, CC0. Pan from the fluid
  coupling across to the gears; on "hidden inside gears" a ring drawn round the planetary gears;
  name tag "GM Hydra-Matic · 1947". Held ~1 s. Out: zoomIn on the gears into the 3D set.
- **set** (3D): face-on, a slow dolly round the gearset as each part lights on its word: SUN,
  PLANETS, RING (pointers pinned to the parts with `project`).
- **low** (3D): three-quarter view; the red brake band snaps shut on the ring drum (`lock`); the sun
  spins up, the planets crawl, the carrier follows at a third; turn counters IN / OUT, then "3 : 1".
  Held 1.3 s with the set turning.
- **direct** (3D): the band opens, the green collar locks sun to carrier; everything turns as one
  block; "1 : 1". Camera orbits.
- **clutch** (3D): along the shaft to the clutch pack, cut away: the teal oil fills behind the piston,
  the plates close up and drum and hub turn together; then a second pack lets go as the first grabs
  (red → grey, grey → green).
- **converter** (3D): the converter cut open, oil circulating from the engine's fan to the second fan;
  label TORQUE CONVERTER; the wheel at the output end with its caliper clamped (BRAKE), the turbine
  straining (held 1 s); on "gas" the caliper opens, the oil flow thickens, the wheel rolls.
- **payoff** (3D): a long pull back down the shaft; three more gearsets slide into line; a gear counter
  ticks 1 → 10 as different parts light; "10" on "ten", the four sets lit on "four". Ends moving.

No candidates were close enough to need the person's choice: the Hydra-Matic cutaway is the only
free photo of the real 1940s gearbox sectioned, and the two 1940 sedans were equivalent (the tan one
was taken because its OLDSMOBILE banner sits inside the 9:16 crop and its background people are
small). Gap: no free photo of a sectioned Ford–GM ten-speed, so the payoff is in code.

## Pacing

About 46 s in all (the channel is testing a shorter length).

| beat | seconds | pace |
|---|---|---|
| hook | 4.5 | brisk: one line on the real car |
| inside | 5.0 | brisk then held: ~1 s on the real cutaway after "hidden inside gears" (photo ≥ 2.5 s) |
| set | 4.0 | steady, speed 1.05: one part per word |
| low | 7.0 | slow, speed 1.0: **held 1.3 s** after "First gear" — the planets crawling, counters running |
| direct | 4.5 | slow, speed 1.0, 0.6 s held as it all spins as one |
| clutch | 6.0 | steady: the plates squeeze on the word; 0.5 s after the shift |
| converter | 8.5 | steady, speed 1.05: **held 1.0 s** after "can't beat your brake" — the turbine straining |
| payoff | 6.0 | the number, then 1.6 s of the four sets turning |

The mechanism (set + low + direct) gets ~15.5 s. Held moments: the real cutaway (1.0 s), first gear
(1.3 s), the converter at idle (1.0 s), the end (1.6 s). Paid for by the setup: the hook is one line
with no second sentence, and the history (governor, fluid coupling, Cadillac) is cut entirely.

**As recorded** (`lockstep pacing`): 50.0 s — hook 5.4, inside 5.3 (1.2 held), set 4.1, low 7.9 (1.4
held), direct 5.9 (0.7 held), clutch 7.0, converter 7.4 (1.3 held), payoff 6.8 (1.7 held). The first
take ran 55.7 s; it was brought to 50 by cutting "Cut its gearbox open, and there's no row of sliding
gears" to "Cut it open: no sliding gears", merging the set's three sentences into one take, and
dropping the converter's third line ("Press the gas, and the oil shoves you forward"). Two words
were rewritten because the recogniser heard them as their opposite or a homophone: "can't beat your
brake" (heard "can beat") became "is too weak to beat your brake", and "Valves read" (heard "red")
became "Valves sense". It stays about 4–5 s over the 45 s aim: the remaining time is the four held
moments and the mechanism, which the brief does not compress.

## Look

`graphite-bench`: a clean, stylised engineering look — matt painted parts (roughness ≥ 0.4) on a dark
blue-graphite stage, soft key light from the camera's side, soft shadows; metal only where a part is
metal (the ring, the steel clutch plates), with a little sheen and no mirror reflections. One
restrained grade so the two real photographs (bright car-show daylight; a dark museum case) and the
renders read as one film: contrast 1.06, saturation 0.92, a slight cool tint, vignette. Captions
white with the key word in amber (the sun's colour); Inter Display for overlays; default cut, with
zoom transitions from the photos into the world.

## Sound and voice

af_heart at 1.15 for the setup, 1.0 for the mechanism (low, direct), 1.05 for the set and the
converter. The composed score (foundation-v4 engine), palette `cinematic` (a story about a machine,
with history in it): `drone` under the hook, `mystery` for the cutaway, `mechanical` for the
gearset, `build` into the shift, `groove` for the clutch hand-off, `tense` for the red light,
`finale` for ten-from-four. Effects: a whoosh on every camera move, `lock` when the band clamps and
the clutch grabs, ticks on the turn counters, a riser into the payoff, `impact` on "ten", a low
`thump` pulse on the straining turbine, `slide` as oil fills.

## What would make this fail

- **Gears that don't mesh or turn at the wrong speeds** — viewers who know gears will notice at once.
  The gears are built from tooth counts and turned by the planetary equations (one formula drives all
  parts), and the stills are checked at full size.
- **The mechanism turning into a diagram lecture** — so every claim is something happening (a band
  clamps, the carrier crawls, the block spins as one), three labels at most, and the held moments let
  the motion be watched.
- **Overstating history** — the 1940 car had a fluid coupling, not a torque converter: the converter
  beat is set "at a red light" today, and the cutaway is labelled as what it is (a 1947 Hydra-Matic).
- **Frames that look busy or empty on a phone** — the gearset fills the frame in every mechanism shot;
  labels stay above the captions and left of the button column; checked with `still --safe`.

## Retrospective

What worked: building the hero as a real mechanism. The planets' and the ring's angles are derived
from the sun's and the carrier's (one formula), so the teeth mesh in every frame and the IN / OUT
gauges count the parts' actual turns — "three turns in, one turn out" is measured on screen, not
drawn. One bench along one shaft (converter → clutches → gearset → wheel) let the camera travel
between ideas instead of cutting between worlds, and the colour code (amber in, violet out, red
held, green locked, teal oil) did the labelling work. The real Hydra-Matic cutaway, with its gears
and fluid coupling visible, was the right single piece of evidence.

What did not, at first: the first take was 55.7 s; the recogniser caught "can't" being heard as
"can"; the wheel blocked every face-on shot; hand-placed labels ran off frame; bright role colours
went pastel under the tone mapping; 36-tooth gears would have strobed at the speed needed for three
turns. All fixed (docs/report_notes.md). The finished video is 50 s against a 45 s aim.

Next time: decide the bench layout from the camera angles before modelling (where each part must be
seen from); write labels through a placement helper from the start; choose tooth counts from the
on-screen speed (under half a tooth a frame) before anything else; record a draft voice before the
brief's pacing table is final, so the length is known early.
