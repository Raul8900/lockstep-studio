"""The camp: a grassy point in Crater Lake, 3070 m up in the Rockies, the real Maroon Bells behind (elevation data),
bedrolls round a fire, and the crown of 1859 over it. Metres; the camera stands over the water, looking along +y."""
import urllib.request

from _sky import *

LAKE, BEARING = (1015, 914), 238                 # its place on the elevation map, and the way to the peaks
TALL = 1.25


def dem(project):
    """Heights from the open Terrain Tiles (USGS 3DEP in the United States, public domain): 7.4 m a pixel, kept in out/cg/_maps."""
    f = project / "out/cg/_maps/rockies.npy"
    z, r, lat, lon = 14, 3, 39.0915, -106.975
    n = 2 ** z
    tx = lambda lo: (lo + 180) / 360 * n
    ty = lambda la: (1 - math.asinh(math.tan(math.radians(la))) / pi) / 2 * n
    x0, y0 = int(tx(lon)) - r, int(ty(lat)) - r
    if not f.exists():
        import io
        from concurrent.futures import ThreadPoolExecutor

        from PIL import Image

        def get(k):
            u = f"https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x0 + k % 7}/{y0 + k // 7}.png"
            a = np.asarray(Image.open(io.BytesIO(urllib.request.urlopen(u, timeout=60).read())).convert("RGB"), "f8")
            return a[..., 0] * 256 + a[..., 1] + a[..., 2] / 256 - 32768
        with ThreadPoolExecutor(8) as ex:
            t = list(ex.map(get, range(49)))
        f.parent.mkdir(parents=True, exist_ok=True)
        np.save(f, np.block([t[i * 7:i * 7 + 7] for i in range(7)]).astype("f4"))
    H = np.load(f)
    m = 156543.034 * math.cos(math.radians(lat)) / n
    px = lambda la, lo: ((tx(lo) - x0) * 256, (ty(la) - y0) * 256)
    return H, m, px


def ground(project):
    """fn(x, y) in the camera's metres -> height over the lake, before the third is added."""
    H, m, _ = dem(project)
    (cx, cy), a = LAKE, math.radians(BEARING)                                  # the bearing of the peaks becomes +y
    level = float(np.median(H[int(cy) - 4:int(cy) + 5, int(cx) - 4:int(cx) + 5]))

    def at_(x, y):
        e, n = x * math.cos(a) + y * math.sin(a), -x * math.sin(a) + y * math.cos(a)
        u, v = np.clip(cx + e / m, 1, H.shape[1] - 3), np.clip(cy - n / m, 1, H.shape[0] - 3)
        i, j = u.astype(int), v.astype(int)
        f, g = u - i, v - j
        f, g = f * f * (3 - 2 * f), g * g * (3 - 2 * g)
        return (H[j, i] * (1 - f) + H[j, i + 1] * f) * (1 - g) + (H[j + 1, i] * (1 - f) + H[j + 1, i + 1] * f) * g - level
    return at_


def _tone(S, name, rough=.95, glow=0.0):
    """A matte surface coloured point by point (the attribute 'tint'), with air in front of what is far ('air')."""
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    b = next(n for n in nt.nodes if n.type == "BSDF_PRINCIPLED")
    b.inputs["Roughness"].default_value = rough
    b.inputs["Specular IOR Level"].default_value = .15
    for k, sock in (("tint", b.inputs["Base Color"]), ("air", b.inputs["Emission Color"])):
        a = nt.nodes.new("ShaderNodeAttribute")
        a.attribute_name = k
        nt.links.new(a.outputs["Color"], sock)
    b.inputs["Emission Strength"].default_value = 1.0
    return m


def _grid(S, X, Y, Z, tint, air, name, rough=.95):
    h, w = X.shape
    V = np.stack([X, Y, Z], -1).reshape(-1, 3).astype("f4")
    i = np.arange(h * w).reshape(h, w)
    Q = np.stack([i[:-1, :-1], i[:-1, 1:], i[1:, 1:], i[1:, :-1]], -1).reshape(-1, 4)
    me = bpy.data.meshes.new(name)
    me.vertices.add(len(V))
    me.vertices.foreach_set("co", V.ravel())
    me.loops.add(Q.size)
    me.loops.foreach_set("vertex_index", Q.ravel().astype("i4"))
    me.polygons.add(len(Q))
    me.polygons.foreach_set("loop_start", np.arange(0, Q.size, 4, dtype="i4"))
    me.polygons.foreach_set("use_smooth", np.ones(len(Q), bool))
    me.update()
    for k, c in (("tint", tint), ("air", air)):
        a = me.attributes.new(k, "FLOAT_COLOR", "POINT")
        a.data.foreach_set("color", np.concatenate([np.broadcast_to(c, (h, w, 3)), np.ones((h, w, 1))], -1).astype("f4").ravel())
    return S._obj(me, name, mat=_tone(S, name, rough))


