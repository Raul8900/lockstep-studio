"""Storyboard for “The Ball That Holds Up Taipei 101”.

Read by `lockstep docs` to write docs/visual_storyboard.md. One tuple per sequence (a sequence is
one continuous shot or idea, usually 2-6 seconds):

  (title, start, end,
   what fills the frame, media, camera, overlays, timing, transition out, sound, purpose)

Times are looked up, never typed in: at(beat, word[, nth, edge]) is the moment a word is spoken,
S(beat_id) is where a beat's scene starts, dur is the length of the video. Sequences must be
contiguous: each one starts where the previous one ends, 0 -> dur.
"""

# What the overlay colours mean in this video (shown in the conventions section).
COLOUR_LANGUAGE = "Yellow = the key word, the ball and the number to remember · Blue = the tower · Red = no damper, and heat · White = everything else."


def sequences(at, S, dur):
    return [
     ("Typhoon over Taipei 101", 0.0, at("hook", "steel"),
      "Taipei 101 at dusk in a typhoon: rain, low cloud, a lightning flash; the floors round the damper cut open and lit.",
      "None: the tower, the city and the storm are built in 3D.",
      "Starts on the whole upper tower and begins a long push in toward the cut.",
      "Name tag: Typhoon Soudelor, Taiwan, August 2015.",
      "Lightning on “Soudelor”; the tag builds after the flash.",
      "Continuous.",
      "An impact on the lightning; rain under the music.",
      "State the dated event in the first second."),
     ("A full metre", at("hook", "steel"), S("ball"),
      "Inside the cut: the gold ball on its cables, swinging.",
      "As above.",
      "The push in ends close on the ball as it reaches the end of its swing on “metre”.",
      "A measure from the ball's rest position to the end of the swing; “1 m — A FULL METRE”.",
      "The measure draws over 0.6 s around “metre”.",
      "Continuous.",
      "A whoosh into the cut; an impact on “metre”.",
      "Make the swing concrete with one number."),
     ("660 tonnes on cables", S("ball"), S("real"),
      "The ball close up, then the camera looks up its cables.",
      "As above.",
      "Circles the ball, then tilts up the cables to the ceiling ring.",
      "“660 TONNES” counts up; a pointer: STEEL CABLES.",
      "The count lands on “660”; the pointer on “cables”.",
      "Flash.",
      "A count tick; a pop on the pointer.",
      "The weight, and how it hangs."),
     ("The real one", S("real"), S("sway"),
      "The 2019 photograph of the real damper, gold, with visitors on the balcony above.",
      "damper-real (Wpcpey, CC BY 4.0).",
      "Pans up the photograph from the pistons to the people.",
      "Name tag with the photo credit.",
      "Held 2.2 s of silence on the photograph.",
      "Cut.",
      "A flip on the cut in.",
      "Prove the 3D one is the real thing."),
     ("Wind shoves the tower", S("sway"), S("mechanism"),
      "The whole tower over the city, far out.",
      "As above.",
      "A wide view that drifts slowly as the tower sways.",
      "A WIND arrow.",
      "The gust lands on “shoves”; the tower springs back and rocks.",
      "Continuous.",
      "A lightning impact on “shoves”; wind.",
      "Show the problem: a skyscraper rocks."),
     ("A tuned pendulum", S("mechanism"), S("oil"),
      "The top of the tower with the cut: the tower leans one way while the ball swings the other.",
      "As above.",
      "Comes in to the top of the tower and holds while the two motions play.",
      "PENDULUM pointer, TUNED stamp, TOWER arrow (blue), BALL arrow (gold), PULLED BACK.",
      "Each label lands on its word; the lean peaks on “leans”.",
      "Continuous.",
      "Ticks on “leans” and “other”; a lock on “pulls”.",
      "The mechanism in one picture."),
     ("Oil into heat", S("oil"), S("payoff"),
      "The pistons under the ball, then a drawn cross-section of one piston: oil squeezed through three holes, glowing red.",
      "As above.",
      "Low under the ball among the pistons.",
      "PISTON pointer; the cross-section panel; TINY HOLES; OIL → HEAT.",
      "The panel slides in on “push”; heat builds to “heat”.",
      "Continuous.",
      "A slide, a tick on “holes”, a riser into an impact on “heat”.",
      "Where the energy goes."),
     ("40 percent, and back to the storm", S("payoff"), dur,
      "The tower beside a red ghost of itself with no damper, swaying wider; then the camera returns to the opening frame.",
      "As above.",
      "Far out on both towers, then a sweep back to the first frame for the loop.",
      "“40% LESS SWAY”; NO DAMPER and WITH IT labels on plates.",
      "40% lands on “40”; the last line runs into the first.",
      "Loops to the start.",
      "A riser into an impact on “40”; lightning before “test”.",
      "The result, then the loop."),
    ]
