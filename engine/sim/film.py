"""film.py: a soap film as it really is. Its colours (thin-film interference over the whole visible spectrum) and
its flow (the film's thickness carried by two-dimensional turbulence, like the clouds of a giant planet).

    from film import colours, Flow
    lut = colours()                                  # (thickness, angle) -> linear RGB reflectance
    f = Flow(2048, 1024, seed=3); f.run(6.0)         # f.h: 0..1, how thick the film is, on longitude x latitude

Pure numpy, scipy's FFT when it is there. Nothing here knows about Blender; stage.py's S.film() uses the results.
"""
import math

import numpy as np

try:
    from scipy import fft as _f
    import os
    _kw = {"workers": int(os.environ.get("FILM_THREADS", "-1"))}
except ImportError:                                                  # numpy's own FFT is slower, the same to the eye
    _f, _kw = np.fft, {}

TAU_ = 2 * math.pi
VERSION = 1                       # raise it when Flow changes: kept simulations are made again
NM = 1400.0                       # a thickness of 1.0 in a field is this many nanometres


# ------------------------------------------------------------------ colour
def _cie(l):
    """The eye's three responses to a wavelength in nm (Wyman, Sloan and Shirley 2013, the multi-lobe fit)."""
    g = lambda m, a, b: np.exp(-0.5 * ((l - m) * np.where(l < m, a, b)) ** 2)
    return np.stack([0.362 * g(442.0, .0624, .0374) + 1.056 * g(599.8, .0264, .0323) - 0.065 * g(501.1, .0490, .0382),
                     0.821 * g(568.8, .0213, .0247) + 0.286 * g(530.9, .0613, .0322),
                     1.217 * g(437.0, .0845, .0278) + 0.681 * g(459.0, .0385, .0725)], -1)


_XYZ2RGB = np.array([[3.2406, -1.5372, -0.4986], [-0.9689, 1.8758, 0.0415], [0.0557, -0.2040, 1.0570]])


def colours(n_h=2048, n_c=128, n=1.333, nm=NM):
    """What fraction of white light a film of water in air reflects, as linear RGB: array [angle, thickness, 3].
    thickness 0..nm along the second axis, the cosine of the viewing angle 0..1 along the first. Exact for a flat
    film (Airy's formula, both polarisations averaged): 0 nm is black, 100 nm silver, then gold, magenta, blue, green."""
    lam = np.arange(390.0, 721.0, 5.0)
    w = _cie(lam)
    w /= w[:, 1].sum()
    white = w.sum(0)
    h = (np.arange(n_h) + .5) / n_h * nm
    c = ((np.arange(n_c) + .5) / n_c)[:, None]
    ct = np.sqrt(1 - (1 - c * c) / n ** 2)                           # the angle inside the water
    rs, rp = (c - n * ct) / (c + n * ct), (n * c - ct) / (n * c + ct)
    out = np.zeros((n_c, n_h, 3))
    for k, l in enumerate(lam):
        s2 = np.sin(TAU_ * n * h[None] * ct / l) ** 2                # half the phase between the two reflections
        R = 0
        for r in (rs, rp):
            F = 4 * r * r / (1 - r * r) ** 2
            R = R + 0.5 * F * s2 / (1 + F * s2)
        out += R[..., None] * w[k]
    rgb = (out / white * np.array([.9505, 1.0, 1.089])) @ _XYZ2RGB.T
    # colours no screen can show: pulled in towards grey just far enough, not clipped (clipping shifts the hue)
    lum = np.maximum(rgb @ np.array([.2126, .7152, .0722]), 1e-9)[..., None]
    lo = rgb.min(-1, keepdims=True)
    k = np.where(lo < 0, lum / (lum - lo), 1.0)
    return (lum + (rgb - lum) * k).astype(np.float32)


