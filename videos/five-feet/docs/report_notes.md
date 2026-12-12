## 7. From a print to a record

The change in scale was the hard part of the edit. In the early pass the jack moved without a clear point of reference. The revised close view keeps the camera still. A white stripe on the support travels to the right during the push. The red shoe stays put. While the jack resets, the shoe catches up and the stripe stays put. The seven low-motion intervals are concentrated around the lift, the roller reveal and the pause between these two actions. The waiting time lets the viewer pick a reference point.

At 28.81 s the picture changes from a drawing to the National Park Service photograph. I matched the height and placement of the tower more closely and moved the date away from the silhouette. The short keeps one real image for the point where it answers a question about the whole trip. The site, hydraulic assembly and the final light in the keeper's house are illustrations. See [sources and simplifications](sources.md).

The first pass called out more than a hundred literal colours in the drawing. The coast, masonry, machinery and evening light now use named inks in `style.json`. Captions have their own high-contrast treatment.

## 8. Motion and sound checks

Run `python videos/five-feet/verify_step.py` after the build. In the 194 decoded frames from 551 through 744, both markers travel 254 pixels in sequence. The red shoe drifts at most 1 pixel during the push. The support holds within the same pixel during the reset. [Measurements](motion_check.json) test what the illustration shows. The historical distances come from the records.

A bright strike under “mid-stride” caused trouble for the speech recognizer in an early mix. I moved the accent beyond the phrase and pulled back the surf. I compared a cue-only version with a scored version. The final mix drops the instrumental bed 9 dB for the jack and 3 dB for the photograph, then lets the strings resolve at dusk. In the mono review the motor, catch and narrator remain distinct. The mix and dry voice each returned zero recognition differences.

I checked decoded frames, timing strips, captions, generic phone overlays and consecutive audio excerpts. The supplied film was checked locally. Physical phone playback, downstream platform processing and audience response remain untested.
