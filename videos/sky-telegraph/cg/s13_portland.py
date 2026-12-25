"""Portland: the wire is lifted off the battery. Nothing moves."""
from _telegraph import *

START, END = at('talk', 'battery', edge='t1') + .22, at('talk', 'working') - .42


def portland(S, m, wire=True):
    office(S, m, 5.6)
    outside(S, 5)
    b, (Q, P) = battery(S, m, (-3.9, 1.5, 0), 4)
    g, Y, (pa, pb) = sounder(S, m, (1.55, -.1, 0), -1.15)
    bpy.context.view_layer.update()
    P, a, c = b.matrix_basis @ P, g.matrix_basis @ pa, g.matrix_basis @ pb
    paper = S.mat("matte", "#a89a7c", .9, wear=.2)
    S.box((1.7, 2.5, .012), (-1.6, -1.9, .014), paper, rot=(0, 0, .2), name="form")
    return P, a, c, Y


def lead_curve(a, e, rest, n=40):
    """The battery's wire from the sounder's post a to its free end e; rest 0..1: held up .. lying on the desk."""
    a, e = np.array(a, float), np.array(e, float)
    u = np.linspace(0, 1, n)[:, None]
    q1 = (a + np.array([-.5, .2, .55])) * (1 - rest) + np.array([1.2, 2.4, .20]) * rest          # lying, it goes round the back of the board
    q2 = (e + np.array([.28, -.05, .30])) * (1 - rest) + np.array([-.8, -.5, .03]) * rest
    B = (1 - u) ** 3 * a + 3 * u * (1 - u) ** 2 * q1 + 3 * u ** 2 * (1 - u) * q2 + u ** 3 * e
    B[:, 2] = np.maximum(B[:, 2], .03)
    return B


LOOSE = lambda a: Vector((.72, -1.75, .03))


def grey(S, dim=1.0, sun=1.0):
    S.sky(height=20, turn=2.2, strength=.32 * dim, power=sun)
    s = S.light((-7, 8.4, 6.4), to=(0, 0, .4), kind="sun", color="#ffe2b4", power=1, size=1.6)
    s.data.energy = 4.2 * dim * sun
    S.light((6, -6, 6), to=(0, 0, .3), color="#a7bfe2", power=.40 * dim, size=5)
    S.motes(80, box=(6, 7, 3.7), r=.006, power=.7)


def build(S):
    S.center, S.size = Vector((0, 0, .8)), 3
    m = metals(S)
    P, a, c, Y = portland(S, m)
    grey(S)
    S.wire([tuple(c), (c.x + .5, c.y + .4, .5), (3.4, 2.6, .05), (3.7, 5.0, .9)], .024, mat=m["silk"], name="line")
    # the battery's own wire: on the post, then off it
    n = 40
    cu = S.wire([(0, 0, i) for i in range(n)], .026, mat=m["silk"], name="lead", smooth=False)
    eye = S.lathe([(.040, -.012), (.075, -.012), (.082, 0), (.075, .012), (.040, .012), (.034, 0), (.040, -.012)], mat=m["copper"], name="eyelet", seg=40)
    lift, off, fall = at('talk', 'will') - .05, at('talk', 'so', edge='t1') + .05, at('talk', 'dead') - .05
    top = P + Vector((0, 0, .13))

    end = LOOSE(a)

    def place(t):
        u, v = tw(t, lift, lift + .28), tw(t, lift + .22, off)
        s = math.exp(-max(t - off, 0) * 1.5) * math.sin(max(t - off, 0) * 21) * .035                       # it quivers, a hand's breadth clear
        p = top + Vector((.0, -.02, .30 * u)) + Vector((.42 * v + s, -.20 * v, .16 * v + s))
        d = clamp((t - fall) / .42)
        w = d * d if t < fall + .42 else 1 - .10 * math.exp(-(t - fall - .42) * 7) * abs(math.sin((t - fall - .42) * 15))
        q = p.lerp(end, tw(t, fall, fall + .5))
        q.z = p.z + (end.z - p.z) * w
        return q

    rest = lambda t: tw(t, fall + .05, fall + .55)

    def lead(t):
        B = lead_curve(a, place(t), rest(t), n)
        sp = cu.data.splines[0]
        sp.points.foreach_set("co", np.concatenate([B, np.ones((n, 1))], 1).astype("f4").ravel())
        cu.data.update_tag()
    S.on_frame(lead)

    def pose(t):
        eye.location = place(t)
        eye.rotation_euler = (.5 * tw(t, lift, off) * (1 - rest(t)), -.4 * tw(t, lift, off) * (1 - rest(t)), 0)
        Y.rotation_euler.x = 0
    pan = at('talk', 'line') - .1
    S.camera([(START, dict(eye=(P.x - .85, P.y - 3.5, 2.45), to=(P.x + .10, P.y, 1.80), lens=46, focus=tuple(top), blur=.016)),
              (pan, dict(eye=(P.x - .70, P.y - 3.7, 2.35), to=(P.x + .22, P.y, 1.78), lens=46)),
              (END, dict(eye=(.45, -4.5, 1.95), to=(1.30, -.3, 1.02), lens=42, focus=(1.2, -.7, 1.1), blur=.012))], hand=.10, near=.05)
    glow = S.light((-2.2, 4.4, 2.6), to=(P.x, P.y, 1.3), color="#ffe9c4", power=.10, size=1.2)                   # the window's light in the acid
    S.light((-4.5, -3.0, 4.0), to=(.6, .3, 1.0), color="#ffd9b0", power=.10, size=2.0)
    S.bloom, S.halation = .30, .06
    return pose
