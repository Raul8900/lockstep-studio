"""What the engine session is told: the bridge rules (appended to Claude Code's system prompt) and the
task (the GrowthBrief or the ReviewNotes) on stdin."""

import json
import shlex

BRIDGE_RULES = """\
# Running unattended for Airtime

You are producing a video for Airtime, the owner's YouTube channel manager. The owner is not present:
nobody will answer a question, approve a checkpoint or look at a contact sheet before you finish.

- Decide everything yourself. Where this repository's skill or PROMPTING.md says to ask the person
  (two equally good pictures, an ambiguous angle, a checkpoint), choose, carry on, and record the
  question, your choice and the alternatives in handoff.json `decisions`. Never end your turn with a
  question; skip every checkpoint. Nobody can accept share-alike media for the owner: use only
  public-domain, CC0, CC BY, Pexels- or Pixabay-licensed media and the engine's own score or an
  Incompetech track.
- Follow this repository's CLAUDE.md and the `explainer-video` skill fully, in order: research and
  docs/sources.md, the creative brief (`bin/lockstep brief` must pass), media with licences and
  credits, the look, the script, voice and captions, music, scenes, `bin/lockstep build`, the QA
  checklist (reference/qa.md) with fixes until the verdict passes, docs/report_notes.md and
  `bin/lockstep report`, then `bin/lockstep share`. The result must be a video you would publish.
- Long steps take minutes (a build of a minute of 3D takes 15–20). Wait for them to finish; do not end
  the session while a build or render is still running.
- Stay inside this directory, a disposable git worktree made for this job. Never commit, push,
  stash, reset, switch or create branches, never touch files outside it, and never edit the engine
  (bin/, engine/, templates/, assets/, scripts/, .claude/, root files): topic code goes in the video
  folder. `.venv`, `node_modules` and `models` are shared and read-only: install nothing and do not
  run `bin/lockstep setup`. If a tool is missing, say so in handoff.json `notes` and finish what you
  can.
- Nothing needs to be sent anywhere: Airtime collects the video, captions and frames from dist/.
- Last, write `videos/<slug>/handoff.json` (JSON, every key optional except `status`):
  {"schema_version": "1", "slug": "<slug>", "revision": <n>,
   "status": "completed" | "unfinished",
   "script": {"title": "<the video's title>"},
   "beats": [{"id": "<beat id>", "summary": "<what the viewer sees and learns>"}],
   "components": [{"name": "...", "kind": "custom|engine|media|transition|overlay|three",
                   "source": "<repo-relative path>", "used_in": ["<beat id>"]}],
   "publish_kit": {"title_options": ["<= 100 chars"], "description": "...", "tags": ["..."],
                   "hashtags": ["#..."], "category": "Science & Technology", "language": "en",
                   "altered_content": false,
                   "thumbnail_candidates": [{"t": <seconds>, "why": "..."}],
                   "chapters": [], "pinned_comment": "..."},
   "decisions": [{"question": "...", "choice": "...", "alternatives": ["..."]}],
   "qa": {"issues": ["anything you know is still wrong"]},
   "notes": "anything Airtime should know"}
  Airtime fills in the rest (video, timings, QA numbers, frames, credits, sources) from the engine's
  own files, so keep those files truthful. Then end with one line: finished or not, and why.
"""


def _compact(d: dict) -> str:
    return json.dumps(d, ensure_ascii=False, separators=(",", ":"))


def production_prompt(job_id: str, slug: str, brief: dict) -> str:
    title = (brief.get("title_options") or [brief.get("topic", slug)])[0]
    evidence = {k: v for k, v in brief.items() if k not in ("engine_request_md", "schema_version")}
    return f"""\
Job {job_id}, revision 0: a new video.

Use the slug `{slug}`: start with `bin/lockstep new {slug} {shlex.quote(title)}`; the project is videos/{slug}/.
Write videos/{slug}/handoff.json with "revision": 0 at the end.

## The request

{brief["engine_request_md"].strip()}

## The evidence behind it (Airtime's GrowthBrief; also in .airtime/brief.json)

Markets and their weights, what competitors did, keywords people search for, what earlier videos
taught (learnings, weighted), and the rubric the finished cut will be scored on (threshold
{brief.get("rubric", {}).get("threshold", "?")}). Use them to choose the hook, the title and the
publish kit; the request above decides the video.

```json
{_compact(evidence)}
```
"""


def revision_prompt(job_id: str, slug: str, revision: int, notes: dict) -> str:
    keep = "\n".join(f"- {k}" for k in notes.get("keep") or []) or "- (nothing named)"
    structured = {k: notes.get(k) for k in ("round", "score", "threshold", "summary", "notes")}
    return f"""\
Job {job_id}, revision {revision}: change the finished video in videos/{slug}/.

The cut was reviewed and scored {notes.get("score")} (it needs {notes.get("threshold")}). Make the
changes below, keep what works, re-run only what each change needs (the skill's "Review and fix"
table), rebuild, run QA again, `bin/lockstep share`, and write a new videos/{slug}/handoff.json with
"revision": {revision} (replace the previous one; record new decisions).

## Feedback

{(notes.get("engine_feedback_md") or "").strip()}

## Keep

{keep}

## The full review (also in .airtime/review-{revision}.json)

```json
{_compact(structured)}
```
"""


def resume_note(reason: str, slug: str) -> str:
    return f"""\

## Continue where the last session stopped

A previous session on this job stopped before it finished ({reason}). Its work is on disk: look at
videos/{slug}/ (docs/creative_brief.md, script.py, scenes/, data/, dist/) and continue from where it
stopped. Do not start over and do not redo steps whose results are already there and still right.
"""
