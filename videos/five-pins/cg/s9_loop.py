"""The cylinder turns back, the pins fall, the lock closes round them, and we are back at the keyhole: the first frame again."""
from _lock import *
so, lock, up, walk, think = at('loop', 'so'), at('loop', 'lock'), at('loop', 'up'), at('loop', 'walk'), at('loop', 'think')
START, END = so - 0.10, at('loop', 'because', 1, 't1') + 0.30
DONE = at('loop', 'because', 1, 't1') + 0.05 + 0.10               # the video's last frame: the pause and TAIL in script.py

def build(S):
    world(S); L = Lock(S, (), door=True); inside = face(S)
    S.camera([
        (START,      dict(eye=(-47, -31, 20), to=(5.2, 0, 2.2), lens=51, blur=.003, focus=(2, -4, 3))),            # where the twist left us
        (lock + .1,  dict(eye=(-32, -42, 16), to=(6.5, 0, 2.6), lens=53, focus=(4, -3, 4))),
        (walk,       dict(eye=(-16, -45, 12), to=(9, 0, 3.2), lens=54, focus=(8, -1.4, 4))),
        (think - .1, dict(eye=(-27, -50, 12), to=(7, 0, 2.6), lens=62, focus=(2, -4, 2))),
        (DONE - .45, HOLE_IN),
        (DONE,       HOLE),
        (DONE + .6,  dict(eye=(-30, -40, 10), to=(7, 0, 2.4), lens=66)),
    ], hand=.12)
    held = [tip(MINE, i, 0) - REST for i in range(5)]
    shut = lock + .12
    def pose(t):
        lift = [h * (1 - tw(t, shut + i * .05, shut + .12 + i * .05, E.in3)) for i, h in enumerate(held)]
        L.set(None, turn=90 * (1 - tw(t, so - .10, lock - .06, E.io2)), lift=lift, cylinder=1 - tw(t, lock + .02, shut + .1, E.in2),
              open_=1 - tw(t, walk + .05, think + .25, E.ioSine))
        L.light("green", .55 * (1 - tw(t, lock, lock + .12)))
        L.light("red", .9 * tw(t, lock + .1, shut + .1) * (1 - tw(t, walk, walk + .3)))
        inside(tw(t, think + .1, DONE - .1))
        for g in L.glow: g.default_value = .3 * (1 - tw(t, shut, shut + .3))
    return pose
