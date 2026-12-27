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
    if not (d / "ne-sea.npy").exists():                                             # the satellite's open sea comes in squares: smoothed, coasts and clouds as they are
        a = _lin(m / "new-england.jpg")
        from PIL import Image
        soft = lambda x, k=32: np.asarray(Image.fromarray(x.astype("f4")).resize((a.shape[1] // k, a.shape[0] // k), Image.BOX).resize((a.shape[1], a.shape[0]), Image.BICUBIC))
        sea = ((a[..., 2] > a[..., 0] * 1.25) & (a.max(-1) < .075)).astype("f4")
        w = soft(sea)
        k = (np.clip((w - .80) / .17, 0, 1) * sea)[..., None]
        s = np.stack([soft(a[..., i] * sea) / np.maximum(w, .05) for i in range(3)], -1)
        np.save(d / "ne-sea.npy", (a * (1 - k) + s * k).astype("f4"))
    if not (d / "day-far.npy").exists():                                            # for an Earth a few hundred pixels wide
        a = np.load(d / "day.npy", mmap_mode="r")
        np.save(d / "day-far.npy", np.asarray(a).reshape(512, 6, 1024, 6, 3).mean((1, 3)).astype("f4"))
    return {n: np.load(d / f"{n}.npy", mmap_mode="r") for n in ("day", "night", "ne-sea", "day-far")}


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
        a = self.L(w, h, u, [self.maps["day-far" if far else "day"], self.maps["night"], self.maps["ne-sea"]], aa=aa)
        if len(lines) and clear < 1:                                                # over the Earth's own face the lines are faint, so it stays blue
            e = np.asarray(cam, float)[:3]
            D = np.linalg.norm(e)
            dim = lambda P: clear + (1 - clear) * np.clip(((1 - ((P - e) @ (-e / D)) / np.linalg.norm(P - e, axis=1)) * 2 * D * D - 1) / .5, 0, 1)
            lines = [(P, wd, np.broadcast_to(np.asarray(co, float), (len(P), 3)) * dim(np.asarray(P, float))[:, None]) for P, wd, co in lines]
        if len(lines):
            strokes(a, cam, lines, self.keep, ball=((0, 0, 0), 1.0))
        return a


# ---- the field
def ll_sun(month_day_declination, ut):
    """Where the Sun stands overhead: its declination that day, and the hour (UT)."""
    return ll(month_day_declination, (12 - ut) * 15)


STORM = ll_sun(7.9, 4.8)                                                            # 2 September 1859, as the cloud arrived (17.6 hours after Carrington's 11.18): overhead in Asia
TALK = ll_sun(7.7, 14.2)                                                            # the same day, a little after nine in the morning in Boston


def pull(X, s, stand, tail=1.0):
    """The magnetic field at X (Earth radii): the Earth's own magnet, tipped as it is; the second magnet beyond the Sun's side that the
    solar wind's push amounts to (Chapman and Ferraro's image, 28 times as strong, at four times the stand-off); the current sheet of the tail."""
    def magnet(R, m):
        r2 = (R * R).sum(1, keepdims=True)
        r = np.sqrt(r2)
        return (3 * (R @ m)[:, None] * R / r2 - m) / (r2 * r)
    m = -POLE
    z = POLE - (POLE @ s) * s
    z /= np.linalg.norm(z)
    B = magnet(X, m) + 28 * magnet(X - 4 * stand * s, m - 2 * (m @ s) * s)
    x, h = X @ s, X @ z
    sheet = .0035 * tail * (6 / stand) ** 1.6 * np.tanh(h / 1.1) * .5 * (1 - np.tanh((x + .75 * stand) / (.45 * stand)))
    return B + sheet[:, None] * s


def trace(foot, s, stand, way, n=210, far=17.0):
    """Lines of force followed from their feet, all at once -> points (n, lines, 3), how many of them count."""
    X = foot.copy()
    out, live, count = [X.copy()], np.ones(len(X), bool), np.ones(len(X), int)
    for _ in range(n - 1):
        r = np.linalg.norm(X, axis=1, keepdims=True)
        h = way * (.030 + .050 * (r - 1) / (1 + .05 * r))
        d = pull(X, s, stand)
        d /= np.linalg.norm(d, axis=1, keepdims=True)
        M = pull(X + d * h * .5, s, stand)
        M /= np.linalg.norm(M, axis=1, keepdims=True)
        X = np.where(live[:, None], X + M * h, X)
        r = np.linalg.norm(X, axis=1)
        count += live
        x = X @ s
        inside = x - 1.12 * stand + ((X * X).sum(1) - x * x) * (.26 / stand) < 0         # the solar wind's side of the boundary is not the Earth's field (earth.cpp's bow)
        live = live & (r > .995) & (r < far) & inside
        out.append(X.copy())
        if not live.any():
            break
    return np.array(out), count


FEET = ((50, 1.0), (42, 1.0), (36, 1.0), (31, 1.0), (27, .95), (23, .95), (18, .9), (13, .8))              # degrees from the magnetic pole, how bright


def field(sun, t=0.0, stand=8.0, ring=0.0, phase=0.0, around=16, bright=1.0, wide=.010, hot=0.0, flow=.5, feet=FEET):
    """The lines of force round the Earth, squeezed on the Sun's side to `stand` Earth radii and drawn out into a tail behind.
    ring: how hard they shake; phase: where the shaking has got to; hot: 0 cool blue-white .. 1 struck, gold and rose."""
    s = np.asarray(sun, float)
    s = s / np.linalg.norm(s)
    z = POLE
    a = np.cross(s, z)
    a /= np.linalg.norm(a)
    b = np.cross(z, a)
    out = []
    for hemi in (1, -1):
        F, tag = [], []
        for i, (deg, k) in enumerate(feet):
            if hemi < 0 and deg > 25:                                               # closed: already drawn from the north
                continue
            for j in range(around):
                th, ph = math.radians(deg), TAU * (j + .5 * (i % 2)) / around
                F.append(1.002 * (hemi * z * math.cos(th) + (a * math.cos(ph) + b * math.sin(ph)) * math.sin(th)))
                tag.append((i, j, k))
        way = -1 if hemi > 0 else 1                                                 # out of the south, into the north
        P, count = trace(np.array(F), s, stand, way)
        for (i, j, k), c, q in zip(tag, count, np.swapaxes(P, 0, 1)):
            q = q[:c]
            if c < 8:
                continue
            r = np.linalg.norm(q, axis=1)
            shut = r[-1] < 1.05
            if hemi < 0 and shut:
                continue
            u = np.linspace(0, 1, c)
            if ring:                                                               # the blow goes through them all, from the Sun's side back; the far parts swing widest
                d = np.linalg.norm(q - s * stand, axis=1)
                gone = np.clip((phase - d) / 2.5, 0, 1)
                w = ring * gone * np.exp(-.04 * np.maximum(phase - d, 0)) * np.clip((r - 1) / 2.5, 0, 1) * (.05 + .04 * np.minimum(r, 9))
                tan = np.gradient(q, axis=0)
                tan /= np.linalg.norm(tan, axis=1, keepdims=True) + 1e-9
                n1 = np.cross(tan, q / r[:, None])
                n1 /= np.linalg.norm(n1, axis=1, keepdims=True) + 1e-3
                q = q + n1 * (w * np.sin(d * 1.1 - phase * 1.2 + j * 2.4))[:, None] + s * (w * .7 * np.sin(d * .8 - phase * 1.0))[:, None]
                r = np.linalg.norm(q, axis=1)
            glow = k * (.26 + .74 * np.exp(-(r - 1) / 3.0)) * np.clip((r - 1.0) / .03, 0, 1) * np.clip((16 - r) / 6, 0, 1)
            if not shut:
                glow = glow * np.clip((1 - u) / .35, 0, 1)
            run = .80 + .45 * np.sin(r * 2.0 - t * 5 * flow + i * 1.7 + j * 2.4) ** 6
            f = clamp(hot) * np.clip(1.25 - np.linalg.norm(q - s * stand, axis=1) / 15, 0, 1)[:, None]
            col = (np.array([.18, .48, 1.0]) * (1 - f) + np.array([2.2, 1.15, .45]) * f) * (glow * run * bright)[:, None]
            out.append((q, wide * (1 + .10 * r), col))
    return out


# ---- the storm's stage: the Sun's side up in the picture, the Earth's north to the left, as they stood that night
SIDE = ll(10, 28) - (ll(10, 28) @ STORM) * STORM                                    # the camera looks from above Africa, where it was dawn
SIDE /= np.linalg.norm(SIDE)
NORTH = np.cross(STORM, SIDE)
NORTH *= np.sign(NORTH @ POLE)
UP = STORM * math.cos(.30) + NORTH * math.sin(.30)


def stage(x, away, north):
    """A place on the storm's stage, in Earth radii: towards the Sun, towards the camera, north."""
    return STORM * x + SIDE * away + NORTH * north
