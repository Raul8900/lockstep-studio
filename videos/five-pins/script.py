"""Narration script for "Five Pins Hold Your Door Shut".

The last line runs straight into the first: "…try not to think about it, because" -> "Right now, five tiny pins…".
"""

VOICE = "aiden"
SPEED = 1.12
PERFORM = "line"        # recorded before a beat became one reading; its takes are kept
LEAD_IN = 0.12
TAIL = 0.10             # the loop: the last word hands over to the first

DIRECTION = ("Tell it like a gripping secret to one friend: close to the microphone, confident and quick, real suspense, "
             "and lean on the surprising words.")

BEATS = [
    {"id": "hook", "title": "Five tiny pins", "speed": 1.15,
     "direction": "Start immediately, intense and intimate, as if you just noticed something unsettling.",
     "takes": [
         ("Right now, five tiny pins are keeping your front door locked.", 0.22),
         ("And every one of them is already cut in two.", 1.05),
     ]},
    {"id": "cuts", "title": "Jammed", "speed": 1.05,
     "direction": "Leaning in, showing something small and violent.",
     "takes": [
         ("Springs shove the top pieces down, into the part that turns, and jam it.", 1.0),
     ]},
    {"id": "wrong", "title": "The wrong key", "speed": 1.08,
     "direction": "Playful suspense, then the disappointment.",
     "takes": [
         ("Slide in the wrong key.", 1.1),
         ("Every cut has to land on one line. This one's too high. This one's too low.", 0.40),
         ("One pin off by four sheets of paper, and the lock won't budge.", 0.8),
     ]},
    {"id": "right", "title": "The right key", "speed": 1.0,
     "direction": "Quiet and tense, building anticipation, slower.",
     "takes": [
         ("Now, your key.", 1.1),
         ("Each notch fits one pin.", 0.30),
         ("One. {p:=0.30} Two. {p:=0.19} Three. {p:=0.11} Four. {p:=0.07} Five.", 0.435),
         ("Five cuts. {p:0.25} One straight line.", 1.3, "Start with a crisp, clear F."),
     ]},
    {"id": "turn", "title": "Nothing in the way", "speed": 1.05,
     "direction": "Awed relief, a smile in the voice.",
     "takes": [
         ("And suddenly, nothing is in the way.", 1.5),
     ]},
    {"id": "yale", "title": "1861", "speed": 1.12,
     "direction": "Impressed, matter of fact.",
     "takes": [
         ("It's the same trick Linus Yale drew in 1861.", 0.55),
     ]},
    {"id": "twist", "title": "The lock never saw your key", "speed": 1.05,
     "direction": "Lower your voice: the unsettling part, said slowly and close, letting it sink in.",
     "takes": [
         ("But the lock never saw your key. It only felt five pins line up.", 0.45),
         ("Whatever lines them up opens it.", 0.85),
     ]},
    {"id": "loop", "title": "Lock up", "speed": 1.12,
     "direction": "Dry and teasing; the last word hangs, unfinished.",
     "takes": [
         ("So lock up, walk away, and try not to think about it, because", 0.05),
     ]},
]

HIGHLIGHT = {
    "five": "k", "two": "k", "down": "k", "jam": "k", "wrong": "k", "line": "k", "high": "k", "low": "k", "paper": "k",
    "nothing": "k", "1861": "k", "never": "k", "whatever": "k", "think": "k",
}