AIR = np.array([.030, .0060, .0085])                                              # what the air between here and the peaks holds of the sky


def mountains(S, na=1500, nr=1050):
    g = ground(S.project)
    a = np.radians(np.linspace(-41, 41, na))
    r = np.geomspace(90, 10500, nr)
    A, R = np.meshgrid(a, r)
    X, Y = R * np.sin(A), R * np.cos(A)
    Z0 = g(X, Y)
    n = lambda f, s: noise3(np.stack([X * f, Y * f, Z0 * f], -1).reshape(-1, 3), s).reshape(X.shape)
    rough = np.clip((Z0 - 250) / 500, 0, 1)
    Z = (Z0 + rough * (14 * n(1 / 70, 1) + 7 * n(1 / 30, 2) + 3 * n(1 / 13, 3))) * TALL
    shore = np.clip((R - 330) / 160, 0, 1)
    Z = np.where(shore < 1, np.minimum(Z, -3 + shore * 30 + np.maximum(Z, 0) * shore), Z)     # the lake, made longer than it is
    # steepness, from the surface itself
    P = np.stack([X, Y, Z], -1)
    N = np.cross(np.gradient(P, axis=1), np.gradient(P, axis=0))
    N /= np.linalg.norm(N, axis=-1, keepdims=True) + 1e-9
    up = np.abs(N[..., 2])
    band = np.sin(Z0 / 11 + 2.2 * n(1 / 260, 5)) * .5 + .5                        # the Bells' own layers hold the snow in stripes
    h = Z0
    snow = np.clip((h - 400 + 170 * n(1 / 330, 6)) / 260, 0, 1) * np.clip((up - .40 - .24 * band) / .16, 0, 1)
    gully = np.clip(n(1 / 90, 7) * 1.6 + .1, 0, 1) * np.clip((h - 230) / 300, 0, 1) * np.clip((up - .55) / .2, 0, 1)
    snow = np.clip(np.maximum(snow, .85 * gully), 0, 1)[..., None]
    rock = np.array([.105, .070, .062]) * (.55 + .75 * band + .5 * n(1 / 45, 8))[..., None]
    grass = np.array([.050, .058, .026]) * (.8 + .6 * n(1 / 60, 9))[..., None]
    low = np.clip((h - 190 + 130 * n(1 / 200, 10)) / 180, 0, 1)[..., None]
    tint = np.clip((grass * (1 - low) + rock * low) * (1 - snow) + np.array([.80, .84, .90]) * snow, .004, 1)
    far = 1 - np.exp(-R / 16000 * np.exp(-np.maximum(Z, 0) / 2600))
    o = _grid(S, X, Y, Z, tint * (1 - far[..., None]), AIR * (far * 2.1)[..., None], "mountains")
    # the forest, up to where trees stop
    q = np.random.RandomState(4)
    k = 26000
    rr, aa = np.exp(q.uniform(np.log(395), np.log(3300), k)), q.uniform(-.70, .70, k)
    i, j = np.clip(np.searchsorted(r, rr), 1, nr - 1), np.clip(((aa - a[0]) / (a[-1] - a[0]) * (na - 1)).astype(int), 0, na - 1)
    x, y, z, zz, u = X[i, j], Y[i, j], Z[i, j], h[i, j], up[i, j]
    dens = noise3(np.stack([x, y, 0 * x], 1) / 160, 12) * .5 + .62
    ok = (zz < 330 + 60 * noise3(np.stack([x, y, 0 * x], 1) / 240, 13)) & (z > 2) & (u > .55) & (q.uniform(0, 1, k) < np.clip(dens * 1.3, 0, 1) * np.clip((370 - zz) / 200, .05, 1))
    x, y, z = x[ok] + q.uniform(-6, 6, ok.sum()), y[ok], z[ok]
    dark = S.mat("matte", "#24382c", 1.0, wear=0)
    kinds = []
    for s in range(3):
        c = np.random.RandomState(40 + s)
        V, F = [], []
        for lv in range(9):                                                      # a spruce: skirts of boughs, ragged
            f = lv / 9
            m = 11
            b = len(V)
            V.append((0, 0, 1.06 * (f + .24) if lv < 8 else 1.0))
            for t in range(m):
                w = (.17 * (1 - f) + .012) * c.uniform(.62, 1.15) * (1 if t % 2 else .55)
                V.append((w * math.cos(TAU * t / m + lv), w * math.sin(TAU * t / m + lv), f + .05 - w * .35))
            F += [(b, b + 1 + t, b + 1 + (t + 1) % m) for t in range(m)]
        me = bpy.data.meshes.new("spruce")
        me.from_pydata(V, [], F)
        kinds.append(S._obj(me, "spruce", mat=dark))
    hgt = q.uniform(13, 27, len(x)) * (1 - .45 * np.clip(z / TALL / 520, 0, 1))
    S.scatter(kinds, np.stack([x, y, z - 1], 1), np.stack([hgt * 1.05, hgt * 1.05, hgt], 1), name="forest")
    return o


