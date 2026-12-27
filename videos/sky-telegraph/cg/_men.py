"""Men of 1859 in what men of 1859 wore in the mountains: a sack coat or a waistcoat over a flannel shirt, loose wool trousers
over boots, a neckerchief, a slouch hat. The bodies we have wear today's clothes, so theirs come off and these are cut over the
posed body: the trunk in slices along the spine (what each slice's outline would hold, plus the cloth's ease), arms and legs as sleeves
of cloth from joint to joint. The figures stand still, so the clothes are made once, for the pose."""
import shutil

from fields import noise3
from stage import *

TRUNK = {"C_Hips", "C_Spine", "C_Chest", "C_UpperChest", "L_Shoulder", "R_Shoulder"}
CREASE = {}


def surface(S, V, closed, mat, name, thick=.006):
    """A grid of points (rings, round, 3) as cloth."""
    n, m = V.shape[:2]
    i = np.arange(n * m).reshape(n, m)
    a, b = (i[:-1], i[1:]) if closed else (i[:-1, :-1], i[1:, :-1])
    c, d = (np.roll(i, -1, 1)[1:], np.roll(i, -1, 1)[:-1]) if closed else (i[1:, 1:], i[:-1, 1:])
    me = bpy.data.meshes.new(name)
    me.from_pydata(V.reshape(-1, 3).tolist(), [], np.stack([a, b, c, d], -1).reshape(-1, 4).tolist())
    for p in me.polygons:
        p.use_smooth = True
    o = S._obj(me, name, mat=mat)
    k = o.modifiers.new("thick", "SOLIDIFY")
    k.thickness, k.offset = thick, 1.0
    return o


def way(points, n, round_=.05):
    """Points along a limb, its corners rounded as cloth rounds them -> places, directions."""
    P = [np.asarray(p, float) for p in points]
    fine = [P[0]]
    for a, b, c in zip(P, P[1:], P[2:]):
        k = min(round_, .4 * np.linalg.norm(b - a), .4 * np.linalg.norm(c - b))
        p, q = b + (a - b) / np.linalg.norm(a - b) * k, b + (c - b) / np.linalg.norm(c - b) * k
        fine += [(1 - u) ** 2 * p + 2 * u * (1 - u) * b + u * u * q for u in np.linspace(0, 1, 9)]
    fine = np.array(fine + [P[-1]])
    s = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(fine, axis=0), axis=1))])
    u = np.linspace(0, s[-1], n)
    X = np.stack([np.interp(u, s, fine[:, i]) for i in range(3)], 1)
    D = np.gradient(X, axis=0)
    return X, D / np.linalg.norm(D, axis=1, keepdims=True), u / s[-1]


def sleeve(S, points, radii, mat, seed=0, n=54, m=40, crease=.10, name="sleeve", at=None):
    """Cloth round a limb: radii [(how far along 0..1, radius), ...]; it gathers at the joint and at the end."""
    X, D, u = way(points, n)
    r = np.interp(u, *zip(*radii))
    side = np.cross(D, [.31, .22, .93])
    side /= np.linalg.norm(side, axis=1, keepdims=True)
    up = np.cross(D, side)
    a = np.linspace(0, TAU, m, endpoint=False)
    ring = side[:, None] * np.cos(a)[None, :, None] + up[:, None] * np.sin(a)[None, :, None]
    V = X[:, None] + ring * r[:, None, None]
    knee = np.exp(-((u - (.5 if at is None else at)) / .13) ** 2) + .8 * np.exp(-((1 - u) / .12) ** 2) + .25
    q = noise3((V.reshape(-1, 3) * np.array([13, 13, 13]) + seed * 7.3), 31 + seed).reshape(n, m)
    folds = np.sin(u[:, None] * 58 + 2.2 * np.sin(a[None] + seed) + 5 * q)                      # rings of gathered cloth, broken up
    V = V + ring * (r[:, None] * crease * (knee[:, None] * folds * .55 + 1.1 * q))[..., None]
    return surface(S, V, True, mat, name)


