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


FIRST = dict(eye=(.26, -2.30, .30), to=(.22, 0, .40), lens=29)      # the first frame of the video, and the view its last shot ends on


def dive(t):
    """Low over the great storm: where the first shot ends and the second takes over."""
    a = great(t)
    return dict(eye=(a.x - .27, a.y - .60, a.z + .02), to=(a.x - .02, a.y + .05, a.z - .04), lens=30)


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


def evening(S):
    """The evening's sky without the far lamps on its horizon: in a film they mirror as rows of white dashes."""
    p = S.project / "out/cg/_places/evening-1.exr"
    if not p.exists():
        im = bpy.data.images.load(str(S._media("dusk-field", (".hdr", ".exr"))))
        w, h = im.size
        a = np.empty(w * h * 4, "f4")
        im.pixels.foreach_get(a)
        a = a.reshape(h, w, 4)
        j0, j1 = int(h * .44), int(h * .58)
        l = a[j0 - 8:j1 + 8, :, :3].mean(-1)
        near = np.median(np.stack([l[8 + k:l.shape[0] - 8 + k] for k in range(-8, 9)]), 0)
        l = l[8:-8]
        a[j0:j1, :, :3] *= np.where((l > 2.2 * near) & (l > .5), near / np.maximum(l, 1e-6), 1)[..., None]
        out = bpy.data.images.new("evening", w, h, float_buffer=True)
        out.pixels.foreach_set(a.ravel())
        p.parent.mkdir(parents=True, exist_ok=True)
        out.filepath_raw, out.file_format = str(p), "OPEN_EXR"
        out.save()
    return ("sky", str(p), 1.0, DUSK)


def dusk(S, extra=(), flies=60, clear=.30, near=False, dim=None):
    """The field as a surround, and fireflies in the air before it. near: the tallest grass too, just under the bubble, which is what its
    size is read from. dim: how bright the field is, a function of t."""
    import os
    fast = bool(os.environ.get("FAST"))
    there = S.place("field-fast" if fast else "field", field, size=2048 if fast else 6144, samples=8 if fast else 24)
    if dim:
        there = (*there[:2], dim, there[3])
    S.env([evening(S), *extra], seen=[there])
    fireflies(S, flies, clear=clear)
    if near:
        S.meadow(x=(-5, 5), y=(-.6, 9), z=-6.4, height=4.9, n=150, color="#34491f", tip="#b98a48", lean=(.16, 0), wind=.25, seed=3, painted=("#a07088", .30))
        S.light((9, 34, 1.5), to=(0, 0, -2), kind="sun", color="#ff9a52", power=1.15, size=3)


DIM = .40                                                                    # the field when the film is black: what a black film is seen by
CAP = (.80, .93)


def night(S, dial=False):
    """The black ball inside: a planet hides what is behind it. dial: gives back how solid it is, 1..0, to fade it away."""
    m = bpy.data.materials.new("night")
    m.use_nodes = True
    m["no_haze"] = True
    m.node_tree.nodes.clear()
    N = Nodes(m.node_tree)
    k = N.value(1.0)
    N.new("ShaderNodeOutputMaterial", out=None, _in=(N.new("ShaderNodeMixShader", _in=(k, N.new("ShaderNodeBsdfTransparent"), N.new("ShaderNodeEmission", _in=((0, 0, 0), 0.0)))),))
    S.track(k)
    ball(S, m, 128, "night").scale = (.997,) * 3
    return k


SPACE = [("dome", (-.66, -.66, .42), 1.25, "#fff1e2", 9.0), ("glow", (.70, .66, .10), .16, "#5f86ff", 6.0)]
# one great soft light from the left and ahead: a day side, a soft fall into night, and a thin cold rim beyond it


def air(S, seg=192):
    """A thin skin of air round the planet: brightest just outside its edge, on the lit side, gone a little higher up. Gives back the
    ball and how much of it there is."""
    R = 1.05
    c0 = math.sqrt(1 - 1 / R ** 2)                                           # how squarely a line that grazes the planet meets the skin
    m = bpy.data.materials.new("air")
    m.use_nodes = True
    m["no_haze"] = True
    m.node_tree.nodes.clear()
    N = Nodes(m.node_tree)
    g = N.new("ShaderNodeNewGeometry", out=None).outputs
    c = N.math("ABSOLUTE", N.dot(g["Normal"], g["Incoming"]))
    out = N.pow(N.math("MINIMUM", N.div(c, c0), 1.0), 2.4)
    over = N.pow(N.div(c0, N.math("MAXIMUM", c, c0)), 3.0)
    lit = N.step(N.dot(g["Normal"], tuple(Vector((-.66, -.66, .42)).normalized())), -.35, .9)
    k = N.value(1.0)
    S.track(k)
    em = N.new("ShaderNodeEmission", _in=(_c("#8fbcff"), N.mul(N.mul(N.mul(out, over), N.add(.06, lit)), N.mul(k, .62))))
    clear = N.new("ShaderNodeBsdfTransparent")
    N.new("ShaderNodeOutputMaterial", out=None, _in=(N.new("ShaderNodeMixShader", _in=(g["Backfacing"], N.new("ShaderNodeAddShader", _in=(em, clear)), clear)),))
    o = ball(S, m, seg, "air")
    o.scale = (R,) * 3
    return o, k


