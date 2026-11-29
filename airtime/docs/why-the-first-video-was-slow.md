# Why the first real video took so long (29 Nov 2026)

**Video:** Super El Niño winter 2026–27, the first real end-to-end production.

| Step (IST) | Time | Why |
|---|---|---|
| Research 14:30–14:57 | 27 min | ideator and strategist on Opus at max effort, with web search |
| Brief 14:57–15:13 | 16 min | brief_writer checked every fact against NOAA, NASA and BoM |
| Cut 0 15:13–17:36 | 2 h 23 m | a full 3D build; one account hit its usage limit after 24 min |
| Critic 17:36–17:50 | 14 min | scored **84.2** (pass is 90), so a revision started |
| Revision 1 17:50–21:00 | 3 h+, stopped | 5 sessions, **4 cut off by usage limits**, ~45 min waiting for an account |

## The issue

1. **Usage limits (the main cause).** The engine thread, this thread and Airtime all share the same
   Claude accounts. Each one ran out after about 30 minutes, so the job kept switching accounts and
   waiting for resets.
2. **Every restart starts cold.** A new session re-reads the whole project before it continues.
3. **Revisions redid too much.** Revision 1 re-checked sources and repeated research the critic
   never asked about.
4. **The CPU was shared.** The engine thread was rendering at the same time (load 14–17 on 12
   cores).
5. **Max effort everywhere.** Opus thinks for minutes per turn.

## Fixes (written, not yet live; they apply when engine-bridge restarts)

- Revisions change only what the notes ask: no new research, no re-recording, one final build.
- Each session keeps `.airtime/progress.md`, so a session cut off by a limit resumes without
  re-reading everything.
- `ENGINE_EFFORT` sets the engine session's effort separately from brain's (for example `high`).
- Still your decision: give Airtime an account the engine thread doesn't use; allow 1 revision
  round instead of 2.

## What was done instead

Revision 1 was stopped, and cut 0 (84.2, every hard gate passed) went through the normal finalize
step (seo title, description, tags, translations, thumbnail) and a public upload.
