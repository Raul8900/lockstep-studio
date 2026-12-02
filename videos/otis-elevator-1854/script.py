"""Narration script for “He Cut His Own Elevator Rope in 1854”.

A dated stunt (1854: Otis stands on a hoist platform high above a crowd and has its rope cut with an
axe) → the real place, held (the Crystal Palace lithograph) → the stakes (a snapped rope meant a
fall) → the drop (only a few inches, and the bow) → the mechanism, given time (a wagon spring held
bent by the rope snaps straight into teeth on the rails) → the payoff (a Broadway store in 1857, and
modern cars' safeties still clamping the rails) → the loop line, which the first line completes.
About 125 words. Every claim: docs/sources.md.
"""

VOICE = "af_heart"
SPEED = 1.1
LEAD_IN = 0.25
TAIL = 0.15

BEATS = [
    {"id": "hook", "title": "The axe", "takes": [
        ("Elisha Otis stood on a platform high above a crowd in 1854, then had its rope cut with an axe.", 0.4),
    ]},
    {"id": "place", "title": "The Crystal Palace", "takes": [
        ("This was the hall: {p:0.1} New York's Crystal Palace.", 2.0),
    ]},
    {"id": "stakes", "title": "Ropes snapped", "takes": [
        ("Back then, when a hoist rope snapped, the platform simply fell.", 0.2),
        ("Workers didn't trust them.", 0.6),
    ]},
    {"id": "drop", "title": "A few inches", "takes": [
        ("But his platform dropped only a few inches, {p:0.15} and stopped.", 1.0),
        ("He bowed. \"All safe, gentlemen, all safe.\"", 0.5),
    ]},
    {"id": "mechanism", "title": "The spring", "speed": 1.0, "takes": [
        ("The trick was a wagon spring above the platform.", 0.3),
        ("The rope's pull kept it bent.", 0.4),
        ("When the rope went slack, the spring snapped straight, {p:0.15} and its ends jammed into teeth on the guide rails.", 1.2),
    ]},
    {"id": "payoff", "title": "Still on the rails", "takes": [
        ("In 1857, a store on Broadway put one in for its shoppers.", 1.4),
        ("Modern elevators still carry brakes that clamp their guide rails.", 0.3),
        ("And it all goes back to the day", 0.0),
    ]},
]

HIGHLIGHT = {
    "otis": "k", "1854": "k", "axe": "k", "crystal": "k", "palace": "k", "snapped": "k", "fell": "k",
    "few": "k", "inches": "k", "safe": "k", "spring": "k", "bent": "k", "straight": "k", "teeth": "k",
    "1857": "k", "broadway": "k", "clamp": "k", "day": "k",
}
