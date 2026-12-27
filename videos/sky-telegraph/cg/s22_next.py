"""There will be another one: the Sun, close to its edge, a loop of fire standing on it, loading up."""
from _space import *

START, END = at('loop', 'there') - .10, at('loop', "we'd") - .10


def build(S):
    light_only(S, .40, .08)
    L = Light(S.project / "cg/sun.cpp", S.project / KEEP)

    def seen(t, w, h):
        u = (t - START) / (END - START)
        return L(w, h, [S.view(), 6 + 1.4 * (t - START), .30 + .40 * u ** 2, .35 + .35 * u, .30, 0.0, 1.0, .5], aa=1)
    S.paint(seen)
    k = lambda e, t, lens: dict(eye=e, to=t, lens=lens, roll=0)
    S.camera([(START, dict(k((-.9, -3.3, .95), (.15, 0, .18), 34), blur=0)), (END, k((-.55, -2.5, .80), (.10, 0, .20), 34))], hand=.03)
    return lambda t: None
