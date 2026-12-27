"""The telegraph office of 1859, in decimetres: the key, the sounder, the battery, the wire, the desk and its window."""
from _sky import *


def metals(S):
    return dict(brass=S.mat("brass", "#d09a48", .24, wear=.75), steel=S.mat("steel", "#a9adb4", .22, wear=.5), iron=S.mat("iron", "#2b2a2c", .45, wear=.6),
                black=S.mat("plastic", "#0d0b0b", .16, wear=.3), wood=S.mat("wood", "#4a2110", .28), copper=S.mat("copper", "#c8683a", .26, wear=.4),
                silk=S.mat("velvet", "#1f4a34", .7, wear=0), cotton=S.mat("velvet", "#3a2a1c", .9, wear=0))


def screw(S, g, at, r=.045, h=.05, m=None, slot=True):
    S.lathe([(0, 0), (r, 0), (r, h * .6), (r * .8, h), (0, h)], at=at, mat=m["brass"], parent=g, seg=28, name="screw")
    if slot:
        S.box((r * 1.7, r * .24, h * .1), (at[0], at[1], at[2] + h), m["iron"], rot=(0, 0, at[0] * 9), parent=g, name="slot")


def post(S, g, at, m, k=1.0):
    """A binding post with its thumb nut -> where the wire goes in."""
    x, y, z = at
    S.lathe([(0, 0), (.10 * k, 0), (.10 * k, .03 * k), (.055 * k, .05 * k), (.050 * k, .22 * k), (.075 * k, .24 * k), (.075 * k, .33 * k), (0, .33 * k)], at=at, mat=m["brass"], parent=g, seg=40, name="post")
    n = S.lathe([(0, .36 * k), (.085 * k, .36 * k), (.095 * k, .38 * k), (.095 * k, .44 * k), (.085 * k, .46 * k), (.03 * k, .47 * k), (0, .47 * k)], at=at, mat=m["brass"], parent=g, seg=18, name="nut")
    S.cyl(.034 * k, .10 * k, at=(x, y, z + .345 * k), mat=m["brass"], parent=g, name="screw")
    return Vector((x, y, z + .345 * k))


