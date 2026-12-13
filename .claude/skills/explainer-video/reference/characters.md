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

## Three routes to a good character

Pick per video, from what the story needs and what exists. All three are allowed; none is a fallback.

1. **Built in code in 3D** (`"characters": "3d"` in style.json): the engine's person builder for anyone seen up close, or a jointed figure in the video's `components.js` for crowds (both below). Full
   control over the person's look, period clothing and every pose, so it can be modelled from their
   portrait and act exactly what the line says.
2. **A licensed rigged glTF**: a rigged, textured model with its own skeleton and clips, CC0 or
   CC BY (credited in `media/credits.json` and the description), found with `lockstep find <slug>
   model "…"` and loaded with `await w.model(name, { height })`; `act(t, schedule)` plays its clips
   on the narration's clock. Use it when one fits the person, period and look, or when the motion
   itself is the point (a gymnast's turn, a sprint, a fall). Its clothes and face must fit the story;
   a modern mannequin in an 1854 scene does not. Never an AI-generated figure, never a model ripped
   from a game or bought from a store.
3. **Toon people** (the default since Dec 2026, style.json `"characters": "flat"`; `engine/anim/js/
   flat.js`, `toon.js`, `rigbody.js`): the way explainer channels draw people (simple shapes, flat
   colour, one shade tone), a toon head drawn in code on an artist-made, rigged 3D body shaded flat
   in its colours, stood in the lit 3D set. Faces never go uncanny and they still talk, blink and
   smile; arms, hands and grips come from a real skeleton. Every toon person stands on a rigged
   body: the code-drawn bodies were removed (Rahul: "remove the old bodies, make these ones the
   default"). See "Toon people" and "Rigged bodies under toon heads" below.

The real portrait, their object, a silhouette and a close-up of hands are **additions alongside the
character**, for the shots where they say more (the portrait to prove who it was, the object in the
moment it mattered, hands on the lever in the close-up). They never replace the character.

## What good looks like

- **Anatomy from reference.** Collect two or three reference images of real people of the right
  build, period and clothing (the portrait, period photographs, costume plates) during research, and
  build from them, not from memory. Proportions: a head about one seventh to one eighth of the
  height, shoulders about two heads wide, elbows at the waist, wrists at the hip joint, fingertips at
  mid-thigh, knees at the halfway point of the leg. A neck, a waist, a pelvis that is wider than the
  waist, hands and feet the right size (a hand about the length of the face).
- **Recognisable identity.** For a real person, model from their portrait and descriptions: hair
  colour and cut, facial hair, build, age, the clothing they are pictured in, one or two signature
  items (a hat, glasses, a tool, a uniform). Hold a full-size still beside the portrait: someone who
  has seen the portrait should know who it is.
- **The right period and role.** Clothing, hats, hairstyles and props are researched like any fact
  (the era, the country, the job) and noted in `docs/sources.md`. A coat has lapels, buttons, pockets
  and a hem with thickness; a shirt has a collar and cuffs; trousers break over the shoe; shoes have a
  sole. Supporting figures and crowds are dressed for the same time and place.
- **A face that reads at phone size.** Eyes (white, iris, a dark pupil and a highlight), brows,
  nose, mouth and ears placed on the front of the head, with the eyes about halfway down it. Hair
  covers the crown, sides and back of the skull with volume, never a cap on top; facial hair sits
  below the nose and never covers the eyes; a hat sits above the brows. In the shots where the person
  matters the face is lit and turned at least three-quarters to the camera.
- **Of one piece with the world.** Matt materials: cloth at roughness 0.6 or more, skin and hair
  0.5 or more with a little variation, never glossy, leather and metal props as themselves; lit by the scene's `w.lightRig` key and
  rim like every other object, with `w.contact` under the feet and shadows cast. Stylised, not
  photoreal: proportion, clothing, pose and light make a figure read as a person; a figure that is
  flatter, brighter or simpler than the world around it reads as a toy.

## The engine's person builder (engine/human)

For a person seen at full size or close (a face that matters, hands on a prop), build them with
`python3 engine/human/build_human.py people/<name>.json media/<name>.glb` (the spec options are at the
top of that file) and load the glb as a rigged model. It starts from the CC0 MakeHuman body, so anatomy,
skeleton and skin weights are right; clothes are cut from the body, so nothing passes through skin.
Set `"look": "stylised"` in every spec. What makes a stylised person appealing, not a toy or a game
figure:

- **A stylised face base.** A real face smoothed never stops reading uncanny, however it is tuned; draw
  the head the other way round. Set `"face_base": {"model": "male"|"female"}` and the builder moves the
  MakeHuman head onto a stylised base head (Quaternius's Universal Base Characters, CC0, packed into
  `engine/human/ubc.npz` by `prepare_ubc.py`), while MakeHuman keeps the rig, eyes, mouth, expressions and
  clothes, so talking, blinking and smiling work as before. `"amount"` below 1 (about 0.8) keeps some of the
  MakeHuman face, for an older face the base would make young. Fit the kit's sculpted masses with it:
  `"hair": {"mesh": "SimpleParted"|"Long"|"Buzzed"|"Buns"|"BuzzedFemale"}` (with `"scale"` for fuller hair),
  `"brow_mesh": "male"|"female"`, and `"beard": {"mesh": "Beard"}` for a short trimmed beard (a long full
  beard is better built: `"style": "full"` with the lips showing). What carries over to any base or kit:
  weld a kit's meshes before smoothing them (seams crack open otherwise); brows and beards ride the face's
  own bones (brows lift, the jaw opens under the beard); a heroic brow dips at its inner end and reads as a
  frown, so lift the inner end; when one surface is drawn onto another, only where both face the same way
  (the inside of the lips drawn out shows as a dark hole when the mouth opens); lashes ride the lid they grow
  from; paint the scalp under a hair mesh only in a tight band, or silver hair gets a grey halo.
- **Adult proportions.** Eyes only a little larger, a simpler nose and mouth, a real jaw and chin, the
  head at its true size. A big round head with low-set features reads as a child.
- **Hair and beards as sculpted masses**, matt, a few soft locks, never strands or stripes, never shiny.
  Dark hair stays dark under a cool rim: pick its colour a step darker than the reference. The builder
  fuses big locks into one mass (grooves where they meet, a silhouette of its own: volume on top, a
  fringe with thickness); a cap painted on the scalp reads as a helmet, separate lock shapes as plates.
  A full beard is the same: locks from the cheek line down over the jaw, hanging below the chin as a
  rounded mass, with the moustache's two drooping locks fused into it (a moustache laid on a slab reads
  as a knot); sideburns stop in front of the ear, and the beard starts just under the lower lip, so only the
  lip shows between it and the moustache (a band of bare chin there reads as a slot). Lock ends sink into the
  skin, so the beard's top edge is one soft line, not a row of points. Long hair is cut nearly level at its
  ends, blunt, not tapered: hanging locks that end at different heights in points read as dripping claws.
- **Skin painted, not lit like plastic.** Under the filmic tone map bright warm skin washes out to grey:
  the skin shader holds its saturation and warms the shadow side. Keep rim lights on faces gentle (a
  rim strong enough to separate a dark coat bleaches a cheek); light the face with a fill instead.
- **Eyes that are open and alive**: lids lifted a little, a catchlight in each eye, brows as flat
  painted strokes that sit on the skin (a raised brow strip reads as a stuck-on piece).
- **A face that is easy on the eyes** is simplified, not detailed. What reads as uncanny: sclera showing
  all round the iris (a stare; the iris fills most of the opening), a glassy double highlight (one soft
  catchlight), dark rings under the eyes and a deep socket shadow (keep the lids and the skin below a
  little lighter), lumpy cheeks and nose-to-mouth folds (smooth them into broad planes), thin lips and
  pinched nostrils, and an even flat skin colour, which reads as a mannequin. Give the skin the pigment
  of real skin (warmer nose, cheeks, ears and lips, a soft mottling) with its pores and fine creases blurred
  away: real pores on a simplified face read as a mask. Paint the brows into the skin's texture, at its
  resolution, not the mesh's (a brow painted per vertex has a jagged edge): full and rounded at the inner
  end, the arch two thirds out, the tail thinning to a point, about one eye-height above the lid, with a
  faint breakup of fine hairs at the edge. A brow that is a thin even stripe set high reads as make-up.
  Fade a brow's tail into the skin rather than ending it at a hard tip, and match its weight to the
  reference (a heavy dark brow on a man who has one: a pale thin brow makes a strong face young and soft).
- **Clothes with real edges and a cut.** Collars and lapels are solid with thickness (never single
  sheets that show their backs), a neckline has a rolled band. A shoe is a made thing: an upper on a
  sole a little wider than it, a block heel with the arch lifted, the toe springing off the ground; a
  rounded loft round the foot reads as a clog. A tailored coat is fitted to its waist with the skirts
  flaring from there (the skirts start under the bodice's hem all the way round, following it where it
  dips at the back, so the seam shows no gap and no ledge), buttons down its closing edge, its sleeves end open over the shirt cuff, and it is open enough at the chest to
  show the lapels and the shirt. A layer under a coat never comes out through it. Cloth bridges the
  body's hollows instead of following them: between the legs at the fork, under and between the bust,
  so knit tops and trousers never shade the body's shape through them. A coat's skirts hang close and
  nearly straight (a little ease, a small flare): a wide cone reads as a lampshade, a step out at the
  seam as a shelf. A shoe's cross-sections run smoothly toe to heel (smooth each measured station with
  its neighbours), and a sneaker is made too: a thick sole, laces and a stripe on the upper.
