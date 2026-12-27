"""What he is sketching: the great spot group itself, before anything happens, laid out as he drew it. The next shot is his drawing of it."""
from _space import *

START, END = at('sun', 'four') - .10, at('sun', 'astronomer') - .22


def build(S):
    light_only(S, .40, .08)
    L = Light(S.project / "cg/sun.cpp", S.project / KEEP)

    def seen(t, w, h):
        return L(w, h, [S.view(), 2 + 2.2 * (t - START), 0.0, 0.0, 0.0, 0.0, 1.15, .5], aa=1)
    S.paint(seen)
    S.camera([(START, dict(eye=(-.25, -1.9, 5.6), to=(-.22, -.02, 0), lens=36, blur=0)),
              (END, dict(eye=(-.14, -1.15, 3.5), to=(-.14, .0, 0), lens=36))], hand=.05)
    return lambda t: None
