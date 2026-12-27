"""The telegraph's power in 1859: glass tumblers of acid, zinc and platinum in them, joined in a row, bubbling, and the wire that leaves
them. No plug, no socket. Decimetres."""
from _telegraph import *
from _wire import *

START, END = at('hook', 'his') - .06, at('hook', 'that') - .06


def compass(S, m, at_):
    """A desk compass, a hand wide -> its needle (turn about z)."""
    x, y, z = at_
    g = S.empty(at_, "compass")
    S.lathe([(0, 0), (.62, 0), (.66, .03), (.68, .20), (.72, .23), (.72, .27), (.655, .27), (.64, .225), (.64, .10), (0, .10)], mat=m["brass"], parent=g, name="bowl")
    S.lathe([(0, .100), (.638, .100), (.638, .106), (0, .106)], mat=S.mat("matte", "#e9e0c8", .7, wear=.15), parent=g, name="card")
    ink, red = S.mat("matte", "#17120f", .6, wear=0), S.mat("matte", "#7c1f18", .6, wear=0)
    for i in range(72):
        a = TAU * i / 72
        l = .075 if i % 9 == 0 else .05 if i % 3 == 0 else .03
        S.box((.010 if i % 9 == 0 else .005, l, .002), ((.615 - l / 2) * math.sin(a), (.615 - l / 2) * math.cos(a), .1075), ink, rot=(0, 0, -a), parent=g, name="tick")
    S.lathe([(.360, .1062), (.364, .1078), (.368, .1062)], mat=ink, parent=g, seg=96, name="ring")
    for i, n in enumerate("NESW"):
        a = TAU * i / 4
        S.text(n, .135, .002, at=(.465 * math.sin(a), .465 * math.cos(a), .108), mat=red if n == "N" else ink, rot=(0, 0, 0), font="playfair-display", bevel=0, parent=g)
        S.prism([(0, .33), (.052, .052), (0, 0), (-.052, .052)], .002, at=(0, 0, .1075), mat=ink if i % 2 == 0 else red, axis="z", parent=g, name="point").rotation_euler = (0, 0, -a)
    N_ = S.empty((0, 0, .185), "needle")
    N_.parent = g
    S.prism([(0, .545), (.040, .03), (.040, -.03), (0, 0), (-.040, -.03), (-.040, .03)], .010, mat=S.mat("steel", "#24407c", .20, wear=.1), axis="z", parent=N_, name="north")
    S.prism([(0, -.545), (-.040, .0), (.040, .0)], .009, mat=S.mat("steel", "#c9ccd2", .22, wear=.1), axis="z", parent=N_, name="south")
    S.lathe([(0, -.075), (.012, -.075), (.012, .0), (.05, .004), (.045, .020), (.018, .034), (0, .036)], mat=m["brass"], parent=N_, seg=32, name="cap")
    S.lathe([(0, .245), (.654, .245), (.654, .253), (0, .253)], mat=S.mat("glass", "#ffffff", 0, wear=0), parent=g, name="glass").visible_shadow = False
    return N_