- **One clear value step per figure** (top, trousers, shoes not all the same value), and an expression
  that fits the line: talking shows the mouth open, a smile reaches the eyes. An open mouth is dark inside,
  with teeth and a tongue (the builder adds them from the mesh's helpers); lips parted over bare skin read as
  a flat plate.
- **Hands on props.** Place a held prop from the finger joints (between the first and third finger),
  then check a close still that the fingers wrap it and nothing passes through. Curl the fingers to the
  prop's size (a cup about 8 cm across takes about two thirds of a fist; a full fist sinks the fingertips
  into it) and check from above too: from the front, fingers wrapped round a cup look laid across it. Hold a thing by the part
  a hand can close on (a hat by its crown, against the palm, the fingers round it): resting on the
  fingertips it reads as balanced, not held. In a scene, the person's `palm(side)` gives the palm's
  centre, normal and finger direction in the world: seat the prop against the palm along the normal, then
  `grasp(side, sdf)` closes each finger and the thumb until it touches the prop's surface (`person.sdf`
  has shapes such as `cylinder` for a cup or a hat's crown), so the fingers wrap any size of prop without
  passing through it. Turn the palm so the camera sees the fingers round the prop, not the back of the hand
  or the palm edge-on; a hat hangs from its crown at the side, brim down, palm turned out.
