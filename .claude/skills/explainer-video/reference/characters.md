# People: characters, built and animated well

When the story has a person in it, that person is on screen as a character and acts out their
lines: the inventor, the pilot, the worker it happened to, the crowd that watched, "you". A viewer
follows a face before anything else in the frame, and a story about a person told only with objects
feels empty. Characters are made at the same bar as everything else in the world: lit by its light
rig, grounded, detailed enough to hold up at full size, and checked in the key stills and by the
reviewer. A stiff, toy-like figure is a quality failure to fix, never a reason to leave people out.

## When to draw people

- **The story centres on a person** (an inventor, a pilot, a scientist, "you"): that person is a
  character in the world and acts out their lines. If they are a real person, their real portrait
  is shown too (below).
- **A scene has people in it** (a crowd at a demonstration, a crew, workers by a machine): build
  them, at the right period and scale, so the place feels inhabited and the stakes are human.
- **A mechanism needs a scale or a hand** (someone pulls the lever, stands on the platform): a
  figure shows how big it is and what it does to a person.

A mechanism beat can still be the mechanism alone: people go where they serve the story, and when
they do, they are built.

## One style: toon people

Every person in every video is a toon person: a toon head drawn in code (`engine/anim/js/toon.js`: a
clean vector face that turns, talks, blinks and smiles) on an artist-made, rigged 3D body
(`rigbody.js`, a VRM model from `assets/bodies/`) shaded flat in the person's colours, stood in the lit
3D set (`flat.js`: `flatPerson`, `flatStage`). It is the way explainer channels draw people (simple
shapes, flat colour, one shade tone): faces never go uncanny, and arms, hands and grips come from a
real skeleton. The lead, supporting figures, a crowd and "you" are all toon people, so a video never
mixes two styles of person (Rahul, Dec 2026: "we should only have a single artstyle in our skill for
the people"). The engine's earlier routes (3D people built from a MakeHuman body, jointed figures
built from shapes, licensed rigged people) are gone; never bring one back for a person. A rigged
glTF can still be a prop or an animal (`w.model`), never a person.

The real portrait, their object, a silhouette and a close-up of hands are **additions alongside the
character**, for the shots where they say more (the portrait to prove who it was, the object in the
moment it mattered, hands on the lever in the close-up). They never replace the character.

## What good looks like

- **Anatomy from reference.** Collect two or three reference images of real people of the right
  build, period and clothing (the portrait, period photographs, costume plates) during research.
  The body's proportions come from the rigged model; pick the body whose build and clothes fit, and
  set height and build in the person's json. A big round head with low-set features reads as a
  child: keep the cast adult (head about 0.23 of the height).
- **Recognisable identity.** For a real person, take the likeness from their portrait and
  descriptions: hair colour and cut, build, age, glasses, the clothing they are pictured in, one or
  two signature items (a hat, a tool, a uniform). Match the hair's overall shape first (swept back
  and full over the ears, or hanging to the jaw): the wrong silhouette hides every right feature.
  Hold a full-size still beside the portrait: someone who has seen the portrait should know who it
  is. A beard is most of a bearded likeness: give a bearded real person the toon head's `beard`
  (styles below, "Beards, hats and period clothes") in the colour of their portrait, never a switch
  to another style; a beard their portrait shows that no style matches is a new row in toon.js's
  TOON_BEARD (a few numbers), checked turned as well as front on.
- **The right period and role.** Clothing, hats, hairstyles and props are researched like any fact
  (the era, the country, the job) and noted in `docs/sources.md`. Today's clothes are the body's: pick
  a body (assets/bodies, README) whose clothes fit, in the person's `outfit` colours. Older clothes
  (a frock coat, a three-piece suit, a long dress, a waistcoat, a tie or cravat) and a hat are added
  over the body from the person's json ("Beards, hats and period clothes" below); a period garment
  none of those covers is added to garments.js the same way, or a body that wears it is added (CC0
  or a licence that allows commercial use and changes). Supporting figures and crowds are dressed
  for the same time and place.
- **A face that reads at phone size.** Eyes with a highlight, brows, nose and mouth placed on the
  front of the head; hair covers the crown, sides and back with volume, never a cap on top; a hat sits
  above the brows. A stare (white showing all round the iris) or a glassy double highlight reads as
  uncanny: one soft highlight, the iris filling most of the opening. In the shots where the person
  matters the face is lit and turned at least three-quarters to the camera.
- **One clear value step per figure** (top, trousers, shoes not all the same value), and an
  expression that fits the line: talking shows the mouth open (dark inside, with teeth and a tongue),
  a smile reaches the eyes.