def shore_height(x, y):
    """The point the camp is on: a low bank coming in from the right, ending left of the fire."""
    n = noise3(np.stack([x * .35, y * .35, 0 * x], -1).reshape(-1, 3), 21).reshape(np.shape(x))
    n2 = noise3(np.stack([x * 1.3, y * 1.3, 0 * x], -1).reshape(-1, 3), 22).reshape(np.shape(x))
    tip = np.clip((x + 5.2 + .8 * n) / 3.2, 0, 1)
    d = np.abs(y - (15.6 + .06 * np.maximum(x, 0) ** 1.35)) / (2.9 + .16 * np.maximum(x + 1, 0))
    return -.30 + .92 * (tip * tip * (3 - 2 * tip)) * np.clip(1.18 - d ** 2.4, 0, 1) ** .7 + .07 * n + .03 * n2


FIRE = (.35, 15.2)
_BODY = {}


def fire_light(S, power=1.0):
    z = float(shore_height(np.array([FIRE[0]]), np.array([FIRE[1]]))[0])
    l = S.light((FIRE[0], FIRE[1], z + .42), kind="point", color="#ff8a3c", power=1.0, size=.16, name="fire")
    base = 260.0 * power
    flick = lambda t: base * (1 + .16 * math.sin(t * 13.1) * math.sin(t * 5.3 + 1) + .10 * math.sin(t * 29.7 + 2) + .06 * math.sin(t * 47))
    S.on_frame(lambda t: setattr(l.data, "energy", flick(t - getattr(S, "zero", 0))))
    return l, z


def lake(S, ripple=1.0):
    m = bpy.data.materials.new("lake")
    m.use_nodes = True
    nt = m.node_tree
    nt.nodes.clear()
    N = Nodes(nt)
    out = N.new("ShaderNodeOutputMaterial", out=None)
    geo = N.new("ShaderNodeNewGeometry", out="Position")
    tm = N.value(0)
    S.on_frame(lambda t: setattr(tm, "default_value", t - getattr(S, "zero", 0)))
    x = N.new("ShaderNodeSeparateXYZ", out=None, _in=(geo,))
    h = None
    for sx, sy, sp, k in ((1.1, 2.6, .35, 1.0), (3.1, 7.0, .6, .30), (.22, .55, .12, 2.4)):
        c = N.new("ShaderNodeCombineXYZ", _in=(N.mul(x.outputs[0], sx), N.add(N.mul(x.outputs[1], sy), N.mul(tm, sp)), N.mul(tm, sp * .5)))
        n = N.new("ShaderNodeTexNoise", out=0, _in=(c,))
        n.node.inputs["Scale"].default_value = 1.0
        n.node.inputs["Detail"].default_value = 1.0
        v = N.mul(n, k)
        h = v if h is None else N.add(h, v)
    bump = N.new("ShaderNodeBump", out=None)
    bump.inputs["Strength"].default_value, bump.inputs["Distance"].default_value = 1.0, .0036 * ripple
    N.set(bump.inputs["Height"], h)
    gl = N.new("ShaderNodeBsdfGlossy", out=None)
    gl.inputs["Roughness"].default_value = .015
    N.set(gl.inputs["Color"], (1, 1, 1, 1))
    nt.links.new(bump.outputs[0], gl.inputs["Normal"])
    deep = N.new("ShaderNodeBsdfDiffuse", out=None)
    N.set(deep.inputs["Color"], (.004, .006, .010, 1))
    fr = N.new("ShaderNodeFresnel", out=None)
    fr.inputs["IOR"].default_value = 1.6
    nt.links.new(bump.outputs[0], fr.inputs["Normal"])
    mix = N.new("ShaderNodeMixShader", out=None, _in=(N.math("MINIMUM", N.add(N.mul(fr.outputs[0], 1.1), .26), 1.0),))
    nt.links.new(deep.outputs[0], mix.inputs[1])
    nt.links.new(gl.outputs[0], mix.inputs[2])
    nt.links.new(mix.outputs[0], out.inputs[0])
    o = S.box((1600, 1500, .02), (0, 700, -.01), m, name="lake")
    return o