def key(S, m, at=(0, 0, 0), turn=0.0):
    """-> group, the lever (turn it about its x by -DOWN to press)."""
    g = S.empty(at, "key")
    g.rotation_euler = (0, 0, turn)
    S.box((1.05, 2.1, .16), (0, 0, .08), m["wood"], bevel=.035, parent=g, name="board")
    S.prism([(.34 * math.cos(a) * (1 + .15 * abs(math.sin(a))), .78 * math.sin(a)) for a in np.linspace(0, TAU, 40, endpoint=False)], .05, at=(0, .05, .185), mat=m["brass"], parent=g, axis="z", bevel=.012, name="base")
    for s in (-1, 1):                                                              # the trunnions
        S.prism([(-.10, 0), (.10, 0), (.055, .34), (-.055, .34)], .06, at=(s * .20, .18, .21), mat=m["brass"], parent=g, axis="x", bevel=.012, name="cheek")
        S.cyl(.045, .10, at=(s * .275, .18, .47), mat=m["steel"], axis="x", bevel=.01, parent=g, name="pivot screw")
        S.lathe([(0, 0), (.085, 0), (.085, .025), (0, .025)], at=(s * .245, .18, .47), axis="x", mat=m["brass"], parent=g, seg=22, name="lock nut")
    L = S.empty((0, .18, .47), "lever")
    L.parent = g
    n = 60
    y = np.linspace(-1.02, .78, n)
    hump = .13 * np.exp(-((y + .30) / .22) ** 2)                                    # the camel's back
    P = np.stack([0 * y, y, hump - .03 * np.clip((-y - .75) / .25, 0, 1)], 1)
    wv = S.wire([tuple(p) for p in P], .042, mat=m["brass"], parent=L, name="lever")
    wv.scale = (1.25, 1, 1)
    S.cyl(.050, .42, mat=m["steel"], axis="x", bevel=.01, parent=L, name="axle")
    S.lathe([(0, 0), (.05, 0), (.05, .05), (.20, .07), (.235, .10), (.225, .135), (.12, .155), (0, .16)], at=(0, -.98, .0), mat=m["black"], parent=L, name="knob")
    S.lathe([(0, .16), (.035, .16), (.03, .175), (0, .178)], at=(0, -.98, .0), mat=m["brass"], parent=L, seg=24, name="cap")
    S.cyl(.032, .25, at=(0, -.46, -.055), mat=m["steel"], parent=L, bevel=.006, name="hammer")                                    # through the lever, its point on the anvil's
    S.lathe([(0, 0), (.056, 0), (.056, .035), (0, .035)], at=(0, -.46, -.005), mat=m["brass"], parent=L, seg=24, name="hammer nut")
    S.lathe([(0, 0), (.088, 0), (.088, .014), (0, .014)], at=(0, -.28, .208), mat=m["black"], parent=g, seg=36, name="anvil's rubber")
    S.lathe([(0, 0), (.07, 0), (.06, .05), (.035, .055), (.032, .085), (0, .085)], at=(0, -.28, .21), mat=m["steel"], parent=g, seg=32, name="anvil")
    S.cyl(.03, .42, at=(0, .70, -.06), mat=m["steel"], parent=L, name="stop")
    S.lathe([(0, 0), (.075, 0), (.075, .05), (0, .05)], at=(0, .70, .07), mat=m["brass"], parent=L, seg=20, name="stop nut")
    S.spring(.045, .008, 7, .16, .12, at=(0, .02, .22), mat=m["steel"], parent=g, name="spring")
    a = post(S, g, (-.36, .84, .16), m)
    b = post(S, g, (.36, .84, .16), m)
    for x, y_ in ((-.17, -.52), (.17, -.52), (0, .62)):
        screw(S, g, (x, y_, .21), .04, .035, m)
    # the circuit closer: a flat brass arm on its own screw, swung out while the operator sends
    c = S.empty((.24, -.16, .222), "closer")
    c.parent, c.rotation_euler = g, (0, 0, -.62)
    S.box((.062, .46, .016), (0, -.20, 0), m["brass"], bevel=.006, parent=c, name="closer")
    S.lathe([(0, 0), (.045, 0), (.052, .02), (.050, .06), (.030, .078), (0, .08)], at=(0, -.40, .006), mat=m["black"], parent=c, seg=36, name="closer knob")
    S.lathe([(0, 0), (.040, 0), (.034, .02), (0, .022)], at=(0, 0, .008), mat=m["steel"], parent=c, seg=24, name="closer screw")
    return g, L, (a, b)


DOWN = .050
GAP = (0, -.28, .300)                                                              # where the hammer meets the anvil, on the key

# The code as it was sent in America in 1859 (American Morse, not the later international one): a dash is two dots long, L is one long
# stroke, and C, O, R, Y and Z have a space inside them
CODE = dict(zip("ABCDEFGHIJKLMNOPQRSTUVWXYZ", (".-", "-...", ".. .", "-..", ".", ".-.", "--.", "....", "..", "-.-.", "-.-", "=", "--", "-.", ". .", ".....", "..-.", ". ..",
                                               "...", "-", "..-", "...-", ".--", ".-..", ".. ..", "... .")))


def morse(words, t0, unit=.058):
    """When the key is down: [(from, to), ...]. The same as morse() in components.js."""
    out, t = [], t0
    for ch in words:
        if ch == " ":
            t += 3 * unit
            continue
        for d in CODE[ch]:
            if d == " ":
                t += unit
                continue
            n = {".": 1, "-": 2, "=": 4.5}[d]
            out.append((t, t + n * unit))
            t += (n + 1) * unit
        t += 2 * unit
    return out


def down(marks, t, soft=.012):
    return max((clamp((t - a) / soft) * clamp((b + soft - t) / soft) for a, b in marks if a <= t <= b + soft), default=0.0)


def opened(marks, t, fade=.035):
    """The spark is at the break: 1 as the contacts part, gone a frame or two later."""
    return max((math.exp(-(t - b) / fade) for _, b in marks if 0 <= t - b < .16), default=0.0)


