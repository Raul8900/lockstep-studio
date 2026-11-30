"""Narration script for “The Ball That Holds Up Taipei 101”.

A dated event (Typhoon Soudelor, 2015: the damper swung a full metre) → what the ball is (660
tonnes, on cables near the top) → the real one, held → the problem (wind rocks a tall tower) → the
mechanism, given time (a pendulum tuned to the sway, swinging against it) → where the energy goes
(pistons, oil, heat) → the payoff (up to 40 percent less sway) → the loop line, which the first line
completes. About 120 words. Every number and claim: docs/sources.md.
"""

VOICE = "af_heart"
SPEED = 1.1
LEAD_IN = 0.25
TAIL = 0.15

BEATS = [
    {"id": "hook", "title": "The typhoon", "takes": [
        ("Typhoon Soudelor hit Taiwan in 2015, and a steel ball inside Taipei 101 swung a full metre.", 0.5),
    ]},
    {"id": "ball", "title": "The ball", "takes": [
        ("That ball weighs 660 tonnes.", 0.2),
        ("It hangs on steel cables near the top of the tower.", 0.6),
    ]},
    {"id": "real", "title": "The real one", "takes": [
        ("This is the real one, painted gold.", 2.2),
    ]},
    {"id": "sway", "title": "The sway", "takes": [
        ("Strong wind shoves a skyscraper sideways.", 0.2),
        ("It springs back, overshoots, {p:0.1} and keeps rocking.", 0.7),
    ]},
    {"id": "mechanism", "title": "Tuned", "speed": 1.0, "takes": [
        ("The ball hangs like a giant pendulum, tuned to the tower's sway.", 0.5),
        ("When the tower leans one way, the ball swings the other, {p:0.2} and its weight pulls the tower back.", 1.2),
    ]},
    {"id": "oil", "title": "Into heat", "takes": [
        ("Below it, pistons push oil through tiny holes, {p:0.1} turning that motion into heat.", 0.9),
    ]},
    {"id": "payoff", "title": "40 percent", "takes": [
        ("It cuts the tower's sway by up to 40 percent.", 1.6),
        ("And its biggest test came when", 0.0),
    ]},
]

HIGHLIGHT = {
    "soudelor": "k", "2015": "k", "ball": "k", "metre": "k", "660": "k", "tonnes": "k", "cables": "k",
    "gold": "k", "sideways": "k", "rocking": "k", "pendulum": "k", "tuned": "k", "other": "k",
    "back": "k", "oil": "k", "heat": "k", "40": "k", "percent": "k", "test": "k",
}