def tufts(S, colours=("#5a5a34", "#6b5d38", "#4c5630", "#7a6a42"), w=.010):
    """Four tufts of grass, a metre tall, each blade bent its own way."""
    blades = []
    for s in range(4):                                                           # tufts
        c = np.random.RandomState(60 + s)
        V, F = [], []
        for b in range(13):
            a, l, w, h = c.uniform(0, TAU), c.uniform(.15, .55), w, c.uniform(.55, 1.0)
            dx, dy = math.cos(a), math.sin(a)
            i = len(V)
            for f in (0, .4, .75, 1):
                bx, by = dx * l * f * f, dy * l * f * f
                V += [(bx - dy * w * (1 - f), by + dx * w * (1 - f), h * f), (bx + dy * w * (1 - f), by - dx * w * (1 - f), h * f)]
            F += [(i + 2 * k, i + 2 * k + 1, i + 2 * k + 3, i + 2 * k + 2) for k in range(3)]
        me = bpy.data.meshes.new("tuft")
        me.from_pydata(V, [], F)
        blades.append(S._obj(me, "tuft", mat=S.mat("leaf", colours[s], .8, wear=0)))
    return blades


def bank(S, grass=26000):
    x, y = np.meshgrid(np.linspace(-8, 30, 420), np.linspace(10.2, 26, 260))
    z = shore_height(x, y)
    n = noise3(np.stack([x * 2.1, y * 2.1, 0 * x], -1).reshape(-1, 3), 30).reshape(x.shape)
    wet = np.clip((z + .02) / .14, 0, 1)[..., None]
    tint = np.array([.050, .040, .026]) * (.7 + .5 * n[..., None]) * (.35 + .65 * wet)
    o = _grid(S, x, y, z, tint, np.zeros(3), "bank", .8)
    q = np.random.RandomState(9)
    px, py = q.uniform(-7, 26, grass * 2), q.uniform(11, 24, grass * 2)
    pz = shore_height(px, py)
    clear = np.hypot((px - FIRE[0]) / 1.5, (py - FIRE[1]) / 1.0) + .25 * noise3(np.stack([px, py, 0 * px], 1) * 1.5, 33)
    edge = np.clip((pz - .03) / .10, 0, 1)
    ok = (pz > .02) & (clear > 1.0) & (q.uniform(0, 1, len(px)) < .25 + .75 * np.clip(clear - 1.2, 0, 1))
    px, py, pz, edge, clear = (v[ok][:grass] for v in (px, py, pz, edge, clear))
    blades = tufts(S)
    hh = q.uniform(.10, .30, len(px)) * (.45 + .55 * np.clip((clear - 1) / 1.4, 0, 1)) * (.7 + .5 * edge)
    S.scatter(blades, np.stack([px, py, pz - .01], 1), hh, name="grass")
    # stones: the fire's ring, and some at the water
    st = [S.ball(1, mat=S.mat("concrete", c, .9, wear=.6), seg=10, name="stone") for c in ("#5a524c", "#474341")]
    a = np.linspace(0, TAU, 12, endpoint=False) + q.uniform(-.1, .1, 12)
    ring = np.stack([FIRE[0] + .40 * np.cos(a), FIRE[1] + .36 * np.sin(a)], 1)
    ex, ey = q.uniform(-5, 14, 500), q.uniform(11.5, 14.6, 500)
    ez = shore_height(ex, ey)
    kp = np.abs(ez - .02) < .06
    X = np.concatenate([ring, np.stack([ex, ey], 1)[kp]])
    sz = np.concatenate([q.uniform(.075, .11, 12), q.uniform(.03, .13, kp.sum())])
    S.scatter(st, np.concatenate([X, shore_height(X[:, 0], X[:, 1])[:, None] + sz[:, None] * .3], 1), np.stack([sz * 1.2, sz, sz * .8], 1), name="stones")
    return o


