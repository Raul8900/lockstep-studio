# Creative brief — “The Storm on a Soap Bubble”

## Audience and promise

People scrolling past science shorts, who think they know what a soap bubble is. In under a minute they see one as a
world: jets, storms, a slow death, an end. Afterwards they can say "every bubble has weather, and the colours tell you
when it will pop", and check it with washing-up liquid tonight. They stop because the first frame is a planet nobody
has seen, and it is already moving.

This piece is also the proof of the engine's new picture quality (foundation-v8): the picture leads, the voice says little.

## Angle

1. **A planet that turns out to be a soap bubble** (kept): the picture itself is the twist, and it is physically honest: the
   flow on a film is two-dimensional turbulence, the same family of flow as a planet's cloud bands.
2. Soap bubbles predicted hurricanes: strong, but the picture would be a laboratory.
3. Why bubbles are coloured: true, abstract, everyone has seen a diagram of it.
4. The thinnest thing you can see: a number, no story.
5. A bubble's death in slow motion: done often, and it is one shot.

Angle 1 holds 2, 3, 4 and 5 inside it as its middle.

## Story

The protagonist is one bubble with less than a minute to live. The first line states its death; the picture calls it a
planet. The stake: what kills it, and when. It gets stranger: it fits in a hand; its storms are real enough that
physicists set them beside hurricanes; its colours are its own countdown. The outcome is held until the black film spreads and the
line breaks off ("And once the black spreads"), and the pop plays in silence. Then the turn that makes it everyone's:
every bubble you ever popped had its own weather.

The loop pair: "So next time you blow one, remember:" -> "This planet has less than a minute to live." The last shot
pushes into one of hundreds of bubbles until it is the planet of the first frame.

Beats: hook (the planet), storms (the flight over it), reveal (one hand, a soap bubble), real (the storms and the
hurricanes), colour (the countdown), drain (the black film, the pop), loop (every bubble).

## Hook

1. A coloured planet's limb rising out of black, storms turning: "This planet has less than a minute to live." (kept: the
   picture is unseen before, it moves, and the line gives it a deadline.) It opens "what kills it?", answered at the pop.
2. A pop in slow motion, reversed: "This is the end of the world." Gives the ending away.
3. A finger approaching a bubble: "You are about to destroy a planet." Needs a hand; the planet is lost.

The nine tests: mute, yes (a planet of flowing colour); one breath, 9 words; gap, each line opens one (which planet, how small,
real how, countdown to what, is that a hole); but/so, every beat is joined by but, and-stranger or so; cut anywhere, weakest after
"Same pattern", carried by "they're its countdown"; physical verbs, tearing, swallowing, slides, turns black; person-sized, one hand;
to take away, every bubble has weather and the black patch means it is about to go; speech, uneven lengths.

Script doctor, round 1: swiped on "Blue is thicker than gold. Gold is thicker than silver." (a list with no question) and asked
what "same rule" was. The colours became the countdown and the rule was said. Round 2: swiped on the sentence that said it
("how it starts tells you how strong it gets": too long, "a big one" read as a big bubble). It is now two short sentences.
After round 2 the paper itself was read: it ties a storm's peak to how fast it strengthens, over 171 storms, and does not claim a
forecast. The lines follow the paper ("The faster one grew, the stronger it got… Same pattern."), not the press summary.

## World and hero

One hero, the bubble, in one place: a field at violet dusk, seen first from so close that the place disappears and the bubble is a
planet in black space. Built in code: the film's colours are computed from its thickness (thin-film interference over the whole
spectrum), the thickness is carried by a simulated two-dimensional flow, and it reflects a photographed CC0 dusk sky, upright on
its near side and upside down on its far side as a real bubble does. The same simulation runs through the whole video, so the
storms are the same storms from every distance. Grass, mist, fireflies and hundreds of other bubbles fill the field at the end.

Nobody is in the story: the only people are "physicists", and the evidence for them is the real hurricane.

