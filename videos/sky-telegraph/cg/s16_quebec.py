"""Quebec, 13 March 1989, a quarter to three in the morning: the Chateau Frontenac on its cliff, floodlit over the old town, and the
city behind it, go dark district after district. Metres. The hotel is drawn after its plan (long wings, round turrets, a tall middle
tower, steep copper roofs), not measured."""
from _sky import *
from fields import Nodes
from _camp import AIR, _grid

START, END = at('now', 'in', 3) - .10, at('now', 'in', 5) - .10

C0 = Vector((20, 640, 40))                                                          # where the hotel stands


def chateau(S, wall, globe, solid, go):
    copper, stone = S.mat("matte", "#3c6156", .55, wear=.5), S.mat("concrete", "#6a625a", .95, wear=.6)

    def hip(x0, x1, y0, y1, z, h, over=.8):
        """A steep hipped roof with a short ridge along its longer side."""
        x0, x1, y0, y1 = x0 - over, x1 + over, y0 - over, y1 + over
        w, d = x1 - x0, y1 - y0
        k = min(w, d) / 2 * .86
        a = [(x0 + k, (y0 + y1) / 2 - .8, z + h), (x1 - k, (y0 + y1) / 2 - .8, z + h), (x1 - k, (y0 + y1) / 2 + .8, z + h), (x0 + k, (y0 + y1) / 2 + .8, z + h)] if w >= d else \
            [((x0 + x1) / 2 - .8, y0 + k, z + h), ((x0 + x1) / 2 + .8, y0 + k, z + h), ((x0 + x1) / 2 + .8, y1 - k, z + h), ((x0 + x1) / 2 - .8, y1 - k, z + h)]
        me = bpy.data.meshes.new("roof")
        me.from_pydata([(x0, y0, z), (x1, y0, z), (x1, y1, z), (x0, y1, z)] + a, [], [(0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7), (4, 5, 6, 7)])
        S._obj(me, "roof", loc=tuple(C0), mat=copper)

    def block(x0, x1, y0, y1, z0, z1, h):
        S.box((x1 - x0, y1 - y0, z1 - z0), tuple(C0 + Vector(((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2))), wall, name="wing")
        S.box((x1 - x0 + 1.6, y1 - y0 + 1.6, 1.0), tuple(C0 + Vector(((x0 + x1) / 2, (y0 + y1) / 2, z1))), stone, name="cornice")
        hip(x0, x1, y0, y1, z1 + .5, h)

    def turret(x, y, r, z0, z1, h):
        S.lathe([(0, z0), (r, z0), (r, z1), (0, z1)], at=(C0.x + x, C0.y + y, C0.z), mat=wall, seg=28, name="turret")
        S.lathe([(0, z1 + h), (.35, z1 + h * .94), (r * .5, z1 + h * .42), (r * 1.14, z1 + .4), (r * 1.14, z1 - .5), (0, z1 - .5)], at=(C0.x + x, C0.y + y, C0.z), mat=copper, seg=28, name="cap")
    block(-64, 58, -9, 10, 0, 30, 17)                                               # the river front
    block(-64, -45, 10, 62, 0, 30, 17)
    block(40, 58, 10, 70, 0, 33, 17)
    block(-38, -23, -13, 11, 0, 38, 19)                                             # two pavilions on it
    block(20, 34, -13, 11, 0, 38, 19)
    block(-19, 17, 16, 44, 0, 66, 25)                                               # the middle tower
    for x in (-19, 17):
        for y in (16, 44):
            turret(x, y, 4.4, 40, 70, 15)
    block(-5, 3, 26, 34, 88, 95, 9)
    turret(-64, -9, 8.5, 0, 34, 21)
    turret(58, -9, 9.5, 0, 38, 23)
    turret(-30.5, -13, 3.2, 22, 41, 11)
    turret(27, -13, 3.2, 22, 41, 11)
    dorm = [(x - 1.7, x + 1.7, -8.6, -2, 30.4, 35.4) for x in np.arange(-54, 56, 6.4) if not (-41 < x < -20 or 17 < x < 37)]
    for x0, x1, y0, y1, z0, z1 in dorm:                                            # dormers along the roof
        S.box((x1 - x0, y1 - y0, z1 - z0), tuple(C0 + Vector(((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2))), wall, name="dormer")
        S.prism([(-2.2, 0), (2.2, 0), (0, 4.2)], y1 - y0 + .8, at=tuple(C0 + Vector(((x0 + x1) / 2, (y0 + y1) / 2, z1))), mat=copper, axis="y", name="gable")
    for x, y, z in ((-52, 2, 30), (-12, 4, 30), (8, 4, 30), (46, 2, 30), (-12, 30, 72), (10, 30, 72)):
        S.box((2.4, 3.6, 19), tuple(C0 + Vector((x, y, z + 11))), wall, name="stack")
    # the cliff and the high town behind it: rock where it is steep, snow where it is not
    X, Y = np.meshgrid(np.linspace(-2300, 2300, 1150), np.concatenate([np.linspace(470, 700, 230), np.linspace(706, 3700, 130)]))
    n = lambda f, k: noise3(np.stack([X * f, Y * f, 0 * X], -1).reshape(-1, 3), k).reshape(X.shape)
    d = Y - brink(X) + 12 * n(1 / 38, 1) + 5 * n(1 / 11, 2)
    u = np.clip(d / 34, 0, 1)
    Z = high(X) * (u * u * (3 - 2 * u)) + 2.2 * n(1 / 7, 3) * np.sin(pi * u) - .4
    steep = np.clip((np.hypot(*np.gradient(Z, Y[:, 0], X[0])) - .55) / .5, 0, 1)[..., None]
    snow, rock = np.array([.62, .68, .80]), np.array([.060, .052, .050]) * (1 + .5 * n(1 / 4, 4))[..., None]
    _grid(S, X, Y, Z, snow * (1 - steep) + rock * steep, 0 * snow, "cliff")
    # the terrace along its edge, its row of lamps
    S.box((250, 13, 1.0), (C0.x + 2, C0.y - 47, C0.z + .3), S.mat("matte", "#8a93a4", .9), name="terrace")
    x = np.arange(-112, 122, 11.0)
    S.scatter(S.cyl(.16, 5.0, mat=S.mat("iron", "#15151a", .5), name="post"), np.stack([C0.x + x, 0 * x + C0.y - 52, 0 * x + C0.z + 3.2], 1), 1.0, name="posts")
    S.scatter(globe, np.stack([C0.x + x, 0 * x + C0.y - 52, 0 * x + C0.z + 6.1], 1), .75, name="terrace lamps")
    # floodlights at its foot: out with the rest of the hill
    off = at('now', 'dark') - .03
    for x, w in ((-58, 1), (-30, 1.2), (0, 1), (27, 1.2), (52, 1)):
        l = S.light(tuple(C0 + Vector((x, -21, 1.2))), to=tuple(C0 + Vector((x * .98, 0, 22))), color="#ffb469", power=1, size=5, name="flood")
        S.on_frame(lambda t, l=l, w=w, x=x: setattr(l.data, "energy", 15500 * w * (t < off + .10 * hash01(x))))
    for x in (-15, 13):
        l = S.light(tuple(C0 + Vector((x, 3, 47))), to=tuple(C0 + Vector((x * .5, 26, 78))), color="#ffc27e", power=1, size=4, name="flood")
        S.on_frame(lambda t, l=l: setattr(l.data, "energy", 12000 * (t < off + .16)))


hash01 = lambda x: (math.sin(x * 12.9898) * 43758.5453) % 1.0
# the town stands on two levels: the low one along the river, the high one on the cliff, higher still towards the Citadel (left)
high = lambda x: C0.z + 34 * np.clip((-np.asarray(x, float) - 300) / 420, 0, 1) ** 1.5 - 14 * np.clip((np.asarray(x, float) - 330) / 500, 0, 1)
brink = lambda x: 535 + 26 * np.sin((np.asarray(x, float) - 30) / 260) * np.clip((np.abs(np.asarray(x, float) - 30) - 190) / 120, 0, 1)


def level(x, y):
    """The ground's height."""
    u = np.clip((np.asarray(y, float) - brink(x) - 6) / 34, 0, 1)
    return high(x) * u * u * (3 - 2 * u)


def build(S):
    S.center, S.size = Vector((0, 900, 40)), 60
    go, dk = at('now', 'people') - .10, at('now', 'dark')
    sky = Sky(S, bright=lambda t: 1.5 + 8 * tw(t, go, go + 1.3), pace=1.3, stars=.35, lift=.20)
    S.env([sky.round()])
    S.paint(sky.seen, under=True)
    q = np.random.RandomState(13)
    wave = [None]

    def lit(N, P):
        """1 while the power is on at this place, 0 after: the dark arrives from the hills, block by block."""
        s = N.new("ShaderNodeSeparateXYZ", out=None, _in=(P,))
        cell = N.new("ShaderNodeCombineXYZ", _in=(N.math("FLOOR", N.mul(s.outputs[0], 1 / 260)), N.math("FLOOR", N.mul(s.outputs[1], 1 / 300)), 0))
        r = N.new("ShaderNodeTexWhiteNoise", out=0, _in=(cell,))
        when = N.add(N.mul(N.sub(3600, s.outputs[1]), 1 / 3300), N.mul(r, .34))
        v = N.value(0)
        S.on_frame(lambda t: setattr(v, "default_value", -1 + 0 * t if t < go else -.10 + 1.55 * clamp((t - go) / (dk + .55 - go)) ** .9))
        return s, N.sub(1, N.step(N.sub(v, when), 0, .012))
    # buildings: snow on top, windows in rows
    def facade(name, brick, some_):
        m = bpy.data.materials.new(name)
        m.use_nodes = True
        N = Nodes(m.node_tree)
        b = next(n for n in m.node_tree.nodes if n.type == "BSDF_PRINCIPLED")
        geo = N.new("ShaderNodeNewGeometry", out=None)
        s, on = lit(N, geo.outputs["Position"])
        nn = N.new("ShaderNodeSeparateXYZ", out=None, _in=(geo.outputs["True Normal"],))
        top = N.step(nn.outputs[2], .4, .6)
        xs = N.step(N.math("ABSOLUTE", nn.outputs[0]), .4, .6)
        along = N.add(N.mul(s.outputs[1], xs), N.mul(s.outputs[0], N.sub(1, xs)))
        fu, fv = N.mul(along, 1 / 2.7), N.mul(s.outputs[2], 1 / 3.3)
        c = N.new("ShaderNodeCombineXYZ", _in=(N.math("FLOOR", fu), N.math("FLOOR", fv), N.math("FLOOR", N.mul(N.add(s.outputs[1], N.mul(s.outputs[0], 1.7)), 1 / 24))))
        rnd = N.new("ShaderNodeTexWhiteNoise", out=None, _in=(c,))
        fx, fy = N.math("FRACT", fu), N.math("FRACT", fv)
        pane = N.mul(N.mul(N.step(fx, .16, .22), N.sub(1, N.step(fx, .78, .84))), N.mul(N.step(fy, .28, .34), N.sub(1, N.step(fy, .78, .84))))
        some = N.step(rnd.outputs[0], some_, some_ + .02)
        clear = N.math("EXPONENT", N.mul(N.math("MAXIMUM", N.sub(s.outputs[1], 500), 0), -1 / 1500))                      # the far ones sink into the cold air
        hue = N.new("ShaderNodeMixRGB", _in=(N.math("FRACT", N.mul(rnd.outputs[0], 37.0)), (1.0, .42, .11, 1), (1.0, .72, .42, 1)))
        glass = N.mul(pane, N.sub(1, top))
        wall = N.new("ShaderNodeMixRGB", _in=(glass, brick, (.004, .004, .006, 1)))
        N.set(b.inputs["Base Color"], N.new("ShaderNodeMixRGB", _in=(top, wall, (.62, .68, .80, 1))))
        N.set(b.inputs["Roughness"], N.sub(.8, N.mul(glass, .72)))
        N.set(b.inputs["Emission Color"], hue)
        N.set(b.inputs["Emission Strength"], N.mul(N.mul(N.mul(N.mul(pane, some), clear), N.sub(1, top)), N.mul(on, N.add(.10, N.mul(N.math("POWER", N.math("FRACT", N.mul(rnd.outputs[0], 91.0)), 2.5), 1.2)))))
        return m

    def lamps(name, colour, e):
        g_ = bpy.data.materials.new(name)
        g_.use_nodes = True
        N = Nodes(g_.node_tree)
        b = next(n for n in g_.node_tree.nodes if n.type == "BSDF_PRINCIPLED")
        _, on = lit(N, N.new("ShaderNodeNewGeometry", out=None).outputs["Position"])
        N.set(b.inputs["Base Color"], (.02, .02, .02, 1))
        N.set(b.inputs["Emission Color"], colour)
        N.set(b.inputs["Emission Strength"], N.mul(on, e))
        return g_
    m = facade("building", (.050, .046, .052, 1), .66)
    def solid(parts):
        """Boxes (x0, x1, y0, y1, z0, z1) and gables as one shape, in a unit cube standing on z = 0."""
        V, F = [], []
        for q_ in parts:
            x0, x1, y0, y1, z0, z1, *g = q_
            i = len(V)
            V += [(x, y, z) for z in (z0, z1) for x, y in ((x0, y0), (x1, y0), (x1, y1), (x0, y1))]
            F += [(i, i + 1, i + 5, i + 4), (i + 1, i + 2, i + 6, i + 5), (i + 2, i + 3, i + 7, i + 6), (i + 3, i, i + 4, i + 7)]
            if g:                                                                  # a pitched roof, its ridge along x
                V += [(x0, (y0 + y1) / 2, z1 + g[0]), (x1, (y0 + y1) / 2, z1 + g[0])]
                F += [(i + 4, i + 5, i + 9, i + 8), (i + 6, i + 7, i + 8, i + 9), (i + 5, i + 6, i + 9), (i + 7, i + 4, i + 8)]
            else:
                F += [(i + 4, i + 5, i + 6, i + 7)]
        me = bpy.data.meshes.new("house")
        me.from_pydata(V, [], F)
        return S._obj(me, "house", mat=m)
    h_ = .5
    kinds = [solid([(-h_, h_, -h_, h_, 0, .74, .26)]),
             solid([(-h_, h_, -h_, 0, 0, .72, .28), (-.12, h_, 0, h_, 0, .60, .2)]),
             solid([(-h_, h_, -h_, h_, 0, .93), (-.30, .02, -.2, .22, .93, 1.0), (.14, .34, -.30, -.08, .93, .97)]),
             solid([(-h_, h_, -h_, h_, 0, .80), (-.5, .1, -.5, .5, .80, .95), (-.25, -.05, -.1, .1, .95, 1.0)]),
             solid([(-h_, h_, -h_, h_, 0, .34), (-.36, .36, -.40, .40, .34, .80), (-.24, .24, -.28, .28, .80, .95), (-.05, .05, -.05, .05, .95, 1.06)])]
    P, C, W = [], [], []
    for i in range(-22, 23):
        for j in range(0, 46):
            x0, y0 = i * 92, 210 + j * 84
            if 480 < y0 < 640 or (480 < y0 < 770 and -190 < x0 < 250):                   # the cliff, and the hotel's own ground
                continue
            for d in (0, 1, 3, 4):                                                  # closed rows of steep-roofed houses, three or four floors, yards behind them: a town of the 1700s and 1800s, and what grew round it
                run_ = q.uniform(9.5, 13)
                for a in range(5):
                    if q.uniform() < .05:
                        continue
                    x, y = x0 + a * 15.2 - 30.4, y0 + d * 14 - 28
                    flat = y0 > 1100 and q.uniform() < .30
                    C.append((15.6, q.uniform(10.5, 11.5), q.uniform(11, 21) if flat else run_ + q.uniform(-1.6, 1.6)))
                    W.append(q.randint(2, 4) if flat else q.randint(0, 2))
                    P.append((x, y, float(level(x, y))))
    for x, y, w, d, h, k in ((172, 905, 24, 20, 82, 4), (-440, 1780, 40, 30, 126, 2), (-700, 1500, 34, 26, 84, 3), (-250, 1650, 46, 20, 52, 2), (420, 1500, 40, 24, 44, 3)):        # the few towers there were: the Price building, Complexe G, two hotels, a hospital
        P.append((x, y, float(level(x, y))))
        C.append((w, d, h))
        W.append(k)
    S.scatter(kinds, np.array(P), np.array(C), turn=np.zeros(len(P)), which=np.array(W, "i4"), name="city")
    # bare trees and firs along the streets, a few steeples
    fir = S.lathe([(0, 0), (.30, .06), (.10, .45), (.17, .46), (.03, .95), (0, 1)], mat=S.mat("matte", "#1a241f", 1.0, wear=0), seg=7, name="fir")
    k = 1100
    tx, ty = np.round(q.uniform(-22, 22, k)) * 92 + 46 + q.choice([-8, 8], k) + q.normal(0, 1, k), q.uniform(150, 2600, k)
    ok = ~((ty > 480) & (ty < 780) & (tx > -190) & (tx < 250))
    S.scatter(fir, np.stack([tx, ty, level(tx, ty)], 1)[ok], q.uniform(7, 13, k)[ok], name="trees")
    # chimneys, and a lamp on every corner of the near streets
    near = [(p, c) for p, c, w in zip(P, C, W) if w < 2 and p[1] < 1000]
    S.scatter(S.box((1.5, 1.2, 4.0), (0, 0, 0), S.mat("matte", "#4a2a20", .9), name="chimney"), np.array([(p[0] + s_ * c[0] * .36, p[1], p[2] + c[2] * .98) for p, c in near for s_ in (-1, 1)]), 1.0, turn=np.zeros(2 * len(near)), name="chimneys")
    globe = S.ball(1, mat=lamps("lamp", (1.0, .60, .24, 1), 34), seg=10, name="globe")
    lx_, ly_ = np.meshgrid(np.arange(-9, 10) * 92 + 46 + 9.5, np.arange(160, 1500, 28.0))
    ok = ~((ly_ > 470) & (ly_ < 620)) & ~((ly_ > 480) & (ly_ < 770) & (lx_ > -190) & (lx_ < 250))
    S.scatter(globe, np.stack([lx_[ok], ly_[ok], level(lx_[ok], ly_[ok]) + 7.5], 1), .55, name="street lamps")
    chateau(S, facade("chateau", (.30, .155, .085, 1), .42), globe, solid, go)
    spire = S.lathe([(0, 0), (.16, 0), (.16, .52), (.20, .54), (0, 1.0)], mat=S.mat("matte", "#4a5652", .7), seg=8, name="spire")
    S.scatter(spire, np.array([(x, y, float(level(x, y))) for x, y in ((-236, 800), (300, 860), (-520, 1300), (-330, 400))]), np.array([58, 64, 62, 46.0]), name="spires")
    # the streets: snow under orange lamps
    g = bpy.data.materials.new("street")
    g.use_nodes = True
    N = Nodes(g.node_tree)
    b = next(n for n in g.node_tree.nodes if n.type == "BSDF_PRINCIPLED")
    geo = N.new("ShaderNodeNewGeometry", out=None)
    s, on = lit(N, geo.outputs["Position"])
    line = lambda v, step, off, wid: N.math("EXPONENT", N.mul(N.math("POWER", N.div(N.mul(N.sub(N.math("FRACT", N.add(N.mul(v, 1 / step), off)), .5), step), wid), 2), -1))
    lx, ly = line(s.outputs[0], 92, .5 + 46 / 92 + .02, 11), line(s.outputs[1], 84, .5 - 210 / 84 + .48, 10)
    dot_x, dot_y = N.add(.35, line(s.outputs[1], 28, 0, 7)), N.add(.35, line(s.outputs[0], 28, 0, 7))
    N.set(b.inputs["Base Color"], (.70, .77, .90, 1))
    N.set(b.inputs["Roughness"], .9)
    N.set(b.inputs["Emission Color"], (1.0, .47, .13, 1))
    N.set(b.inputs["Emission Strength"], N.mul(on, N.add(.012, N.mul(N.add(N.mul(lx, dot_x), N.mul(ly, dot_y)), .42))))
    S.box((5200, 4300, .2), (0, 2150, -.1), g, name="snow")
    # cars still moving on the snow; a hospital's few windows
    head, tail_ = (S.mat("glow", c, **{"Emission Strength": e}) for c, e in (("#fff0cf", 26), ("#ff2a18", 9)))
    k = 90
    cx = np.round(q.uniform(-8, 9, k)) * 92 + 46 + q.choice([-3.2, 3.2], k)
    cy = np.where(q.uniform(0, 1, k) < .6, q.uniform(250, 455, k), q.uniform(820, 1700, k))
    cz = level(cx, cy) + .9
    for s in (-.8, .8):
        for lamp_, side in ((head, 1), (tail_, -1)):
            ok = np.sign(cx % 92 - 46 + 1e-6) == side
            S.scatter(S.ball(1, mat=lamp_, seg=8, name="lamp"), np.stack([cx[ok] + s, cy[ok], cz[ok]], 1), .75, name=f"cars{side}{s}")
    # hills beyond, the power lines' country
    a, r = np.radians(np.linspace(-50, 50, 600)), np.geomspace(3900, 26000, 160)
    A, R = np.meshgrid(a, r)
    X, Y = R * np.sin(A), R * np.cos(A)
    n = noise3(np.stack([X / 5200, Y / 5200, 0 * X], -1).reshape(-1, 3), 5).reshape(X.shape) + .4 * noise3(np.stack([X / 1500, Y / 1500, 0 * X], -1).reshape(-1, 3), 6).reshape(X.shape)
    Z = np.clip((R - 3900) / 4200, 0, 1) * np.maximum(110 + 205 * n, 16)                    # the Laurentians from here: a low, long line
    far = 1 - np.exp(-R / 11000)[..., None]
    f1 = noise3(np.stack([X / 420, Y / 420, 0 * X], -1).reshape(-1, 3), 7).reshape(X.shape) + .7 * noise3(np.stack([X / 170, Y / 170, 0 * X], -1).reshape(-1, 3), 8).reshape(X.shape)
    wood = np.clip(.5 + 2.2 * f1 + 1.2 * np.gradient(Z, axis=1) / 40, 0, 1)                      # firs on the slopes, snow in the cuts
    _grid(S, X, Y, Z, np.array([.62, .69, .82]) * (1 - far) * (.10 + .90 * wood)[..., None], AIR * .22 * far, "hills")
    for at_, col, e in (((-30, -50, 60), "#ff6a58", 1.5), ((40, 60, 40), "#7dffb0", .5)):
        l = S.light(at_, to=(0, 40, 0), kind="sun", color=col, power=1, size=40)
        l.data.energy = e
        S.on_frame(lambda t, l=l, e=e: setattr(l.data, "energy", e * (.02 + .16 * tw(t, go, go + 1.3))))
    S.light((20, -30, 60), to=(0, 40, 0), kind="sun", color="#9fb8ff", power=1, size=2).data.energy = .20
    S.camera([(START, dict(eye=(-128, 212, 60), to=(14, 640, 108), lens=41, blur=0)), (END, dict(eye=(-62, 262, 88), to=(18, 640, 128), lens=38))], hand=.04, near=1)
    S.cam.data.clip_end = 1e5
    S.bloom, S.halation = .40, .08
    return lambda t: None
