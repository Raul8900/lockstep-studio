"""A walking tower, told through one five-foot stride."""
VOICE = "am_michael"
SPEED = 1.04
LEAD_IN = 0.08
TAIL = 1.0
BEATS = [
    {"id": "walk", "title": "A walking tower", "takes": [
        ("How do you walk a lighthouse away from the ocean?", 0.5)]},
    {"id": "beach", "title": "A disappearing beach", "takes": [
        ("At Cape Hatteras, the Atlantic was eating away the beach.", 0.32)]},
    {"id": "lift", "title": "A gap underneath", "takes": [
        ("In nineteen ninety-nine, a crew lifted the entire tower six feet.", 0.52),
        ("That left room for steel tracks and rollers.", 0.5)]},
    {"id": "step", "title": "One stride", "speed": 0.98, "takes": [
        ("Watch the hydraulic jack.", 0.43),
        ("It pushes the tower about five feet.", 0.46),
        ("Then the tower stays put, {p:0.32} while the jack catches up.", 0.52)]},
    {"id": "again", "title": "The walk", "takes": [
        ("Push. {p:0.68} Catch up.", 1.62)]},
    {"id": "real", "title": "A photograph from the move", "takes": [
        ("Here it is, mid-stride.", 0.82),
        ("The whole trip took twenty-three days.", 0.38)]},
    {"id": "home", "title": "An unexpected neighbour", "speed": 0.98, "takes": [
        ("And when it got there, twenty-nine hundred feet away?", 0.58),
        ("The keeper's house was already waiting.", 0.4)]},
]
HIGHLIGHT = {"walk": "k", "lifted": "k", "jack": "k", "feet": "k", "waiting": "k"}
