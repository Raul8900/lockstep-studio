"""Narration script for "The Night the Sky Ran the Telegraph".

The last line runs straight into the first: "…check the clock. Because" -> "In 1859, campers high in the Rockies woke to
bright daylight." The operators' lines are their own words, shortened, from G. B. Prescott's record of 2 September 1859.
"""

VOICE = "aiden"
SPEED = 1.08
LEAD_IN = 0.12
TRIES = 3
TAIL = 0.08             # the loop: the last word hands over to the first

DIRECTION = ("Tell it like a gripping true story to one friend beside a campfire: close to the microphone, real suspense, "
             "and lean on the surprising words.")

# Two men at two ends of 110 miles of wire. Each records all his lines as one performance; "wire": as if down the line.
CAST = {
    "boston": {"voice": "ryan", "wire": True, "speed": 0.98,
               "direction": "A telegraph operator in 1859, brisk, exact and quietly thrilled by what he is about to try. Formal, old-fashioned courtesy, speaking clearly down a line."},
    "portland": {"voice": "designed", "wire": True, "speed": 0.96,
                 "direction": "A man of about sixty from the coast of Maine in the nineteenth century: a warm, gravelly, deep voice, unhurried and dry, slowly amazed, almost chuckling at the end. Clear, close recording."},
}

BEATS = [
    {"id": "hook", "title": "The wrong morning", "speed": 1.05,
     "direction": "Matter of fact at first, as if nothing were odd; then the trap closes.",
     "takes": [
         ("In [1859](eighteen fifty-nine), campers high in the Rockies woke to bright daylight.", 0.24),
         ("They started making breakfast.", 0.30),
         ("It was just past midnight.", 0.45, "Lower, slower. Let it chill."),
         ("It was the northern lights, {p:=0.3} so bright you could read by them.", 0.95, "Hushed awe."),
     ]},
    {"id": "sun", "title": "Two beads of fire", "speed": 1.08,
     "direction": "Building, urgent: something is on its way.",
     "takes": [
         ("The day before, {p:=0.22} an astronomer had seen two beads of white fire burst out of the Sun.", 0.32),
         ("It had fired a cloud of electrified gas at Earth, {p:=0.28} so fast {p:=0.12} it got here in eighteen hours.", 0.6),
     ]},
    {"id": "field", "title": "The field shakes", "speed": 1.04,
     "direction": "Physical and heavy, each blow felt.",
     "takes": [
         ("When it hit, Earth's magnetic field shook.", 0.8),
         ("And every shake shoved electricity into the longest wires ever built. {p:=0.35} The telegraph.", 0.32),
     ]},
    {"id": "sparks", "title": "Sparks", "speed": 1.08,
     "direction": "Quick, amazed, nearly laughing at how mad this is.",
     "takes": [
         ("That week, machines spat fire. {p:=0.3} A spark leapt from one operator's forehead.", 0.5),
         ("The storm was fighting their batteries. {p:=0.35} So the next morning, {p:=0.2} Boston asked Portland something strange.", 0.3),
     ]},
    {"id": "talk", "title": "Boston to Portland", "speed": 1.0,
     "direction": "Very quiet, holding your breath.",
     "takes": [
         ("Please cut off your battery.", 0.35, {"as": "boston"}),
         ("I will do so.", 0.45, {"as": "portland"}),
         ("With no battery, {p:=0.45} the line should have gone dead.", 1.2),
         ("We are working with the aid of the aurora alone. {p:=0.5} How do you receive my writing?", 0.4, {"as": "boston"}),
         ("Very well indeed. {p:=0.45} Much better than when the batteries were on.", 0.45, {"as": "portland"}),
         ("For two hours, {p:=0.3} they talked on nothing but the sky.", 1.0, "Wonder, smiling. Slow on the last three words."),
     ]},
    {"id": "now", "title": "It is not over", "speed": 1.07,
     "direction": "Grave and close, a warning.",
     "takes": [
         ("In [1989](nineteen eighty-nine), {p:=0.18} a solar storm half as strong blacked out Quebec.", 0.35),
         ("In [2012](twenty twelve), {p:=0.25} one just as strong crossed Earth's path. {p:=1.10} A week earlier, {p:=0.22} it would have hit us, {p:=0.28} and it could have shut down everything that plugs into a wall.", 0.42),
     ]},
    {"id": "loop", "title": "Check the clock", "speed": 1.05,
     "direction": "Dry, warm, a private joke; the last word hangs, unfinished, leading straight on.",
     "takes": [
         ("So if you ever wake up, {p:=0.32} and it looks like morning, {p:=0.32} check the clock. {p:=0.25} Because", 0.04),
     ]},
]

HIGHLIGHT = {w: "k" for w in ("daylight", "breakfast", "midnight", "read", "fire", "sun", "eighteen", "shook", "electricity", "telegraph", "forehead",
                               "strange", "dead", "two", "sky", "quebec", "week", "wall", "clock")}
