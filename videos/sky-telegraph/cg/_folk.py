"""The people of the camp, their fire and their things."""
from _camp import *
from _men import person

STAND = {"L_UpperArm": (0, 0, 74), "R_UpperArm": (0, 0, -74), "L_LowerArm": (8, 0, 6), "R_LowerArm": (8, 0, -6), "C_Head": (-24, 0, 0), "C_Neck": (-10, 0, 0),
         "L_UpperLeg": (0, 0, 4), "R_UpperLeg": (0, 0, -5)}
POINT = {**STAND, "R_UpperArm": (0, 0, 38), "R_LowerArm": (0, 0, 6), "C_Head": (-16, 0, 0)}
CROUCH = {"hips": (0, -.60, 0), "C_Spine": (22, 0, 0), "C_Chest": (14, 0, 0), "C_Head": (-10, 0, 0), "L_UpperLeg": (104, 0, 10), "R_UpperLeg": (86, 0, -12),
          "L_LowerLeg": (-128, 0, 0), "R_LowerLeg": (-124, 0, 0), "L_Foot": (22, 0, 0), "R_Foot": (34, 0, 0),
          "L_UpperArm": (0, 40, 62), "R_UpperArm": (0, -58, -48), "L_LowerArm": (0, 50, 10), "R_LowerArm": (0, -26, 0)}
SIT = {"hips": (0, -.83, 0), "C_Spine": (8, 0, 0), "C_Chest": (10, 0, 0), "C_Head": (-34, 0, 0), "C_Neck": (-10, 0, 0), "L_UpperLeg": (112, 0, 9), "R_UpperLeg": (92, 0, -10),
       "L_LowerLeg": (-88, 0, 0), "R_LowerLeg": (-20, 0, 0), "L_UpperArm": (0, 62, 58), "R_UpperArm": (0, 14, -58), "L_LowerArm": (0, 34, 0), "R_LowerArm": (0, 10, 0)}


def flames(S, at, height=.8, big=1.0, name="fire"):
    """The fire itself: a picture of light standing upright, facing the camera, drawn anew each frame."""
    L = Light(S.project / "cg/fire.cpp", S.project / "out/cg/_light")
    n = 384
    im, put = S.picture(name, np.zeros((n, n, 3), "f4"))
    S.on_frame(lambda t: put(L(n, n, [t - getattr(S, "zero", 0) + 20, big])))
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    nt.nodes.clear()
    N = Nodes(nt)
    tx = N.nt.nodes.new("ShaderNodeTexImage")
    tx.image = im
    tx.extension = "CLIP"
    em = N.new("ShaderNodeEmission", out=None)
    nt.links.new(tx.outputs[0], em.inputs[0])
    em.inputs[1].default_value = 1.6
    ad = N.new("ShaderNodeAddShader", out=None)
    tr = N.new("ShaderNodeBsdfTransparent", out=None)
    nt.links.new(tr.outputs[0], ad.inputs[0])
    nt.links.new(em.outputs[0], ad.inputs[1])
    nt.links.new(ad.outputs[0], N.new("ShaderNodeOutputMaterial", out=None).inputs[0])
    me = bpy.data.meshes.new(name)
    h = height
    me.from_pydata([(-h / 2, 0, 0), (h / 2, 0, 0), (h / 2, 0, h), (-h / 2, 0, h)], [], [(0, 1, 2, 3)])
    uv = me.uv_layers.new()
    for i, c in enumerate([(0, 0), (1, 0), (1, 1), (0, 1)]):
        uv.data[i].uv = c
    o = S._obj(me, name, at, mat=m)
    o.visible_shadow = False
    return o


def logs(S, x, y, z, k=1.0):
    bark = S.mat("wood", "#2a1a12", .9)
    ember = S.mat("glow", "#ff5a1c", **{"Emission Strength": 7.0})
    for a, l, r, lift in ((.3, .62, .045, 13), (1.5, .55, .05, 10), (2.6, .60, .04, 15), (3.9, .5, .045, 9), (5.1, .55, .05, 12)):
        o = S.cyl(r * k, l * k, at=(x + .16 * k * math.cos(a), y + .16 * k * math.sin(a), z + .07 * k), mat=bark, bevel=.008 * k, name="log")
        o.rotation_euler = (0, math.radians(90 - lift), a)
    q = np.random.RandomState(3)
    P = np.stack([x + q.normal(0, .11, 60) * k, y + q.normal(0, .10, 60) * k, np.full(60, z + .02 * k)], 1)
    S.scatter(S.ball(1, mat=ember, seg=6, name="ember"), P, q.uniform(.010, .026, 60) * k, name="embers")


