# Writing scenes (`scenes/sNN_<beat>.js`)

A scene is a JavaScript file that registers one draw function for one beat. The engine calls it
with a 2D canvas context and the time in seconds; it draws that instant. `templates/video/scenes/`
is a small working set: a photograph with a pull-back, a 3D Earth and Moon with NASA's maps,
archive film and a photograph with a laser drawn onto it. `videos/tacoma-narrows/` is the reference
production: a whole bridge built in code (`components.js`), its deck bouncing and twisting from the
narration's clock, a cross-section in the wind, and the real 1940 film shown whole as evidence.
`videos/penicillin-accident/scenes/s03_burst.js` builds a mechanism in code (a bacterium whose wall
of bricks cracks and bursts).

## Minimal scene with no external media

```js
(window.SCENE_DEFS = window.SCENE_DEFS || []).push(function () {
  const hit = at('touch', 'click');
  const start = sceneStart('touch');
  reviewAt(hit, 'Contact');
  sfx(hit, 'tine', 0.6, { note: 72 });
  addScene('touch', (ctx, t) => {
    const y = lerp(420, 900, tw(t, start, hit, E.in2));
    ctx.fillStyle = COL.ink;
    ctx.fillRect(220, 950, 640, 12);
    ctx.fillStyle = COL.accent;
    ctx.beginPath(); ctx.arc(CX, y, 50, 0, TAU); ctx.fill();
  });
});
```

Register `reviewAt(seconds, label)` during setup. Pick a time inside the piece, such as the reveal or the instant of contact. The review sheet samples it from the encoded cut. During `draft --clean` the renderer hides default captions and omits audio. For a custom text layer that duplicates narration, skip that layer when `window.CLEAN_PICTURE` is true.

## Anatomy

```js
'use strict';
(window.SCENE_DEFS = window.SCENE_DEFS || []).push(function () {
  /* 1. cues: every time in the scene comes from a spoken word */
  const c = { mould: at('discovery', 'mould'), killed: at('discovery', 'killed'), end: at('discovery', 'it', 2, 't1') };

  /* 2. media: declared once, here (never inside the draw function) */
  const dish = useImage('petri-dish');                       // media/petri-dish.jpg (lockstep take)
  const fleming = useImage('fleming', { cutout: true });     // media/fleming.cut.png (lockstep cutout)

  /* 3. sound, on the same cues as the picture */
  sfx(c.mould - 0.1, 'whoosh', 0.6);
  sfx(c.killed, 'impact', 0.8);

  /* 4. the picture: a pure function of t */
  addScene('discovery', function (ctx, t) {
    const pic = photo(ctx, dish, tw(t, c.mould - 0.5, c.end + 0.5, E.lin), { move: 'in', focus: [0.55, 0.5] });
    cutout(ctx, fleming, tw(t, c.mould, c.end), { x: 300, y: 1900, h: 1300, depth: 2, in: tw(t, c.mould, c.mould + 0.5) });
    circleIt(ctx, ...pic.at(0.6, 0.48), 160, 140, { p: tw(t, c.killed - 0.1, c.killed + 0.5, E.lin) });
  });                                                         // optional 3rd argument: how the scene ARRIVES
});
```

- File name `sNN_<beat id>.js`; files load in name order and must match the narration order.
- The first argument of `addScene` is the beat `id` from `script.py`. Every beat needs exactly one scene.
- Code used by several scenes goes in the video's `components.js` (top-level functions, loaded first).

## Time

- `t` is seconds from the start of the video — the same clock as the word timings.
- `sceneStart(id)` is the measured first word minus the chapter or video `lead` (0.12 s in new projects, 0.5 s if absent, first scene always starts at 0). The scene starts there and ends where the next
  begins. During a transition both scenes are drawn, each with the real `t`: have the frame full
  and already moving at the scene's first instant.
