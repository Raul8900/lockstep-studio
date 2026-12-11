"""Narration script for “The textbook answer for how planes fly is wrong”.

From Rahul's script and beat sheet (Claude Doc "How planes fly Short: script and beat sheet",
11 Dec 2026). Myth → truth: the equal-transit explanation of lift, broken by Babinsky's smoke
pulses, then the real mechanism (turning the air, pressure, the push) and the scale of it.
One wording change for accuracy: "filmed" became "showed" in the first line, because Cambridge's
25 Jan 2012 story is about the re-edited release of a film Babinsky made some years earlier.

Loop pair: "So when someone says the air has to catch up, remember that" → "In twenty twelve,
a Cambridge engineer showed smoke flowing over a wing…".
"""

VOICE = "af_heart"
SPEED = 1.12
LEAD_IN = 0.2
TAIL = 0.15

BEATS = [
    {"id": "hook", "title": "The smoke", "takes": [
        ("In twenty twelve, a Cambridge engineer showed smoke flowing over a wing, and broke the answer most of us learned in school.", 0.35),
    ]},
    {"id": "myth", "title": "The myth", "takes": [
        ("It says air over the curved top has farther to go, so it hurries to meet the air below at the back.", 0.40),
    ]},
    {"id": "race", "title": "The race", "takes": [
        ("But the smoke on top doesn't wait. {p:0.25} It reaches the back first.", 1.10),   # held: the freeze and the gap
    ]},
    {"id": "numbers", "title": "The numbers fail", "takes": [
        ("And a Cessna's wing is barely longer on top.", 0.30),
        ("By that rule, it would need seven hundred kilometres an hour just to stay up.", 0.50),
    ]},
    {"id": "turning", "title": "Turning the air", "speed": 1.04, "takes": [
        ("What really holds it up: {p:0.2} the wing is tilted and curved, so it bends the air downward.", 0.70),
    ]},
    {"id": "pressure", "title": "Pressure", "speed": 1.04, "takes": [
        ("Air only follows that curve if the pressure on top drops.", 0.35),
        ("Less pressure above, more below.", 0.90),   # held: the arrows add up to one
    ]},
    {"id": "faster", "title": "Why the top air wins", "speed": 1.04, "takes": [
        ("That low pressure also pulls the top air faster. {p:0.2} That's why it wins the race.", 0.45),
    ]},
    {"id": "push", "title": "Push and scale", "takes": [
        ("Push air down, and the air pushes the wing up.", 0.35),
        ("On an A three-eighty at takeoff, that's six hundred and eighty kilograms on every square metre.", 0.60),
    ]},
    {"id": "loop", "title": "Loop", "takes": [
        ("So when someone says the air has to catch up, remember that", 0.0),
    ]},
]

HIGHLIGHT = {
    "smoke": "k", "school": "k", "farther": "k", "first": "k", "barely": "k", "seven": "k",
    "bends": "k", "drops": "k", "less": "k", "faster": "k", "pushes": "k", "eighty": "k", "catch": "k",
}
