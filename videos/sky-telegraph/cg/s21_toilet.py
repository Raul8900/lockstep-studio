"""The lever goes down. Nothing comes: the water stands on electric pumps. Decimetres."""
from _sky import *

START, END = at('now', 'you', 2) - .08, at('loop', 'there') - .10


def build(S):
    S.center, S.size = Vector((0, 0, 4)), 6
    A = Sky(S, bright=14, pace=1.5, lift=.30, stars=0)
    S.env([A.round()])
    S.paint(A.seen, under=True)
    china = S.mat("ceramic", "#e9ebee", .07, wear=0)
    chrome = S.mat("steel", "#d9dce2", .08, wear=.1)
    tile, grout, floor_ = S.mat("ceramic", "#8fb0ad", .16, wear=.1), S.mat("matte", "#6d7473", .9), S.mat("ceramic", "#33363c", .25, wear=.3)
    Y = 3.6
    # the wall of tiles, and a small window in it
    S.box((40, .3, 14), (0, Y + .25, -1.0 + 6.0 - 7 + 3.4), grout, name="grout")
    x, z = np.meshgrid(np.arange(-15, 15) * 1.02 + .5, np.arange(0, 28) * 1.02 + .5)
    x, z = x.ravel(), z.ravel()
    wx0, wx1, wz0, wz1 = -1.55, 4.6, 9.15, 16.35
    keep = ~((x > wx0) & (x < wx1) & (z > wz0) & (z < wz1))
    t_ = S.box((1.0, .14, 1.0), mat=tile, bevel=.03, name="tile")
    S.scatter(t_, np.stack([x[keep], np.full(keep.sum(), Y), z[keep]], 1), 1.0, name="tiles", turn=np.zeros(int(keep.sum())))
    S.box((14, .3, 30), (wx1 + 7, Y + .25, 12), grout, name="wall")
    S.box((14, .3, 30), (wx0 - 7, Y + .25, 12), grout, name="wall")
    S.box((40, .3, 12), (0, Y + .25, wz1 + 6), grout, name="wall")
    fr = S.mat("matte", "#c9c6bd", .4, wear=.1)
    for a, b in (((wx0 + wx1) / 2, wz0), ((wx0 + wx1) / 2, wz1)):
        S.box((wx1 - wx0 + .5, .7, .28), (a, Y, b), fr, bevel=.04, name="frame")
    for a in (wx0, (wx0 + wx1) / 2, wx1):
        S.box((.26, .7, wz1 - wz0), (a, Y, (wz0 + wz1) / 2), fr, bevel=.04, name="frame")
    k = 16
    fx, fy = np.meshgrid((np.arange(k) - k / 2) * 2.04, (np.arange(12)) * -2.04 + 2.5)
    S.scatter(S.box((2.0, 2.0, .1), mat=floor_, bevel=.03, name="slab"), np.stack([fx.ravel(), fy.ravel(), 0 * fx.ravel() - .05], 1), 1.0, name="floor", turn=np.zeros(fx.size))
    # the cistern and its lid
    S.box((5.0, 1.75, 3.5), (0, 2.45, 5.55), china, bevel=.28, name="tank")
    S.box((5.3, 1.95, .34), (0, 2.42, 7.45), china, bevel=.12, name="lid")
    # the pan: a foot, a bowl drawn out to the front, the seat, its cover up
    S.lathe([(0, 0), (1.25, 0), (1.30, .12), (1.12, .5), (.98, 1.3), (1.05, 2.1), (1.45, 2.9), (1.85, 3.5), (1.95, 3.85), (1.90, 3.98), (1.62, 3.98), (1.52, 3.75), (1.25, 3.0), (.75, 2.4), (0, 2.25)], at=(0, 0, 0), mat=china, seg=96, name="bowl").scale = (.92, 1.28, 1)
    S.box((2.0, 2.2, 3.4), (0, 1.75, 2.0), china, bevel=.35, name="neck")
    seat = S.lathe([(1.18, 4.02), (1.95, 4.02), (2.02, 4.10), (1.95, 4.20), (1.55, 4.24), (1.22, 4.18), (1.15, 4.10), (1.18, 4.02)], at=(0, 0, 0), mat=china, seg=96, name="seat")
    seat.scale = (.92, 1.28, 1)
    cov = S.lathe([(0, 0), (1.95, 0), (2.02, .06), (1.95, .14), (0, .20)], at=(.0, 1.40, 5.62), mat=china, seg=96, name="cover")
    cov.scale, cov.rotation_euler = (.84, .74, 1), (pi / 2 - .07, 0, 0)
    for s_ in (-1, 1):
        S.cyl(.10, .42, at=(s_ * .62, 1.42, 4.16), mat=chrome, axis="x", bevel=.03, name="hinge")
    S.lathe([(0, 3.02), (1.10, 3.02)], at=(0, 0, 0), mat=S.mat("glass", "#dff2f0", .0, wear=0, IOR=1.33), seg=64, name="water").scale = (.92, 1.28, 1)
    # the lever
    S.lathe([(0, 0), (.26, 0), (.28, .05), (.24, .12), (0, .14)], at=(-2.12, 1.56, 6.65), axis="y", mat=chrome, name="rose").rotation_euler.z = pi
    H = S.empty((-2.12, 1.36, 6.65), "lever")
    S.cyl(.09, .30, mat=chrome, axis="y", parent=H, bevel=.02, name="spindle")
    S.wire([(0, -.12, 0), (.25, -.18, -.02), (.42, -.20, -.05), (.62, -.20, -.07)], .10, mat=chrome, parent=H, name="handle")
    S.ball(.135, at=(.62, -.20, -.07), mat=chrome, parent=H, seg=32, name="tip")
    # a roll of paper, for company
    S.tube(.62, .22, 1.15, at=(3.55, 3.0, 5.2), axis="x", mat=S.mat("matte", "#d8d5cd", .95, wear=0), name="roll")
    S.box((1.1, .012, 1.3), (3.55, 2.39, 4.6), S.mat("matte", "#d8d5cd", .95, wear=0), name="sheet")
    # only the sky: red through the window, and its bounce
    S.light((4.0, 9.0, 15.0), to=(0, 0, 4.5), color="#ff4436", power=2.2, size=4)
    S.light((-6, -7, 9), to=(0, 1, 5), color="#5f7cff", power=.16, size=6)
    S.light((4, -6, 6), to=(0, 1, 5), color="#ff6a50", power=.10, size=4)
    fl = at('now', 'flush')
    to = at('now', 'toilet')
    push = lambda t: tw(t, fl - .02, fl + .10) * (1 - tw(t, fl + .24, fl + .34)) + tw(t, to - .06, to + .04) * (1 - tw(t, to + .16, to + .24)) + 1.5 * tw(t, to + .32, to + .42)                                     # and it stays down
    S.camera([(START, dict(eye=(-3.6, -11.0, 8.6), to=(-.10, 1.2, 5.7), lens=36, focus=(-.6, .2, 5.6), blur=.008)),
              (END, dict(eye=(-2.9, -8.6, 8.1), to=(-.65, 1.2, 6.1), lens=40, focus=(-.7, .6, 5.8), blur=.008))], hand=.25)
    S.bloom, S.halation = .30, .08

    def pose(t):
        H.rotation_euler.y = .62 * push(t)
    return pose
