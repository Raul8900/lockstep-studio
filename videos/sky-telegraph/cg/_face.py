"""The operator's head: Blender Studio's human base mesh (CC0, data/head.npz), with skin, eyes, hair and an 1859 collar and coat made here.
His face is nobody's: no portrait of Royce was found. Decimetres; he looks towards -y until he is turned. The face moves by where a
point is: the lids turn round the eyeball, the jaw round its joint, the brows lift."""
from stage import *

LIFT = .11                                                                         # how far the brows go up
K = 10.0                                                                            # the mesh is in metres
EYES = {s: np.array([s * .036, -.1155, .310]) * K for s in (-1, 1)}
smooth = lambda x, a, b: (lambda u: u * u * (3 - 2 * u))(np.clip((np.asarray(x, float) - a) / (b - a), 0, 1))


def _mesh(D, k, name):
    V, L, N = D[k + "_v"].astype("f8") * K, D[k + "_l"], D[k + "_n"].astype(int)
    me = bpy.data.meshes.new(name)
    i, faces = 0, []
    for n in N:
        faces.append(L[i:i + n].tolist())
        i += n
    me.from_pydata(V.tolist(), [], faces)
    me.polygons.foreach_set("use_smooth", np.ones(len(N), bool))
    return me, V


def lower_lip(V, L, N):
    """How far each point belongs to the lower jaw, 0..1, by the way over the skin, not by height: the lips touch, but the skin between them
    runs in through the mouth, or round its corners. -> weights; and how far each is inside the mouth."""
    import heapq
    E_, i = [[] for _ in V], 0
    for n in N:
        f = L[i:i + n]
        i += n
        for a, b in zip(f, np.roll(f, -1)):
            d = float(np.linalg.norm(V[a] - V[b]))
            E_[a].append((int(b), d))
            E_[b].append((int(a), d))

    def way(seeds):
        D = np.full(len(V), 9.0)
        D[seeds] = 0
        h = [(0.0, int(k)) for k in seeds]
        while h:
            d, k = heapq.heappop(h)
            if d > D[k]:
                continue
            for b, e in E_[k]:
                if d + e < D[b] - 1e-12 and d + e < 3.2:
                    D[b] = d + e
                    heapq.heappush(h, (d + e, b))
        return D
    x, y, z = V.T
    mouth = (np.abs(x) < .20) & (y < -1.30)
    skin = np.array([y[k] for k in range(len(V))]) - .22 * np.abs(x)                     # the outer sheet, not the gums behind it
    up = np.where(mouth & (z > 2.315) & (z < 2.36) & (skin < -1.40 + .9 * x ** 2 - .22 * np.abs(x)))[0]
    lo = np.where(mouth & (z > 2.20) & (z < 2.262) & (skin < -1.40 + .9 * x ** 2 - .22 * np.abs(x)))[0]
    a, b = way(up), way(lo)
    gum = np.where((np.abs(x) < .15) & (((np.abs(y + 1.397) < .012) & (z > 2.41) & (z < 2.46)) | ((np.abs(y + 1.355) < .025) & (z > 2.17) & (z < 2.24))))[0]
    return smooth(a - b, -.012, .030), smooth(np.minimum(a, b) - way(gum), -.03, .05)


