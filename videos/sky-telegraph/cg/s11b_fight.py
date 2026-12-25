"""The storm was fighting their batteries: one wire, the battery's current pushing out of the cells, the storm's coming in at the
window; where they meet it spits, and the storm drives the meeting place back on to the battery. Decimetres."""
from _telegraph import *
from _wire import *

START, END = at('sparks', 'storm') - .10, at('sparks', 'so') - .08


def tug(S, points, r):
    """The wire of the tug of war -> set(where they meet along y, how strong each side is)."""
    m = S.mat("matte", "#1b2a22", .5, wear=0).copy()
    N = Nodes(m.node_tree)
    b = next(n for n in m.node_tree.nodes if n.type == "BSDF_PRINCIPLED")
    y = N.new("ShaderNodeSeparateXYZ", out=1, _in=(N.new("ShaderNodeNewGeometry", out=None).outputs["Position"],))
    h, ours, theirs = N.value(0), N.value(0), N.value(0)
    far = N.step(N.sub(y, h), -.02, .02)
    near = N.math("EXPONENT", N.mul(N.math("ABSOLUTE", N.sub(y, h)), -5.0))
    N.set(b.inputs["Emission Color"], N.new("ShaderNodeMixRGB", _in=(far, (.30, .62, 1.0, 1), (1.0, .10, .035, 1))))
    N.set(b.inputs["Emission Strength"], N.add(N.add(N.mul(far, theirs), N.mul(N.sub(1, far), ours)), N.mul(near, 26)))
    S.wire([tuple(p) for p in points], r, mat=m, name="line")

    def put(at_, a, c):
        h.default_value, ours.default_value, theirs.default_value = at_, a, c
    return put


def build(S):
    S.center, S.size = Vector((0, 0, 1)), 3
    m = metals(S)
    sky = Sky(S, bright=10, pace=1.6, lift=.26, stars=0)
    S.env([sky.round()])
    S.paint(sky.seen, under=True)
    office(S, m, 6.0)
    g, (Q, P) = battery(S, m, (-3.95, .9, 0), 4)
    bpy.context.view_layer.update()
    P = g.matrix_basis @ P
    K = np.array([tuple(P), (P.x + .30, P.y + .18, 2.36), (P.x + .85, P.y + .75, 2.10), (P.x + 1.35, P.y + 1.9, 1.62), (P.x + 1.65, 4.3, 1.36), (P.x + 1.75, 5.6, 1.44), (P.x + 1.8, 6.6, 1.9), (P.x + 1.7, 9, 2.8), (1.2, 24, 6.4), (-.4, 60, 15.0), (-2.5, 100, 25)], float)
    put = tug(S, K, .020)
    u = np.linspace(0, 1, 400) * (len(K) - 1)
    fine = np.stack([np.interp(u, np.arange(len(K)), K[:, i]) for i in range(3)], 1)
    on = lambda y: Vector([float(np.interp(y, fine[:, 1], fine[:, i])) for i in range(3)])
    pole = S.mat("wood", "#1c130c", .9)                                             # the street's pole, outside
    S.cyl(1.2, 120, at=(1.2, 101.4, -33), mat=pole, name="pole")
    S.box((19, 1.2, 1.4), (1.2, 100.4, 22.5), pole, name="arm")
    paper = S.mat("matte", "#d9caa6", .9, wear=.2)
    for x, y, r in ((1.55, -1.1, -.3), (1.7, -.9, -.12)):
        S.box((1.5, 2.2, .012), (x, y, .012 + .012 * abs(r)), paper, rot=(0, 0, r), name="form")
    s0, f0, b0 = at('sparks', 'storm'), at('sparks', 'fighting'), at('sparks', 'batteries')
    y0 = P.y + .03
    path = [(START, 5.2), (s0 + .28, 3.1), (s0 + .46, 3.9), (f0, 2.35), (f0 + .14, 2.75), (f0 + .42, 1.75), (b0 - .06, 1.95), (b0 + .10, y0), (END, y0)]
    T_, Y_ = zip(*path)
    meet = lambda t: float(np.interp(t, T_, Y_)) + .035 * math.sin(t * 61) * (t < b0)
    cells = [g.matrix_basis @ Vector((i * 1.25, 0, 1.88)) for i in range(4)]
    hits = [(s0 + .28, .14, .7), (f0, .22, .9), (f0 + .42, .16, .8), (b0 + .10, .62, 1.0)]
    one, two, three = (bolt(S, f"arc{i}", r=.013 if i == 0 else .009, segs=30, power=80) for i in range(3))
    shower(S, "sparks", [(t + .01, tuple(on(meet(t))), k) for t, _, k in hits] + [(b0 + .28, tuple(cells[2]), .8), (b0 + .46, tuple(cells[1]), .7)], n=300, floor=0, speed=(8, 32), size=.0030, power=420, near=8.0, colour="#ffa348")
    lamp = S.light((0, 0, 2), kind="point", color="#c4d4ff", power=1.0, size=.08, name="flash")
    glow = S.light((0, 0, 2), kind="point", color="#ff6a44", power=1.0, size=.25, name="glow")
    lamp.visible_glossy = glow.visible_glossy = lamp.visible_camera = glow.visible_camera = False
    S.light((-5, -4, 5), to=(-1, 0, 1), color="#ffb070", power=.34, size=2.2)
    S.light((5, 7, 7), to=(-1, 0, 1), color="#4dffa0", power=.42, size=4)
    S.light((-7, 6, 6), to=(-1, 0, 1), color="#ff4a5a", power=.60, size=4)
    S.camera([(START, dict(eye=(1.75, -3.9, 2.75), to=(.10, 1.6, 1.72), lens=35, focus=tuple(P), blur=.010)), (END, dict(eye=(1.15, -2.9, 2.45), to=(-.35, 1.2, 1.66), lens=37))], hand=.35, near=.05)
    for t, _, k in hits[1:]:
        S.shake(t, .012 * k, .3)
    S.bloom, S.halation = .50, .12
    force = lambda t: max((k * (.6 + .4 * math.sin(t * 181) ** 2) for x, d, k in hits if x <= t < x + d), default=0.0)

    def strike(t):
        k, p = force(t), on(meet(t))
        put(meet(t), 5 + 2 * math.sin(t * 37), 9 + 5 * math.sin(t * 23) ** 2)
        no = ((0, 0, -900), (0, 0, -901), 0)
        a = (p, p + Vector((-.55, -.35, -.75 if t < b0 else .15)), k) if k else no
        one(t, *a, bow=(-.05, -.1, .25))
        late = t >= b0 + .10 and k > 0                                              # on to the cells, one after another
        two(t, *((cells[3], cells[2], k) if late else no), seed=1, bow=(0, -.1, .42))
        three(t, *((cells[2], cells[1], k) if late and t > b0 + .26 else no), seed=2, bow=(0, -.1, .42))
    S.on_frame(strike)

    def pose(t):
        k, p = force(t), on(meet(t))
        lamp.location, glow.location = p + Vector((-.1, -.35, .3)), p + Vector((0, -.2, .25))
        lamp.data.energy, glow.data.energy = 60 * k, 7 + 14 * k
    return pose
