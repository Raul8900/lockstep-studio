"""Narration script for “Gears Inside Gears”.

A dated fact (the 1940 Oldsmobile) → the real cutaway as proof → the mechanism, given time (sun,
planets, ring; hold the ring: 3 in, 1 out; lock two parts: 1 in, 1 out) → how it holds and locks
(oil squeezes clutch plates; a shift is one letting go as another grabs) → the turn: sitting still in
Drive (the torque converter: at idle the oil's push is too weak to beat the brake) → the payoff: ten gears from four of these sets. About 140 words.
Every number and claim: docs/sources.md.
"""

VOICE = "af_heart"
SPEED = 1.15
LEAD_IN = 0.25
TAIL = 1.6

BEATS = [
    {"id": "hook", "title": "The first one", "speed": 1.2, "takes": [
        ("The 1940 Oldsmobile was the first mass-produced car that could change gear by itself.", 0.30),
    ]},
    {"id": "inside", "title": "Cut open", "takes": [
        ("Cut it open: no sliding gears.", 0.15),
        ("Just gears, hidden inside gears.", 1.00),
    ]},
    {"id": "set", "title": "Sun, planets, ring", "speed": 1.1, "takes": [
        ("A sun gear in the middle. {p:0.1} Planets around it. {p:0.1} And a ring around them.", 0.30),
    ]},
    {"id": "low", "title": "Hold the ring", "speed": 1.0, "takes": [
        ("Hold the ring still, and the planets crawl around inside it.", 0.30),
        ("Three turns in, one turn out. {p:0.25} First gear.", 1.20),
    ]},
    {"id": "direct", "title": "Lock two parts", "speed": 1.0, "takes": [
        ("Lock any two parts together, and it all spins as one.", 0.25),
        ("One turn in, one out.", 0.60),
    ]},
    {"id": "clutch", "title": "Oil does the holding", "takes": [
        ("Valves sense speed and throttle, and send oil to squeeze clutch plates.", 0.25),
        ("One lets go, another grabs. {p:0.2} That's a shift.", 0.45),
    ]},
    {"id": "converter", "title": "Sitting still in Drive", "takes": [
        ("At a red light, the engine just flings oil at a second fan.", 0.20),
        ("At idle, that push is too weak to beat your brake.", 1.10),
    ]},
    {"id": "payoff", "title": "Ten from four", "takes": [
        ("Ford and GM's ten-speed uses just four of these sets.", 0.35),
        ("Ten gears, {p:0.15} from four.", 0.0),
    ]},
]

HIGHLIGHT = {
    "1940": "k", "itself": "k", "hidden": "k", "sun": "k", "planets": "k", "ring": "k", "crawl": "k",
    "three": "k", "first": "k", "weak": "k", "lock": "k", "oil": "k", "shift": "k", "fan": "k",
    "brake": "k", "four": "k", "ten": "k",
}
