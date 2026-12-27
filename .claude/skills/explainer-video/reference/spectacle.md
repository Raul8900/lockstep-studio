# Spectacle: frames nobody has seen

What separates the code-made films people pass on from tidy renders of one object is not more samples.
From the best of them (sources in the last section), it is five things, and each has a tool here:

1. **Scale with a true size.** A city on a chip, a planet on a bubble. Thousands of things, or one thing seen as if it were
   a world. `S.scatter`, `S.points`, `S.meadow`.
2. **One bold idea in the picture itself.** The twist is seen, not said: the planet trembles and is a soap bubble. If the shot
   could illustrate ten other videos, it has no idea in it.
3. **A camera that goes somewhere.** From the surface out to the whole, through the thing, into the next place. One
   move that changes what we think we are looking at beats four pretty orbits.
4. **Air.** Far things fade towards the light; mist lies low; bright edges bleed. `S.haze`, `S.bloom`, `S.halation`.
5. **Something that moves by itself.** A flow, a wind, a wobble, a tear, drops that slow in the air. Written as the real
   sum, it looks right from every side. `S.flow`, `S.deform`, `S.points`.

Plan at least one such shot in every video, usually the hook, and give it the time.

## The tools (engine/blender/fields.py)

Every one is numbers in, picture out: `fn(t)` is a pure function of the video's seconds and returns numpy arrays.
Motion blur comes from the function itself.

| Call | Makes |
|---|---|
| `S.points(fn, n, mat)` | n spheres; `fn(t) -> (P [n, 3], radius)`; radius 0 hides one. Spray, sparks, stars, snow, fireflies. Ten thousand cost nothing |
| `S.deform(obj, fn)` | `fn(t, V) -> V` moves every vertex: a wobble, a wave, a flag, a rim running round a hole. On a `scatter` it moves the things themselves (`blur=False`) |
| `S.scatter(kinds, P, scale, turn)` | the same few objects in up to hundreds of thousands of places, for the memory of the few |
| `S.meadow(x, y, z, height, n, color, tip)` | grass that lets low light through; light it from behind. Close to the lens it is dear: `painted=(colour, strength)` lays the sky's light on and traces only the lamps (18 s a frame saved of 45) |
| `S.env([...], seen=[...])` | the surroundings as a sum of `("sky", name, k, turn)`, `("ramp", [(degrees up, colour), ...], k)`, `("glow", dir, width, colour, k)` (a low sun: no edge), `("dome", dir, width, colour, k)` (a soft lamp), `("strip", dir, (w, h), colour, k)`; `seen` is what the camera sees when that should differ from what lights and is reflected |
| `S.sky(height, turn)` | a computed clear sky and its sun: 8 golden, 2 red, 45 noon |
| `S.haze(density, height, color, sun=)` | distance and mist, worked out per ray: no noise, no cost. Call it last |
| `S.place(name, build, eye)` | a landscape rendered once, all round, then used as a surround for the price of a picture: for what stays far off or out of focus. What the camera travels through has to be built |
| `S.flow(t0, t1, …)`, `S.film(field, …)` | a simulated swirl and a soap or oil film coloured by its thickness alone; its dials (`drain`, `black`, `ink`, `churn`, `band`, `hole`, `thin`, `thick`) are animated in `pose`; the black film's edge is sharp, has silver all along it (`band`) and runs out in lobes like ink in water (`ink`, `churn`). For a crowd: `vary` makes each its own, `fade` pales the far ones |
| `S.lens(light)` | drops of water worked out, not sampled: each holds the view upside down and catches the light behind it. For `S.points` by the thousand |
| `S.on_frame(fn)` | anything else that must be set just before a frame is drawn |
| `fib(n)`, `noise3(P, seed, octaves)` | n directions spread evenly over a sphere; smooth noise at points |

```python
from stage import *
START, END = at('burst', 'breaks'), at('burst', 'light')

def build(S):
    S.sharp = True
    S.env([("sky", "dusk", 1.0, 0.6)], seen=[S.place("field", field)])     # field(S) builds the landscape
    V, g = fib(9000), np.random.RandomState(3)
    speed, born = g.gamma(2, .3, 9000)[:, None], START + g.uniform(0, .4, 9000)
    def drops(t):                                                          # thrown out, slowed by the air, falling
        k = np.maximum(t - born, 0)[:, None]
        return V * (1 + speed * (1 - np.exp(-1.6 * k))) - (0, 0, .04) * k ** 2, np.where(t >= born, .004, 0)
    S.points(drops, 9000, S.mat('water'))
    S.bloom, S.halation = .4, .3
    S.camera([(START, dict(eye=(0, -6, 1), to=(0, 0, 0), lens=50, blur=.006)), (END, dict(eye=(.6, -4, .3)))])
```

## Light that is worked out, not built (engine/light/)

An aurora, the Sun, a glowing cloud, a planet from space: these are light with no surface, and a path tracer is slow and
noisy at them. `engine/light` runs a small C++ function for every pixel instead (`lockstep doctor` checks for the compiler):
clean, 1-5 s a frame at full size, and its picture goes through the same lens, film and grade as every other shot.

