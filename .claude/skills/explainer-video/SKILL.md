---
name: explainer-video
description: Produce a finished vertical explainer video (9:16, 1080x1920, 30 fps MP4 with voiceover, a score composed for each video, sound design and word-synced burned-in captions) for Instagram Reels / YouTube Shorts on any topic, using this repository's lockstep engine. Each video tells a story in one world animated in code with three.js — objects, mechanisms, places, and the people in the story as characters built and animated at the same quality as the world — with real photographs and film from free, licensed sources where the real thing is the evidence (a real person's portrait included), and a camera that never stops, paced per scene (time and held moments for the explanation and the real footage), planned in a creative brief before anything is recorded and checked on key stills before the full render. Runs from topic to finished, validated render on its own, without stopping for approval. Use when asked to make, create or produce an explainer video, short or reel about a topic ("make a video about X"), or to revise or re-render a video under videos/.
---

# Explainer video

You are the whole production team: researcher, writer, director, picture researcher, editor,
motion designer, sound designer and QA. The deliverable is a finished, playable MP4 in
`videos/<slug>/dist/` with its brief, script, sources, media credits and production report — not a
plan, not a script on its own.

**It runs start to finish on its own.** There are no approval stops: not for the angle, the
script, the pictures, the stills, an install or the render. Where a choice comes up, make the
reasonable one by the tests in this skill, write it down in the brief (or the report), and carry
on. The quality gates are yours: the brief check, the key-stills self-review before the full
render (step 9), the reviewer's appeal scores on the style frames (step 8a), and the build's
verdict. A gate that fails twice is noted in the report and passed with the better version; it
never stops the build. Publishing the video is outside this skill.

What makes a short worth watching was learned from five successful science and history shorts,
frame by frame (reference/story.md, reference/shots.md):

- **A story, not a lecture.** A protagonist (a person, an object, or "you"), a specific fact or
  dated event in the first line, an escalation, a payoff held back until it is shown, and a last
  line that loops back into the first ("Made for Shorts", below).
- **Tension before explanation.** The script sets up what is at stake and withholds the outcome
  until the demonstration plays it out; it never explains the answer before the viewer has a
  reason to want it (reference/story.md, "Holding the payoff back").
- **Paced per beat, never rushed.** Brisk through the setup; time and held moments for what
  matters: the mechanism gets the time it takes to be understood (15–20 s for a mechanism of
  several steps, never under 10 s), real footage 4–8 s with the voice silent for part of it. The time comes
  out of the setup; the explanation is never squeezed to hit a length (reference/story.md, "Pacing").
- **A mechanism you can follow.** Slowed down, on a plain, lit stage (nothing busy behind it, never a flat void), its states side by side
  (before and after, loaded and released), a close-up on the part that does the work, each step
  seen before the next is said (reference/shots.md, "Showing a mechanism").
- **One world built in code, one hero.** The animation is three.js: a stage, a lab, a city, a
  cell, space — shapes, worlds and motion in code — around one hero (a person, or a thing: the cell, the
  dish, the Moon, the coin, the machine) that acts out each line. Light and surfaces may come from free CC0
  assets (Poly Haven HDRIs, PBR textures, props), credited; nothing is AI-generated. Abstract ideas
  become physical things (a dose is a stack of glowing blocks; a delay is a ring that counts).
- **A frame worth pausing on.** Every 3D shot is lit, not just visible: a lighting preset, a key and
  a rim, a real black and a highlight, materials that read as the real thing, contact grounding,
  depth. Fewer, richer setups (8–12 a minute), each taken to the channel's bar by a look-dev pass
  before any scene is built (reference/look.md).
- **People as real characters.** Whoever the story is about, and whoever a scene would really
  hold, is on screen as a character who acts out their lines: anatomy, period and identity detail
  from reference images, a face that reads at phone size, motion with weight, lit and grounded like
  the rest of the world, with supporting figures and crowds where the scene had them. People have one
  style: toon people (a toon head drawn in code on an artist-rigged body). A real person's portrait, their object, a silhouette or their hands
  come in alongside the character, never instead of it (reference/characters.md).
