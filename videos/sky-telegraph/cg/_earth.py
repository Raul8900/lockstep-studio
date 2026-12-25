"""The Earth from space, worked out by earth.cpp, and its magnetic field as lines of light."""
import numpy as np

from light.light import Light
from light.lines import strokes
from stage import *

KEEP = "out/cg/_light"
POLE = None


def ll(lat, lon, r=1.0):
    """A place on the Earth, as a point in space."""
    a, b = np.radians(lat), np.radians(lon)
    return r * np.array([np.cos(a) * np.cos(b), np.cos(a) * np.sin(b), np.sin(a)])


POLE = ll(78.6, -66)
BOSTON, PORTLAND, QUEBEC = (42.36, -71.06), (43.66, -70.26), (46.81, -71.21)
REGION = ((-80 + 180) / 360, (-60 + 180) / 360, (36 + 90) / 180, (51 + 90) / 180)


def _lin(p, size=None, crop=None):
    from PIL import Image
    Image.MAX_IMAGE_PIXELS = None
    im = Image.open(p).convert("RGB")
    if size:
        im = im.resize(size, Image.LANCZOS)
    a = np.asarray(im, "f4") / 255
    return np.where(a <= .04045, a / 12.92, ((a + .055) / 1.055) ** 2.4).astype("f4")[::-1]


def maps(project):
    """Day (a real day's weather, with the Blue Marble where the satellite saw nothing), night, New England: made once."""
    d = project / "out/cg/_maps"
    d.mkdir(parents=True, exist_ok=True)
    m = project / "media"
    if not (d / "day.npy").exists():
        w, b = _lin(m / "earth-weather.jpg", (6144, 3072)), _lin(m / "earth-blue.jpg", (6144, 3072))
        k = np.clip((w.max(-1, keepdims=True) - .0015) / .004, 0, 1)
        lat = np.linspace(-90, 90, 3072)[:, None, None]
        k = np.where(lat < -60, k * np.clip((lat + 74) / 6, 0, 1), 1)
        glare = np.clip((38 - np.abs(lat - 8)) / 12, 0, 1) * np.clip((w.min(-1, keepdims=True) - .03) / .05, 0, 1) * np.clip((.30 - w.max(-1, keepdims=True)) / .12, 0, 1)
        k = k * (1 - .75 * glare * (b[..., 2:] > b[..., :1] * 1.3))                    # the satellite's own strips of sun glint
        np.save(d / "day.npy", (w * k + b * (1 - k)).astype("f4"))
    if not (d / "night.npy").exists():
        np.save(d / "night.npy", _lin(m / "earth-night.jpg", (6750, 3375))[..., :1])
    if not (d / "ne.npy").exists():
        np.save(d / "ne.npy", _lin(m / "new-england.jpg"))
    if not (d / "day-far.npy").exists():                                            # for an Earth a few hundred pixels wide
        a = np.load(d / "day.npy", mmap_mode="r")
        np.save(d / "day-far.npy", np.asarray(a).reshape(512, 6, 1024, 6, 3).mean((1, 3)).astype("f4"))
    return {n: np.load(d / f"{n}.npy", mmap_mode="r") for n in ("day", "night", "ne", "day-far")}


class Earth:
    def __init__(self, project):
        self.keep = project / KEEP
        self.L = Light(project / "cg/earth.cpp", self.keep)
        self.maps = maps(project)

    def __call__(self, w, h, cam, sun=(1, 0, 0), t=0.0, city=0.0, fail=(1, 0, 0), spread=0.0, aurora=0.0, colat=.42, red=.5, front=99.0, plasma=0.0,
                 stand=5.0, stars=.5, expo=1.0, moon=1.0, close=False, rays=1.0, ground=1.0, aa=1, lines=(), fray=1.0, wide=1.0, far=False, round_=.008, ragged=1.0, wall=0.0, wind=None, clear=1.0):
        s = np.asarray(sun, float)
        s = s / np.linalg.norm(s)
        u = [cam, s, t, city, np.asarray(fail, float), spread, aurora, colat, red, ground, front, plasma, stand, stars, expo, moon, REGION if close else (0, 0, 0, 0), rays, fray, wide, round_, ragged, wall, s if wind is None else np.asarray(wind, float) / np.linalg.norm(wind)]
        a = self.L(w, h, u, [self.maps["day-far" if far else "day"], self.maps["night"], self.maps["ne"]], aa=aa)
        if len(lines) and clear < 1:                                                # over the Earth's own face the lines are faint, so it stays blue
            e = np.asarray(cam, float)[:3]
            D = np.linalg.norm(e)
            dim = lambda P: clear + (1 - clear) * np.clip(((1 - ((P - e) @ (-e / D)) / np.linalg.norm(P - e, axis=1)) * 2 * D * D - 1) / .5, 0, 1)
            lines = [(P, wd, np.broadcast_to(np.asarray(co, float), (len(P), 3)) * dim(np.asarray(P, float))[:, None]) for P, wd, co in lines]
        if len(lines):
            strokes(a, cam, lines, self.keep, ball=((0, 0, 0), 1.0))
        return a


