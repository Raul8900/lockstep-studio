"""The night side of the Earth now: its lights go out in a wave."""
from _space import *

START, END = at('now', 'hit') - .10, at('loop', 'so') - .12


def build(S):
    light_only(S, .34, .06)
    G = Earth(S.project)
    go = at('now', 'shut') - .1

    def seen(t, w, h):
        return G(w, h, S.view(), ll(-14, 128), t=t - START, city=1.9, fray=.22, wide=2.6, rays=.5, fail=ll(51, -72), spread=.02 + 1.30 * clamp((t - go) / (at('now', 'plugs', edge='t1') - go)) ** .85 if t > go else 0.0, aurora=.12 + .24 * tw(t, START, go + .6), colat=.60, red=.75, stars=.55, moon=1.0, expo=1.1, aa=1)
    S.paint(seen)
    K = []
    for q in (0, .5, 1):
        e, z = ll(25 + 4 * q, -84 - 9 * q, 2.75 - .30 * q), ll(35, -88, .25)
        K.append((START + (END - START) * q, dict(eye=tuple(e), to=tuple(z), lens=30, blur=0, roll=roll_for(e, z, (0, 0, 1)))))
    S.camera(K, hand=.02)
    return lambda t: None
