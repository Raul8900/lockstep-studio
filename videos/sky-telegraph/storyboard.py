"""Storyboard for “The Night the Sky Ran the Telegraph”, read by `lockstep docs`."""

COLOUR_LANGUAGE = "Crimson and green = the aurora's own colours (oxygen high and low) · White-gold in a wire = current from the sky · Warm gold = the key word, and who is speaking down the line."


def sequences(at, S, dur):
    CG = "Path traced (cg/{}.py); the sky is computed curtain by curtain and lights the scene."
    LT = "Computed light (cg/{}.py, engine/light)."
    cut = {  # the shots' own cues (cg/*.py)
        "s02": at("hook", "and") + .02, "s03": at("hook", "it") - .10, "s04": at("hook", "they'd") - .10, "s05": at("hook", "them", 1, "t1") + .10,
        "s06": at("sun", "burst") - .10, "s07": at("sun", "aimed") - .08, "s08": at("field", "hit") - .12, "s09": at("field", "pushes") - .10,
        "s10": at("field", "telegraph", 1, "t1") + .12, "s11": at("sparks", "one") - .12, "s11b": at("sparks", "storm") - .10, "s12": at("sparks", "so") - .08,
        "s13": at("talk", "battery", 1, "t1") + .22, "s14": at("talk", "working") - .42, "s14b": at("talk", "very") - .12, "s15": at("talk", "much") - .10,
        "s16": at("now", "in") - .10, "s17": at("now", "in", 2) - .10, "s18": at("now", "hit") - .10, "s19": at("loop", "so") - .12}
    shots = [
     ("s01", "A wrong morning", "A camp by a mountain lake at night, bright as day under a crimson and green sky, all of it mirrored in the water.", CG.format("s01_camp"),
      "Slow push over the lake.", "None.", "Under way on frame one.", "Hard cut.", "Fire, air, a swell.", "Stop the thumb: what is wrong with this picture?"),
     ("s02", "Breakfast", "Bacon in a pan on the fire, a coffee pot, men in 1859 clothes up and pointing.", CG.format("s02_breakfast"), "Low slide.", "None.", "The pan on “breakfast”.", "Hard cut.",
      "Crackle and sizzle.", "The absurd detail that makes it true."),
     ("s03", "Past midnight", "A gold watch: five past twelve.", CG.format("s03_watch"), "Macro push.", "None.", "Read on “midnight”.", "Cut on an indrawn breath.", "Ticking, one heartbeat.", "The trap closes."),
     ("s04", "The crown", "Straight up: rays closing on one point overhead.", CG.format("s04_crown"), "Tilt up and slow roll.", "None.", "Held after “lights”.", "Hard cut.", "The widest swell.", "Awe."),
     ("s05", "His drawing", "Carrington's own drawing of the spots; the two patches he marked take light.", "carrington-plate (1859, public domain), lit and filmed in 3D.", "Push into the spots.",
      "His name and the date.", "They light on “beads”.", "Match cut: the two patches become the two ribbons.", "Paper, two glass notes.", "Evidence."),
     ("s06", "Two beads of fire", "The Sun's surface with the spot group he drew: two ribbons of white fire between the spots, loops, the cloud thrown off.", LT.format("s06_sun"), "Pull back fast.", "None.",
      "The fire on “burst”; the cloud leaves on “came”.", "Hard cut.", "Breath, hit, rush.", "Scale."),
     ("s07", "Eighteen hours", "The cloud crossing the dark, from the Sun's side, to a small blue Earth.", LT.format("s07_cloud"), "Rides the front.", "Hours counting to 18.", "18 on “eighteen”.", "Hard cut on the hit.", "Eighteen ticks, a rise.", "Speed, felt."),
     ("s08", "The hit", "The cloud piles up in a bright bow in front of the field; the field is pressed in on that side and rings like a struck bell (held).", LT.format("s08_strike"), "Orbit in.", "None.",
      "The hit on “hit”; it rings after “shook”.", "Hard cut.", "The one great hit, then a long rumble.", "The cause, seen."),
     ("s09", "Any long wire", "Poles and wire under the red sky; the wire brightens and dims as the current swings.", CG.format("s09_wire"), "Low flight along the line.", "None.",
      "It glows from “electricity”.", "Hard cut.", "A hum and three passes.", "From space to a thing you can touch."),
     ("s10", "Spitting sparks", "A telegraph key under an operator's hand; each time it opens, a white arc and a shower of sparks between its contacts.", CG.format("s10_sparks"), "Close.", "None.", "An arc on each break.", "Hard cut.", "Arcs, sizzle.", "Danger."),
     ("s11", "The forehead", "An operator against a red window, a hand on the sounder's iron plate, his brow at the ground wire; a spark two or three centimetres long.", CG.format("s11_forehead"), "Slow push.", "Place and date.",
      "The spark on “jumped”.", "Hard cut.", "A crack and a low hit.", "The detail they will repeat."),
     ("s11b", "The fight", "The battery's wire over a compass: the needle swings east, west, east as the storm pulls with and against the battery.", CG.format("s11b_fight"), "Push in from above.", "None.", "It turns over on “fighting”.", "Hard cut.",
      "Hum, a needle's tick.", "The question behind the idea."),
     ("s12", "Boston asks", "Friday, half past eight in the morning: a hand on a brass key taps the words in American Morse.", CG.format("s12_boston"), "Macro slide.", "Place, date, and who speaks.", "The key sends the very words.", "Hard cut.",
      "The key, and nothing else.", "A calm after the fire."),
     ("s13", "The dead line", "Portland: the wire is lifted off the battery and set on the post that goes to the ground. Everything still (held).", CG.format("s13_portland"), "Hold.", "Place, “to the ground”, and who speaks.",
      "The wire lands on “battery”; silence through “dead”.", "Hard cut.", "No music at all.", "The question: will it work?"),
     ("s14", "It wakes", "The sounder hammers with no battery; the current comes in along the street's line, down to the desk.", CG.format("s14_wakes"), "Along the wire, out.", "FROM BOSTON.", "The first click breaks the silence.", "Hard cut.",
      "Morse; the music returns under it.", "The payoff."),
     ("s14b", "Very well indeed", "Boston's sounder answers.", CG.format("s14b_reply"), "Close.", "FROM PORTLAND.", "The clicks spell the words.", "Hard cut.", "Morse.", "Delight."),
     ("s15", "Nothing but the sky", "The coast from space that morning: Boston and Portland joined by one thread of light, the aurora drawn in to the north (held).", LT.format("s15_coast"), "Glide.", "Two names; “the aurora is drawn in: daylight hid it”.",
      "Held after “sky”.", "Hard cut.", "The widest swell since the crown.", "Wonder."),
     ("s16", "Quebec", "Quebec's old town and the Chateau Frontenac under the aurora, in winter, go dark block by block.", CG.format("s16_quebec"), "Crane up.", "Place and date.", "The dark starts on “blacked”.", "Hard cut.", "A hum that stops; breakers.", "It is about us."),
     ("s17", "2012", "The eruption of 23 July 2012.", "cme-2012 (NASA, STEREO-A, public domain).", "The film's own.", "Date and source.", "The blast on “crossed”.", "Hard cut.", "Rumble, a rise.", "Evidence."),
     ("s18", "Everything that plugs in", "The night side of the Earth; its city lights go out in a wave.", LT.format("s18_blackout") + " City lights: NASA Black Marble.", "Slow orbit.", "None.", "The wave starts on “shut”.", "Hard cut.", "Breakers, falling.", "The stake."),
     ("s19", "Check the clock", "A clock on a dark sill at five past midnight, a red morning in the window; out over the sill to the first frame.", CG.format("s19_window"), "Push through the window.", "None.", "Arrives on frame one on “because”.", "Loop.",
      "Ticking; the fire again.", "Send them round once more."),
    ]
    starts = [cut.get(s[0], 0.0) for s in shots] + [dur]
    return [(s[1], starts[i], starts[i + 1]) + s[2:] for i, s in enumerate(shots)]
