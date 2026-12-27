"""REAL: Carrington's own plate of 1859, on his desk. His two patches, A and B, catch fire."""
from stage import *

START, END = at('hook', 'them', edge='t1') + .10, at('sun', 'burst') - .10
MW, MH = 3000, 1887


def build(S):
    from PIL import Image, ImageDraw
    W, H = 3.0, 3.0 * MH / MW                                                     # the plate's picture, in decimetres
    S.center, S.size = Vector((0, 0, 0)), 2
    im = Image.open(S.project / "media/carrington-plate.jpg").convert("L")
    a = np.asarray(im, "f4") / 255
    a = a[14:-14, 14:-14]                                                          # without the scan's own frame
    # the two patches: what is white inside their outlines
    A = [(645, 443), (692, 468), (690, 520), (760, 567), (830, 622), (882, 640), (886, 682), (840, 707), (770, 697), (690, 657), (633, 597), (608, 530), (610, 470)]
    B = [(853, 250), (900, 226), (960, 238), (1012, 275), (1042, 330), (1052, 400), (1032, 470), (1016, 492), (974, 492), (968, 440), (980, 390), (960, 340), (920, 308), (863, 297)]
    g = Image.new("L", a.shape[::-1])
    for q in (A, B):
        ImageDraw.Draw(g).polygon([(1500 + x / 2, 950 + y / 2) for x, y in q], fill=255)
    mask = (np.asarray(g, "f4") / 255) * np.clip((a - .35) / .4, 0, 1)
    from PIL import ImageFilter
    b = lambda m, r: np.asarray(Image.fromarray((m * 255).astype("u1")).filter(ImageFilter.GaussianBlur(r)), "f4") / 255
    m1, m2, m3 = b(mask, 2), b(mask, 14), b(mask, 70)
    h, w = a.shape
    y, x = np.mgrid[0:h, 0:w]
    n = lambda s, k: np.asarray(Image.fromarray((np.random.RandomState(s).uniform(0, 255, (h // k + 2, w // k + 2))).astype("u1")).resize((w, h), Image.BICUBIC), "f4") / 255
    paper = np.array([.62, .50, .335]) * (1 - .10 * n(1, 160) - .07 * n(2, 40) - .05 * n(3, 5))[..., None]
    fox = np.clip(n(4, 60) * n(5, 23) * 3.4 - 1.75, 0, 1)[..., None]
    paper = paper * (1 - fox * np.array([.18, .30, .42]))
    ink = np.clip((a - .06) / .84, 0, 1)[..., None]
    page = paper * ink + np.array([.022, .017, .014]) * (1 - ink)
    pic, _ = S.picture("plate", page[::-1].astype("f4"))
    rag = 1.1 * (n(7, 9) - .5) + .8 * (n(8, 22) - .5) + .5 * (n(9, 4) - .5)
    heat = np.clip(b(mask, 7) * 1.35 + rag * np.clip(b(mask, 16) * 3, 0, 1) * .75 - .12, 0, 1.3)
    hot = np.stack([heat ** 1.1, .66 * heat ** 1.6, .20 * heat ** 3.6], -1)
    fire, _ = S.picture("fire", (hot + m2[..., None] * np.array([1.0, .50, .13]) * .05 + m3[..., None] * np.array([1.0, .46, .12]) * .07)[::-1].astype("f4"))
    mat = bpy.data.materials.new("page")
    mat.use_nodes = True
    nt = mat.node_tree
    p = next(q for q in nt.nodes if q.type == "BSDF_PRINCIPLED")
    p.inputs["Roughness"].default_value = .72
    p.inputs["Specular IOR Level"].default_value = .25
    t1, t2 = nt.nodes.new("ShaderNodeTexImage"), nt.nodes.new("ShaderNodeTexImage")
    t1.image, t2.image = pic, fire
    t1.extension = t2.extension = "EXTEND"
    nt.links.new(t1.outputs[0], p.inputs["Base Color"])
    nt.links.new(t2.outputs[0], p.inputs["Emission Color"])
    glow = p.inputs["Emission Strength"]
    nz, bp = nt.nodes.new("ShaderNodeTexNoise"), nt.nodes.new("ShaderNodeBump")
    nz.inputs["Scale"].default_value, nz.inputs["Detail"].default_value = 60, 6
    bp.inputs["Strength"].default_value, bp.inputs["Distance"].default_value = .35, .004
    nt.links.new(nz.outputs[0], bp.inputs["Height"])
    nt.links.new(bp.outputs[0], p.inputs["Normal"])
    k = 70
    u, v = np.meshgrid(np.linspace(-.5, .5, k), np.linspace(-.5, .5, k))
    z = .020 * np.cos(u * 5 + 1) * (np.abs(v) * 2) ** 2 + .035 * np.clip(np.hypot(u - .5, v + .5) < .25, 0, 1) * (1 - np.hypot(u - .5, v + .5) / .25) ** 2 + .012
    me = bpy.data.meshes.new("page")
    i = np.arange(k * k).reshape(k, k)
    me.from_pydata(np.stack([u * W, v * H, z], -1).reshape(-1, 3).tolist(), [], np.stack([i[:-1, :-1], i[:-1, 1:], i[1:, 1:], i[1:, :-1]], -1).reshape(-1, 4).tolist())
    uv = me.uv_layers.new()
    idx = np.array([l.vertex_index for l in me.loops])
    uv.data.foreach_set("uv", np.stack([u.ravel()[idx] + .5, v.ravel()[idx] + .5], 1).astype("f4").ravel())
    for q in me.polygons:
        q.use_smooth = True
    S._obj(me, "page", mat=mat)
    S.box((9, 7, .2), (0, 0, -.11), S.mat("wood", "#3a1f12", .35), name="desk")
    # a draughtsman's pencil, straight, six-sided, sharpened, lying across the margin
    a_, tip_ = -.20, Vector((-.62, 1.16, .034))
    pen = S.empty(tuple(tip_), "pencil")
    pen.rotation_euler = (0, 0, a_)
    hexa = [(.030 * math.cos(TAU * i / 6 + .2), .030 * math.sin(TAU * i / 6 + .2)) for i in range(6)]
    S.prism(hexa, 1.42, at=(.17 + .71, 0, 0), mat=S.mat("paint", "#5a1f16", .32, wear=.5), axis="x", bevel=.003, parent=pen, name="barrel")
    S.lathe([(0, 0), (.0055, .016), (.0085, .045), (.0290, .172), (0, .172)], axis="x", mat=S.mat("wood", "#c99a62", .7), seg=36, parent=pen, name="cone")
    S.lathe([(0, -.001), (.0058, .016), (.0092, .046), (0, .046)], axis="x", mat=S.mat("matte", "#1b1b1e", .35, wear=0), seg=24, parent=pen, name="lead")
    # window light, low, and what the fire throws
    day = [S.light((-2.6, 2.2, 2.0), to=(0, 0, 0), color="#ffd9a8", power=1.5, size=.7), S.light((3.0, -2.0, 2.6), to=(0, 0, 0), color="#7f9cd0", power=.35, size=2.5)]
    full = [l.data.energy for l in day]
    c = np.argwhere(mask > .5).mean(0)
    P = Vector(((c[1] / w - .5) * W, (.5 - c[0] / h) * H, .03))
    lamp = S.light((P.x, P.y, .16), kind="point", color="#ffb45c", power=1.0, size=.03, name="spark")
    lamp.visible_glossy = False
    two, fi = at('sun', 'two'), at('sun', 'white')
    S.anchor("A", offset=(P.x, P.y, .03))
    S.camera([(START, dict(eye=(P.x - .55, P.y - 1.75, 2.15), to=(P.x - .20, P.y + .10, 0), lens=38, focus=(P.x, P.y, 0), blur=.012)),
              (two, dict(eye=(P.x - .28, P.y - 1.05, 1.22), to=(P.x - .06, P.y + .04, 0), blur=.012)),
              (END, dict(eye=(P.x - .02, P.y - .18, .62), to=(P.x, P.y, 0), lens=42, blur=.008))], hand=.12, near=.02)
    S.bloom, S.halation = .45, .10

    def pose(t):
        a = ease_(t, two - .05, fi + .1)
        f = a * (1 + .10 * math.sin(t * 31) * a) + 2.6 * ease_(t, fi, END) ** 2
        glow.default_value = 7 * f + 9 * f * ease_(t, fi, END)
        lamp.data.energy = 1.1 * f
        for l, e in zip(day, full):
            l.data.energy = e * (1 - .80 * ease_(t, two - .1, fi + .15))
    S.track(glow)
    for l in day:
        S.track(l.data, "energy")
    S.track(lamp.data, "energy")
    return pose


def ease_(t, a, b):
    u = clamp((t - a) / (b - a))
    return u * u * (3 - 2 * u)