def through(S, x, y, z=1.10):
    """A wire's way out: a porcelain tube through the window's lower rail, never through the glass -> the points inside and outside."""
    S.lathe([(.040, -.42), (.105, -.42), (.115, -.40), (.115, -.35), (.085, -.33), (.085, .33), (.115, .35), (.115, .40), (.105, .42), (.040, .42), (.040, -.42)], at=(x, y, z), axis="y",
            mat=S.mat("ceramic", "#ece7da", .22, wear=.1), seg=48, name="porcelain")
    return [(x, y - .60, z - .02), (x, y - .2, z), (x, y + .2, z), (x, y + .60, z + .02)]


def ground(S, m, at, turn=0.0):
    """The wire to the earth: a binding post on a block, and a bare copper wire that leaves it for a rod in the ground. -> its top."""
    g = S.empty(at, "ground")
    g.rotation_euler = (0, 0, turn)
    S.box((.62, .52, .13), (0, 0, .065), m["wood"], bevel=.03, parent=g, name="block")
    for s in (-1, 1):
        screw(S, g, (s * .23, .0, .13), .035, .03, m)
    q = post(S, g, (0, .06, .13), m, 1.0)
    bpy.context.view_layer.update()
    p = g.matrix_basis @ q
    S.wire([(p.x, p.y, p.z), (p.x - .12, p.y - .22, p.z - .12), (p.x - .34, p.y - .55, .06), (p.x - 1.1, p.y - .95, .035), (p.x - 3.0, p.y - 1.05, .035), (p.x - 9, p.y - .9, .035)], .022, mat=m["copper"], name="earth wire")
    return p


def tongue(S, at, size=.25, name="jet"):
    """The flame at a breaking contact, "about half the size of an ordinary jet of gas" -> put(t, how strong)."""
    a = S.ball(1, at=at, mat=S.mat("glow", "#ff9a3a", **{"Emission Strength": 26}), seg=24, name=name)
    b = S.ball(1, at=at, mat=S.mat("glow", "#cfe0ff", **{"Emission Strength": 120}), seg=20, name=name + " heart")
    a.visible_shadow = b.visible_shadow = False
    P = Vector(at)

    def put(t, k):
        f = 1 + .22 * math.sin(t * 97) + .14 * math.sin(t * 171 + 1)
        h = size * k * f
        a.scale = (max(size * .13 * k ** .5, 1e-4), max(size * .13 * k ** .5, 1e-4), max(h * .5, 1e-4))
        a.location = P + Vector((size * .05 * math.sin(t * 61) * k, 0, h * .42)) if k > .02 else Vector((0, 0, -900))
        b.scale = (max(size * .10 * k, 1e-4),) * 3
        b.location = P if k > .02 else Vector((0, 0, -900))
    return put

