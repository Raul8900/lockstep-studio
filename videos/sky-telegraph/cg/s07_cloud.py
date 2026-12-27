"""The cloud crosses the dark: a wall of fire falling on a small blue Earth, eighteen hours in a few seconds. It ends where
the strike begins (s08), the same camera and the same sky, so the hit comes with no cut. The Sun is where it was that night,
over Asia, a little north of the equator; it lights the Earth from the side the cloud comes from."""
from _space import *

START, END = at('sun', 'aimed') - .08, at('field', 'hit') - .12
LAST = np.array((5.7, 13.1, 1.0))                                                   # on the storm's stage (_earth.py)


def build(S):
    light_only(S, .36, .07)
    G = Earth(S.project)
    hit = at('field', 'hit') + .10
    near = 9.2 + 9.0 * (hit - END)
    FAR = 21.0
    front = lambda t: near + FAR * (1 - clamp((t - START) / (END - START))) ** 1.15
    far = lambda t: clamp((front(t) - near) / FAR)
    wall = lambda t: ease(far(t), 0, .22)

    def seen(t, w, h):
        d = t - hit
        return G(w, h, S.view(), STORM, t=2.2 * d, front=front(t), plasma=1.0 - .42 * wall(t), round_=.008 + .017 * wall(t), ragged=1 + 1.4 * wall(t), wall=.45 * wall(t), stand=8.0, aurora=.35, red=.5, colat=.42, stars=.5, far=True, ground=.62, clear=.22,
                 lines=field(STORM, t=t, stand=8.0, wide=.014 + .010 * wall(t), bright=1.0 + .9 * wall(t)), aa=1)
    S.paint(seen)
    K = []
    for u in np.linspace(0, 1, 13):
        t = START + (END - START) * u
        k = far(t)
        e = stage(LAST[0] + 6.6 * k, LAST[1] * (1 + 1.55 * k), LAST[2] * (1 + 1.55 * k))
        to = stage(1.9 + 7.0 * k, 0, 0)
        K.append((t, dict(eye=tuple(e), to=tuple(to), lens=30, blur=0, roll=roll_for(e, to, UP))))
    S.camera(K, hand=.0)
    return lambda t: None