# ------------------------------------------------------------------ flow
class Flow:
    """Thickness h carried by a two-dimensional flow with jets, buoyancy and eddies, on a box periodic both ways
    (x once round the bubble, z from pole to pole). Thin patches rise and thick ones sink, as in a real film
    (the model used for soap films heated from below); jets shear them into bands that roll up into vortices.
    restore: how fast new film replaces mixed film, per unit of time (0.2 keeps a minute of video rich)."""

    def __init__(self, nx=1024, nz=512, seed=1, jets=6, speed=1.0, buoyancy=0.0, eddies=0.5, bands=None, drag=0.05, restore=0.0):
        self.nx, self.nz = nx, nz
        r = np.random.RandomState(seed)
        self.x, self.z = np.arange(nx) * TAU_ / nx, (np.arange(nz) + .5) * math.pi / nz
        kx, kz = np.arange(nx // 2 + 1)[None], np.fft.fftfreq(nz, 1 / nz)[:, None] * 2
        self.kx, self.kz, k2 = 1j * kx, 1j * kz, (kx ** 2 + kz ** 2).astype(float)
        self.k2, self.ik2 = k2, np.where(k2 > 0, 1 / np.maximum(k2, 1e-9), 0)
        kmax = nx / 3
        self.mask = (np.abs(kx) < kmax) & (np.abs(kz) < kmax)        # nothing folds back
        self.k_cut = kmax
        self.speed, self.B, self.drag, self.restore = speed, buoyancy, drag, restore
        z = self.z[:, None]
        u = sum(a * np.sin(2 * m * z + p) for m, a, p in zip(range(1, jets + 1), r.uniform(.5, 1, jets) * np.linspace(.5, 1, jets), r.uniform(0, TAU_, jets)))
        u *= speed / np.abs(u).max()
        self.jet = _f.rfft2(np.broadcast_to(u, (nz, nx)), **_kw)
        noise = _f.rfft2(r.randn(nz, nx), **_kw)
        shape = lambda k0, p: np.where(k2 > 0, (k2 / k0 ** 2) ** (p / 2) * np.exp(-k2 / k0 ** 2), 0)
        w = _f.irfft2(noise * shape(14, 1.5), s=(nz, nx), **_kw)
        self.w = _f.rfft2(w / w.std() * eddies * 8, **_kw) + self.kz * self.jet * -1
        h = _f.irfft2(_f.rfft2(r.randn(nz, nx), **_kw) * shape(20, .5), s=(nz, nx), **_kw)
        base = bands(self.z / math.pi) if bands else .5 + .32 * np.sin(2 * 2 * self.z) + .12 * np.sin(2 * 5 * self.z + 1) + .06 * np.sin(2 * 11 * self.z + 2)
        self.base = base[:, None]
        self.h = _f.rfft2(self.base + .02 * h / h.std(), **_kw)
        self.t = 0.0
        for k in ("kx", "kz", "w", "h", "jet"):                       # single precision: twice as fast, the same picture
            setattr(self, k, getattr(self, k).astype(np.complex64))
        self.fresh = _f.rfft2(np.broadcast_to(self.base, (nz, nx)), **_kw).astype(np.complex64)
        self.ik2, self.mask = self.ik2.astype(np.float32), self.mask.astype(np.float32)

    def _vel(self, w):
        psi = -w * self.ik2
        return _f.irfft2(-self.kz * psi, s=(self.nz, self.nx), **_kw), _f.irfft2(self.kx * psi, s=(self.nz, self.nx), **_kw)

    def _rate(self, w, h):
        inv = lambda q: _f.irfft2(q, s=(self.nz, self.nx), **_kw)
        u, v = self._vel(w)
        fw = lambda q: _f.rfft2(q, **_kw) * self.mask
        # the thickness is carried in the form that conserves it, so no patch gets thicker out of nothing
        hr = inv(h)
        return (-fw(u * inv(self.kx * w) + v * inv(self.kz * w)) + self.B * self.kx * h,
                -(self.kx * fw(u * hr) + self.kz * fw(v * hr))), float(max(np.abs(u).max(), np.abs(v).max()))

    def step(self, dt=None):
        """One step (third-order Runge-Kutta, which stays stable where the flow carries sharp edges)."""
        w, h = self.w, self.h
        (a, b), top = self._rate(w, h)
        cfl = 0.8 * TAU_ / self.nx / max(top, 1e-6)
        dt = min(dt or 1e9, cfl)
        w1, h1 = w + dt * a, h + dt * b
        (a, b), _ = self._rate(w1, h1)
        w2, h2 = .75 * w + .25 * (w1 + dt * a), .75 * h + .25 * (h1 + dt * b)
        (a, b), _ = self._rate(w2, h2)
        w, h = w / 3 + 2 / 3 * (w2 + dt * a), h / 3 + 2 / 3 * (h2 + dt * b)
        # what is too fine to draw fades (faster in a faster flow); everything else keeps its edge
        d = (self.k2 / self.k_cut ** 2) ** 4 * (4 * dt / cfl)
        self.w, self.h = w * np.exp(-d - self.drag * dt).astype(np.float32), h * np.exp(-d).astype(np.float32)
        self.w[:, 0] += dt * .6 * (-(self.kz * self.jet)[:, 0] - self.w[:, 0])              # the jets are kept blowing
        if self.restore:                                              # fresh film keeps being fed in bands: without it a long shot mixes to grey
            self.h += dt * self.restore * (self.fresh - self.h)
        self.t += dt
        return dt

    def run(self, until):
        n = 0
        while self.t < until - 1e-9:
            self.step(until - self.t)
            n += 1
        return n

    def field(self):
        return _f.irfft2(self.h, s=(self.nz, self.nx), **_kw)


def main(out, spec):
    """Simulate a sequence and keep it: out/00000.npy ... (thickness 0..1, half precision), then out/done."""
    import json
    import sys
    import time
    from pathlib import Path
    out, spec = Path(out), json.loads(spec)
    (nx, nz), rate, warm, n = spec.pop("size"), spec.pop("rate"), spec.pop("warm"), spec.pop("n")
    f, t0, said = Flow(nx, nz, **spec), time.time(), 0
    f.run(warm)
    for i in range(n):
        f.run(warm + i * rate)
        with open(out / "part", "wb") as fh:
            np.save(fh, np.clip(f.field(), 0, 1.1).astype("f2"))
        (out / "part").replace(out / f"{i:05d}.npy")
        if time.time() - t0 > said + 30:
            said = time.time() - t0
            print(f"  flow {i + 1}/{n}, {said / (i + 1) * (n - i - 1) / 60:.0f} min left", file=sys.stderr, flush=True)
    (out / "done").write_text(f"{time.time() - t0:.0f} s\n")


if __name__ == "__main__":
    import sys
    main(sys.argv[1], sys.argv[2])