def expression(V, wide=0.0, blink=0.0, jaw=0.0, brow=0.0, squint=0.0, pinch=0.0, lower=None):
    """The rest face -> the face: all 0..1."""
    P = V.copy()
    x, y, z = V.T
    front = smooth(-y, .2, .7)
    # the brows and forehead lift, or the lower lids and cheeks gather
    up = front * np.exp(-((z - 3.36) / .16) ** 2) * np.exp(-((np.abs(x) - .36) / .42) ** 2)
    P[:, 2] += (LIFT * brow - .05 * squint) * up
    inner = front * np.exp(-((z - 3.33) / .15) ** 2) * np.exp(-((np.abs(x) - .15) / .13) ** 2)
    P[:, 0] -= np.sign(x) * .045 * pinch * inner
    P[:, 2] += .030 * pinch * inner
    corner = np.exp(-(((np.abs(x) - .27) / .12) ** 2 + ((z - 2.29) / .12) ** 2)) * smooth(-y, .6, .9)
    P[:, 0] += np.sign(x) * .040 * pinch * corner                                   # the mouth pulled wide
    for s, c in EYES.items():
        d = V - c
        r = np.linalg.norm(d, axis=1)
        near = np.exp(-(np.clip(r - .155, 0, None) / .055) ** 2) * (d[:, 1] < .05)
        a = np.arctan2(d[:, 2], -d[:, 1])                                           # how high round the eyeball
        lid = np.radians(-(44 * blink - 13 * wide) * smooth(a, .02, .22) + (9 * squint - 7 * wide + 9 * blink) * smooth(-a, .10, .30)) * near
        ca, sa = np.cos(lid), np.sin(lid)
        dy, dz = P[:, 1] - c[1], P[:, 2] - c[2]
        P[:, 1], P[:, 2] = c[1] + dy * ca + dz * sa, c[2] + dz * ca - dy * sa            # + : up and back over the ball
    # the jaw: round the joint in front of the ear, everything under the line of the lips
    w = (lower if lower is not None else smooth(2.296 - z, -.006, .012)) * smooth(2.62 - z, 0, .25) * smooth(-y, .15, .75) * smooth(z, 1.55, 1.85) * (1 - smooth(np.abs(x), .22, .62) * smooth(z, 2.0, 2.3))
    w = w * (1 - .85 * smooth(z, 2.06, 2.24) * smooth(np.abs(x), .05, .27))             # the lips stay joined at their corners: an oval, not a slot
    a = np.radians(11 * jaw) * w
    j = np.array([0, -.15, 2.75])
    dy, dz = P[:, 1] - j[1], P[:, 2] - j[2]
    P[:, 1], P[:, 2] = j[1] + dy * np.cos(a) - dz * np.sin(a), j[2] + dy * np.sin(a) + dz * np.cos(a)
    return P


def strands(S, parent, name, P0, D0, length, mat, seed=1, n=6, r=.0022, curl=.10, down=0.0, lift=.3, N0=None, follow=None, locks=None, origin=None):
    """Hair: from each root, along D0, leaving the skin by N0. locks: (how many, how closely 0..1) the strands gather into. -> a curves object."""
    q = np.random.RandomState(seed)
    m = len(P0)
    L = np.broadcast_to(length, (m,)) * q.uniform(.75, 1.15, m)
    u = np.linspace(0, 1, n)
    D = D0 + q.normal(0, curl, D0.shape)
    D /= np.linalg.norm(D, axis=1, keepdims=True) + 1e-9
    pts = P0[:, None] + D[:, None] * (u[None, :, None] * L[:, None, None])
    if N0 is not None:
        pts += N0[:, None] * (np.sin(u * pi * .62)[None, :, None] * L[:, None, None] * lift)
    pts[..., 2] -= down * (u ** 2)[None] * L[:, None]
    if locks:
        lead_ = q.choice(m, min(locks[0], m), replace=False)
        near = lead_[np.argmin(((P0[:, None] - P0[lead_][None]) ** 2).sum(-1), axis=1)]
        k_ = (locks[1] * u ** .8)[None, :, None]
        pts = pts * (1 - k_) + (pts[near] + .35 * (P0 - P0[near])[:, None]) * k_
    if follow is not None:
        pts = follow(pts)
    cu = bpy.data.hair_curves.new(name)
    cu.add_curves([n] * m)
    cu.position_data.foreach_set("vector", pts.reshape(-1, 3).astype("f4").ravel())
    rad = cu.attributes.get("radius") or cu.attributes.new("radius", "FLOAT", "POINT")
    rad.data.foreach_set("value", (r * np.tile((1 - .75 * u ** 2), m)).astype("f4"))
    cu.materials.append(mat)
    o = bpy.data.objects.new(name, cu)
    bpy.context.scene.collection.objects.link(o)
    o.parent = parent
    if origin is not None:                                                          # turns about this point
        cu.position_data.foreach_set("vector", (pts - np.asarray(origin)).reshape(-1, 3).astype("f4").ravel())
        o.location = tuple(origin)
    return o