def fading(S, m):
    """Makes a material fade out as one: gives back how much of it is there, 1..0."""
    N = Nodes(m.node_tree)
    out = next(n for n in m.node_tree.nodes if n.type == "OUTPUT_MATERIAL")
    was, k = out.inputs[0].links[0].from_socket, N.value(1.0)
    N.set(out.inputs[0], N.new("ShaderNodeMixShader", _in=(k, N.new("ShaderNodeBsdfTransparent"), was)))
    S.track(k)
    return k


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


SPIN = lambda t: (0.10, -0.12, 0.42 + 0.035 * t)                      # how the planet turns
GREAT = np.array(Euler(SPIN(0)).to_matrix()).T @ (np.array((.13, -.93, .22)) / np.linalg.norm((.13, -.93, .22)))      # the great storm, on it
great = lambda t: Vector(np.array(Euler(SPIN(t)).to_matrix()) @ GREAT)


def soft(L, k, wide=1):
    """L blurred k times over by its neighbours `wide` texels away."""
    for _ in range(k):
        for ax in (0, 1):
            L = (np.roll(L, wide, ax) + 2 * L + np.roll(L, -wide, ax)) / 4
    return L


def weather(S, q, whirls, reach=1.15, up=2):
    """The storms with vortices wound into them. Every point has been turned by the angle an ideal vortex turns it (Lamb and
    Oseen's: most at the centre, falling off as 1/r^2), and the film is thinnest in its eye. q: where on the bubble, in its own
    axes. whirls, the youngest first: dicts of at(t) -> radians right of and above q, spun(t) radians at the centre, a the
    core's radius, eye(t) 0..1. The storms' map is laid twice each way, so these are the only ones; up: and drawn that many
    times finer, or the thin bands a vortex winds would show the grid as beads."""
    base = storms(S)
    u0, v0 = math.atan2(q[1], q[0]) / TAU + .5, math.acos(max(-1, min(1, -q[2]))) / pi
    cl = math.sqrt(1 - q[2] ** 2)
    last = [None, None]

    def fn(t):
        if last[0] == t:                                                             # two films may share one weather
            return last[1]
        h = np.tile(base(t), (2, 2)).astype("f4")
        H, W = h.shape
        nj, ni, m = int(reach / pi * H), int(reach / TAU * W / cl), 24
        cj, ci = int(v0 * H), int(u0 * W)
        L = soft(h[np.arange(cj - nj - m, cj + nj + m) % H][:, np.arange(ci - ni - m, ci + ni + m) % W], 1)
        L2 = soft(L, 3, 2)                                                           # and a softer one, for where the film is drawn out thin
        jj, ii = np.mgrid[-nj * up:nj * up, -ni * up:ni * up].astype("f4") / up
        out = 0.0
        looks = ((-.25, -.25), (-.25, .25), (.25, -.25), (.25, .25)) if up == 1 else ((-.12, .12), (.12, -.12))
        for oj, oi in looks:                                                         # more than one look at every point
            y, x = (jj + oj) * (pi / H), (ii + oi) * (TAU / W * cl)
            r0 = np.sqrt(x * x + y * y)
            edge = np.clip((reach - r0) / .35, 0, 1)
            edge = edge * edge * (3 - 2 * edge)
            eyes, drawn = [], 0.0
            for k in whirls:
                (cx, cy), n = k["at"](t), k["spun"](t)
                X, Y = x - cx, y - cy
                r2 = (X * X + Y * Y) / k["a"] ** 2 + 1e-5
                eyes.append((r2, k["eye"](t)))
                e_ = np.exp(-r2)
                f = (1 - e_) / r2
                th = n * f * edge
                drawn = drawn + abs(2 * n) * np.abs(e_ - f)                          # how many times its length a line of film has become
                c, s = np.cos(th), np.sin(th)
                pull = 1 + .30 * np.exp(-r2 / 6) * min(1, abs(n) / 8)                # drawn in a little as it turns
                x, y = cx + (c * X + s * Y) * pull, cy + (c * Y - s * X) * pull      # where this point's film came from
            J, I = np.clip(y * (H / pi) + nj + m, 0, L.shape[0] - 2), np.clip(x * (W / TAU / cl) + ni + m, 0, L.shape[1] - 2)
            j, i = J.astype("i4"), I.astype("i4")
            fj, fi, at_ = J - j, I - i, j * L.shape[1] + i
            g = lambda M: (np.take(M, at_) * (1 - fi) + np.take(M, at_ + 1) * fi) * (1 - fj) + (np.take(M, at_ + M.shape[1]) * (1 - fi) + np.take(M, at_ + M.shape[1] + 1) * fi) * fj
            thin = np.clip((drawn - 1.5) / 5, 0, 1)
            v = g(L) * (1 - thin) + g(L2) * thin
            for r2, e in eyes:
                core, hole = e * np.exp(-(r2 * 5) ** 1.5), e * np.exp(-(r2 * 22) ** 1.5)      # an even wall round the eye; the eye, nearly black
                v = v * (1 - core) + .30 * core
                v = v * (1 - hole)
            out = out + v / len(looks)
        if up > 1:
            h = soft(np.repeat(np.repeat(h, up, 0), up, 1), 1)
        h[np.arange((cj - nj) * up, (cj + nj) * up)[:, None] % (H * up), np.arange((ci - ni) * up, (ci + ni) * up)[None] % (W * up)] = np.clip(out, 0, 1)
        last[:] = t, h
        return h
    return fn


