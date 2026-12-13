"""Storyboard for “Each Golden Gate Bridge cable is 27,572 wires”.

Read by `lockstep docs` to write docs/visual_storyboard.md. One tuple per sequence (a sequence is
one continuous shot or idea, usually 2-6 seconds):

  (title, start, end,
   what fills the frame, media, camera, overlays, timing, transition out, sound, purpose)

Times are looked up, never typed in: at(beat, word[, nth, edge]) is the moment a word is spoken,
S(beat_id) is where a beat's scene starts, dur is the length of the video. Sequences must be
contiguous: each one starts where the previous one ends, 0 -> dur.
"""

# What the overlay colours mean in this video (shown in the conventions section).
COLOUR_LANGUAGE = "Gold = the key word, the number to remember and the San Francisco wheel · Blue = the Marin wheel · White = everything else."


def sequences(at, S, dur):
    A = "All built in code (no archive photos: the image libraries were unreachable from the build machine)."
    return [
     ("The last wire", 0.0, S("problem"),
      "The finished catwalks in golden light; the spinning wheel with its flags rolls towards the crew of three in hard hats.",
      A, "Low on the footwalk, then close on the wheel as it passes.",
      "27,572 counts up in gold on the number.", "The count lands as the number is spoken.", "Hard cut.",
      "A swell under the first line; a pop on the number.", "Open on a dated event and one specific number."),
     ("Too heavy to lift", S("problem"), S("wire"),
      "A worker beside a cross-section of a finished cable, then a pull back to the whole span.",
      A, "Front on, then a fast pan out to the bridge.", "A 3 FT measure on the cable.",
      "The measure draws on \u201cthree\u201d.", "Hard cut.", "A tick on the measure.",
      "Set the problem: the cable is too big to make on the ground."),
     ("Built in the air", S("wire"), S("shoe"),
      "A wire anchored at the shore, then a long follow of the wheel up and over both towers and down to Marin.",
      A, "Close on the anchor, then a wide chase that keeps the wheel and its glowing path in frame.",
      "The laid path glows; the path ahead is dashed; a 746 FT pointer on the tower top.",
      "The pointer shows when the tower top is on screen after \u201c746\u201d.", "Hard cut.",
      "A whoosh as the wheel sets off; a pop on 746.", "Show the mechanism slowly enough to follow."),
     ("The shoe", S("shoe"), S("wheels"),
      "At the anchorage a worker hooks the loop onto the steel shoe; then the wheel on the catwalk with a minutes gauge.",
      A, "Mid shot on the worker and shoe, then the catwalk.", "A gauge counts to 6.5 minutes to halfway.",
      "The hook lands on \u201cshoe\u201d.", "Hard cut.", "A clank on the hook.", "Close the loop of the mechanism."),
     ("Two wheels", S("wheels"), S("strands"),
      "The whole span from behind the San Francisco tower; a gold wheel and a blue wheel cross on each footwalk.",
      A, "A slow crane over the near tower.", "1,000 MILES OF WIRE counts up in the sky.",
      "The wheels meet mid-span on \u201cshift\u201d.", "Hard cut.", "A swell as they meet; an impact on \u201cthousand\u201d.",
      "Show how they went fast."),
     ("Squeezed round", S("strands"), S("payoff"),
      "A cross-section: loose wires bundle into 61 hexagonal strands, then hydraulic jacks squeeze them round.",
      A, "Front on, locked.", "61 in gold.", "The jacks close on \u201csqueezed\u201d.", "Hard cut.",
      "Hydraulic hiss and thud.", "Show how many wires become one cable."),
     ("Three times round the Earth", S("payoff"), S("loop"),
      "A glowing wire wraps round a spinning Earth three times.", A, "Slow orbit.",
      "The wraps count on screen.", "The third wrap closes on \u201cthree\u201d.", "Match cut to the bridge.",
      "A triumphant swell.", "Make the total length feel real."),
     ("Back to the start", S("loop"), dur,
      "The flagged wheel rolls back into the opening frame.", A, "The hook's opening camera.",
      "None.", "Ends on the first frame so the video loops.", "Loops into the first line.",
      "A soft tail.", "Loop the last line into the first."),
    ]
