<!-- Authored per video. `lockstep report` inserts this file into docs/production_report.md
     after the measured sections. -->

## Technical accuracy review

| On screen / spoken | Status |
|---|---|
| The camp, breakfast, just past midnight | A newspaper letter of 17 September 1859, quoted in Green et al. 2006 (docs/sources.md). The witness slept "in the open air", so there are no tents; the report does not say gold miners, so neither does the script |
| The place | The letter says only the Rocky Mountains. The peaks are the Maroon Bells, from US elevation data: a real place in that range, not a claim that the camp was there |
| The red sky | Red, crimson, white and green streamers and a crown overhead are in the reports. The curtains are computed: oxygen green about 100 to 150 km up, red above it, violet at the lower edge. Their shapes that night are not recorded |
| Carrington's drawing | His own plate, his two patches where he marked them. The fire on them is added |
| The Sun close to, the cloud, the field lines | Built from what is known of such storms; no picture of the 1859 flare exists. Sizes and speeds are not to scale, and field lines are a way of drawing, not things |
| "electrified gas", eighteen hours | About 17.6 hours |
| "a spark leapt from one operator's forehead" | F. W. Royce, Washington, 28 August 1859: the first storm of that week, so it is dated on screen. The face is invented |
| Boston and Portland | Their messages as printed in 1860, shortened, no word changed. The voices are actors |
| The storm fighting the batteries | Two currents on one wire, coloured to tell them apart. Real currents add or cancel along the whole wire; they do not meet at a point. A way of drawing it |
| The desks | A key, a sounder and Grove cells of the period's kind, not those offices' own. The wire is lit so it can be followed; it did not glow. The steeple in Boston's window is of the Old North Church's kind, simplified: the church had one from about 1806 to 1954. The view is composed, not the office's own |
| "half as strong ... blacked out Quebec" | NASA: a Carrington-class storm is "twice as bad as the March 1989 Quebec blackout". The hotel on the cliff is the Chateau Frontenac, drawn after its general plan, not measured; the town around it is a model, not a survey. NASA's account has the whole province dark; that it was floodlit that night, and went dark at that second, is the picture's guess |
| 2012, "a week earlier", "everything that plugs into a wall" | The same NASA page, which says such a storm "could cause" it; the script says "could have". The film is that eruption |
| The night side going dark | An illustration on NASA's map of city lights, not a forecast |

## Defects found during QA and fixed

| Found | Cause | Fix |
|---|---|---|
| Tents in the camp | invented | taken out; bedrolls and packs |
| A dome over Boston, first gold (a later century's), then one a cold viewer took for a mosque | the wrong landmark for a glance | a white New England steeple |
| The dead sounder could not be seen, and the lifted wire was not in the picture | the twist's two shots were lit for mood | a wire that hangs clear of its post, a sounder turned to show its lever and lit, one unbroken wire to the pole outside |
| The crown was the darkest part of its own sky | curtains stop short of the point their rays meet in | light added where every ray points |
| Two glowing ropes on the Sun | ribbons of even width | ragged strips burning outward |
| Sparks like wood shavings | wide and dim | a third of the size, six times as bright |
| A blackout that looked like an unfinished model | windows vanished with the light, snow got brighter | dark glass that reflects the sky, less light, cars still moving |
| Six seconds on one brass key on a grey desk (both cold viewers nearly left there) | the line about the batteries had no picture of its own, and the key's shot no light and no event | a new shot of the two currents fighting on one wire; the key close, in low sun, every tap a spark and light down the line |
| Quebec was plain boxes | nothing in it was anywhere | the Chateau Frontenac on its cliff, floodlit, going dark on the word |
| Lights still on while the voice said "shut down everything" | the wave was timed to the end of the shot | timed to the words |
| Every finished frame refused at the build | the two renderers each kept their own rule for "out of date" (engine) | one rule, engine/blender/stamps.py |
| Grain round every soft edge over a painted sky | the mask was never denoised | denoised in the compositor (engine) |
| A film clip that stepped like slides and turned blue halfway | the wrong stretch of it | another stretch, cropped to the eruption |

## Creative self-assessment

Two cold viewers saw stills every 1.5 s and the subtitles, nothing else. Both stayed to the end, and both told it back in one sentence as it was meant:
operators unplugged their batteries and went on talking on the power of the northern lights. Both liked the loop into the first line.

- Strongest: the first frame, the breakfast at midnight, the spark from the forehead, the glowing wire after the silence, NASA's film.
- Weakest, by both: the calm desk before the request, 0:40 to 0:45. It was rebuilt after the second test (macro, low sun, a spark at every tap); no third viewer has
  judged the new one.
- Left as they are, knowingly: "bright daylight" is said over a red night (the witnesses' own puzzle, answered at "midnight"); the operator is a silhouette; the coast shot
  holds still for the line it carries; Quebec opens a second chapter after the story's peak; "a week earlier" is said once and not explained.
- 87 s is long for a Short. The length is the dialogue and its two silences. If retention falls, look first at 1:07.

## What was not verified

The mix was measured, not heard. Playback inside YouTube's own app, and loudness on a real phone, were not checked.
