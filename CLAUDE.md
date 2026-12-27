# lockstep-studio

A pipeline that turns a topic into a finished vertical short (1080 × 1920, 30 fps, voiceover,
a score composed for each video, synthesised sound design, word-synced captions): a story animated in code with
three.js (objects, mechanisms and places built in code, lit from presets, dressed with free CC0
HDRIs, textures and props; the people in the story as characters in one style, toon
people (a toon head drawn in code on an artist-rigged body), modelled from their portraits; nothing AI-generated), with real photographs and film from free,
licensed sources only as evidence (a real person's portrait included).
The narration is recorded first and every cut, camera move, overlay, sound and caption is timed
from its measured word timings. Shots that must look real (metal, glass, liquid, a mechanism) are
path-traced with Blender Cycles, built in code like the rest; one narrator with a bright, quick, natural voice, a friend with a great story, never performed.

**The goal of every video:** a stranger scrolling stops at the first frame, stays to the last line,
and tells someone one thing from it. When a rule and that goal disagree, say so in the brief and
serve the goal.

## When asked to make or change a video

Use the `explainer-video` skill (`.claude/skills/explainer-video/SKILL.md`). It holds the
workflow, how to write and pace the story (reference/story.md), what fills the frame
(reference/shots.md), how to find and credit media (reference/media.md), the scene API and the QA
checklist. Do not improvise a different pipeline.

Every video is planned before anything is recorded: its story, hook, world, hero, a shot plan
naming the media for every shot, and its pacing are written in `docs/creative_brief.md`, and its
grade and captions in `style.json` (`bin/lockstep brief` must pass; `voice` and `build` enforce it).

Pacing is decided per beat, never one speed for the whole video: brisk through the setup; the
explanation and the real footage get time and held moments (the voice silent while the picture
plays), paid for by a shorter setup, not by a longer video. `bin/lockstep pacing <slug>` measures
it; `lint` warns when real footage is rushed.

Three rules for raising quality without going in circles:

- **Fresh eyes judge.** Whoever made a script, a still or a video does not grade it: a subagent with a
  clean context does (the script doctor, the reviewer and the viewer's test in the skill). Two
  rounds at most on any one thing.
- **A new version replaces the old only if it wins** a side-by-side comparison. A tie keeps the old.
- **Check what the change could break, not everything.** A sound does not need a render; a caption does
  not need the selftest. The full `build` runs once, at the end.

Media rules: only free, properly licensed media (public domain, CC0, CC BY, the Pexels and Pixabay
licences; never NC or ND; share-alike only if the person accepts it), every file credited in
`media/credits.json`; no paid services, nothing bought, nothing ripped from a platform. Music is the
engine's composed score by default (written per video from the chapters' moods and played through
the GeneralUser GS sample bank; reference/audio.md), or a licensed track (Incompetech, Kevin
MacLeod, CC BY 4.0, credited) when asked for. When
two candidates are equally right or none is good enough, decide by the skill's tests (rule 3) and
note the choice in the brief.

The skill runs from topic to a finished, validated render without stopping for approval: it makes
each choice itself, reviews its own key stills before the full render, and reports its decisions.

## Layout

- `bin/lockstep` — the only entry point. `bin/lockstep help` lists the commands.
- `engine/` — shared by every video: renderer (`render.js`, `anim/js/`: `media.js` pictures and
  film, `world3d.js` three.js worlds, `kit3d.js` things built in code, `overlays.js`, `text.js`,
  `gl.js`), path-traced shots (`blender/`: `stage.py` what a shot is built with, `fields.py` landscapes, flows,
  sprays, crowds and skies, `run.py` the render; `sim/film.py` the flow on a soap film), media sourcing (`media.py`), voice (`tts/`: `actor.py` the acted voices, `align.py` word
  timing, `synth.py`), pacing (`pacing.py`), score, sounds and mix (`audio/`), encode (`assemble.py`), QA (`lint.py`, `validate.py`, `summary.py`), documents.
- `templates/video/` — what `bin/lockstep new` copies: a runnable 17-second example with its media
  (a NASA photograph, a 3D Earth and Moon, Apollo film with a held moment); its brief and style are
  replaced by `templates/creative_brief.md` and nothing, so each video decides its own.
- `assets/` — open-licence fonts and icons the renderer loads directly.
- `videos/<slug>/` — one folder per video. `videos/tacoma-narrows/` is the reference production:
  animated in code, the real film as evidence, a licensed track; its brief's Pacing section records
  what its review asked to change. `videos/penicillin-accident/` is an earlier, photo-led one.
  `videos/bubble-storm/` is the reference for the picture: simulation, spectacle, one bold idea (reference/spectacle.md).
- `scripts/setup.sh` — installs Python packages, the voice model, fonts; `scripts/selftest.sh`
  builds the template end to end.

## Requests

`PROMPTING.md` is the template for asking for a video. A request runs to the finished render;
feedback comes after it, as a revision.

## Branches

`foundation-v8` is the production branch: the current engine and skill, and the branch new videos
are made from (it builds on `foundation-v6`; `foundation-v7` was a side branch and is not in it). Start work on a new branch from
`origin/foundation-v8` (one per video or engine change) and merge it back into `foundation-v8`
through a pull request. `develop` holds the earlier
engine and `main` is legacy: do not commit or push to either.

## Conventions

- First thing in a new session: `bin/lockstep doctor`; run `bin/lockstep setup --full` if
  anything is missing (`--with-asr` is the light version: quick voice, no path tracing). In a fresh clone, `bin/lockstep media <slug> restore` downloads a video's
  media again from its credits, and `bin/lockstep voice <slug>` rebuilds its narration before any rebuild (an acted voice from its
  committed takes in `data/takes/`; Kokoro by recording the same audio again).
- Long steps run in the background: a full `build` of a minute of 3D takes 15–20 minutes, `lint`
  a few minutes, path-traced frames (`cg`) hours on a CPU; `cg` and `render` resume where they stopped. Keep working meanwhile.
- The container is discarded after the session: give the person the finished MP4 itself (a
  phone-size copy with SendUserFile when available), with `docs/credits.md`.
- Topic-specific drawing code goes in `videos/<slug>/components.js`, the scene files or `cg/`, and a
  topic-specific look in `videos/<slug>/style.json`, not in `engine/`. Change the engine only for
  something every video should get.
- Overlays use colour roles (`COL.subject`, `COL.accent`, `COL.data`, `COL.alert`, `COL.good`,
  `COL.ink`), never hex values; the style decides the colours.
- Generated folders (`out/`, `audio/`, `models/`), media files and MP4s are git-ignored. Commit a
  video's sources, `media/credits.json`, `data/`, `docs/` and the small files in `dist/`.
- Engine scripts take the video folder (or its name under `videos/`) as their first argument and
  never write outside it.
- After changing engine code: `scripts/selftest.sh` must pass.
