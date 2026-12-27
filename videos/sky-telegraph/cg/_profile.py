"""A telegraph man of 1859 in profile, as the paper cutters of his day drew them, given a little depth so light can edge him."""
from stage import *

# x forward, y up; chin to crown = 1
HEAD = [(-.33, -.30), (-.335, -.16), (-.345, -.04), (-.40, .03), (-.455, .07), (-.50, .14), (-.535, .24), (-.565, .36), (-.575, .50), (-.555, .64), (-.52, .77), (-.45, .89), (-.34, .985), (-.20, 1.05), (-.04, 1.085), (.11, 1.085),
        (.24, 1.055), (.33, 1.00), (.385, .93), (.375, .87), (.36, .82), (.385, .755), (.405, .69), (.413, .625), (.430, .585), (.432, .555), (.405, .525), (.392, .498), (.408, .470), (.440, .420), (.478, .370),
        (.512, .333), (.522, .308), (.508, .288), (.470, .276), (.432, .270), (.436, .245), (.462, .222), (.466, .200), (.440, .184), (.446, .165), (.452, .145), (.430, .124), (.412, .105),
        (.440, .085), (.490, .055), (.525, .005), (.535, -.06), (.510, -.13), (.455, -.19), (.375, -.225), (.29, -.215), (.21, -.17), (.145, -.14), (.105, -.165), (.095, -.21)]
BODY = [(.12, -.235), (.165, -.27), (.13, -.31), (.20, -.345), (.255, -.45), (.33, -.62), (.40, -.85), (.42, -1.15), (.36, -1.5), (.36, -2.4), (-.95, -2.4), (-.98, -1.7), (-.96, -1.25), (-.90, -.90), (-.78, -.64), (-.60, -.46), (-.43, -.375), (-.355, -.33), (-.36, -.24)]


def spline(P, n=10):
    P = np.asarray(P, float)
    k = len(P)
    out = []
    for i in range(k):
        a, b, c, d = P[i - 1], P[i], P[(i + 1) % k], P[(i + 2) % k]
        for u in np.linspace(0, 1, n, endpoint=False):
            out.append(.5 * (2 * b + (c - a) * u + (2 * a - 5 * b + 4 * c - d) * u ** 2 + (3 * b - a - 3 * c + d) * u ** 3))
    return np.array(out)


def turned(P, a, about):
    P = np.asarray(P, float) - about
    c, s = math.cos(a), math.sin(a)
    return P @ np.array([[c, s], [-s, c]]) + about


def outline(nod=-.24, lean=-.13):
    h = turned(HEAD, nod, np.array([-.12, -.10]))
    b = np.array(BODY, float)
    b[:, 1] += .075 * np.clip((-b[:, 1] - .27) / .10, 0, 1)                          # shoulders up to the neck, as a man's are who leans on his hand
    p = np.concatenate([h, b])
    return spline(turned(p, lean, np.array([-.3, -2.4])), 6)


def placed(p, nod=-.24, lean=-.13):
    """Points of the head, moved as the outline is."""
    return turned(turned(p, nod, np.array([-.12, -.10])), lean, np.array([-.3, -2.4]))


def oval(x, y, rx, ry, a=0.0):
    t = np.linspace(0, TAU, 28, endpoint=False)
    u, v = rx * np.cos(t), ry * np.sin(t)
    return np.stack([x + u * math.cos(a) - v * math.sin(a), y + u * math.sin(a) + v * math.cos(a)], 1)


HAIR, SKIN = (.028, .016, .010), (.34, .17, .10)
# what is where on the head: polygon, colour, how far it stands out, how soft its edge
FACE = [([(-.9, 1.3), (.9, 1.3), (.9, -.10), (.35, -.40), (-.9, -.18)], HAIR, 0, 1),
        ([(-.62, .17), (-.36, .20), (-.16, .27), (-.02, .20), (.02, -.45), (-.62, -.45)], (.26, .125, .075), -.03, 2),
        ([(.33, .87), (.70, .87), (.70, .125), (.41, .118), (.31, .165), (.21, .235), (.145, .33), (.115, .46), (.14, .58), (.20, .67), (.25, .78)], SKIN, 0, 3),
        (oval(.02, .43, .062, .108, .18), SKIN, .055, 2), (oval(.030, .435, .030, .066, .18), (.13, .055, .035), -.03, 2),
        (oval(.345, .505, .034, .013, -.1), (.015, .010, .010), -.012, 1), ([(.27, .575), (.36, .605), (.42, .585), (.42, .570), (.35, .582), (.27, .555)], HAIR, .012, 1),
        ([(.40, .176), (.50, .182), (.50, .172), (.40, .168)], (.10, .035, .028), -.006, 1),
        ([(-.42, -.36), (-.38, -.13), (-.14, -.25), (.09, -.19), (.16, -.33), (-.05, -.46)], (.62, .58, .50), .035, 2)]


