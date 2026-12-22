"""The cylinder turns back, the pins fall, the lock closes round them, and we are back at the keyhole: the first frame again."""
from _lock import *
so, lock, up, walk, think = at('loop', 'so'), at('loop', 'lock'), at('loop', 'up'), at('loop', 'walk'), at('loop', 'think')
START, END = so - 0.10, at('loop', 'because', 1, 't1') + 0.30
DONE = at('loop', 'because', 1, 't1') + 0.05 + 0.10               # the video's last frame: the pause and TAIL in script.py

def build(S):
    world(S); L = Lock(S, ()); inside = S.track(face(S).data, 'energy')
    S.camera([
        (START,      dict(eye=(17, -43, 9), to=(13.6, 0, 4.0), lens=58, blur=.003, focus=(13, -1.4, 5))),
        (walk,       dict(eye=(10, -54, 11), to=(12.6, 0, 3.5), lens=58)),
        (think - .1, dict(eye=(-27, -50, 12), to=(7, 0, 2.6), lens=62, focus=(2, -4, 2))),
        (DONE - .45, HOLE_IN),
        (DONE,       HOLE),
        (DONE + .6,  dict(eye=(-30, -40, 10), to=(7, 0, 2.4), lens=66)),
    ], hand=.12)
    held = [tip(MINE, i, 0) - REST for i in range(5)]
    shut = lock + .12
    def pose(t):
        lift = [h * (1 - tw(t, shut + i * .05, shut + .12 + i * .05, E.in3)) for i, h in enumerate(held)]
        L.set(None, turn=90 * (1 - tw(t, so - .05, lock + .08, E.io2)), lift=lift, cylinder=1 - tw(t, lock + .04, shut + .1, E.in2),
              open_=1 - tw(t, walk + .05, think + .25, E.ioSine))
        L.light("green", .55 * (1 - tw(t, lock, lock + .12)))
        L.light("red", .6 * tw(t, shut + .1, shut + .25) * (1 - tw(t, walk, walk + .3)))
        inside.energy = 900 * tw(t, think + .1, DONE - .1)
        for g in L.glow: g.default_value = .3 * (1 - tw(t, shut, shut + .3))
    return pose
