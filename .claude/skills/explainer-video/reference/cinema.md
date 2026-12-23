# Path-traced shots: when a shot has to look real

three.js draws the video's world at about a frame a second and is right for most shots. Some shots
live or die by light: metal, glass, liquid, skin of a fruit, a mechanism the viewer has to believe
is there. Those are rendered with Blender Cycles, a path tracer (light bounces, reflects and refracts
as it really does), built in code like everything else and cued from the same words. Nothing is AI-
generated and nothing is bought: Blender is free and runs in this repository's own Python.

```bash
bin/lockstep setup --with-blender        # once: about 1.2 GB in models/ (or setup --full: everything)
bin/lockstep cg <slug> --check           # builds every shot and its animation, renders nothing (seconds)
bin/lockstep cg <slug> <shot> --still 3.2s 4s   # single frames -> out/cg/<shot>/stills/
bin/lockstep cg <slug> --tier draft      # half size, for timing and movement
bin/lockstep cg <slug>                   # final frames; carries on where it stopped; run it in the background
bin/lockstep cg <slug> --status          # what is rendered, missing or out of date
```

## Which shots

Choose per shot, in the brief's shot plan (write "path-traced" in the Media column):

- **Path-trace** the hook, the mechanism and the payoff when the hero is an object: machined metal,
  glass, liquid, translucent or polished things, macro views, anything where the viewer's reaction
  should be "is that real?". One shot that looks filmed is worth ten that look drawn.
- **And the frame nobody has seen:** a landscape, a sky full of things, a surface that flows, a burst in slow
  motion (reference/spectacle.md). These used to need a studio; here they are functions of time and cost seconds a frame.
- **Keep three.js** for people (reference/characters.md), anything abstract, and any shot that must change
  often while you work.
- A whole video may be path-traced if one object carries it. Do not cut back and forth between the
  two looks inside one beat; change look where the story changes place.

**What it costs.** Frames render at 720 × 1280 and are enlarged to 1080 × 1920 on a CPU, at full size
on a GPU. `S.sharp = True` renders a shot at the full 1080 × 1920 on a CPU too, for about twice the time: use it for
the hook, and for anything whose beauty is fine detail (film, foliage, stars, engraving). On a 4-core cloud machine a frame takes 5–10 seconds, so a minute of video is an
unattended job of three to four hours: time one still of your heaviest shot, multiply by its frames,
and write the figure in the brief before committing to it. Start the final render as soon as the
script is locked and the stills pass; draw overlays, sound and captions meanwhile. Drafts are cheap:
all judging of movement happens there.

## A shot file

`videos/<slug>/cg/<shot>.py`. Helpers shared by several shots go in `cg/_name.py` (`from _name import *`).

```python
from stage import *
START, END = at('hook', 'right') - 0.25, at('wrong', 'push')     # seconds of the narration

def build(S):
    S.rig('studio', center=(0, 0, 1), size=4)                    # light, backdrop, floor
    pin = S.lathe([(0, 0), (.2, 0), (.2, 1.4), (0, 1.4)], mat=S.mat('brass', brushed=.4), bevel=.03)
    S.anchor('pin', pin, (0, 0, .7))                             # a point an overlay can be pinned to
    S.camera([(START, dict(eye=(3, -9, 4), to=(0, 0, 1), lens=60, blur=.004)),
              (END,   dict(eye=(1, -7, 3)))])
    def pose(t):                                                 # a pure function of t
        pin.location.z = .8 * tw(t, at('hook', 'pins'), at('hook', 'pins') + .5, E.outBack)
    return pose
```

`at, tw, prog, lerp, clamp, pulse, win, settle, rng, E.*` are the same as in a scene file, with the
same answers. x is right, y away from the camera, z up; any unit (say the real object's
millimetres: real proportions are half of looking real).

