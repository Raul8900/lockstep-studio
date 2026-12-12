# Stage a change the viewer can follow

## Choose a visual language

Find one detail that could only come from this subject. Make it do another job. A measuring tape can become the road the subject travels on. An imperfect circle can identify the same cup in a crowd. A camera can pass through a small opening and come out inside a mechanism. Spend detail on the thing that matters, then simplify its surroundings.

| What the viewer must see | Useful method | Failure to look for |
|---|---|---|
| A tiny cause changes a large system | Model and light a cutaway. Match one recognizable edge between scales. | An orbit makes it impossible to compare two states. |
| A pattern, rhythm or optical effect | Draw it directly from the underlying rule. Hold the reference frame still. | Labels, motion blur, grading or camera drift corrupt the demonstration. |
| A real, unrepeatable event | Establish a landmark in licensed footage. Show the action through its consequence. | A decorative crop, fake insert or simulated meter is mistaken for evidence. |
| A choice, cost or human reaction | Use original characters, a specific gesture or a point-of-view shot. | A presenter stands beside a diagram doing nothing. |
| An invisible or abstract relation | Invent a concrete analogy, then show where it stops matching reality. | The audience leaves believing the metaphor literally. |

## Give each shot a job

Put the previous focal point near the next one at a cut. Or deliberately shift it and use a clear cue to guide the eye. For a move, name the information gained on arrival. For a hold, name the change the viewer needs to notice. Keep one element stable when changing scale, speed or medium. Anticipate, move, contact, settle. Avoid starting the camera, subject, captions and effects together by habit.

Block the opening, proof and final consequence with real proportions. Render them at phone size. Squint. If the important part disappears, change contrast, placement, scale, lighting or the camera before adding detail. Compare two **different** solutions to a weak frame, e.g. a fixed frontal cutaway against a macro side view. Choose by legibility and emotional effect. Show the full action in context before a slow replay if context is needed.

Use motion based on the subject. A rigid linkage keeps its lengths. A rolling wheel turns by distance divided by radius. A person transfers weight before a step. Match contact, deformation, occlusion and sound. Model a continuous phase from time, including during invisible shots. Check a sequence in reverse sample order for hidden state.

## Material colours

For a painted scene that needs more than the shared palette roles, add an optional `"inks": {"wetSand": "#D58A50", "deepWater": "#096B80"}` to `style.json`. Use `STYLE.inks.wetSand` or `rgba(STYLE.inks.deepWater, .7)` inside the drawing function. `style-check` checks names and six-digit values. Keep the regular palette roles for captions, legends and highlights. Study the day and dusk inks in `videos/five-feet/` for an example.

## Project look

An example of a restrained starting point in `style.json`. Give each film its own design. The body and mono defaults are bundled.

```json
{
  "name": "sunprint",
  "palette": {"bg":"#122C46","ink":"#FFF1D3","subject":"#B4E1EE","accent":"#FFD166"},
  "fonts": {"display":"DM Sans","body":"DM Sans","mono":"IBM Plex Mono"},
  "captions": {"size":68,"weight":800,"maxW":690,"y":1320,"key":"accent","pop":0,"gap":0.1},
  "post": {"bloom":0,"scrim":0.1,"vignette":0.2,"dither":0.006},
  "transition": {"default":"cut","duration":0.3}
}
```

- `style-check` checks fonts and ranges. `fonts` lists bundled families. Set display, body and mono in `fonts`. `captions.font` accepts `disp`, `ui`, `mono` or a bundled name. Check glyph support for names and symbols. Choose caption `highlight` of `color`, `underline` or `box`. Set `animate:true` to bring back the phrase fade and scale. The default switches cleanly. `pop:0` keeps word baselines steady.
- On a 1080 × 1920 canvas, aim for x 70–1010 and y 270–1470. Below y 900 reserve x ≥ 912 for interface buttons. Check the actual two-line caption rectangle against the subject. These are working guides, not exact platform geometry. `still --safe`, `lint` and the phone previews complement each other.
- Image grade is applied to media. Film worlds have their own light and exposure. Bloom, vignette and caption scrim affect the composite. For pixel comparisons turn off anything that changes the values being tested and measure the final encoded frames.
- Use a hard cut when action carries across it. Use a transition when its geometry tells the story. A flash or a random choice from the shader list rarely helps.
- In `video.json`, `lead` sets the default seconds by which the picture precedes the beat's first word. New projects use 0.12. Older projects without a setting use 0.5. An entry such as `{"id":"reveal","lead":0,"mood":"build"}` in `chapters` cuts exactly on that beat. Use `sceneStart("reveal")` in code. Negative values delay the cut. Keep starts strictly increasing.

See [scene-api.md](scene-api.md) for the drawing APIs. Real media, lighting and characters each have separate optional references.
