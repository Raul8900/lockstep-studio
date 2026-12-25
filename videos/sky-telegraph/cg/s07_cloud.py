"""The cloud crosses the dark: the camera flies inside it, down on a small blue Earth."""
from _space import *

START, END = at('sun', 'earth') - .05, at('field', 'hit') - .12
SUN = np.array([.55, -.10, .83])
SUN = SUN / np.linalg.norm(SUN)
SIDE = np.cross(SUN, [0, 1, 0])
SIDE /= np.linalg.norm(SIDE)


def build(S):
    light_only(S, .36, .07)
    G = Earth(S.project)
    up = np.cross(SIDE, SUN)
    s = lambda t: 47 - 31 * ease(t, START - .8, END + .5, 1.7)
    front = lambda t: s(t) - 1.0 - 6.0 * ease(t, START, START + 1.2)

    def seen(t, w, h):
        return G(w, h, S.view(), SUN + np.array([.05, -.45, .1]), t=3 * (t - START), front=front(t), plasma=1.15, stand=6.0, aurora=.25, red=.4, colat=.42, stars=.55, expo=1.0, aa=1,
                 lines=field(SUN, t=t - START, stand=6.0, bright=.55, wide=.010) if t > START + 1.0 else ())
    S.paint(seen)
    K = []
    for u in np.linspace(0, 1, 7):
        t = START + (END - START) * u
        e = SUN * s(t) + SIDE * (3.4 - 1.6 * u) + up * (2.6 - 2.0 * u)
        to = up * (.9 - .6 * u)
        K.append((t, dict(eye=tuple(e), to=tuple(to), lens=30, blur=0, roll=roll_for(e, to, up * 1.0 + SIDE * (.30 - .30 * u)))))
    S.camera(K, hand=.0)
    return lambda t: None