def hair_mat(S, name, melanin=.86, red=.35, rough=.32):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    N = m.node_tree
    N.nodes.clear()
    h = N.nodes.new("ShaderNodeBsdfHairPrincipled")
    h.parametrization = "MELANIN"
    for k, v in (("Melanin", melanin), ("Melanin Redness", red), ("Roughness", rough), ("Radial Roughness", .4), ("Random Color", .25), ("Random Roughness", .2)):
        if k in h.inputs:
            h.inputs[k].default_value = v
    o = N.nodes.new("ShaderNodeOutputMaterial")
    N.links.new(h.outputs[0], o.inputs[0])
    return m


def skin_mat(S, V):
    m = bpy.data.materials.new("skin")
    m.use_nodes = True
    N, b = m.node_tree, m.node_tree.nodes["Principled BSDF"]
    lk = N.links.new
    co = N.nodes.new("ShaderNodeTexCoord").outputs["Object"]
    col = N.nodes.new("ShaderNodeAttribute")
    col.attribute_name = "tone"
    lk(col.outputs["Color"], b.inputs["Base Color"])

    def noise(scale, detail=4, rough=.6):
        n = N.nodes.new("ShaderNodeTexNoise")
        n.inputs["Scale"].default_value, n.inputs["Detail"].default_value, n.inputs["Roughness"].default_value = scale, detail, rough
        lk(co, n.inputs["Vector"])
        return n.outputs[0]
    vo = N.nodes.new("ShaderNodeTexVoronoi")
    vo.inputs["Scale"].default_value = 62
    lk(co, vo.inputs["Vector"])
    bump = None
    for h, s, d in ((vo.outputs["Distance"], .12, .010), (noise(30, 7), .12, .014), (noise(6, 6), .16, .05)):
        k = N.nodes.new("ShaderNodeBump")
        k.inputs["Strength"].default_value, k.inputs["Distance"].default_value = s, d
        lk(h, k.inputs["Height"])
        if bump:
            lk(bump.outputs[0], k.inputs["Normal"])
        bump = k
    lk(bump.outputs[0], b.inputs["Normal"])
    # no two parts of a face are the same colour, or shine alike
    mx, mp = N.nodes.new("ShaderNodeMixRGB"), N.nodes.new("ShaderNodeMapRange")
    mx.blend_type, mx.inputs[0].default_value = "MULTIPLY", .38
    rp = N.nodes.new("ShaderNodeValToRGB")
    rp.color_ramp.elements[0].position, rp.color_ramp.elements[1].position = .32, .68
    rp.color_ramp.elements[0].color, rp.color_ramp.elements[1].color = (.62, .44, .38, 1), (1, 1, 1, 1)
    lk(noise(9, 9, .72), rp.inputs[0])
    lk(col.outputs["Color"], mx.inputs[1])
    lk(rp.outputs[0], mx.inputs[2])
    lk(mx.outputs[0], b.inputs["Base Color"])
    lk(noise(5, 6), mp.inputs[0])
    mp.inputs[1].default_value, mp.inputs[2].default_value, mp.inputs[3].default_value, mp.inputs[4].default_value = .3, .7, .36, .60
    lk(mp.outputs[0], b.inputs["Roughness"])
    for k, v in (("Subsurface Weight", .14), ("Subsurface Radius", (1.0, .34, .16)), ("Subsurface Scale", .10), ("Roughness", .50), ("Specular IOR Level", .45), ("Coat Weight", .10), ("Coat Roughness", .30)):
        b.inputs[k].default_value = v
    return m


