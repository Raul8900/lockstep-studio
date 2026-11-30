<!-- Authored per video. `lockstep report` inserts this file into docs/production_report.md
     after the measured sections. Keep the four headings; write what is true for this video. -->

## Technical accuracy review

| On screen / spoken | Status |
|---|---|
| Typhoon Soudelor, 2015; the ball swung a full metre ("1 m") | CTBUH, Focus Taiwan, Guinness (docs/sources.md, 1): 100 cm on 8 August 2015 |
| "660 tonnes" | Guinness, CTBUH, Taiwan News (2) |
| Hangs on steel cables near the top | Guinness (92nd to 87th floor), Cambridge (eight cables) (3) |
| The real one, painted gold (photograph) | Wpcpey, CC BY 4.0, November 2019; Cambridge (4) |
| Pendulum tuned to the sway; swings against the tower, pulls it back | Taiwan News; the definition of a tuned mass damper (6) |
| Pistons push oil through tiny holes, motion into heat | Cambridge, Bhadeshia (7) |
| "Up to 40 percent" less sway | CTBUH, Taiwan News (8) |
| The tower's lean and the "no damper" tower | Exaggerated many times so the motion reads; the real top moves well under a metre. A drawing, not a measurement |
| The piston cross-section | A schematic of how a hydraulic damper works, not the real part's drawing |

## Defects found during QA and fixed

| Found | Cause | Fix |
|---|---|---|
| Lint: sound 'shutter' does not exist | Wrong sound name | 'flip' |
| "world3d() called after loading" | World built inside the draw function | Built in each scene's setup |
| Facade windows read as noise | One lit/unlit coin toss per window bay | Lit windows grouped in runs per floor, fewer and dimmer |
| Tower lean invisible in the mechanism beat; TOWER arrow off screen | Close camera at the ball; arrow pinned to the crown, above the frame | Camera pulled back to the top of the tower, lean raised, arrows pinned to screen rows |
| Oil beat unreadable (cut-open 3D piston lost among the others) | Small part, oriented away from the camera | A drawn cross-section panel over the 3D pistons |
| "No damper" ghost tower drawn on top of the real one | Same position | Ghost stands beside the tower, labels under each |
| "1 m" measure hidden behind the number; STEEL CABLES and PENDULUM pointers off target or off screen | Overlay positions | Number moved up, camera closer, pointers re-aimed |

## Creative self-assessment

The storm hook and the loop back into "Typhoon Soudelor hit Taiwan in 2015" are the strongest parts: the first sentence states a dated event and the last line runs straight into it. The weakest part is the mechanism beat: the idea (tower one way, ball the other) depends on watching two motions at once, and the arrows carry more of it than the picture does. A second pass would build a side-on cutaway of the whole upper tower for that beat, and model the real damper's viewing floors more closely.

## What was not verified

The pronunciation of "Soudelor" (no speech-recognition check was available in this build); playback inside the platform apps; loudness on real devices.
