"""THE BLACK: down on the film as its colours slide away; the black comes over it like ink, and from low down, against the
night, you can see the stars through it."""
from _night import *

START, END = at('drain', 'as') - 0.10, at('drain', 'spreads', edge='t1') + 0.10


def build(S):
    S.center, S.size, S.sharp = Vector((0, 0, 0)), 2.0, True
    sky = [soft(S), ("dome", (-.35, -.8, .6), .55, "#ffe9d2", 2.0)]
    m, d = film(S, 120, 640, gain=2.2, light=sky)
    b = ball(S, m, 256)
    S.deform(b, lambda t, V: wobble(t, V, 1e9))
    black, hole, once = at('drain', 'black'), at('drain', 'hole'), at('drain', 'once')
    nightfall(S, lambda t: lerp(.50, NIGHT, tw(t, START, black + .1, E.ioSine)), lambda t: 1.0)
    S.bloom, S.halation = .32, .28
    S.anchor('black', None, (-.10, -.62, .78))
    S.camera([
        (START, dict(eye=(-.62, -1.72, .62), to=(-.12, -.62, .46), lens=34, blur=.0006)),
        (black, dict(eye=(-.10, -1.86, .80), to=(.02, -.55, .56), lens=34, blur=.0006)),
        (hole + .3, dict(eye=(.30, -3.10, .10), to=(.02, 0, .16), lens=44, blur=.0008)),
        (once, dict(eye=(.10, -4.20, -.52), to=(0, 0, .10), lens=50, blur=.0008)),
        (END, dict(LAST, blur=.0008)),
    ], hand=.18)

    def pose(t):
        b.rotation_euler = (0.06, -0.08, 0.42 + 0.030 * t)
        d['drain'].default_value = lerp(.58, .92, tw(t, START, black, E.ioSine))
        inked(d, t)
        d['black'].default_value = 1.22 - .62 * tw(t, black - 1.0, black + .9, E.ioSine) - .28 * tw(t, black + .5, once, E.ioSine) - (.32 - LEVEL) * tw(t, once, END, E.ioSine)
    return pose