| Call | Makes |
|---|---|
| `S.box ball cyl tube lathe` | solids; `bevel=` rounds the edges |
| `S.prism(outline, depth, axis=, holes=)` | any flat outline given thickness: keys, gears, plates |
| `S.spring(r, wire, turns, long, short)` | a coil; `.stretch(length)` in `pose` |
| `S.wire(points, r)`, `S.text(…)`, `S.glb(name)` | a rod along a path; solid letters; a model from `media/` |
| `S.cut(part, *cutters)` then `S.finish(part, bevel)` | bores, slots, cutaways (checked: it stops if a cut failed) |
| `S.mat(kind, color, rough, wear, brushed, …)` | metals `brass gold copper bronze steel chrome aluminium nickel iron gunmetal`; `glass frosted water glow wood concrete`; `plastic rubber ceramic paint matte paper velvet bone wax leaf flesh`; any Principled BSDF input by name |
| `S.textured(name, scale)`, `S.hdri(name)` | Poly Haven textures and light from `media/` |
| `S.rig('studio' \| 'noir' \| 'bright' \| 'gold' \| 'cold', center, size)` | a key, a rim, a fill, a front card, a backdrop and a floor in proportion to `size` |
| `S.light(at, to, power, color, size)`, `S.motes(n)` | more light; dust in it (sparingly: on a phone a sharp speck is a dead pixel) |
| `S.camera(keys, hand=)`, `S.shake(t0, amp, dur)` | the move: glides through its keys; `hand` is a held camera's drift; `blur` is the aperture |
| `S.track(owner, 'default_value')`, `S.socket(mat, name)` | animate a light's strength or a material's input from `pose` |
| `S.wipe(mat, color, edge=)` | draw a thing in, or burn it away, along its length behind a bright edge |
| `S.exposure, S.look, S.bloom, S.shutter` | the photograph: stops, AgX look, glow, motion blur |
| `S.halation, S.streak` | what film and a wide lens do to a bright edge: a red glow round it (0.2–0.35), a thin blue streak (0.03–0.1) |
| `S.points deform scatter meadow place env sky haze film flow` | many things, moving surfaces, landscapes, skies, air, soap film: reference/spectacle.md |

In the scene file:

```js
const shot = useCG('hook');                                      // setup code
addScene('hook', (ctx, t) => {
  const v = cg(ctx, shot, t);                                    // the frame for this moment, full screen
  const [x, y, seen] = v.at('pin');                              // where S.anchor('pin') is now
  if (seen) pointer(ctx, x, y, 700, 500, '4 mm', { p: tw(t, c.pins, c.pins + .5) });
});
```

A shot's `START`–`END` must cover the time the scene draws it, plus the length of the cut into and
out of it (0.4 s is enough). `render` refuses final frames that are missing or out of date.

## What makes it look filmed

These are what separates a render from a photograph, in the order they usually go wrong:

1. **Real size, real parts.** Look up the dimensions (a datasheet, the patent) and model to them.
   Give the thing the parts it really has, screws and seams included, and leave out what it does not.
2. **Bevel everything.** No real edge is sharp; the bright line along a rounded edge is what tells
   the eye "metal".
3. **Light the edges, not the middle.** Dark things need something bright to reflect: a big soft
   card beside or behind the object. If a metal part looks black, it is reflecting darkness: move or
   add a card, do not raise the exposure.
4. **Two temperatures.** A warm key and a cool rim (or the reverse). Name the parts by colour when
   the viewer must tell them apart (gold below, steel above), and keep every other part neutral.
5. **Shallow focus, on the thing the line is about.** `blur` 0.002–0.006 for macro; move `focus`
   on the word that names the next part.
6. **One move with a reason.** Start in motion on frame one. Arrive on the word. Never spin round an
   object to show it off.
7. **Less wear than you think.** `wear` 0.1–0.35. Smudges that read as smoke, or a floor busier than
   the hero, are the most common fault in a first still.
