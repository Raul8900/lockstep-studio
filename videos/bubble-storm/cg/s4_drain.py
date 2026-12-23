"""COLOUR + DRAIN: the bubble close. Blue, gold, silver slide down it as the top thins; then the black film spreads."""
from _bubble import *

START, END = at('colour', 'and') - 0.08, at('drain', 'spreads', edge='t1') + 0.10


TURN = lambda t: (0.06, -0.08, 0.42 + 0.030 * t)
drain = lambda c, t: .85 * tw(t, c['col'], c['silver'] + .25, E.ioSine) + .07 * tw(t, c['silver'] + .25, c['black'], E.ioSine)      # ends at .92: s5_pop starts there


def where(S, ts, nm, box, dr, taken, eye, lo=120, hi=640, wall=-1):
    """The point of the bubble's near wall (wall=1: its far one, whose colours are what one sees low down) whose film is `nm`
    thick all through the times ts and shows that thickness's colour from `eye`, in a patch that is all alike: the same sum the
    shader does. A film seen at a slant has the colour of a thinner one (its thickness times the cosine of the angle inside it),
    so the place must be one looked at nearly straight. box: x0, x1, z0, z1; dr(t): how far it has drained."""
    g = np.random.RandomState(1)
    x, z = g.uniform(box[0], box[1], 6000), g.uniform(box[2], box[3], 6000)
    y2 = 1 - x * x - z * z
    P = np.stack([x, wall * np.sqrt(np.maximum(y2, 0)), z], 1)[y2 > .12]

    def thick(P, t):
        h = storms(S)(t)
        H, W = h.shape
        q = P @ np.array(Euler(TURN(t)).to_matrix())                         # into the bubble's own turn
        u, v = np.arctan2(q[:, 1], q[:, 0]) / TAU + .5, np.arccos(np.clip(-q[:, 2], -1, 1)) / pi
        s = lambda u, v: h[(v * H).astype(int) % H, (u * W).astype(int) % W]
        k = 1.12 / TAU
        w = np.clip((np.abs(q[:, 2]) - .66) / .2, 0, 1)
        w = w * w * (3 - 2 * w)
        a = s(u, v) * (1 - w) + s(q[:, 0] * k + .31, q[:, 1] * 2 * k + .27 + .41 * (q[:, 2] < 0)) * w
        return (lo + (hi - lo) * a) * (1 - dr(t) * (q[:, 2] * .5 + .5) ** 1.4)
    v = np.array(eye) - P
    c = np.abs((v * P).sum(1)) / np.linalg.norm(v, axis=1)
    seen = np.sqrt(1 - (1 - c * c) / 1.333 ** 2)
    cost = 0.0
    for t in ts:
        n = thick(P, t)
        cost = cost + np.abs(n - nm) + np.abs(n * seen - nm)
        for d in fib(12) * .045:                                             # and all round it
            Q = P + d
            cost = cost + .15 * np.abs(thick(Q / np.linalg.norm(Q, axis=1, keepdims=True), t) - nm)
    for p in taken:
        cost += 400 * len(ts) * (np.linalg.norm(P - np.array(p), axis=1) < .32)
    i = int(np.argmin(cost))
    print(f"  {nm} nm at {np.round(P[i], 2)}: the film there is {' '.join(f'{thick(P[i:i + 1], t)[0]:.0f}' for t in ts)} nm and looks like {' '.join(f'{thick(P[i:i + 1], t)[0] * seen[i]:.0f}' for t in ts)}", flush=True)
    return tuple(P[i])


def build(S):
    S.center, S.size, S.sharp = Vector((0, 0, 0)), 2.0, True
    sky = [evening(S), ("dome", (-.35, -.8, .6), .55, "#ffe9d2", 2.0)]
    m, d = film(S, 120, 640, gain=2.2, light=sky)
    b = ball(S, m, 256)
    S.deform(b, lambda t, V: wobble(t, V, 1e9))
    dim = lambda t: lerp(1, DIM, tw(t, at('colour', 'silver') + .9, at('drain', 'black') + .4, E.ioSine))
    dusk(S, dim=dim)
    S.bloom, S.halation = .32, .28
    c = {k: at(*a) for k, a in dict(col=('colour', 'countdown'), thick=('colour', 'thickness'), blue=('colour', 'blue'), gold=('colour', 'gold'), silver=('colour', 'silver'),
                                    slide=('drain', 'slides'), black=('drain', 'black'), hole=('drain', 'hole'), once=('drain', 'once'), spreads=('drain', 'spreads')).items()}
    eye = {k: Vector(v) for k, v in dict(blue=(.15, -4.3, 1.30), gold=(.22, -4.15, 1.52), silver=(.28, -4.0, 1.75), black=(.32, -3.90, 1.95)).items()}
    taken = []
    for name, nm, box in (("blue", 250, (-.75, -.10, -.92, -.32)), ("gold", 152, (-.25, -.19, .45, .50)), ("silver", 102, (-.04, .12, .60, .72))):
        p = where(S, np.linspace(c[name] + .2, c['silver'] + .8, 4), nm, box, lambda t: drain(c, t), taken, eye[name], wall=1 if name == 'blue' else -1)
        taken.append(p)
        S.anchor(name, None, p)
    S.anchor('black', None, (-.05, -.42, .905))
    # the camera rises as the top thins: the black film is clear, and only looks black with the dark field behind it
    S.camera([
        (START, dict(eye=(-.35, -5.5, .35), to=(0, 0, -.20), lens=50, blur=.010)),
        (c['blue'], dict(eye=eye['blue'], to=(.02, 0, .08), lens=50, blur=.007)),
        (c['silver'], dict(eye=eye['silver'], to=(.02, 0, .10), lens=50)),
        (c['black'], dict(eye=eye['black'], to=(.0, 0, .12), lens=50)),
        (END, dict(eye=(-.15, -4.35, 2.08), to=(0, 0, .02), lens=50)),
    ], hand=.18)

    def pose(t):
        b.rotation_euler = TURN(t)
        d['drain'].default_value = drain(c, t)
        # it turns black at the top, creeps on while we are told what it is, and then runs
        lvl = 1.05 - .39 * tw(t, c['black'] - .55, c['black'] + 1.0, E.out3) - .18 * tw(t, c['hole'], c['once'], E.ioSine) - .66 * tw(t, c['once'], END, E.ioSine)
        d['black'].default_value = lvl
    return pose
