## 7. Watching the stops

At 4.3 s the change in colour gives the eye one pearl to keep. The other seven recede before the narration names the path. The overhead view holds through two complete reversals. The track is an annotation. The motion keeps exactly the same phase when the annotation disappears.

In a 30 fps comparison from 9.57 to 13.7 s, following the red pearl kept it almost centred while the dial slid underneath. The two fixed close views give the eye a place to wait. At 10.93 and 12.87 s the bead reaches the ends, the brass lights and the notes ring. The final film uses those fixed views. Around 21 s the sound fills in as the six remaining voices join. Once the lines fade there is a second chance to solve the illusion by following the red pearl.

## 8. What the check covers

[The derivation](sources.md) explains the moving circle. Run `node videos/pearl-organ/verify_motion.js` from the repository root after the build. It samples the animation's phase and lens across 938 frames and compares the 98 scheduled notes, including lower doublings, to endpoint times. The largest timing difference from rounding the scheduled cues was under 0.5 ms. The nearest centres were 0.383 track radii apart. A full pearl spans 0.232. See [motion_check.json](motion_check.json). This is a geometry and cue test. It does not measure acoustic latency.

I inspected decoded images, motion strips and generic phone overlays and listened to the encoded audio in mono excerpts. The recognizer substituted “purl” in the line “Start its pearl one beat later” on both the dry and mixed takes. The word sounds clear in context. The keys and peripheral glints can fall under app controls. The reversals and captions remain visible in the previews. The opening camera and motion return at the end. The sound has a release, so this is a visual return. Physical phone playback, platform recompression and audience response remain untested.
