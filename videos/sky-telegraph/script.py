"""Narration script for "He Got Shocked by the Sky" (videos/sky-telegraph), version 3.

Written to be watched to the end, after version 2 was called bland. It opens on the strangest true thing in the story (a man's forehead,
a spark), keeps one question open all through (how is he not dead?), lets the 1859 telegraph call play as a call, and ends in the
viewer's own room. The last line runs straight into the first: "Which is insane, because" -> "In 1859, a spark shot out of this man's
forehead." The operators' lines are their own words, shortened, from G. B. Prescott's record of 2 September 1859.
"""

VOICE = "aiden"         # version 1's narrator, whose voice was right; what was wrong, his melody, is settled by the engine
SPEED = 1.12
LEAD_IN = 0.05
TRIES = 3
TAIL = 0.05             # the loop: the last word hands over to the first

# Two men at two ends of 110 miles of wire. Each records all his lines as one performance; "wire": as if down the line.
CAST = {
    "boston": {"voice": "designed", "wire": True, "speed": 0.98,
               "direction": "A man of about thirty-five from Boston: a plain, dry, medium-pitched voice. He speaks quietly and evenly, as to a colleague at work: matter of fact, unhurried, level tone, no acting. Clear, close recording."},
    "portland": {"voice": "designed", "wire": True, "speed": 0.98,
                 "direction": "A man of about sixty from the coast of Maine: a warm, slightly gravelly, low voice. He speaks quietly and plainly, as at work: unhurried, dry, level tone, no acting. Clear, close recording."},
}

BEATS = [
    {"id": "hook", "title": "The spark", "takes": [
        ("In [1859](eighteen fifty-nine), a spark shot out of this man's forehead.", None),
        ("There wasn't a single power station on Earth. His telegraph ran on jars of acid.", None),
        ("That spark came from the sky.", None),
        ("And that was the small storm.", 0.30),
    ]},
    {"id": "sun", "title": "Two lights on the Sun", "takes": [
        ("Four days later, an astronomer is sketching sunspots, when two blinding lights burst out of the Sun.", None),
        ("It's just thrown a billion tons of electrified gas. Straight at us.", 0.35),
    ]},
    {"id": "night", "title": "Breakfast at midnight", "takes": [
        ("That night, campers in the Rockies wake up to daylight, and start making breakfast.", None),
        ("It's midnight.", 1.5),
        ("The storm's shaking Earth's magnetic field so hard, the telegraph wires are filling up with electricity.", None),
        ("Our guy got the small one.", 0.15476),
    ]},
    {"id": "talk", "title": "Boston to Portland", "takes": [
        ("Next morning, Boston messages Portland.", 0.25),
        ("Please cut off your battery.", 0.25, {"as": "boston"}),
        ("I will do so.", 0.40, {"as": "portland"}),
        ("No battery. That wire should be dead.", 1.1),
        ("How do you receive my writing?", 0.30, {"as": "boston"}),
        ("Very well indeed.{p:=0.45} Much better than when the batteries were on.", 0.30, {"as": "portland"}),
        ("For two hours, they ran the telegraph on the sky.", 0.45),
    ]},
    {"id": "now", "title": "Everything plugged in", "takes": [
        ("Which was great, in [1859](eighteen fifty-nine). Now look at everything plugged in around you.", None),
        ("In [1989](nineteen eighty-nine), a smaller storm hit Quebec. Six million people went dark, in under two minutes.", None),
        ("In [2012](twenty twelve), the Sun threw a full-size one. It missed us by a week.", None),
        ("If it hadn't? No lights. No phone. You couldn't even flush the toilet.", 0.35),
    ]},
    {"id": "loop", "title": "Eighteen hours", "takes": [
        ("There will be another one. We'd get maybe eighteen hours' warning.", 0.35),
        ("And the guy with the spark? Totally fine. Which is insane, because", 0.03),
    ]},
]

HIGHLIGHT = {w: "k" for w in ("spark", "forehead", "power", "acid", "sky", "small", "blinding", "billion", "straight", "daylight", "breakfast", "midnight", "magnetic", "electricity",
                               "dead", "better", "two", "everything", "dark", "week", "lights", "phone", "toilet", "eighteen", "fine")}
