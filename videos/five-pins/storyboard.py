"""Storyboard for “Five Pins Hold Your Door Shut”. Read by `lockstep docs`; every time is looked up from a spoken word."""

COLOUR_LANGUAGE = "Gold = the piece of a pin below its cut (and the key words) · Steel = the piece above it · Red line = blocked · Green line = free."


def sequences(at, S, dur):
    PT = "Path traced from code (cg/{}.py): nothing downloaded."
    return [
     ("The keyhole opens", 0.0, S("cuts"),
      "A brass keyhole with something glowing inside; the lock splits open and five pins stand in the dark; each parts at its cut.",
      PT.format("s1_hook"), "Already moving: past the keyhole, round to the side, then a push in on “cut in two”.",
      "Five short marks, one at each cut, each at its own height.",
      "The pins light on “five tiny pins”; the cuts part on “cut”; the marks land in the held second.",
      "Hard cut.", "A rush in, five clicks, a clack and a ring on “cut”, five glass taps.",
      "A stake that is theirs, then a paradox."),
     ("Jammed", S("cuts"), S("wrong"), "Springs draw the steel pieces back and drive them down across the edge of the cylinder.",
      PT.format("s2_cuts"), "Close on the springs, down with the strike, then round to the open end of the cylinder, where its turning shows.", "None.",
      "Five strikes from “down”; the red edge draws on “part that turns”; two knocks on “jam”.", "Hard cut.",
      "Coils, five clacks, dull knocks.", "Show the cut doing its job."),
     ("The wrong key", S("wrong"), at("wrong", "one", 2) - 0.12, "The key slides in; the pins ride its teeth and miss the line.",
      PT.format("s3_wrong"), "With the tip of the key, then in to each miss.", "TOO HIGH and TOO LOW, pinned to the two cuts.",
      "The line flares on “land”; each word lands on “high” and “low”.", "Hard cut.", "A scrape with nine small clicks; two dead knocks.",
      "State the goal, then miss it."),
     ("Four sheets of paper", at("wrong", "one", 2) - 0.12, S("right"), "One pin a hair over the line, four sheets of paper beside the gap.",
      PT.format("s4_paper"), "The closest shot of the video.", "A pointer: 0.38 mm.", "A sheet for each step after “four”.", "Hard cut.",
      "Four paper slides, two knocks.", "Make the size of a miss something they have held."),
     ("Your key", S("right"), S("turn"), "The right key; five cuts come onto one line; the line turns green.",
      PT.format("s5_right"), "With the key, then along the count, then back to all five.", "The numbers 1 to 5 over their pins (captions step aside).",
      "Each number on its word; the green runs across on “one straight line”, then holds.", "Hard cut.",
      "Five clicks up a scale; the music leaves; a breath, a low hit and two glass notes.", "The payoff, counted."),
     ("It turns", S("turn"), S("yale"), "The cylinder rolls: gold goes with it, steel stays behind.",
      PT.format("s6_turn"), "Round to the front three-quarter.", "None.", "Turns from “nothing”; home after the last word.", "Hard cut.",
      "A long scrape and one deep clunk.", "The most satisfying move in the video, with nobody talking over it."),
     ("1861", S("yale"), S("twist"), "Yale's own patent as a sheet of paper under the same lamp, a real pin lying on it.",
      "yale-patent-1861 (US patent 31,278, public domain), path traced as paper (cg/s8_yale.py).", "From the drawing of the pins to the date.",
      "A ring round the date.", "The ring closes on “1861”.", "Hard cut.", "Paper, a tap.", "One breath of proof."),
     ("The lock never saw your key", S("twist"), S("loop"), "The key fades away; the pins stay lined up; the cylinder turns by itself.",
      PT.format("s7_twist"), "In to the pins, then round to the front.", "None.", "Gone by “key”; turns on “lines them up”.", "Hard cut.",
      "The music drops away; five clicks; a clunk and a low hit.", "The thing they will tell someone."),
     ("Lock up", S("loop"), dur, "The cylinder turns back, the pins drop, the lock closes, and we are at the keyhole again.",
      PT.format("s9_loop"), "The opening move, backwards.", "None.", "The last frame is the first.", "Loops.", "Clunk, five falling clicks, a breath in.",
      "Send them round again."),
    ]