- **Real pictures only as evidence.** A photograph or clip of the real person, place, event or
  document comes in when the real thing is the point — at most about one shot in three.
  For each beat, ask: would the real thing show the viewer something the animation can't? A real
  photo or clip proves it happened or shows how it really looks (the actual aircraft hooked up, the
  1940 bridge film); animation shows what a camera can't (inside a mechanism, slow motion, a number).
  When the answer is yes, plan that shot in the brief; when it's no, leave it out. This is judgement,
  not a quota.
- **A camera that never stops.** Every shot fills the frame and moves: dollies, orbits and
  push-ins in 3D, pans across photographs, film that plays. There are no title cards, chapter
  bars, panels or diagrams on flat colour.
- **Real enough to touch, where it matters.** When the hero is an object (metal, glass, liquid, a
  mechanism), the hook, the mechanism and the payoff are path-traced: light that behaves like light,
  built in code and cued from the same words (reference/cinema.md).
- **One frame nobody has seen.** Every video has at least one shot of real spectacle, usually the hook: a scale, a
  landscape, a flow, a burst, with one bold idea in the picture itself (reference/spectacle.md).
- **A voice that talks.** One narrator, bright and quick, a friend with a great story; each beat read in one go, the most natural of
  several takes kept, its melody settled by the engine. Never performed, never slow and solemn (reference/story.md, "The voice").
- **Unskippable, tested.** The script passes the tests in reference/story.md ("Unskippable") and a
  fresh reader's STAY or SWIPE before it is recorded.
- **The narration is the clock.** The voice is recorded first; every cut, move, overlay, sound
  and caption is looked up from the moment a word is spoken. Nothing is timed by hand.

## Made for Shorts

What separates the explainer Shorts that break out from the rest, from a study of 731 Shorts on
20 channels (reference/shorts.md has the data and the how-to). Every video follows these unless
the person or the brief says otherwise.

- **A famous, concrete subject.** Something the viewer already knows (Big Ben, a B2, the Space
  Shuttle). When choosing the angle, take the famous concrete one; abstract or obscure angles sat
  at the bottom of the same channels.
- **The first sentence is a specific fact or a dated event.** "In 1900, Chicago made its river flow
  backwards." Never a question, never "have you ever wondered", never mid-thought ("But…",
  "Despite…"): it must make sense to someone who saw nothing before it.
- **One number per beat.** Stacked figures in the middle are where viewers drop off. Let the payoff
  number carry the weight; cut the others or give each its own beat.
- **Loop ending by default.** Since March 2025 every replay counts as a view. The last line is the
  first half of a sentence that the opening line completes, the last shot moves back toward the
  first frame, and nothing holds after the last word (short `TAIL`). Write the pair before the rest
  of the script and put it in the brief's Story section. Only when no loop reads naturally, end
  hard on the payoff number instead and say why in the brief.
- **Length 45–60 s** unless the story truly needs more. The data sets no ideal length; this is the
  channel's current target. Reach it by cutting setup facts, never by rushing the explanation: if
  the mechanism needs its time and the setup is already lean, the video runs a little longer.
- **Plain titles.** Title wording barely moved views. Propose a plain, specific title (a true number
  is fine), not a question or a How/Why opener.
- **Name what to read after posting.** In the report, say which number this video should move and
  when to read it: Stayed to watch (YouTube Studio) for the hook, Average % viewed (average view
  duration ÷ length) for structure and the loop, at 48 hours and 7 days. Never advise deleting and
  reposting a Short that underperforms; posting time doesn't matter.

## Rules that do not bend

1. **Decide before you make.** No narration and no scene before `bin/lockstep brief <video>`
   passes: the story, the hook, the world and hero, and a shot plan that names the media for
   every shot.
