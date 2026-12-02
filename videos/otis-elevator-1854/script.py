"""Narration script, v2, for “He Cut His Own Elevator Rope in 1854”.

Rebuilt after review: Otis himself on screen (his portrait, and an animated Otis on the platform),
an open question from the first second (the rope is cut and the platform is falling: does he die?)
answered only after we know who he is and why nobody trusted hoists, and a mechanism given time,
one physical step per sentence, each step seen before it is said.

hook (the cut, the fall begins, cut away) -> who (portrait: a bed-factory mechanic nobody bought
from) -> stakes (old hoists simply fell) -> the demo (Crystal Palace, the signal, the catch, the bow)
-> the trick (spring, pull, teeth, slack, snap, catch; the turn: losing the rope sets the brake)
-> payoff (Broadway 1857; today's safeties) -> the loop line into the first.
Every claim: docs/sources.md.
"""

VOICE = "af_heart"
SPEED = 1.1
LEAD_IN = 0.25
TAIL = 0.15

BEATS = [
    {"id": "hook", "title": "The rope", "takes": [
        ("In 1854, Elisha Otis rode a platform above a crowd, and ordered its only rope cut.", 0.4),
    ]},
    {"id": "who", "title": "The mechanic", "speed": 1.15, "takes": [
        ("He wasn't a showman.", 0.15),
        ("He was a bed-factory mechanic, with a hoist he said couldn't fall.", 0.2),
        ("Almost nobody bought one.", 0.4),
    ]},
    {"id": "stakes", "title": "Ropes snapped", "takes": [
        ("Back then, if a hoist rope snapped, {p:0.1} the platform just fell.", 0.7),
    ]},
    {"id": "demo", "title": "The Crystal Palace", "takes": [
        ("So at New York's Crystal Palace, he went up, {p:0.1} and gave the signal.", 1.1),
        ("It dropped a few inches, {p:0.15} and stopped.", 0.8),
        ("He bowed. \"All safe, gentlemen. All safe.\"", 0.6),
    ]},
    {"id": "trick", "title": "The trick", "speed": 1.0, "takes": [
        ("The trick: a steel wagon spring on top, the rope tied to its middle.", 0.35),
        ("The rope's pull bent it into an arch, keeping its ends clear.", 0.5),
        ("Each post had a row of iron teeth.", 0.6),
        ("Cut the rope, {p:0.1} and the spring snaps flat.", 0.15),
        ("Its ends shoot out, {p:0.1} and catch a tooth.", 0.9),
        ("Losing the rope sets the brake.", 0.6),
    ]},
    {"id": "payoff", "title": "Still on the rails", "takes": [
        ("In 1857, a Broadway store put one in for its shoppers.", 0.6),
        ("Today's elevators still grab their rails if a car falls too fast.", 0.3),
        ("It all started with one stunt.", 0.0),
    ]},
]

HIGHLIGHT = {
    "1854": "k", "otis": "k", "rope": "k", "cut": "k", "showman": "k", "mechanic": "k", "couldn't": "k", "fall": "k",
    "nobody": "k", "snapped": "k", "fell": "k", "trust": "k", "crystal": "k", "palace": "k", "signal": "k",
    "few": "k", "inches": "k", "stopped": "k", "safe": "k", "trick": "k", "spring": "k", "middle": "k", "arch": "k",
    "clear": "k", "teeth": "k", "gone": "k", "flat": "k", "out": "k", "tooth": "k", "brake": "k",
    "1857": "k", "broadway": "k", "grabs": "k", "rails": "k", "stunt": "k",
}
