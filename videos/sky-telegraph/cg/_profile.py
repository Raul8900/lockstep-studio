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
    p = np.concatenate([h, BODY])
    return spline(turned(p, lean, np.array([-.3, -2.4])), 6)


def relief(S, P, scale, at_, mat, depth=.55, n=520, name="figure"):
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
    return S._obj(me, name, at_, mat=mat)