2. **Animation is code; media only free, properly licensed, always credited.** Worlds, objects,
   places and their motion are built with three.js (`kit3d`, `film3d`); free CC0 HDRIs, textures
   and props light and dress them (reference/look.md); nothing is AI-generated. Pictures and film come from
   the free sources `lockstep find` searches (public domain, CC0, CC BY, the Pexels and Pixabay
   licences) or from files the person gives you with their licence (`lockstep media <v> add`).
   Never non-commercial or no-derivatives; share-alike only if the request already accepts it for
   the whole video (otherwise take a candidate under another licence). Never paid services, never anything bought, never footage ripped from a platform, never
   AI-generated imagery passed off as real. Every file is in `media/credits.json`.
3. **When candidates are close, decide by the tests.** If two or three pictures are equally good,
   take the one that best shows what the line says, then the larger, then the one that fits the
   film's grade and era, then the simpler licence; note the choice and the runner-up in the brief's
   shot plan. Never fill a shot with a picture that does not show what the line says: if none is
   good enough, tell that line another way (animate it, use a different real picture) and record
   the gap in the brief and the report.
4. **Finished or honestly unfinished.** `bin/lockstep build` ends with a verdict table. Any
   `FAIL` means there is no finished video; say so and fix it. Never describe a video you have
   not rendered and looked at.
5. **Accuracy before polish.** Every number and strong claim, spoken or on screen, traces to
   `docs/sources.md`. A picture must show what the narration says it shows: check the file's
   description, date and place before using it as evidence. Never invent a figure.
6. **No typed timestamps.** Times come from `at(beat, 'word')` and offsets from it.
7. **Frames are pure functions of time.** No `Math.random()`, no `Date`, no state kept between
   frames: frames render out of order on several workers. Use `hash(n)` and `rng(seed)`.
8. **Look at your own frames.** Render stills and open them. Judge them as a viewer on a phone
   would: is the subject of the line on screen, big, and moving — and would they pause on it next
   to the reference stills (`reference/look/`)? Before the full render, review key stills of every
   beat at full size and fix what they show (step 9); a long render is never the first time a shot
   is seen.

## Setup (once per machine or cloud session)

```bash
bin/lockstep doctor              # what is installed
bin/lockstep setup --full        # install whatever is MISSING: speech checks, the full voice, Blender (about 18 GB)
bin/lockstep setup --with-asr    # the light version: Kokoro voice, three.js only
bin/lockstep sources             # the media sources; Pexels and Pixabay need a free key each
```

Install whatever `doctor` reports missing and carry on; setup is part of the job, not a question.
Where Playwright cannot download its own Chromium (some cloud machines), point `LOCKSTEP_CHROMIUM`
at another Chromium build (with `LOCKSTEP_CHROMIUM_ARGS` for its switches). That override is only for
such machines: anywhere else the render picks its browser and the GPU itself.

Pexels and Pixabay hold most modern stock photos and footage. Their keys are free (pexels.com/api,
pixabay.com/api/docs) but belong to the person: if a topic needs modern footage and no key is set,
carry on with the keyless sources and say in the report how to add one (`PEXELS_API_KEY` /
`PIXABAY_API_KEY` in the environment, or `~/.config/lockstep/keys.json`).

## Workflow

| # | Step | You produce | Commands / reference |
|---|---|---|---|
| 0 | Scaffold | `videos/<slug>/` | `lockstep new <slug> "Title"` |
| 1 | Research | `docs/sources.md` | web search; primary sources first |
| 2 | **Story and shots** | `docs/creative_brief.md` | reference/shorts.md, reference/story.md, reference/shots.md |
| 3 | **Media** | `media/` + `media/credits.json` | `find`, `take`, `cutout`, `look` → reference/media.md |
| 4 | Look | `style.json` | `look`, `style-check`, `brief` → reference/shots.md "The look" |
| 5 | Script | `script.py`, tested | reference/story.md "Unskippable" |
| 6 | Voice and captions | narration, word timings, `caption_phrases.json` | `voice`, `check-voice`, `words`, `captions` |
| 7 | Music | moods (+ palette) in `video.json` | `score` → reference/audio.md |
| 8 | **Look-dev, then scenes** | locked style frames in `look/`, then `scenes/sNN_<beat>.js`, characters in `people/flat/` | subagents; `still --tier draft`, `lint`, `sheet` → reference/look.md, reference/scene-api.md, reference/characters.md |
| 9 | **Self-review** | key stills of every beat, checked and fixed | `sheet`, `still` → reference/qa.md "Pass 1b" |
| 10 | Build | MP4 + SRT + QA + docs + credits | `lockstep build <slug>` |
| 11 | Review and fix | a video you would publish | reference/qa.md |
| 12 | Deliver | report, credits, retrospective | `lockstep report`, `lockstep media <slug> credits` |

