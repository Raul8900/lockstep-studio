"""A set of straight tracks becomes an instrument."""
VOICE = "af_heart"
SPEED = 1.02
LEAD_IN = .08
TAIL = .65
BEATS = [
    {"id": "wheel", "title": "The rolling ring", "takes": [
        ("See that little wheel rolling around the rim?", .52)]},
    {"id": "one", "title": "Pick one", "takes": [
        ("Keep your eye on the red pearl.", .55)]},
    {"id": "line", "title": "A single track", "speed": .96, "takes": [
        ("Straight across.", .78), ("And straight back.", .68),
        ("Each time it reaches the edge, you get a note.", 1.1)]},
    {"id": "duet", "title": "The delay", "takes": [
        ("Turn the next track just a little.", .36),
        ("Start its pearl one beat later.", 1.05)]},
    {"id": "choir", "title": "The instrument", "takes": [
        ("Now add six more.", 2.55)]},
    {"id": "vanish", "title": "Lift the guide", "takes": [
        ("Take away the tracks.", 2.15)]},
    {"id": "after", "title": "Two ways to see", "speed": .98, "takes": [
        ("Can you still see eight straight lines?", .64),
        ("Or just the wheel?", .46)]},
]
HIGHLIGHT = {"wheel": "k", "red": "k", "edge": "k", "beat": "k", "eight": "k"}
