"""The bubble every shot shares: one simulated flow for the whole video, one film, one dusk."""
from stage import *

T0, T1 = 0.0, 62.0
DUSK = 0.62                                    # how the photographed dusk is turned: the glow a little left of ahead


def storms(S):
    """The same storms from every distance: thickness 0..1 at each moment of the video."""
    import os
    return S.flow(T0, T1, size=(512, 256) if os.environ.get("FAST") else (1024, 512), warm=1.9, rate=0.0062, seed=4, jets=4, eddies=.16, speed=1.5, restore=.3)


def film(S, lo=110, hi=620, **k):
    return S.film(storms(S), lo, hi, **k)


GROUND, GLOW = -7.5, (.22, 1, 0)


def field(S, n=30000, fog=.055):
    """A field at the end of dusk: a burning horizon, violet above, mist lying on the grass."""
    S.env([("ramp", [(-6, "#07070f"), (-1, "#2a1626"), (1.5, "#c4552e"), (6, "#8a3a55"), (15, "#352a63"), (34, "#111538"), (70, "#04061a")], .62), ("glow", GLOW, .10, "#ffa65a", .55), ("glow", GLOW, .30, "#e8643a", .30)])
    m = S.mat("matte", "#0b0d08", 1.0, wear=0)
    S.box((900, 900, .1), (0, 380, GROUND - .05), m, name="ground")
    S.meadow(x=(-95, 95), y=(1.5, 210), z=GROUND, height=3.4, n=n, color="#3f5a2c", tip="#d8a860", lean=(.22, 0))
    # a line of far trees, a little ragged, nearly lost in the haze
    g = np.random.RandomState(8)
    dark = S.mat("matte", "#0a0c0a", 1.0, wear=0)
    q = 900
    x = g.uniform(-260, 260, q)
    hh = np.clip(4 + 7 * noise3(x[:, None] / 30, 4), 1.0, 17) * g.uniform(.35, 1.0, q)
    P = np.stack([x, g.uniform(225, 262, q), GROUND + 1 + hh * .8], 1)
    S.scatter(S.ball(1, mat=dark, seg=12, name="tree"), P, np.stack([g.uniform(1.2, 3.6, q), np.full(q, 3.0), np.maximum(1.0, hh * .45)], 1), name="trees")
    S.light((26, 120, 3), to=(0, 0, GROUND + 2), kind="sun", color="#ff9a52", power=1.1, size=3)
    S.haze(fog, height=3.6, color="#3a2c52", sun=GLOW, sun_color="#ff8a45", sun_power=.9, base=GROUND)


def dusk(S, extra=(), flies=38):
    """The field as a surround, and fireflies in the air before it."""
    import os
    fast = bool(os.environ.get("FAST"))
    there = S.place("field-fast" if fast else "field", field, size=2048 if fast else 6144, samples=8 if fast else 24)
    S.env([("sky", "dusk-field", 1.0, DUSK), *extra], seen=[there])
    fireflies(S, flies)


def ball(S, mat, seg=160, name="bubble"):
    o = S.ball(1.0, mat=mat, seg=seg, name=name)
    return o


def wobble(t, V, t0, amp=.05, freq=2.1, decay=.9):
    """A sphere rung like a jelly: its two- and three-lobed modes, each at its own pitch, dying away."""
    k = max(0.0, t - t0)
    a = amp * math.exp(-k / decay) if t >= t0 else 0.0
    x, z = V[:, :1], V[:, 2:]
    y2 = .5 * (3 * z * z - 1)
    x2 = .5 * (3 * x * x - 1)
    y3 = .5 * (5 * z ** 3 - 3 * z)
    b = .010                                    # it never quite rests
    s = (a * math.sin(TAU * freq * k) + b * math.sin(TAU * .9 * t)) * y2 + (.6 * a * math.sin(TAU * freq * 1.32 * k + .8) + b * .7 * math.sin(TAU * 1.13 * t + 1)) * x2 \
        + (.45 * a * math.sin(TAU * freq * 1.94 * k) + b * .4 * math.sin(TAU * 1.7 * t + 2)) * y3
    return V * (1 + s)


SPUN = lambda t: 9.5 * tw(t, at('real', 'watched') - .3, at('real', 'got'), lambda k: k ** 1.7) + .45 * max(0, t - at('real', 'got'))


