"""THE POP, slowed down: a hole opens in the black, its rim runs round the bubble throwing off drops, and the drops hang
as the evening comes back."""
from _night import *

START, END = at('drain', 'spreads', edge='t1') + 0.10, at('loop', 'every') + 0.55
POLE = Vector((.28, -.45, .85)).normalized()


def build(S):
    S.center, S.size, S.sharp = Vector((0, 0, 0)), 2.0, True
    sky = [soft(S), ("dome", (-.35, -.8, .6), .55, "#ffe9d2", 2.0)]
    m, d = film(S, 120, 640, gain=2.2, light=sky, pole=POLE)
    b = ball(S, m, 256)
    t0, span = START + .28, 1.5
    back = lambda t: tw(t, t0 + .15, t0 + span * 1.15, E.ioSine)              # the light returns as it tears
    nightfall(S, lambda t: lerp(NIGHT, 1, back(t)), lambda t: 1 - back(t))
    S.samples_scale = 2.0
    ang = lambda t: pi * np.clip((t - t0) / span, 0, 1) ** 1.12              # how far round the hole has run
    # drops: each is left by the rim as it passes, flung on along the sphere, then slowed by the air
    n = 9000
    g = np.random.RandomState(3)
    a0 = np.arccos(1 - 2 * (np.arange(n) + .5) / n) * .985 + .015            # evenly over the sphere
    f0 = np.arange(n) * pi * (1 + 5 ** .5)
    fing = .5 + .5 * np.sin(f0 * 17 + 3 * np.sin(a0 * 5))
    ux = POLE.orthogonal().normalized()
    uy = POLE.cross(ux)
    A, B, C = (np.array(v) for v in (POLE, ux, uy))
    ring = np.cos(f0)[:, None] * B + np.sin(f0)[:, None] * C
    P0 = np.cos(a0)[:, None] * A + np.sin(a0)[:, None] * ring
    along = -np.sin(a0)[:, None] * A + np.cos(a0)[:, None] * ring
    born = t0 + span * (a0 / pi) ** (1 / 1.12)
    v = along * (g.gamma(2.2, .15, n) * (.5 + fing))[:, None] + P0 * g.normal(.22, .16, n)[:, None] + g.normal(0, .07, (n, 3))
    r = .0026 * g.pareto(2.6, n).clip(.25, 5) + .0020
    drag = 1.6

    def drops(t):
        k = np.maximum(t - born, 0)
        P = P0 + v * ((1 - np.exp(-drag * k)) / drag)[:, None] + np.array((0, 0, -.035)) * (k ** 1.6)[:, None] \
            + .012 * np.sin(np.stack([k * 1.7 + f0, k * 1.3 + 2 * f0, k * 1.1 + 3 * f0], 1)) * np.minimum(k, 1)[:, None]
        return P, np.where(t >= born, r, 0) * np.clip((P[:, 1] + 1.45) / .5, 0, 1)           # none against the lens
    glint = S.lens([evening(S), ("glow", (.42, .90, .05), .15, "#ffb878", 34.0), ("glow", (-.75, .60, .30), .10, "#c8b8ff", 5.0)])      # the last light, behind them
    S.points(drops, n, glint, name="drops")
    # the rim: the film's water, gathered in a rolling bead
    q = 720
    fi = np.arange(q) * TAU / q
    rim = S.wire([(math.cos(x), math.sin(x), 0) for x in fi], .01, mat=glint, closed=True, smooth=False, name="rim")
    bpy.ops.object.select_all(action="DESELECT")
    rim.select_set(True)
    bpy.context.view_layer.objects.active = rim
    bpy.ops.object.convert(target="MESH")
    rim = bpy.context.object

    def roll(t, V):
        a = float(ang(t))
        f = np.arctan2(V[:, 1], V[:, 0])
        lump = .5 + .5 * np.sin(f * 23 + 9 * a) * np.sin(f * 41 - 5 * a)
        core = np.stack([np.cos(f), np.sin(f), 0 * f], 1)
        off = (V - core) * (np.clip(a * 2.2, 0, 1) * np.clip((pi - a) * 3, 0, 1) * (.35 + 1.1 * lump ** 2))[:, None]
        aa = a + .05 * min(a, 1) * np.sin(f * 11 + 2) * np.sin(f * 5)
        dir_ = np.cos(f)[:, None] * B + np.sin(f)[:, None] * C
        return np.cos(aa)[:, None] * A + np.sin(aa)[:, None] * dir_ + off
    S.deform(rim, roll)
    S.bloom, S.halation = .4, .14
    # from low down against the night, then up to look along the drops into the last light
    S.camera([(START, dict(LAST, blur=.0008)), (t0 + span * .45, dict(eye=(-.06, -4.40, -.55), to=(0, 0, .10), lens=50, blur=.002)),
              (START + (END - START) * .78, dict(eye=(.10, -3.9, -.12), to=(0, 0, .14), lens=48, blur=.004)), (END, dict(eye=(.20, -3.4, -.10), to=(0, 0, .16), lens=48, blur=.005))], hand=.18)

    def pose(t):
        b.rotation_euler = (0.06, -0.08, 0.42 + 0.030 * t)
        d['drain'].default_value = .92
        d['black'].default_value = LEVEL - .1 * tw(t, START, t0 + .6)
        inked(d, t)
        d['hole'].default_value = float(ang(t))
        b.hide_render = bool(ang(t) > pi - .02)
    return pose
