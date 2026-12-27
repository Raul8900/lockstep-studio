from _sky import *

START, END = at('night', "it's") - .10, at('night', 'midnight', edge='t1') + .14


class Big:
    """Numbers in metres, everything built a hundred times larger: a watch's own parts are too small for the modeller."""
    K = 100

    def __init__(self, S):
        self.S = S

    def __getattr__(self, n):
        f, up = getattr(self.S, n), lambda v: tuple(up(x) for x in v) if isinstance(v, (tuple, list)) else v * self.K

        def call(*a, **k):
            for key in ("at", "size", "depth"):
                if key in k:
                    k[key] = up(k[key])
            if n in ("lathe", "box", "wire", "cyl", "prism"):
                m = 1 if n in ("lathe", "box") else 2
                a = tuple(up(x) if i < m or (n == "box" and i == 1) else x for i, x in enumerate(a))
            if "segs" in k:
                k["seg"] = k.pop("segs")
            return f(*a, **k)
        return call


def build(S0):
    S, up = Big(S0), 100
    S0.center, S0.size = Vector((0, 0, 0)), 5
    # the sky, close and moving faster, sliding over the glass
    sky = Sky(S0, bright=4.5, veil=.4, stars=0, pace=1.6)
    S0.env([sky.round()], seen="#050205")
    brass, dark = S0.mat("gold", "#d8a552", .20, wear=.7), S0.mat("gold", "#6e4c22", .35, wear=.9)
    enamel = S0.mat("ceramic", "#efe6d2", .22, wear=.25)
    blue = S0.mat("matte", "#04050a", .75, wear=0)
    ink = S0.mat("matte", "#0c0a0c", .5, wear=0)
    g = S0.empty((0, 0, 0), "watch")
    S.lathe([(0, -.0075), (.0175, -.0072), (.0228, -.0045), (.0243, 0), (.0236, .0032), (.0222, .0046), (.0212, .0042), (.0208, .0030), (.0206, .0008), (0, .0008)], mat=brass, parent=g, name="case", segs=160)
    S.lathe([(0, .0010), (.0204, .0010), (.0206, .0005), (0, .0004)], mat=enamel, parent=g, name="dial", segs=128)
    for i in range(60):
        a, big = TAU * i / 60, i % 5 == 0
        l = .0017 if big else .0009
        S.box((.00030 if big else .00011, l, .00005), ((.0193 - l / 2) * math.sin(a), (.0193 - l / 2) * math.cos(a), .00104), ink, rot=(0, 0, -a), parent=g, name="tick")
    for i, n in enumerate(("XII", "I", "II", "III", "IIII", "V", "VI", "VII", "VIII", "IX", "X", "XI")):
        if n == "VI":
            continue
        a = TAU * i / 12
        S.text(n, at=(.0153 * math.sin(a), .0153 * math.cos(a), .00104), size=.0040, depth=.00003, mat=ink, rot=(0, 0, -a), font="playfair-display", parent=g)
    # small seconds
    S.lathe([(0, .00103), (.0046, .00103), (.0047, .00110), (.0048, .00103)], at=(0, -.0118, 0), mat=enamel, parent=g, name="seconds", segs=64)
    for i in range(12):
        a = TAU * i / 12
        S.box((.00010, .0007, .00004), (.0041 * math.sin(a), -.0118 + .0041 * math.cos(a), .00108), ink, rot=(0, 0, -a), parent=g, name="tick")

    def hand(L, w, z, tail=.0022, name="hand"):
        h = S0.empty((0, 0, 0), name)
        h.parent = g
        pts = [(-w * .35, -tail), (w * .35, -tail), (w * .30, L * .50), (w * 1.35, L * .68), (w * .25, L * .80), (0, L), (-w * .25, L * .80), (-w * 1.35, L * .68), (-w * .30, L * .50)]
        S.prism(pts, .00022, at=(0, 0, z), mat=blue, parent=h, name=name, axis="z")
        return h
    H, M = hand(.0098, .00130, .0018, name="hour"), hand(.0166, .00098, .0022, name="minute")
    sec = S0.empty((0, -1.18, 0), "sec")
    sec.parent = g
    S.box((.00012, .0052, .00012), (0, .0012, .0014), blue, parent=sec, name="s")
    S.lathe([(0, .0030), (.0009, .0028), (.0012, .0014), (0, .0014)], mat=brass, parent=g, name="pin", segs=32)
    glass = S0.mat("glass", "#ffffff", .0, wear=0, IOR=1.10)
    S.lathe([(0, .0062), (.010, .0058), (.017, .0049), (.0209, .0037), (.0208, .0034), (.017, .0045), (.010, .0054), (0, .0058)], mat=glass, parent=g, name="crystal", segs=128).visible_shadow = False
    # stem, crown and bow
    S.cyl(.0022, .0050, at=(0, .0268, -.0005), mat=brass, axis="y", parent=g, name="stem")
    c = S.lathe([(0, 0), (.0034, -.0002), (.0040, -.0012), (.0040, -.0040), (.0033, -.0050), (0, -.0052)], at=(0, .0292, -.0005), axis="y", mat=brass, parent=g, name="crown", segs=48)
    S.wire([(.0040 * math.cos(a) * 1.7, .0330 + .0062 * math.sin(a), -.0005) for a in np.linspace(-1.12, pi + 1.12, 30)], .0009, mat=brass, parent=g, name="bow")
    q = np.random.RandomState(2)
    # the chain: oval links, each through the next, every other one on its edge; the first through the bow
    oval = [((.0017 if abs(c) > 1e-9 else 0) * np.sign(c) + .00115 * c, .00115 * d, 0) for c, d in ((math.cos(a), math.sin(a)) for a in np.linspace(0, TAU, 28, endpoint=False))]
    link = [S.wire(oval, .00042, mat=brass, closed=True, name="link")]
    s = np.linspace(0, 1, 900)
    px, py = .0005 + .058 * s ** 1.15, .0392 + .012 * np.sin(s * 4.6) - .030 * s ** 2
    d_ = np.concatenate([[0], np.cumsum(np.hypot(np.diff(px), np.diff(py)))])
    along = np.arange(.0004, d_[-1], .00405)
    cx, cy, n_ = np.interp(along, d_, px), np.interp(along, d_, py), len(along)
    S0.scatter(link, np.stack([cx, cy, np.full(n_, -.0042)], 1) * up, 1.0, turn=np.stack([np.arange(n_) % 2 * 1.15 + .2, np.zeros(n_), np.arctan2(np.gradient(cy), np.gradient(cx))], 1), which=np.zeros(n_, "i4"), name="chain")
    # on a wool blanket
    x, y = np.meshgrid(np.linspace(-.14, .14, 260), np.linspace(-.11, .16, 260))
    n = noise3(np.stack([x * 26, y * 26, 0 * x], -1).reshape(-1, 3), 3).reshape(x.shape)
    zz = -.0078 + .0042 * n * np.clip((np.hypot(x, y) - .02) / .03, 0, 1) + .012 * np.clip((np.hypot(x, y) - .035) / .08, 0, 1) ** 2
    me = bpy.data.meshes.new("wool")
    i = np.arange(260 * 260).reshape(260, 260)
    me.from_pydata((np.stack([x, y, zz], -1).reshape(-1, 3) * up).tolist(), [], np.stack([i[:-1, :-1], i[:-1, 1:], i[1:, 1:], i[1:, :-1]], -1).reshape(-1, 4).tolist())
    S0._obj(me, "wool", mat=S0.mat("velvet", "#1d1114", .95, wear=0))
    k = 26000
    P = np.stack([q.uniform(-.13, .13, k), q.uniform(-.10, .15, k), np.zeros(k)], 1)
    P[:, 2] = -.0078 + .0042 * noise3(np.stack([P[:, 0] * 26, P[:, 1] * 26, 0 * P[:, 0]], 1), 3) * np.clip((np.hypot(P[:, 0], P[:, 1]) - .02) / .03, 0, 1) + .012 * np.clip((np.hypot(P[:, 0], P[:, 1]) - .035) / .08, 0, 1) ** 2
    P = P[np.hypot(P[:, 0], P[:, 1]) > .024]
    fz = S.wire([(0, 0, 0), (.0006, .0002, .0009), (.0014, .0002, .0011)], .000045, mat=S0.mat("velvet", "#3a2220", .95, wear=0), name="fuzz")
    S0.scatter(fz, P * up, q.uniform(.7, 1.8, len(P)), turn=np.stack([q.uniform(-.6, .6, len(P)), q.uniform(-.6, .6, len(P)), q.uniform(0, TAU, len(P))], 1), name="nap")
    # the fire, off to the side; the sky's own white, red and green, which alone may show in the glass
    for l in (S0.light((-10, -5, 10), to=(0, 0, 0), color="#ffc79a", power=.42, size=5), S0.light((5, 12, 13), to=(0, 0, 0), color="#ffe6dc", power=.40, size=9)):
        l.visible_glossy = False
    S0.light((11, 7, 3.0), to=(0, 0, 0), color="#ff2a30", power=.26, size=4)
    S0.light((-11, 8, 3.0), to=(0, 0, 0), color="#6dffa0", power=.15, size=4)
    g.rotation_euler = (0, 0, -.10)
    a, b = START, END
    S0.camera([(a, dict(eye=(.6, -6.2, 9.2), to=(0, .35, 0), lens=50, focus=(0, .75, .2), blur=.009)), (b, dict(eye=(-.4, -4.8, 7.4), to=(0, .45, 0)))], hand=.12, near=.4)
    S0.bloom, S0.halation = .30, .06

    def pose(t):
        m = 6.0 + (t - START) / 60                                               # minutes past twelve
        M.rotation_euler.z, H.rotation_euler.z = -TAU * m / 60, -TAU * m / 720
        u = (t - START) * 5
        tick = math.floor(u) + clamp((u - math.floor(u)) * 4) ** 2
        sec.rotation_euler.z = -TAU * (12 + tick / 5) / 60
    return pose