def sounder(S, m, at=(0, 0, 0), turn=0.0):
    """-> group, the lever with its armature (turn about x by +PULL when the magnet pulls), the posts."""
    g = S.empty(at, "sounder")
    g.rotation_euler = (0, 0, turn)
    S.box((1.5, 2.3, .20), (0, 0, .10), m["wood"], bevel=.04, parent=g, name="board")
    S.box((.98, 1.62, .06), (0, .02, .23), m["brass"], bevel=.018, parent=g, name="plate")
    for s in (-1, 1):                                                              # two coils, wound in green silk
        x = s * .27
        S.lathe([(0, 0), (.225, 0), (.225, .045), (.10, .045), (.10, .80), (.225, .80), (.225, .845), (0, .845)], at=(x, -.38, .26), mat=m["black"], parent=g, name="bobbin")
        pr = [(.10, .046)]
        k = 34
        for i in range(k):                                                         # each turn of the wire is there
            z = .048 + .75 * i / k
            pr += [(.196, z + .0005), (.206, z + .75 / k * .3), (.206, z + .75 / k * .7), (.196, z + .75 / k * .98)]
        S.lathe(pr + [(.10, .80)], at=(x, -.38, .26), mat=m["silk"], parent=g, name="winding")
        S.cyl(.085, .05, at=(x, -.38, 1.125), mat=m["iron"], parent=g, bevel=.01, name="core")
        S.wire([(x + s * .20, -.36, .32), (x + s * .27, -.2, .27), (x + s * .30, .3, .275), (s * .46, .82, .32)], .014, mat=m["silk"], parent=g, name="lead")
    # the frame and its two stops
    for s in (-1, 1):
        S.prism([(-.12, 0), (.12, 0), (.06, 1.02), (-.06, 1.02)], .055, at=(s * .22, .42, .26), mat=m["brass"], parent=g, axis="x", bevel=.012, name="cheek")
        S.lathe([(0, 0), (.06, 0), (.06, .04), (.03, .05), (.03, .09), (0, .09)], at=(s * .25, .42, 1.20), axis="x", mat=m["steel"], parent=g, seg=24, name="pivot")
    Y = S.empty((0, .42, 1.20), "arm")
    Y.parent = g
    S.box((.075, 2.06, .11), (0, -.50, 0), m["brass"], bevel=.018, parent=Y, name="lever")                         # its end lies between the two stops of the arch
    S.cyl(.038, .42, mat=m["steel"], axis="x", parent=Y, bevel=.008, name="axle")
    S.box((.80, .20, .055), (0, -.80, -.005), m["iron"], bevel=.012, parent=Y, name="armature")
    S.cyl(.028, .30, at=(0, .42, -.02), mat=m["steel"], parent=Y, name="tail screw")
    S.lathe([(0, 0), (.07, 0), (.075, .02), (.075, .05), (.07, .07), (0, .07)], at=(0, .42, .07), mat=m["brass"], parent=Y, seg=18, name="tail nut")
    # the anvil: an arch over the lever's far end, whose screws it strikes
    S.wire([(-.20, -1.0, .20), (-.20, -1.0, 1.26), (-.12, -1.0, 1.44), (0, -1.0, 1.49), (.12, -1.0, 1.44), (.20, -1.0, 1.26), (.20, -1.0, .20)], .045, mat=m["brass"], parent=g, name="arch")
    for s in (-1, 1):                                                              # its feet, screwed to the board
        S.lathe([(0, 0), (.115, 0), (.115, .025), (.070, .045), (.070, .11), (.062, .12), (0, .12)], at=(s * .20, -1.0, .20), mat=m["brass"], parent=g, seg=32, name="foot")
    S.box((.42, .09, .07), (0, -1.0, 1.0565), m["brass"], bevel=.015, parent=g, name="anvil")                     # the lever strikes it: click
    S.cyl(.035, .28, at=(0, -1.0, 1.396), mat=m["steel"], parent=g, name="upper stop")                          # and this, let go: clack
    S.lathe([(0, 0), (.075, 0), (.08, .02), (.08, .05), (.07, .07), (0, .07)], at=(0, -1.0, 1.52), mat=m["brass"], parent=g, seg=18, name="stop nut")
    S.spring(.04, .009, 9, .34, .30, at=(0, .74, .84), mat=m["steel"], parent=g, name="spring")
    S.lathe([(0, 0), (.075, 0), (.075, .03), (.034, .05), (.034, .54), (.060, .56), (.060, .62), (0, .62)], at=(0, .74, .23), mat=m["brass"], parent=g, seg=32, name="spring post")
    a, b = post(S, g, (-.46, .90, .20), m), post(S, g, (.46, .90, .20), m)
    for x in (-.40, .40):
        for y in (-.68, .60):
            screw(S, g, (x, y, .26), .045, .04, m)
    return g, Y, (a, b)


PULL = .035