def head(S, parent=None, at_=(0, 0, 0), scorch=None):
    """-> group, set(t's expression as a dict), look(yaw, pitch in degrees)."""
    D = np.load(_project() / "data/head.npz")
    g = S.empty(at_, "head")
    if parent:
        g.parent = parent
    me, V = _mesh(D, "head", "face")
    low, inside = lower_lip(V, D["head_l"], D["head_n"].astype(int))
    x, y, z = V.T
    q = np.random.RandomState(5)
    # the colour of the skin: warmer where the blood is near, darker where he shaves, tired under the eyes
    base = np.array([.50, .275, .185])
    c = np.tile(base, (len(V), 1))
    mix = lambda w, k: c * (1 - w[:, None]) + np.array(k) * w[:, None]
    cheeks = np.exp(-(((np.abs(x) - .50) / .26) ** 2 + ((z - 2.66) / .25) ** 2)) * (y < -.2)
    nose = np.exp(-((x / .17) ** 2 + ((z - 2.72) / .22) ** 2)) * (y < -1.15)
    c = mix(.55 * cheeks + .6 * nose, (.56, .20, .13))
    lips = np.exp(-((x / .235) ** 2 + ((z - 2.285) / .070) ** 2) ** 2) * (y < -1.05)
    c = mix(.75 * np.clip(lips * 1.2, 0, 1), (.42, .13, .10))
    c = mix(.94 * inside, (.13, .022, .020))
    beard = smooth(2.42 - z, 0, .25) * smooth(z, 1.62, 1.9) * smooth(-y, .1, .6) * (1 - lips)
    c = mix(.34 * beard, (.20, .13, .11))
    for s, e in EYES.items():
        r = np.hypot((x - e[0]) / .24, (z - e[2] + .10) / .13)
        c = mix(.40 * np.exp(-r ** 2) * (y < -.6), (.30, .13, .11))
    if scorch is not None:                                                          # where it hit him
        r = np.linalg.norm(V - np.asarray(scorch), axis=1)
        c = mix(.55 * np.exp(-(r / .16) ** 2), (.40, .09, .06))
        c = mix(.85 * np.exp(-(r / .065) ** 2), (.05, .025, .02))
    ca = me.color_attributes.new("tone", "FLOAT_COLOR", "POINT")
    ca.data.foreach_set("color", np.concatenate([c, np.ones((len(c), 1))], 1).astype("f4").ravel())
    o = S._obj(me, "face", mat=skin_mat(S, V))
    o.parent = g
    sub = o.modifiers.new("fine", "SUBSURF")
    sub.levels = sub.render_levels = 1
    # the eyes
    white = S.mat("ceramic", "#d9cdc4", .10, wear=0, **{"Subsurface Weight": .1})
    eye = {}
    for s, k in ((-1, "R"), (1, "L")):
        c0 = EYES[s]
        E_ = S.empty(tuple(c0), "eye")
        E_.parent = g
        me_, v_ = _mesh(D, "sclera." + k, "sclera")
        n_ = len(v_)
        v_ = (v_ - c0) * .985
        me_.vertices.foreach_set("co", v_.astype("f4").ravel())
        ball = S._obj(me_, "sclera", mat=white)
        ball.parent = E_
        R = .1315
        for r_, d_, c_, rough in ((.062, .004, "#5b3315", .35), (.066, .001, "#120c08", .4), (.024, .006, "#020202", .2)):
            S.lathe([(0, 0), (r_, 0), (r_ * .96, .001), (0, .0012)], at=(0, -R * .975 - d_, 0), axis="y", mat=S.mat("matte", c_, rough, wear=0), parent=E_, seg=48, name="iris")
        corn = S.lathe([(0, .042), (.020, .0405), (.040, .034), (.058, .022), (.072, .004), (.078, -.006)], at=(0, -R * .985, 0), axis="y", mat=S.mat("glass", "#ffffff", 0, wear=0, IOR=1.10), parent=E_, seg=48, name="cornea")
        corn.rotation_euler = (0, 0, pi) if False else corn.rotation_euler
        corn.visible_shadow = False
        eye[s] = E_
    rest = man_shape(V)
    me.vertices.foreach_set("co", rest.astype("f4").ravel())
    me.update()

    rides = []                                                                      # what moves with the skin: brows, lashes

    def move(fn):
        """fn(t) -> the expression at t."""
        S.deform(o, lambda t, _V: expression(rest, lower=low, **fn(t)))
        S.on_frame(lambda t: [f(**fn(t)) for f in rides])

    def look(yaw, pitch):
        for E_ in eye.values():
            E_.rotation_euler = (-math.radians(pitch), 0, math.radians(yaw))                  # pitch: up
    # normals, for hair
    nn = np.empty(len(V) * 3, "f4")
    me.vertices.foreach_get("normal", nn)
    nn = nn.reshape(-1, 3)
    me.calc_loop_triangles()
    T = np.empty(len(me.loop_triangles) * 3, "i4")
    me.loop_triangles.foreach_get("vertices", T)
    T = T.reshape(-1, 3)
    A = np.linalg.norm(np.cross(V[T[:, 1]] - V[T[:, 0]], V[T[:, 2]] - V[T[:, 0]]), axis=1)

    def roots(n, weight, seed, within=None):
        """n points on the skin where weight(p) is high -> places, normals."""
        r = np.random.RandomState(seed)
        a = A
        if within is not None:                                                     # a small patch: only its own triangles
            c_ = rest[T].mean(1)
            a = A * np.all((c_ > np.array(within[0])) & (c_ < np.array(within[1])), axis=1)
        i = r.choice(len(T), n * 6, p=a / a.sum())
        b = r.dirichlet((1, 1, 1), len(i))
        p = (rest[T[i]] * b[..., None]).sum(1)
        k = (nn[T[i]] * b[..., None]).sum(1)
        keep = r.uniform(0, 1, len(i)) < weight(p)
        return p[keep][:n], k[keep][:n] / np.linalg.norm(k[keep][:n], axis=1, keepdims=True)
    return dict(group=g, face=o, move=move, look=look, roots=roots, V=rest, rides=rides)