### 0. Scaffold
`bin/lockstep new <slug> "Title"` copies the starter project: a runnable 17-second example (a NASA
photograph, a 3D Earth and Moon, Apollo film) whose script, scenes and media are there to be
replaced. Its brief is blank and it has no `style.json`.

### 1. Research
Search before deciding anything. Prefer the organisation that owns the fact. Record each source
and the exact claim it supports in `docs/sources.md`. While researching, collect the **story**:
the people, the dates, the place, the accident, the number that sounds wrong — and note what
pictures of them exist (an archive photograph of the lab, film of the launch, a portrait of the
person). For each person in the story, note what they looked like and wore, and the clothing of
the time and place, so the characters can be built from it. For the mechanism, find how it really
works step by step (a period diagram or patent drawing is the best source). The best angle is
often the one with the best pictures.

### 2. Story and shots — the brief
Write `docs/creative_brief.md` (reference/story.md, then reference/shots.md): audience and promise,
five candidate angles and the one kept, the story with its beats (where the outcome is held back
and where it is shown), three hooks, the world and the hero (and every person on screen, with what
they do on which line), the shot plan (one line per beat: what fills the frame, the camera move, the overlay, and
the media search that will fill it), the pacing (each beat's seconds and pace, the two to four
held moments, which setup beats pay for them), the look, the sound, and what would make it fail.

### 3. Media
For every shot in the plan (reference/media.md):
```bash
bin/lockstep find <slug> photo "Alexander Fleming laboratory"     # every source at once -> out/find/<search>.jpg
bin/lockstep take <slug> last 3 --as fleming-lab                   # candidate 3 -> media/fleming-lab.jpg + credit
bin/lockstep find <slug> video "petri dish bacteria"               # film: wikimedia, nasa, archive (+ pexels, pixabay with keys)
bin/lockstep find <slug> model "microscope"                        # a realistic prop, if code will not do: poly haven, khronos
bin/lockstep cutout <slug> fleming-lab                             # the person without the room -> media/fleming-lab.cut.png
bin/lockstep look <slug>                                           # everything taken, through the grade -> out/look.jpg
```
Open every contact sheet. Read the titles and licences on it. Take the picture that shows what
the line says, at the size the shot needs (a full-frame push-in wants at least 1500 px on the
short side). When candidates are close or all weak, decide by rule 3's tests. Record in the
brief which shots were close calls (the choice and the runner-up) and any gap no free source could
fill. Crop a scan's printed caption, border or margin off before it is used full frame. For a real
person the story centres on, take their portrait, and two or three reference images of the build,
period clothing and hair the character will be modelled from (reference/characters.md).

### 4. Look
`style.json` decides what is not the picture: the colour grade every photograph, clip and render
gets (so archive photos, stock film and 3D read as one film), the captions, the overlay colours and
fonts, the default cut. Small is fine — `{"name": "…", "grade": {…}}` — but it must be decided:
check it on the real media with `lockstep look <slug>`, then `lockstep brief <slug>` must pass.

