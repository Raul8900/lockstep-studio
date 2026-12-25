"""The dead sounder wakes by itself. The battery's wire lies on the desk; the line glows with what comes down it from the sky."""
from _wire import live_wire
from s13_portland import *
from s12_boston import down, morse

START, END = at('talk', 'working') - .42, at('talk', 'very') - .12
CLICKS = morse("WE ARE WORKING WITH THE AURORA ALONE HOW DO YOU RECEIVE", START + .34, .036)


def build(S):
    S.center, S.size = Vector((0, 0, .8)), 3
    m = metals(S)
    P, a, c, Y = portland(S, m)
    grey(S, .22, sun=.12)
    pts = [tuple(c), (c.x + .30, c.y + .30, .60), (c.x + .55, c.y + 1.1, .16), (3.25, 2.3, .05), (3.3, 3.5, .05), (3.38, 4.25, .30), (3.42, 4.50, .92), (3.46, 4.85, 1.03), (3.5, 5.3, 1.22), (3.5, 5.7, 1.5), (3.45, 6.6, 1.9), (3.4, 9, 2.8), (2.9, 24, 5.6), (.6, 60, 13.2), (-3.2, 100, 23.6)]
    _, run = live_wire(S, pts, .013, base="#2a4a38", name="line", metal=False)
    pole = S.mat("wood", "#3a2718", .85)                                           # and to a pole in the street
    S.cyl(1.3, 120, at=(1.2, 101.4, -33), mat=pole, name="pole")
    pot = S.mat("glass", "#9fc4b8", .1)
    for z in (21.5, 15.5):
        S.box((19, 1.2, 1.4), (1.2, 100.4, z), pole, name="arm")
        for x in (-7.6, -4.4, 4.4, 7.6):
            S.cyl(.62, 2.0, at=(1.2 + x, 100.4, z + 1.7), mat=pot, name="insulator")
    # the loose end, lying where it fell
    e = LOOSE(a)
    S.wire([tuple(p) for p in lead_curve(a, e, 1.0)], .026, mat=m["silk"], name="loose", smooth=False)
    S.lathe([(.040, -.012), (.075, -.012), (.082, 0), (.075, .012), (.040, .012), (.034, 0), (.040, -.012)], at=tuple(e), mat=m["copper"], name="eyelet", seg=40)
    lamp = S.light((c.x + .2, c.y - .1, .9), kind="point", color="#ffc070", power=1.0, size=.2, name="glow")
    turn = at('talk', 'aurora') - .1
    S.light((-3.6, -5.0, 4.2), to=(1.4, -.3, .8), color="#ffdcb4", power=.42, size=2.2)                    # enough to see it by
    S.camera([(START, dict(eye=(.55, -4.3, 1.85), to=(1.38, -.3, 1.05), lens=43, focus=(1.2, -.7, 1.1), blur=.010)),
              (turn, dict(eye=(.85, -3.8, 1.80), to=(1.65, -.1, 1.02), lens=43)),
              (at('talk', 'how') - .1, dict(eye=(1.5, -2.7, 1.75), to=(2.6, 2.0, .85), lens=36, focus=(2.8, 1.6, .3), blur=.014)),
              (END, dict(eye=(2.3, -.4, 1.95), to=(3.3, 6.0, 2.1), lens=30, focus=(3.4, 4.6, .9), blur=.010))], hand=.18, near=.05)
    S.bloom, S.halation = .55, .16

    def pose(t):
        k = down(CLICKS, t)
        Y.rotation_euler.x = PULL * k
        w = tw(t, START + .1, START + .6)
        run(99, 1, 0, w * (3.0 + 15 * k))
        lamp.data.energy = w * (6 + 26 * k)
    return pose