- **Hair and beards as soft masses of locks**: broad rounded locks with narrow soft partings and fine
  strands running with them. Lines that cross a lock, or ridges of even depth, read as carved wood.
  Paint the hairline into the skin's texture as a soft graded edge in the hair's colour (stronger for
  dark hair), so the hair grows from the scalp instead of sitting on it as a cap with a hard rim; and
  light the underside of the locks a little, so a fringe casts no black line on the forehead. A full
  beard grows from the cheek line and draws in below the chin (a spade, not a block); the moustache is
  big enough to cover the upper lip and meet the beard, so no strip of chin or lip shows between them.
  For a likeness, match the hair's overall shape first (swept back and full over the ears, or hanging
  to the jaw): the wrong silhouette hides every right feature.
- **Clean faces close up.** A face that reads well at full size can still fail in a close-up on a
  few small marks, and each one reads as a flaw: anything floating off the skin (a kit brow mesh carries
  its own lashes, which float off another head's lids as dark flaps: keep only the brow), a pale line
  where a smoothed or filled area meets a held one (ease every hold over a centimetre or more and relax
  the change itself, never stop it on a few millimetres), and a hollow under the eye (fill it outward to
  the level of the cheek; a hollow lit from above throws a crescent that reads as tired or ill). Give
  every eye a solid dark lash line: a thin strip held close to the lid's edge, thick at the outer corner
  and fading at the inner, with a painted line under it. A painted line alone tucks into the lid's margin
  and the eye reads dead; a strip standing off the lid, or running past the corner on a man, reads as
  eyeliner. A female base face needs more smoothing than a male one (its small forms print as lumps round
  the mouth and the nose): smooth the base's displacement further and relax the face a little more. A
  long thin nose with a pinched tip is the commonest reason a stylised face reads as uncanny: shorten it
  and round its tip and wings (the builder's `face_base.nose`).
- **Beards that grow, not strap on.** A full moustache fills the whole upper lip, from just under the
  nose to the mouth's line, and the beard starts just under the lower lip; bare skin between any of them
  reads as a beard strapped on. A long beard is shaded as soft clumps at low contrast; fine strands at
  full contrast over a long mass read as carved wood grain. Match a portrait's beard in breadth and
  length (wider than the jaw if the portrait's is), since a beard is most of a bearded likeness.
- **Clean cloth and hair edges.** Where an outer layer cuts an inner one, drop the islands the cut
  leaves (a few triangles standing on edge read as pale shards along a neckline or a cuff), and move a
  solid collar's two faces together (pulled apart, its back face stands out past its edge as a strip). A
  hair layer cut short is cut, not squashed (a lock's end flattened level stands out as a thin fin), and
  its cut edge tucks under the layer over it. Silver or grey hair only shades the skin at its edge; tinted
  toward the hair, the edge reads as a cold halo.
- **A portrait beside a character** is dimmed to sit in the scene, so it never outshines the person.

The code-built figure below is for crowds and small background people, where a light figure is enough.

## Building a character in code

Put the builder in the video's `components.js` as one function that takes options (clothing
colours, hair, facial hair, hat, build, age, accessories) and returns `{ g, joints, set(pose) }`, so
the main character, supporting figures and the crowd all come from it.

- **A rig of joints.** A hierarchy of `T.Group`s: hips → spine → chest → neck → head; chest →
  shoulder → elbow → wrist → hand on each side; hips → hip joint → knee → ankle → toe on each side.
  Every joint rotates; the meshes hang off the joints, so a pose is a set of angles. Pivots sit at the
  real joint (the shoulder pivot inside the top of the arm, not at its centre).
- **Body parts from proper shapes.** The torso and pelvis as `T.LatheGeometry` profiles (waist,
  chest, shoulders; hip, seat) scaled flat front to back; upper and lower limbs as tapered lathes or
  capsules that overlap at the joint so no gap opens when it bends; head as a lathe or scaled sphere
  with a jaw and chin; hands with a palm and a thumb (fingers as one or two mitts, or four when hands
  are close to camera); shoes with a sole and a toe cap. Clothing as separate shells over the body: a
  coat's lapels and skirts, a waistcoat, a collar, sleeves that end in a cuff, a skirt as an open cone
  with `DoubleSide`. 24–32 segments around, so silhouettes stay smooth at full size, and the kit's
  bevels on anything boxy.
- **Poses as data.** A pose is an object of joint angles (lean, twist, head pitch and yaw, crouch,
  each arm's raise, spread and elbow bend, wrist, each leg's step and knee bend, a prop's state). Keep
  a neutral pose, build each action the story needs as key poses, and blend between them at times
  taken from the cues: `poseAt(t, [[t0, NEUTRAL], [at('beat', 'signal') - 0.2, SIGNAL, 0.35], …])`
  with an ease over each blend. Every pose is a pure function of `t`.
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
- **Hands and props.** A held prop is parented to the hand joint, so it moves with the arm. Hands
  meet what they touch and never pass through the body or the prop.

### Supporting figures and crowds

- Use the same builder with varied clothing, hair, height, age and build from `hash(i)`; mix men
  and women where the scene had both.
- For more than about twenty people, a lighter version of the same figure (fewer segments, simpler
  faces) or `w.instances`, posed with a few shared parameters (looking up, cheering, stepping back)
  offset per person by `hash(i)`, so they never move in unison.
- Keep crowds out of the line between the camera and the subject: a crowd frames the action, it
  never hides it.

## Real people: the character and the portrait

When the story centres on a real person, show both:

1. **The character**: modelled from the portrait, acting out the story.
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

- Proportions against the reference images; no gaps at the joints, no part through another.
- Hair covering the back and sides of the head; facial hair and hats clear of the eyes.
- Beside the real portrait, if there is one: recognisably the same person.
- At a third of the frame's height, viewed at phone size: the face, the pose and who-and-when
  (period, role) all read.

**In the key stills** (reference/qa.md, "Pass 1b"), every shot where a person matters: the face
visible and lit, not hidden by another figure, a prop, the platform or the caption band; feet on the
ground and not sliding between stills; size right against the props; the action's key pose
readable. These stills go to the reviewer like every other 3D still and are scored on the appeal
checks plus C1 and C2 (qa.md, "Appeal").

## Toon people (flat.js, toon.js, rigbody.js)

Tested Dec 2026 on look-reference's 14 character stills against the 3D people. Two fresh reviews
found the flat faces clearly better (none uncanny; the 3D faces were), and the drawn bodies weaker
(stiffer turnarounds, hands and props). The drawn bodies were then replaced by artist-rigged bodies
(below), and these toon people became the default; the 3D route stays as an opt-in.

- **Switch:** `"characters"` in style.json is `"flat"` by default (toon people); `"3d"` picks the
  engine's 3D people. A scene that has people keeps both paths: with flat it skips building the 3D
  person and props, calls `view3d` as usual, then `flatStage(ctx, view, people, { lookY })` on top.
  Toon people need the 3D world (their bodies are 3D models), so they are always drawn over a
  `view3d` frame. Try a look without editing style.json: `render.js <video> still --style
  other.json 12.5s`.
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