# ---- the field
def _rot(n):
    z = np.asarray(n) / np.linalg.norm(n)
    x = np.cross([0, 1, 0], z)
    x /= np.linalg.norm(x)
    return np.stack([x, np.cross(z, x), z], 1)


def field(sun, t=0.0, stand=6.0, ring=0.0, phase=0.0, shells=(1.7, 2.4, 3.4, 4.8, 7.0, 10.5), around=20, n=320, bright=1.0, wide=.010, hot=0.0, flow=.5):
    """The lines of force: a magnet's, pressed in on the Sun's side to `stand` Earth radii and drawn out behind.
    ring: how hard they shake; phase: where the shaking has got to; hot: 0 cool blue-white .. 1 struck, gold and rose."""
    s = np.asarray(sun, float)
    s /= np.linalg.norm(s)
    R = _rot(POLE)
    out = []
    for i, L in enumerate(shells):
        th0 = np.arcsin(np.sqrt(1 / L))
        th = np.linspace(th0, np.pi - th0, n)
        for j in range(around):
            ph = TAU * (j + .5 * (i % 2)) / around
            r = L * np.sin(th) ** 2
            P = np.stack([r * np.sin(th) * np.cos(ph), r * np.sin(th) * np.sin(ph), r * np.cos(th)], 1) @ R.T
            q = P @ s
            far = np.clip((r - 1) / 2.2, 0, 1)
            side = P - q[:, None] * s
            day = np.maximum(q, 0)
            q2 = np.where(q > 0, stand * (1 - np.exp(-day / stand)) * (1 - .10 * far), q * (1 + .22 * np.maximum(-q, 0)))
            pinch = 1 / (1 + .045 * np.maximum(-q, 0) ** 1.3)                       # the tail draws together
            blow = 1 + .30 * far * np.clip(day / stand, 0, 1)                      # squeezed lines bulge sideways
            P2 = q2[:, None] * s + side * (pinch * blow)[:, None]
            if ring:                                                               # the blow travels out from the nose, down every line
                d = np.linalg.norm(P2 - s * stand, axis=1)
                gone = np.clip((phase - d) / 2.5, 0, 1)
                a = ring * far * (.05 + .045 * np.minimum(r, 9)) * gone * np.exp(-.045 * np.maximum(phase - d, 0))
                P2 = P2 + P2 / np.linalg.norm(P2, axis=1, keepdims=True) * (a * np.sin(d * 1.25 - phase * 1.25))[:, None]
                P2 = P2 + np.cross(s, side) / (1 + np.linalg.norm(side, axis=1, keepdims=True)) * (.8 * a * np.sin(d * .9 - phase * 1.1 + ph * 3))[:, None]
            r2 = np.linalg.norm(P2, axis=1)
            glow = (.30 + .70 * np.exp(-(r2 - 1) / 2.6)) * np.clip((r2 - 1.0) / .03, 0, 1) * np.exp(-np.maximum(-q2 - 4, 0) / 3.2) * np.clip((15 - r2) / 5, 0, 1)
            run = .75 + .55 * np.sin(r2 * 2.2 - t * 5 * flow + i * 1.7 + j * 2.4) ** 6
            f = clamp(hot) * np.clip(1.25 - np.linalg.norm(P2 - s * stand, axis=1) / 16, 0, 1)[:, None]
            cool, warm = np.array([.18, .48, 1.0]), np.array([2.2, 1.15, .45])
            col = (cool * (1 - f) + warm * f) * (glow * run * bright / (1 + .10 * i))[:, None]
            out.append((P2, wide * (1 + .10 * r2), col))
    return out