def bedroll(S, x, y, turn, colour, seed=1):
    """Where someone slept until a minute ago: a blanket on the grass, thrown back, a saddlebag for a pillow. They slept in the
    open air (the account of 1859 says so): no tents."""
    z = float(shore_height(np.array([x]), np.array([y]))[0])
    g = S.empty((x, y, z), "bedroll")
    g.rotation_euler = (0, 0, turn)
    n = 70
    u, v = np.meshgrid(np.linspace(-1, 1, n), np.linspace(-1, 1, n))
    f = lambda k, s: noise3(np.stack([u * k + seed * 9, v * k * 1.3, 0 * u], -1).reshape(-1, 3), s).reshape(u.shape)

    def cloth(name, w, l, y0, lift, col, k=1.0):
        edge = np.clip((1 - np.maximum(np.abs(u), np.abs(v))) * 5, 0, 1) ** .6
        h = edge * (lift + k * (.10 * f(1.7, 3) + .06 * f(4, 4) + .03 * np.sin(u * 9 + 3 * v + 4 * f(1.1, 5)))) + .02
        X, Y = u * w * (1 + .10 * f(1.2, 6)), y0 + v * l * (1 + .06 * f(1.3, 7))
        me = bpy.data.meshes.new(name)
        i = np.arange(n * n).reshape(n, n)
        me.from_pydata(np.stack([X, Y, np.maximum(h, .015)], -1).reshape(-1, 3).tolist(), [], np.stack([i[:-1, :-1], i[:-1, 1:], i[1:, 1:], i[1:, :-1]], -1).reshape(-1, 4).tolist())
        for p in me.polygons:
            p.use_smooth = True
        S._obj(me, name, mat=S.mat("velvet", col, .95, wear=0)).parent = g
    cloth("canvas", .52, 1.05, 0, .05, "#6e5a3c", .3)
    cloth("blanket", .50, .62, -.36, .13, colour)
    S.box((.46, .28, .20), (0, .80, .14), S.mat("matte", "#4a3324", .7), bevel=.08, parent=g, name="saddlebag").rotation_euler = (.1, 0, .2)
    return g


def packs(S, x, y, turn):
    """What a party carries over a mountain: canvas bales roped, a keg, a rifle leaning."""
    z = float(shore_height(np.array([x]), np.array([y]))[0])
    g = S.empty((x, y, z), "packs")
    g.rotation_euler = (0, 0, turn)
    canvas, rope = S.mat("velvet", "#8a744c", .95, wear=0), S.mat("velvet", "#b79a62", .95, wear=0)
    for (w, d, h), at_, r in (((.80, .50, .42), (0, 0, .21), .05), ((.62, .46, .36), (.66, .10, .18), -.25), ((.60, .42, .30), (.22, .03, .57), .18)):
        o = S.box((w, d, h), at_, canvas, bevel=.13, rot=(0, 0, r), parent=g, name="bale")
        for k in (-.22, .22):
            S.box((.022, d + .02, h + .02), (at_[0] + k * w, at_[1], at_[2]), rope, bevel=.01, rot=(0, 0, r), parent=g, name="rope")
    S.cyl(.17, .40, at=(-.62, -.05, .20), mat=S.mat("wood", "#5a3a20", .7), parent=g, bevel=.02, name="keg")
    S.wire([(.98, -.30, .02), (.80, .02, .95)], .018, mat=S.mat("iron", "#2a2628", .4), parent=g, name="barrel")
    return g


def everyone(S):
    f = lambda x, y: (x, y, float(shore_height(np.array([x]), np.array([y]))[0]))
    fx, fy = FIRE
    person(S, f(fx - 1.55, fy + .55), -.35, STAND, coat="#3a2c20", trousers="#2b2a30", seed=1)
    person(S, f(fx + .98, fy + .30), 1.35 - pi, CROUCH, coat=None, vest="#2c2522", shirt="#8f7f66", trousers="#35302c", scarf="#8a2a20", seed=2)
    person(S, f(fx + 2.55, fy + 1.0), .25, POINT, coat="#2b2e38", trousers="#3a2f26", felt="#1f1a17", scarf=None, seed=3)
    bedroll(S, fx - 2.9, fy - .10, 1.30, "#5e4a34", 1)
    bedroll(S, fx + 3.9, fy + .25, -1.15, "#9a4a3a", 2)
    bedroll(S, fx - 3.6, fy + 1.5, .9, "#54657c", 3)
    packs(S, fx - 2.0, fy + 1.35, .2)
    z = f(fx, fy)[2]
    logs(S, fx, fy, z)
    flames(S, (fx, fy - .02, z + .03), .95)


FIRST = dict(eye=(-.20, 6.9, 1.02), to=(0, 104, 27), lens=24, roll=0)                  # the video's first frame, and its last


def camp(S, zero=0.0, people=True):
    """The whole place, its clock starting at `zero`; people=False: the same valley with nobody in it (now)."""
    S.zero = zero
    S.center, S.size = Vector((0, 15, 1)), 3
    sky = Sky(S, zero=zero, stars=.12, core=1.0)
    S.env([sky.round()])
    S.paint(sky.seen, under=True)
    mountains(S)
    lake(S)
    bank(S)
    skylight(S)
    if people:
        fire_light(S)
        everyone(S)
    return sky
