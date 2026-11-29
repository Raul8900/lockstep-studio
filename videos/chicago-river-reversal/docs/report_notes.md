<!-- Authored per video. `lockstep report` inserts this file into docs/production_report.md
     after the measured sections. Keep the four headings; write what is true for this video. -->

## Technical accuracy review

Every line is in the facts table in docs/sources.md, each checked against a page that was read.

| On screen / spoken | Status |
|---|---|
| “January second, 1900” / JAN 2, 1900 | The dam was cut and river water first flowed into the canal on 2 Jan 1900 (MWRD, PBS/WTTW, 99% Invisible; the 1900 plate “Turning in of the water, Jan. 2nd, 1900”). Full flow at Lockport: 17 Jan (the date the Supreme Court gives). |
| “two miles out” / 2 MILES | The 1867 crib, two miles offshore (Wikipedia, 99PI, 1911 Britannica; the stereograph card) |
| “nearly two thousand” / ≈2,000 typhoid deaths in a single year | 1891: 1,997 (Health Department records via the Tribune, Northwestern Public Health Review) |
| “about fifteen feet high” / ≈15 FT | 1911 Britannica “about 15 ft”; ISGS via Wikipedia 12–14 ft. Heights exaggerated in the model, said on screen |
| “twenty-eight miles” / 28 MILES | MWRD, Linda Hall, Shaw Local; Britannica 28.5 |
| “dug below the level of the lake … water runs downhill” | Popular history (Amusing Planet) in so many words; consistent with every other source; a schematic cutaway |
| “Giant machines and dynamite took eight years” / 8 YEARS | PBS/WTTW “eight years”; 99PI dynamite and machines; the 1900 plates (steam dredge, 1000 lb. blast). Sep 1892 – Jan 1900 is 7 y 4 m |
| “fifteen hundred tons of filth a day” | Missouri's claim, quoted from Missouri v. Illinois (1906) |
| “The Supreme Court threw the case out” / CASE DISMISSED | “Bill dismissed without prejudice”, 19 Feb 1906 |
| “A hundred and twenty-six years” / 126 YEARS | 2 Jan 1900 → Nov 2026. Becomes 127 on 2 Jan 2027 |
| The map | A schematic: distances to St. Louis compressed; the ridge's gap along the canal is the Chicago Portage |

## Defects found during QA and fixed

| Found | Cause | Fix |
|---|---|---|
| Rivers invisible from above | the ribbon triangles faced downward and were culled | reversed their winding |
| Typhoid markers, sewage plume, rain and tons never drawn | three.js measures an instanced mesh's bounds once, on the first frame drawn, when they were parked out of sight, then culls them | `frustumCulled = false` on every moving instance set (worth fixing in the engine's `w.instances`) |
| The lake showing through the river channels and the valley | carving 0.16-wide channels into a ground mesh with 0.5-unit vertices; land below lake level | rivers lie flat on the land like a map; the lake sheet covers only the lake |
| A 15-ft ridge unreadable in plan | 15 ft in a 30-mile view | moved the ridge beat into the cutaway, where the hump reads at once |
| The canal hidden under the ridge in plan | the ridge's terrain covered it | a gap in the ridge along the canal's line (the Chicago Portage) |
| Crib read as a silo | from memory | rebuilt from the 1870s stereograph's proportions |
| The 1900 photo and credit lines under the captions | print too tall; credits placed under the prints | smaller print; credits above the prints |
| Video at 60.8 s | pauses | trimmed setup pauses and the tail; every held moment kept ≥ 1.2 s |
| “January 2nd” | possible misreading | written out “second” (the transcriber still prints “2”; the word lasts 0.63 s, i.e. “second”) |
| Real footage under 4 s and talked over | first plan | the time-lapse now runs about 4 s with a 1.1 s held moment |
| Missouri opened on ~0.5 s of near-empty ground | the pull-out started too low | starts high over the city and canal |
| Water under “runs downhill” caption; “126 YEARS” touching the footage | framing | camera raised; footage moved down, credit between |

## Creative self-assessment

Strongest: the real 2 January 1900 photograph landing on “That January morning”, and the cutaway
that shows the lake level carried inland above the canal water — the mechanism in one picture.
Weakest: the Missouri pull-out is a plain beige map (it reads, but it is the least interesting
frame), and the city blocks are a uniform grid. A second pass would give the map a little relief
and texture, and model the canal's stone walls for a closer shot.

## What was not verified

Playback inside the platform apps; loudness on real devices; the mix by ear (measured only).
