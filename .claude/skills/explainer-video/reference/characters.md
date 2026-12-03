# People: showing a person without building one

When the story has a person in it, the viewer should feel them there. But a figure assembled in
code from capsules, spheres and lathed limbs reads as a toy next to a lit, textured world, and it
cost earlier videos hours that the mechanism needed. So people are shown in the ways below, and
never as a figure built from shapes.

## The ways to show a person, best first

1. **Their real portrait** (a real person): a photograph, painting or engraving of them, public
   domain or CC BY, found with `lockstep find <slug> photo "<name> portrait"`. Full frame or on a
   board in the world (`w.picture`) for at least 2.5 s, moving, with a `nameTag` (name and the role
   or year that matters). Crop away a scan's printed caption, border or margin first. A small
   portrait (under 800 px) goes on a board or framed over a blurred copy of itself, not a full-frame
   push-in.
2. **Their object or their machine**: the tool, the instrument, the machine they made, lit as the
   hero in the moment they used it (the axe beside the cut rope, the open notebook, the empty
   cockpit seat with the harness still swinging). The object carries the person.
3. **A silhouette**: a dark figure against light — a doorway, a window, a lit sky, a glowing
   screen — with no face to get wrong. A licensed rigged glTF (below), lit from behind with the
   rim only, or a flat cut-out shape in the world. Good for "you", for crowds, and for scale beside
   a machine.
4. **Hands only**: a pair of hands on the lever, the rope, the wheel, from a licensed model, shot
   close. Scale and action without a face.

Put the portrait next to the object or the silhouette in the edit, so the viewer links the two.
If no portrait exists under a usable licence, say so in the report and let the object carry it.
Only the real people of the story are shown; never imply someone said or endorsed what they did
not.

## When a body in motion is the point

Only when the story cannot be told without a person moving (a gymnast's turn, a pilot's
ejection), use a **licensed rigged glTF** with its own animation clips (`lockstep find <slug> model
"…"`, `await w.model(name)` and its `act(t, schedule)`), CC0 or CC BY credited. Light it as part of
the world (key and rim), keep it mid-distance or in silhouette, and check it at full size in the
key stills. Never an AI-generated figure, never a model ripped from a game or a paid store, never
a figure built from kit shapes.

## Checking (key stills, reference/qa.md "Pass 1b")

- The portrait: is it the right person (the file's description says so), cropped clean, held long
  enough to read the name?
- The object or silhouette: is it lit as the hero, readable at phone size, and is it clear whose it
  is (the portrait just before, or the narration naming them on that shot)?
- A rigged model: limbs not clipping, feet on the ground, size right against the props, no face
  closer than a third of the frame's height unless it holds up at full size.