| Call | Makes |
|---|---|
| `Light(HERE / "sun.cpp", S.project / "out/cg/_light")` | a picture function: `L(w, h, numbers, [maps], aa=1)` -> `[h, w, 3]` linear light. `light.hpp` has the vectors, noise, `ray()`, `ball()`, `smoothstep`; numbers arrive as `f.u(i)` |
| `S.paint(fn)` | the whole shot is that picture: `fn(t, w, h)`, steered by `S.camera` through `S.view()` |
| `S.paint(fn, under=True)` | it is the background, and what the scene holds is path-traced in front of it |
| `S.env([("live", fn, (w, h), k)])` | and it lights the scene and is mirrored in it, moving: a lake, a lens, a watch glass under an aurora |
| `aurora.Curtains(lines)` + `aurora.cpp` | auroras: curtains drawn on a map in km, folded, streaked with rays; green low, red high, violet at the hem. `lean` places the crown they all run up to |
| `lines.strokes(img, cam, lines, keep, ball)` | glowing lines in space (a field, an orbit, a wire seen from space), hidden behind a planet |

`videos/sky-telegraph/cg/` uses all of it: `_sky.py` (one aurora for every shot), `sun.cpp`, `earth.cpp`.
Give a glow structure before brightness: strands with dark between them read as fire, the same light spread evenly reads as glass.

## What was learned making them

- **Bright subject, dark place.** The film on a bubble returns at most 8 % of the light. Against a pale photographed sky it
  vanished; against a dusk built darker than the one it reflects it burned. `env` and `seen` are separate for this reason:
  photographers do the same with a black card.
- **A photograph behind the subject is a liability.** A free panorama reflects beautifully and shows a golf path and a
  yellow bin when you look at it. Reflect the photograph, build the place.
- **Compute what is computable.** Colours from thickness, drops from drag, a hole's rim from its speed: the real sum gives the
  hundred small rightnesses nobody can draw. Say in the sources which sum it is.
- **Noise-free by construction.** Where a reflection can be looked up instead of sampled (`S.film`), four to six samples are clean at
  full size. Mist as a sum along the ray, not a volume, for the same reason.
- **Direct the simulation.** A flow does what it likes; a story needs one storm, here, now. Warp the simulated field by a known
  motion on top (`weather()` in `videos/bubble-storm/cg/_bubble.py` winds any number of vortices into it, each with an eye) and time that
  from the words: the small storm is swallowed as the voice says so. Before that the shot was pretty marbling, and a
  fresh viewer said "marbling", not "storm".
- **Draw finer than you simulate.** What a vortex winds up is thinner than the grid it came from, and shows as rows of beads. Compute the
  wound field at twice the grid, and take it from a softer copy where it is drawn out thinnest.
- **Black needs black behind it.** A black film is a clear one: before a bright sky it was salmon pink, before a brown field a dirty window,
  and its level edge a broken glass bowl. What worked: the camera goes low, the evening goes dark as the film thins (a light in `S.env`
  may be a function of t), and stars show through the film (`cg/_night.py`). The same goes for smoke, glass and water: choose the
  background first.
- **Ten seconds on one framing is where they leave.** A cold viewer sat through everything and left thirteen near-identical frames into
  the explanation, however good each was. Put the camera somewhere new for the next step of it: down on the surface, then back out.
- **A planet has air.** A ball with weather on it was a marble until it had a thin blue skin of air just outside its edge (`air()` in the
  same file), smaller stars, and one storm that rules it.
- **Thousands of small clear things: look them up.** Nine thousand path-traced drops came out of the denoiser as pink cloud. A ball of water is
  a lens with a formula: worked out (`S.lens`), each is sharp at six samples.
- **Change the world, not the shot.** Two shots of one hero joined by a dissolve show two heroes for a moment. Start the second exactly as
  the first ended (same pose, same light, same black), and let the surroundings change around it while the camera moves: a dial on the
  sky (`dim`), on the grass, on the stars (`videos/bubble-storm/cg/s2_reveal.py`).
- **Fast camera, more samples, only there.** A frame clean at six samples when the camera is still is grainy along every thin line when it
  drops: `S.samples_scale` may be a function of t. `lockstep cg <v> <shot> --from 4 --to 5.4 --again` redoes that second alone.
- **Pin a label by thickness and by eye.** The place where a colour is truest in the sum may be pale on screen, where two walls of the
  bubble overlap. Search the rendered frame for the colour first, then check the number there.
- **Change the light, not the picture.** The planet becomes a bubble with no dissolve: one ball carries both materials, lit as space
  and lit as the field, and the first fades out as the camera pulls back.
- **Clean the photograph you reflect.** Far street lamps on a panorama's horizon mirrored as rows of white dashes that looked like a
  fault. Take single hot pixels out of it once, and keep the result with the places.
- **Out of focus is a shape, not a blur.** A bright speck far out of focus needs hundreds of samples; drawn as the soft disc it
  becomes, it is clean at four.
