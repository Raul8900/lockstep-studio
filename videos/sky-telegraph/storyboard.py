"""Storyboard for “He Got Shocked by the Sky”, read by `lockstep docs`."""

COLOUR_LANGUAGE = "Crimson and green = the aurora's own colours (oxygen high and low) · Blue-white = the spark · White-gold in a wire = current from the sky · Lamplight and screens = now, until they go out · Pale gold = the key word, and who is speaking down the line."


def sequences(at, S, dur):
    CG = "Path traced (cg/{}.py); the sky is computed curtain by curtain and lights the scene."
    LT = "Computed light (cg/{}.py, engine/light)."
    h, s, n, k, w, l = (lambda b: lambda x, i=1, e="t0": at(b, x, i, e))("hook"), *((lambda b: lambda x, i=1, e="t0": at(b, x, i, e))(b) for b in ("sun", "night", "talk", "now", "loop"))
    C = "Hard cut."
    rows = [  # start, title, picture, made with, move, on screen, cue, cut, sound, why
        (0.0, "The spark", "A telegraph operator of 1859, his brow on a wire, an arc from it to a brass instrument, a red sky in the window.", CG.format("s01_spark"), "Push in.", "His name.", "In the air on frame one; again on “spark” and “forehead”.", C, "Arcs, a hit.", "Stop the thumb: how is he not dead?"),
        (0.90, "In the window", "The same man, black against the red window, struck twice more.", CG.format("s01b_dark"), "Pull back.", "None.", "The arc on “spark” and “forehead”.", C, "Arcs, a rush.", "Where he is: under that sky."),
        (h("this") - .10, "The jolt", "His face as the last one throws him back, hair on end.", CG.format("s01_spark"), "Follow him.", "None.", "He jumps on “forehead”.", C, "A hit.", "It hurt."),
        (h("there") - .06, "Nothing plugged in", "A telegraph key throws sparks under a hand.", CG.format("s10_sparks"), "Macro push.", "None.", "An arc on each break.", C, "Arcs, sizzle.", "It is impossible."),
        (h("his") - .06, "Jars of acid", "Glass jars, zinc, bubbles, the wire that leaves them.", CG.format("s11_jars"), "Slide along.", "None.", "The jars on “jars”.", C, "Fizz, a hum.", "What a telegraph ran on; needed later."),
        (h("that") - .06, "It came from the sky", "Past his shoulder, out through the window, up into the aurora.", CG.format("s01c_sky"), "One flight.", "The date: the first storm.", "The sky swells on “small”.", C, "Rush, a boom.", "The promise of a bigger one."),
        (s("four") - .10, "Sunspots", "The great group of spots itself, laid out from his drawing.", LT.format("s04b_spots"), "Push in.", "None.", "Under way.", C, "A rumble, a rush.", "What he was looking at."),
        (s("astronomer") - .22, "His drawing", "Carrington's own drawing of the spots; two patches take light.", "carrington-plate (1859, public domain), lit and filmed in 3D.", "Push into the spots.", "His name and the date.", "They light on “two”.", "Match cut to the Sun.", "Paper, two glass notes.", "Evidence."),
        (s("burst") - .10, "Two blinding lights", "The spots he drew: ribbons of white fire, loops, the cloud thrown off.", LT.format("s06_sun"), "Pull back fast.", "None.", "The fire on “burst”.", C, "Breath, hit, rush.", "Scale."),
        (s("billion") - .10, "Straight at us", "The cloud falls on a small blue Earth.", LT.format("s07_cloud"), "Rides the front.", "“Reaches Earth in” 18 hours, running down.", "One hour left at the cut.", C, "Ticks, a rise.", "A countdown."),
        (n("that") - .10, "Daylight", "The camp lit like morning under the brightest sky.", CG.format("s02a_dawn"), "Down from the sky.", "Place and date.", "Under way.", C, "A swell, a fire.", "Why they thought it was day."),
        (n("and") - .04, "Breakfast", "Bacon in a pan, a coffee pot, men up and pointing.", CG.format("s02_breakfast"), "Low slide.", "None.", "The pan on “breakfast”.", C, "Crackle and sizzle.", "The absurd detail."),
        (n("it's") - .10, "Midnight", "A gold watch: just past twelve.", CG.format("s03_watch"), "Macro push.", "None.", "Read on “midnight”.", "Cut on an indrawn breath.", "Ticking, one heartbeat.", "The trap closes."),
        (n("midnight", 1, "t1") + .14, "That sky", "The camp under a crimson sky, mirrored in the lake (held).", CG.format("s01_camp"), "Tilt up.", "None.", "No words.", C, "The widest swell.", "Awe."),
        (n("storm's") - .30, "The hit", "The cloud crushes the lines of the Earth's field, which ring.", LT.format("s08_strike"), "Orbit in.", "None.", "The hit before “shaking”.", C, "The one great hit.", "The cause, seen."),
        (n("telegraph") - .22, "The wires fill", "Poles and wire under the red sky; the current swells, dies, turns.", CG.format("s09_wire"), "Low flight along the line.", "None.", "It glows on “filling” and “electricity”.", C, "A hum and two passes.", "From space to a thing you can touch."),
        (n("our") - .14, "He got the small one", "His eye, his brow, the arc.", CG.format("s01d_again"), "Push.", "None.", "The arc on “guy”.", C, "A crack.", "One more turn of the screw."),
        (k("next") - .10, "Boston asks", "Half past eight in the morning: a hand on a brass key.", CG.format("s12_boston"), "Macro slide.", "Boston; “their real words, from 1859”.", "The key sends the very words.", C, "The key, and nothing else.", "A calm after the fire."),
        (k("battery", 1, "t1") + .16, "The dead wire", "Portland: the wire comes off the battery and goes to the ground's post. Nothing moves (held).", CG.format("s13_portland"), "Hold.", "Boston: “working with the aid of the aurora alone”.", "Silence after “dead”.", C, "No music at all.", "Will it work?"),
        (k("how") - .42, "It wakes", "The sounder hammers with no battery.", CG.format("s14_wakes"), "Along the wire, out.", "BOSTON.", "The first click breaks the silence.", C, "Morse; the music returns.", "The payoff."),
        (k("very") - .12, "Much better", "Boston's sounder answers.", CG.format("s14b_reply"), "Slow slide.", "PORTLAND.", "The clicks spell the words.", C, "Morse.", "Delight."),
        (k("for") - .10, "On the sky", "The coast from space: Boston and Portland joined by one thread of light.", LT.format("s15_coast"), "Glide.", "Two names; “the aurora, hidden by daylight”.", "The thread on “telegraph”.", C, "The widest swell since the camp.", "Wonder."),
        (w("which") - .08, "Everything plugged in", "Plug by plug along a power strip; then a laptop, a phone, a lamp, a city.", CG.format("s20_room"), "Slide, then rises off the plugs.", "None.", "The room opens on “around you”.", C, "A hum, a switch.", "It is about you."),
        (w("in", 3) - .10, "Quebec", "Quebec's old town goes dark block by block.", CG.format("s16_quebec"), "Crane up.", "Place and date.", "The dark starts on “went”.", C, "Breakers.", "It has happened."),
        (w("in", 5) - .10, "2012", "The eruption of 23 July 2012.", "cme-2012 (NASA, public domain).", "The film's own.", "Date and source.", "The cloud on “missed”.", C, "Rumble, a rush.", "Evidence."),
        (w("if") - .10, "If it hadn't", "The night side of the Earth; its lights go out.", LT.format("s18_blackout") + " City lights: NASA Black Marble.", "Slow orbit.", "None.", "The wave starts at once.", C, "Breakers, falling.", "The stake."),
        (w("no") - .10, "No lights, no phone", "The same desk: the lamp and the city go, then the phone.", CG.format("s20b_dark"), "Push.", "None.", "Each goes on its word.", C, "A clunk, a click.", "Your room."),
        (w("you", 2) - .08, "No flush", "A toilet under a red window; the lever goes down, nothing comes.", CG.format("s21_toilet"), "Hold.", "“No power, no pumps”.", "The lever on “flush” and “toilet”.", C, "The lever, and silence.", "The laugh that makes it stick."),
        (l("there") - .10, "Another one", "The Sun, close, loading up.", LT.format("s22_next"), "Push.", "None.", "Under way.", C, "A low swell.", "It is coming."),
        (l("we'd") - .10, "Eighteen hours", "The phone: a solar storm, eighteen hours.", CG.format("s22b_warning"), "Push.", "None.", "The alert on “maybe”.", C, "An alert's chime.", "What it would look like."),
        (l("and") - .10, "Smoking", "The man against the window as at the start, his hair on end and smoking.", CG.format("s23b_smoke"), "Push.", "None.", "Under way.", C, "A sizzle.", "Was he all right?"),
        (l("totally") - .08, "Totally fine", "The man, hair on end, blinks, and leans in again.", CG.format("s23_fine"), "Back to the first frame.", "None.", "The arc on the last frame.", "Loop.", "A rise, an arc.", "The answer, the joke, and round again."),
    ]
    ends = [r[0] for r in rows[1:]] + [dur]
    return [(r[1], r[0], e) + r[2:] for r, e in zip(rows, ends)]
