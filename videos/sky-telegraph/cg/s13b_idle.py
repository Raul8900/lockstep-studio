"""Which was great, in 1859: Portland's battery stands there with nothing on it, and past it the sounder goes on hammering by itself."""
from _wire import current_wire
from s13_portland import *

START, END = at('now', 'which') - .08, at('now', 'now') - .10
CLICKS = morse("THE CURRENT IS STEADIER", START + .02, .040)


def build(S):
    S.center, S.size = Vector((0, 0, .8)), 3
    m = metals(S)
    P, a, c, Y = portland(S, m)
    G = ground(S, m, GROUND, .25)
    grey(S, .95)
    way, on_ = street(S)
    pts = [tuple(c), (c.x + .30, c.y + .30, .60), (c.x + .55, c.y + 1.1, .16), (3.25, 2.3, .05), (3.3, 3.6, .05), (3.36, 4.5, .66)] + through(S, 3.4, 5.6) + way
    _, run = current_wire(S, pts, .013, base="#2a4a38", name="line", metal=False, wave=2.6)
    e = G + Vector((0, 0, .13))
    S.wire([tuple(p) for p in lead_curve(a, e, 1.0)], .026, mat=m["silk"], name="lead", smooth=False)
    loop_end(S, m, tuple(e))
    lamp = S.light((c.x + .2, c.y - .1, .9), kind="point", color="#ffc070", power=1.0, size=.2, name="glow")
    top = P + Vector((0, 0, .05))
    S.camera([(START, dict(eye=(P.x - .80, P.y - 3.5, 2.35), to=(P.x + .34, P.y, 1.42), lens=38, focus=tuple(top), blur=.016)),
              (START + .55, dict(eye=(P.x - .70, P.y - 3.6, 2.32), to=(P.x + .60, P.y, 1.38), lens=38, focus=tuple(top), blur=.016)),
              (END, dict(eye=(.10, -4.3, 2.05), to=(1.35, .1, 1.02), lens=40, focus=(1.5, -.3, 1.1), blur=.012))], hand=.15, near=.05)
    S.bloom, S.halation = .40, .12

    def pose(t):
        k = down(CLICKS, t)
        Y.rotation_euler.x = PULL * k
        run(3.4 + 24 * k, 1.3 * (t - START))
        lamp.data.energy = 6 + 30 * k
    return pose
