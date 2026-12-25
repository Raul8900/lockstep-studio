"""What was on the fire: a skillet of bacon, a tin coffee pot, a cup."""
from _folk import *


def ribbon(S, at, turn, seed, mat, L=.19, w=.030):
    """A rasher: a strip crinkled as it cooks."""
    n, m = 46, 9
    q = np.random.RandomState(seed)
    u, v = np.meshgrid(np.linspace(-.5, .5, n), np.linspace(-.5, .5, m), indexing="ij")
    p = q.uniform(0, TAU, 4)
    amp = .0030 + .0022 * np.sin(u * 9 + p[0])
    z = amp * np.sin(u * 34 + p[1] + 1.4 * np.sin(u * 8 + p[2])) * (.5 + .9 * np.abs(v)) + .006 + .005 * np.cos(v * 5 + u * 6)
    y = w * v * (1 + .15 * np.sin(u * 21 + p[3])) + .006 * np.sin(u * 11 + p[1])
    V = np.stack([u * L, y, z], -1).reshape(-1, 3)
    i = np.arange(n * m).reshape(n, m)
    F = np.stack([i[:-1, :-1], i[1:, :-1], i[1:, 1:], i[:-1, 1:]], -1).reshape(-1, 4)
    me = bpy.data.meshes.new("rasher")
    me.from_pydata(V.tolist(), [], F.tolist())
    a = me.attributes.new("tint", "FLOAT_COLOR", "POINT")
    s = v + .13 * np.sin(u * 13 + p[2]) + .05 * np.sin(u * 31)
    fat = np.clip(1.2 - np.abs(s - .16) / .10, 0, 1) + np.clip(1.2 - np.abs(s + .40) / .08, 0, 1)
    fat = np.clip(fat, 0, 1)[..., None]
    c = np.array([.085, .010, .005]) * (1 - fat) + np.array([.24, .085, .022]) * fat
    c = c * (.75 + .35 * np.clip(z / .008, 0, 1))[..., None]
    a.data.foreach_set("color", np.concatenate([c, np.ones((n, m, 1))], -1).astype("f4").ravel())
    for f in me.polygons:
        f.use_smooth = True
    o = S._obj(me, "rasher", at, (0, 0, turn), mat=mat)
    k = o.modifiers.new("thick", "SOLIDIFY")
    k.thickness = .0022
    return o


def bacon_mat(S):
    m = S.mat("flesh", "#a04030", .62, wear=0)
    nt = m.node_tree
    a = nt.nodes.new("ShaderNodeAttribute")
    a.attribute_name = "tint"
    b = next(n for n in nt.nodes if n.type == "BSDF_PRINCIPLED")
    nt.links.new(a.outputs["Color"], b.inputs["Base Color"])
    b.inputs["Coat Weight"].default_value, b.inputs["Coat Roughness"].default_value = 0, .30
    b.inputs["Subsurface Weight"].default_value = 0
    return m


def skillet(S, at, turn=0.0):
    g = S.empty(at, "skillet")
    g.rotation_euler = (0, 0, turn)
    iron = S.mat("iron", "#2a2827", .42, wear=.7)
    S.lathe([(0, 0), (.125, 0), (.133, .006), (.152, .042), (.156, .045), (.158, .042), (.140, .004), (.128, -.007), (0, -.007)], mat=iron, parent=g, name="pan")
    h = S.box((.17, .026, .012), (.235, 0, .036), iron, bevel=.005, parent=g, name="handle")
    S.lathe([(.008, -.007), (.019, -.007), (.021, 0), (.019, .007), (.008, .007), (.0065, 0), (.008, -.007)], at=(.325, 0, .036), mat=iron, parent=g, name="eye")
    fat = S.mat("glass", "#ffdca0", .02, wear=0)
    f = S.cyl(.126, .003, at=(0, 0, .0022), mat=S.mat("plastic", "#5a2f12", .06, wear=0, **{"Coat Weight": 1.0}), parent=g, name="grease")
    bm = bacon_mat(S)
    for i, (y, t) in enumerate(((-.078, .05), (-.027, -.04), (.026, .05), (.078, -.03))):
        r = ribbon(S, (.004 * (-1) ** i, y, .004), t, 5 + i, bm, L=.205 - .55 * abs(y) * .9, w=.037)
        r.parent = g
    q = np.random.RandomState(8)
    B = np.stack([q.uniform(-.115, .115, 260), q.uniform(-.115, .115, 260), np.full(260, .0040)], 1)
    B = B[np.hypot(B[:, 0], B[:, 1]) < .118]
    ph, sp = q.uniform(0, 1, len(B)), q.uniform(1.6, 3.4, len(B))
    size = q.uniform(.0012, .0036, len(B))
    clear = S.mat("glass", "#ffe2b0", .03, wear=0)

    M = g.matrix_basis.copy()
    W = np.array([(M @ Vector(p))[:] for p in B])
    S.points(lambda t: (W, size * np.sin(pi * np.modf(ph + t * sp)[0]) ** .5), len(B), clear, name="bubbles")   # it spits
    return g


def pot(S, at, turn=0.0, k=1.0):
    g = S.empty(at, "pot")
    g.rotation_euler, g.scale = (0, 0, turn), (k,) * 3
    tin = S.mat("steel", "#8d8a88", .30, wear=.9)
    S.lathe([(0, 0), (.088, 0), (.094, .006), (.064, .190), (.066, .196), (.062, .200), (.060, .196), (0, .190)], mat=tin, parent=g, name="pot")
    S.lathe([(0, .234), (.010, .232), (.012, .222), (.006, .214), (.030, .208), (.062, .198), (0, .196)], mat=tin, parent=g, name="lid")
    S.wire([(-.070, 0, .165), (-.130, 0, .168), (-.142, 0, .110), (-.090, 0, .050)], .0065, mat=tin, parent=g, name="ear")
    S.wire([(.075, 0, .085), (.108, 0, .110), (.120, 0, .160), (.140, 0, .178)], .013, mat=tin, parent=g, name="spout")
    return g
