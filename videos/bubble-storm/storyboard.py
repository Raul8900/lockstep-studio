"""Storyboard for “The Storm on a Soap Bubble”, read by `lockstep docs`."""

COLOUR_LANGUAGE = "The film's colours are computed from its thickness and mean nothing else. White = the few labels · Warm gold = the key word in a caption."


def sequences(at, S, dur):
    PT = "Path traced (cg/{}.py): the simulated flow, coloured by thin-film interference."
    return [
     ("A planet", 0.0, at("reveal", "but") + 0.12, "A storm world in black space, lit from one side: jets, spirals, eddies merging.",
      PT.format("s1_planet"), "Low over the lit limb, then down and close over the storms, never stopping.", "None.",
      "Under way on frame one; at its closest on “whole”.", "Hidden cut: the storm fills the frame on both sides of it.", "A deep swell, wind that grows with the dive.",
      "Stop the thumb with a world nobody has seen, and start its clock."),
     ("It is a bubble", at("reveal", "but") + 0.12, S("real"), "The edge comes in, the planet trembles like jelly, and it hangs over a field at dusk.",
      PT.format("s2_reveal") + " Reflects a Poly Haven sky (CC0); the field is built in code.", "Straight back, from the storm to the whole bubble.", "None.",
      "The tremble starts on “hand”; silence before “It's a soap bubble”.", "Hard cut.", "The music leaves; three glass notes; a swell on “bubble”.",
      "Change what they think they are looking at."),
     ("Those storms are real", S("real"), at("real", "then") - 0.06, "Close on the film, in a dark room: one storm winds itself up until it has an eye.",
      PT.format("s3_vortex"), "Straight down towards the eye.", "None.", "Closest on “stronger”.", "Hard cut.", "Air, then a rush under “faster”.",
      "Give the claim a picture."),
     ("The real thing", at("real", "then") - 0.06, at("real", "same") - 0.35, "Hurricane Florence from the space station, 2018.",
      "florence (NASA Johnson Space Center, public domain), turned on its side: from orbit there is no up.", "The station's own drift.", "Name, place, year and source.",
      "Held through the number of storms.", "Dissolve, eye on eye.", "A breath, a low hit, long wind.", "Evidence, at the scale it deserves."),
     ("Same pattern", at("real", "same") - 0.35, S("colour"), "The bubble's storm lies over the hurricane, eye on eye, still turning.",
      PT.format("s3b_match"), "Holds as the two eyes meet.", "None.", "The match lands on “same”.", "Hard cut.", "A swell and one glass note.", "The point, seen."),
     ("The countdown", S("colour"), S("drain"), "The bubble drains: blue below, then gold, then silver near the top.",
      PT.format("s4_drain"), "Rising towards the top of the bubble.", "The thickness of each colour, pinned to a place on the film that is that thick (found by the same sum the picture uses).",
      "Each number on its colour's name (captions step aside).", "None: one take.", "A heartbeat; three glass notes going down.", "One idea: colour is thickness."),
     ("Black", S("drain"), at("drain", "spreads", 1, "t1") + 0.10, "The top turns black and the black runs down.",
      PT.format("s4_drain"), "Up to the black, then back as it spreads.", "“under 30 nm”, pinned to the black.", "The black arrives on “black”.", "None: the same framing.",
      "The floor falls away; two heartbeats; a rise.", "The strangest true thing in the video."),
     ("The pop", at("drain", "spreads", 1, "t1") + 0.10, at("loop", "every") + 0.35, "A hole opens, its rim runs round the bubble throwing off drops, and the drops hang in the light.",
      PT.format("s5_pop"), "In through the spray.", "“slowed down about 100 times”.", "0.28 s after the last word; two seconds with nobody talking.", "Dissolve.",
      "No music: a breath, the pop, hundreds of tiny glass notes.", "The held moment of the video."),
     ("Every bubble you ever popped", at("loop", "every") + 0.35, dur, "Bubbles on the wind over the field, each with its own storms; one comes to meet us and becomes the planet of the first frame.",
      PT.format("s6_field"), "Forward to meet it, ending on the first frame's view.", "None.", "The dissolve ends with the last word.", "Loops.", "A wide swell, soft glass, a rush.",
      "Hand them the line they will repeat, and send them round again."),
    ]
