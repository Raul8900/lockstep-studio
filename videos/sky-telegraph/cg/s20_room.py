"""Now: one power strip, and everything that hangs on it."""
from _room import *

START, END = at('now', 'now') - .10, at('now', 'in', 3) - .10


def build(S):
    pose = room(S, lambda w, t: 1.0, sky=lambda t: .35)
    mid = lerp(START, END, .42)
    S.camera([(START, dict(eye=(-5.1, -3.1, 1.25), to=(-3.4, -.9, .50), lens=36, focus=(-3.6, -1.2, .6), blur=.03)),
              (mid, dict(eye=(-2.7, -4.6, 2.0), to=(-1.6, .4, 1.1), lens=33, focus=(-1.6, .9, 1.0), blur=.02)),
              (END, dict(eye=(.1, -6.6, 2.7), to=(.15, 1.4, 2.75), lens=27, focus=(.4, 1.0, 1.4), blur=.02))], hand=.2)
    return pose
