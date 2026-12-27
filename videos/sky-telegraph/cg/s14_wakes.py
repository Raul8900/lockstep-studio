"""The dead sounder wakes by itself. The battery's wire is on the ground's post; the line glows with what the sky sends down it, in the slow swells
the operators described, cut into letters by Boston's key."""
from _wire import current_wire
from s13_portland import *

START, END = at('talk', 'working') - .42, at('talk', 'very') - .12
CLICKS = morse("WE ARE WORKING WITH THE AURORA ALONE HOW DO YOU RECEIVE", START + .34, .036)


def build(S):
    S.center, S.size = Vector((0, 0, .8)), 3
    m = metals(S)
    P, a, c, Y = portland(S, m)
    G = ground(S, m, GROUND, .25)
    grey(S, .80)
    way, on_ = street(S)
    pts = [tuple(c), (c.x + .30, c.y + .30, .60), (c.x + .55, c.y + 1.1, .16), (3.25, 2.3, .05), (3.3, 3.6, .05), (3.36, 4.5, .66)] + through(S, 3.4, 5.6) + way
    _, run = current_wire(S, pts, .013, base="#2a4a38", name="line", metal=False, wave=2.6)
    _, run_on = current_wire(S, on_, .07, axis="x", name="line", wave=60)          # and on along the street, as bright: it is one circuit
    e = G + Vector((0, 0, .13))
    S.wire([tuple(p) for p in lead_curve(a, e, 1.0)], .026, mat=m["silk"], name="lead", smooth=False)
    loop_end(S, m, tuple(e))
    lamp = S.light((c.x + .2, c.y - .1, .9), kind="point", color="#ffc070", power=1.0, size=.2, name="glow")
    turn = at('talk', 'aurora') - .1
    S.camera([(START, dict(eye=(.55, -4.6, 1.90), to=(1.28, -.4, .98), lens=42, focus=(1.2, -.7, 1.1), blur=.010)),
              (turn, dict(eye=(.85, -3.8, 1.80), to=(1.65, -.1, 1.02), lens=43)),
              (at('talk', 'how') - .1, dict(eye=(1.5, -2.7, 1.75), to=(2.6, 2.0, .85), lens=36, focus=(2.8, 1.6, .3), blur=.014)),
              (END, dict(eye=(2.3, -.4, 1.95), to=(3.3, 6.0, 2.1), lens=30, focus=(3.4, 4.6, .9), blur=.010))], hand=.18, near=.05)
    S.bloom, S.halation = .45, .14

    def pose(t):
        k = down(CLICKS, t)
        Y.rotation_euler.x = PULL * k
        w = tw(t, START + .1, START + .6) * (.80 + .20 * math.sin((t - START) * 1.9))
        run(w * (3.4 + 24 * k), 1.3 * (t - START))
        run_on(w * (3.4 + 24 * k), 9 * (t - START))
        lamp.data.energy = w * (6 + 30 * k)
    return pose