- `beatOf('id')` → `{ id, title, t0, t1 }`; `DATA.words` → `[{ w, t0, t1, beat, take, cls }]`;
  `DATA.dur` is the video's length.

### Cue keys
`at(beat, word, nth = 1, edge = 't0')`. The key is the word in lower case without surrounding
punctuation; apostrophes and hyphens stay (`"that's"`, `"twenty-eight"`). `bin/lockstep words
<slug> [beat]` prints every key with its time (`word#2` = second occurrence). A wrong key stops
the page with `cue not found: beat/word#n`, and `lint` names the nearest words.

### Shaping time
| Helper | Meaning |
|---|---|
| `prog(t, a, b)` | linear 0→1 as t goes a→b, clamped |
| `tw(t, a, b, ease = E.io3)` | eased `prog` |
| `pulse(t, c, attack = 0.08, decay = 0.5)` | 0→1→0 spike at c |
| `win(t, a, b, fadeIn = 0.25, fadeOut = 0.25)` | 1 between a and b with soft edges |
| `punch(t, t0, amt = 0.08, dur = 0.5)` | a scale ≥ 1 that kicks at t0 and settles: a zoom punch on a word |
| `shake(t, t0, amp = 14, dur = 0.6)` | camera shake for `photo`/`film` (`{ shake: shake(t, c.boom) }`) |
| `clamp`, `lerp`, `smooth` | |
| `E.lin in2 out2 io2 in3 out3 io3 out4 out5 io5 inExpo outExpo outBack outBackSoft outElastic ioSine` | easing curves on 0..1 |

### Randomness
`hash(n)`, `hash2(a, b)` → a stable value in 0..1; `rng(seed)` → a generator. Never `Math.random()`.

## Pictures and film (`media.js`)

Every picture is graded once, as it loads, by `style.json` → `grade` (contrast, saturation,
brightness, sepia, a tint), so photographs from different archives read as one film. `{ grade:
false }` keeps a picture's own colours.