def battery(S, m, at=(0, 0, 0), n=4, step=1.25, turn=0.0):
    """Grove cells: a glass tumbler, a zinc cylinder in acid, a porous cup with its platinum strip; each joined to the next.
    -> group, the two end posts (world positions before the turn)."""
    g = S.empty(at, "battery")
    g.rotation_euler = (0, 0, turn)
    glass = S.mat("glass", "#e6f3ee", .0, wear=0)
    acid = S.mat("glass", "#cfe6c8", .0, wear=0, IOR=1.33)
    zinc = S.mat("steel", "#4b535c", .5, wear=1.0, brushed=.3)
    clay = S.mat("concrete", "#c9a88c", .85, wear=.4)
    plat = S.mat("steel", "#f4f1ea", .34, wear=0, brushed=.2)
    S.box((n * step + .5, 1.55, .16), ((n - 1) * step / 2, 0, .08), m["wood"], bevel=.03, parent=g, name="tray")
    for i in range(n):
        x = i * step
        o = S.lathe([(0, .0), (.48, .0), (.52, .03), (.53, .08), (.55, 1.18), (.56, 1.21), (.545, 1.225), (.525, 1.21), (.505, .10), (.48, .065), (0, .06)], at=(x, 0, .16), mat=glass, parent=g, name="tumbler")
        q = S.lathe([(0, .062), (.478, .067), (.502, .102), (.5185, .92), (0, .92)], at=(x, 0, .16), mat=acid, parent=g, name="acid")
        q.visible_shadow = o.visible_shadow = False
        S.lathe([(.34, .10), (.40, .10), (.405, 1.12), (.34, 1.12), (.34, .10)], at=(x, 0, .16), mat=zinc, parent=g, name="zinc")
        S.lathe([(0, .09), (.23, .09), (.25, .12), (.255, 1.26), (.225, 1.27), (.21, 1.25), (0, 1.22)], at=(x, 0, .16), mat=clay, parent=g, name="cup")
        S.prism([(-.09, 0), (.09, 0), (.09, .62), (-.09, .62)], .012, at=(x, 0, 1.24), mat=plat, parent=g, axis="y", name="platinum")
        if i < n - 1:
            S.wire([(x, 0, 1.84), (x + .15, 0, 1.96), (x + step * .45, 0, 1.94), (x + step - .37, 0, 1.70), (x + step - .37, 0, 1.24)], .04, mat=m["brass"], parent=g, name="link")
    e = (n - 1) * step
    S.box((.26, .20, .10), (e, 0, 1.86), m["brass"], bevel=.02, parent=g, name="clamp")
    P = post(S, g, (e, 0, 1.90), m, .9)
    S.box((.12, .16, .30), (-.37, 0, 1.36), m["brass"], bevel=.02, parent=g, name="clamp")
    Q = post(S, g, (-.37, 0, 1.50), m, .9)
    return g, (Q, P)


def live(S, name, points, r, colour="#ffd68a", core=None, dim=0.0):
    """A wire through which light can run: its material's strength as a function of place along it and time.
    -> object, set(t-dependent) by fn(u, t) through S.on_frame given by the caller as `run`."""
    P = np.asarray(points, float)
    o = S.wire([tuple(p) for p in P], r, mat=core, name=name)
    return o


def bolt(S, name, n=5, segs=26, r=.010, colour="#a9c4ff", power=60.0):
    """An electric arc, new on every frame: put(t, a, b, how strong 0..1)."""
    g = S.mat("glow", colour, **{"Emission Strength": power})
    objs = []
    for i in range(n):
        cu = bpy.data.curves.new(name, "CURVE")
        cu.dimensions, cu.bevel_depth, cu.bevel_resolution = "3D", r * (1 if i == 0 else .45), 2
        sp = cu.splines.new("POLY")
        sp.points.add(segs - 1)
        objs.append(S._obj(cu, f"{name}{i}", mat=g))

    def put(t, a, b, k=1.0, wild=.16, seed=0, fork=.30, bow=(0, 0, 0)):
        f = int(round(t * 30))
        a, b = np.asarray(a, float), np.asarray(b, float)
        L = np.linalg.norm(b - a)
        for i, o in enumerate(objs):
            q = np.random.RandomState((f * 131 + i * 17 + seed * 7919) % (2 ** 31))
            on = k > 0 and (i == 0 or q.uniform() < k * .8)
            u = np.linspace(0, 1, segs)
            d = np.zeros((segs, 3))
            for o_ in (2, 4, 8, 16):                                                   # crooked at every scale
                kx = np.linspace(0, 1, o_ + 1)
                d += np.stack([np.interp(u, kx, q.uniform(-1, 1, o_ + 1)) for _ in range(3)], 1) / o_ ** .85
            end = b if i == 0 else a + (b - a) * q.uniform(.3, .8) + q.uniform(-1, 1, 3) * L * fork
            P = a + (end - a) * u[:, None] + np.sin(pi * u)[:, None] ** .8 * np.asarray(bow, float) * (1 if i == 0 else .4) + d * np.sin(pi * u)[:, None] ** .7 * L * wild * 1.6
            if not on:
                P = np.tile(np.array([[0, 0, -900.0]]), (segs, 1))
            sp = o.data.splines[0]
            sp.points.foreach_set("co", np.concatenate([P, np.ones((segs, 1))], 1).astype("f4").ravel())
            sp.points.foreach_set("radius", (.55 + .45 * q.uniform(0, 1, segs) + .5 * (i == 0)).astype("f4") * max(k, .3))
            o.data.update_tag()
    return put


