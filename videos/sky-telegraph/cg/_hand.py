"""A hand, taken from the same body the campers have: its fingers bent joint by joint, a shirt cuff and a coat sleeve on its wrist. Decimetres.
Laid out with the wrist behind (-y), the fingers forward (+y), its back up (+z), and its origin under the tip of the index finger, so that it
can be set down on a thing by that."""
import shutil

from stage import *

FINGERS = ("Index", "Middle", "Ring", "Little")


def hand(S, parent=None, at=(0, 0, 0), turn=(0, 0, 0), curl=None, thumb=(0, 0, 0), spread=0.0, scale=1.0, skin="#b07a5a", coat="#1d1a1c", side="R", sleeve=1.6, bend=0.0, cuff=.17):
    """curl: {finger: (knuckle, middle, tip) degrees}, positive closes; thumb: (across the palm, down, bent) degrees; turn: degrees about x, y, z.
    bend: degrees the wrist is raised over the arm. -> an empty: move it, and the hand moves."""
    src = Path(__file__).resolve().parents[3] / "assets/bodies/vroid-man-hoodie.vrm"
    tmp = S.project / "out/cg/_maps/man.glb"
    tmp.parent.mkdir(parents=True, exist_ok=True)
    if not tmp.exists():
        shutil.copy(src, tmp)
    before = set(bpy.data.objects)
    bpy.ops.import_scene.gltf(filepath=str(tmp))
    new = set(bpy.data.objects) - before
    arm = next(o for o in new if o.type == "ARMATURE")
    body = next(o for o in new if o.type == "MESH" and any(g.name.endswith(f"{side}_Hand") for g in o.vertex_groups) and "Body" in o.name)
    B = lambda n: arm.pose.bones[f"J_Bip_{side}_{n}"]
    rest = lambda n: arm.matrix_world @ B(n).bone.matrix_local
    head = lambda n: rest(n).translation
    fwd = (head("Middle1") - head("Hand")).normalized()
    across = (head("Little1") - head("Index1")).normalized() if f"J_Bip_{side}_Little1" in arm.pose.bones else (head("Ring1") - head("Index1")).normalized()
    up = Vector((0, 0, 1))
    up = (up - fwd * up.dot(fwd)).normalized()
    right = fwd.cross(up)                                                          # x of the hand's own frame
    A = arm.matrix_world.to_3x3()

    def twist(name, axis, deg):
        if f"J_Bip_{side}_{name}" not in arm.pose.bones or not deg:
            return
        b = B(name)
        R = (A @ b.bone.matrix_local.to_3x3()).normalized()
        b.rotation_mode = "QUATERNION"
        b.rotation_quaternion = (R.inverted() @ Matrix.Rotation(math.radians(deg), 3, axis) @ R).to_quaternion() @ b.rotation_quaternion
    s_ = 1 if across.dot(right) > 0 else -1                                        # +1: the index finger is on the left of the hand's frame
    for i, f in enumerate(FINGERS):
        for j, d in enumerate((curl or {}).get(f, (8, 12, 8))):
            twist(f"{f}{j + 1}", right, -d)
        twist(f"{f}1", up, -s_ * spread * (i - 1))
    twist("Thumb1", up, -s_ * thumb[0])
    twist("Thumb1", fwd, s_ * thumb[1])
    twist("Thumb2", up, -s_ * thumb[2] * .6)
    twist("Thumb3", up, -s_ * thumb[2])
    bpy.context.view_layer.update()
    ev = body.evaluated_get(bpy.context.evaluated_depsgraph_get())
    me = ev.to_mesh()
    names = [g.name for g in body.vertex_groups]
    own = [n.startswith(f"J_Bip_{side}_") and any(k in n for k in ("Hand", "Index", "Middle", "Ring", "Little", "Thumb")) for n in names]
    low = [n == f"J_Bip_{side}_LowerArm" for n in names]
    W = np.array([[sum(g.weight for g in v.groups if own[g.group]), sum(g.weight for g in v.groups if low[g.group])] for v in body.data.vertices])
    P = np.array([(ev.matrix_world @ v.co)[:] for v in me.vertices])
    o_ = np.array(head("Hand")[:])
    M = np.stack([np.array(right[:]), np.array(fwd[:]), np.array(up[:])])
    Q = (P - o_) @ M.T * 10 * scale                                                 # the wrist at the origin, decimetres
    keep = (W[:, 0] > .30) | ((W[:, 1] > .30) & (Q[:, 1] > -.55 * scale))            # and enough of the arm to fill the cuff
    ours = [not any(k in (q.name if q else "") for k in ("Tops", "Accessory")) for q in body.data.materials]      # his hand, not today's sleeve on it
    F = [tuple(p.vertices) for p in me.polygons if ours[p.material_index] and all(keep[i] for i in p.vertices)]
    ev.to_mesh_clear()
    tip_w = [i for i, v in enumerate(body.data.vertices) if any(names[g.group].endswith(f"{side}_Index3") and g.weight > .5 for g in v.groups)]
    T = Q[tip_w]
    j = np.argsort(T[:, 1])[-12:]                                                  # the pad of the index finger's end
    tip = np.array([T[j, 0].mean(), T[j, 1].mean() - .05 * scale, T[j, 2].min()])
    for o in new:
        bpy.data.objects.remove(o, do_unlink=True)
    root = S.empty(at, "hand")
    root.rotation_euler = [math.radians(a) for a in turn]
    if parent is not None:
        root.parent = parent
    used = sorted({i for f in F for i in f})
    n = {i: k for k, i in enumerate(used)}
    m = bpy.data.meshes.new("hand")
    m.from_pydata((Q[used] - tip).tolist(), [], [[n[i] for i in f] for f in F])
    import bmesh
    bm = bmesh.new()
    bm.from_mesh(m)
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=.0015)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(m)
    bm.free()
    for p in m.polygons:
        p.use_smooth = True
    h = S._obj(m, "hand", mat=S.mat("flesh", skin, .55))
    h.parent = root
    h.modifiers.new("smooth", "SUBSURF").render_levels = 2
    # the arm: cuff, then sleeve, going back and down from the wrist
    b_ = math.radians(bend)
    d = np.array([0, -math.cos(b_), -math.sin(b_)])
    w0 = -tip + np.array([0, .02 * scale, -.02 * scale])
    lin, wool = S.mat("matte", "#d9d2c2", .92, wear=0), S.mat("matte", coat, .95, wear=0)

    def tube(a, b, r0, r1, mat, name, lip):
        pr = [(r0 - lip, 0), (r0, 0), (r0 + .012, .03), (r1, b - a), (r1 - lip, b - a)]
        t = S.lathe(pr, mat=mat, parent=root, seg=56, name=name)
        t.location = Vector(w0 + d * a)
        t.rotation_mode = "QUATERNION"
        t.rotation_quaternion = Vector((0, 0, 1)).rotation_difference(Vector(d))
        return t
    tube(.02, .5, .30 * scale, .33 * scale, lin, "cuff", .02)
    tube(cuff, sleeve, .365 * scale, .54 * scale, wool, "sleeve", .03)
    return root


REST = {"Index": (18, 28, 16), "Middle": (20, 30, 16), "Ring": (34, 44, 26), "Little": (40, 46, 28)}       # on a key's knob
