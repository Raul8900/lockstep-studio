---
name: explainer-video
description: Create, revise, render or audit a narrated vertical explainer, educational Short or Reel using the Lockstep Studio repository. Covers original visual storytelling, animation, licensed evidence, synchronized voice, captions, sound and MP4 checks. Use for projects under videos/ and requests to turn a topic into a finished short.
---

# Direct a short the viewer can discover

Work from the repository root. Use `bin/lockstep` in Bash or `.\lockstep.cmd` in Windows PowerShell. Below, `lsv` means that executable, and `V` is a project slug or folder. Use the available model and tools. The workflow works solo.

**Fit the request.** For critique, a pitch, a script or a single fix, deliver that scope. For a finished film, take it through render and review. For a revision, inspect the existing cut, brief, media credits and scene before touching it. Preserve what the user likes. Work locally, respect their assets and permissions, and keep publishing separate. Defaults when unspecified are English, a general audience, and the shortest satisfying edit, typically 25–60 seconds. Honour the requested runtime.

## 1. Choose something worth showing

Read [story.md](reference/story.md) for a new film. Look for one specific change the viewer can witness, test or anticipate. Compare the nearest existing project. Imagine materially different openings, materials and ways to reveal the idea. Pick the one whose image earns attention before a title or explanation. Give the film one idea particular to this subject, such as a torn edge that doubles as a timeline or the sound of a machine becoming the score. Borrow no channel's identity. A dramatic claim must survive a quiet replay.

- Run `lsv doctor`, then `lsv new V "Title"`. See the root README for setup. The starter is empty. `templates/video/` is a runnable example with its own assets. Leave its content there.
- Research the mechanism, history or evidence. Link each spoken or visible claim to an appropriate source, user material or checkable derivation in `docs/sources.md`. Label material simplifications on screen where they could mislead. Never invent a meter, quote, trend or archival moment. Verify a source's identity and usage terms before including it.
- Fill `docs/creative_brief.md` with decisions that will change the cut. One shot-plan row per beat, in order. Each row gives the id, visible change and inference. Write for the viewer who has never seen your notes. A beat can contain several shots. Pick a look and sound together. Set `style.json` and, where useful, `video.json` chapters and music. See [shots.md](reference/shots.md).

## 2. Record a performance

Write `script.py` in takes. Read it aloud if possible. Cut the sentence that repeats the picture. Let the image lead an observation and let the voice explain a cause. Put a pause where the viewer needs to predict, search or compare. Try `lsv voice V list` and `lsv audition V beat_id am_michael af_bella` for contrasting takes of a difficult line in `out/auditions/`. Choose a complete ending, a visual return, or a natural spoken loop. A sentence fragment is rarely necessary.

```sh
lsv brief V
lsv style-check V
lsv voice V
lsv words V
lsv captions V --draft
lsv captions V
```

Check the printed beat durations against the request. Edit the draft phrases into units of meaning before the final caption check. Keep an amount with its unit. Re-record after changing the script. Update existing phrases deliberately. `--draft --force` overwrites them. Use `lsv check-voice V` with the optional recognition models. See [audio.md](reference/audio.md) for score, cue-only arrangements, mix and speech review.

## 3. Make the difficult moment first

Design the payoff and the opening as a pair. Prove the hardest motion in a small working scene. Try one meaningfully different staging if the point is hard to read. Save each test with `lsv shot V name 3s 6s --clean --fps 30`. Change the name and the scene between tests. Use `lsv compare V first second` with the two names. See [qa.md](reference/qa.md). A fixed camera often clarifies a comparison. Move it to change what we understand. Use 3D where perspective, light or inner workings matter, drawn motion where geometry or timing carries the idea, and licensed evidence where the real thing matters. You can combine them deliberately.

- Read [scene-api.md](reference/scene-api.md) for setup, then only the techniques needed. Use [look.md](reference/look.md) for 3D, [characters.md](reference/characters.md) when acting matters and [media.md](reference/media.md) for licensed material. Keep per-film helpers in `components.js`. One registered scene per beat, ordered files `scenes/s01_id.js`. Use simple blocking for unfinished beats while testing. Replace all placeholders before delivery.
- Derive poses, cuts, sound and review points from measured words, `sceneStart(id)`, beat boundaries and offsets. A continuous simulation may use its own time variable. Compute state from time and seeded inputs because frames render out of order. Register `reviewAt(time, "short label")` in setup at important reveals or fleeting contacts.
- Run `lsv meta V`, `lsv still V --safe 1s 3s` with relevant times, and `lsv lint V`. Open the frames. Check the smallest phone view as well as full size. Spend effort on the silhouette, material, contact and consequence before polishing background detail.

## 4. Edit from the playback

```sh
lsv draft V --clean
lsv draft V
```

The clean version isolates the action without sound or default captions. The other includes the premaster mix and captions. Open `out/clean.mp4`, `out/draft.mp4`, their `*-review.jpg` sheets and the `*-motion-*.jpg` strips. Use `--fps 30` for fast motion. Follow [qa.md](reference/qa.md). If playback is unavailable, inspect consecutive frames and timing data. State any sensory limits. Identify the weakest moment by time, change it and compare again. Do not report a review you could not perform.

## 5. Finish and hand over

Run `lsv build V`. A failed technical requirement means the film is unfinished. Fix it and rerun. Check the encoded file, `out/final-review.jpg`, phone previews and credit lines. Record the concrete changes, uncertainties and remaining limitations in `docs/report_notes.md`, then run `lsv report V`. Deliver the MP4, subtitles, source and credit records, and report. Distinguish measured properties from creative judgment. If the user wants channel experiments, consult [shorts.md](reference/shorts.md). No automated verdict predicts retention.
