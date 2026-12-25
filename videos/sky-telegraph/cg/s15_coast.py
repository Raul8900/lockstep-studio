"""New England from space that morning: one thread of light between Boston and Portland, the last of the aurora over the edge of the world."""
from _space import *

START, END = at('talk', 'much') - .10, at('now', 'in') - .10


def build(S):
    light_only(S, .34, .06)
    G = Earth(S.project)
    A, B = np.array(BOSTON), np.array(PORTLAND)
    u = np.linspace(0, 1, 60)
    thread = np.array([ll(*(A + (B - A) * k + np.array([.05, .10]) * math.sin(pi * k)), 1 + .0006 + .0035 * math.sin(pi * k)) for k in u])
    dots = lambda p: np.array([ll(p[0], p[1], 1.0008), ll(p[0], p[1], 1.0011)])
    on = tw

    def seen(t, w, h):
        k = on(t, START, START + .5)
        beat = .5 + .5 * np.sin((u * 5 - t * 1.5) * TAU) ** 4 + .4 * np.sin((u * 7 + t * 2.1) * TAU) ** 6            # both ways at once
        gold = np.array([3.4, 1.9, .75])
        L = [(thread, np.full(60, .00026), gold * (beat * k)[:, None]), (thread, np.full(60, .0011), gold * (.10 * beat * k)[:, None])]
        L += [(dots(p), np.full(2, .00055), np.tile(gold * 1.3 * k, (2, 1))) for p in (A, B)] + [(dots(p), np.full(2, .0020), np.tile(gold * .12 * k, (2, 1))) for p in (A, B)]
        return G(w, h, S.view(), ll(6, 6), t=t - START, aurora=1.3, colat=.52, red=.8, close=True, stars=.5, expo=1.05, ground=.62, lines=L, aa=1)
    S.paint(seen)
    e0, e1 = ll(40.4, -67.0, 1.095), ll(41.7, -68.3, 1.060)
    z0, z1 = ll(45.5, -74.5, 1.0), ll(47.0, -77.0, 1.0)
    K = []
    for q in (0, .5, 1):
        e, z = e0 + (e1 - e0) * q, z0 + (z1 - z0) * q
        K.append((START + (END - START) * q, dict(eye=tuple(e), to=tuple(z), lens=26, blur=0, roll=roll_for(e, z, e))))
    S.camera(K, hand=.02, near=.001)
    S.anchor("boston", offset=tuple(ll(*BOSTON, 1.001)))
    S.anchor("portland", offset=tuple(ll(*PORTLAND, 1.001)))
    return lambda t: None
