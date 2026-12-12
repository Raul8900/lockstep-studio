"""Two moons, one swatch."""
VOICE = "af_heart"
SPEED = 1.01
LEAD_IN = 0.10
TAIL = 0.38
BEATS = [
    {"id": "choose", "title": "Choose a moon", "takes": [
        ("Which moon looks brighter?", 1.25),
        ("Keep your eyes on the left one.", 0.42),
    ]},
    {"id": "turn", "title": "Turn the sky", "takes": [
        ("I'll turn the sky.", 1.18),
        ("Did that moon just get darker?", 0.72),
    ]},
    {"id": "proof", "title": "A strip of gray", "takes": [
        ("Watch this strip join the two moons.", 0.57),
        ("Now slide the skies away.", 0.84),
        ("One shade of gray, all the way across.", 0.51),
    ]},
    {"id": "cause", "title": "Brightness contrast", "takes": [
        ("Your eyes judge brightness partly by what's around it.", 0.32),
        ("That gray can look brighter against a dark sky.", 0.35),
    ]},
    {"id": "return", "title": "Wind it back", "takes": [
        ("Watch the left moon as night comes back.", 0.94),
    ]},
]
HIGHLIGHT = {w: "k" for w in ("brighter", "left", "darker", "one", "around", "dark", "night")}
