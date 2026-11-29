"""Narration script for “Chicago Made Its River Run Backwards”.

Then and now (reference/story.md): the dated fact cold → the river carrying sewage into the lake the
city drinks from → the cost → the low ridge → the cut (the mechanism, given time) → the real
construction photographs → the dam breaks → the twist downstream → today, ending on a number that runs
straight into the first line (the B-2 Short's dated-event hook pattern). One number per beat; about 145 words; under 60 seconds with three held moments.
Every claim is in docs/sources.md (facts table).
"""

VOICE = "af_heart"
SPEED = 1.15
LEAD_IN = 0.25
TAIL = 1.0

BEATS = [
    {"id": "hook", "title": "Backwards", "takes": [
        ("January second, 1900. {p:0.2} That's the day Chicago made its river flow backwards.", 0.25),
    ]},
    {"id": "sewer", "title": "The sewer and the tap", "takes": [
        ("For decades, the river carried the city's sewage into Lake Michigan.", 0.20),
        ("And two miles out, the city drank from the same lake.", 0.25),
    ]},
    {"id": "typhoid", "title": "The cost", "takes": [
        ("In one year, typhoid killed nearly two thousand people here.", 0.4),
    ]},
    {"id": "ridge", "title": "The ridge", "takes": [
        ("But just west of the city ran a ridge only about fifteen feet high.", 0.20),
        ("One side drained to the lake. {p:0.15} The other, to the Mississippi.", 0.30),
    ]},
    {"id": "cut", "title": "The cut", "speed": 1.03, "takes": [
        ("So they cut through it: a canal twenty-eight miles long, dug below the level of the lake.", 0.25),
        ("Now the lake was the high ground. {p:0.25} And water runs downhill.", 1.40),
    ]},
    {"id": "dig", "title": "The real dig", "takes": [
        ("Giant machines and dynamite took eight years to carve it.", 1.80),
    ]},
    {"id": "dam", "title": "The last dam", "takes": [
        ("That January morning, they broke the last dam.", 0.40),
        ("The river turned around.", 1.20),
    ]},
    {"id": "missouri", "title": "Downstream", "takes": [
        ("Downstream, Missouri sued, claiming fifteen hundred tons of filth a day.", 0.20),
        ("The Supreme Court threw the case out.", 0.40),
    ]},
    {"id": "today", "title": "Still backwards", "takes": [
        ("Today, it still flows the wrong way. {p:1.1} A hundred and twenty-six years, and counting.", 0.80),
    ]},
]

HIGHLIGHT = {
    "backwards": "k", "sewage": "k", "drank": "k", "typhoid": "k", "ridge": "k", "mississippi": "k",
    "below": "k", "downhill": "k", "dynamite": "k", "dam": "k", "sued": "k", "filth": "k", "wrong": "k",
}
