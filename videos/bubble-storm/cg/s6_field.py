"""LOOP: the field at dusk with hundreds of bubbles on the wind, each with its own weather. One comes to meet us, until
it stands where the planet stood in the first frame (the scene then melts into that frame)."""
from _bubble import *

START, END = at('loop', 'every') + 0.35, at('loop', 'remember', edge='t1') + 0.30


def build(S):
    S.center, S.size, S.sharp = Vector((0, 0, 0)), 2.0, True
    sky = [("sky", "dusk-field", 1.0, DUSK), ("dome", (-.35, -.8, .6), .55, "#ffe9d2", 2.0)]
    m, d = film(S, 120, 640, gain=2.2, light=sky, tile=2)
    many, _ = film(S, 120, 640, gain=2.0, light=sky, vary=1.0, limb=.5, name="many")
    dusk(S, flies=26)
    g = np.random.RandomState(12)
    wind0 = np.array((.10, -.70, .10))
    P0, r = [], []
    for i in range(6000):                                                    # one at a time, each finding its own piece of sky
        y = 8 * (170 / 8) ** g.uniform(0, 1) ** .72
        k = y + 7
        p, q = np.array((g.uniform(-.40, .40) * k, y, g.uniform(-.30, .62) * k)), float(np.clip(g.gamma(4, .16), .24, 1.35))
        if p[2] < GROUND + 1.4:
            continue
        e = p + wind0 * (END - START)                                        # where it ends: never in front of the one we meet
        if e[1] < 16 and abs(e[0]) < 3.2 and abs(e[2]) < 3.4 or p[1] < 24 and abs(p[0] - .8) < 2.4 and abs(p[2] + .6) < 2.4:
            continue
        s0, w0 = p[[0, 2]] / k, q / k
        if any(np.hypot(*(s0 - o[[0, 2]] / (o[1] + 7))) < .72 * (w0 + u / (o[1] + 7)) + .004 for o, u in zip(P0, r)):
            continue
        P0.append(p), r.append(q)
        if len(P0) == 170:
            break
    P0, r = np.array(P0), np.array(r)
    n = len(P0)
    a, w = g.uniform(0, TAU, (n, 3)), g.uniform(.25, .6, (n, 3))
    wind = wind0 * g.uniform(.75, 1.25, (n, 1))
    kind = S.ball(1, mat=many, seg=64, name="one")
    cloud = S.scatter(kind, P0, r, turn=np.stack([g.uniform(-.3, .3, n), g.uniform(-.3, .3, n), g.uniform(0, TAU, n)], 1), name="bubbles")
    S.deform(cloud, lambda t, V: P0 + wind * (t - START) + .22 * np.sin(w * t * 1.6 + a), blur=False)
    hero = ball(S, m, 256, "hero")
    S.deform(hero, lambda t, V: wobble(t, V, 1e9))
    S.bloom, S.halation = .32, .3
    meet = at('loop', 'next')
    # the last frame is the first frame's view of it: eye (.62, -2.55, .55) looking at (.55, 0, .92), 34 mm
    S.camera([
        (START, dict(eye=(-.5, -9.5, -.2), to=(0, 6, .5), lens=40, blur=.0022, focus=hero)),
        (meet, dict(eye=(-.1, -6.6, .15), to=(.1, 2, .6), lens=38, blur=.0022)),
        (END, dict(eye=(.62, -2.55, .55), to=(.55, 0, .92), lens=34, blur=.003)),
    ], hand=.12)

    def pose(t):
        q = tw(t, START, END, E.io2)
        hero.location = (lerp(1.5, 0, q), lerp(13.0, 0, q ** .8), lerp(-1.2, 0, q))
        hero.rotation_euler = (0.10, -0.12, 0.42 + 0.035 * t)
    return pose