def man_shape(V):
    """The mesh is a young nobody: a man's brow, jaw, nose and neck."""
    P = V.copy()
    x, y, z = V.T
    front = smooth(-y, .3, .9)
    P[:, 1] -= .055 * front * np.exp(-((z - 3.34) / .10) ** 2) * np.exp(-((np.abs(x) - .30) / .30) ** 2)       # the ridge of the brows
    P[:, 2] -= .030 * front * np.exp(-((z - 3.34) / .09) ** 2) * np.exp(-((np.abs(x) - .34) / .30) ** 2)
    P[:, 0] *= 1 + .085 * np.exp(-((z - 2.10) / .30) ** 2) * smooth(-y, -.2, .5) * smooth(np.abs(x), .2, .5)                    # the corners of the jaw
    P[:, 1] -= .050 * smooth(-y, .7, 1.0) * np.exp(-((z - 1.88) / .13) ** 2) * np.exp(-(x / .24) ** 2)                          # the chin
    P[:, 1] -= .045 * np.exp(-(x / .13) ** 2) * np.exp(-((z - 2.80) / .22) ** 2) * smooth(-y, 1.05, 1.3)                         # the nose
    P[:, 0] += np.sign(x) * .05 * np.exp(-((z - 1.45) / .32) ** 2) * smooth(np.abs(x), .15, .45)                                   # the neck
    w = smooth(1.46 - z, 0, .16)                                                    # the chest: only the neck is his, the rest is shirt
    P[:, 0] *= 1 - .55 * w
    P[:, 1] = P[:, 1] * (1 - .55 * w) + .05 * w
    return P


