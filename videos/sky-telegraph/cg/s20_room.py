"""Now: along one power strip, plug by plug, on "which was great, in 1859"; then back, to everything that hangs on it."""
from _room import *

START, END = at('now', 'which') - .08, at('now', 'in', 3) - .10


def build(S):
    pose = room(S, lambda w, t: 1.0, sky=lambda t: .35, SX=-.75)
    now = at('now', 'now') - .10
    mid = lerp(now, END, .42)
    S.camera([(START, dict(eye=(-.80, -3.05, 1.02), to=(-.40, -1.2, .56), lens=38, focus=(-.60, -1.4, .55), blur=.012)),
              (now, dict(eye=(-3.5, -3.7, 1.35), to=(-1.5, -1.1, .50), lens=36, focus=(-1.5, -1.4, .6), blur=.012)),
              (mid, dict(eye=(-1.6, -5.6, 1.9), to=(-.75, -.6, .95), lens=33, focus=(-.8, -1.2, .6), blur=.012)),
              (END, dict(eye=(.30, -7.6, 2.35), to=(.30, .3, 1.75), lens=29, focus=(0, -.6, .7), blur=.012))], hand=.2)
    return pose