def relief(S, P, scale, at_, mat, depth=.55, n=520, name="figure", paint=()):
    """The outline filled and swollen like a cushion, facing -y (and flat behind)."""
    from PIL import Image, ImageDraw, ImageFilter
    P = np.asarray(P)
    lo, hi = P.min(0) - .03, P.max(0) + .03
    w = n
    h = int(n * (hi[1] - lo[1]) / (hi[0] - lo[0]))
    im = Image.new("L", (w * 2, h * 2))
    ImageDraw.Draw(im).polygon([((x - lo[0]) / (hi[0] - lo[0]) * w * 2, (y - lo[1]) / (hi[1] - lo[1]) * h * 2) for x, y in P], fill=255)
    m = np.asarray(im.resize((w, h), Image.LANCZOS), "f4") / 255
    z = np.zeros_like(m)
    for r, k in ((2, .10), (5, .16), (11, .22), (22, .26), (44, .26)):             # soft shoulders at every size
        b = np.asarray(Image.fromarray((m * 255).astype("u1")).filter(ImageFilter.GaussianBlur(r)), "f4") / 255
        z += k * np.clip(b * 2 - 1, 0, 1) ** .55
    tint = np.broadcast_to(np.array([.016, .013, .013]), m.shape + (3,)).astype("f4").copy()
    for poly, col, lift, soft in paint:
        g = Image.new("L", (w * 2, h * 2))
        ImageDraw.Draw(g).polygon([((x - lo[0]) / (hi[0] - lo[0]) * w * 2, (y - lo[1]) / (hi[1] - lo[1]) * h * 2) for x, y in poly], fill=255)
        k = (np.asarray(g.filter(ImageFilter.GaussianBlur(soft * 2)).resize((w, h), Image.LANCZOS), "f4") / 255)
        z += lift / depth * k
        tint = tint * (1 - k[..., None]) + np.array(col, "f4") * k[..., None]
    if paint:                                                                      # hair and wool: fine lines, and what they stand out by
        dark = (tint.max(-1) < .05)
        r = np.random.RandomState(4)
        s = np.asarray(Image.fromarray(r.uniform(0, 255, (h // 14 + 2, w // 2 + 2)).astype("u1")).resize((w, h), Image.BICUBIC), "f4") / 255
        z += dark * (s - .5) * .014
        tint *= np.where(dark, .7 + .8 * s, 1)[..., None]
    inside = m > .5
    y, x = np.mgrid[0:h, 0:w]
    X, Z = (lo[0] + (x + .5) / w * (hi[0] - lo[0])) * scale, (lo[1] + (y + .5) / h * (hi[1] - lo[1])) * scale
    idx = -np.ones((h, w), int)
    idx[inside] = np.arange(inside.sum())
    V = np.stack([X[inside], -z[inside] * depth * scale, Z[inside]], 1)
    q = np.stack([idx[:-1, :-1], idx[:-1, 1:], idx[1:, 1:], idx[1:, :-1]], -1).reshape(-1, 4)
    q = q[(q >= 0).all(1)]
    me = bpy.data.meshes.new(name)
    me.from_pydata(V.tolist(), [], q.tolist())
    for f in me.polygons:
        f.use_smooth = True
    if paint:
        at = me.attributes.new("tint", "FLOAT_COLOR", "POINT")
        at.data.foreach_set("color", np.concatenate([tint[inside], np.ones((int(inside.sum()), 1))], 1).astype("f4").ravel())
        mat = mat.copy()
        nt = mat.node_tree
        a = nt.nodes.new("ShaderNodeAttribute")
        a.attribute_name = "tint"
        nt.links.new(a.outputs["Color"], next(q for q in nt.nodes if q.type == "BSDF_PRINCIPLED").inputs["Base Color"])
    return S._obj(me, name, at_, mat=mat)
