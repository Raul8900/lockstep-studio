"""A telegraph line beside a railway under the red sky. As the sky swings, a current swells in the whole line at once, dies, and comes
back the other way, as the operators of 1859 felt it do. Metres."""
from _wire import *
from _sky import *

START, END = at('field', 'pushes') - .10, at('field', 'telegraph', edge='t1') + .12


def build(S):
    S.center, S.size = Vector((0, 40, 4)), 8
    I, Q = swell([(START - 1, 0), (at('field', 'pushes') + .05, 0), (at('field', 'electricity') + .15, 1.0), (at('field', 'long') + .1, .85), (at('field', 'in') - .15, 0), (at('field', '1859', edge='t1') - .1, -.9), (at('field', 'meant'), -.75), (at('field', 'telegraph') - .12, 0), (at('field', 'telegraph') + .30, 1.0), (END + 1, .9)])
    sky = Sky(S, bright=lambda t: 11 + 4 * abs(I(t)), pace=1.6)
    S.env([sky.round()])
    S.paint(sky.seen, under=True)
    # the land: low hills, a cutting, the track
    q = np.random.RandomState(11)
    a, r = np.radians(np.linspace(-60, 60, 700)), np.geomspace(2, 6000, 620)
    A, R = np.meshgrid(a, r)
    X, Y = R * np.sin(A), R * np.cos(A) - 8
    n = lambda f, s: noise3(np.stack([X * f, Y * f, 0 * X], -1).reshape(-1, 3), s).reshape(X.shape)
    side = np.clip((np.abs(X + 6) - 5) / 60, 0, 1)
    Z = side * (3.5 * n(1 / 90, 1) + 1.0 * n(1 / 25, 2)) + .10 * n(1 / 3, 3) * np.clip(1 - R / 200, 0, 1) + np.clip((R - 700) / 3000, 0, 1) * np.maximum(70 + 120 * n(1 / 900, 4), 0)
    from _camp import _grid, skylight, AIR
    far = 1 - np.exp(-R / 2600)[..., None]
    grass = np.array([.012, .012, .010]) * (1 + .4 * n(1 / 7, 5))[..., None]
    _grid(S, X, Y, Z, np.clip(grass, .004, 1) * (1 - far), AIR * 1.6 * far, "land")
    from _camp import tufts
    S.scatter(tufts(S, ("#3c3b26", "#4a4230", "#33391f", "#544a34"), .012), *grass_at(q, 60000), name="grass")
    steel, tie, rock = S.mat("steel", "#b9b4b0", .16, wear=.3), S.mat("wood", "#2a1a12", .9), S.mat("concrete", "#4c4541", .95, wear=.5)
    for s in (-1, 1):
        S.box((.075, 900, .16), (-6 + s * .72, 440, .34), steel, bevel=.02, name="rail")
    k = 420
    S.scatter(S.box((2.5, .24, .18), mat=tie, bevel=.02, name="tie"), np.stack([np.full(k, -6.0), np.arange(k) * .62 - 6, np.full(k, .17)], 1), 1.0, name="ties")
    k = 15000
    bx = q.normal(0, 1.25, k)
    S.scatter(S.ball(1, mat=rock, seg=6, name="stone"), np.stack([-6 + bx, 170 * q.uniform(0, 1, k) ** 1.6 - 7, .20 - .05 * np.abs(bx) ** 1.6], 1), q.uniform(.04, .10, k), name="ballast")
    # poles, a crossarm, glass insulators; one wire
    wood, glass = S.mat("wood", "#3a2718", .85), S.mat("glass", "#7fd0c0", .02, wear=0)
    PX, H, GAP = .0, 7.2, 27.0
    ys = np.arange(-1, 34) * GAP + 6
    jit = np.stack([q.normal(0, .10, len(ys)), 0 * ys, q.normal(0, .06, len(ys))], 1)
    tops = np.stack([PX + 0 * ys, ys, H + 0 * ys], 1) + jit
    pole = S.lathe([(0, -.6), (.17, -.6), (.155, 1.5), (.11, 7.35), (0, 7.42)], mat=wood, name="pole", seg=24)
    S.scatter(pole, tops - [0, 0, H], 1.0, turn=np.stack([q.normal(0, .012, len(ys)), q.normal(0, .015, len(ys)), 0 * ys], 1), name="poles")
    S.scatter(S.box((1.7, .11, .13), (0, 0, 0), wood, bevel=.015, name="arm"), tops + [0, -.13, -.42], 1.0, turn=np.zeros(len(tops)), name="arms")
    ins = S.lathe([(0, 0), (.020, 0), (.020, .10), (.060, .10), (.068, .13), (.050, .17), (.056, .20), (.045, .26), (0, .275)], mat=glass, name="insulator", seg=32)
    IN = np.concatenate([tops + [s * .68, -.13, -.36] for s in (-1, 1)])
    S.scatter(ins, IN, 1.0, name="insulators")
    pts = []
    W = tops + [-.68, -.19, -.17]
    for a_, b_ in zip(W[:-1], W[1:]):
        pts += list(sag(a_, b_, 1.25, 26)[:-1])
    _, run = current_wire(S, pts, .014, name="line")
    pts2 = []
    W2 = tops + [.68, -.19, -.17]
    for a_, b_ in zip(W2[:-1], W2[1:]):
        pts2 += list(sag(a_, b_, 1.40, 18)[:-1])
    _, run2 = current_wire(S, pts2, .014, name="line2")
    lamps = [S.light((0, 0, 0), kind="point", color="#ffb25a", power=1.0, size=.25, name=f"glow{i}") for i in range(4)]
    skylight(S, .55)
    P = np.array(pts)
    on = lambda y: np.array([np.interp(y, P[:, 1], P[:, i]) for i in range(3)])
    y0, y1 = -2.0, 44.0
    cy = lambda t: y0 + (y1 - y0) * (t - START) / (END - START)
    K = []
    for u in np.linspace(0, 1, 6):
        t = START + (END - START) * u
        K.append((t, dict(eye=(-2.5 + .5 * u, cy(t), 1.15 + .5 * u), to=(-1.7 + .5 * u, cy(t) + 40, 13.0 + 1.0 * u), lens=22, blur=0, roll=.10 - .16 * u)))
    S.camera(K, hand=.25, near=.02)
    S.cam.data.clip_end = 1e5
    S.bloom, S.halation = .42, .08

    def pose(t):
        k = abs(I(t)) ** 2.0
        run(.05 + 5.6 * k, 30 * Q(t))
        run2(.05 + 5.0 * k, 30 * Q(t) + 3)
        for i, l in enumerate(lamps):                                              # the wire's own light on the poles and the grass
            c = on(cy(t) + 5 + 13 * i)
            l.location = (c[0], c[1], c[2] - .15)
            l.data.energy = 2600 * k
    return pose


def grass_at(q, k):
    x, y = q.uniform(-34, 34, k), 110 * q.uniform(0, 1, k) ** 1.6 - 4
    ok = np.abs(x + 6) > 2.4
    x, y = x[ok], y[ok]
    side = np.clip((np.abs(x + 6) - 5) / 60, 0, 1)
    P = lambda f: np.stack([x * f, y * f, 0 * x], -1)
    z = side * (3.5 * noise3(P(1 / 90), 1) + 1.0 * noise3(P(1 / 25), 2))
    return np.stack([x, y, z - .02], 1), q.uniform(.40, .95, len(x)), np.stack([q.uniform(-.12, .12, len(x)), q.uniform(-.12, .12, len(x)), q.uniform(0, TAU, len(x))], 1)
