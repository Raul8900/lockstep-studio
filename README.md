# Lockstep Studio

Direct and render an original narrated short in a local repository. The output is a 1080 × 1920 H.264/AAC MP4 at 30 fps, with synchronized captions, an SRT file and review material. Draw in Canvas, three.js or a fragment shader, combine licensed media and time the action to the recorded voice. The essential creative choice is what the viewer gets to discover.

## Use with an agent

Open this checkout in a coding agent that can edit files and run commands. Give it [the production skill](.claude/skills/explainer-video/SKILL.md). [AGENTS.md](AGENTS.md), [CLAUDE.md](CLAUDE.md) and the [repository skill entry](.agents/skills/explainer-video/SKILL.md) all lead there. Hosts without automatic discovery can follow a direct request.

> Read `.claude/skills/explainer-video/SKILL.md` and make an original short for someone who has never thought about how a zipper works. Give me a moment I can pause and check. Choose the visual treatment. Build and review the film and give me the files.

The agent writes the project and directs the edit. The CLI synthesizes narration, renders the scene code, mixes audio and checks the results. This repository needs no particular language model or orchestration service. See [prompt examples](PROMPTING.md) for narrower requests and revision work.

## Try a finished example

| Project | What to study | Check after building |
|---|---|---|
| [The Wheel That Isn't There](videos/pearl-organ/) | Eight straight paths become a rolling ring. A shared phase drives the light, the beads and the melody. | `node videos/pearl-organ/verify_motion.js` |
| [Five Feet at a Time](videos/five-feet/) | A coastal print, a hydraulic close-up and an archival photograph tell one event at different scales. | `python videos/five-feet/verify_step.py` |
| [Which Moon Is Brighter?](videos/moonpress/) | The viewer makes a prediction and tests it in the same frame. | `python videos/moonpress/verify_gray.py` |

The first and third examples need no outside media. For `five-feet` run `media five-feet restore` once to fetch the [National Park Service photograph](https://npgallery.nps.gov/AssetDetail/DAC4B209-1DD8-B71B-0B8AACD1FFE5E12D) if absent. Other historical projects have their own credits and availability. The proof checks apply to these specific demonstrations.

### Windows PowerShell

Run from the repository root. The launcher uses Git Bash from a standard Git for Windows installation.

```powershell
.\lockstep.cmd doctor
.\lockstep.cmd voice pearl-organ
.\lockstep.cmd draft pearl-organ --clean
.\lockstep.cmd draft pearl-organ --fps 15
.\lockstep.cmd build pearl-organ --preset medium --crf 15
```

### Bash

```sh
bin/lockstep doctor
bin/lockstep voice pearl-organ
bin/lockstep draft pearl-organ --clean
bin/lockstep draft pearl-organ --fps 15
bin/lockstep build pearl-organ --preset medium --crf 15
```

Open `videos/pearl-organ/dist/pearl_organ.mp4`. Look in `out/` for both drafts, the review sheets, and strips around each reveal. Use `bin/lockstep help` or `.\lockstep.cmd help` for all commands.

## Setup for a new machine

1. Install Python 3.10 or later, Node 18 or later, FFmpeg with ffprobe, Bash and curl. Use a Python virtual environment. On Windows, make sure `python` points at that environment.
2. From the repository root run `npm install --no-save playwright` and `npx playwright install chromium`. An existing compatible installation can be used. The renderer probes for GPU acceleration and supports software WebGL.
3. Run `bin/lockstep setup --with-asr` or `.\lockstep.cmd setup --with-asr`. This installs Python dependencies and downloads the voice files, a sound bank and optional recognition models. Omit `--with-asr` if necessary. Check each missing item from `doctor`. The display, body and mono fonts are bundled.
4. Run `selftest` through the launcher to build the bundled Moon short, check the encoded file and run strict lint. Use `selftest --keep` to inspect the temporary project.

Speech synthesis uses the English voices installed in the Kokoro pack. `voice V list` lists them. `audition V beat_id am_michael af_bella` records one take per candidate under `out/auditions/` without changing production files. Use a voice that suits the story. Optional transcription uses Whisper and Zipformer. FluidSynth with the sound bank enables the instrumental score. Install the CLI on PATH, set `LOCKSTEP_FLUIDSYNTH` to the executable, or put a portable build with its libraries in `models/fluidsynth/bin/`. Set `LOCKSTEP_SOUNDFONT` to use another bank. Dragonfly Hall is optional. The mixer can use the built-in Pedalboard reverb. The synthesized fallback and cue-only mode also work without it. Check `data/audio_stats.json` for the path used.

Set `LOCKSTEP_PYTHON` to a Python executable, `LOCKSTEP_MODELS` to a shared model directory, `NODE_PATH` for a shared Playwright installation, or `LOCKSTEP_CHROMIUM` to a specific browser executable if needed. Lower `LOCKSTEP_WORKERS` for limited VRAM. Render time and disk use depend on scene complexity. Compressed intermediate frames can still occupy several gigabytes.

## Start an original film

Use `new my-film "Title"`. It creates a blank project. `new my-film "Title" --example` copies the runnable Moon example instead. Keep film-specific work in `videos/my-film/`. For projects elsewhere, pass the path in place of the slug.

1. Write `docs/sources.md`, `docs/creative_brief.md`, `style.json` and `script.py`. The brief connects each beat to a visible action and what it should let the viewer infer. Check `brief` and `style-check`.
2. Run `voice`, `words` and `pacing`. Run `captions my-film --draft` once, edit phrase boundaries, then `captions my-film`. A script change requires a fresh voice and a phrase check.
3. Write `components.js` and `scenes/sNN_id.js`. Register the moment of discovery with `reviewAt`. Run `meta`, `still` and `lint`, then inspect a silent and a mixed `draft`. Fix the weakest moment before the master.
4. Run `build`. It checks direction, style, captions and code, scans, renders, mixes, encodes, validates and reports. Review the actual result. Record changes and limits in `docs/report_notes.md`, then run `report`.
5. Deliver the MP4, subtitles, credits, source notes and project. Publishing is a separate decision.

The files in `out/`, `audio/`, shared `models/`, external media and final MP4s are local. Keep the authored sources, `media/credits.json`, useful measured records and small previews with a project. Historical files may refer to an earlier build. Re-record and rebuild on a new checkout. Existing prose briefs remain supported.

## Compare a few seconds before committing to a cut

Record the voice and check the captions first. Save one staging, change the actual scene, then save another staging under a different name. Use the same interval measured from the start of the film.

```sh
bin/lockstep shot pearl-organ follow 9.55s 13.7s --clean --fps 30
# Edit the scene before recording the second version.
bin/lockstep shot pearl-organ fixed 9.55s 13.7s --clean --fps 30
bin/lockstep compare pearl-organ follow fixed --at 10.2 10.93 11.55 12.87 13.28
```

This writes a silent side-by-side movie and matching frame pairs under `out/shots/`. Without `--clean` the two source clips also include captions and their own premaster sound. The source in the repository already uses the fixed camera. [Review guidance](.claude/skills/explainer-video/reference/qa.md) covers the comparison and full-film checks.

## Verification

Run `python -m unittest discover -s tests` after setup and run `selftest` after engine changes. For a stereo timing test, `python tests/roundtrip_audio.py` builds a disposable short with two imported sounds and locates the waveforms in the encoded AAC. `verdict V` reports the last technical checks. New validation records include hashes for the local film, voice file and timeline. Changing these invalidates the old pass. `review V final` regenerates the frame sheets. Model word boundaries are estimates, mobile overlays are approximations and a clean encode cannot establish audience retention. Inspect the film and listen to the mix.

## Third-party components

The `assets/` directory includes 33 type families from Google Fonts via Fontsource
(SIL Open Font License, two under Apache 2.0) and Lucide icons (ISC), each with its licence file.

The `engine/anim/vendor/` directory includes three.js r187 (MIT) with its glTF and HDR loaders and gl-transitions (MIT),
223 shader transitions, each with its author in `gl-transitions/transitions.json`.

Additional downloads include Kokoro-82M and `kokoro-onnx` (Apache-2.0 / MIT),
`misaki` (Apache-2.0), sherpa-onnx with Whisper small.en and a Zipformer model (optional QA), the
IS-Net background-removal model (`lockstep cutout`, via rembg's release, Apache-2.0). Media are
downloaded per video from their sources under their own licences and credited in that video's
`media/credits.json` — music included (Incompetech tracks, CC BY 4.0, credited in the video's
`docs/credits.md`). FFmpeg, Chromium and Playwright are used as installed tools. The built-in effects and composed scores originate in this code. Recordings placed with `sfx(..., 'sample', ...)` retain their own media credits.
