"""The spots as they would look: two ribbons of white fire tear open between them, loops of fire rise, and the cloud is thrown off."""
from _space import *

START, END = at('sun', 'burst') - .10, at('sun', 'earth') - .05


def build(S):
    light_only(S, .40, .08)
    L = Light(S.project / "cg/sun.cpp", S.project / KEEP)
    off, fired = at('sun', 'sun', edge='t1'), at('sun', 'fired')
    fire = lambda t: .30 + .30 * math.exp(-((t - START - .30) / .35) ** 2) + .45 * ease(t, START + .3, off)
    rope = lambda t: .52 * clamp((t - fired + .25) / (END - fired + .25)) ** 1.5 + .06 * ease(t, off - .5, fired)

    def seen(t, w, h):
        return L(w, h, [S.view(), 1.4 * (t - START), fire(t), .15 + .85 * ease(t, START, fired), .05 + .06 * (t - START), rope(t), 1.0, .5], aa=1)
    S.paint(seen)
    k = lambda e, t, lens, up=None: dict(eye=e, to=t, lens=lens, roll=0 if up is None else roll_for(e, t, up))
    S.camera([(START, dict(k((0, -.62, 1.75), (0, .02, 0), 34), blur=0)),
              (off - .2, k((.12, -1.55, 1.55), (0, .02, .05), 32)),
              (fired, k((.9, -4.2, 2.0), (0, 0, .55), 30)),
              (END, k((3.3, -15.0, 4.8), (0, 0, 3.0), 28))], hand=.03)
    return lambda t: None
