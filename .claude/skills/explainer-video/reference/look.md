# Look: how a frame earns a pause

Every 3D shot inherits these rules. They are the bar the look-dev pass and the reviewer grade
against, next to the two reference stills in `reference/look/` (what "good enough" looks like on
this channel). A frame that is correct but flat fails: a viewer scrolls past a beige void however
true the mechanism in it is.

## The rules

1. **Light first.** Every 3D shot starts from a lighting preset (`await w.lightRig('studio-dark' |
   'golden-exterior' | 'night-practical')`) or an `atmosphere()`, then adjusts it. Key plus rim at
   least: the rim draws a bright edge round the hero and separates it from the background.
   Warm key, cool rim (or the reverse) — opposite temperatures read as depth.
2. **Value structure.** The hero is the brightest (or the darkest) thing in frame. The background
   sits about two stops below it, or is graded (dark at the floor, a soft glow behind the hero).
   No flat midtone voids: every frame has a real black and a real highlight.
3. **Materials as the real thing, matt or satin by default.** Good quality is not everything
   reflective or shiny. Paint, plastic, cloth, wood, stone and concrete are matt or satin (roughness
   0.4 or more); metal may read as metal (metalness up, roughness 0.3–0.5, brushed or painted), and
   only a part that really is polished (a chrome rod, a mirror, wet road in a storm the story is
   about) goes glossier. Bloom, halation, streaks, wet sheen and grain are added only where the story
   needs them and checked at full size. Every hero surface gets one detail layer: a
   texture (CC0 from Poly Haven), relief (`surface` with `h`/`bump`), edge wear or grime. Every
   edge in a film world is bevelled (the kit does it; `o.bevel` to change it). Reflections need
   something to reflect: an HDRI (`w.sky(name, { background: false })`) or the preset's room.
4. **Grounding.** Anything that rests on something gets contact grounding (`w.contact(obj)`), with
   or without a sun shadow. Nothing floats unless it is meant to.
5. **Depth.** Foreground, hero, background: at least two layers, separated by haze (`atmosphere`
   haze, fog), `puffs()` dust or steam, or depth of field (`view3d(…, { dof: true })` with an
   `aperture` and `focus` on the hero).
6. **Scale.** Something of known size in frame (a person's silhouette, a door, a car, a floor
   line), or detail dense enough to read as big: rivets, panel seams, cables, windows.
7. **Camera.** One motivated move per shot, eased (`E.ioSine` or slower). Hold at least 1 s on
   every reveal and every step of a mechanism. Never move faster than a viewer can follow on a
   phone seen once.
8. **Composition.** The hero on a third, or centred for symmetry. Labels never cover the hero and
   stay inside the caption-safe zone.
9. **Graphics in the world.** Arrows, labels and numbers that point at things are anchored to 3D
   points (`v.project`, `w.label`, `w.arrow`) and lit or emissive like the scene, not flat stickers
   on top of it.
10. **One palette.** One accent for the hero, one or two neutrals; the grade (`style.json`) is
    laid over a lit frame, never a substitute for light.
11. **Fewer, richer setups.** 8–12 3D setups for a minute of video, reused across shots (a new
    camera on the same lit world is a new shot), each built and lit properly — not 30 thin ones.

## People

People are characters held to the same bar as the rest of the frame (reference/characters.md):
proportions from reference images, period clothing with real detail (collars, lapels, cuffs, soles),
a face that reads at phone size, matt cloth and skin lit by the rig's key and rim, contact shadows
under the feet, and motion with weight. A figure that is flatter, brighter or simpler than the world
around it reads as a toy. People have one style, toon people (reference/characters.md); light them as
part of the scene.

## Light and surfaces from free assets

Poly Haven's HDRIs, PBR textures and props are CC0 and are the first place to look for light
and surfaces (`lockstep find <slug> hdri | texture | model "…"`, then `take`; credited in
`media/credits.json` like any file). A studio HDRI for the metal parts that should reflect, a concrete or steel
texture on a hero part, a prop for scale: each costs a minute and lifts the frame more than any
amount of hand-written colour.

## Presets at a glance

| Preset | For | Light | Grade it sets (under the world's own film settings) |
|---|---|---|---|
| `studio-dark` | objects, mechanisms, comparisons | graded dark backdrop with a glow behind the hero, warm key front-left, cool rim behind at ~1.7x, dark floor fading out, dim room reflections | bloom 0.12, vignette 0.32, contrast 1.08 |
| `golden-exterior` | landscapes, harbours, towers, vehicles outdoors | physical sky with a low warm sun, haze, 4096 sun shadows, cool sky fill | bloom 0.12, vignette 0.24 |
| `night-practical` | storms, cities, interiors at night | deep blue backdrop, cool moon rim, faint fill; add warm practicals (`w.lights`, `w.glow`). Outdoors, `atmosphere: true` (or settings) swaps the backdrop for a night or storm sky with cloud, and `reach` sets how far the lights stand off | bloom 0.12, vignette 0.36 |

Options: `key`, `rim`, `fill` (intensities), `keyDir`, `rimDir`, `tint`, `glow` (direction of the
backdrop's bright patch), `floor` (false or a colour), `hdri` (a media/ HDRI for reflections),
`env`, `sun` (golden-exterior). It returns `{ key, rim, fill, backdrop, floor }` to animate.

## Look-dev: the three passes

Before any scene is built, the look-dev pass (SKILL.md step 8a) takes the 2–3 key shots of the
video to a locked style frame each, in three passes of draft stills (`--tier draft`, 1 sample,
a few seconds each), each ending with one final-quality still and the reviewer (qa.md "The
reviewer"):

1. **Light and value** (A1, A2): preset, backdrop, key/rim/fill ratios, exposure so the hero is
   the brightest thing, HDRI for reflections. Nothing else changes yet.
2. **Materials, grounding, depth** (A3, A4, A5): textures or relief on the hero, bevels, contact
   grounding, haze or dust for depth, scale detail.
3. **Camera and motion** (A6, rules 7–9): lens and framing, the move, DoF on the hero, labels
   anchored in 3D; a 3-second clip at the final tier to check the motion reads at 1x.

When the story has a person in it, their character is one of the key shots: its turnaround
(front, three-quarter, side) and its key action pose go through the same three passes, and the
reviewer adds C1 and C2 (reference/characters.md, "Checking a character").

A pass moves on when the reviewer scores its checks 4 or more. If a pass fails twice, keep the
better version, note what still falls short in the brief, and move on: the build never waits.
