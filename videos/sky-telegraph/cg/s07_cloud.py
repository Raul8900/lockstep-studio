"""The cloud crosses the dark: a wall of fire falling on a small blue Earth, eighteen hours in three seconds. It ends where
the strike begins (s08), the same camera and the same sky, so the hit comes with no cut."""
from _space import *

START, END = at('sun', 'earth') - .05, at('field', 'hit') - .12
SUN = np.array([.55, -.10, .83])
SUN = SUN / np.linalg.norm(SUN)
SIDE = np.cross(SUN, [0, 1, 0])
SIDE /= np.linalg.norm(SIDE)
LAST = np.array((2, -13.5, 4.2))


def build(S):
    light_only(S, .36, .07)
    G = Earth(S.project)
    hit = at('field', 'hit') + .10
    lit = SUN + np.array([.2, -.9, 0])
    near = 7.2 + 7.5 * (hit - END)
    FAR = 17.0
    front = lambda t: near + FAR * (1 - clamp((t - START) / (END - START))) ** 1.15
    far = lambda t: clamp((front(t) - near) / FAR)

    wall = lambda t: ease(far(t), 0, .22)

    def seen(t, w, h):
        d = t - hit
        return G(w, h, S.view(), lit, t=2.2 * d, front=front(t), plasma=1.0 - .42 * wall(t), round_=.008 + .017 * wall(t), wind=SUN + np.array([.2, -.9, 0]) * (1 - wall(t)), ragged=1 + 1.4 * wall(t), wall=.45 * wall(t), stand=6.0, aurora=.35, red=.7, colat=.42, stars=.5, far=True, ground=.62, clear=.22,
                 lines=field(SUN, t=t, stand=6.0, around=15, wide=.014 + .010 * wall(t), bright=1.0 + .9 * wall(t)), aa=1)
    S.paint(seen)
    up = SUN + np.array([-.35, 0, 0])
    s0 = LAST @ SUN
    P = LAST - SUN * s0
    K = []
    for u in np.linspace(0, 1, 9):
        t = START + (END - START) * u
        k = far(t)
        e = P * (1 + 1.55 * k) + SUN * (s0 + 6.6 * k)
        to = SUN * (1.9 + 7.0 * k)
        K.append((t, dict(eye=tuple(e), to=tuple(to), lens=30, blur=0, roll=roll_for(e, to, up))))
    S.camera(K, hand=.0)
    return lambda t: None
