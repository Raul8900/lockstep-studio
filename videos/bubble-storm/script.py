"""Narration script for "The Storm on a Soap Bubble".

The last line runs straight into the first: "…next time you blow one, remember:" -> "This planet has less than a minute to live."
"""

VOICE = "aiden"
SPEED = 1.08
PERFORM = "line"        # recorded before a beat became one reading; its takes are kept
LEAD_IN = 0.15
TRIES = 2
TAIL = 0.10             # the loop: the last word hands over to the first

DIRECTION = ("Tell it like a gripping secret to one friend: close to the microphone, hushed awe, real suspense, "
             "and lean on the surprising words.")

BEATS = [
    {"id": "hook", "title": "A planet", "speed": 1.05,
     "direction": "Quiet and grave, like the opening of a space film.",
     "takes": [
         ("This planet has less than a minute to live.", 0.65),
     ]},
    {"id": "storms", "title": "Its storms", "speed": 1.08,
     "direction": "Awed, building, as if flying over it.",
     "takes": [
         ("Storms are tearing around it, swallowing each other whole.", 0.5),
     ]},
    {"id": "reveal", "title": "One hand", "speed": 1.05,
     "direction": "Playful suspense, then a soft, smiling reveal.",
     "takes": [
         ("But you could hold the whole thing in one hand.", 1.15),
         ("It's a soap bubble.", 0.75, "Soft and delighted, almost a whisper."),
     ]},
    {"id": "real", "title": "Real storms", "speed": 1.08,
     "direction": "Impressed, leaning in: this part is true and it is stranger than it sounds.",
     "takes": [
         ("And those storms are real.", 0.25),
         ("Physicists watched them spin up on a bubble. The faster one grew, the stronger it got.", 0.35),
         ("Then they looked at a hundred and seventy-one hurricanes and typhoons.", 0.45),
         ("Same pattern.", 1.1, "Two flat, amazed words. Let them land."),
     ]},
    {"id": "colour", "title": "The countdown", "speed": 1.03,
     "direction": "Slower, showing something beautiful and doomed, very close.",
     "takes": [
         ("And the colours? They're its countdown.", 0.5),
         ("There's no dye. Each one is a thickness.", 0.65),
         ("Blue. {p:=0.45} Gold. {p:=0.45} Silver.", 0.7),
     ]},
    {"id": "drain", "title": "The black", "speed": 1.0,
     "direction": "Lower and slower: something is going wrong, and it cannot be stopped.",
     "takes": [
         ("Thinner and thinner, as the soap slides down.", 0.45),
         ("Until the top turns black.", 1.0, "Almost a whisper."),
         ("That's not a hole. It's soap so thin, light stops bouncing off it.", 0.4),
         ("And once the black spreads", 2.3, "Rising, then cut off, unfinished."),
     ]},
    {"id": "loop", "title": "Every bubble", "speed": 1.05,
     "direction": "Warm, quiet wonder; the last word hangs, unfinished.",
     "takes": [
         ("Every bubble you ever popped had its own weather.", 0.45),
         ("So next time you blow one, remember:", 0.05),
     ]},
]

HIGHLIGHT = {w: "k" for w in ("planet", "minute", "storms", "hand", "bubble", "real", "faster", "stronger", "hurricanes", "pattern",
                               "countdown", "thickness", "blue", "gold", "silver", "black", "thin", "weather")}
