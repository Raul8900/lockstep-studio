# Reference stills

The channel's visual bar. The look-dev pass and the reviewer (reference/qa.md) compare every style
frame side by side with these. They change only when the channel owner says so.

Both are built in `videos/look-reference/` (one scene each, no narration) and rendered with
`node engine/render.js videos/look-reference still 1.5s 4.5s` (stills render at gpu-final).

| File | Shot | How it was made | Why it is the bar |
|---|---|---|---|
| `ref-mechanism.jpg` | the Taipei 101 damper ball, close, in `studio-dark` | `scenes/s01_mechanism.js`: softbox studio env, floor pool light, contact shadow, 16 samples, DoF aperture 0.12 | a single hero object: lit metal, rim-separated, grounded, graded backdrop |
| `ref-exterior.jpg` | the Taipei 101 tower at night in a typhoon, `night-practical` with a storm sky | `scenes/s02_exterior.js`: physical storm sky, low moon key, rim, lit window instances, crown practicals, rain, 16 samples | an environment: depth, atmosphere, practical light, scale |

## Candidates (not the bar yet)

Three more scenes live in `videos/look-reference/` as candidate reference stills. They are not the
bar until the channel owner locks them, so the reviewer does not compare against them yet.
Render them with `node engine/render.js videos/look-reference still 6.25s 6.75s 7.25s 7.75s 8.2s 10.5s 13.5s`.

| Time | Shot | Scene | What it is meant to show |
|---|---|---|---|
| 8.2 s (turnaround 6.25–7.75 s) | Elisha Otis as a character beside his real portrait on a board | `scenes/s03_person.js`, `refCharacter` in `components.js` | a real person built as a character (reference/characters.md), lit by the scene, next to the portrait he was modelled from |
| 10.5 s | a lighthouse and keeper's cottage on a headland in low golden sun | `scenes/s04_daylight.js` | a daytime exterior: warm key, long shadows, sky, grass, a wall leading in |
| 13.5 s | an 1850s machine workshop by window light | `scenes/s05_workshop.js` | an interior: sun shafts, a belt-driven lathe from a line shaft, period props |
