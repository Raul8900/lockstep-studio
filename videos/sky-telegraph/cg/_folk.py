"""The people of the camp, their fire and their things."""
from _camp import *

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


def bedroll(S, x, y, turn, colour):
    z = float(shore_height(np.array([x]), np.array([y]))[0])
    wool = S.mat("velvet", colour, .95, wear=0)
    g = S.empty((x, y, z), "bedroll")
    g.rotation_euler = (0, 0, turn)
    b = S.box((.74, 1.75, .13), (0, 0, .07), wool, bevel=.06, parent=g, name="blanket")
    q = np.random.RandomState(int(abs(x * 100)))
    k = q.uniform(0, 6, 3)
    b2 = S.box((.70, 1.05, .20), (.02, -.30, .14), wool, bevel=.09, parent=g, name="fold")
    b2.rotation_euler = (0, .03, .07)
    s = S.box((.40, .26, .16), (0, .78, .16), S.mat("matte", "#4a3324", .7), bevel=.07, parent=g, name="saddlebag")
    return g


def everyone(S):
    f = lambda x, y: (x, y, float(shore_height(np.array([x]), np.array([y]))[0]))
    fx, fy = FIRE
    person(S, f(fx - 1.55, fy + .55), -.35, STAND, coat="#46362c")
    person(S, f(fx + 1.0, fy + .25), 1.35, CROUCH, long=0, coat="#5a4634", trousers="#34302f")
    person(S, f(fx + 2.55, fy + 1.0), .25, POINT, coat="#3b3a44")
    person(S, f(fx - 2.75, fy + .1), -.9, SIT, long=0, coat="#6a5a48", hat=False)
    bedroll(S, fx - 2.9, fy - .35, 1.25, "#5a3a30")
    bedroll(S, fx + 3.6, fy + .3, -1.0, "#3c4450")
    bedroll(S, fx + 4.7, fy + 1.0, -1.3, "#5a4c38")
    z = f(fx, fy)[2]
    logs(S, fx, fy, z)
    flames(S, (fx, fy - .02, z + .03), .95)


FIRST = dict(eye=(-.35, 4.2, .92), to=(0, 104, 30), lens=24, roll=0)                  # the video's first frame, and its last


def camp(S, zero=0.0):
    """The whole place, its clock starting at `zero`."""
    S.zero = zero
    S.center, S.size = Vector((0, 15, 1)), 3
    sky = Sky(S, zero=zero)
    S.env([sky.round()])
    S.paint(sky.seen, under=True)
    mountains(S)
    lake(S)
    bank(S)
    fire_light(S)
    skylight(S)
    everyone(S)
    return sky