| Setup (once) | |
|---|---|
| `useImage(name, o)` | a photograph, painting, print, map or texture from `media/` (`name` as taken). `o.grade` (false, or values that override the style's), `o.cutout: true` for `media/<name>.cut.png` |
| `useVideo(name, { from, to, focus, fit })` | a film clip: the seconds `from`–`to` of the source are cut into frames once (at 30 fps, under `out/media/`). `focus: [x, y]` — the part of a wide clip to keep. `fit: 'contain'` keeps the whole picture — old 4:3 film shown as a framed print over a blurred copy of itself (`film(…, { y, push })`) instead of cropped and blown up. The same clip can be used several times with different seconds |

| Draw (every frame) | |
|---|---|
| `photo(ctx, h, p, o)` → box | the picture filling the frame, the camera moving through it as `p` goes 0→1 (`tw(t, start, end, E.lin)`: the move spans the shot). `o.move`: `in` (default), `out`, `left`, `right`, `up`, `down`, `still`; `o.focus: [x, y]` the point (0..1 of the picture) the move centres on; `o.amount` (1); or `o.from`/`o.to`: `{ z, x, y }` zoom and centre — `{ from: { z: 2.1, x: 0.28, y: 0.12 }, to: { z: 1 } }` pulls back from a detail to the whole. `o.ease` (E.ioSine), `o.alpha`, `o.shake` |
| `photoPath(ctx, h, t, keys, o)` → box | a camera path through a picture: `[[time, { z, x, y }], …]` (zoom, and the point of the picture at the frame's centre), eased between keys — overview → face → detail, each arrival on its word |
| `film(ctx, h, local, o)` → box | the clip filling the frame; `local` is seconds since the shot began (`t - shotStart`). `o.speed` (1), `o.loop`, `o.dur` (the shot's length, for the camera move), and `photo`'s camera options (default: a gentle push-in). The last frame holds after the clip ends |
| `cutout(ctx, h, p, o)` → box | a cut-out standing in the frame: `x`, `y` where its feet are, `h` its height, `depth` (1.6; more = nearer the camera, moves more against the picture behind), `drift: [dx, dy]` over the shot, `in` 0..1 rises and fades it in, `flip`, `shadow` |
| `shots(ctx, t, list, o)` | several shots in one beat: `[{ at: time, draw(ctx, t, p, local, dur), cut }]` in order; each runs until the next starts (`o.end` for the last: `DATA.dur` or the next scene). `p` is 0→1 through the shot, `local` the seconds since it began. `cut: 'flash'` or `'dip'` gives the cut a 0.18 s accent |

The box a picture returns has `at(u, v)` → the frame position of the point (u, v) of the picture
(0..1 from its top left) wherever the camera has moved it: pin overlays to what is in the picture.

```js
shots(ctx, t, [
  { at: 0, draw: (ctx, t, p, local) => film(ctx, launch, local, { dur: c.orbit - 0 }) },
  { at: c.orbit - 0.2, cut: 'flash', draw: (ctx, t, p) => {
      const pic = photo(ctx, earth, p, { move: 'out' });
      pointer(ctx, ...pic.at(0.42, 0.37), 620, 520, 'LONDON', { p: tw(t, c.london, c.london + 0.6, E.lin) });
  } },
], { end: DATA.dur });
```

## 3D worlds (`world3d.js`, three.js)

A world is built once at boot, in code, from three.js shapes, materials and light (with free CC0
HDRIs, textures and props from `media/` for light and surfaces, reference/look.md); a draw function views it through a
camera. Frames are deterministic: every pose is set from `t`, never from a clock.

```js
const lab = world3d(async (T, w) => {                  // T: three.js; w: this world's helpers
  await w.lightRig('studio-dark');                      // graded dark backdrop, warm key, cool rim, a floor that fades out
  const dish = w.cyl(0.25, 0.04, '#dfe8ee', { at: [0.6, 1.0, 0.3] });   // a prop: a petri dish
  const bench = w.box([1.6, 0.9, 0.7], 'data', { at: [0.6, 0.45, 0.3] });   // edges bevelled in a film world
  w.contact([dish, bench]);                             // soft contact shadows where they touch the floor
  const big = w.label('1928', { size: 0.6, color: 'accent', at: [0, 2.6, 0] });
  const route = w.line([[-2, 0.05, 1], [0, 0.6, 1.5], [2, 0.05, 1]], { color: 'accent' });
  return (t) => {                                       // the world's state at time t — set everything from t
    dish.scale.setScalar(pop3(t, c.dish));                 // the hero appears on its word
    dish.rotation.y = 0.3 * t;
    big.scale.set(big.userData.baseScale[0] * pop3(t, c.year), big.userData.baseScale[1] * pop3(t, c.year), 1);
    route.draw(tw(t, c.a, c.b, E.lin));
  };
});

addScene('lab', (ctx, t) => {
  const v = view3d(ctx, lab, t, camPath(t, [
    [c.start, { from: [0, 2, 9], to: [0, 1, 0], fov: 40 }],
    [c.saw,   { from: [1.8, 1.6, 3.6], to: [0, 1.4, 0], fov: 32 }],
  ]));
  if (v) pointer(ctx, ...v.project([0.6, 1.02, 0.3]), 700, 600, 'THE DISH', { p: tw(t, c.saw, c.saw + 0.6, E.lin) });
});
```

### Built in code (`kit3d.js`)

People are built as jointed characters from these shapes (reference/characters.md has the rig,
the proportions and the posing). In a film world `box` and `cyl` have bevelled edges (`o.bevel`
in metres; default 2% of the smallest side; 0 for toon and glow shapes; `o.bevelSegments`).


| `w.` | |
|---|---|
| `studio({ color, floor, light, intensity })` | a flat, even stage for diagrams and toon worlds; for anything lit, use `lightRig` |
| `box(size, c, o)` · `ball(r, c, o)` · `cyl(r, h, c, o)` · `capsule(r, len, c, o)` · `cone(r, h, c, o)` · `torus(r, tube, c, o)` · `group(o)` | shapes, placed: `o.at`, `o.rot`, `o.parent`, `o.toon` (cartoon shading), `o.glow`, `o.outline` (a dark rim) |
| `label(text, { size, color, weight, flat, at })` | text standing in the world, facing the camera (`flat`: a fixed plate); scale it with `pop3(t, t0)` × `userData.baseScale` |
| `line(points, { color, radius, glow })` → `.draw(k)` | a tube through points that draws itself on |
| `arrow(from, to, { color, radius, glow })` → `.grow(k)` | an arrow that grows from its start |
| `instances(geometry, material, n)` → `.set(i, pos, scale, rot)` · `.commit()` | many copies of one shape posed every frame: crowds, bricks, cells, particles, rain |
| `await picture(name, { width, at, rot, frame })` | a real photograph from `media/`, graded, on a framed board standing in the world — evidence inside the story |
| `toon(color)` · `outline(object, color, thick)` | the cartoon material and rim, for anything you build with `T` |
| `pop3(t, t0, d)` | a scale 0 → 1 that overshoots a little: things appearing |

### Lights, materials, models

| `w.` | |
|---|---|
| `await lightRig(name, o)` → `{ key, rim, fill, backdrop, floor }` | a whole lit stage in one call: `'studio-dark'` (objects, mechanisms), `'golden-exterior'` (outdoors by day), `'night-practical'` (storms, cities, night); sets the film grade under the world's own settings. Options and the table: reference/look.md |
| `contact(obj \| [objs], { y, size, height, darkness, blur, opacity, static })` | soft contact shadows where things meet the floor (a blurred top-down depth render on a plane); `static: false` for things that move, `.redraw()` after moving a static one |
| `room(intensity)` | even studio light (three.js RoomEnvironment) |
| `await sky(name, { background, blur, intensity, rotate })` | an HDRI from `media/` lights the world and is its background (`background: false`: light only) |
| `sun({ dir, intensity, color, shadow, area })` · `ambient(color, intensity)` | a key light with soft shadows; a fill |
| `background(color)` · `fog(color, near, far)` | colours may be roles (`'subject'`) or values |
| `ground({ color, size, shadowOnly, opacity, y })` | a floor; `shadowOnly` catches shadows only — draw `photo()` first and the model stands in the photograph |
| `await model(name, { height \| size, at, turn, ground, shadows })` → `{ object, clips, act(t, schedule) }` | a realistic prop from `media/` (Poly Haven, Khronos), cloned; `act` plays its own clips if it has any |
| `await texture(name)` | a picture from `media/` as a texture: a planet's surface, a poster on a wall |
| `mat(color, o)` · `glow(color, intensity)` · `glass(o)` | materials that look right under image-based light |
| `add(object)` · `scene` · `T` | anything three.js can build: shapes, lines, points, text sprites |

| View | |
|---|---|
| `view3d(ctx, world, t, cam, o)` → `{ camera, project([x, y, z]) → [px, py, inFront] }` | renders the world over whatever is already drawn; its background is transparent unless it has a sky or a background colour. `cam`: `{ from, to, fov, roll }` |
| `camPath(t, keys, { ease })` | the camera along `[[time, { from, to, fov, roll, ease }], …]`, holding before the first and after the last key |
| `orbit(t, { center, radius, height, speed, start, fov })` | circling a point |

Rendering in software takes about 0.2 s a frame with shadows; that is fine for a minute of 3D.

### Film worlds (`film3d.js`): the cinematic look

Pass `{ film: { … } }` as the second argument of `world3d` and `view3d` renders the world like a
camera instead of a viewport: each frame is the average of `samples` renders spread across the
shutter (real motion blur) and the lens aperture (real depth of field), in HDR, then bloom,
halation, an anamorphic streak, lens flare, AgX tone mapping, a lift/gamma/gain grade, chromatic
aberration and grain. `videos/look-dusk-runway/` is the worked example (an airliner braking on a
runway at golden hour, built from measured sections); read its scene and `components.js` before
building one.

**Clean and stylised, not photoreal.** The look to aim for is a well-lit, well-composed animation
with correct shapes, not a photograph, and not everything reflective or shiny. Surfaces are matt or
satin by default (roughness 0.4 or more); a metal part may read as metal (metalness up, roughness
0.3–0.5, brushed or painted) and only a part that really is polished (a chrome piston rod, a mirror)
goes below 0.3. Every hero surface gets one detail layer, a key and a rim, contact grounding, depth
from haze or the lens (reference/look.md). Start from a `lightRig` preset: it sets the light and the
grade together, and the world's own `film` settings override it. Outdoors by day, a low sun from
the camera's side so the subject is lit rather than silhouetted, soft shadows, a clear sky gradient.
The film defaults are light (bloom
0.12, no halation, streak or aberration, grain 0.01) and the presets keep them so; add gloss, wet
reflections, bloom, spray or grain only where the story needs them, and check each one at full size.
A shiny or wet look multiplies what can go wrong and is what made earlier tests read as uncanny.

**References first, then shape, then light.** Before writing geometry for a real object
(an aircraft, a car, a bridge), collect side, top and front reference drawings with dimensions
and write its measurements down (stations along the length: top, bottom, half-width). Build the
body from those numbers with `w.loft` and `w.wing({ stations })`, not from spheres and cylinders.
Then check the silhouette: render the object alone from the side, top and front with an
orthographic-like camera (2 km away, a narrow fov, `near`/`far` close around it) on a plain
background and overlay the renders on the reference views; fix whatever differs before lighting
the shot. Only then light and frame it, and look at every test still at full size (not a
thumbnail) next to the references before the long render.

```js
const world = world3d(async (T, w) => {
  await w.atmosphere({ sun: [-0.99, 0.1, 0.11], sunColor: [11, 5.8, 2.4], zenith: [0.035, 0.11, 0.4], horizon: [1, 0.72, 0.46],
                       clouds: 0.25, haze: { density: 0.00012, falloff: 0.03, tint: [...] } });
  const disc = w.surface({ color: '#8a9096', metalness: 0.8, uniforms: { uGlow: { value: [0, 0, 0] } },
    glsl: { albedo: `rough = 0.3 + 0.3 * fbm(P.xz * 4.0); h = 0.002 * vnoise(P.xz * 80.0); emit = uGlow * smoothstep(0.4, 0.8, L.y);`,
            light: `outgoingLight *= 0.9;` } });
  // each frame: disc.uniforms.uGlow.value = blackbody(900) — hot metal glowing
  return (t) => { /* poses from t */ };
}, { film: { samples: 16, shutter: 0.5, aperture: 0.02, focus: 200, saturation: 1.12, contrast: 1.06 } });
addScene('look', (ctx, t) => view3d(ctx, world, t, (tt) => ({ from, to, fov, focus })));   // cam may be a function of t: it moves inside the shutter
```

| `w.` | |
|---|---|
| `await atmosphere(o)` | an analytic sky in linear HDR (sun disc, twilight glow, forward scatter, a cloud deck lit from below, stars) that also lights the world (PMREM), plus height fog with sky in-scatter: distance turns blue and soft |
| `surface({ color, roughness, metalness, uniforms, bump, glsl: { pars, albedo, light } })` → material with `.uniforms` | a physical material whose look is written in GLSL: `albedo` sets `base`, `rough`, `metal`, `h` (relief), `emit`, `wet` from `P` (world position), `L` (object position), `UV`, `N`; `light` changes `outgoingLight` after lighting; `pars` holds your own functions. `uT` is the time; the noise library (`fbm`, `ridged`, `voronoi`, `vnoise`) is always there |
| `mirror({ y, res })` → `{ glsl, uniforms, hide(obj) }` | a planar reflection: `mirror(P, N, rough)` in a surface's `light` code returns the reflected world, blurred by roughness (a 16-tap disc, slightly stretched). Use sparingly: a damp patch, not a mirror floor |
| `lights(list, o)` | point lights that stay a crisp size at any distance (runway, city, cockpit lights) |
| `puffs(n, o)` → `.set(i, at, size, alpha, seed)` · `.commit()` | soft lit smoke, spray and dust |
| `loft(stations, o)` | a body from measured cross-sections along z: `{ z, top, bot, hw, yw, e, eb }` per station (top and bottom heights, half-width at height `yw`, superellipse exponents of the upper and lower halves), smoothed with monotone cubics so it never overshoots; `geo.userData.at(z)` gives the section at z. Fuselages, car bodies, hulls |
| `lathe(profile, o)` · `wing(o)` | bodies of revolution (nacelles, bottles, rockets, wheels) and aerofoil surfaces; `wing({ stations: [{ s, le, c, y, twist, thick }] })` follows a measured planform (kinks, dihedral, taper) |
| `blackbody(K)` · `handheld(t, amp, seed, freq)` | the colour of hot metal; a camera operator's drift |

**Render tiers.** A shot declares how much it moves:
`view3d(ctx, world, t, cam, { motion: 'still' | 'slow' | 'fast', dof: true })`. `--tier draft` (or
`LOCKSTEP_TIER`) renders everything at 1 sample, no blur, no lens — for look-dev only, never for a
delivered frame. The two final tiers never render a frame below what it had before tiers existed:
the world's own `film.samples` (12 when it sets none), motion blur from its shutter on every shot,
and depth of field wherever it asks. They only raise samples: `cpu-final` (the default where WebGL
runs in software) to at least 8 for still and slow shots, 12 for fast ones and 12 with depth of
field; `gpu-final` (the default on a real GPU, and for `still`) to at least 16. The film target has
no MSAA, so the samples are the anti-aliasing: under about 8, edges stair-step.
`LOCKSTEP_FILM_SAMPLES` sets the count outright (quick looks).

Film settings (`FILM_DEFAULTS` in film3d.js): `samples`, `shutter` (0.5 = 180°), `aperture`
(metres; 0 = everything sharp), `focus`, `exposure`, `bloom`, `threshold`, `bloomScatter` (how far
the glow spreads), `halation`, `streak`, `flare`, `vignette`, `aberration`, `grain`, `saturation`,
`contrast`, `lift`/`gamma`/`gain`. Look-dev without editing code:
`LOCKSTEP_FILM='{"exposure":1.4}' LOCKSTEP_FILM_SAMPLES=1 node engine/render.js <video> still 3s`.
Cost: about 1.2 s a sample in software, so a 12-sample frame at cpu-final is ~15 s and a
16-sample still ≈ 20 s; a 6-second shot renders in about an hour. Look-dev at `--tier draft`. On a GPU the same frames take a fraction of
that, and the same command runs there: the render finds the GPU itself and renders at gpu-final, with
nothing to set (render.js, "One place to start Chromium").

## Draw a full-frame material with WebGL2

Use `shaderLayer` for an original texture, an optical effect or geometry defined by an equation. Create the program once in setup. Here a wave travels out from a contact point. Replace `ripple` with the matching beat id.

```js
(window.SCENE_DEFS = window.SCENE_DEFS || []).push(function () {
  const paintWave = shaderLayer(`#version 300 es
precision highp float;
uniform vec2 resolution;
uniform float phase;
out vec4 frag;
void main() {
  vec2 p = (gl_FragCoord.xy - 0.5 * resolution) / resolution.x;
  float d = abs(length(p) - phase);
  float crest = 1.0 - smoothstep(0.001, 0.006, d);
  frag = vec4(mix(vec3(0.025,0.09,0.14),vec3(0.8,0.95,0.87),crest),1.0);
}`);
  const onset = sceneStart('ripple');
  addScene('ripple', (ctx, t) => paintWave(ctx, {phase: 0.06 + (t - onset) * 0.25}));
});
```

`resolution` is supplied as `vec2(1080, 1920)`. Fragment coordinates start at the lower left. Pass every other active uniform on every draw as a finite float or an array of two to four finite numbers matching a vector. Programs share one opaque canvas. Draw labels or additional layers afterwards. Do the anti-aliasing in the shader and calculate the state directly from time. For a working material, shared sound clock and geometry test, read `videos/pearl-organ/components.js` and `verify_motion.js`. For Canvas comparisons, study `videos/moonpress/` and the photo match in `videos/five-feet/`.

## Overlays (`overlays.js`)

Drawn over a picture, film or 3D, with a soft shadow that reads on anything; each builds in with
`o.p` 0→1 keyed to the word that introduces it, and takes colour roles. Use one at a time.

| | |
|---|---|
| `bigNumber(ctx, value, x, y, o)` | a value shown whole on entry: `prefix`, `suffix`, `decimals`, `sep: false` (years), `label` (a line under it), `size` (230), `color`, `count: true` only for genuine running totals, `t` + `hit` (a punch when it lands) |
| `ringGauge(ctx, cx, cy, r, share, o)` | a ring filling to `share` (0..1) with ticks; `show(k)` → the text inside (blank by default, `percent: true` only for sourced shares), `label`, `color`, `ticks` |
| `pointer(ctx, tx, ty, lx, ly, label, o)` | a label on a dark plate with a leader to a point of the picture: `color`, `size`, `plate: false`, `t` (the dot breathes) |
| `circleIt(ctx, x, y, rx, ry, o)` | a hand-drawn ring drawing itself round something: `color` (alert), `lw`, `seed` |
| `arrowTo(ctx, x0, y0, x1, y1, o)` | a hand-drawn curved arrow: `bend`, `color`, `lw` |
| `spotlight(ctx, x, y, r, o)` | darkens all but a soft circle: `dark` (0.62), `soft` |
| `stamp(ctx, str, x, y, o)` | a word slammed on at an angle — DENIED, 1928, FREE: `color`, `size`, `angle` |
| `nameTag(ctx, name, sub, x, y, o)` | a person's or place's name with a line under it, sliding in on a plate: `align: 'right'`, `color`, `size` |
| `stagger(p, i, n, spread)` · `numText(v, o)` | the share of a group's build-in that is item i's; a number as text |

## Type, motion, drawing

- **Type that moves** (`text.js`): `textBlock(ctx, 'Text with *emphasis* and [a role](alert)', x, y, w, { size, p, reveal: 'rise' | 'pop' | 'slam' | 'type', fit, h, upper })`;
  `sayText(ctx, t, beat, x, y, w, o)` — the narration's own words, each on its word; with it,
  `hideCaptions(t0, t1)` in setup so the same words are not on screen twice.
- **Things that act** (`kit.js`): `bob(t)`, `sway(t)`, `breathe(t)`, `wiggle(t,
  { from, until })`, `hop(t, t0)` → `{ dy, squash }` — apply to a cut-out's `y`, rotation or scale;
  `bubble(ctx, x, y, w, h, tailX, tailY, { text, think, p })` for speech.
- **Drawing** (`core.js`, `kit.js`): `text`, `measure`, `pill`, `line`, `polyline` (with progress),
  `arrowHead`, `dot`, `ring`, `glow`, `rr`/`fillRR`, `withAlpha(ctx, a, fn)`, `withCam(ctx, { fx,
  fy, zoom, dx, dy, rot }, fn)`, `roughLine`/`roughCircle`/`highlighter`, `icon(ctx, name, …)`
  (Lucide; `lockstep icons <word>`), `fitSize`, `bigWord`.
- **Colour roles**: `COL.subject`, `COL.accent`, `COL.data`, `COL.alert`, `COL.good`, `COL.ink`
  (and `rgba(COL.x, a)`, `mixHex`). Use `STYLE.inks` for additional named material colours in `style.json`. `lint` warns on typed colours
  except black, white and greys.
- **Constants**: `W = 1080`, `H = 1920`, `FPS = 30`, `CX = 540`, `TAU`, `SAFE = { l: 70, r: 1010,
  t: 270, b: 1470 }`. Fonts: `F.disp` (numbers, names, stamps), `F.ui`, `F.mono`; `fontCSS(weight,
  size, family)`.

## Transitions between scenes

Inside a beat, cuts are shots (`shots`). Between beats, the third argument of `addScene` says how
the scene arrives; without one, the style's default (`cut` unless `style.json` says otherwise).

| Type | |
|---|---|
| `{ type: 'cut' }` | a hard cut on the boundary — the default; the references cut or keep the camera moving |
| `{ type: 'flash' }` | a cut hidden under a quick flash (`color`) |
| `{ type: 'fade' }` | a cross-fade: time passing |
| `{ type: 'zoomIn', fx, fy }` / `{ type: 'zoomOut', fx, fy }` | dive into a point of the old shot / pull back from it |
| `{ type: 'panDown' }` `panUp` `slideLeft` `slideRight` | the camera travels |
| `{ type: 'gl:<Name>', params, ease }` | one of 223 shader transitions (`lockstep transitions <slug>` shows the shortlist; `--all` every one): `gl:CrossZoom`, `gl:WhipPan`, `gl:FilmBurn`, `gl:InkBleed` … one family per video, sparingly |

## Sound
`sfx(time, type, gain = 1, { pan, pitch })` in setup code, on the same cue as the picture. Types:
`whoosh` (camera moves, cuts), `impact`/`thump` (a reveal, a number landing), `riser`/`swell`
(into a twist), `stamp`, `pop`, `blip`, `tick`/`count`, `chime`, `zip`, `slide`, `lock`, `deny`,
`sample` (recorded sound by credit name, see [audio.md](audio.md)), `tine` (MIDI note), `surf`, `motor`, `fire`, `splash`, `rip`, `flip`, `slice`, `data`, `boot`, `call`, `stall` (reference/audio.md).

## Performance

`node engine/render.js videos/<slug> bench 12s 40s` prints the draw time of a frame. Photographs
and film draw in 40–50 ms; 3D with shadows in about 200 ms. Costly in 2D: `ctx.filter` in a draw
function (the grade is applied once, at load), `shadowBlur` on hundreds of items, big `clip()`
regions in loops.

## Debugging

| Message | Cause |
|---|---|
| `cue not found: beat/word#n` | the word is not in that beat — `lockstep words <slug> beat` |
| `no picture media/x.jpg` | not taken, or not restored — `lockstep media <slug>`, `… restore` |
| `useImage('x') called after loading` | declared inside a draw function |
| `film clip x: …` | ffmpeg could not cut the clip (the message says why); `from` beyond its end gives no frames |
| `model media/x.glb: …` | the file is missing or not glTF 2.0 |
| `caption/word mismatch at …` | `caption_phrases.json` differs from the narration — `lockstep captions <slug>` |
| `beats without a scene: …` | a beat in `script.py` has no `addScene` with that id |
| `dark_frames` in `scan` | a frame that is black and flat — a shot that draws nothing at that time |

`bin/lockstep still <slug> --safe 12.5s` shades the platform's keep-out areas. Times may be given
as seconds (`12.5s`) or frame numbers (`375`).
