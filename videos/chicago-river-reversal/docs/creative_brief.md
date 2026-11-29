# Creative brief — “Chicago Made Its River Run Backwards”

Requested via another session (29 Nov 2026): a vertical Short, under 60 s, cold open on a dated
fact, one number per beat, the last line looping into the first, plain title, clean stylised 3D,
real archive photos of the canal and river where they help. Test #4 of a 10-video plan: it
repeats the dated-event hook of #3 (the B-2 Short: "44 hours. That's how long a B-2 bomber stayed
in the air in October 2001.") and changes nothing else on purpose: voice, music and caption style
stay at the skill defaults. The first frame already moves and shows the river, never a title;
labels and numbers stay clear of the subject and the captions. Approval checkpoints: (1) script +
facts table, (2) references and real media, (3) full-size stills, (4) voice, animation, render.

## Audience and promise

Scrollers who have heard "Chicago's river runs backwards" as trivia, or never heard it, and assume
it took some exotic machine. In under a minute they will be able to explain it to someone else:
the river carried sewage into the lake the city drank from; a ridge barely fifteen feet high was
all that separated the lake from the Mississippi; dig a canal through it, lower than the lake, and
gravity does the rest. They stop because the first line sounds impossible and has a date on it.

## Angle

1. **The river that runs backwards: a ridge you could barely see, and gravity** (kept). True,
   surprising, and every step can be shown: one tilted landscape, one cut, water changing direction.
2. Typhoid in 1891 and the World's Fair at stake: strong, but needs people and it turns the
   video into a medical story.
3. The race against Missouri's injunction (dawn, frozen ground, the dam broken in secret): great
   detail, kept as the "dam" beat and the twist rather than the whole video.
4. The canal as the Panama Canal's training ground: true but a step removed from the question.
5. The 1885 storm that "killed 90,000": rejected, it is a documented myth.

## Story

Protagonist: the river itself (the hero thing). The mystery in line one: a city made a river flow
backwards, on a date. The escalation: the sewer and the tap are the same lake → people die → the
clue (a low ridge) → the fix needs no pump, just a cut below the lake → the real dig → the dam
breaks → the turn: the sewage now goes downstream and Missouri sues → today it still runs "the
wrong way": "a hundred and twenty-six years, and counting", a number that runs straight into the
first line, "January 2nd, 1900. That's the day Chicago made its river flow backwards."

| Beat | Job | Its one number |
|---|---|---|
| hook | the dated fact, cold | 2 Jan 1900 |
| sewer | the river carried sewage into the lake the city drank from | 2 miles |
| typhoid | the cost | ≈2,000 dead in a year (1891) |
| ridge | the clue: a low ridge splits the lake's water from the Mississippi's | ≈15 ft |
| cut | the mechanism: cut through it, below lake level; water runs downhill | 28 miles |
| dig | the real thing: archive photos of the cut | 8 years |
| dam | that morning, the last dam; the river turns around | — |
| missouri | the twist: the sewage goes downstream; Missouri sues; thrown out | 1,500 tons a day |
| today | still flowing the wrong way; ends on a number that loops into the hook | 126 years |

## Hook

1. **"January 2nd, 1900. That's the day Chicago made its river flow backwards."** The B-2 Short's
   pattern (the number, then "That's…"), repeated on purpose for test #4. Picture from frame one:
   the river in the stylised city, already moving, its flow arrows running into the lake, then
   reversing. A dated fact and an impossible claim inside two seconds. Answered by "cut".
2. "In 1891, typhoid killed nearly two thousand people in Chicago." Strong number, but it opens on
   disease rather than on the hero.
3. "Chicago's river is only fifteen feet away from flowing to the Gulf of Mexico." Clever but
   unclear without the map.

## World and hero

To be decided at step 2 with the references (clean stylised 3D, not photoreal). Working idea:
one tilted tabletop landscape of 1890s Chicago built in code: the lake, the city grid, the river,
the low ridge, the Des Plaines beyond; the hero is the river's water (a ribbon with flow arrows
that can reverse). Real archive photographs of the canal under construction and the river as
evidence.

## Shot plan

To be written at step 2 (references and real media), each shot naming its media.

## Pacing

Target about 57 s (151 words at `SPEED` 1.15; the cut at 1.03).

| Beat | Seconds | Pace |
|---|---|---|
| hook | 3.5 | brisk |
| sewer | 6 | brisk |
| typhoid | 3.5 | brisk, a short beat after the number |
| ridge | 7 | steady |
| cut | 9 | slow; **held 1.6 s** on "water runs downhill" as the flow reverses |
| dig | 5 | real photographs; **held 1.8 s** |
| dam | 4.5 | **held 1.4 s** on "The river turned around" |
| missouri | 6.5 | steady |
| today | 6 | last picture held 1.2 s + tail, flowing into the loop |

The held moments (4.8 s together) are paid for by a one-line hook, a one-line typhoid beat and no
transition sentences.

## Look

To be decided at step 2/3 (`style.json`): clean stylised 3D, matte, not photoreal or shiny.

## Sound and voice

Skill defaults, unchanged for the test: af_heart at 1.15 (the cut at 1.03), a licensed Incompetech track, default captions. `git pull origin foundation-v3` before recording (a caption-spacing fix lands there).

## What would make this fail

- **The mechanism doesn't read.** "Below the level of the lake" must be *seen*: a side section
  with the lake's surface line carried across, the canal bed under it, then the water tilting.
- **Wrong numbers.** Every figure is in docs/sources.md; the 1885 myth and the disputed excavation
  volume are left out.
- **The loop jars.** The last picture must match the first (the same river, the same camera),
  so "a hundred and twenty-six years" runs into "January 2nd, 1900".