def groom(S, h, singed=False, shaved=False):
    """Hair parted on the left, moustache, side whiskers, brows and lashes, as men wore them in 1859."""
    g, V = h["group"], h["V"]
    dark = hair_mat(S, "hair", .80, .35, .28)
    whisk = hair_mat(S, "whiskers", .60, .52, .34)

    def flow(p, k, part=.34):
        s = np.where(p[:, 0] > part, 1.0, -1.0)
        top = smooth(p[:, 2], 3.45, 4.15)
        d = np.stack([s * (.25 + .95 * top), .55 + .15 * (1 - top), -1.05 * (1 - top) - .05], 1)
        d -= k * (d * k).sum(1, keepdims=True)
        return d / (np.linalg.norm(d, axis=1, keepdims=True) + 1e-9)

    def scalp(p):
        x, y, z = p.T
        line = 3.90 - .95 * smooth(y, -1.02, -.42) - .80 * smooth(y, -.10, .55) + .10 * np.exp(-((np.abs(x) - .52) / .14) ** 2) * (y < -.6)
        ear = (np.abs(x) > .62) * (np.abs(y + .02) < .30) * (z > 2.45) * (z < 3.32)
        return smooth(z - line, -.03, .07) * (1 - ear) * (z > 2.05)
    p, k = h["roots"](42000, scalp, 1)
    top = smooth(p[:, 2], 3.5, 4.1)
    edge = smooth(p[:, 2] - (3.90 - .95 * smooth(p[:, 1], -1.02, -.42)), 0, .25)
    strands(S, g, "hair", p, flow(p, k), (.30 + .34 * top) * (.45 + .55 * edge), dark, 2, n=10, r=.0024, curl=.10, lift=.10, N0=k, follow=lie(V, .13, 3))
    if singed:                                                                      # what a few hundred volts do to a parting; singed: True, or from when
        p, k = h["roots"](3400, lambda p: scalp(p) * smooth(p[:, 2], 3.30, 3.75), 21)
        d = k + np.array([0, -.10, .75])
        spikes = strands(S, g, "on end", p, d / np.linalg.norm(d, axis=1, keepdims=True), np.random.RandomState(9).uniform(.30, .92, len(p)), dark, 22, n=9, r=.0030, curl=.16, down=.04, locks=(90, .80))
        if singed is not True:
            S.on_frame(lambda t: setattr(spikes, "location", (0, 0, 0 if t >= singed else -900)))
    p, k = h["roots"](9000, lambda p: smooth(np.abs(p[:, 0]), .44, .52) * smooth(p[:, 2], 2.02, 2.16) * (1 - smooth(p[:, 2], 3.05, 3.25)) * smooth(-p[:, 1], .16, .26) * (1 - smooth(-p[:, 1] - .22 * (2.95 - p[:, 2]), .40, .54)), 3)
    d = np.tile([0, -.30, -1.0], (len(p), 1)) + .15 * k
    strands(S, g, "side whiskers", p, d, .20, whisk, 4, n=7, r=.0024, curl=.26, lift=.20, N0=k, follow=lie(V, .070, 5))
    if not shaved:
        p, k = h["roots"](7000, lambda p: smooth(p[:, 2], 2.33, 2.37) * (1 - smooth(p[:, 2] + .22 * np.abs(p[:, 0]), 2.54, 2.61)) * smooth(np.abs(p[:, 0]), .002, .014) * (1 - smooth(np.abs(p[:, 0]), .30, .40)) * (p[:, 1] < -.90), 5, within=((-.45, -2, 2.25), (.45, -.85, 2.66)))
        a = np.abs(p[:, 0])
        d = np.stack([np.sign(p[:, 0]) * (.42 + 4.6 * a), 0 * a - .10, -.95 + 1.7 * a], 1)                       # combed out from the middle, down over the lip, up a little at the ends
        strands(S, g, "moustache", p, d / np.linalg.norm(d, axis=1, keepdims=True), .19 + .42 * a, whisk, 6, n=10, r=.0026, curl=.10, lift=.42, N0=k, follow=lie(V, .125, 7), locks=(210, .72))
    for s in (-1, 1):
        def arch(p, s=s):
            u = (p[:, 0] * s - .13) / .46
            mid = 3.30 + .075 * np.sin(np.clip(u, 0, 1) * pi * .80) - .03 * u
            return (u > 0) * (u < 1) * np.exp(-((p[:, 2] - mid) / (.050 * (1.15 - .75 * np.clip(u, 0, 1)))) ** 2) * (p[:, 1] < -.5)
        p, k = h["roots"](620, arch, 7 + s, within=((min(s * .1, s * .62), -2, 3.15), (max(s * .1, s * .62), 0, 3.5)))
        d = np.stack([np.full(len(p), s * 1.0), np.full(len(p), .25), .42 - .9 * (p[:, 0] * s - .13) / .44], 1)
        b_ = strands(S, g, "brow", p, d / np.linalg.norm(d, axis=1, keepdims=True), .105, dark, 8, n=5, r=.0026, curl=.12, lift=.20, N0=k, follow=lie(V, .022, 9))
        h["rides"].append(lambda brow=0, squint=0, pinch=0, b_=b_, s=s, **_: setattr(b_, "location", (-s * .018 * pinch, 0, LIFT * .92 * brow - .045 * squint)))
        # the lashes, along the edge of each lid
        c = EYES[s]
        for up, m, l in ((1, 130, .078), (-1, 70, .04)):
            a_ = np.linspace(-1, 1, m)
            x = c[0] + a_ * .128
            z = c[2] + up * (.052 if up > 0 else .050) * (1 - a_ ** 2) ** .7 - .004
            y = c[1] - np.sqrt(np.clip(.142 ** 2 - (x - c[0]) ** 2 - (z - c[2]) ** 2, .02 ** 2, None))
            d = np.stack([.5 * a_, np.full(m, -.9), np.full(m, .25 * up)], 1)
            e_ = strands(S, g, "lashes", np.stack([x, y, z], 1), d / np.linalg.norm(d, axis=1, keepdims=True), l, dark, 11, n=4, r=.0024, curl=.10, origin=c)
            h["rides"].append(lambda wide=0, blink=0, squint=0, e_=e_, up=up, **_: setattr(e_, "rotation_euler", (math.radians((44 * blink - 13 * wide) if up > 0 else -(9 * squint - 7 * wide + 9 * blink)), 0, 0)))


