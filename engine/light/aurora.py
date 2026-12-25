"""The map of an aurora: where its curtains stand, seen from above, km by km (aurora.cpp turns it into light).

A curtain is a line drawn on the ground plan, sheared into folds that travel along it. Its light is spread evenly
along the line before it is folded, so a fold is bright where the sheet turns edge on, as in the sky.
"""
from pathlib import Path

import numpy as np

HERE = Path(__file__).resolve().parent


def _waves(seed, n, lo, hi):
    r = np.random.RandomState(seed)
    k = np.exp(r.uniform(np.log(lo), np.log(hi), n))
    return k, r.uniform(0, 2 * np.pi, (n, 4)), r.uniform(.6, 1.4, n)


def _smooth(s, t, seed, lo, hi, n=7, speed=.5, tilt=.8):
    """A smooth wandering value about -1..1 at places s along a line, at time t."""
    k, ph, a = _waves(seed, n, lo, hi)
    a = a / k ** tilt
    return (a[:, None] * np.sin(k[:, None] * s[None] + ph[:, :1] + speed * np.sign(ph[:, 2:3] - np.pi) * a[:, None] ** .2 * k[:, None] ** .5 * t)).sum(0) / np.sqrt((a ** 2).sum() / 2) / 1.6


class Curtains:
    """lines: a list of dict(at=[(x, y), ...] km (a camera looks along +y), light=1, red=1, hem=1, fold=km, tight=1, width=km,
    rays=0..1 how streaked, seed). half: half the map's side, km. n: its pixels."""
    def __init__(self, lines, half=600.0, n=1536, points=9000):
        self.lines, self.half, self.n = lines, float(half), n
        self.s = np.linspace(0, 1, points)

    def map(self, t):
        n, half, s = self.n, self.half, self.s
        out = np.zeros((n, n, 3), "f4")
        for q in self.lines:
            P = np.asarray(q["at"], float)
            u = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))])
            km, u = u[-1], u / u[-1]
            c = [np.polyfit(u, P[:, i], min(len(P) - 1, 5)) for i in (0, 1)]
            x, y = np.polyval(c[0], s), np.polyval(c[1], s)
            sd, fold, tight = q.get("seed", 1), q.get("fold", 40.0), q.get("tight", 1.0)
            sp = q.get("speed", 1.0)
            L = s * km / 100                                                     # hundreds of km along it
            big = _smooth(L, t, sd, .5, 1.6, speed=.10 * sp)
            mid, mid2 = (_smooth(L, t, sd + i, 2.2 * tight, 6 * tight, speed=.45 * sp) for i in (1, 2))
            curl, curl2 = (_smooth(L, t, sd + i, 7 * tight, 17 * tight, speed=.8 * sp) for i in (3, 4))
            calm = np.clip(.5 + .8 * _smooth(L, t, sd + 9, .6, 2.4, speed=.12 * sp), .06, 1.5)       # folded here, smooth there
            dx, dy = np.gradient(x), np.gradient(y)
            m = np.hypot(dx, dy)
            tx, ty = dx / m, dy / m
            a = fold * (big * .9 + calm * (.55 * mid + .24 * curl))
            b = fold * calm * (.75 * mid2 + .34 * curl2)                          # along the line as well: it doubles back on itself
            X, Y = x - ty * a + tx * b, y + tx * a + ty * b
            glow = np.exp(q.get("patchy", 1.0) * 1.1 * _smooth(L, t, sd + 5, .7, 5, speed=.35 * sp)) * .8      # some of it blazes, some is nearly out
            ry = q.get("rays", .6)
            ray = np.exp(ry * (1.0 * _smooth(L, t, sd + 6, 25, 160, n=16, speed=2.2 * sp, tilt=.2) + .5 * _smooth(L, t, sd + 8, 6, 24, n=9, speed=1.0 * sp, tilt=.2)))
            tall = np.exp(ry * 1.1 * _smooth(L, t, sd + 7, 9, 60, n=14, speed=1.0 * sp, tilt=.25))
            ends = np.clip(np.minimum(s, 1 - s) / q.get("ends", .12), 0, 1)
            ends = ends * ends * (3 - 2 * ends)
            k = q.get("light", 1.0) * (q["when"](t) if "when" in q else 1.0) * glow * ends * km / len(s)
            w = q.get("width", 2.2)
            self._splat(out[..., 0], X, Y, k * ray * q.get("green", 1.0), w)
            self._splat(out[..., 1], X, Y, k * tall * q.get("red", 1.0), w * 2.4)
            self._splat(out[..., 2], X, Y, k * ray * glow * q.get("hem", 1.0), w * .9)
        return out

    def _splat(self, out, X, Y, k, w):
        """Lay light along a line as a soft stroke w km wide."""
        n, px = self.n, 2 * self.half / self.n
        sg = max(w / px, .55)
        r = int(np.ceil(2.6 * sg))
        fx, fy = (X + self.half) / px - .5, (Y + self.half) / px - .5
        ix, iy = np.floor(fx).astype(int), np.floor(fy).astype(int)
        ok = (ix > r) & (iy > r) & (ix < n - r - 2) & (iy < n - r - 2)
        ix, iy, fx, fy, k = ix[ok], iy[ok], fx[ok], fy[ok], k[ok]
        o = np.arange(-r, r + 1)
        gx = np.exp(-.5 * ((ix[:, None] + o - fx[:, None]) / sg) ** 2)
        gy = np.exp(-.5 * ((iy[:, None] + o - fy[:, None]) / sg) ** 2)
        g = gx[:, None, :] * gy[:, :, None] * (k / (2 * np.pi * sg * sg * px))[:, None, None]
        at = ((iy[:, None] + o)[:, :, None] * n + (ix[:, None] + o)[:, None, :])
        out += np.bincount(at.ravel(), g.ravel(), n * n).reshape(n, n).astype("f4")


def soft(m, km, half=600.0):
    """The map spread out by km: tex 1, the glow of the whole sky between the curtains."""
    from .look import blur
    k = 8
    n = m.shape[0] // k * k
    small = m[:n, :n].reshape(n // k, k, n // k, k, 3).mean((1, 3))
    return blur(small, km / (2 * half / small.shape[0])).astype("f4")


def pack(cam=None, look=0, half=600.0, lean=(0.0, -.45), bright=1.0, stars=1.0, steps=110, veil=0.0, hem=1.0):
    """The numbers aurora.cpp takes. lean: which way the field tips as it rises, km sideways per km up; the curtains' rays
    all seem to run to one point of the sky, straight up the field: with (0, .45), 66 degrees up in front of a camera facing +y."""
    return [cam if cam is not None else np.zeros(12), look, half, *lean, bright, stars, steps, 0, veil, hem]