- **Fewer, further apart.** Three hundred bubbles were froth; a hundred, each given its own piece of sky, three close by the lens and the
  far ones paler, were a sky full of bubbles. Leave the hero clear space all round. Place crowds by where they land in the frame, not by where they stand in the world.
- **Hide the pole.** Anything wrapped by longitude and latitude pinches at the poles. `S.film` lays a flat patch there; for other
  maps keep the poles out of frame.
- **Hidden cuts are long takes.** Fill the frame with one surface, cut there, and pull out in another place: the planet in black
  space and the bubble over a field are two shots that read as one.
- **Dark sides are dark.** For something to read as a planet it needs a lit side, a night side, stars it hides, and a
  limb a little brighter than the rest. No windows reflected in it.
- **Turn film that has no up.** Footage from orbit, from straight above or down a microscope can stand on its side and fill the
  vertical frame (`useVideo(…, { turn: 90 })`) instead of being cropped to a third.

## Working fast

- A stand-in project (the same folders linked, `VOICE = "af_heart"`) gives real word times in seconds, so shots can be designed
  while the acted voice records. Recording and rendering at once slows both several times over: give the voice the machine.
- `--tier draft --still` for every idea; tile the stills of a whole shot in one picture and judge the row.
- Time one frame of every shot at final size before starting them all (alone on the machine: two renders at once make each other look
  three times as dear). One shot in seven is usually most of the bill, and for a reason that can be taken out.
- `lockstep cg <v> <shot> --every 30` renders one final frame a second, which the full run then keeps: review those, not drafts.
- A simulation is kept (`out/cg/_sim/`) and a place is kept (`out/cg/_places/`): render those first, alone, then the frames.

## Lessons of the storm (videos/sky-telegraph)

- **Light the thing that acts.** The best beat of the telegraph story, a dead machine waking, was first lit for mood: nobody could see the
  machine. Before the mood, check three things at phone size: the part that moves is in profile, it is the brightest thing after the
  light source, and the line that feeds it runs unbroken from one end of the frame to the other.
- **Show what is missing, and get it right.** "No battery" was first a wire's bare end left lying on the desk: a clear picture, and wrong, since a cut
  circuit carries nothing. The record says the wires were "connected with the earth", so the wire goes from the battery's post on to the
  ground's. An absence needs an object, and a circuit needs to close.
- **White hearts, dark gaps.** Light that should blind reads by its range: the middle of a ray, a spark, a flare goes nearly white, its
  edge keeps the colour, and next to it is almost black. Brightening everything only turned the sky pink.
- **Thin and bright beats wide and dim.** Sparks a third of the size and six times as strong stopped looking like wood shavings; ribbons of fire
  that change width stopped looking like neon.
- **When the power goes, the glass stays.** A thing that stops glowing must still be there: dark panes that mirror the sky, a few
  cars, less light on the snow. Otherwise it looks unfinished.
- **Profile before waiting.** `py-spy record` on the render for a minute showed the time going to a sky lit at 2048 pixels that 1024
  shows just as well (0.7 of 255 levels apart). Compare one frame, then start the long run.
- **Check the date of the background too.** The dome in Boston's window was gold, and was gilded fifteen years after the story.
- **Every line has its own picture.** Say each sentence, then look only at its frames: do they show it? "The storm was fighting their batteries" was said over a
  calm desk, and two cold viewers nearly left there. A compass under the wire fixed it: the needle swings west, back, and east as the current in it turns round.
- **After the loudest shot, the quiet one needs an event.** A still, grey object after lightning reads as "the end". Go close, bring the sun in low, and let
  every tap throw a spark.
- **A landmark is read in half a second.** A nameless city is boxes; one hotel on a cliff is a place. But test it cold: a correct dome was taken for a
  mosque, and a white steeple says New England at once.
- **An effect is a claim.** The first cut had lightning a metre long, pulses racing along wires, two colours of current meeting in one, a spark at every
  key press, the international Morse code, night at nine in the morning and campers in hoodies. Each looked good and each was false. For every
  shot write down what it says is true (which way, how big, how fast, what time of day, what they wore, which code), and find the source
  for it before the first still. What cannot be true in the picture but helps (a wire that glows with its current) follows the real thing's
  rules: the same brightness along the whole line, dark at zero, turning round when it turns round.
- **The true version is usually the better picture.** Contacts spark as they part, so the flash gets a rhythm; a needle that turns is a better drama than
  two colours; morning sun on brass made the aurora's hidden current stranger than a red sky did.
- **Time a change to its words, not to the end of its shot.** Lights that go out over a whole shot are still on when the voice says they are off.

## Where this comes from

- "Civilization inside a GPU", a 4K film written by Claude Code in Blender, with its costs and its fog-as-a-sum:
  https://dev.to/_903a3934b362f0afe2a8/a-4k-short-film-written-by-claude-code-in-blender-the-code-the-trick-and-the-bill-510n
- A directory of films made in code, with prompts: https://pdoom.video
- Draft, look, fix, for hours, as the working loop: https://runtimewire.com/article/claude-opus-5-6-code-to-video-rendering
- One ease per role, cuts at peak speed, landed things dead still: https://vanja.io/motion-graphics-claude-code/
