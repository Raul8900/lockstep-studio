"""Boston, Friday 2 September 1859, half past eight in the morning: full day on the desk. The key taps out a strange request in the
American code, and the line is bright while it is down."""
from _telegraph import *
from _hand import *
from _wire import current_wire

START, END = at('talk', 'next') - .10, at('talk', 'battery', edge='t1') + .16


TAPS = morse("CUT OFF YOUR BATTERY", at('talk', 'please') - .10, .046)
EARLY = morse("PO PO BN", at('talk', 'boston') - .3, .052)


def boston(S):
    """What names the town: a white wooden steeple in tiers on a brick tower, as the Old North Church had, and ships' masts."""
    white, brick, dark = S.mat("matte", "#e6e0d2", .7, wear=.15), S.mat("matte", "#8a4632", .9, wear=.3), S.mat("matte", "#23262b", .5, wear=0)
    x, y = -128, 380
    S.box((21, 21, 112), (x, y, -46), brick, name="tower")
    for w, z0, z1 in ((23, 9, 12), (15.5, 12, 29), (18, 29, 31.4), (11.5, 31.4, 44), (13.6, 44, 46)):
        S.box((w, w, z1 - z0), (x, y, (z0 + z1) / 2), white, name="tier")
    for w, z, h in ((15.5, 20, 11), (11.5, 37.6, 8)):
        for s_ in (-1, 1):
            S.box((w * .24, .6, h), (x + s_ * w * .22, y - w / 2 - .1, z), dark, name="louvre")
    S.lathe([(0, 46), (5.6, 46), (4.6, 50), (.5, 86), (0, 87)], at=(x, y, 0), mat=white, seg=8, name="spire")
    S.lathe([(0, 86), (.35, 86), (.35, 91), (1.3, 92), (.3, 93.4), (.2, 97), (0, 97)], at=(x, y, 0), mat=S.mat("brass", "#d09a48", .3), seg=16, name="vane")
    q0 = np.random.RandomState(12)                                                  # the town under it: slate and brick, chimneys, hazy with the morning's smoke
    n = 90
    hx, hy, hh = q0.uniform(-230, 230, n), q0.uniform(150, 370, n), q0.uniform(18, 34, n)
    for c, k in (("#a0705c", 0), ("#8f8a86", 1), ("#b39a80", 2)):
        w = np.arange(n) % 3 == k
        S.scatter(S.box((1, 1, 1), mat=S.mat("matte", c, .95, wear=.2), name="house"), np.stack([hx, hy, -12 + hh / 2 + .10 * (hy - 150)], 1)[w], np.stack([q0.uniform(16, 28, n), q0.uniform(14, 22, n), hh], 1)[w], name="houses")
        S.scatter(S.prism([(-.56, 0), (.56, 0), (0, .5)], 1.06, mat=S.mat("matte", "#6f7680", .8, wear=.2), axis="x", name="roof"), np.stack([hx, hy, -12 + hh + .10 * (hy - 150)], 1)[w], np.stack([q0.uniform(17, 29, n), q0.uniform(16, 24, n), q0.uniform(9, 14, n)], 1)[w], name="slates")
        S.scatter(S.box((2.2, 2.2, 8), mat=S.mat("matte", "#8a5a48", .95, wear=.2), name="stack"), np.stack([hx + 4, hy, -4 + hh + .10 * (hy - 150)], 1)[w], 1.0, name="chimneys")
    spar = S.mat("wood", "#2c2119", .9)
    for sx, sy, k in ((34, 430, 1.0), (150, 400, 1.1), (-30, 520, 1.05)):
        for q_, h in ((-17, 104), (0, 118), (16, 98)):
            S.cyl(.62, h * k, at=(sx + q_, sy, -88 + h * k / 2), mat=spar, name="mast")
            for f, w in ((.62, 21), (.78, 15), (.90, 10)):
                S.box((w, .5, .6), (sx + q_, sy - .5, -88 + h * k * f), spar, rot=(0, .04, 0), name="yard")


