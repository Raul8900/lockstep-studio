"""What the black film is seen against: the same evening, gone dark, from low down; and the last of its light in the film."""
from _bubble import *

LAST = dict(eye=(-.12, -4.55, -.62), to=(0, 0, .10), lens=50)              # where the black has won, and the pop begins
LEVEL, INK, BAND = -.18, .85, .13
NIGHT = .15


def inked(d, t, k=1.0):
    """The black's edge, turning over slowly: the same in both shots that show it."""
    d['ink'].default_value, d['band'].default_value, d['churn'].default_value = INK * k, BAND, .11 * t


def soft(S):
    """The evening with its trees melted away: a film close to mirrors them as torn edges."""
    p = S.project / "out/cg/_places/evening-soft.exr"
    if not p.exists():
        im = bpy.data.images.load(evening(S)[1])
        w, h = im.size
        a = np.empty(w * h * 4, "f4")
        im.pixels.foreach_get(a)
        k = w // 1024
        a = a.reshape(h, w, 4)[:h // k * k, :w // k * k, :3].reshape(h // k, k, w // k, k, 3).mean((1, 3))
        h, w = a.shape[:2]
        fy, fx = np.fft.fftfreq(2 * h)[:, None], np.fft.rfftfreq(w)[None]
        a = np.concatenate([a, a[::-1]])                                     # mirrored over the poles, so it wraps
        g = np.exp(-2 * (pi * 15) ** 2 * (fx ** 2 + (.8 * fy) ** 2))
        a = np.stack([np.fft.irfft2(np.fft.rfft2(a[..., c]) * g, s=a.shape[:2]) for c in range(3)], -1)[:h]
        out = bpy.data.images.new("evening-soft", w, h, float_buffer=True)
        out.pixels.foreach_set(np.concatenate([np.maximum(a, 0), np.ones((h, w, 1))], -1).astype("f4").ravel())
        out.filepath_raw, out.file_format = str(p), "OPEN_EXR"
        out.save()
    return ("sky", str(p), 1.0, DUSK)


def nightfall(S, dim, there, flies=26):
    """The field under stars. dim: how much of the dusk is left; there: how much of the stars, both functions of t."""
    dusk(S, dim=dim, flies=flies)
    g = np.random.RandomState(21)
    n, r = 2600, 260.0
    P = g.randn(n, 3)
    P *= r / np.linalg.norm(P, axis=1, keepdims=True)
    P[:, 1], P[:, 2] = np.abs(P[:, 1]), np.abs(P[:, 2])
    low = np.clip((P[:, 2] / r - .05) / .30, 0, 1)                           # lost in the glow near the horizon
    R = r * .00046 * g.pareto(2.2, n).clip(.25, 2.6) * low
    m = S.mat("glow", "#dfe6ff", **{"Emission Strength": 6.0})
    m["no_haze"] = True
    S.points(lambda t: (P, R), n, m, name="stars")
    k = fading(S, m)
    S.on_frame(lambda t: setattr(k, "default_value", float(there(t))))
    return k