def shower(S, name, bursts, n=240, seed=4, floor=None, speed=(6, 22), size=.012, colour="#ffb257", power=40.0, up=.6, g=98.0, near=None, life=(.16, .62)):
    """Sparks thrown off: bursts = [(time, place, how many 0..1), ...]; they fly, fall, bounce once and go out."""
    q = np.random.RandomState(seed)
    k = len(bursts)
    d = q.normal(0, 1, (k, n, 3))
    d[..., 2] = np.abs(d[..., 2]) * up + .15
    d /= np.linalg.norm(d, axis=-1, keepdims=True)
    v = d * q.uniform(speed[0], speed[1], (k, n, 1)) * q.uniform(.3, 1, (k, n, 1))
    if near is not None:                                                           # none straight at the lens
        v[..., 1] = np.clip(v[..., 1], -near, 2 * near)
    life = q.uniform(*life, (k, n))
    keep = q.uniform(0, 1, (k, n))
    glow = S.mat("glow", colour, **{"Emission Strength": power})
    m = 2

    def fn(t):
        P, R = [], []
        for i, (t0, at_, many) in enumerate(bursts):
            for j in range(m):
                a = t - t0 - j * .003
                b = np.maximum(a, 0)[None] if np.ndim(a) else max(a, 0.0)
                p = np.asarray(at_, float) + v[i] * b * math.exp(-1.2 * b) + np.array([0, 0, -.5 * g * b * b])
                if floor is not None:
                    z = p[:, 2] - floor
                    p[:, 2] = floor + np.where(z < 0, np.abs(z) * .25 * (np.abs(z) < 6), z) + size * .5
                on = (a > 0) * (b < life[i]) * (keep[i] < many)
                P.append(p)
                R.append(size * (1 - .16 * j) * np.clip(1.15 - b / life[i], 0, 1) ** .5 * on)
        return np.concatenate(P), np.concatenate(R)
    S.points(fn, k * n * m, glow, name=name)


def office(S, m, y=3.2, wall=True):
    """A desk against a window with six panes; the glass is only air."""
    S.box((26, 11, .5), (0, -.6, -.25), m["wood"], bevel=.05, name="desk")
    if not wall:
        return
    paint = S.mat("matte", "#d8cfbb", .55, wear=.5)
    plaster = S.mat("matte", "#8c8372", .9)
    w, h, z0 = 9.6, 13.0, 1.1
    for x in (-w / 2, 0, w / 2):
        S.box((.42 if x else .30, .5, h), (x, y, z0 + h / 2), paint, bevel=.05, name="mullion")
    for k in range(4):
        S.box((w + .2, .44, .42 if k in (0, 3) else .26), (0, y, z0 + h * k / 3), paint, bevel=.05, name="bar")
    S.box((w + 1.6, 1.4, .30), (0, y - .3, z0 - .30), paint, bevel=.06, name="sill")
    for s in (-1, 1):
        S.box((14, .6, 30), (s * (w / 2 + 7.1), y + .3, 12), plaster, name="wall")
    S.box((w + .6, .6, 16), (0, y + .3, z0 + h + 8.2), plaster, name="lintel")
    S.box((w + .6, .6, 3), (0, y + .3, z0 - 1.9), plaster, name="under")