def vortex(S, turn, look=(0, -1, 0), a=.20, reach=1.15, spun=SPUN):
    """The storms with one vortex winding up in their midst: every point has turned by the angle a vortex of core radius `a`
    turns it (Lamb and Oseen's: most at the centre, falling off as 1/r^2), and the film is thinnest in its eye. `look`: where on the
    bubble, seen from outside; the storms' map is laid twice each way, so this one is the only one."""
    base = storms(S)
    q = np.array(Euler(turn).to_matrix()).T @ (np.array(look) / np.linalg.norm(look))
    u0, v0 = math.atan2(q[1], q[0]) / TAU + .5, math.acos(max(-1, min(1, -q[2]))) / pi

    def fn(t):
        h = np.tile(base(t), (2, 2))
        H, W = h.shape
        j0, i0, nj, ni = v0 * H, u0 * W, int(reach / pi * H), int(reach / TAU * W)
        jj, ii = np.mgrid[int(j0) - nj:int(j0) + nj, int(i0) - ni:int(i0) + ni]
        y, x = (jj - j0) * pi / H, (ii - i0) * TAU / W
        r2 = (x * x + y * y) / (a * a) + 1e-6
        edge = np.clip((reach - np.sqrt(r2) * a) / .35, 0, 1)
        th = spun(t) * (1 - np.exp(-r2)) / r2 * edge * edge * (3 - 2 * edge)
        c, s = np.cos(th), np.sin(th)
        pull = 1 + .30 * np.exp(-r2 / 6) * min(1, spun(t) / 8)                      # drawn in a little as it turns
        sx, sy = (c * x + s * y) * pull, (c * y - s * x) * pull                      # where this point's film came from
        J, I = sy * H / pi + j0, sx * W / TAU + i0
        jf, if_ = np.floor(J).astype(int), np.floor(I).astype(int)
        fj, fi = J - jf, I - if_
        def w4(f):                                                                   # a cubic spline through the map: no beads where it is sheared thin
            return (1 - f) ** 3 / 6, (3 * f ** 3 - 6 * f * f + 4) / 6, (-3 * f ** 3 + 3 * f * f + 3 * f + 1) / 6, f ** 3 / 6
        wj, wi = w4(fj.astype("f4")), w4(fi.astype("f4"))
        warp = sum(wj[p] * sum(wi[k] * h[(jf + p - 1) % H, (if_ + k - 1) % W] for k in range(4)) for p in range(4))
        smooth = sum(wj[p] * sum(wi[k] * h[(jf + 5 * (p - 1)) % H, (if_ + 5 * (k - 1)) % W] for k in range(4)) for p in range(4))
        shear = np.clip((np.abs(np.gradient(th, axis=0) * H / pi) + np.abs(np.gradient(th, axis=1) * W / TAU)) * np.sqrt(r2) * a / 26 - .25, 0, .8)
        warp = warp * (1 - shear) + smooth * shear                                   # and shear mixes the film, as it does in life
        grown = min(1, spun(t) / 8)
        w = grown * np.exp(-(r2 * 15) ** 1.4)                                       # the eye: round, thin, nearly black
        warp = warp * (1 - w) + .02 * w + grown * .10 * np.exp(-((np.sqrt(r2) - .8) / .3) ** 2)
        h[jj % H, ii % W] = np.clip(warp, 0, 1)
        return h
    return fn


def stars(S, n=1400, r=260.0, seed=7, power=5.0, box=None):
    """Far points of light in black space."""
    g = np.random.RandomState(seed)
    P = g.randn(n, 3)
    P *= r / np.linalg.norm(P, axis=1, keepdims=True)
    P[:, 1] = np.abs(P[:, 1])                  # all of them ahead
    R = r * .00042 * g.pareto(2.2, n).clip(.25, 5)
    m = S.mat("glow", "#dfe6ff", **{"Emission Strength": power})
    m["no_haze"] = True
    return S.points(lambda t: (P, R), n, m, name="stars")


def fireflies(S, n=60, box=((-8, 8), (3, 20), (-6.2, -.9)), r=.026, seed=5, color="#ffb84e", power=1.2):
    """Points of warm light that wander and breathe. Out of focus a point is a disc, wider the farther off it is, so discs
    is what they are: a speck blurred by the lens would need hundreds of samples to be smooth."""
    g = np.random.RandomState(seed)
    P = np.stack([g.uniform(*b, n) for b in box], 1)
    a, w = g.uniform(0, TAU, (n, 3)), g.uniform(.25, .7, (n, 3))
    ph, br = g.uniform(0, TAU, n), g.uniform(.35, .8, n)
    # a soft ball of light, clear at its edge: a hard speck out of focus breaks into grain, this does not
    m = bpy.data.materials.new("firefly")
    m.use_nodes = True
    m["no_haze"] = True
    m.node_tree.nodes.clear()
    N = Nodes(m.node_tree)
    face = N.math("POWER", N.sub(1.0, N.new("ShaderNodeLayerWeight", out="Facing", _in=(.5,))), 1.2)
    mix = N.new("ShaderNodeMixShader", _in=(face, N.new("ShaderNodeBsdfTransparent"), N.new("ShaderNodeEmission", _in=(_c(color), power))))
    N.new("ShaderNodeOutputMaterial", out=None, _in=(mix,))

    def fn(t):
        k = np.clip(np.sin(br * t * TAU / 2 + ph) * 1.4 + .35, 0, 1)
        return P + .35 * np.sin(w * t * 2 + a), (r + .0085 * np.maximum(P[:, 1], 0)) * np.sqrt(k)
    return S.points(fn, n, m, name="fireflies")


def _c(h):
    from stage import _rgb
    return _rgb(h)
