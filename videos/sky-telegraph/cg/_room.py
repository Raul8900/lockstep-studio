"""Somebody's desk tonight: a lamp, a laptop, a phone on its stand, a router, one crowded power strip, a city in the window.
Everything on it is a level 0..1 the shots turn down. Decimetres; the desk's top is z = 0."""
from _sky import *

PHONE = Vector((1.35, .10, .98))


def slab(S, w, h, d, at, mat, tilt=0.0, r=.10, parent=None, name="slab"):
    """A rounded plate standing up, leaning back by tilt."""
    p = []
    for cx, cz, a0 in ((w / 2 - r, h / 2 - r, 0), (-w / 2 + r, h / 2 - r, pi / 2), (-w / 2 + r, -h / 2 + r, pi), (w / 2 - r, -h / 2 + r, 1.5 * pi)):
        p += [(cx + r * math.cos(a0 + a), cz + r * math.sin(a0 + a)) for a in np.linspace(0, pi / 2, 7)]
    o = S.prism(p, d, at=at, mat=mat, axis="y", bevel=min(.02, d * .3), parent=parent, name=name)
    o.rotation_euler.x = tilt
    return o


def glow(S, colour, k0=1.0, name="screen"):
    """A light whose strength the shot sets: put(k)."""
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    N = m.node_tree
    N.nodes.clear()
    e, o = N.nodes.new("ShaderNodeEmission"), N.nodes.new("ShaderNodeOutputMaterial")
    from stage import _rgb
    e.inputs[0].default_value = (*_rgb(colour)[:3], 1)
    N.links.new(e.outputs[0], o.inputs[0])
    s = e.inputs[1]
    s.default_value = k0
    return m, s


def picture(S, name, src, box, w, h, k=1.0, px=900):
    """A screen showing a part of a real picture (box: left, top, right, bottom as fractions) -> material, its strength."""
    from PIL import Image
    Image.MAX_IMAGE_PIXELS = None
    f = S.project / "out/cg/_maps" / f"{name}.png"
    if not f.exists():
        im = Image.open(S.project / "media" / src).convert("RGB")
        W, H = im.size
        im.crop((int(box[0] * W), int(box[1] * H), int(box[2] * W), int(box[3] * H))).resize((px, int(px * h / w)), Image.LANCZOS).save(f)
    m, s = glow(S, "#ffffff", k, name)
    N = m.node_tree
    co, mp, tx = N.nodes.new("ShaderNodeTexCoord"), N.nodes.new("ShaderNodeMapping"), N.nodes.new("ShaderNodeTexImage")
    tx.image = bpy.data.images.load(str(f))
    mp.inputs["Rotation"].default_value = (-pi / 2, 0, 0)                           # the slab stands: its x, z are the picture's u, v
    mp.inputs["Scale"].default_value = (1 / w, 1 / h, 1 / h)
    mp.inputs["Location"].default_value = (.5, .5, 0)
    N.links.new(co.outputs["Object"], mp.inputs[0])
    N.links.new(mp.outputs[0], tx.inputs[0])
    N.links.new(tx.outputs[0], next(n for n in N.nodes if n.type == "EMISSION").inputs[0])
    return m, s