def lie(V, thick, seed):
    """Hair lies on the head: a strand that would stand off the skin is brought down to it, at its own depth in the mass."""
    from mathutils.kdtree import KDTree
    tree = KDTree(len(V))
    for i, p in enumerate(V):
        tree.insert(p, i)
    tree.balance()
    C = np.array([0, -.1, 3.1])

    def fn(P):
        q = np.random.RandomState(seed)
        m, n = P.shape[:2]
        own = thick * q.uniform(.12, 1.0, m) ** .8
        for j in range(1, n):
            for i in range(m):
                co, k, r = tree.find(P[i, j])
                co = np.array(co)
                out = co - C
                out[2] *= .5
                out /= np.linalg.norm(out)
                h_ = (P[i, j] - co) @ out
                want = own[i] * min(1, j / (n * .35))
                P[i, j] += out * (np.clip(h_, want * .75, want * 1.1) - h_)
        return P
    return fn


def dressed(S, parent, coat="#17120f"):
    """A coat, a standing collar, a black neckcloth."""
    cloth = S.mat("velvet", coat, .92, wear=0)
    linen, silk = S.mat("matte", "#cfc4b2", .85, wear=.1), S.mat("velvet", "#0c0a0a", .6, wear=0)

    def loft(rings, mat, name, open_=0.0, thick=.05):                                 # open_: how far each side stands back from the middle, one or a ring each
        n = 96
        P = []
        for k, (cx, cy, z, rx, ry, dip) in enumerate(rings):
            o_ = open_[k] if isinstance(open_, (list, tuple)) else open_
            a = np.linspace(-pi / 2 + o_, 1.5 * pi - o_, n)
            P.append(np.stack([cx + rx * np.cos(a), cy + ry * np.sin(a), z - dip * np.clip(-np.sin(a), 0, 1) ** 2], 1))
        P = np.array(P)
        i = np.arange(P.shape[0] * n).reshape(P.shape[0], n)
        me = bpy.data.meshes.new(name)
        me.from_pydata(P.reshape(-1, 3).tolist(), [], np.stack([i[:-1, :-1], i[:-1, 1:], i[1:, 1:], i[1:, :-1]], -1).reshape(-1, 4).tolist())
        me.polygons.foreach_set("use_smooth", np.ones(len(me.polygons), bool))
        o = S._obj(me, name, mat=mat)
        o.parent = parent
        m = o.modifiers.new("cloth", "SOLIDIFY")
        m.thickness, m.offset = thick, 1
        o.modifiers.new("fine", "SUBSURF").render_levels = 1
        return o
    # x, y, z, half-width, half-depth, how much lower in front
    loft([(0, .05, 1.92, .60, .64, .30), (0, .05, 1.70, .60, .66, .26), (0, .07, 1.42, .66, .72, .20)], linen, "collar", .20, .02)
    loft([(0, .04, 1.62, .635, .70, .24), (0, .04, 1.50, .665, .74, .22), (0, .05, 1.36, .66, .74, .20)], silk, "neckcloth", 0, .04)
    for s in (-1, 1):
        q = S.ball(.15, at=(s * .21, -.80, 1.29), mat=silk, seg=32, name="bow", parent=parent)
        q.scale, q.rotation_euler = (1.45, .42, .86), (0, s * .20, s * .22)
        q = S.ball(.12, at=(s * .24, -.79, 1.12), mat=silk, seg=32, name="tail", parent=parent)
        q.scale, q.rotation_euler = (.62, .22, 1.35), (0, -s * .55, 0)
    S.ball(.075, at=(0, -.85, 1.29), mat=silk, seg=32, name="knot", parent=parent)
    for z_, y_ in ((.92, -.868), (.68, -.955), (.42, -1.005)):
        S.ball(.032, at=(0, y_, z_), mat=S.mat("brass", "#d9a441", .25), seg=24, name="stud", parent=parent)
    loft([(0, .05, 1.40, .665, .725, .24), (0, .06, 1.16, .92, .90, .22), (0, .08, .85, 1.30, 1.00, .10), (0, .08, .3, 1.55, 1.06, 0), (0, .08, -2.6, 1.6, 1.08, 0)], linen, "shirt", 0, .02)
    loft([(0, .08, 1.26, .92, .90, .40), (0, .08, .98, 1.22, 1.01, .22), (0, .08, .50, 1.52, 1.09, .06), (0, .08, 0, 1.62, 1.12, 0), (0, .08, -2.6, 1.66, 1.14, 0)], S.mat("velvet", "#3a2a1c", .9, wear=0), "waistcoat", [.62, .44, .22, .03, .03], .03)
    loft([(0, .16, 1.64, .74, .72, .30), (0, .14, 1.46, .88, .88, .34), (0, .12, 1.18, 1.32, 1.02, .30), (0, .14, .88, 1.85, 1.12, .16), (0, .16, .42, 2.20, 1.22, 0), (0, .16, -.3, 2.32, 1.30, 0), (0, .16, -2.6, 2.15, 1.27, 0)], cloth, "coat", [1.05, .86, .74, .64, .54, .46, .42], .09)


def _project():
    import stage
    return stage._PROJECT
