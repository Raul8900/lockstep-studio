"""Narration script for “Two Ships Claim to Be the Ship of Theseus”.

hook (Hobbes's question, dated) -> story (Plutarch: plank by plank) -> gut (none left; surely the
same ship) -> twist (the old planks rebuilt in the same order: two ships; absurd) -> ise (it really
happens) -> answer (a ship is its wood: the rebuilt one; the harbour ship is another ship) -> you
(a person is a river: you are the harbour ship; 330 billion cells). Ends hard on the number.
Every claim: docs/sources.md.
"""

VOICE = "af_heart"
SPEED = 1.15
LEAD_IN = 0.25
TAIL = 1.2

BEATS = [
    {"id": "hook", "title": "The question", "takes": [
        ("In 1655, Thomas Hobbes asked what happens if you rebuild the Ship of Theseus from its old planks.", 0.45),
    ]},
    {"id": "story", "title": "Plank by plank", "takes": [
        ("Plutarch tells how Athens kept its hero's ship for centuries.", 0.2),
        ("Every time a plank rotted, they swapped in a new one.", 0.45),
    ]},
    {"id": "gut", "title": "The same ship", "takes": [
        ("Until not one original plank was left.", 0.25),
        ("It never left, so it's still the same ship.", 0.4),
    ]},
    {"id": "twist", "title": "Two ships", "speed": 1.04, "takes": [
        ("Then Hobbes added a twist.", 0.3),
        ("Someone keeps every old plank as it comes off, {p:0.15} and rebuilds the ship, in the same order.", 1.3),
        ("Now there are two ships.", 0.5),
        ("If both are the original, {p:0.1} two ships are one. Hobbes called that absurd.", 0.5),
    ]},
    {"id": "ise", "title": "It really happens", "takes": [
        ("This really happens. Japan's [Ise](/ˈiːseɪ/) Shrine is rebuilt every 20 years, beside the old one.", 0.5),
    ]},
    {"id": "answer", "title": "The wood", "takes": [
        ("Hobbes's answer depends on what you call a ship.", 0.25),
        ("If a ship is its wood, the rebuilt one is Theseus's.", 0.3),
        ("The harbour ship is, in his words, numerically another ship.", 0.6),
    ]},
    {"id": "you", "title": "The river", "takes": [
        ("But a person, he said, stays the same, like a river from one spring.", 0.3),
        ("So you're the harbour ship.", 0.4),
        ("Today, your body replaced about 330 billion cells.", 0.0),
    ]},
]

# Caption colour per spoken word (lower case, as spoken): "k" = the key word.
HIGHLIGHT = {
    "1655": "k", "old": "k", "new": "k", "original": "k", "same": "k", "twist": "k",
    "two": "k", "absurd": "k", "20": "k", "wood": "k", "another": "k", "river": "k",
    "harbour": "k", "330": "k",
}