def planet(S, up=2):
    """The planet's weather: one great storm; a smaller one that circles it, closes in and winds itself into it as the line says so; and
    a third that turns the other way."""
    t0, t1 = at('storms', 'storms') - .8, at('storms', 'whole', edge='t1') - .1
    near = lambda t: tw(t, t0, t1, E.in2)

    def small(t):
        s, f = lerp(.58, .07, near(t)), 2.5 + .10 * t + 3.0 * near(t)
        return s * math.cos(f), s * math.sin(f)
    return weather(S, GREAT, [dict(at=small, spun=lambda t: 5.5 + .3 * t, a=.10, eye=lambda t: 1 - tw(t, t1 - 1.0, t1 - .1)),
                              dict(at=lambda t: (.78, -.57), spun=lambda t: -5 - .25 * t, a=.11, eye=lambda t: .8),
                              dict(at=lambda t: (0, 0), spun=lambda t: 5.5 + .42 * t, a=.19, eye=lambda t: 1)], up=up)


SPUN = lambda t: .6 + 9.0 * tw(t, at('real', 'watched') - .3, at('real', 'got'), lambda k: k ** 1.7) + .45 * max(0, t - at('real', 'got'))


def vortex(S, turn, look=(0, -1, 0)):
    """One storm that spins up as the physicists watch. look: where on the bubble, seen from outside."""
    q = np.array(Euler(turn).to_matrix()).T @ (np.array(look) / np.linalg.norm(look))
    return weather(S, q, [dict(at=lambda t: (0, 0), spun=SPUN, a=.20, eye=lambda t: tw(SPUN(t), 2.5, 8))])


def stars(S, n=1400, r=260.0, seed=7, power=5.0, box=None):
    """Far points of light in black space."""
    g = np.random.RandomState(seed)
    P = g.randn(n, 3)
    P *= r / np.linalg.norm(P, axis=1, keepdims=True)
    P[:, 1] = np.abs(P[:, 1])                  # all of them ahead
    R = r * .00042 * g.pareto(2.2, n).clip(.25, 2.4)
    m = S.mat("glow", "#dfe6ff", **{"Emission Strength": power})
    m["no_haze"] = True
    return S.points(lambda t: (P, R), n, m, name="stars")


def fireflies(S, n=60, box=((-8, 8), (3, 20), (-6.2, -.9)), r=.026, seed=5, color="#ffb84e", power=1.2, clear=0):
    """Points of warm light that wander and breathe. Out of focus a point is a disc, wider the farther off it is, so discs
    is what they are: a speck blurred by the lens would need hundreds of samples to be smooth."""
    g = np.random.RandomState(seed)
    P = np.stack([g.uniform(*b, n) for b in box], 1)
    P = P[np.abs(P[:, 0]) > clear * (P[:, 1] + 5) * .92]                     # none behind the bubble: seen through it they are specks on it
    n = len(P)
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