8. **Mechanisms move because something pushed them.** Compute each part's position from the part
   that drives it (the pin from the key's profile under it), never from a separate animation curve.

9. **Open on the subject, already moving.** The commonest weak shot is a tidy wide that waits a second for
   the thing to arrive. Start close on the part that acts (the key's teeth, not the empty door) and travel
   in with it.
10. **Nothing stays the same size for two seconds.** Lay the shot's frames side by side: where three in a
   row look alike, the shot is dead however good it looks. Go in for the detail, out for the result; a
   mechanism's action (a jam, a turn) is seen from close and low, its result from further away.
11. **Go macro for the number.** A size comparison works when the small thing fills the frame: the 0.38 mm
   gap is a tenth of the picture's width, and the four sheets beside it can be counted.
12. **Never teleport what shows.** Motion blur turns a one-frame jump into a smear across the picture. A
   part that leaves goes out of frame; a part that waits hidden waits where it will come in from.
13. **Assert what the narration says.** If the line is "five cuts, one straight line", the model file
   checks it (`assert`), so a wrong length or angle stops the render instead of reaching the comments.
14. **Dark behind bright.** A polished pin in a bright bore mirrors its own colour from every side and
    reads as a glass vial of amber. Give the inside of holes a dark, rough material of their own.
    Polished metal wants roughness 0.23–0.28 with `brushed` turning marks, never below 0.2; `wear` near
    0.02 on a key or a face, or it reads as concrete.
15. **Light that marks a place lies on the thing.** A level line floating in front of the parts looks
    drawn on; the same line as a wire that hugs each pin's front (`S.wire`, `S.wipe`) looks lit.
16. **Never fade an object out.** Half-transparent metal is mud. Wipe it along its length (`S.wipe`), and
    leave its outline for as long as the explanation needs it.
17. **Show what makes the object itself.** A key is its handle: open wide enough, or from behind it, to
    show the whole thing before going close. A crop of the blade is a grey plate.
18. **The payoff needs a frame nobody has seen yet.** If the answer is framed like the question, it does
    not feel like an answer. Keep one angle back for it.
19. **To show that things are level, be level.** Put the camera at the line's own height (`eye` z = the
    line's z): every point on it then falls on one straight line on the screen, from any side.
20. **Compare two sizes at one distance.** A stack held in front of a gap looks bigger than the gap.
    Same depth, a long lens from far off (130 mm, twice as far), the camera level with the two.
21. **A hole must be dark to read as a hole.** Light in a keyhole looked clever and lost the blind
    comparison: strangers saw a reflection. One glint on the part inside, the rest black.
22. **Put the thing back where it lives, for a second.** A lock floating in the dark is a render; the same
    lock in a painted door is *your* front door. One plain part, in the first and last shot, was enough.
23. **Watch a movement from the side it moves across.** A cylinder that wrenched 4° towards the lens was "still
    pins" to two viewers; seen from its end, 9° with a dead stop reads at once. A thing that tries and fails is
    wound up, stopped hard, held straining, let go (not a wobble). Check it on a strip of frames 1/15 s apart:
    if the stills beside each other look the same, nobody saw it move.
24. **A flat metal face is a mirror.** Its light stands where the camera's own direction bounces to (camera left
    and high: the light right and low), and rises only when the camera arrives (`S.track(light.data, "energy")`).

## Working order

1. `--check`, then one draft still per shot at its key moment. Fix light and framing there.
2. `--every 12` of the whole video (the final tier: those frames are kept and used) and lay each shot's
   frames in a row: does it arrive on its word, does it pass rules 9–12? Rework a shot's camera with four
   draft stills at a time (`--tier draft --still 13.8s 14.2s …`).
3. The overlays, pinned with `v.at()`. Few: a path-traced picture needs less help, and every label
   covers something real.
4. One final-tier still per shot, opened at full size, through the reviewer (reference/qa.md).
5. `bin/lockstep cg <slug>` in the background. Then `build` (it runs `cg` first and finds it done).

If only a comment or an anchor changed, `--keep` accepts the frames already rendered.
If a pause was cut or added, make it a whole number of frames: the shots after it keep their frames with
`lockstep cg <slug> <shot>... --shift -54` (and `--keep` for the shots before it).
