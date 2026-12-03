"""Narration script for “Two Ships Claim to Be the Ship of Theseus”.

hook (Hobbes's question, dated) -> story (Plutarch: plank by plank) -> gut (none left; surely the
same ship) -> twist (the old planks rebuilt in the same order: two ships; absurd) -> ise (it really
happens) -> answer (a ship is its wood: the rebuilt one; the harbour ship is another ship) -> you
(a person is a river: you are the harbour ship; 330 billion cells a day, almost 4 million a second, mostly
blood, 30 trillion in about 100 days) -> loop (someone rebuilds you from the cells you lost) which runs straight
back into the opening line.
Every claim: docs/sources.md.
"""

VOICE = "af_heart"
SPEED = 1.05
LEAD_IN = 0.25
TAIL = 0.45

BEATS = [
    {"id": "hook", "title": "The question", "takes": [
        ("In 1655, Thomas Hobbes asked what happens if you rebuild the Ship of Theseus from its old planks.", 0.45),
    ]},
    {"id": "story", "title": "Plank by plank", "speed": 1.0, "takes": [
        ("Plutarch tells how Athens kept its hero's ship for centuries.", 0.35),
        ("Every time a plank rotted, they swapped in a new one.", 0.5),
        ("Plank after plank, year after year.", 0.45),
    ]},
    {"id": "gut", "title": "The same ship", "speed": 1.0, "takes": [
        ("Until not one original plank was left.", 0.35),
        ("It never left, so it's still the same ship.", 0.55),
    ]},
    {"id": "twist", "title": "Two ships", "speed": 0.98, "takes": [
        ("Then Hobbes added a twist.", 0.4),
        ("Someone keeps every old plank as it comes off, {p:0.25} and rebuilds the ship, in the same order.", 1.5),
        ("Now there are two ships.", 0.6),
        ("If both are the original, {p:0.15} two ships are one. Hobbes called that absurd.", 0.55),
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
        ("So you're the harbour ship.", 0.45),
        ("Every day, your body replaces about 330 billion cells.", 0.35),
        ("That's almost 4 million every second.", 0.3),
        ("Most of them are blood cells.", 0.35),
        ("In about 100 days, you make 30 trillion new cells, about as many as your whole body holds.", 0.45),
        ("Now imagine someone kept every cell you lost, and rebuilt you.", 0.0),
    ]},
]

# Caption colour per spoken word (lower case, as spoken): "k" = the key word.
HIGHLIGHT = {
    "1655": "k", "old": "k", "new": "k", "original": "k", "same": "k", "twist": "k",
    "two": "k", "absurd": "k", "20": "k", "wood": "k", "another": "k", "river": "k",
    "harbour": "k", "330": "k", "4": "k", "blood": "k", "30": "k", "rebuilt": "k", "lost": "k",
}
