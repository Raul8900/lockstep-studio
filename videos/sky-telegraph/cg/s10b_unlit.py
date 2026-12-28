"""Not a single power station on Earth: the night side as we know it, and then without one electric light on it. The storm's aurora is what is left."""
from _space import *

START, END = at('hook', 'there') - .06, at('hook', 'his') - .06


def build(S):
    light_only(S, .36, .06)
    G = Earth(S.project)
    go = at('hook', 'a', 2) + .02

    def seen(t, w, h):
        off = tw(t, go, go + .34, E.out3)
        return G(w, h, S.view(), ll(-10, 118), t=t - START, city=2.4, fray=.6, wide=2.2, rays=.55, fail=ll(41, -78), spread=1.9 * off if t > go else 0.0, aurora=.30 + .60 * tw(t, go + .1, go + 1.1),
                 colat=.66, red=.95, stars=.6, moon=1.0 + 1.0 * tw(t, go, go + .8), expo=1.1, aa=1)
    S.paint(seen)
    K = []
    for q in (0, .5, 1):
        la, lo = 20 + 5 * q, -84 - 3 * q
        e = ll(la, lo, 1.66 - .20 * q)
        z = e - ll(la, lo) * math.cos(math.radians(15)) + ll(la + 90, lo) * math.sin(math.radians(15))      # the edge of the world a quarter of the way down
        K.append((START + (END - START) * q, dict(eye=tuple(e), to=tuple(z), lens=24, blur=0, roll=roll_for(e, z, e))))
    S.camera(K, hand=.02, near=.001)
    return lambda t: None
