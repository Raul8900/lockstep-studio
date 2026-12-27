"""Narration script for "The Night the Sky Ran the Telegraph".

The last line runs straight into the first: "…check the clock. Because" -> "In 1859, campers high in the Rockies woke to
bright daylight." The operators' lines are their own words, shortened, from G. B. Prescott's record of 2 September 1859.

Told plainly, on purpose. The first version was directed line by line ("let it chill", "hushed awe") and came out acted; the
person's note was "the intonation is too much". Now one designed voice talks: each beat is a single calm reading, the pauses
between sentences are the speaker's own (None), and only the pauses the picture needs are set.
"""

VOICE = "designed"
NARRATOR = ("A man in his mid-forties with a warm, slightly husky, low voice. American. He talks the way a good documentary narrator talks off duty: "
            "relaxed, matter of fact, unhurried, level tone, natural everyday phrasing, sentences settling low at the end. Close, dry recording.")
SPEED = 1.03
LEAD_IN = 0.12
TRIES = 3
TAIL = 0.08             # the loop: the last word hands over to the first

# Two men at two ends of 110 miles of wire. Each records all his lines as one performance; "wire": as if down the line.
CAST = {
    "boston": {"voice": "designed", "wire": True, "speed": 0.98,
               "direction": "A man of about thirty-five from Boston: a plain, dry, medium-pitched voice. He speaks quietly and evenly, as to a colleague at work: matter of fact, unhurried, level tone, no acting. Clear, close recording."},
    "portland": {"voice": "designed", "wire": True, "speed": 0.98,
                 "direction": "A man of about sixty from the coast of Maine: a warm, slightly gravelly, low voice. He speaks quietly and plainly, as at work: unhurried, dry, level tone, no acting. Clear, close recording."},
}

BEATS = [
    {"id": "hook", "title": "The wrong morning", "takes": [
        ("In [1859](eighteen fifty-nine), campers high in the Rockies woke to bright daylight, and started making breakfast.", None),
        ("It was just past midnight.", 0.55),
        ("They'd been woken by the northern lights, so bright you could read by them.", 0.80),
    ]},
    {"id": "sun", "title": "Two beads of fire", "takes": [
        ("The day before, an astronomer had seen two beads of white fire burst from the Sun.", None),
        ("With them came a cloud of electrified gas, aimed at Earth.", None),
        ("It usually takes days to get here. This one took eighteen hours.", 0.45),
    ]},
    {"id": "field", "title": "The field shakes", "takes": [
        ("When it hit, Earth's magnetic field shook.", 0.75),
        ("And a shaking magnetic field pushes electricity through any long wire. In [1859](eighteen fifty-nine), that meant the telegraph.", 0.30),
    ]},
    {"id": "sparks", "title": "Sparks", "takes": [
        ("That week, telegraph machines had been spitting sparks. One jumped from an operator's forehead.", 0.45),
        ("The storm kept fighting their batteries. So that Friday morning, Boston asked Portland something strange.", 0.35),
    ]},
    {"id": "talk", "title": "Boston to Portland", "takes": [
        ("Please cut off your battery.", 0.35, {"as": "boston"}),
        ("I will do so.", 0.45, {"as": "portland"}),
        ("With no battery, the line should have gone dead.", 1.2),
        ("We are working with the aid of the aurora alone. How do you receive my writing?", 0.45, {"as": "boston"}),
        ("Very well indeed. Much better than when the batteries were on.", 0.45, {"as": "portland"}),
        ("For two hours, they talked on nothing but the sky.", 0.95),
    ]},
    {"id": "now", "title": "It is not over", "takes": [
        ("In [1989](nineteen eighty-nine), a solar storm half as strong blacked out Quebec.", None),
        ("In [2012](twenty twelve), one just as strong crossed Earth's path.", 0.70),
        ("A week earlier, it would have hit us, and it could have shut down everything that plugs into a wall.", 0.45),
    ]},
    {"id": "loop", "title": "Check the clock", "takes": [
        ("So if you ever wake up and it looks like morning, check the clock. Because", 0.04),
    ]},
]

HIGHLIGHT = {w: "k" for w in ("daylight", "breakfast", "midnight", "read", "fire", "sun", "cloud", "eighteen", "shook", "electricity", "telegraph", "forehead",
                               "strange", "dead", "aurora", "two", "sky", "quebec", "week", "wall", "clock")}