def person(S, at, turn=0.0, pose=None, hat=True, coat="#4a3a2c", trousers="#3b3a40", shirt="#8a3a2c", vest=None, skin="#9a6a50", scale=1.0, scarf="#7a2a22", felt="#3a2d22", tail=.33, seed=0):
    """coat: a sack coat to the top of the thigh; or None, and then the shirt's sleeves show under a waistcoat (vest). pose: {bone: (x, y, z) degrees},
    without their J_Bip_ prefix; 'hips': metres moved."""
    src = Path(__file__).resolve().parents[3] / "assets/bodies/vroid-man-hoodie.vrm"
    tmp = S.project / "out/cg/_maps/man.glb"
    tmp.parent.mkdir(parents=True, exist_ok=True)
    if not tmp.exists():
        shutil.copy(src, tmp)
    before = set(bpy.data.objects)
    bpy.ops.import_scene.gltf(filepath=str(tmp))
    new = set(bpy.data.objects) - before
    arm = next(o for o in new if o.type == "ARMATURE")
    root = S.empty(at, "person")
    wool = lambda c: S.mat("velvet", c, .95, wear=0)
    sk, hair, leather = S.mat("matte", skin, .7, wear=0), S.mat("matte", "#1c130e", .9, wear=0), S.mat("matte", "#1b120d", .5, wear=0)
    pants = wool(trousers)
    top = arm
    while top.parent:
        top = top.parent
    top.parent, root.rotation_euler, root.scale = root, (0, 0, turn), (scale,) * 3
    P = arm.pose.bones
    B = lambda k: P["J_Bip_" + k]
    for k, v in (pose or {}).items():
        if k != "hips":
            B(k).rotation_mode = "XYZ"
            B(k).rotation_euler = [math.radians(q) for q in v]
    if pose and "hips" in pose:
        B("C_Hips").location = pose["hips"]
    B("C_Head").scale = (.88,) * 3                                                 # a man's head, not a drawing's
    for s in "LR":
        B(f"{s}_Foot").scale = (1.12, 1.05, 1.05)
        B(f"{s}_Hand").scale = (1.12,) * 3
        B(f"{s}_LowerLeg").scale = (1.1, 1, 1.1)
    bpy.context.view_layer.update()
    dg = bpy.context.evaluated_depsgraph_get()
    W = arm.matrix_world
    J = lambda k: np.array(W @ B(k).head)
    # the trunk's own surface, as it is posed
    trunk = []
    for o in [q for q in new if q.type == "MESH"]:
        slots = [m.name if m else "" for m in o.data.materials]
        if any("Tops" in n or "Body" in n for n in slots):
            ev = o.evaluated_get(dg)
            me = ev.to_mesh()
            X = np.empty(len(me.vertices) * 3, "f4")
            me.vertices.foreach_get("co", X)
            X = X.reshape(-1, 3) @ np.array(ev.matrix_world.to_3x3()).T + np.array(ev.matrix_world.translation)
            names = [g.name.replace("J_Bip_", "") for g in o.vertex_groups]
            keep = np.zeros(len(o.data.vertices), bool)
            for v in o.data.vertices:
                g = max(v.groups, key=lambda g: g.weight, default=None)
                keep[v.index] = g is not None and names[g.group] in TRUNK
            hood = np.zeros(len(o.data.vertices), bool)                            # the hood is not the back's shape
            neck = np.array(W @ B("C_UpperChest").tail)
            hood |= (X - neck) @ (J("C_Neck") - J("C_UpperChest")) / np.linalg.norm(J("C_Neck") - J("C_UpperChest")) > -.03
            trunk.append(X[keep & ~hood])
            ev.to_mesh_clear()
            bm = bmesh.new()                                                       # today's clothes come off
            bm.from_mesh(o.data)
            off = [f for f in bm.faces if any(k in slots[f.material_index] for k in ("Tops", "Accessory"))]
            bmesh.ops.delete(bm, geom=off, context="FACES")
            bm.to_mesh(o.data)
            bm.free()
        for i, n in enumerate(slots):
            o.data.materials[i] = pants if "Bottoms" in n else leather if "Shoes" in n else hair if "HAIR" in n or "Brow" in n else sk
    X = np.concatenate(trunk)
    # slices along the spine
    side = J("L_UpperLeg") - J("R_UpperLeg")
    side /= np.linalg.norm(side)
    spine = [J("C_Hips"), J("C_Spine"), J("C_Chest"), J("C_UpperChest"), J("C_Neck")]
    d0 = (spine[1] - spine[0]) / np.linalg.norm(spine[1] - spine[0])
    C, T, u = way([spine[0] - d0 * .09, *spine[1:4], spine[4] + (spine[4] - spine[3]) * .05], 44, .08)
    toe = J("L_ToeBase") - J("L_Foot")
    F = np.cross(side, T)
    F /= np.linalg.norm(F, axis=1, keepdims=True)
    if F[0] @ toe < 0:
        F = -F
    G = np.cross(T, F)                                                             # sideways, square to the spine and the front
    m = 96
    ang = np.linspace(0, TAU, m, endpoint=False)
    near = np.argmin(np.linalg.norm(X[:, None] - C[None], axis=2) + 3 * np.abs(np.einsum("nki,ki->nk", X[:, None] - C[None], T)), axis=1)
    R = np.full((len(C), m), np.nan)
    U = np.stack([np.cos(ang), np.sin(ang)], 1)                                     # 0: the front
    cosd = np.cos(ang[:, None] - ang[None])
    for i in range(len(C)):
        q = X[np.abs(near - i) <= 2] - C[i]
        if len(q) < 12:
            continue
        h = np.maximum((np.stack([q @ F[i], q @ G[i]], 1) @ U.T).max(0), .02)
        R[i] = np.where(cosd > .05, h[None] / np.maximum(cosd, .05), 9).min(1)
    ok = ~np.isnan(R[:, 0])
    for j in range(m):
        R[:, j] = np.interp(u, u[ok], R[ok, j])
    blur = lambda A, k: sum(np.take(A, np.clip(np.arange(len(A)) + d, 0, len(A) - 1), 0) for d in range(-k, k + 1)) / (2 * k + 1)
    R = blur(R, 2)

    def shell(rings, mat, name, seed, opening=None, thick=.007):
        """rings: [(centre, front, sideways, radii)]; opening: how far each front edge is from the middle, in radians."""
        n = len(rings)
        V = np.empty((n, m, 3))
        for i, (c, f, g, r) in enumerate(rings):
            o_ = 0 if opening is None else opening[i]
            a = o_ + (TAU - 2 * o_) * np.arange(m) / (m if opening is None else m - 1)
            rr = np.interp(a, np.append(ang, TAU), np.append(r, r[0]))
            V[i] = c + (f[None] * np.cos(a)[:, None] + g[None] * np.sin(a)[:, None]) * rr[:, None]
        q = noise3(V.reshape(-1, 3) * [9, 9, 4.5] + seed * 5.1, 41 + seed).reshape(n, m)
        mid = np.array([c for c, *_ in rings])[:, None]
        V = V + (V - mid) * (.055 * q)[..., None]
        return surface(S, V, opening is None, mat, name, thick)
    main = coat or vest
    if main:
        cloth = wool(main)
        chest = R[int(len(C) * .62)]
        rings = []
        for i in range(len(C)):
            r = R[i] + (.020 if coat else .010)
            if coat:
                r = np.maximum(r, chest * (.97 - .25 * clamp((u[i] - .62) / .38)) * (u[i] < .62))          # it hangs from the shoulders, not in at the waist
            rings.append((C[i], F[i], G[i], r))
        gap = [.02 + .50 * clamp((u[i] - .66) / .30) + .10 * clamp((.45 - u[i]) / .45) for i in range(len(C))]
        if coat:                                                                    # and on down, open in front, a little flared
            c, f, g, r = rings[0]
            k = 22
            low = []
            for j in range(k, 0, -1):
                v = j / k
                fold = 1 + .035 * v * np.sin(ang * 7 + seed * 2.1) + .02 * v * np.sin(ang * 13 + seed)
                low.append((c + np.array([0, 0, -tail * scale]) * v, f, g, (r + .030 * v) * fold))
                gap.insert(0, 0)
            rings = low + rings
            gap = [.12 + .20 * (1 - i / k) for i in range(k)] + gap[k:]
        shell(rings, cloth, "coat" if coat else "waistcoat", seed, gap)
        n0 = len(C) - 1                                                             # a turned-down collar
        a_ = [(C[n0] + T[n0] * h, F[n0], G[n0], np.full(m, w)) for h, w in ((-.020, .098), (.018, .082), (.030, .078), (.014, .094), (-.022, .118))]
        shell(a_, cloth, "collar", seed + 3, [.30] * 5, .004)
    inner = wool(shirt)
    shell([(C[i], F[i], G[i], R[i] + .002) for i in range(len(C))], inner, "shirt", seed + 5, None, .003)
    if scarf:
        n0 = len(C) - 1
        S.wire([tuple(C[n0] + T[n0] * (.022 - .012 * math.cos(a)) + F[n0] * math.cos(a) * .072 + G[n0] * math.sin(a) * .070) for a in np.linspace(0, TAU, 24, endpoint=False)], .020, mat=wool(scarf), closed=True, name="neckerchief")
    for j, s in enumerate("LR"):
        sh, el, wr = J(f"{s}_UpperArm"), J(f"{s}_LowerArm"), J(f"{s}_Hand")
        inside = sh + (C[int(len(C) * .8)] - sh) * .30
        k = 1.0 if coat else .92
        sleeve(S, [inside, sh + (el - sh) * .08, el, wr + (wr - el) * .06], [(0, .070 * k), (.16, .074 * k), (.5, .062 * k), (.86, .050 * k), (1, .047 * k)], cloth if coat else inner, seed * 2 + j, name="sleeve")
        hip, kn, an = J(f"{s}_UpperLeg"), J(f"{s}_LowerLeg"), J(f"{s}_Foot")
        boot = an + (kn - an) * .66                                                 # wide trousers, down over the boots
        sleeve(S, [hip + (hip - kn) * .06, kn, an - (kn - an) * .10], [(0, .098), (.25, .106), (.5, .100), (.8, .102), (1, .112)], pants, seed * 2 + j + 9, crease=.15, name="trouser", at=.50)
        sleeve(S, [an + (an - kn) * .06, an + (kn - an) * .3, boot + (kn - an) * .02], [(0, .066), (.35, .066), (1, .070)], leather, seed * 2 + j + 20, crease=.05, name="boot", at=.2)
    if hat:
        fm = wool(felt)
        n, k = 40, 72
        prof = [(0, .118), (.030, .121), (.062, .128), (.083, .118), (.094, .080), (.101, .030), (.106, .008), (.125, .002), (.150, .003), (.176, .009), (.186, .012)]
        pr, pz = np.array(prof).T
        t_ = np.linspace(0, len(prof) - 1, n)
        rr, zz = np.interp(t_, np.arange(len(prof)), pr), np.interp(t_, np.arange(len(prof)), pz)
        a = np.linspace(0, TAU, k, endpoint=False)
        brim = np.clip((rr - .11) / .07, 0, 1)[:, None]
        x, y = rr[:, None] * np.cos(a) * .92, rr[:, None] * np.sin(a) * 1.06
        z = zz[:, None] + brim * (.030 * np.cos(a) ** 2 - .024 * np.sin(a) ** 2 + .010 * np.sin(3 * a + seed)) - .022 * np.exp(-(x / .022) ** 2) * (rr[:, None] < .085)      # rolled at the sides, dipped in front, the crown creased
        me = surface(S, np.stack([x, y, z], -1), True, fm, "hat", .004)
        band = S.lathe([(.103, .010), (.1035, .032), (.1005, .034), (.100, .010)], mat=S.mat("matte", "#15100c", .6, wear=0), name="band", seg=64)
        hd = B("C_Head")
        M = W @ hd.matrix
        up_, fr = np.array(M.to_3x3() @ Vector((0, 1, 0))), F[-1]
        up_ /= np.linalg.norm(up_)
        fr = fr - (fr @ up_) * up_
        fr /= np.linalg.norm(fr)
        lf = np.cross(up_, fr)
        base = np.array(M.translation) + up_ * .118 * scale - fr * .004
        for o in (me, band):
            o.matrix_world = Matrix(((*(lf * scale)[:1], *(fr * scale)[:1], *(up_ * scale)[:1], base[0]), (*(lf * scale)[1:2], *(fr * scale)[1:2], *(up_ * scale)[1:2], base[1]), (*(lf * scale)[2:], *(fr * scale)[2:], *(up_ * scale)[2:], base[2]), (0, 0, 0, 1)))
    return root, arm
