"""The guy with the spark: the same silhouette as at the start, his hair on end now, and smoking."""
from s01b_dark import *

START, END = at('loop', 'and') - .10, at('loop', 'totally') - .08


def smoke(S, at_, high=3.4, wide=1.7):
    """Two thin threads of smoke off the top of his head: a picture of light standing upright behind him, drawn anew each frame."""
    n = 256
    im, put = S.picture("smoke", np.zeros((n * 2, n, 3), "f4"))
    v, u = np.mgrid[0:2 * n, 0:n]
    v, u = v / (2 * n - 1.0), u / (n - 1.0) - .5
    lift = smooth(v, 0, .06) * (1 - smooth(v, .55, 1.0))

    def draw(t):
        a = np.zeros_like(u)
        for k, (x0, s, w) in enumerate(((-.05, 1.0, .9), (.10, 1.27, .6), (.02, .81, .45))):
            c = x0 + (.02 + .16 * v ** 1.3) * np.sin(v * (9 + 2 * k) - t * 3.1 * s + k * 2.1) + .05 * v * np.sin(v * 21 - t * 5.0 * s + k)
            b = .016 + .085 * v ** 1.1
            a += w * np.exp(-np.abs((u - c) / b) ** 1.6) * (.35 + .65 * np.cos((u - c) / b * 2.2) ** 2) * (1 - .6 * v)
        put((a * lift)[..., None].astype("f4") * np.array([.40, .33, .32], "f4"))
    S.on_frame(draw)
    m = bpy.data.materials.new("smoke")
    m.use_nodes = True
    nt = m.node_tree
    nt.nodes.clear()
    tx, em, tr, ad, ou = [nt.nodes.new(k) for k in ("ShaderNodeTexImage", "ShaderNodeEmission", "ShaderNodeBsdfTransparent", "ShaderNodeAddShader", "ShaderNodeOutputMaterial")]
    tx.image, tx.extension = im, "CLIP"
    nt.links.new(tx.outputs[0], em.inputs[0])
    nt.links.new(tr.outputs[0], ad.inputs[0])
    nt.links.new(em.outputs[0], ad.inputs[1])
    nt.links.new(ad.outputs[0], ou.inputs[0])
    me = bpy.data.meshes.new("smoke")
    me.from_pydata([(-wide / 2, 0, 0), (wide / 2, 0, 0), (wide / 2, 0, high), (-wide / 2, 0, high)], [], [(0, 1, 2, 3)])
    uv = me.uv_layers.new()
    for i, c in enumerate([(0, 0), (1, 0), (1, 1), (0, 1)]):
        uv.data[i].uv = c
    o = S._obj(me, "smoke", tuple(at_), mat=m)
    o.visible_shadow = o.visible_glossy = o.visible_diffuse = False
    return o


def build(S):
    pose, _ = dark(S, singed=True, edge=.20, fear=lambda t: .3, jerk=lambda t: .95 - .05 * math.sin((t - START) * 2.2), bright=lambda t: 9.5)
    q = F + Vector((.92, 0, .42))
    smoke(S, F + Vector((1.15, .55, .95)))
    S.camera([(START, dict(eye=(q.x - .6, q.y - 11.4, q.z - .35), to=(q.x - .1, q.y, q.z + .36), lens=50, focus=(F.x + .9, F.y - .2, F.z), blur=.012)),
              (END, dict(eye=(q.x - .7, q.y - 9.9, q.z - .35), to=(q.x - .1, q.y, q.z + .26), lens=50))], hand=.2)
    return pose
