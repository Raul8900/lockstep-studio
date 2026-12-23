<!-- Authored per video. `lockstep report` inserts this file into docs/production_report.md
     after the measured sections. -->

## Technical accuracy review

| On screen / spoken | Status |
|---|---|
| “less than a minute to live” | A soap bubble in open air usually lasts seconds to a minute; true of the kind of bubble shown, not a law |
| “Physicists watched them spin up on a bubble. The faster one grew, the stronger it got.” | Meuel et al. 2013 (docs/sources.md): vortices on heated half bubbles; peak intensity tied to the rate of strengthening |
| “a hundred and seventy-one hurricanes and typhoons. Same pattern.” | The same paper's count and claim |
| 250 / 150 / 100 / under 30 nm | Computed: reflectance of a water film (n 1.33) in air at normal incidence. Each label points at a spot whose film, in the simulation, is within a few nanometres of that and is looked at nearly straight, so it also shows that thickness's colour |
| The storms on the bubble | A simulation (two-dimensional flow), not footage. The planet and the dusk field are built in code |
| The one storm that spins up | The same film wound by the turning of a single ideal vortex (Lamb and Oseen's formula), its eye thinned; a picture of the experiment, not its data |
| “slowed down about 100 times” | For a bubble 10 cm across whose film tears at about 10 m/s the hole takes about 16 ms to run round it; here it takes 1.5 s |
| The pop | Built in code from how a soap film bursts (a rim collecting the film's water, shedding drops); slowed, and the drops drawn larger than life |
| The film's colours | Real hues for each thickness; brighter against the background than a camera would record |

## Defects found during QA and fixed

| Found | Cause | Fix |
|---|---|---|
| A film of black and white streaks | the stock thin-film material at a refractive index of 1 | a film written from the interference sum |
| Landscape rendered with the bubble in it | the surround was taken with the shot's own objects showing | they are hidden while it is rendered |
| The sun's glow looked like a giant disc | a light with an edge | a glow that fades with no edge |
| Fireflies broke into grain | points far out of focus at few samples | drawn as the discs they would be |
| The planet looked like a marble | no air, big stars, storms without order | a skin of air, finer stars, one great storm and a smaller one that winds into it |
| The black film looked salmon, then like clear glass | a bright sky, then a mid-brown field, behind a clear film | the camera rises, the field dims as the film thins, the black is 6 nm and has a clean edge with silver along it |
| Thin bands broke into beads | the wound flow was finer than its own grid | computed at twice the grid, softer where it is drawn out |
| Drops smeared into pink cloud | thousands of refracting drops at a few samples | each drop's picture worked out as a ball lens |
| White dashes mirrored in the film | far lamps on the free sky's horizon | single hot pixels taken out of the sky once |
| “250 nm” pinned to violet | a film seen at a slant has the colour of a thinner one | the label's place is searched for both: that thick, and seen straight enough to look it |

## Creative self-assessment

What works: the first frame (a planet with weather nobody has seen), the planet turning clear in the last light, the two eyes winding into
each other, the tear running through the black. What is weakest: the narration's delivery (left as it is, this pass was for the picture),
and the middle stretch on the close storm, which is colour and motion without a new idea for five seconds. A second pass would shoot
that stretch from a lower angle with the bubble's curve in frame, and record the voice again.

Two rounds with a fresh reviewer on stills. The first passed 2 of 16 frames, the second 3 of 17 against stricter eyes at full size; every
fault named in the second (the black film, the gold and silver labels, the pop's stray panel and smears, grain on the small bubbles, the
flat planet) was then fixed, but the result was not reviewed a third time: two rounds is the limit set for this repository.

## What was not verified

Playback inside the platform apps; loudness on real devices. The mix was measured, not heard.