def desk(S, m, line=True):
    office(S, m, 5.2)
    outside(S, 2)
    boston(S)
    k, L, (pa, pb) = key(S, m, (0, 0, 0), -.16)
    bpy.context.view_layer.update()
    a, b = k.matrix_basis @ pa, k.matrix_basis @ pb
    S.wire([tuple(a), (a.x - .5, a.y + .3, .40), (a.x - 1.4, a.y + 1.2, .05), (-4.5, 2.6, .04), (-8, 2.9, .04)], .024, mat=m["silk"], name="wire")
    if line:
        S.wire([tuple(p) for p in out(b)], .024, mat=m["silk"], name="wire")
    paper = S.mat("matte", "#8f8468", .9, wear=.2)
    for x, y, r in ((-2.6, -.7, .22), (-2.5, -.55, .10)):
        S.box((1.7, 2.5, .012), (x, y, .012 + .02 * abs(r)), paper, rot=(0, 0, r), name="form")
    S.wire([(1.7, -1.9, .10), (2.6, -.4, .10)], .045, mat=S.mat("wood", "#c08a3a", .4), name="pencil")
    # an inkwell
    S.lathe([(0, 0), (.34, 0), (.36, .04), (.36, .34), (.20, .44), (.17, .56), (.20, .58), (.13, .58), (.13, .40), (0, .10)], at=(-1.65, 1.6, 0), mat=S.mat("glass", "#a8c8c0", .02, wear=0), name="inkwell")
    return (L, b) if not line else L


out = lambda b: [tuple(b), (b.x + .4, b.y + .4, .38), (b.x + 1.2, b.y + 1.5, .05), (3.0, 3.3, .04)]
WINDOW = 5.2


def morning(S, dim=1.0):
    """The Sun a third of the way up the sky, white, off to the south-east; the sky does the rest."""
    S.sky(height=32, turn=.9, strength=.30 * dim)
    s = S.light((6.4, 8.0, 7.2), to=(0, 0, .4), kind="sun", color="#fff0d8", power=1, size=.6)
    s.data.energy = 13.0 * dim
    S.light((-6, -6, 6), to=(0, 0, .3), color="#b9cbe6", power=.45, size=5)
    S.light((0, 4.6, 6.5), to=(0, -.5, .3), color="#dbe8ff", power=.55, size=5)              # the window's own light
    S.motes(90, box=(6, 7, 3.7), r=.005, power=.8)


def line(S, start, x=3.35):
    """The line from the desk out through its porcelain tube to the street -> run(how strong, drift)."""
    p = through(S, x, WINDOW)
    return current_wire(S, start + [(x - .12, 3.75, .10), (x - .05, 4.2, .72)] + p + [(x, 6.6, 1.5), (x + .1, 9, 3)], .017, base="#2a4a38", name="line", metal=False, wave=2.6)[1]


def build(S):
    S.center, S.size = Vector((0, 0, .6)), 3
    m = metals(S)
    L, b = desk(S, m, line=False)
    morning(S)
    run = line(S, out(b))
    hand(S, L, at=(-.10, -.94, .185), turn=(-14, 0, -20), curl=REST, thumb=(30, 20, 20), spread=3, bend=6)
    k = Matrix.Rotation(-.16, 4, "Z") @ Vector(GAP)
    b_, p_ = at('talk', 'boston'), at('talk', 'please')
    S.camera([(START, dict(eye=(1.05, -2.25, .92), to=(.05, -.10, .52), lens=44, focus=tuple(k), blur=.010)),
              (b_ + .15, dict(eye=(1.55, -3.55, 1.30), to=(.10, .10, .86), lens=38, focus=(0, -.5, .5), blur=.007)),
              (p_ - .15, dict(eye=(1.10, -2.75, 1.04), to=(.04, -.12, .60), lens=42, blur=.009)),
              (END, dict(eye=(.62, -1.75, .70), to=(.02, -.26, .38), lens=48, focus=tuple(k), blur=.010))], hand=.2, near=.05)
    S.bloom, S.halation = .30, .08

    def pose(t):
        q = max(down(EARLY, t), down(TAPS, t))
        L.rotation_euler.x = DOWN * (q - .15) * 1.15
        run(.2 + 9 * q, 1.2 * (t - START))
    return pose