def build(S):
    S.center, S.size = Vector((0, 0, 1)), 3
    m = metals(S)
    I, Q = swell([(START - 1, .45), (at('hook', 'acid'), .45), (END, .8), (END + 1, .8)])                # the battery's own current
    sky = Sky(S, bright=lambda t: 9 + 4 * abs(I(t) - .42), pace=1.6, lift=.26, stars=0)
    S.env([sky.round()])
    S.paint(sky.seen, under=True)
    office(S, m, 6.0)
    g, (_, P) = battery(S, m, (-3.95, 1.25, 0), 4)
    for i in range(3):                                                              # each strip is held in a brass clamp, and the strap to the next jar in that
        S.box((.26, .20, .15), (1.25 * i, 0, 1.84), m["brass"], bevel=.02, parent=g, name="clamp")
        S.cyl(.055, .10, at=(1.25 * i, -.12, 1.84), mat=m["brass"], axis="y", bevel=.015, parent=g, name="thumbscrew")
    bpy.context.view_layer.update()
    P = g.matrix_basis @ P
    C = Vector((.62, -.62, 0))
    needle = compass(S, m, tuple(C))
    K = [tuple(P), (P.x + .18, P.y - .30, 2.24), (C.x - .32, C.y + .95, .98), (C.x - .10, C.y + .42, .50), (C.x, C.y, .43), (C.x + .16, C.y - .50, .40), (C.x + .62, C.y - .74, .16), (C.x + 1.2, C.y - .25, .05), (2.7, 1.6, .05), (3.12, 3.6, .05), (3.24, 4.8, .60)] + through(S, 3.3, 6.0) + \
        [(3.42, 7.4, 1.6), (3.7, 9.5, 2.6), (4.8, 24, 6.4), (7.2, 60, 14.4), (9.2, 100, 23.6)]
    _, run = current_wire(S, K, .020, base="#2a2118", name="line", axis="x", wave=.62, metal=False)
    pole = S.mat("wood", "#1c130c", .9)
    S.cyl(1.2, 120, at=(13.6, 101.4, -33), mat=pole, name="pole")
    S.box((13, 1.2, 1.4), (13.6, 100.4, 21.5), pole, name="arm")
    for x in (-4.4, 4.4):
        S.cyl(.62, 2.0, at=(13.6 + x, 100.4, 23.2), mat=S.mat("glass", "#9fc4b8", .1), name="insulator")
        S.wire([(13.6 + x, 100.4, 24), (13.6 + x + 60, 104, 19), (13.6 + x + 150, 108, 25)], .10, mat=S.mat("iron", "#15151a", .5), name="street wire")
    paper = S.mat("matte", "#b9ab88", .9, wear=.2)
    S.box((1.5, 2.2, .012), (-1.5, -1.5, .014), paper, rot=(0, 0, .25), name="form")
    path = np.array(K[:9], float)
    lamps = [S.light(tuple(p), kind="point", color="#ffb25a", power=1.0, size=.12, name="glow") for p in (path[2] + [0, -.12, .15], path[4] + [.1, -.1, .16], path[6] + [0, 0, .25])]
    for l in lamps:
        l.visible_glossy = l.visible_camera = False
    S.light((-5, -4, 5), to=(-.5, 0, .6), color="#ffb070", power=.42, size=2.2)
    S.light((5, 7, 7), to=(-1, 0, 1), color="#4dffa0", power=.42, size=4)
    S.light((-7, 6, 6), to=(-1, 0, 1), color="#ff4a5a", power=.60, size=4)
    # hydrogen, off the zinc: it streams up from spots on the metal, and froths where it breaks
    q = np.random.RandomState(8)
    n, vents = 1900, 420
    vj, va, vz = q.randint(0, 4, vents), q.uniform(-pi, 0, vents), q.uniform(.0, .70, vents)
    v = q.randint(0, vents, n)
    ph, sp, sz_ = q.uniform(0, 1, n), q.uniform(.28, .55, n), q.uniform(.0040, .0085, n) * (1 + .9 * (q.uniform(0, 1, n) > .93))
    froth = q.uniform(0, 1, n) < .34
    fa, fr, fj = q.uniform(0, TAU, n), q.uniform(.41, .512, n), q.randint(0, 4, n)
    wa, wr = q.normal(0, .035, n), q.uniform(.415, .495, n)

    def bubbles(t):
        u = (ph + t * sp) % 1
        an = va[v] + wa * (.3 + u) + .035 * np.sin(14 * u + 20 * vz[v] + 9 * t)
        r = wr + .012 * np.sin(23 * u + 40 * ph)
        up = np.stack([-3.95 + 1.25 * vj[v] + r * np.cos(an), 1.25 + r * np.sin(an), .27 + vz[v] + (.80 - vz[v]) * u], 1)
        top = np.stack([-3.95 + 1.25 * fj + fr * np.cos(fa), 1.25 + fr * np.sin(fa), 1.082 + .006 * np.sin(31 * t + 50 * ph)], 1)
        return np.where(froth[:, None], top, up), np.where(froth, 1.7 * sz_ * (.4 + .6 * u), sz_ * (.7 + .5 * u))
    S.points(bubbles, n, S.mat("ceramic", "#f4ffe0", .05, wear=0, **{"Emission Color": (.8, 1, .55, 1), "Emission Strength": .10}), name="bubbles")
    for o in bpy.data.objects:                                                     # dilute sulphuric acid, a little green from the glass, lit through
        if o.name.startswith("acid"):
            o.data.materials.clear()
            o.data.materials.append(S.mat("glass", "#b9e08a", .0, wear=0, IOR=1.12))
        if o.name.startswith("platinum"):
            o.data.materials.clear()
            o.data.materials.append(S.mat("steel", "#74777a", .55, wear=.8, brushed=.3))
        if o.name.startswith("zinc"):
            o.data.materials.clear()
            o.data.materials.append(S.mat("steel", "#8d9298", .55, wear=1.0, brushed=.3))
    acid = S.light((-2.0, 2.6, .55), to=(-2.2, -1, .8), color="#c8ff7a", power=1.0, size=2.6, name="through the jars")
    acid.visible_camera = acid.visible_glossy = False
    acid.data.energy = 330
    S.light((-1.6, -3.4, 1.6), to=(-1.9, 1.2, .8), color="#e9ffd0", power=.22, size=1.6)
    S.camera([(START, dict(eye=(-3.25, -.95, .84), to=(-2.72, 1.25, .84), lens=36, focus=(-2.7, .75, .8), blur=.010)),
              (END, dict(eye=(-1.35, -1.25, 1.24), to=(-.95, 1.25, 1.03), lens=33, focus=(-1.2, .75, .9)))], hand=.25, near=.05)
    S.bloom, S.halation = .45, .12
    # the needle follows the current, a little late, and swings past: worked out once, then read
    dt = 1 / 240
    T = np.arange(START - 1, END + .5, dt)
    a, w, A = math.atan(1.7 * I(T[0])), 0.0, []
    for t in T:
        w += dt * (260 * (math.atan(1.7 * I(t)) - a) - 9 * w)
        a += dt * w
        A.append(a)

    def pose(t):
        k = abs(I(t)) ** 2.4                                                        # dim, dark, bright, dark, blinding: the needle says how much
        run(.01 + 11 * k, 1.5 * Q(t))
        needle.rotation_euler.z = -float(np.interp(t, T, A))
        for l in lamps:
            l.data.energy = 9 * k
    return pose
