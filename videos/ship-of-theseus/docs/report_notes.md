<!-- Authored per video. `lockstep report` inserts this file into docs/production_report.md
     after the measured sections. Keep the four headings; write what is true for this video. -->

## Technical accuracy review

| On screen / spoken | Status |
|---|---|
| “In 1655, Thomas Hobbes asked…” | *De Corpore* (Latin, 1655), Part II ch. 11 §7; English 1656. He posed the case; he never built a ship (the plan's draft hook said he did, corrected before scripting). |
| “keeps every old plank… rebuilds the ship, in the same order” | Hobbes's own wording: the old planks kept as they are taken out and put together again in the same order. |
| “two ships are one… absurd” | Hobbes: “two ships numerically the same, which is absurd”. |
| “numerically another ship” | Quoted from Hobbes, on the matter view. |
| “like a river from one spring” | Hobbes's river “which flows from one and the same fountain”, his account of a man. |
| Plutarch, Athens kept the ship, swapped rotten planks | *Life of Theseus* 23.1. The script says “for centuries” (Theseus to Demetrius Phalereus, c. 300 BC, in the story's own chronology). |
| Ise Shrine rebuilt every 20 years beside the old one | World History Encyclopedia; Ise tourism board. |
| “about 330 billion cells” a day | Weizmann Institute (Sender & Milo 2021); Scientific American. |
| 1655 on screen, Hobbes 1588–1679 | Standard dates; portrait c. 1669–70 by J. M. Wright, NPG 225. |

## Defects found during QA and fixed

| Found | Cause | Fix |
|---|---|---|
| Oars hid the planks the story is about | The galley was modelled rowing | Moored galley, oars left out (brief and sources updated) |
| Plutarch read as a saint or priest | Laurel wreath and white robe | Grey hair and beard, ochre mantle, no wreath |
| Hobbes's moustache read as a beak, his hair as earmuffs, then a wig | Shapes too large and too round | Finer moustache, hair as long hanging strands from a bald crown |
| Name tags sat on the captions | Default lower-third position | Moved to the top of the frame |
| Ise cedars filled the camera's view | Trees placed along the camera path | A cleared corridor through the grove |
| The shed roof hid the rebuild | Full gable roof | Open front, back roof slope only |
| “330 billion” cells did not appear | Instanced cells culled by bounds measured once | frustumCulled off, cells larger |
| Grey, flat look in early stills | Too much haze, weak sun | Less haze, warmer stronger sun |
| Two ships overlapped in the two-ship shot | Side-on camera | Camera looks along the harbour so the hulls stack cleanly |
| Hobbes too small in the answer shot | Camera too far | Camera moved in |
| Flying old planks looked pale, not old | Glow too strong | Glow lowered |
| Two overlay labels in the caption band and side margin (lint) | Label positions | Moved inside the safe area; lint 0 errors |

## Creative self-assessment

Works: the first frame is already the mechanism (old planks flying into a second hull), Hobbes is
animated and shown in his real portrait on his name, the swap and the rebuild get about 18 s on
screen with a plank counter, and the ending turns the puzzle on the viewer with one number.
Weakest: Hobbes's gestures are simple (an open hand, a pointing arm), the rewind before the
rebuild is quick, and the Ise beat is a stylised set rather than the real place (no photo could be
fetched). A second pass would give Hobbes a walk along the quay and use a licensed Ise photograph.

## What was not verified

The full-frame scan pass (too slow on this machine; lint and checked stills were clean instead).
Playback inside the platform apps; loudness on real devices.
