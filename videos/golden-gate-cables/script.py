"""Narration script for “Each Golden Gate Bridge cable is 27,572 wires”.

The last wire (dated hook) → too heavy to lift → one wire over both towers → the loop hooked and the
wheel back → two wheels at once → strands squeezed into a cable → three times round the Earth →
finished early, and… (loops into the first line).
"""

VOICE = "af_heart"
SPEED = 1.15
LEAD_IN = 0.2
TAIL = 0.15

BEATS = [
    {"id": "hook", "title": "The last wire", "takes": [
        ("On May 20, 1936, a spinning wheel pulled the last of 27,572 wires across the Golden Gate.", 0.35),
    ]},
    {"id": "problem", "title": "Too heavy to lift", "takes": [
        ("Each of its two main cables is just over three feet thick.", 0.15),
        ("Far too heavy to lift in one piece.", 0.35),
    ]},
    {"id": "wire", "title": "One wire", "speed": 1.1, "takes": [
        ("So they built the cables in the air.", 0.25),
        ("A steel wire as thick as a pencil is anchored in concrete on one shore.", 0.25),
        ("A wheel carries a loop of it up and over both towers, 746 feet above the water, and down to the other shore.", 0.3),
    ]},
    {"id": "shoe", "title": "The shoe", "speed": 1.05, "takes": [
        ("There, a worker hooks the loop onto a steel shoe, and the wheel heads straight back for the next one.", 0.8),
        ("Getting halfway across took six and a half minutes.", 0.35),
    ]},
    {"id": "wheels", "title": "Two wheels", "takes": [
        ("To go faster, two wheels ran at once, each carrying several wires.", 0.25),
        ("On a good shift, they laid a thousand miles of wire.", 0.35),
    ]},
    {"id": "strands", "title": "Strands to cable", "speed": 1.05, "takes": [
        ("The wires were bundled into strands.", 0.25),
        ("Then hydraulic jacks squeezed 61 strands into one tight, round cable.", 1.2),
    ]},
    {"id": "payoff", "title": "Around the Earth", "takes": [
        ("Laid end to end, the wire in the two cables would wrap around the Earth more than three times.", 0.8),
    ]},
    {"id": "loop", "title": "Finished early", "takes": [
        ("The crew finished eight months early, and", 0.0),
    ]},
]

HIGHLIGHT = {
    "27,572": "k", "three": "k", "heavy": "k", "air": "k", "pencil": "k", "746": "k", "shoe": "k",
    "back": "k", "six": "k", "two": "k", "thousand": "k", "strands": "k", "61": "k", "round": "k",
    "earth": "k", "eight": "k",
}
