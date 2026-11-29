"""Storyboard for “Chicago Made Its River Run Backwards”.

Read by `lockstep docs` to write docs/visual_storyboard.md. One tuple per sequence:

  (title, start, end,
   what fills the frame, media, camera, overlays, timing, transition out, sound, purpose)

Times are looked up, never typed in: at(beat, word[, nth, edge]), S(beat_id) is where a beat's
scene starts, dur is the length of the video.
"""

COLOUR_LANGUAGE = ("Yellow = dates, distances and the key word · Red = deaths, filth and the court's verdict · "
                   "Blue = water and run-off · White = everything else.")


def sequences(at, S, dur):
    M = "built in code (components.js: chicagoWorld)"
    X = "built in code (components.js: sectionWorld)"
    return [
     ("The river runs backwards", 0.0, S("sewer"),
      "The 1900 relief model seen from the west: the city's blocks, the river's chevrons running east into Lake Michigan, the crib offshore.",
      M, "A slow dolly down the river toward the lake.",
      "Stamp “JAN 2, 1900”.", "The stamp lands on “January”; the chevrons stop and run west on “backwards”.",
      "Hard cut.", "A stamp on “January”; a whoosh into “backwards”.",
      "Open cold on the dated fact, the subject moving from frame one."),
     ("The sewer and the tap", S("sewer"), S("typhoid"),
      "The river turns brown and pours a plume of sewage into the lake, drifting toward the two-mile crib.",
      M, "Follow the flow out of the mouth, then rise and pull out to show the crib and its tunnel.",
      "Yellow dashes shore → crib, “2 MILES”; a pointer “DRINKING-WATER INTAKE”.",
      "The dashes draw from “two” to “miles”; the pointer on “drank”.", "Hard cut.", "A whoosh; a slide on “two”.",
      "Show the problem: the sewer and the tap are the same lake."),
     ("The cost", S("typhoid"), S("ridge"),
      "Back over the city: about 2,000 small red markers rise across the blocks.",
      M, "A slow push in, tilting down.", "“≈2,000 — typhoid deaths in a single year” counts up.",
      "The markers rise from “typhoid”; the number lands on “two”.", "Hard cut.", "A thump on “two”.",
      "Make the cost physical: one marker a death (1891: 1,997)."),
     ("The ridge", S("ridge"), S("cut"),
      "The ground cut open along the canal's line: the lake, the plain, the low ridge, the Des Plaines valley. Rain on the ridge; run-off chevrons split both ways.",
      X, "A slow track along the slice.", "Height bracket “≈15 FT”; “TO THE LAKE →”, “← TO THE MISSISSIPPI”; “heights exaggerated”.",
      "The bracket on “fifteen”; the run-off east from “one”, west from “other”.", "Continuous into the cut.", "A blip on “fifteen”; a swell on the run-off.",
      "The clue: only a fifteen-foot ridge separates the lake from the Mississippi."),
     ("The cut", S("cut"), S("dig"),
      "The same slice: the canal is dug down through the ridge below a dashed lake-level line; then lake water runs in and downhill to the west.",
      X, "Tracking west along the slice, rising slightly.", "“28 MILES of canal, through the ridge”; then a pointer “LAKE LEVEL” on the dashed line.",
      "The digging spans “cut” to “dug”; the water runs from “high” and plays on through a 1.6 s held moment.", "Flash.",
      "A rip as the canal is dug; a swell on “high ground”.", "The mechanism in one picture: the lake becomes the high ground."),
     ("The real dig", S("dig"), S("dam"),
      "Two 1900 photogravures as prints over the dimmed model: steam dredges cutting the canal, then a 1,000 lb dynamite blast.",
      "steam-dredge, dynamite-blast (I. W. Powell, Souvenir of the Chicago Drainage Canal, 1900; public domain)",
      "A pan across the dredge panorama; a push into the blast with a short shake.", "Stamp “8 YEARS”; source lines above the prints.",
      "The blast cuts in on “took” and holds 1.9 s.", "Slide.", "A slide in; an impact on the blast; a stamp on “eight”.",
      "Proof it was real, and how big a job."),
     ("The last dam", S("dam"), S("missouri"),
      "The photogravure “Turning in of the water, Jan. 2nd, 1900”: the crowd at the cut, the water pouring in. Then the hook's own shot, the chevrons reversing.",
      "turning-in-1900 (same book, public domain) + " + M, "A push into the print; then the hook's dolly.",
      "A ring round the water; the plate's caption as the source line.", "The model returns on “river”; the chevrons turn on “turned” (held 1.2 s).",
      "Hard cut.", "A splash on “broke”; a whoosh into “turned”.", "The reveal: the moment of the hook, in a photograph of that morning."),
     ("Downstream", S("missouri"), S("today"),
      "Pull up and away over the route: the canal, the Des Plaines, the Illinois and the Mississippi to a pin at St. Louis (schematic); brown blocks ride the current.",
      M, "A fast pull-out to a high view looking south-west.", "“1,500 TONS of filth a day, Missouri claimed”; tag “ST. LOUIS”; stamp “CASE DISMISSED”.",
      "The tag on “sued”; the number on “fifteen”; the stamp on “out”.", "Slide.", "A whoosh; a thump on the number; a stamp on “out”.",
      "The twist: the sewage went somewhere — and the court let it."),
     ("Still backwards", S("today"), dur,
      "The real Chicago River today (time-lapse), then the 1900 model again, the camera settling on the hook's first framing.",
      "today-timelapse (Michael Pilat, CC BY 3.0) + " + M, "A gentle push on the footage; then a dolly to the first frame.",
      "“126 YEARS and counting”.", "The footage holds 1.1 s silent after “wrong way”; the number on “hundred”; the model returns on “counting”.",
      "End of video (loops into the hook).", "A slide; a tick on “hundred”; a whoosh into the model.",
      "Pay off and loop: the number runs straight into “January second, 1900”."),
    ]