Abstract into physical: thickness is the colour itself, with its number beside it; time left is how far the black has come down.

## Shot plan

| Beat | Shot | Picture | Camera | Overlay | Media |
|---|---|---|---|---|---|
| hook, storms | s1_planet (path-traced) | the limb of a coloured planet, stars, light from one side; then low over its storms | rises over the limb, then flies along the surface | none | code |
| reveal | s2_reveal (path-traced) | the same planet in the same black; space brightens into dusk, the planet clears and wobbles: a bubble over a field | one pull back that settles | none | hdri "sunset meadow" -> dusk-field (Poly Haven, CC0; runner-up Belfast Sunset, no field) |
| real | s3_vortex, s3b_match (path-traced), film between | one vortex from straight above, winding up until it has an eye; Hurricane Florence from the space station, 4.5 s; then the vortex laid eye on eye over the hurricane | slow turn; the film's own drift | the storm's name, date and source | video "hurricane" -> florence (NASA, public domain; runner-up GOES timelapse of Elsa, no eye at this size) |
| colour | s4_drain (path-traced) | the bubble close, bands of blue, gold and silver sliding down | a slow rise | each colour's thickness, pinned to its band | code |
| drain | s4b_black (path-traced) | right down on the film as its colours slide away; the black comes over it like ink; then the bubble against the night, stars showing through the black | low over the film, then back and down | "under 30 nm" at the black | code |
| drain (end) | s5_pop (path-traced) | the hole opens in the black, the rim runs round, the film turns to droplets as the evening light comes back | up, and in among the droplets | "slowed down" | code |
| loop | s6_field (path-traced) | hundreds of bubbles over grass at dusk; one comes closer until it is the planet of the first frame | glides forward into it | none | dusk-field |

Path-traced at the full 1080 x 1920, about 4 to 8 s a frame on this machine's processor.
Gap: no free film of a vortex on a real bubble was found; the animation is labelled as a simulation in the report and the credits.

## Pacing

About 59 s as recorded (planned 48; the acted voice breathes, and the pauses on the reveal and the black are worth it). hook 3.8 s;
storms 3.8 s; reveal 6.5 s with 2.1 s silent on the wobble; real 14 s, the film 4.5 s; colour 9 s slow; drain 16 s slow, 5 s of it silent: on the
black, then on the pop; loop 6 s. Held moments: after "live", after "one hand", after "turns black", the pop. The setup that pays for them is
the reveal and the physicists' lines, two short sentences each.

## Look

style.json "dusk-iridescent": the film's own colours are the only strong ones; violet dusk, near-black, a warm horizon. White
captions, the key word in the pale gold of a thinning film. No grade over the path-traced shots; the hurricane is left as filmed.

## Sound and voice

aiden, hushed awe: grave at the hook, smiling at the reveal, impressed at the hurricanes, low and slow for the black, warm for the last
line. The voice is the engine's as it stands; this piece is about the picture. Music: the wonder palette, wonder to a build, dark while
the black spreads, silence at the pop, wonder again. Effects: air and slow wind over the planet, a soft suck on the pull back, a
wet tick and a spray of tiny glass taps for the pop.

## What would make this fail

1. The planet reads as a bubble at once, and the twist dies: black space, stars, a lit side and a dark side, no window
   reflections until the pull back.
2. The colours look like a filter: they are computed from thickness, reflect a real place, and the film is nearly clear where it is thin.
3. The black film reads as a hole, or the pop as a fade: the line says it is not a hole, the far side stays visible through it, and
   the pop has a rim, a direction and droplets.

## Retrospective

- A cold viewer of the first full build stayed for the planet, named the piece in one sentence and would watch the start again, but left at
  0:39: thirteen near-identical frames of one centred bubble on a brown field, and a black film that looked like a broken bowl. That
  stretch became a shot of its own (s4b_black), and the pop moved to the same night.
- The join between the planet and the bubble was a dissolve, and showed two storms for three frames. It is now one camera move in which
  space brightens into dusk.
