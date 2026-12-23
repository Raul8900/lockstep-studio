"""COLOUR + DRAIN: the bubble close. Blue, gold, silver slide down it as the top thins; then the black film spreads."""
from _bubble import *

START, END = at('colour', 'and') - 0.08, at('drain', 'spreads', edge='t1') + 0.10


TURN = lambda t: (0.06, -0.08, 0.42 + 0.030 * t)
drain = lambda c, t: .80 * tw(t, c['col'], c['slide'], E.ioSine)


def where(S, t, nm, box, dr, taken, eye, lo=120, hi=640):
    """The point of the bubble's near side whose film is nearest `nm` thick at time t, in a patch that is all about that
    thick: the same sum the shader does. box: x0, x1, z0, z1 to look in."""
    h = storms(S)(t)
    H, W = h.shape
    g = np.random.RandomState(1)
    x, z = g.uniform(box[0], box[1], 6000), g.uniform(box[2], box[3], 6000)
    y2 = 1 - x * x - z * z
    P = np.stack([x, -np.sqrt(np.maximum(y2, 0)), z], 1)[y2 > .12]
    R = np.array(Euler(TURN(t)).to_matrix())

    def thick(P):
        q = P @ R                                                            # into the bubble's own turn
        u, v = np.arctan2(q[:, 1], q[:, 0]) / TAU + .5, np.arccos(np.clip(-q[:, 2], -1, 1)) / pi
        s = lambda u, v: h[(v * H).astype(int) % H, (u * W).astype(int) % W]
        k = 1.12 / TAU
        w = np.clip((np.abs(q[:, 2]) - .66) / .2, 0, 1)
        w = w * w * (3 - 2 * w)
        a = s(u, v) * (1 - w) + s(q[:, 0] * k + .31, q[:, 1] * 2 * k + .27 + .41 * (q[:, 2] < 0)) * w
        return (lo + (hi - lo) * a) * (1 - dr * (q[:, 2] * .5 + .5) ** 1.4)
    cost = np.abs(thick(P) - nm)
    for d in fib(24) * .055:                                                 # and all round it
        Q = P + d
        cost += .12 * np.abs(thick(Q / np.linalg.norm(Q, axis=1, keepdims=True)) - nm)
    for p in taken:
        cost += 400 * (np.linalg.norm(P - np.array(p), axis=1) < .32)
    i = int(np.argmin(cost))
    print(f"  {nm} nm: the film there is {thick(P[i:i + 1])[0]:.0f} nm", flush=True)
    return tuple(P[i])


def build(S):
    S.center, S.size, S.sharp = Vector((0, 0, 0)), 2.0, True
    sky = [("sky", "dusk-field", 1.0, DUSK), ("dome", (-.35, -.8, .6), .55, "#ffe9d2", 2.0)]
    m, d = film(S, 120, 640, gain=2.2, light=sky)
    b = ball(S, m, 256)
    S.deform(b, lambda t, V: wobble(t, V, 1e9))
    dusk(S)
    S.bloom, S.halation = .32, .28
    c = {k: at(*a) for k, a in dict(col=('colour', 'countdown'), thick=('colour', 'thickness'), blue=('colour', 'blue'), gold=('colour', 'gold'), silver=('colour', 'silver'),
                                    slide=('drain', 'slides'), black=('drain', 'black'), hole=('drain', 'hole'), once=('drain', 'once'), spreads=('drain', 'spreads')).items()}
    eye = {k: Vector(v) for k, v in dict(blue=(.15, -4.3, .55), gold=(.22, -4.1, .70), silver=(.28, -3.9, .82), black=(.35, -3.5, 1.05)).items()}
    taken = []
    for name, nm, box in (("blue", 250, (-.1, .6, .0, .5)), ("gold", 145, (-.75, .05, .2, .75)), ("silver", 100, (-.1, .6, .5, .9))):
        p = where(S, c[name] + .25, nm, box, drain(c, c[name] + .25), taken, eye[name])
        taken.append(p)
        S.anchor(name, None, p)
    S.anchor('black', None, (-.05, -.42, .905))
    S.camera([
        (START, dict(eye=(-.35, -5.6, .10), to=(0, 0, .04), lens=50, blur=.010)),
        (c['blue'], dict(eye=(.15, -4.3, .55), to=(.02, 0, .22), lens=50, blur=.007)),
        (c['black'], dict(eye=(.35, -3.5, 1.05), to=(.0, 0, .50), lens=50)),
        (END, dict(eye=(-.15, -4.6, .95), to=(0, 0, .22), lens=50)),
    ], hand=.18)

    def pose(t):
        b.rotation_euler = TURN(t)
        d['drain'].default_value = drain(c, t)
        lvl = lerp(1.05, .74, tw(t, c['black'] - .55, c['black'] + 1.3, E.out3)) if t < c['once'] else lerp(.74, .12, tw(t, c['once'], END, E.in2))
        d['black'].default_value = lvl
    return pose