def outside(S, seed=1, sea=True):
    """What the window looks down on: a port town in the morning, soft with distance."""
    q = np.random.RandomState(seed)
    haze = S.mat("glow", "#aebccb", **{"Emission Strength": .55})
    S.box((9000, 9000, 1), (0, 4600, -90), S.mat("matte", "#7f93a6" if sea else "#6f7a6a", .5, wear=0), name="water")
    k = 260
    x, y = q.uniform(-420, 420, k), 60 + 520 * q.uniform(0, 1, k) ** .8
    h = q.uniform(26, 60, k) * (1 - y / 1500)
    walls = [S.box((1, 1, 1), (0, 0, 0), S.mat("matte", c, .9, wear=.3), name="house") for c in ("#8a4a38", "#a89a84", "#6f5a4c", "#b8b0a2")]
    P = np.stack([x, y, -88 + h / 2], 1)
    S.scatter(walls, P, np.stack([q.uniform(16, 34, k), q.uniform(16, 30, k), h], 1), name="town")
    roof = S.prism([(-.56, 0), (.56, 0), (0, .55)], 1.06, mat=S.mat("matte", "#4a4a50", .8, wear=.3), axis="x", name="roof")
    S.scatter(roof, P + np.stack([0 * x, 0 * x, h / 2], 1), np.stack([q.uniform(20, 32, k), q.uniform(18, 28, k), q.uniform(14, 24, k)], 1), name="roofs")
    if sea:
        mast = S.cyl(.5, 1.0, mat=S.mat("wood", "#3a2c22", .9), name="mast")
        n = 34
        mx, my = q.uniform(-300, 300, n), q.uniform(600, 900, n)
        S.scatter(mast, np.stack([mx, my, np.full(n, -50.0)], 1), np.stack([np.full(n, 1.6), np.full(n, 1.6), q.uniform(60, 95, n)], 1), name="masts")
    if seed == 1:                                                                  # Boston: the State House on its hill, its dome still painted (gilded only in 1874), steeples
        S.box((110, 60, 80), (-255, 560, -30), S.mat("matte", "#a05a44", .9, wear=.3), name="state house")
        S.lathe([(0, 0), (24, 0), (24, 16), (26, 18), (25, 26), (20, 35), (12, 41), (4, 44), (3, 50), (0, 52)], at=(-255, 560, 10), mat=S.mat("matte", "#a49f92", .8, wear=.3), seg=40, name="dome")
    for tx, ty, tz in (((-150, 330, 62), (118, 520, 86), (-330, 620, 74), (330, 700, 90)) if seed != 1 else ((-372, 620, 96), (-160, 700, 74), (330, 520, 66))):            # steeples, over the roofs
        S.box((15, 15, 90 + tz * .45), (tx, ty, -45 + tz * .22 - 10), S.mat("matte", "#b8b0a2", .9, wear=.3), name="tower")
        S.lathe([(0, 0), (9, 0), (7.4, 3), (0, 1.0 * (tz * .62))], at=(tx, ty, tz * .45 - 10), mat=S.mat("matte", "#3f4a48", .7), seg=8, name="spire")
    S.box((9000, 40, 170), (0, 3000, -60), haze, name="far shore")


def room(S, colour="#3a3029"):
    """The wall behind the camera, for shots that look back into the office."""
    w = S.mat("matte", colour, .95, wear=.3)
    S.box((60, .5, 34), (0, -17, 14), w, name="back wall")
    S.box((60, 24, .5), (0, -11, 30), w, name="ceiling")
    q = np.random.RandomState(3)
    book = [S.box((1, 1, 1), (0, 0, 0), S.mat("matte", c, .8), name="ledger") for c in ("#5a2a20", "#2e3a34", "#6a5232", "#2a2c3a")]
    for z in (4.5, 9, 13.5):
        S.box((22, 2.4, .35), (0, -15.6, z), S.mat("wood", "#2c1a10", .5), name="shelf")
        n = 34
        S.scatter(book, np.stack([np.linspace(-10, 10, n), np.full(n, -15.5), np.full(n, z + 1.5)], 1), np.stack([q.uniform(.3, .55, n), np.full(n, 1.6), q.uniform(2.0, 3.0, n)], 1), name="books")