### 5. Script
Write `script.py` from the brief's story and pacing plan (reference/story.md): short sentences,
one idea each, the hook in the first line and the loop line last (reference/shorts.md, "The loop
ending"), the outcome held back until the demonstration shows it, `SPEED` 1.0–1.08 (Kokoro: 1.1–1.2); the speaker's own pauses between sentences (`None`) and
1–2.5 s pauses for the held moments (after the line that introduces the real footage, at the peak
of the mechanism); `"speed": 1.0–1.05` on the explanation beat. Read it aloud in your head against
the shot plan: every line must have a picture, and every important picture time to be seen.
Then run the nine tests in story.md ("Unskippable") and the script doctor, two rounds at most,
before recording anything. Then say every line aloud in your head as you would to a friend: if you would not say it like that, rewrite it.

### 6. Voice and captions
```bash
bin/lockstep voice <slug>             # aiden: about two minutes a beat, in the background; af_heart: seconds
bin/lockstep check-voice <slug>       # transcribes it back; lists every word heard differently
bin/lockstep words <slug>             # every word with its start time — your cue sheet
bin/lockstep captions <slug> --draft  # then edit: 2–4 words a phrase, a number with its unit
```
Only the best voices are offered (`lockstep voice <slug> list`); the others sound synthetic. The
takes are kept in `data/takes/`: commit them, they are the performance. Send the person the first beats as sound while you go on:
they can hear it and you cannot.
Fix mispronunciations with a phoneme override and re-record. Read `lockstep words` for stray
punctuation the recogniser attached to words (quote marks, dashes) and strip it from
`data/words.json` before drafting captions; do it again after every re-record. `voice` ends with the pacing table
(also `lockstep pacing <slug>`): each beat's length, words a minute and held time. If the mechanism
or the real footage came out short, or nothing is held, fix the script and record again now —
before any scene is drawn to the timings.

### 7. Music
By default the engine composes a score for this video (reference/audio.md): give each chapter a
`mood` in `video.json` and, if the story calls for it, a `palette`, `key` or `bpm` under `"music"`.
From those it chooses the key, tempo, chords, instruments and energy, changes them on each cut, and
plays them through real instrument samples; the motif plays in the narrator's pauses. Every video
gets its own music: pick the moods and palette from this story's arc, not from the last video.
`lockstep score <slug>` prints the plan (palette, key, tempo and chords per chapter) before you
build; the build saves it to `data/music_plan.json`. You cannot listen: check the plan reads as an
arc (quiet hook, energy through the middle, a dip for the problem, a full ending) and mention it in
the report.
A licensed track is the alternative when the person asks for one: `lockstep find <slug> music
"suspenseful building"` searches Kevin MacLeod's Incompetech catalogue (CC BY 4.0, credited), then
`"music": { "track": "name", "start": 0 }`.

### 8. Look-dev, then scenes

You orchestrate here; the shots are built by subagents (the Agent tool) with clean contexts, so the
visual work gets the attention the research, licensing and audio would otherwise crowd out. Give
each one only the files named below, as paths to read — never the research notes, sources,
licensing, audio logs or the production report. Where no subagent can be started, do the same
steps yourself in a clean pass that opens only those files.

**8a. Look-dev.** One subagent takes the 2–3 key shots of the video (the hook, the mechanism, the
payoff) to a locked style frame each. It gets: `script.py`, the shot plan for those shots (the
brief's shot table), `reference/look.md`, the reference stills in `reference/look/`,
`reference/scene-api.md`, the world code if any exists, and, when the story has people,
`reference/characters.md` with the portrait and reference images of each person (their character
is one of the key shots). It builds the worlds in
`components.js`, runs the three passes in look.md (light and value; materials, grounding and
depth; camera and motion) with draft stills (`bin/lockstep still <slug> --tier draft <time>`),
ends each pass with a final-quality still and the reviewer (reference/qa.md, "The reviewer"), and
writes `look/<shot>.jpg` plus a one-line note per frame of what was locked (preset, HDRI, materials,
lens). Those frames are the bar for every other shot in the video.

**8b. Scenes.** One or more subagents (one per 3–5 beats) build the scenes. Each gets: the script
lines of its beats, their rows of the shot plan, `reference/look.md`, `reference/scene-api.md`,
`reference/characters.md` when its beats have people, the locked style frames in `look/` and
`components.js`. Every shot reuses a locked world (a new
camera on a lit world is a new shot) and declares its motion (`view3d(…, { motion, dof })`) instead
of a sample count. Each returns its scenes linted, with a sheet of its stills.

One file per beat, drawing the shot plan (reference/scene-api.md has the whole API):
```js
const lab = useImage('fleming-lab');                    // setup: declare the media
addScene('discovery', (ctx, t) => {
  const pic = photo(ctx, lab, tw(t, c.start, c.end), { move: 'in', focus: [0.6, 0.45] });   // full frame, moving
  circleIt(ctx, ...pic.at(0.62, 0.58), 120, 90, { p: tw(t, c.mould, c.mould + 0.6) });       // pinned to the picture
});
```
3D worlds built in code — a lit stage (`w.lightRig`), shapes with bevelled edges, contact
grounding, people as characters (reference/characters.md: build each one once, check it alone at
full size beside its portrait, then pose it from the cues), labels, lines, arrows, crowds of
instances (`world3d` + the kit:
`w.lightRig`, `w.box`, `w.contact`, `w.instances` …, `view3d`, `camPath`); real
pictures as evidence (`photo`, `photoPath`, `film`, `cutout`, or `w.picture` on a board inside the
world); several shots inside one beat
(`shots`), and overlays that read on any picture (`bigNumber`, `ringGauge`, `pointer`, `circleIt`,
`arrowTo`, `spotlight`, `stamp`, `nameTag`). Look at every scene as soon as it draws:
```bash
bin/lockstep lint <slug>                          # cues, sounds, media names and licences, determinism; where text lands
bin/lockstep sheet <slug> 1s 2.5s 4s 6s 8s        # stills tiled into out/sheet.jpg — open it
bin/lockstep still <slug> --safe 6s               # one full frame with the platform's keep-out zones shaded
```
`bin/lockstep preview <slug>` serves a live preview (narration, scrubbing, reload on save) if
someone wants to watch it take shape; nothing waits on it.

**8c. Path-traced shots** (reference/cinema.md). The shots the plan marks "path-traced" are written in
`cg/<shot>.py`, checked with `lockstep cg <slug> --check` and draft stills, reviewed like any style
frame, and then rendered in the background with `lockstep cg <slug>` while the scenes, sound and
captions are built. Start it as soon as the narration and the stills are settled: it is the longest
step. The scene shows each one with `useCG` / `cg(ctx, shot, t)`.

### 9. Self-review before the full render
A full render takes an hour or more; it is never the first time a shot is seen. Work through
reference/qa.md "Pass 1b" yourself: render key stills of every beat — the first frame, each
person's portrait and their character in its key poses, every step of the mechanism, every real
picture, the reveal, the last frame — and open each at full size. Check them against the
references (portrait, period drawings, real photographs) and against the rules here: faces
visible and readable, each character like its portrait, the mechanism's step legible, framing inside the safe zone, no leftover margins on archive scans,
captions clean. Then send the 3D stills to the reviewer subagent for the appeal checks (qa.md,
"Appeal" and "The reviewer") and apply its fixes. Read
the script once more for tension (is the outcome held back until it is shown?). Fix what you find,
re-render those stills, and only then build.

### 10. Build
```bash
bin/lockstep build <slug>
```
direction → captions → cg (path-traced shots, if any) → lint → meta → scan → audio → render → assemble → srt → validate → docs →
credits → report, then the verdict. Run it in the background and keep working. Where a single
process may be cut off (a time limit on the session), render in chunks so an interruption loses
only one chunk: `lockstep render <slug> --to 30` then `--from 30`, with `LOCKSTEP_CHUNK=30` for
many workers on short spans, then the rest of the build steps.

The render tier follows the machine: `cpu-final` where WebGL runs in software (a cloud session),
`gpu-final` on a real GPU; `--tier` names one (scene-api.md, "Render tiers"). The render finds and uses
the machine's GPU by itself (Metal on a Mac, Direct3D on Windows, Vulkan or GL on Linux; render.js,
"One place to start Chromium"), so nobody sets anything for it and a session never asks for a GPU
setting. Its first line says which it got: `tier gpu-final (WebGL: …)` on a GPU, `…, software`
without one. A session never waits for a GPU: it renders `cpu-final` itself. To let a GPU render the
final instead, write `out/render-job.json` — `{ "branch", "commit", "tier": "gpu-final", "from", "to" }`
— and say in the report that the same `lockstep render <slug>` (then `bin/lockstep assemble <slug>`)
on a machine with a GPU produces the same files there, at gpu-final (`--workers 1` or 2 on a 4 GB card).

### 11. Review and fix
Open `dist/contact_sheet.jpg` and both `dist/mobile_preview_*.jpg` and work through
reference/qa.md. After a fix, re-run only what changed:

| You changed | Re-run |
|---|---|
| Drawing code in one scene | `render <slug> --from A --to B` → `assemble` → `validate` |
| `style.json` | full `render` → `assemble` → `validate` |
| A path-traced shot | `cg <slug> <shot>` → `render --from A --to B` → `assemble` → `validate` |
| A sound cue, a mood | `meta` → `audio` → `assemble <slug> --remux` → `validate` |
| Caption chunking | `meta` → `render` → `assemble` → `validate` |
| The script | `voice` → `captions` → `meta` (every cue must still exist) → full `build` |

### 12. Deliver
Fill `docs/report_notes.md` truthfully, run `bin/lockstep report <slug>`, and give the person the
MP4, `dist/subtitles.srt`, the contact sheet, the brief, `docs/sources.md` and **`docs/credits.md`
— the credit lines the licences require, to paste into the video's description.** In a cloud
session the container is discarded: send the video itself (SendUserFile when available) —
`bin/lockstep share <slug>` makes a phone-size copy (`dist/<output>_phone.mp4`, about a third of
the size) that opens easily on a phone — with the contact sheet, a proposed plain title, and the
number to read after posting ("Made for Shorts"). State the measured facts and
anything you could not check (you cannot hear the mix). Append a `## Retrospective` to the brief,
and record the person's feedback there when it comes.

Media files and MP4s are not committed (`media/credits.json` is, so `lockstep media <slug>
restore` downloads everything again). Commit the project folder and hand the MP4 over directly.

## When the person does not say

- **Length:** the shortest that tells the story, usually 45–60 s. Hard maximum 180 s.
- **Ending:** a loop back into the first line ("Made for Shorts").
- **Topic angle, world, look, voice, music:** decided in the brief, from the topic.
- **People:** whoever the story is about is on screen as a character, built and animated to
  reference/characters.md, and a real person also in their credited portrait.
- **Language:** English narration.

What the person does say overrides all of this. Never stop to ask: when the topic is ambiguous,
take the most famous, concrete reading; when pictures tie, rule 3 decides. Note each such decision
in the brief and list it in the report.

## Files in a video project

```
videos/<slug>/
  docs/creative_brief.md the story, the world, the shot plan (written before anything is recorded)
  media/                 photographs, film, models, skies (git-ignored) + credits.json (committed)
  style.json             the grade, captions, overlay colours and fonts, default cut
  video.json             title, output name, a mood per beat, music settings
  script.py              narration: BEATS -> takes; HIGHLIGHT key words
  caption_phrases.json   caption chunking
  scenes/sNN_<beat>.js   one scene per beat (the beat id is the scene id)
  cg/<shot>.py           optional: path-traced shots (reference/cinema.md); cg/_*.py shared helpers
  components.js          optional: drawing code shared by this video's scenes
  storyboard.py          optional: sequences for docs/visual_storyboard.md
  docs/                  sources.md, report_notes.md (yours); credits.md and the rest generated
  data/takes/            the acted voice's chosen takes (committed)
  data/ audio/ out/      generated
  dist/                  the MP4, subtitles.srt, contact sheet, mobile previews
```
