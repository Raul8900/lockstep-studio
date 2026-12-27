"""Portland, the same minute: the wire is lifted off the battery and set on the post that goes to the ground, so the line still runs from
earth to earth, with nothing in it to drive a current. Nothing moves."""
from _telegraph import *
from _hand import *

START, END = at('talk', 'battery', edge='t1') + .16, at('talk', 'how') - .42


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


def street(S):
    """The pole across the street: one arm, two glasses. The line from Boston ends on the near one and drops from it to the window;
    another company's wire runs on past the other. -> the line's way from the window's tube to the pole, and from the pole on towards Boston."""
    pole, pot, iron = S.mat("wood", "#3a2718", .85), S.mat("glass", "#9fc4b8", .1), S.mat("iron", "#15151a", .5)
    S.cyl(1.3, 120, at=(1.2, 101.4, -33), mat=pole, name="pole")
    S.box((13, 1.2, 1.4), (1.2, 100.4, 21.5), pole, name="arm")
    for x in (-4.4, 4.4):
        S.cyl(.62, 2.0, at=(1.2 + x, 100.4, 23.2), mat=pot, name="insulator")
    for s in (-1, 1):
        S.wire([(-3.2, 100.4, 24), (-3.2 + s * 60, 106, 19.5), (-3.2 + s * 150, 112, 25)], .07, mat=iron, name="other line")
    return [(3.38, 7.0, 1.5), (3.35, 9, 2.4), (3.6, 24, 5.2), (4.6, 60, 12.6), (5.5, 98.6, 23.6), (5.6, 100.0, 24.0)], [(5.6, 100.0, 24.0), (30, 101, 20.6), (66, 104, 19.5), (156, 110, 25)]


GROUND = (.62, -1.62, 0)                                                          # where the post to the earth stands


def lead_curve(a, e, over, n=44):
    """The battery's wire from the sounder's post a to its free end e; over 0..1: held towards the battery .. bent over on to the ground's post."""
    a, e = np.array(a, float), np.array(e, float)
    u = np.linspace(0, 1, n)[:, None]
    q1 = a + np.array([-.5, .2, .55]) * (1 - over) + np.array([-.55, -.25, .42]) * over
    q2 = e + np.array([.28, -.05, .30]) * (1 - over) + np.array([.10, .42, .46]) * over
    B = (1 - u) ** 3 * a + 3 * u * (1 - u) ** 2 * q1 + 3 * u ** 2 * (1 - u) * q2 + u ** 3 * e
    B[:, 2] = np.maximum(B[:, 2], .03)
    return B


def grey(S, dim=1.0, sun=1.0):
    """The same morning in Portland: broad day, the window to the north-east, so more sky than sun."""
    S.sky(height=33, turn=2.2, strength=.27 * dim, power=sun)
    s = S.light((-7, 8.4, 7.6), to=(0, 0, .4), kind="sun", color="#fff0d8", power=1, size=.8)
    s.data.energy = 8.0 * dim * sun
    S.light((6, -6, 6), to=(0, 0, .3), color="#b7c9e4", power=.45 * dim, size=5)
    S.light((0, 5.0, 6.5), to=(0, -.5, .3), color="#dbe8ff", power=.60 * dim, size=5)
    S.motes(80, box=(6, 7, 3.7), r=.005, power=.7)


def loop_end(S, m, at=(0, 0, 0)):
    """The bare end of a wire bent round into a loop, as it was dropped over a post."""
    a = np.linspace(.35, TAU - .25, 26)
    pts = [(.062 * math.sin(x), .062 * math.cos(x), .006 * (x / TAU - .5)) for x in a] + [(-.030, .115, .004), (-.012, .20, .012)]
    return S.wire(pts, .0165, at=at, mat=m["copper"], name="loop")


def lead(S, m):
    """The free wire and its bare looped end, to be placed frame by frame -> put(points, where its end is)."""
    n = 44
    cu = S.wire([(0, 0, i) for i in range(n)], .026, mat=m["silk"], name="lead", smooth=False)
    eye = loop_end(S, m)

    def put(B):
        cu.data.splines[0].points.foreach_set("co", np.concatenate([B, np.ones((n, 1))], 1).astype("f4").ravel())
        cu.data.update_tag()
    return put, eye


def build(S):
    S.center, S.size = Vector((0, 0, .8)), 3
    m = metals(S)
    P, a, c, Y = portland(S, m)
    G = ground(S, m, GROUND, .25)
    grey(S)
    way, on_ = street(S)
    S.wire([tuple(c), (c.x + .30, c.y + .30, .60), (c.x + .55, c.y + 1.1, .16), (3.25, 2.3, .05), (3.3, 3.6, .05), (3.36, 4.5, .66)] + through(S, 3.4, 5.6) + way, .016, mat=m["silk"], name="line")
    S.wire(on_, .07, mat=S.mat("iron", "#15151a", .5), name="line")
    put, eye = lead(S, m)
    w0, off, on = at('talk', 'will') - .05, at('talk', 'so', edge='t1') + .05, at('talk', 'battery', 2, edge='t1') + .06
    top, end = P + Vector((0, 0, .13)), G + Vector((0, 0, .13))

    def place(t):
        u, v = tw(t, w0, w0 + .28), tw(t, off, on - .12)
        p = top.lerp(end, v)
        p.z = lerp(top.z, end.z + .16, v) + .26 * u * (1 - v) + .62 * math.sin(pi * v)          # up, over in an arc, a breath above the post
        return p + Vector((0, 0, -.16 * tw(t, on - .12, on)))                                  # and on to it

    # his hand: finger and thumb on the wire, a little above its bare end; it comes in for it, carries it over, lets go
    H = hand(S, None, at=(0, 0, 0), turn=(-30, 20, 66), curl={"Index": (62, 92, 58), "Middle": (72, 102, 66), "Ring": (78, 104, 68), "Little": (82, 104, 68)}, thumb=(46, 30, 44), spread=1, bend=-4, sleeve=3.4)
    S.on_frame(lambda t: setattr(H, "location", place(t) + Vector((.13, -.05, .11)) + Vector((1.9, -.5, .9)) * (1 - tw(t, w0 - .34, w0 - .03, E.out3) + tw(t, on + .06, on + .55, E.io2))))
    S.on_frame(lambda t: put(lead_curve(a, place(t), tw(t, off, on))))

    def pose(t):
        k = tw(t, w0, w0 + .3) * (1 - tw(t, on - .15, on))
        eye.location = place(t)
        eye.rotation_euler = (.35 * k, -.30 * k, 0)
        Y.rotation_euler.x = 0
    S.anchor("ground", offset=tuple(G + Vector((0, 0, .10))))
    dead = at('talk', 'wire') - .1
    S.camera([(START, dict(eye=(P.x - .85, P.y - 3.5, 2.45), to=(P.x + .10, P.y, 1.80), lens=46, focus=tuple(top), blur=.014)),
              (off, dict(eye=(P.x - .70, P.y - 3.8, 2.40), to=(P.x + .22, P.y - .1, 1.76), lens=45)),
              (on + .05, dict(eye=(-.10, -5.0, 2.25), to=(.72, -1.0, .78), lens=42, focus=tuple(end), blur=.012)),
              (dead + .5, dict(eye=(.25, -5.0, 2.05), to=(1.08, -.6, .92), lens=42, focus=(1.2, -.7, 1.0), blur=.010)),
              (END, dict(eye=(.45, -4.75, 1.95), to=(1.22, -.4, .98), lens=42, focus=(1.2, -.7, 1.1), blur=.010))], hand=.10, near=.05)
    S.bloom, S.halation = .26, .06
    return pose