- **Hands on props.** A held prop sits in the hand the body's skeleton closes round it (`hand:
  'cup'`); check a close still from the front and from above that the fingers wrap it and nothing
  passes through. Hold a thing by the part a hand can close on (a hat by its crown, against the palm):
  resting on the fingertips it reads as balanced, not held. Turn the palm so the camera sees the
  fingers round the prop, not the back of the hand or the palm edge-on.
- **Of one piece with the world.** Lit by the scene's light rig like every other object, with a soft
  shadow under the feet; gentle rim on faces (a rim strong enough to separate a dark top bleaches a
  cheek: light the face with a fill instead); dark hair a step darker than the reference, so it stays
  dark under a cool rim. A figure lit evenly all across, or brighter than the world, reads as a
  sticker or a toy (see "Light a flat figure as part of the scene" below).
- **A portrait beside a character** is dimmed to sit in the scene, so it never outshines the person.

## Posing and acting

- **Capture first.** A person who moves plays a motion-captured clip (`act`, next section); poses are
  for exact holds and for the arms of a person working with something in the scene.
- **Poses as data.** A pose is an object of angles (the hips' shift and tilt, each arm's `a`, `e`,
  `f`, hand and rest, each leg's foot place, the head's turn, roll and pitch, the face's smile and
  brow; details under "Toon people" below). Keep a neutral pose, build each action the story needs
  as key poses, and blend between them at times taken from the cues: `poseAt(t, [[t0, NEUTRAL],
  [at('beat', 'signal') - 0.2, SIGNAL, 0.35], …])` with an ease over each blend. Every pose is a pure
  function of `t`.
- **List the actions in the brief.** Under "World and hero", name each person, what they look like
  and wear, and what they do on which line (waves, points, braces, looks up, steps back, bows, cuts
  the rope). Each gets its key poses, and the shot is framed for it.

## Motion with weight

- **Anticipation, action, follow-through.** A swing winds up first (the body turns away, the weight
  goes back), the action is fast, and the body overshoots and settles after. A reach leads with the
  eyes and head, then the shoulder, then the hand.
- **Weight and balance.** The hips carry the weight: over the planted foot when standing, dropping on
  each step, sinking before a jump or a lift. Heavy things are lifted with bent knees and a slow
  start; light things move fast.
- **Arcs and overlap.** Hands and heads travel in arcs, not straight lines. Parts start and stop at
  different moments (the hand trails the elbow; the coat tail and hair settle after the body stops).
- **Feet that stay planted.** A planted foot does not slide. Walk cycles match the stride to the
  distance travelled (stride length × steps per second = speed); the contact foot is locked to the
  ground while the hips move over it.
- **Never frozen.** A standing figure breathes, shifts weight now and then, blinks, and turns the
  head to what the line is about.
- **Staging.** Big actions are staged across the camera, not toward it: a swing, a throw or a pull
  reads in profile or three-quarter and is lost along the lens axis. Move the camera to suit the
  action, and hold the key pose long enough to read (at least 0.3 s).
- **Hands and props.** A held prop moves with the hand (`flatPoint(fig, p, cam, 'hand.l')` gives the
  hand in the world). Hands meet what they touch and never pass through the body or the prop.

## Motion from capture: `act` (the default for people who move)

Dec 2026, Rahul on the Golden Gate crew in angle poses: "they look extremely bad, animation should
be a bit natural, movements and all. See how other creators move their characters." Popular 3D
explainer Shorts (Zack D. Films and the like) put a rigged character on screen playing motion
capture or Mixamo-style clips, framed big, never a figure held in a pose. So a person who does
anything on screen plays a captured clip; angle poses are for exact holds the clip cannot give.

- **How:** give the person `act` (it replaces `pose` for the body): `act: 'Idle_Loop'`, or
  `{ clip, time | speed, offset, w, loop, anchor, pin, arms }`, or a list of these blended by weight.
  `rigActMix(a, b, t, t0, d = 0.35)` cross-fades from entry a to entry b at `t0` (smoothstep over d
  seconds): chain them to act out a line (`chat → cheer on "last"`). Time each change to its word
  with `at()`. The toon head turns, nods and tilts with the clip's head; add `still: false` so the
  face blinks and breathes too. flatPerson loads the clips with the body.
- **pin:** captured actors wander and turn. `pin: 1` holds the hips over the spot and keeps the
  person facing their `face` (use it for any clip that is not meant to travel); `anchor` (the clip's
  second) sets where an unpinned clip starts from, `anchor: false` lets it wander as recorded.
- **arms: 'pose':** layers the two, the clip moving the body (weight, breath, legs, head) and the
  pose's solved arms riding on it, for hands that must meet something in the scene (a held rope, a
  lever, a loop of wire). Use it instead of a bare pose wherever a person works with their hands.
- **The clips** (`assets/anim/`, CC0 and free CMU capture, credits in its README): the Quaternius
  Universal Animation Library's 46 game clips (`Idle_Loop`, `Idle_Talking_Loop`, `Interact`,
  `Fixing_Kneeling`, `PickUp_Table`, `Push_Loop`, `Walk_Loop`, `Walk_Formal_Loop`, `Sitting_*`,
  `Crouch_*`, `Jog`, `Sprint`, `Jump_*`, `Hit_*`, `Dance_Loop` …) with fingers, and CMU motion
  capture converted by `scripts/bvh_to_clip.py` and listed in `assets/anim/clips.json`
  (`cmu_very_happy`, `cmu_happy`, `cmu_laughing`, `cmu_laughing2`, `cmu_talk_hands`,
  `cmu_traffic_point`, `cmu_look_around`, `cmu_reach_forward`, `cmu_bend_lift`, `cmu_lift_up`,
  `cmu_coil_rope`, `cmu_hammer`, `cmu_wait` …). CMU clips carry no finger data: the hands get a
  relaxed half-curl. To add one, convert a BVH from the CMU set (`python3 scripts/bvh_to_clip.py
  in.bvh assets/anim/cmu/<id>.json --from S --to T`), add it to clips.json, and bench it.
- **Bench before use:** play the candidate clips side by side on two people in a plain medium shot
  and tile draft stills every 0.8 s; pick by what reads at phone size. A clip whose actor walks off,
  turns away or doubles over at the moment the line lands is the wrong clip, or the wrong offset.
- **Framing for acting:** a person who acts gets a medium shot where they fill a third of the frame
  or more, all faces readable, none hidden behind another (check the line from the camera to each
  head), and the big number or label above the heads, not over them. Give each person of a group a
  different clip or offset and a change on a different beat, so they never move as one.

### Capture that holds up: what the Golden Gate review taught (Dec 2026)

Rahul on the first mocap test: "Bro these are even worse, look at them and review them before showing
me this bullshit." Every flaw below was in that clip. The fixes are in the engine; the checks are yours.

- **Vet a clip before you pick it:** `python3 scripts/bvh_scan.py <file.bvh> 0.25` prints, every
  quarter second, how high each hand is, the yaw, the hips' drift and how far the feet moved. A clip
  for someone who stays put needs `footMove` near 0 over the stretch you play (pick the offset from
  the scan): a clip that steps reads as walking even with `pin: 1`, and a pinned stepper slides.
  Wave and laugh clips often step; `cmu_very_happy` (79_69) and `cmu_happy` (80_43, from 4.3 s) stand.
- **Feet:** the engine drops the hips each frame until the lower foot sits on the floor (no float,
  no sink). Still check the stills: a narrow 3/4 stance or crossed legs mean the wrong clip.
- **Heads:** the toon head follows the clip's head, capped (turn ±30°, pitch -12°..18°, roll ±12°)
  so a capture actor looking down at their shoes never tips the big head off the neck.
- **Raised hands:** capture's raised hands stop at the toon head's ears and read as a hand on the
  head. Cheers, waves and punches are keyed arms on top of the clip: `arms: 'pose'` on the act
  entry and `rigArmKeys([[t, {a, e, f, hand}], …], t)` for each arm, with a wind-up, an overshoot
  and a settle, each person on a different beat and a different gesture (a wave, a punch, a fist
  pump), never three of the same. `a` is the angle from the body (180 straight up, but with the big
  head 125-150 already reads as high), `e` the elbow bend, `f` the swing forward round the body's
  vertical (small f keeps the hand at the side; f 30+ brings it across the chest). Hands: `open`,
  `point`, `fist`. `cup` also brings out the cup prop: never use it for a grip.
- **Faces:** `face: { smile, open }` gives a grin with the mouth open for a shout or a laugh.
- **Hands that touch something use IK:** `pose.reach = { l: { to: [x, y, z], w }, r: … }` moves
  each wrist to a world point (weight w fades it in) on top of the clip and the keyed arms. Aim at
  the surface plus a palm's depth (about 7 cm), shoulder width apart, and keep the point within
  arm's reach of the shoulder (log the hand and the target if it falls short: the arm goes straight
  and the hand floats). A push puts the palms on the object's near upper side; a carry follows the
  object; a hand-off lerps from one grip to the next.
- **Stage handled things in front of or beside the person, never behind:** people are drawn over
  the 3D world with no depth test, so anything behind them is covered by them, and a hand reaching
  back toward the camera reads as reaching at the viewer. Turn the person three-quarter toward it.
- **Heads clear of the machinery:** a wheel, beam or load passing above a group must not graze a
  head on screen. Put the people on the camera's side of its path (the nearest one big in front
  reads as depth); moving the camera up or down rarely helps when the thing and the heads are at
  the same depth.
- **Feet that stay planted: `pose.plant`.** A pinned clip, two clips cross-fading, or a person
  turned by `face` moves the hips, and the feet skate with them (the opening crew's feet slid up to
  36 cm through the cheer; the shoe worker's pivoted 15 cm as he turned). Give every standing person
  `pose.plant: true` (both feet held at the idle stance under them; a foot the clip lifts is let go),
  `{ stance: act }` to hold the feet where another clip puts them (a braced push, from the first
  frame of the blend), or `{ left: { at, face, lift }, right: … }` to move each foot's spot: that is
  a step. Twist the body over still feet by `face` up to about ±0.35 rad; past that, step.
- **Within reach, or step:** a person reaching for two things far apart (a wheel overhead, then a
  shoe at hip height a metre away) cannot do both from one spot: the arm goes straight and the hand
  stops short. Stand them within about 0.4 m of each hand target, measured from the shoulder, and
  sidestep between the two (lead foot on the side they move to, hips following between the steps),
  turned side-on to the thing they work on so their body never hides it from the camera.
- **A cut is a clean start:** a staged action's 'before' state must end before the shot's first
  frame, not on it, or the first frame shows the end pose and the second jumps to the start.
- **Measure the motion, don't eyeball it:** `node engine/render.js videos/<slug> motion A:B [C:D…]
  --out=data/motion.json` records every drawn person's joints frame by frame (frames A to B), then
  `python3 engine/motion.py videos/<slug>` lists planted feet that slide or creep, hands that miss
  what they hold (`reach`), joints that pop between two frames and people whose spot jumps. Run it
  over every stretch with people; it must say 0 issues before the stills review. It reads the
  numbers stills cannot show (a foot creeping 5 cm over a second, a hand 11 cm off a cable).
- **Machines follow their physics too:** a travelling wheel carrying a loop of wire is a pulley: the
  loop wraps the half facing the way it travels and both legs leave the groove's top and bottom
  back toward where it came from; the wheel rolls on the still leg, so it spins at speed / radius.
  Work out what bears on what before drawing it.
- **Big gestures clear of neighbours:** the person nearest the camera keeps their gesture low and
  close (a fist pump) so it never covers the people behind; the ones behind raise their arm on the
  open side, away from the next head. Check every person is wholly in frame through the gesture.
- **Act like people, not performers:** every movement needs a reason a real person in that job would
  have. Workers watching a machine stand easy and watch it; a moment of success is a look, a nod or a
  small smile, not a cheer, a wave or a fist pump, unless the story is a celebration. No idle hand
  fidgets, no shaking to show effort (a lean and a planted stance read as effort), no talking loops
  nobody is listening to. When unsure, cut the movement: stillness with a purposeful look beats
  motion for its own sake.
- **Eyes on the work, never on the camera:** a head looks at what the person is doing or watching:
  the thing in their hands, the machine coming in, where it goes next. Turn the body three-quarter
  toward that thing too, so the head turn reads. A face that points at the lens reads as addressing
  the viewer. Because the toon face cheats toward the camera, a head turned toward someone behind
  also reads as looking at the lens; show a reaction to them with a lowered gaze and a nod instead.

**The review gate (before anything goes to Rahul):** run the motion check (`motion` then
`engine/motion.py`) until it reports 0 issues, then render stills every 0.25 s through every shot
with people, look at each at full size, and list each flaw against this checklist: feet on the floor
and not sliding; faces visible and clear of captions; no hand, arm, prop or machine through or
grazing a body or head; hands on what they touch; the action legible at phone size; no two people
moving as one; everyone in frame. Fix, re-render the frames that changed, and look again. Then
render the shots as clips and watch them in motion (or as consecutive-frame strips) before sending.

### Supporting figures and crowds

- Toon people too: vary hair style and colour, outfit colours, height, build and body model from
  `hash(i)`; mix men and women where the scene had both. Adults only, as in the cast.
- Each figure is a whole rigged body drawn per frame, so keep a crowd to the people the shot needs
  and check a still's render time before adding more; fill the rest of a big crowd with depth (fog,
  depth of field, figures further back) rather than dozens of figures. Pose them with a few shared
  parameters (looking up, cheering, stepping back) offset per person by `hash(i)`, so they never
  move in unison.
- Keep crowds out of the line between the camera and the subject: a crowd frames the action, it
  never hides it.

## Real people: the character and the portrait

When the story centres on a real person, show both:

1. **The character**: a toon person with their likeness from the portrait, acting out the story.
2. **Their real portrait**: a photograph, painting or engraving of them, public domain or CC BY
   (credited), found with `lockstep find <slug> photo "<name> portrait"`. Full frame or on a board in
   the world (`w.picture`) for at least 2.5 s, moving, with a `nameTag` (name and the role or year that
   matters). Crop away a scan's printed caption, border or margin first. A small portrait (under
   800 px) goes on a board or framed over a blurred copy of itself, not a full-frame push-in.

Put them next to each other in the edit (the portrait, then a move into the character; or the
character turning into the portrait's framing), so the viewer knows the figure is that person. If no
portrait exists under a usable licence, say so in the report and let the character carry it. Only
the real people of the story are shown; never imply someone said or endorsed what they did not.

## Checking a character

**In look-dev**, before the character goes into any scene: render it alone on the video's lit stage
from the front, three-quarter and side, at full size, and once in its key action pose.

- Proportions against the reference images; no part through another (a hand through the clothes,
  a prop through the fingers).
- Hair covering the back and sides of the head; hats clear of the eyes.
- Beside the real portrait, if there is one: recognisably the same person.
- At a third of the frame's height, viewed at phone size: the face, the pose and who-and-when
  (period, role) all read.

**In the key stills** (reference/qa.md, "Pass 1b"), every shot where a person matters: the face
visible and lit, not hidden by another figure, a prop, the platform or the caption band; feet on the
ground and not sliding between stills; size right against the props; the action's key pose
readable. These stills go to the reviewer like every other 3D still and are scored on the appeal
checks plus C1 and C2 (qa.md, "Appeal").

## Toon people (flat.js, toon.js, rigbody.js)

Tested Dec 2026 on look-reference's 14 character stills against the engine's 3D people. Two fresh
reviews found the flat faces clearly better (none uncanny; the 3D faces were), and the drawn bodies
weaker (stiffer turnarounds, hands and props). The drawn bodies were then replaced by artist-rigged
bodies (below), and the 3D people were removed: toon people are the one style.

- **In a scene:** load each person once in the world's setup (`await flatPerson(name)`), call
  `view3d` as usual, then `flatStage(ctx, view, people, { lookY })` on top. Toon people need the 3D
  world (their bodies are 3D models), so they are always drawn over a `view3d` frame. There is no
  style switch for people: style.json's look changes the world, never the style of the people.
- **A person is data:** `people/flat/<name>.json` with `"design": "toon"` (build, height, skin,
  eyes, brows, hair style and colour, outfit top/bottom/shoes, props, and the rigged body in
  `body3d`). Hair is a named style in toon.js (TOON_HAIR); a new style is a hairline table and a
  few numbers, not new code. The older blob design (`FlatFigure`, FLAT_HAIR, FLAT_BEARD) was
  removed; any other `design` is an error.
- **Placing:** each person is `{ fig, at: [x, z], face, look, pose, t, still }`. `face` is where the
  body faces and `look` where the head faces (world angles, radians, like rotation.y); the turn
  for the camera is worked out, and a head turned more than ~35 degrees past the body takes the
  body with it. Point heads at whoever is speaking.
- **Poses are angles in degrees.** Arms are named by screen side ('l' is the figure's right arm):
  `a` out from straight down, `e` elbow bend (negative bends the forearm outward and up, for a
  raised hat or an open talking hand out to the side), `hand` open/point/cup (any other hand hangs
  relaxed). `rest: 'belly'` (or `'chest'`) on an open hand places it on the body by IK; an open
  hand bent past 60° with `front: true` rests on the belly by default.
- **Talking:** `fig.say(words)` with the narration's word timings, or `flatSay(text, t0)` for a
  line of its own; the mouth follows the letters. Pick a still's time inside a word with an open
  vowel, not on an "o", which reads as shock.
- **Lessons from the review** (keep them, they are general):
  - Shoulder joints sit inside the torso outline facing the camera, or every arm grows a ball.
  - The far arm is drawn behind the body; one that reaches across it (a cup at the chest) needs
    `front: true`. Give a prop to the hand that faces the camera, or it vanishes behind the body.
  - A talking hand goes out to the side at chest or waist height, fingers together, never a
    splayed claw on the belly.
  - One thin shade crescent per shape; a wide one reads as a slab on the jaw.
  - Cuffs are thin bands past the sleeve, never a ball bigger than the hand.
  - A beard starts at the jaw and the moustache is small, or the mouth can't be seen talking.
  - Frame from the flat figure itself (`fig.height('eyes')`, `flatPoint(fig, p, cam, 'hand.l')`):
    face closes about 1.35 m away at fov 30, and keep every hand and head inside the frame. A shot
    framed from the 3D model's body frames the wrong place for a flat figure; a close-up that holds
    a cup or a hand gesture backs off to take in the hand, and no shot cuts a slice of another
    person at its edge.
- **What the drawn rounds taught.** The bullets from here to "Still weak" came from drawing
  bodies and heads in code. The face and hair lessons apply as they are to the toon heads; the
  body, arm, hand, clothes, stance and staging lessons are the bar a rigged body's pose is checked
  against (and how to draw anything in 2D again), so keep them.
- **Drawing lessons from nine review rounds** on the earlier blob figure (still general):
  - **Face outline:** one smooth hull round the head blobs (many points, several smoothing passes),
    never the blobs' own tangent edges, which show as corners on the jaw and cheek.
  - **Features on a turned head** use a smaller yaw than the skull, so a three-quarter face never
    slides off its own outline. The far eye stays (smaller, same shape, at least about two thirds
    the near eye's width) and is clamped inside the outline; nothing skin-coloured is drawn over the
    eyes after them.
  - **The nose** in three-quarter is one short line from the bridge round the tip to the shadow side;
    in profile it breaks the face's outline. Grow the profile line in with the turn rather than
    fading it in, which leaves a ghost.
  - **Back of the skull:** add a nape blob behind and below the crown, so the head is round in
    profile and the hair tapers into the neck; a flat vertical edge reads as a box. Long front locks
    sit a little behind the cheek in depth, so the profile shows the face, not a curtain.
  - **Hands:** a palm with four short fingers side by side and a separate thumb, or a mitten with a
    thumb at small sizes; a cup is held with the thumb in front and the fingertips just showing at
    its far edge. Never a palm circle with splayed fingers, never a blob hand resting on the belly
    (the toon design's resting hand below is drawn and placed its own way).
  - **Arms and shoulders:** a raised arm lifts its shoulder; a long sleeve gets a darker rim where it
    lies against the body, so arm and torso read as two shapes; a back collar sits behind the neck.
  - **Feet:** the far foot is set a little higher up the floor and drawn the same shoe a step
    darker, never wider or a different grey.
  - **Weight:** give each person their own rest pose (a hip shift, one knee soft, arms unequal),
    never the same symmetric A-pose; a dress skirt is drawn after the torso. On the toon figure the
    hip shift moves the hips clearly off the shoulders' line, and the hem and the tops of the legs
    tilt with the hips together (a level hem over tilted hips shows a thigh poking out); a woman's
    top eases in to a waist, a man's tapers a little, so neither is a straight box.
- **The toon design** (`"design": "toon"` in a person's json, its head drawn by toon.js): one
  smooth convex 3D head turned by yaw and pitch, with the features placed on its surface (its
  tapered drawn limbs are gone, replaced by rigged bodies). Five fresh reviews took it from no
  passing still to 4 of 14 (the rest 3 of 5), past the blob cast; use it for new people. Its
  lessons:
  - **Cast:** adults with a clear silhouette each (hair shape, build, one strong outfit colour),
    head about 0.23 of the height; light skin unless the story needs otherwise.
  - **Head turn:** the head cheats to the camera, at most a three-quarter view (about 0.8 rad of
    yaw) even when the body is in profile; a true profile hides the face behind the hair.
  - **Far eye and brow** are pulled in so they stay inside the face outline at any turn; an eye is
    an iris with a dark pupil and two highlights, the iris a warm mid colour (brown, hazel, green),
    never a flat dark disc.
  - **Hair:** the hairline is a table of heights round the head, interpolated linearly and
    smoothed, never a curve that overshoots; on the side turned away it rises behind the face, the
    fringe stays clear of the brows, and the hair casts a soft shadow on the forehead. Ears are
    hidden under long hair and bobs.
  - **Neck and neckline:** the neck is one flat shade below the face, with only a small jaw shadow
    at the top. The neckline opening is centred on the neck and filled as its own shape (a skin
    ellipse and a rectangle in one path cancel each other out), and any collar or hood behind the
    neck is drawn before the neck.
  - **Hands:** four finger capsules side by side and a thumb filled as a separate shape, posed
    (open, relaxed, point, fist); a cuff is a darker band inside the sleeve, never a ball.
  - **A hand is longer than it is wide and turns with the body:** a palm that narrows to the wrist,
    long fingers with staggered lengths (middle longest, little finger shortest), a thumb shorter
    than the fingers. A round palm with stub fingers reads as a paw. A hanging hand's palm faces the
    thigh, turned a little back-forward (see below), and side on its back shows (full width, faint
    short lines parting the fingertips, the thumb peeking past the leading edge). Never draw it edge
    on or thumb-side flat: most people's hanging hands turn their back a little forward, so face on
    show the back of the hand and the fingers at most of full width with the thumb's lobe at the
    body's side (a thumb-side view, even with jointed fingers, reads as a paddle; an edge-on slab as
    a flipper; a thumb with a gap to the fingers as a hook). Fully back-to-camera at every angle,
    with no turn at all, is what makes a cast look like mannequins. Draw fingers as two jointed
    segments, so curl shows in profile and foreshortens from the back. Make hands a touch bigger
    than life for the body (about 0.08 of the figure's height for a man), so they read at phone size.
  - **A grip wraps:** each finger arcs round the object (a cup seen from a little above bows down
    in the middle), narrowing as it turns away, with staggered lengths (middle furthest, little
    shortest and lower) and fanning down; the thumb goes round the far side with its tip peeking
    out, opposing them. Fingers that lie against each other are one shape with fine creases between
    them; a rim round each finger, or the object showing between them, reads as stripes. Keep
    them touching right to blunt, rounded tips: fingers tapered to points, with the object showing
    between the tips, read as the teeth of a comb. Equal straight fingers with tips in a line read
    as a comb too. Seen from the near side, each finger is a band whose sideways place is the cup's
    radius times the sine of its angle round the cup, so it narrows toward the far side; draw the
    near side's thumb first, under the fingers, put the fold creases only toward the tips, and
    darken the hand where it turns away. Draw no thumb behind the cup. Seen side on at small sizes,
    keep the wrap short (the tips about two thirds of the way across, not at the far edge), the
    fingers touching as one mass with knuckle bumps at the tips, and the thumb wrapping the front
    above the index finger in the same direction: long thin bands to the far edge read as a strap of
    stripes, and a thumb standing up off the knuckles reads as a thumbs-up.
  - **An open hand resting on the body:** a rounded palm (wrist about 70% of its width), fingers
    together and softly curved (one shape, fine creases between them, not a rimmed fan), the thumb
    short and lying close along the index finger, not a peg out to the side. Put it where it rests (the navel, not the
    sternum) with the fingers pointing down and in; a splayed hand at chest height reads as a
    handshake. Give it a soft shadow on the body straight below it (blurred, the cloth's own shade,
    about the hand's size): with no contact it hovers or reaches. Place it by solving the arm to a
    point on the torso's surface (on the turned body, a little in from the near side, at navel
    height, just in front of the surface), with the elbow worked out back and out at the side, and
    set the hand's angle from a short line along the body's surface toward its middle and down
    (about 40 degrees below level: a level hand reads as hovering). Keep its shadow about the
    hand's size and just below it; a big offset blob reads as a stain. Angles
    picked for a face-on body put the hand in mid-air or point it down at the hip once the body
    turns; a target the arm can't quite reach leaves it straight and stiff, so keep the point in
    reach.
  - **A pointing hand:** the fist is a rounded box narrowing to the wrist, never a ball; the index
    finger runs straight out of its top knuckle in two segments; the three curled fingers show as a
    stepped front of rounded knuckles below it, one shape with fine creases; the thumb is solid,
    with its own shaded edge, and short, lying along the side from the wrist to the curled middle
    finger. A round palm with bumps and a long thumb across it reads as a blob.
  - **A bent arm keeps its elbow at the body's side:** for a hand on the belly or a held cup the
    upper arm hangs down the side (swung a little back for the belly, a little forward for a cup)
    with its own edge from below the shoulder to the elbow, so both parts of the arm show, and the
    forearm comes forward toward the camera, foreshortened on screen by the cosine of how far it
    comes forward. A forearm laid across the body at full length pushes the elbow out past the
    silhouette at chest height and reads as a sling or a stub. No outline rings the top of the
    shoulder over the lapel. Fade the forearm a touch lighter from the elbow toward the wrist: one
    flat colour with a hard edge at the elbow reads as a pad strapped on.
  - **Shoes:** a front view is a rounded dome with a sole strip, a side view a longer toe; the far
    shoe is a shade darker, and a walk keeps the feet under the hips.
  - **Staging:** a gesture stays clear of the person beside it, at chest or waist height; check
    every still where two people stand close for a hand landing on the other.
  - **Clothes sit on a turning body:** model the torso as stacked ellipses (half depth about 0.56
    of the half width, a small chest bump) and place every feature (placket, lapels, buttons,
    pockets, drawstrings, kangaroo pocket) on that surface by angle, so it slides with the turn
    instead of sitting at a fixed offset from the middle. A point turned out of sight sticks to
    the outline. Necklines, collars and hood rims are rings round the neck base, so a turn only
    changes which part faces the camera. Garments have ease: the waist eases toward a straight
    fall (most for hoodies and jackets, least for tees), the hem corner is soft, and a rib or hem
    band follows the hem's curve. A jacket is buttoned once, with a short cutaway below the button;
    a lapel turned nearly edge-on is dropped, because squashed it reads as a crumpled stub.
  - **Hair as locks:** give the hair tapered locks laid on the hair shell (roots tucked in, tips
    pointed or blunt), a subtle light streak on a few, and keep the hull itself plain. Lock tips
    below the brows are pushed off the face; long locks that frame the face cross it only above
    the hairline and below it hang beside the face, inside the hair's outline. Short sides can be
    thinner than the top, and a swept fringe reads best with two or three broad locks, not many
    thin spikes.
  - **Long hair and bobs meet the cheek at its outline:** over the face the hairline curves gently
    down toward the side and stays above the cheek all the way to the face's edge; below it the
    hair is drawn only outside the face's outline. Behind the ear the hairline keeps its own line
    down to the nape, so a turned head never shows a bare skull. Cutting the hair with a straight
    level line, or letting the hairline drop over the face near the edge, leaves steps, notches and
    a face sliced like a mask.
  - **Arms are 3D limbs on a turning body:** the shoulder is a point in the body's own 3D space,
    turned with it. Facing the camera the arm's outer edge runs on from the torso's outline;
    turning side on, the shoulder slides to the middle of the body, where a profile arm hangs
    (an arm left on the silhouette's edge hangs off the back in profile). The far arm tucks
    behind the chest sooner, so in three-quarter only its forearm and hand show past the body.
  - **The shoulder is one shape:** wrap the torso's shoulder corner and the top of the arm in one
    convex outline, then fade the arm's shaded edge out with a soft gradient where it overlaps
    the torso, so the neckline runs in one curve over the deltoid and down the arm (a round arm
    top on a sloping shoulder leaves a ball and a notch).
  - **An arm on a top of its own cloth needs separating:** where it lies over the torso it casts a
    soft shadow inward, toward the body's middle, and carries a thin dark line, so a hanging arm
    is parted from the top by a dark gap; a forearm crossing the chest is a touch lighter than the
    chest behind it.
  - **Resting arms hang close:** the hand sits by the thigh, its angle out taken from the build
    (broad shoulders over narrow hips hang in a little), the elbow a little bent. Never give a
    cast member a default pose with the arms held out; that is an A-pose mannequin. Let part of a
    small bend show face on (the elbow a touch out, the forearm angled in toward the front of the
    thigh): a bend that only comes toward the camera vanishes and the arm reads as a locked tube.
    Never bend both arms the same: a mirrored stance reads as a mannequin.
  - **Bends:** a small bend brings the forearm forward, not across (across, the hand tucks behind
    the hem); a big bend turns it in across the body. Bent hard (a cup, a hand at the chest or
    belly), draw the upper arm and the forearm as two limbs, the forearm laid over with its own
    edge, so the fold never shows crossing outlines.
  - **Walks:** a walk is a phase that drives the legs (stride, foot lift, body bob) and swings each
    arm against its leg in the body's plane, smaller seen face on, with the elbow bending as it
    swings forward. A figure that is not a still breathes: the shoulders lift a little and the
    arms drift.
- **Light a flat figure as part of the scene:** after drawing each figure on its own canvas, add
  (inside its outline only) a faint warm wash on the key side, a cool shade over the far third, a
  soft rim of light down the edge away from the key (made by cutting the silhouette with a copy
  of itself moved toward the key, about 1.3% of the figure's scale per metre wide, a little
  blurred), and legs darkening toward the floor. A figure lit evenly all across is a sticker on
  the background. Reviewers differ on the rim: blurred wide it reads as a smear, thin and sharp as a
  plastic halo; keep it in between.
- **Still weak** (history: on the code-drawn toon bodies, now removed; the rigged body below replaced the body, arms and hands) after thirteen toon rounds (two fresh reviewers pass 0 of 14 stills, hands 4 of
  10, arms 3 of 10, stances 3 of 10): the cup grip (no longer called stripes, now a mitten or paw
  pressed on the cup's near side), a hand on the belly one reviewer still calls hovering in
  three-quarter, a bent arm's elbow showing as a round cap, the key, shade and
  rim still read as too faint or a smear next to the reference stills, no depth layering (haze,
  depth of field) behind the figures, wide A-frame legs in relaxed stances, trousers showing above
  a tilted jacket hem, a group shot where nobody reads as talking, a hunched profile, a hairline cut
  short above the forehead, doubled strokes on a sleeve and at the shoulder, resting elbows still
  sometimes called locked, a bent arm across the chest still sometimes read as a sling, stances
  still read as stiff despite the hip shift and waist, a weak walk swing, a
  stepped hairline where a bob meets the cheek, a far blush showing off the face, a soft jaw, a circle showing at the shoulder
  of a bent arm, the shoulder sitting high in a profile, the back swing of a walk hidden behind the
  body, and the far arm in a profile; a
  jacket in full profile (no lapel shape left), small notches where a fringe meets the side hair,
  and outline strokes showing inside the hair in close-ups. Keep hands small in the frame and
  avoid full profiles and very close head shots until these pass.

## Rigged bodies under toon heads (body3d)

Eighteen rounds of code-drawn toon bodies plateaued: hands, arms and stances kept scoring 2-4 of 10
and later rounds got worse, because a body drawn by numbers has no skeleton to keep a hand on its
wrist or a forearm round a waist. Studios draw or model characters by hand and only pose them in
code. Dec 2026: the same toon faces on artist-rigged VRM bodies scored hands 4, arms 4, stance 3,
faces 4, appeal 4 against round 18's 2, 2, 2, 3, 2 with a fresh reviewer. So for toon people:

- **The only toon body since Dec 2026** (Rahul, on the rigged stills: "these are much better",
  then "remove the old bodies, make these ones the default"): every person gets a rigged body; the
  code-drawn toon body was removed. With no `body3d` in its json a person takes
  `pixiv-woman.vrm` for `"build": "f"` and `vroid-man-shirt.vrm` otherwise; name one to choose:
  `"body3d": { "model": "<file>.vrm" }` in `people/flat/<name>.json`. Give each person in a
  shot a different body where the clothes should differ. The engine (`engine/anim/js/rigbody.js`) loads the body, hides its face and
  hair, shades it flat (two tones, a dark back-face outline) in the person's `skin` and `outfit`
  colours, scales it so its head joint sits at the toon chin, and draws the toon head's back, the
  body, then the head's front.
- **Bodies:** in `assets/bodies/` with their source and licence (README there). Use only a body
  whose embedded licence allows commercial use and modification (CC0, or a VRM licence that says
  so); never one ripped from a game or bought. VRoid Studio exports and samples work as they are:
  their material names (`*_SKIN`, `Tops`, `Bottoms`, `Shoes`, `*_HAIR`, `Face`) say which colour
  each part takes. Slim a new one (textures to 1x1 pixels, recipe in the README) before adding
  it, and pick clothes that suit an adult: no school uniforms with ties or bows (accessories
  are hidden unless `"accessories": true`).
- **Same poses:** the toon pose data drives it. Legs and hips (shift, tilt, foot x and z) are
  solved by IK; hanging, swung and bent arms are set by angle; `rest: 'belly'|'chest'` lays the
  hand on the clothes' front (read by a ray at the pose, so a bulky hoodie and a thin T-shirt both
  work) and tries elbow directions until the forearm comes round the front, never through the body;
  `hand: 'cup'` grips `props.cup` with the knuckles' line upright, fingers round the far side and the
  thumb round the near side. `flatPoint(fig, p, cam, 'hand.l')` returns the real hand (the cup's
  centre when holding one), so framing and props follow the body.
- **Tuning per person:** `body3d.fit` (scale), `chinDrop` (head lower onto the neck, default
  0.035 of the figure's scale), `headScale`, `colors` (a material name to a colour).
- **VRM 0.x and 1.0** both load. A 0.x body's bones keep the axes of a model facing -Z, so every
  local turn is written once for 1.0 and mirrored on X and Z for 0.x (`_rbR`); a pose set straight
  on a 0.x bone's rotation comes out mirrored (arms up instead of down).
- **Check:** the same 14 look-reference stills; a hand on a hoodie must show its forearm, and the
  neck should not read long under the chin.

## Beards, hats and period clothes

Added Dec 2026 (Rahul: "add them, make no mistakes"), so a story's real people from 1850 to 1950 look
their period on the one style: toon heads on rigged bodies. All are set in `people/flat/<name>.json`.

- **Beards** (`"beard": { "style", "color" }`, toon.js TOON_BEARD): `stubble`, `short`, `boxed`,
  `full`, `long`, `goatee`, `moustache` (a moustache alone). Each brings its own moustache
  (TOON_MOUS: `short`, `full`, `walrus`, `handlebar`; override with `"mous"`, or `null` for none).
  The colour defaults to the hair's, a shade darker. One mass in the beard's colour, grown out from
  the skin below a cheek line that meets the hair as a sideburn; the length hangs under the chin.
- **Hats** (`"hat": { "style", "color", "bandColor" }`, toon.js TOON_HAT): `top` (top hat),
  `bowler`, `fedora`, `boater`, `cap` (a flat cap), `hard` (a 1930s domed hard hat with a narrow brim, worn on building sites from 1933). The hat hides the hair and skull above its brim;
  `y`, `tilt`, `brim` and the crown table tune one.
- **Period clothes** (`outfit.coat`, `outfit.vest`, `outfit.dress`, `outfit.neck`; garments.js):
  - `coat`: `{ "type": "frock" | "suit", "color", "lapel", "buttons", "length", "vest" }`. A frock
    coat to the knee, buttoned high; a suit jacket to the hip, buttoned at the waist. A waistcoat
    goes under it unless `"vest": false`.
  - `vest`: `{ "color", "buttons", "buttonColor" }` (on its own, or the one under a coat).
  - `dress`: `{ "color", "length", "flare", "collar", "trim", "sleeves": "long" | "short",
    "buttons", "buttonColor" }`, long and belled from the waist, with a sash, cuffs and collar in
    `trim`. Not with a coat.
  - `neck`: `{ "type": "tie" | "bow" | "cravat", "color" }`.
  Use them on `vroid-man-shirt.vrm` for men (trousers in `outfit.bottom`, a white shirt in
  `outfit.top` shows at the collar and cuffs) and `pixiv-woman.vrm` for women in a dress.
- **How they are made:** each garment is cut from the body's own rest-pose surface (slices round
  the torso and each arm, grown out by an ease), skinned to the body's bones from the nearest body
  points, and shaded like the body (two tones and the dark outline). So it turns, bends and holds
  poses with the body, and a hand on the belly or a held cup lies on the cloth.
- **Lessons from the review** (keep them, they are general):
  - A skirt or coat hangs from the hips: below them it never goes back in. Fitting it to thin
    slices of the thighs pinched it in at the crotch, a notch beside the hanging hands. Its pull
    from the legs starts at nothing, or the cloth steps where the pull begins.
  - A long skirt bells slowly at first and widens toward the hem, so hanging hands stay outside it.
  - Fit the collar and lapels round the neck only: shoulder points in the top slices made wide
    white straps at the shoulders.
  - The coat outside the waistcoat everywhere, finer than it (more rows), or the waistcoat shows
    through at the shoulders.
  - The body's own skin pokes through shoes and trouser legs (pale patches on dark shoes, streaks
    on the shins); rigbody.js leaves out the foot's skin below the shoe's opening and the shin's
    skin inside a body's own trouser legs, measured from the body, not from what the spec calls
    the bottom (a skirt's bare legs stay, and a bare ankle still runs into its shoe).
  - A full beard follows the jaw up to the ear and thins there; grown straight down at the sides,
    a turned head showed a dark slab hanging from the ear. A goatee grows on the chin's front only.
  - Stubble is a soft shade with a feathered top edge, light enough not to read as dirt.
  - A hat sits on the hair, its brim at the forehead, and hides everything above the brim; the band
    is drawn only on the side facing the camera, and the brim casts a soft shadow on the face.
- **Check:** front, turned and posed stills of each new outfit and every beard and hat (the first
  version was checked on 20 head stills and 12 body stills), and the 14 look-reference stills, which
  should change only where clothes were changed.
