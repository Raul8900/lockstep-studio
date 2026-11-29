"""Storyboard for “Gears Inside Gears”.

Read by `lockstep docs` to write docs/visual_storyboard.md. One tuple per sequence (a sequence is
one continuous shot or idea, usually 2-6 seconds):

  (title, start, end,
   what fills the frame, media, camera, overlays, timing, transition out, sound, purpose)

Times are looked up, never typed in: at(beat, word[, nth, edge]) is the moment a word is spoken,
S(beat_id) is where a beat's scene starts, dur is the length of the video. Sequences must be
contiguous: each one starts where the previous one ends, 0 -> dur.
"""

# What the overlay colours mean in this video (shown in the conventions section).
COLOUR_LANGUAGE = "Amber = the sun gear, the input shaft and the key word · Blue = the planets · Violet = the carrier (the output) · Red = held still (the brake band, the caliper) · Green = locked together (a clutch) · Teal = oil · White = everything else."


def sequences(at, S, dur):
    return [
     ("The first one", 0.0, S("inside"),
      "The real car: a 1940 Oldsmobile Series 70 sedan at a car show, its OLDSMOBILE banner beside it.",
      "olds-1940-tan (Sicnag, Wikimedia Commons, CC BY 2.0).",
      "A slow push from the whole front three-quarter in to the grille.",
      "“1940” with OLDSMOBILE under it, landing on its word.",
      "The push spans the whole line; the number lands on “1940”.",
      "Flash cut.",
      "A boot under the first frame, an impact on “1940”, a lock click on “itself”.",
      "A dated, concrete fact and the real car inside two seconds: how did it change gear by itself?"),
     ("Cut open", S("inside"), S("set"),
      "The real thing: a sectioned 1947 GM Hydra-Matic in a museum case.",
      "hydramatic-cutaway (Daderot, Wikimedia Commons, CC0).",
      "A pan from the fluid coupling across the case to the planetary gears, pushing in; held after “hidden inside gears”.",
      "A name tag (GM Hydra-Matic, 1947 · Museum of Science and Industry, Chicago); an amber ring drawn round the gears on “hidden”.",
      "The pan arrives on “hidden”; about 1 s held before the dive.",
      "Zoom into the gears, into the world built in code.",
      "A slide in, a pop on the ring, a riser into the dive.",
      "Proof that the inside really is gears inside gears."),
     ("Sun, planets, ring", S("set"), S("low"),
      "The code-built planetary gearset (24-tooth sun, three 12-tooth planets on a carrier, a 48-tooth ring) on a dark bench, turning slowly as one.",
      "Built in code (components.js).",
      "From face on, the camera drifts round and up.",
      "Three labels, each on its word: SUN, PLANETS, RING.",
      "Labels on “sun”, “planets”, “ring”.",
      "Continuous.",
      "A rising blip per label.",
      "Name the three parts before using them."),
     ("Hold the ring", S("low"), S("direct"),
      "The red band clamps the ring's drum; the sun spins up; the planets crawl round inside the still ring, dragging the carrier at a third of the sun's speed.",
      "Built in code.",
      "Three-quarter view, rising a little as the planets crawl, settling for the held moment.",
      "HELD on the band; two ring gauges, IN (sun turns) and OUT (carrier turns), counting from the motion itself: 3 and 1.",
      "The band snaps on “hold”; the counters land 3 / 1 just after “First gear”, in the held 1.2 s.",
      "Continuous.",
      "A lock on “hold”, a tick per input turn, a chime on 3 / 1.",
      "The mechanism, given time: holding one part makes a low gear."),
     ("Lock two parts", S("direct"), S("clutch"),
      "The band lets go; clutch C1 behind the set locks the sun's shaft to the carrier's drum (green); the set turns as one block.",
      "Built in code.",
      "The camera swings round to the side so C1 is in view.",
      "LOCKED on C1; IN and OUT gauges each count one turn together.",
      "The lock on “lock”; one turn each lands on “one turn in”.",
      "Continuous.",
      "A lock and a flip on “lock”, a whoosh on “spins”, a chime on the count.",
      "Locking a different part changes the ratio: 1 : 1."),
     ("Oil does the holding", S("clutch"), S("converter"),
      "The two clutch packs cut open: friction discs on the input hub, steel plates in a drum, a piston, the oil chamber; a valve block feeds them through lines.",
      "Built in code.",
      "Down the shaft to the packs, side on, drifting along to C2.",
      "VALVES, OIL, CLUTCH PLATES in turn; then LETS GO (red) on C1 and GRABS (green) on C2.",
      "Oil runs up the line on “oil”; C1's chamber drains on “lets go” while C2's fills on “grabs”.",
      "Cut.",
      "Blip, slide, thump on “squeeze”, a stall on “lets go”, a lock on “grabs”, an impact on “shift”.",
      "Show what physically holds and locks, and what a shift is."),
     ("Sitting still in Drive", S("converter"), S("payoff"),
      "The torque converter cut open: the engine's fan turning at idle, oil flung round into the second fan, which strains but does not turn; then a track down the shaft past the held band to the wheel, its red caliper clamped on the disc.",
      "Built in code.",
      "Side on to the converter, pushing in; a flash, then a tracking move along the whole shaft to the brake, held.",
      "A name tag (TORQUE CONVERTER); ENGINE'S FAN and SECOND FAN; BRAKE.",
      "The track starts on “idle” and arrives on “brake”; held 1.1 s.",
      "Continuous into the payoff.",
      "A low buzz on “red light”, a splash on “flings”, straining thumps under “too weak”, a stamp on “brake”.",
      "Why the car can sit still in gear."),
     ("Ten from four", S("payoff"), dur,
      "The wheel rolls away; three more gearsets pop into line behind the first; held (red) and locked (green) parts change with every gear.",
      "Built in code.",
      "A pull back and round to see all four sets, still turning at the end.",
      "A gear counter 1 → 10 (10 in amber on “ten”); the sets numbered 1–4 on “four”.",
      "Ten ticks, the tenth on “ten”; the numbers pop in on the first “four”.",
      "End of video.",
      "Pops as the sets arrive, a tick per gear, a riser and an impact on “ten”, a chime on “four”, a swell at the end.",
      "The payoff: the same trick, four times over, makes ten gears."),
    ]
