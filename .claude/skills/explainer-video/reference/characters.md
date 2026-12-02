# People: characters built in code

When the story has people in it, they are on screen. A protagonist, the person who did the thing,
the worker it happened to, the crowd that watched: each is a character built in code and animated
from the narration's clock, at the best quality you can reach. A story about a person told only
with objects feels empty; a viewer follows a face before anything else in the frame.

## When to draw people

- **The story centres on a person** (an inventor, a pilot, a scientist, "you"): that person is a
  character in the world and acts out their lines. If they are a real person, their real portrait
  is shown too (below).
- **A scene has people in it** (a crowd at a demonstration, a crew, workers by a machine): build
  them, at the right period and scale, so the place feels inhabited and the stakes are human.
- **A mechanism needs a scale or a hand** (someone pulls the lever, stands on the platform): a
  figure shows how big it is and what it does to a person.

Draw people only where they serve the story: a mechanism beat can still be the mechanism alone.

## What good looks like

- **Stylised, clean and of one piece with the world.** Matt materials (roughness 0.5 or more),
  the world's light and grade, simple forms with correct proportions (a head about one eighth of
  the height, shoulders about two heads wide, arms reaching mid-thigh). Not photoreal, not a
  mannequin: proportion, clothing and pose are what make a figure read as a person.
- **Recognisable identity.** For a real person, model from their portrait and descriptions: hair
  colour and cut, facial hair, build, the clothing they are pictured in, one or two signature items
  (a hat, glasses, a tool, a uniform). Hold a full-size still beside the portrait: someone who has
  seen the portrait should know who it is.
- **The right period and role.** Clothing, hats, hairstyles and props are researched like any
  fact (the era, the country, the job) and noted in `docs/sources.md` when the story leans on them.
  Supporting figures and crowds are dressed for the same time and place.
- **A face that stays readable.** Eyes, brows, nose and ears placed on the front of the head; hair
  covers the crown, sides and back of the skull (no bald back of the head showing); facial hair
  sits below the nose and never covers the eyes; a hat sits above the brows. At phone size, in the
  shots where the person matters, the face is lit and turned at least three-quarters to the camera.

## Building a character

Put the builder in the video's `components.js` as one function that takes options (clothing
colours, hair, facial hair, hat, build, accessories) and returns `{ g, set(pose) }`, so the main
character, supporting figures and the crowd all come from it.

- **A rig of joints.** A hierarchy of `T.Group`s: hips → chest → neck → head; chest → shoulder →
  elbow → hand on each side; hips → hip joint → knee → ankle on each side. Every joint rotates; the
  meshes hang off the joints, so a pose is a handful of angles.
- **Body parts from proper shapes.** The torso as a `T.LatheGeometry` profile (waist, chest,
  shoulders) scaled flat front to back; limbs as `T.CapsuleGeometry`; head, hands and shoes as
  scaled spheres; clothing as separate shells (a coat's lapels and skirts, a waistcoat, a collar,
  a skirt as an open cone with `DoubleSide`). Enough segments that silhouettes stay smooth at full
  size (24–32 around).
- **Poses as data.** A pose is an object (lean, twist, head pitch and yaw, crouch, each arm's raise,
  spread and elbow bend, a step, a prop's state). Keep a neutral pose, build each action the story
  needs as a pose, and blend between keyed poses at times taken from the cues:
  `poseAt(t, [[t0, NEUTRAL], [at('beat', 'signal') - 0.2, SIGNAL, 0.35], …])` with an ease over
  each blend. Every pose is a pure function of `t`.
- **List the actions in the brief.** Under "World and hero", name each person and what they do on
  which line (waves, points, braces, looks up, steps back, bows). Each gets a pose, and the shot is
  framed for it.
- **Acting.** A standing figure is never frozen: a slow breath, a small weight shift, the head
  turning to what the line is about. An action has a wind-up before it and a follow-through after
  it. Stage big actions across the camera, not toward it: a swing, a throw or a pull reads in
  profile or three-quarter, and is lost when it moves along the lens axis — move the camera to
  suit the action.
- **Hands and props.** A prop that is held is parented to the hand joint, so it moves with the
  arm. Check that hands meet what they touch and do not pass through the body or the prop.

### Supporting figures and crowds

- Use the same builder with varied clothing, hair, height and build from `hash(i)`; mix men and
  women where the scene had both.
- For more than about twenty people, build a simpler figure (fewer segments, no face detail) or
  use `w.instances`, and pose the crowd with a few shared parameters (looking up, cheering, stepping
  back) offset per person by `hash(i)`, so they never move in unison.
- Keep crowds out of the line between the camera and the subject; a crowd frames the action, it
  never hides it.

### Licensed rigged models

A rigged glTF with its own animation clips (`lockstep find <slug> model "…"`, `w.model(name)` and
its `act(t, schedule)`) is an option when it fits the world's look and has a licence a video can use
(CC0, CC BY credited). Never an AI-generated figure, never a model ripped from a game or a paid
store.

## Real people: the character and the portrait

When the story centres on a real person, show both:

1. **Their real portrait**: a photograph, painting or engraving of them, public domain or CC BY
   (credited in `media/credits.json` and the description), found with `lockstep find <slug> photo
   "<name> portrait"`. Show it full frame or on a board in the world for at least 2.5 s, moving,
   with a `nameTag` (name and the role or year that matters). Crop away a scan's printed caption,
   border or margin before using it.
2. **The character**: modelled from that portrait, acting out the story.

Put them next to each other in the edit (the portrait, then a move into the character, or the
character turning into the portrait's framing), so the viewer knows the figure is that person. If
no portrait exists under a usable licence, say so in the report and let the character carry it.
Only real people of the story are shown; never imply someone said or endorsed what they did not.

## Checking a character (look-dev)

Before the character goes into a scene, and again in the key stills before the full render
(reference/qa.md, "Pass 1b"):

- Render the character alone on a plain backdrop from the front, three-quarter and side, at full
  size. Fix proportions, gaps between parts, hair that leaves the skull bare, facial hair or a hat
  covering the eyes.
- Put the still beside the real portrait, if there is one: is it recognisably the same person?
- Render a frame where the character is about a third of the frame's height and look at it at phone
  size: does the face read, does the pose read, does the silhouette say who and when?
- In every shot where the person matters: face visible and lit, not hidden by another figure, a
  prop, the platform or the caption band; feet on the ground; size right against the props.
