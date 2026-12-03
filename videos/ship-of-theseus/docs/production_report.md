# Production Report — “Two Ships Claim to Be the Ship of Theseus”

All figures in the numbered sections were measured on the delivered file by `engine/validate.py`; none are targets or estimates.

## 1. Deliverable

`ship_of_theseus_vertical.mp4` — 143.7 MB, 83.10 s (1:23.1).

| Requirement | Measured | Result |
|---|---|---|
| 1080 × 1920, 9:16 portrait | 1080 × 1920, 9:16 | PASS |
| 30 fps or higher | 30 fps constant, 2493 frames | PASS |
| H.264 video | H264 High @ L4.2, yuv420p, bt709/bt709/bt709 tv, 13.56 Mbps | PASS |
| AAC audio | AAC-LC, 48 kHz, 2 ch, 269 kbps | PASS |
| MP4 container | MP4 (ISO BMFF), index at the front for streaming: yes | PASS |
| 90 s maximum | 83.10 s | PASS |
| Plays without error | full decode, 0 errors | PASS |
| No black frames | 0 black segments detected | PASS |
| Audio and picture in sync | narration lag inside the MP4: 0 ms | PASS |
| Complete, intelligible narration | 215 words; speech recognition on the final mix: 2.69 % word error (6 of 223 tokens once numbers are spelled out) | PASS |
| Burned-in captions | 77 phrases, 1–5 words each, within x [132, 948], y [1185, 1345] | PASS |

## 2. How it was made

| Stage | Method |
|---|---|
| Narration | 215 words, recorded with Kokoro-82M (Apache-2.0 neural TTS, voice `af_heart`, speed 1.05) running locally. |
| Word timing | Read from the voice model’s own phoneme durations: every word boundary is exact to one 25 ms model frame. |
| Pictures | 7 scenes of real photographs, film and 3D, composed on an HTML Canvas (3D by three.js); every frame is a pure function of time and of the narration’s word timings. |
| Rendering | Headless Chromium, 1080 × 1920 native, 2493 frames, each leaving the page as a JPEG (q 0.97). |
| Look | `aegean-gold`: one colour grade for every picture; the reasoning behind it and the story is in docs/creative_brief.md. |
| Music | Original, synthesised at 92 BPM (synth kit), arranged per chapter from the moods in video.json, ending on a held major chord. |
| Sound design | 91 synthesised cues, emitted by the animation code at the same cue times as the visuals. |
| Media | 1 picture(s), clip(s) and model(s) from free sources: Public domain: hobbes-portrait. Every source, author and licence is in media/credits.json; the credit lines for the description are in docs/credits.md. |
| Mix | Voice lightly compressed and peak-controlled; bed ducked under speech; mastered to −14 LUFS with a look-ahead limiter. |
| Encode | FFmpeg libx264 (CRF, preset slow), BT.709 limited range, 2 s keyframe interval; AAC-LC 256 kbps. |

Versions: ffmpeg version 6.1.1-3ubuntu5 · Node v22.23.5 · Python 3.13.18

## 3. Audio

| Measure | Value |
|---|---|
| Integrated loudness | -14.0 LUFS (target −14) |
| True peak | -3.4 dBTP |
| Loudness range | 2.2 LU |
| Voice above music + effects while speaking | 17.4 dB |
| Music level in pauses vs. under speech | +3.5 dB (ducking) |
| Limiter gain reduction at mastering | 0.0 dB |
| Speaking pace | 186 wpm while speaking; 156 wpm including pauses |

Pacing per beat (`lockstep pacing`): the time each beat has on screen, how fast it is spoken and how long the voice is silent in it (held, pauses of 0.6 s or more).

```
  beat             from      to  length  words   wpm   held  speed
  hook             0.30    7.11    6.8s     18   174   0.6s  1.05
  story            7.11   17.50   10.4s     27   178   1.3s  1.00
  gut             17.50   23.46    6.0s     16   184   0.7s  1.00
  twist           23.46   39.53   16.1s     40   196   3.8s  0.98
  ise             39.53   45.86    6.3s     15   159   0.7s  1.05
  answer          45.86   56.68   10.8s     30   179   0.7s  1.05
  you             56.68   83.10   26.4s     69   168   1.2s  1.05
  length: the beat's time on screen. held: the voice silent for 0.6 s or more. wpm: while speaking.
```

The narration was transcribed back by an independent recogniser (Whisper small.en) on the clean voice track and on the finished mix: 1.15 % and 2.69 % word error. Differences on the final mix: heros ship -> heroes shipped; hobbes -> hobbs; hobbes -> hobbs; ise -> issei; hobbess -> hobbs.

## 4. Caption synchronisation

- Caption timing comes from the voice model’s own phoneme durations, not from word counts.
- Cross-check against a second, unrelated model (Zipformer transducer): 197 of 215 words matched; after removing that recogniser’s constant 100 ms emission delay, the mean deviation is 82 ms and 95 % of words are within 200 ms.
- 77 burned-in phrases (1 on two lines), shortest on screen 0.35 s; `dist/subtitles.srt` carries the same text as reading-length cues.

## 5. Mobile viewing

- Layout (1080 × 1920): every shot fills the frame; essential text stays within y 270–1470 and clear of the right-hand buttons; captions y 1185–1345.
- Captions: Inter Display 800, 72 px, highlight mode `color`, widest phrase 816 px.
- `dist/mobile_preview_reels_style.jpg` and `dist/mobile_preview_shorts_style.jpg` show frames at phone size under generic interface overlays. The overlays are approximations built from third-party measurements (neither platform publishes fixed pixel values), drawn conservatively.

## 6. Motion and encode fidelity

FFmpeg’s freeze detector (0.15 % mean change, 0.4 s) reports no holds anywhere in the video.

Encode fidelity against the rendered frames: SSIM 0.9856, PSNR 46.6 dB.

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

## Rebuild

From the repository root: `bin/lockstep voice ship-of-theseus` then `bin/lockstep build ship-of-theseus` (see the repository README for setup).
