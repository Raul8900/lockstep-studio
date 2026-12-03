# Reference stills

The channel's visual bar. The look-dev pass and the reviewer (reference/qa.md) compare every style
frame side by side with these. They change only when the channel owner says so.

Both are built in `videos/look-reference/` (one scene each, no narration) and rendered with
`node engine/render.js videos/look-reference still 1.5s 4.5s` (stills render at gpu-final).

| File | Shot | How it was made | Why it is the bar |
|---|---|---|---|
| `ref-mechanism.jpg` | the Taipei 101 damper ball, close, in `studio-dark` | `scenes/s01_mechanism.js`: softbox studio env, floor pool light, contact shadow, 16 samples, DoF aperture 0.12 | a single hero object: lit metal, rim-separated, grounded, graded backdrop |
| `ref-exterior.jpg` | the Taipei 101 tower at night in a typhoon, `night-practical` with a storm sky | `scenes/s02_exterior.js`: physical storm sky, low moon key, rim, lit window instances, crown practicals, rain, 16 samples | an environment: depth, atmosphere, practical light, scale |
