"""It hits. The field is crushed on the Sun's side, rings like a struck bell, and the crowns light."""
from _space import *

START, END = at('field', 'hit') - .12, at('field', 'electricity') - .10
SUN = np.array([.55, -.10, .83])
SUN = SUN / np.linalg.norm(SUN)


def build(S):
    light_only(S, .36, .07)
    G = Earth(S.project)
    hit = at('field', 'hit') + .10
    lit = SUN + np.array([.2, -.9, 0])

    def seen(t, w, h):
        d = t - hit
        x = 7.2 - 7.5 * d if d < 0 else 7.2 - 4.2 * (1 - math.exp(-d / .5)) - 3.0 * d
        crush = 6.0 - 3.2 * (1 - math.exp(-max(d, 0) / .22)) * (1 - .22 * ease(t, hit + 1.2, END)) + .35 * math.exp(-max(d, 0) / .9) * math.sin(max(d, 0) * 9)
        ring = clamp(max(d, 0) / .12) * math.exp(-max(d, 0) / 3.2)
        hot = clamp(d / .15 + .25) * (.95 - .35 * ease(t, hit + 1.5, END))
        G_ = G(w, h, S.view(), lit, t=2.2 * d, front=x, plasma=1.0, stand=crush, aurora=.35 + 1.25 * ease(t, hit + .3, hit + 2.4), red=.7, colat=.42 + .19 * ease(t, hit + .2, hit + 2.6), stars=.5, far=True, ground=.62, clear=.22,
               lines=field(SUN, t=t, stand=crush, around=15, wide=.014, ring=ring, phase=9.5 * max(d, 0), hot=hot), aa=1)
        return G_ * (1 + .8 * math.exp(-(d / .10) ** 2))
    S.paint(seen)
    up = SUN + np.array([-.35, 0, 0])
    K = []
    for u, e, to, lens in ((0, (2, -13.5, 4.2), SUN * 1.9, 30), (.35, (1.8, -12.0, 4.0), SUN * 1.5, 30), (1, (.7, -7.4, 3.3), SUN * .55, 30)):
        K.append((START + (END - START) * u, dict(eye=e, to=tuple(to), lens=lens, blur=0, roll=roll_for(e, to, up))))
    S.camera(K, hand=.05)
    S.shake(hit, .03, .7)
    return lambda t: None
