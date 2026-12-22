# Made for Shorts: what gets an explainer Short watched

The rules in SKILL.md ("Made for Shorts") come from a study of 731 Shorts on 20 explainer channels
(Kurzgesagt, Zack D. Films, Veritasium, Jared Owen, Primal Space, What If, RealLifeLore, Steve
Mould and others), read on 27 Nov 2026. Each Short was scored as its views divided by its own
channel's median Short, so a big channel cannot skew the result. Half of the top 30 were animated:
the format breaks out as well as live action does. This file is the evidence and the how-to.

## How YouTube counts a Short

- **Stayed to watch** is YouTube's own hook metric: the share of times viewers kept watching past
  the first seconds instead of swiping away. Only YouTube Studio shows it.
- **Since 31 March 2025 a Shorts view counts every start and every replay.** A Short that loops
  well gets a higher public view count. (The old measure is now called engaged views.)
- A Short is first shown to a seed audience, then spreads or tapers. YouTube's Shorts lead: don't
  delete and repost, most Shorts thumbnails are never seen, and posting time is not a factor.

## What the breakouts share

The ten highest-scoring animated Shorts against five of the weakest from the same channels:

| Short | Score | Length | First sentence |
|---|---|---|---|
| There's so much buried underground (Primal Space) | 32.9x | 0:46 | "After the great fire of Rome in the first century, most of the city had to be rebuilt." |
| A Typical Space Shuttle Mission (Jared Owen) | 27.4x | 0:59 | "The space shuttle was used by NASA for 30 years and flew 135 missions." |
| Inside of Big Ben (Jared Owen) | 27.4x | 0:59 | "…the only way to climb up the clock tower is to use the spiral stairs. There are 334 steps." |
| How Voyager 2 Escaped the Sun's Gravity (Primal Space) | 19.2x | 2:02 | "In the mid-60s, a NASA engineer discovered a rare alignment of our four biggest planets." |
| How a US B2 Bomber Bombed Afghanistan from Missouri (RealLifeLore) | 16.3x | 1:00 | "One day after the United States… invaded Afghanistan, a B2 stealth bomber… took off from… Missouri." |

- **A famous, concrete subject.** Eight of the ten name something the viewer already knows: Rome,
  Saturn, the Space Shuttle, Big Ben, Voyager, a B2, an airliner, money. The weak ones were
  abstract or obscure: why galaxies recede (0.37x, opened on a car's Doppler sound as an
  analogy), the inside of NASA's Vehicle Assembly Building (0.36x), an airliner's airframe (0.47x).
- **The first sentence carries a specific fact or a dated event:** 334 steps, 135 missions, the
  great fire of Rome. None opens with a question or "have you ever wondered".
- **The weak ones open mid-thought:** "But Henry Ford had one last idea" (0.27x), "despite the size
  of the doors…" (0.36x). They read like clips cut from a longer video, with no setup.
- **They end on a number:** "more than 44 hours… without landing once"; "a 10 megaton nuclear bomb
  exploding every 20 minutes". Since replays count as views, a loop ending is the stronger form of
  the same idea; a number is the fallback.
- **Length and title style do not repeat** (16 s to 2:59; plain labels to teases), so they cannot
  set an ideal length. 45–60 s is the channel's current target while that is tested.

## Topic: what makes a strong one

When there is a choice of angle, score it: a famous, concrete subject (up to 3); a mechanism you
can show clearly in 3D (up to 3); a built-in number or twist for the payoff (up to 2); it
shows up in YouTube's search suggestions (up to 2). An abstract idea scores low however well it is
told: bring it to a famous concrete thing ("why galaxies recede" → "Voyager 2 is still leaving").

## The loop ending, step by step

The last line is the first half of a sentence; the video's first line completes it. On replay the
viewer hears one continuous thought and often does not notice the restart.

1. **Write the pair first.** Read the last line and the first line as one sentence. Examples:
   - last "It's falling and catching itself, over and over, which is why even" → first "a bicycle
     with nobody on it can balance itself."
   - last "So the next time your blue dot finds you, remember:" → first "Every GPS satellite is
     launched with its clock set wrong."
   The payoff (the number, the answer) comes in the line before the loop line, so it still lands.
2. **End the picture where it began.** The last shot moves back toward the first frame's
   composition (same subject, similar framing and light), so the cut from the last frame to the
   first is not a jump.
3. **No hold after the last word.** Set `TAIL` in `script.py` so `TAIL + LEAD_IN` is about one
   normal pause between sentences (0.3–0.5 s; with `LEAD_IN = 0.25`, `TAIL` about 0.15). The
   Pacing table's "1.5–2.5 s of the final picture" applies only to a number ending.
4. **Last caption without a full stop**, so it reads as unfinished.
5. **Check it:** `lockstep sheet <slug> <last frame time> 0s` puts the last and first frames side
   by side; read the two lines aloud as one.

Set `"loop": true` in `video.json`: the score then runs to the last frame and starts at full level,
with only a 0.12 s join, instead of fading out and in. The chord at the end is not the chord at the
start, so the seam can still be heard by someone listening for it; the voice carries the loop. Say so
in the report rather than calling the loop seamless.

## Titles

Ten title features tested across all 731 Shorts, each scored within its own channel:

| Title feature | Share | Median score with it | Without it |
|---|---|---|---|
| Question mark | 27% | 0.97x | 1.00x |
| Starts with How, Why or What | 34% | 0.92x | 1.02x |
| "You" or "your" | 18% | 0.97x | 1.00x |
| Superlative (most, fastest) | 8% | 1.18x | 1.00x |
| A number | 10% | 1.19x | 1.00x |

Questions and How/Why openers did slightly worse; numbers and superlatives slightly better, on
small samples. Wording barely matters: write the title plainly and specifically (a true number is
fine), and spend the effort on the topic and the first line.

## After it is published

Read at 48 hours and again at 7 days (YouTube can pick a Short up late):

- **Stayed to watch (%)**, in YouTube Studio: the hook.
- **Average % viewed** = average view duration (Metricool) ÷ the Short's length: structure and
  length. Above 100% means people replay it, which is what the loop is for.
- Views and shares (Metricool), engaged views (Studio, advanced mode).

One Short is noisy (Shorts on the same channel ranged from 0.25x to 88x of the median), so a
change is judged across two Shorts, on Stayed to watch and Average % viewed rather than views.

## Limits of the study

View counts are the rounded figures on each channel's public Shorts tab (about the latest 45 per
channel, no upload dates); openings come from YouTube transcripts, so first-frame visuals were not
checked; search suggestions show that a query exists, not its volume.
