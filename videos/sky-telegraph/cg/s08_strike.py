"""It hits. The field is crushed on the Sun's side, from eight Earth radii to about 4.3 (a simulation of this storm: hdl.handle.net/10.1007/s11430-012-4405-4), rings like a struck bell, and the crowns
light and spread towards the equator."""
from _space import *

START, END = at('field', 'hit') - .12, at('field', 'pushes') - .10


def build(S):
    light_only(S, .36, .07)
    G = Earth(S.project)
    hit = at('field', 'hit') + .10

    def seen(t, w, h):
        d = t - hit
        x = 9.2 - 9.0 * d if d < 0 else 9.2 - 5.8 * (1 - math.exp(-d / .5)) - 3.0 * d
        q = max(d, 0)
        crush = 8.0 - 3.7 * (1 - math.exp(-q / .24)) * (1 - .10 * ease(t, hit + 1.2, END)) + .30 * math.exp(-q / .9) * math.sin(q * 9)
        ring = clamp(q / .12) * math.exp(-q / 3.2)
        hot = clamp(d / .15 + .25) * (.95 - .35 * ease(t, hit + 1.5, END))
        G_ = G(w, h, S.view(), STORM, t=2.2 * d, front=x, plasma=1.0, stand=crush, aurora=.35 + 1.25 * ease(t, hit + .3, hit + 2.4), red=.7, colat=.42 + .32 * ease(t, hit + .2, hit + 3.2), stars=.5, far=True, ground=.62, clear=.22,
               lines=field(STORM, t=t, stand=crush, wide=.014, ring=ring, phase=9.5 * q, hot=hot), aa=1)
        return G_ * (1 + .8 * math.exp(-(d / .10) ** 2))
    S.paint(seen)
    K = []
    for u, e, to in ((0, (5.7, 13.1, 1.0), 1.9), (.35, (5.1, 11.6, 1.2), 1.5), (1, (3.7, 7.1, 1.4), .55)):
        e, to = stage(*e), stage(to, 0, 0)
        K.append((START + (END - START) * u, dict(eye=tuple(e), to=tuple(to), lens=30, blur=0, roll=roll_for(e, to, UP))))
    S.camera(K, hand=.05)
    S.shake(hit, .03, .7)
    return lambda t: None