def skylight(S, power=1.0, red=1.0, day=1.0):
    """What a sky like that throws on the land. People took it for morning, so it lights like one: a broad pale light down
    from the crown (ahead, high up), rose from everywhere behind the camera, green-white low from the left."""
    ls = [S.light((-14, 62, 58), to=(0, 10, 0), kind="sun", color="#ffd9c6", power=1.0, size=14, name="crown"),
          S.light((-30, -50, 48), to=(0, 40, 0), kind="sun", color="#ff8a74", power=1.0, size=40, name="rose"),
          S.light((-60, 40, 26), to=(0, 40, 0), kind="sun", color="#c8ffcf", power=1.0, size=25, name="green"),
          S.light((50, 60, 50), to=(0, 40, 0), kind="sun", color="#ff3a34", power=1.0, size=40, name="crimson")]
    for l, k in zip(ls, (13.0 * day, 9.5 * red, 4.6, 5.0 * red)):
        l.data.energy = k * power
        l.visible_glossy = False
    return ls


# ---- people
def person(S, at, turn=0.0, pose=None, hat=True, coat="#3a2f28", trousers="#2c2a2e", skin="#9a6a50", scale=1.0, body="vroid-man-hoodie", long=.56):
    """A figure in working clothes and a wide hat. pose: {bone: (x, y, z) degrees}, bones without their J_Bip_ prefix; 'hips': metres moved."""
    import shutil
    src = Path(__file__).resolve().parents[3] / f"assets/bodies/{body}.vrm"
    tmp = S.project / f"out/cg/_maps/{body}.glb"
    tmp.parent.mkdir(parents=True, exist_ok=True)
    if not tmp.exists():
        shutil.copy(src, tmp)
    before = set(bpy.data.objects)
    bpy.ops.import_scene.gltf(filepath=str(tmp))
    new = set(bpy.data.objects) - before
    arm = next(o for o in new if o.type == "ARMATURE")
    root = S.empty(at, "person")
    cloth, pants, sk, hair, boot = (S.mat("velvet" if i < 2 else "matte", c, .95, wear=0) for i, c in enumerate((coat, trousers, skin, "#1c130e", "#1a1310")))
    for o in list(new):
        if o.type != "MESH":
            continue
        for i, m in enumerate(o.data.materials):
            n = m.name if m else ""
            o.data.materials[i] = cloth if "Tops" in n else pants if "Bottoms" in n else boot if "Shoes" in n else hair if "HAIR" in n or "Brow" in n else sk
    top = arm
    while top.parent:
        top = top.parent
    top.parent = root
    root.rotation_euler = (0, 0, turn)
    root.scale = (scale,) * 3
    P = arm.pose.bones
    for k, v in (pose or {}).items():
        if k == "hips":
            continue
        b = P["J_Bip_" + k]
        b.rotation_mode = "XYZ"
        b.rotation_euler = [math.radians(q) for q in v]
    if pose and "hips" in pose:
        P["J_Bip_C_Hips"].location = pose["hips"]
    for side in "LR":                                                             # heavy wool trousers and boots, not a drawing's thin legs
        P[f"J_Bip_{side}_UpperLeg"].scale = (1.38, 1, 1.30)
        P[f"J_Bip_{side}_LowerLeg"].scale = (1.18, 1, 1.18)
        P[f"J_Bip_{side}_Foot"].scale = (.92, .92, .92)
    bpy.context.view_layer.update()
    if long:                                                                      # the skirt of a long coat, from the waist, following the hips
        w = S.empty((0, 0, 0), "waist")
        w.parent, w.parent_type, w.parent_bone = arm, "BONE", "J_Bip_C_Hips"
        w.location = (0, -P["J_Bip_C_Hips"].length + .10, 0)
        c = S.lathe([(.128, 0), (.145, -.10), (.168, -.28), (.182, -long), (.172, -long), (.158, -.28), (.120, 0)], mat=cloth, name="coat", seg=48)
        c.scale = (1.0, .74, 1.0)
        c.parent = w
        c.rotation_euler = (-pi / 2, 0, 0)
    if hat:
        felt = S.mat("velvet", "#2a211b", .95, wear=0)
        h = S.lathe([(0, .135), (.06, .137), (.085, .12), (.098, .06), (.102, .012), (.19, .0), (.20, .012), (.19, .02), (.10, .03)], mat=felt, name="hat")
        w = S.empty((0, 0, 0), "hatpin")
        w.parent, w.parent_type, w.parent_bone = arm, "BONE", "J_Bip_C_Head"
        w.location = (0, .085 - P["J_Bip_C_Head"].length + .08, .015)               # from the bone's end back to its joint, then up to the crown
        h.parent = w
        h.rotation_euler = (-pi / 2, 0, 0)
    return root, arm
