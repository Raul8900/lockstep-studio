# Judge the cut like a viewer

The technical verdict checks the file. A decision to deliver needs a separate editorial review. Use the evidence you actually have.

## Compare the hardest passage

Set a criterion before changing the shot. For a handoff, which version lets you follow the same part all the way? For a joke, when does the audience get the information it needs? Leave a little time on both sides. Use the same interval from the start of the film in each take. After recording the voice and checking captions, run the following from the repository.

```sh
bin/lockstep shot V wide 8.5s 12.5s --fps 30 --clean
# Revise the staging. Keep a way to restore the first scene source.
bin/lockstep shot V close 8.5s 12.5s --fps 30 --clean
bin/lockstep compare V wide close --at 8.7 9.2 10 11.4 12.2
```

Use short lowercase names. Reusing one replaces that clip. The shot sampler rounds endpoints to the nearest 30 fps production frame. The end is exclusive. At 10 or 15 fps it subsamples from the chosen start. The default for a shot is 15 fps. At 30 fps the extra frames help diagnose contact and timing. A clean shot renders the passage alone. Omitting `--clean` also refreshes timeline and premaster audio for the project. Neither method writes production frames. Keep the same fps and clean setting for both versions.

View `out/shots/wide_vs_close.mp4` with the first option on the left. In the JPG the first version runs across the top. Without `--at` the sheet samples five evenly spaced instants where possible. Pass up to eight times in film seconds to target contacts. The comparison is silent. Hear the original mixes in their individual clips. Pick a version and integrate the actual source change. Confirm the decision in the full cut.

## Watch the action

Run `bin/lockstep draft V --clean`. Watch `out/clean.mp4` with no mix or default captions. For an audio-led short, test the audio alone as well. A scene with authored labels still contains those labels. Answer in plain words from the cut alone.

- **First glance.** What is already happening? What do I want to find out? If the answer depends on reading a preamble, start closer to the event.
- **Attention.** At each cut, where am I looking? Can I keep tracking the same part? If the object jumps, match its scale, screen position or direction. Remove one simultaneous move.
- **Proof.** Point to the visible difference before and after the decisive instant. If the cause is too small, stage a closer comparison, hide the distractions or slow only that action. A slow push into an unchanged diagram solves little.
- **Aftermath.** Is there time to register the result? When does the next sentence interrupt the current thought? Cut repeated setup to pay for an extra moment of proof.
- **End.** Stop on the strongest image. If the ending returns to the opening, play the join twice and check position, momentum, the gap in speech and the bed.

The default 10 fps draft trades smoothness for speed. Use `--fps 15` or `--fps 30` for contacts, fast motion and optical effects. Draft film worlds simplify lens and lighting. Check final-tier stills of critical moments before committing to a full build.

## Watch with sound

Run `bin/lockstep draft V`. This regenerates the mix and writes `out/draft.mp4`. Check that the voice leaves time to observe the picture. A cue can lead a cut or land on contact. Ten unrelated accents are often weaker than one identifiable sound changing with the action. Prefer replacing a weak take over masking it with music.

Open `out/draft-review.jpg` and `out/draft-review.json`. Each row includes the first and last displayed frames of a scene, plus landmarks registered in setup with `reviewAt(t, label)`. Extra frames subdivide uncovered spans. A label selects the nearest available frame inside the scene. The JSON preserves original cue times. Judge a transition on both sides. For a brief flash or tiny text, use `still` with frame numbers. The sheet is a sample.

Also open `out/draft-motion-01.jpg` and any following pages listed in `motion_sheets` in the JSON. The yellow frame marks the opening, the first frame after a cut or the closest frame to a registered moment. Neighbours check continuity. Wider samples show direction. Look for a missing contact, an accidental jump in exposure or the same pose twice. Use the corresponding `clean` and `final` files to compare before and after encoding.

- “Longest gap” measures word-free time inside the visible scene, including speech from neighbouring beats. Breathing, room tone and music may still be audible.
- “Little change” compares sampled colour changes in the upper subject area. It can miss tiny movements and deliberate stillness. A fast pan can trigger a large change while teaching nothing.
- A cut before a word ends can work as a sound bridge. Check the intention against `sceneStart` and chapter `lead`.
- Check flagged phrases at phone scale. Short display, very small effective type or a right edge near the platform buttons are review prompts. Rechunk phrases before shrinking type. A caption may give away the answer early.

If you cannot watch or hear in your environment, inspect frame sequences, timings, transcript, levels and sync. Say which modalities were actually checked. When a fresh reviewer is available and authorized, show the cut without a synopsis and ask what changed, where attention drifted and what they inferred. Never manufacture a score or imply an audience test took place.

## Finish

1. Run `lint` and examine warnings. Static lint alone misses runtime failures, layouts and occlusion. Mark a warning intentional only for a specific documented reason. Confirm real-world numbers are accurate on every sampled frame. Compare archive description, place, date, usage terms and any reconstruction against `docs/sources.md` and `media/credits.json`.
2. Change the weakest decision, render the same interval again, and compare. Record a timestamp, what was wrong and the visible effect of the fix. If every change adds noise, keep the simpler take.
3. Run `build`. Open the encoded MP4, `out/final-review.jpg`, `dist/contact_sheet.jpg`, `dist/mobile_preview_*.jpg` and `dist/subtitles.srt`. Validation records hashes for the encoded file, narration and timeline. Revalidate after any of them changes. Check the first and last frames, captions on bright/dark frames, two-line phrases, fast steps and any holds. Generic phone overlays are estimates. Inspect a single-platform crop if one is requested.
4. Read the technical verdict. A hard failure needs repair. An optional ASR skip is unmeasured. Speech recognition can help find pronunciation problems. It cannot judge vocal presence or whether an effect feels right. Treat low SSIM as a reason to inspect fine edges and try a lower CRF. Resolve measured sync problems by checking voice inputs, stale audio and remuxing. Never declare an unfinished build publishable.
5. Complete `docs/report_notes.md` with what was seen, heard, changed and unverified. Regenerate `report` and hand over the actual deliverables. Never report invented listening or platform results.

## Revisions

Use a full build after changing duration, global style, captions, the script or a shared component. A local drawing-only fix can use `render V --from A --to B` with handles on both sides. A mix-only fix can use `meta`, `audio`, `assemble V --remux`. After either path, regenerate anything affected, including `assemble` for new frames, then `validate`, `review`, `docs`, `media V credits`, `report` and `verdict`. A partial render requires a compatible previous full frame set. The draft never populates that set.
