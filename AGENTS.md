# Lockstep Studio

When a request involves creating, editing or reviewing a short, read [.claude/skills/explainer-video/SKILL.md](.claude/skills/explainer-video/SKILL.md). It is the shared workflow for any agent. Resolve its references from its own directory and run commands from the repository root. Choose only the scope requested.

Keep subject-specific work in `videos/<slug>/`. The shared engine, bundled fonts, licensed assets and original template serve many projects. Keep generated audio, models, raw frames and MP4s out of version control. For custom drawn materials use named `style.json` inks. Use palette roles for overlays. Preserve media credits, source records, `data/`, `docs/` and the small previews and subtitles in `dist/`. Before changing an existing video, check for local changes and preserve user edits.

For engine changes, run `python -m unittest discover -s tests` and `bin/lockstep selftest` (PowerShell uses `.\lockstep.cmd selftest`). Check one affected project as well. Start from the requested revision. For new work on this version branch from the checkout containing these changes. The original production line is `foundation-v6`. Keep `main` and `develop` intact. Use a topic branch for each new production or engine change and propose integration by pull request when authorized. Keep changes local unless the user asks to publish.
