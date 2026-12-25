"""Portland: the wire is lifted off the battery. Nothing moves."""
from _telegraph import *

START, END = at('talk', 'battery', edge='t1') + .22, at('talk', 'working') - .42


def portland(S, m, wire=True):
    office(S, m, 5.6)
    outside(S, 5)
    b, (Q, P) = battery(S, m, (-3.9, 1.5, 0), 4)
    g, Y, (pa, pb) = sounder(S, m, (1.55, -.1, 0), -.42)
    bpy.context.view_layer.update()
    P, a, c = b.matrix_basis @ P, g.matrix_basis @ pa, g.matrix_basis @ pb
    paper = S.mat("matte", "#e6dabb", .85, wear=.2)
    S.box((1.7, 2.5, .012), (-1.0, -1.9, .014), paper, rot=(0, 0, .2), name="form")
    return P, a, c, Y


def lead_curve(a, e, rest, n=40):
    """The battery's wire from the sounder's post a to its free end e; rest 0..1: held up .. lying on the desk."""
    a, e = np.array(a, float), np.array(e, float)
    u = np.linspace(0, 1, n)[:, None]
    q1 = a + np.array([-.5, .2, .55 - .35 * rest])
    q2 = e + np.array([.28 + .25 * rest, -.05 + 1.3 * rest, .30 * (1 - rest)])
    B = (1 - u) ** 3 * a + 3 * u * (1 - u) ** 2 * q1 + 3 * u ** 2 * (1 - u) * q2 + u ** 3 * e
    B[:, 2] = np.maximum(B[:, 2], .03)
    return B


LOOSE = lambda a: Vector((a.x - 1.15, a.y - 2.25, .03))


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
    lift, off = at('talk', 'will') - .05, at('talk', 'so', edge='t1') + .05
    top = P + Vector((0, 0, .13))

    end = LOOSE(a)

    def place(t):
        u, v = tw(t, lift, lift + .28), tw(t, lift + .22, off + .15)
        p = top + Vector((.0, -.02, .42 * u)) + Vector((.70 * v, -.55 * v, .22 * v))
        d = clamp((t - off) / .42)
        w = d * d if t < off + .42 else 1 - .10 * math.exp(-(t - off - .42) * 7) * abs(math.sin((t - off - .42) * 15))
        q = p.lerp(end, tw(t, off, off + .5))
        q.z = p.z + (end.z - p.z) * w
        return q

    rest = lambda t: tw(t, off + .05, off + .55)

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
    S.camera([(START, dict(eye=(P.x + 1.9, P.y - 4.3, 2.75), to=(P.x + .30, P.y, 1.95), lens=46, focus=tuple(top), blur=.022)),
              (off + .5, dict(eye=(P.x + 2.2, P.y - 4.9, 2.6), to=(P.x + .75, P.y - .2, 1.62), lens=42)),
              (END, dict(eye=(P.x + 2.5, P.y - 5.5, 2.35), to=(P.x + 1.35, P.y - .5, 1.25), lens=40, focus=(1.55, -.9, 1.2)))], hand=.10, near=.05)
    S.bloom, S.halation = .30, .06
    return pose
