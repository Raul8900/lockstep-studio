## 7. What changed in the edit

The first draft put day and night on opposite sides of a hard vertical line. The line dominated the comparison during the turn at 6.2 s. A continuous gradient now rotates behind two stationary circles. A single gradient surface also removes a hairline that appeared on the diagonal join in a full-size test.

At 15.3–17.9 s the first draft held an unmarked bar for the whole explanation. It was easy to look away before checking both ends. In the revision, the same two brass pointers that picked out the left moon travel along the exposed gray from left to right. Three repetitions of one pitch trace their path.

The question stays on a nearly still picture for a reason. The viewer gets a choice before the left-hand pointer appears. The 5.1 s opening includes that choice, a pause and the instruction for the next turn. The 1.4 s word-free gap after the final line lets the dial settle back into place. The last shot returns to the composition of the first. There is no claim of a frame-perfect loop.

## 8. How to check the demonstration

The illustration shows simultaneous brightness contrast. The disks and connector use the same opaque sRGB fill. The sky changes underneath. The exact magnitude of the illusion will vary with the viewer and screen. See [sources](sources.md) for the underlying result and the construction.

FFmpeg returned RGB (147, 147, 147) for every pixel in both center regions in all 844 frames. The entire 496 by 64 pixel strip between and through them had that same value in all 114 frames from 14.50 s through 18.27 s. The source was (148, 148, 148). A one-level shift affected both sides equally after encoding and decoding. These checks exclude antialiased outlines.

The project includes `verify_gray.py`. It decodes the movie with FFmpeg and compares 64 by 64 pixel regions centered on the two moons in every frame. It also checks a strip through both centers while the skies are open. Run it in the project folder. It writes [measurements](gray_check.json). This checks the delivered file. Platform re-encoding and phone brightness settings remain untested.

## 9. Review method

I compared the first 15 fps drafts with the revised 30 fps cuts using the clean and captioned review sheets, consecutive frame samples, full-resolution stills and safe-area previews. I listened to the full encoded mix in three consecutive mono excerpts. The reversed bell pair is clear after the dial stops. The swish behind the sky change leaves the words intelligible. Raising the effects and adding the three proof notes reduced the gap between the voice and the effects from 22.9 dB to 15.7 dB.

I checked the midpoint of all 22 low-motion intervals flagged by FFmpeg. The pauses keep the two moons available for inspection. A few of the flagged spans include the moving connector or the brass pointers. Those changes occupy a small part of the image. The dial ornament extends into the generic phone overlays. The moons, strip and caption lines stay clear of both sets of controls.

I inspected decoded images and audio in separate passes. I did not check uninterrupted playback on a physical phone, test an audience or upload to a platform.

The color comparison uses Canvas fills directly. The image grade setting concerns imported images, and the film uses none. The voice model estimates word boundaries at its own resolution. Its timestamps are useful for animation, with some uncertainty about exactly where a listener hears each word begin.