def room(S, on, sky=lambda t: .5, alert=None, SX=-2.75, note=None):
    """on(what, t) -> 0..1 for "lamp", "phone", "laptop", "router", "strip", "city". alert(t) -> 0..1: a warning on the phone. SX: where the power strip's middle is."""
    S.center, S.size = Vector((0, 1, 1.5)), 5
    A = Sky(S, bright=sky, pace=1.5, lift=.34, stars=0)
    S.env([A.round()])
    S.paint(A.seen, under=True)
    wood, wall, white = S.mat("wood", "#5a3a24", .35), S.mat("matte", "#4a4d58", .95, wear=.1), S.mat("matte", "#b9b6ae", .5, wear=.1)
    black, grey, rub = S.mat("plastic", "#0c0d10", .30, wear=.1), S.mat("steel", "#8d9098", .32, wear=.1), S.mat("plastic", "#1b1c20", .6, wear=0)
    pale = S.mat("plastic", "#d8d8d4", .4, wear=.05)
    S.box((22, 12.4, .35), (0, -1.9, -.175), wood, bevel=.04, name="desk")
    Y = 4.4
    W, z0, z1 = 8.6, 2.0, 13.0
    for size, at_ in (((14, .4, 34), (W / 2 + 7, Y, 6)), ((14, .4, 34), (-W / 2 - 7, Y, 6)), ((W, .4, 12), (0, Y, z0 - 6)), ((W, .4, 9), (0, Y, z1 + 4.5))):
        S.box(size, at_, wall, name="wall")
    for x in (-W / 2, 0, W / 2):
        S.box((.22, .5, z1 - z0), (x, Y, (z0 + z1) / 2), white, bevel=.03, name="frame")
    for z in (z0, z1):
        S.box((W + .3, .6, .24), (0, Y - .05, z), white, bevel=.03, name="frame")
    puts = []                                                                       # (what, socket, strength when on)

    def lit(what, colour, k, name="led"):
        m, s = glow(S, colour, k, name)
        puts.append((what, s, k))
        return m
    # the laptop, a map on it
    S.box((3.3, 2.3, .13), (-1.55, .75, .075), grey, bevel=.05, name="laptop")
    S.box((2.9, 1.1, .02), (-1.55, 1.05, .145), rub, name="keys")
    L = S.empty((-1.55, 1.92, .14), "lid")
    L.rotation_euler.x = -.30
    slab(S, 3.3, 2.15, .07, (0, 0, 1.08), grey, parent=L, name="lid")
    m_, s_ = picture(S, "wallpaper", "earth-night.jpg", (.20, .20, .36, .40), 3.08, 1.92)                    # America's lights at night, from orbit
    puts.append(("laptop", s_, 3.4))
    slab(S, 3.08, 1.92, .012, (0, -.045, 1.09), m_, r=.04, parent=L, name="screen")
    slab(S, 1.30, 1.20, .010, (.70, -.055, 1.16), lit("laptop", "#e9edf5", 1.5, "window"), r=.05, parent=L, name="window")
    slab(S, 1.30, .11, .011, (.70, -.057, 1.70), lit("laptop", "#8f9bb3", 1.0, "bar"), r=.03, parent=L, name="bar")
    ink_ = lit("laptop", "#3d4658", .45, "ink")
    for i, w in enumerate((.80, 1.06, 1.02, .66, 1.06, .98, .40)):
        S.box((w, .006, .034), (.70 - .55 + w / 2, -.064, 1.55 - .115 * i), ink_, parent=L, name="line")
    for i, c in enumerate(("#4f8df7", "#f2b84b", "#5fc98f", "#e0645a", "#b48be8")):
        slab(S, .13, .13, .010, (-.36 + .18 * i, -.056, .25), lit("laptop", c, 1.2, "icon"), r=.03, parent=L, name="icon")
    # the phone on its stand, charging
    ph = S.empty(tuple(PHONE), "phone")
    ph.rotation_euler = (-.30, 0, -.10)
    slab(S, .80, 1.68, .085, (0, 0, 0), black, r=.12, parent=ph, name="phone")
    slab(S, .745, 1.625, .006, (0, -.044, 0), lit("phone", "#1f2f66", .8, "phone screen"), r=.10, parent=ph, name="glass")
    ink = lit("phone", "#ffffff", 5.0, "phone text")
    S.text("11:27", .24 if alert is None else .13, .004, at=(0, -.052, .44 if alert is None else .56), mat=ink, font="inter", bevel=0, parent=ph)
    if alert is None:
        for i, c in enumerate(("#ff7a59", "#ffd166", "#58d6a4", "#6aa9ff") * 2):
            slab(S, .135, .135, .004, (-.255 + .17 * (i % 4), -.052, -.42 - .19 * (i // 4)), lit("phone", c, 2.2, "app"), r=.03, parent=ph, name="app")
        slab(S, .64, .20, .004, (0, -.052, .02), lit("phone", "#7f93c8", 1.6, "note"), r=.05, parent=ph, name="note")
        if note:
            S.text(note, .092, .004, at=(0, -.058, .02), mat=lit("phone", "#0c1222", .05, "note ink"), font="inter", bevel=0, parent=ph)
    else:
        red, rs = glow(S, "#d80f14", 0, "alert")
        wt, ws = glow(S, "#ffffff", 0, "alert text")
        G = S.empty((0, 0, 0), "alert")
        G.parent = ph
        slab(S, .69, 1.08, .006, (0, -.052, -.10), red, r=.07, parent=G, name="alert")
        for y_, size, txt in ((.27, .090, "SOLAR STORM"), (.13, .064, "arrives in"), (-.29, .45, "18"), (-.52, .135, "hours")):
            S.text(txt, size, .004, at=(0, -.060, y_), mat=wt, font="inter", bevel=0, parent=G).data.space_character = .86 if txt == "18" else 1

        def warn(t):
            a = alert(t)
            rs.default_value, ws.default_value = 1.1 * a, 1.5 * a
            G.scale = (max(a, .001),) * 3
        S.on_frame(warn)
        spill = S.light((PHONE.x, PHONE.y - .7, .75), to=(PHONE.x, PHONE.y - 1.6, 0), color="#ff2a20", power=1.0, size=.5, name="its red on the desk")
        spill.visible_camera = spill.visible_glossy = False
        sheen = S.light((PHONE.x - 3.4, PHONE.y - 6.5, 6.4), to=tuple(PHONE), color="#aebfff", power=.10, size=1.7, name="a window behind us, in the glass")
        slab(S, .745, 1.625, .004, (0, -.074, 0), S.mat("glass", "#ffffff", .02, wear=0, IOR=1.45), r=.10, parent=ph, name="cover glass").visible_shadow = False
    S.box((.9, 1.0, .07), (PHONE.x, PHONE.y + .15, .035), grey, bevel=.03, name="stand")
    S.box((.5, .06, 1.15), (PHONE.x, PHONE.y + .26, .55), grey, rot=(-.30, 0, 0), bevel=.02, name="stand")
    # the lamp
    S.lathe([(0, 0), (.62, 0), (.64, .05), (.60, .10), (.08, .13), (.06, .16), (0, .16)], at=(3.5, 1.7, 0), mat=rub, name="lamp foot")
    S.wire([(3.5, 1.7, .1), (3.62, 1.75, 2.0), (3.40, 1.65, 3.5), (2.9, 1.4, 4.0)], .045, mat=rub, name="lamp arm")
    sh = S.lathe([(.10, .30), (.20, .28), (.72, -.42), (.70, -.42), (.18, .24), (.10, .26)], at=(2.72, 1.32, 3.85), mat=S.mat("plastic", "#c4502e", .35, wear=.1), name="shade")
    sh.rotation_euler = (.12, .22, 0)
    S.ball(.20, at=(2.68, 1.30, 3.66), mat=lit("lamp", "#ffd9a0", 26, "bulb"), seg=32, name="bulb")
    lamp = S.light((2.66, 1.24, 3.40), to=(1.9, .4, 0), kind="spot", angle=115, color="#ffc98a", power=1.0, size=.3, name="lamp")
    fill = S.light((2.4, .2, 4.4), kind="point", color="#ffc08a", power=1.0, size=1.2, name="lamp fill")
    scr = S.light((-1.55, 1.2, 1.4), to=(-1.4, -4, 1.6), color="#a9c8ff", power=1.0, size=1.6, name="screen light")
    pl = S.light((PHONE.x - .05, PHONE.y - .5, 1.1), to=(PHONE.x, -4, 1.2), color="#8fa8ff", power=1.0, size=.5, name="phone light")
    for q in (lamp, fill, scr, pl):
        q.visible_camera = q.visible_glossy = False
    # the router and its lights
    S.box((1.9, 1.2, .34), (-4.55, 2.3, .17), black, bevel=.08, name="router")
    for s in (-1, 1):
        S.cyl(.055, 1.9, at=(-4.55 + s * .7, 2.75, 1.15), mat=black, bevel=.02, name="antenna").rotation_euler = (.06, s * .10, 0)
    for i in range(5):
        S.box((.10, .02, .045), (-5.15 + .28 * i, 1.695, .20), lit("router", "#5dff9a", 22 if i else 10), name="led")
    # one strip feeds it all
    S.box((5.1, .62, .36), (SX + .30, -1.35, .18), pale, bevel=.07, name="strip")
    S.box((5.106, .626, .010), (SX + .30, -1.35, .205), rub, name="seam")
    for k in range(6):                                                              # its sockets, the last one empty
        x = SX - 1.15 + .72 * k
        S.box((.60, .52, .016), (x, -1.35, .362), S.mat("plastic", "#bdbdb8", .5, wear=0), bevel=.006, name="socket")
        for a_, w_, h_ in ((-.10, .035, .15), (.10, .035, .12)):
            S.box((w_, h_, .004), (x + a_, -1.31, .372), black, name="slot")
        S.cyl(.042, .004, at=(x, -1.47, .372), mat=black, name="earth")
    S.box((.42, .40, .03), (SX - 1.85, -1.35, .37), black, bevel=.01, name="switch frame")
    S.box((.32, .30, .08), (SX - 1.85, -1.35, .385), lit("strip", "#ff3a1c", 3.2, "switch"), rot=(0, .16, 0), bevel=.02, name="switch")
    ends = [(-4.6, 2.9, .1), (-1.55, 1.9, .1), (PHONE.x, PHONE.y + .5, .1), (3.5, 2.2, .1), (-6.5, 1.6, .05)]
    for i, e in enumerate(ends):
        x = SX - 1.15 + .72 * i
        S.box((.46, .40, .42 if i % 2 else .55), (x, -1.35, .36 + (.21 if i % 2 else .275)), rub if i % 2 else pale, bevel=.06, name="plug")
        top = .36 + (.42 if i % 2 else .55)
        S.wire([(x, -1.35, top), (x + .02, -1.22, top + .26), (x + .10, -.80, top + .10), (lerp(x, e[0], .25), -.52 + .06 * i, .06), (lerp(x, e[0], .7), lerp(-.5, e[1], .45), .05), e], .042, mat=rub if i % 2 else S.mat("plastic", "#c9c9c4", .5, wear=0), name="cable")
    S.box((.07, .012, .07), (SX - 1.15 + 1.44, -1.56, .62), lit("strip", "#5dff9a", 14), name="charger light")
    # the city, out of focus in the window
    q = np.random.RandomState(6)
    B = 26
    bx, bw, bh, by = np.linspace(-230, 230, B) + q.uniform(-6, 6, B), q.uniform(14, 26, B), q.uniform(28, 130, B), q.uniform(210, 420, B)
    dark = S.mat("matte", "#07080c", .9, wear=0)
    for i in range(B):
        S.box((bw[i], 10, bh[i] + 60), (bx[i], by[i], bh[i] / 2 - 42), dark, name="tower")
    P, T_ = [], []
    for i in range(B):
        for z in np.arange(-8, bh[i] - 16, 6.4):
            for x in np.arange(-bw[i] / 2 + 2.4, bw[i] / 2 - 1.5, 4.6):
                if q.uniform() < .17:
                    P.append((bx[i] + x, by[i] - 5.4, z))
                    T_.append(clamp((i + .5) / B) if False else abs(bx[i]) / 230)
    P, T_ = np.array(P), np.array(T_)
    for j, c in enumerate(("#ffa646", "#ffd08a", "#8fb4ff")):
        k = np.digitize(np.arange(len(P)) % 10, (6, 9)) == j
        S.points(lambda t, k=k: (P[k], .62 * (on("city", t) > T_[k] * .98)), int(k.sum()), S.mat("glow", c, **{"Emission Strength": 30.0}), name="windows")
    S.light((-6, -7, 7), to=(0, .5, .5), color="#7f95ff", power=.16, size=5)                                     # a breath of night, so that nothing is a hole

    def pose(t):
        for what, s, k in puts:
            v = on(what, t)
            s.default_value = k * v * ((.35 + .65 * (math.sin(t * 23 + k) > -.3)) if what == "router" else 1)
        lamp.data.energy = 3000 * on("lamp", t)
        fill.data.energy = 520 * on("lamp", t)
        scr.data.energy = 120 * on("laptop", t)
        pl.data.energy = 26 * on("phone", t)
        if alert:
            spill.data.energy = 95 * alert(t)
    S.bloom, S.halation = .34, .06
    return pose
