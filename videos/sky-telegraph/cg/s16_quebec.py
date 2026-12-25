"""Quebec, 13 March 1989, a quarter to three in the morning: a winter city goes dark, district after district. Metres."""
from _sky import *
from fields import Nodes
from _camp import AIR, _grid

START, END = at('now', 'in') - .10, at('now', 'in', 2) - .10


def build(S):
    S.center, S.size = Vector((0, 900, 40)), 60
    go = at('now', 'blacked') - .12
    sky = Sky(S, bright=lambda t: 1.5 + 8 * tw(t, go, go + 1.3), pace=1.3, stars=.35, lift=.20)
    S.env([sky.round((1024, 512))])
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
        S.on_frame(lambda t: setattr(v, "default_value", -1 + 0 * t if t < go else -.10 + 1.55 * clamp((t - go) / (END - go - .25)) ** .9))
        return s, N.sub(1, N.step(N.sub(v, when), 0, .012))
    # buildings: snow on top, windows in rows
    m = bpy.data.materials.new("building")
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
    some = N.step(rnd.outputs[0], .66, .68)
    clear = N.math("EXPONENT", N.mul(N.math("MAXIMUM", N.sub(s.outputs[1], 500), 0), -1 / 1500))                      # the far ones sink into the cold air
    hue = N.new("ShaderNodeMixRGB", _in=(N.math("FRACT", N.mul(rnd.outputs[0], 37.0)), (1.0, .42, .11, 1), (1.0, .72, .42, 1)))
    glass = N.mul(pane, N.sub(1, top))
    wall = N.new("ShaderNodeMixRGB", _in=(glass, (.050, .046, .052, 1), (.004, .004, .006, 1)))
    N.set(b.inputs["Base Color"], N.new("ShaderNodeMixRGB", _in=(top, wall, (.62, .68, .80, 1))))
    N.set(b.inputs["Roughness"], N.sub(.8, N.mul(glass, .72)))
    N.set(b.inputs["Emission Color"], hue)
    N.set(b.inputs["Emission Strength"], N.mul(N.mul(N.mul(N.mul(pane, some), clear), N.sub(1, top)), N.mul(on, N.add(.10, N.mul(N.math("POWER", N.math("FRACT", N.mul(rnd.outputs[0], 91.0)), 2.5), 1.2)))))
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
            core = math.exp(-((x0 - 120) / 420) ** 2 - ((y0 - 1350) / 520) ** 2)
            tall = core > .22 or q.uniform() < .12
            for a in range(2):
                for d in range(3 if tall else 5):
                    if q.uniform() < .08:
                        continue
                    x, y = x0 + a * 38 - 26 + q.uniform(-2, 2), y0 + (d * 23 - 24 if tall else d * 14 - 28)
                    if tall:
                        h = 14 + 24 * q.uniform() ** 2 + core * (14 + 150 * q.uniform() ** 1.9)
                        C.append((q.uniform(22, 33) if h < 60 else q.uniform(19, 26), q.uniform(16, 20), h))
                        W.append(4 if h > 70 and q.uniform() < .7 else q.randint(2, 4))
                    else:
                        C.append((q.uniform(13, 27), q.uniform(9.5, 12.5), q.uniform(9, 14)))
                        W.append(q.randint(0, 2))
                    P.append((x, y, 0))
    S.scatter(kinds, np.array(P), np.array(C), turn=np.zeros(len(P)), which=np.array(W, "i4"), name="city")
    # bare trees and firs along the streets, a few steeples
    fir = S.lathe([(0, 0), (.30, .06), (.10, .45), (.17, .46), (.03, .95), (0, 1)], mat=S.mat("matte", "#1a241f", 1.0, wear=0), seg=7, name="fir")
    k = 9000
    tx, ty = np.round(q.uniform(-22, 22, k)) * 92 + 46 + q.choice([-8, 8], k) + q.normal(0, 1, k), q.uniform(150, 2600, k)
    S.scatter(fir, np.stack([tx, ty, 0 * tx], 1), q.uniform(7, 13, k), name="trees")
    spire = S.lathe([(0, 0), (.16, 0), (.16, .52), (.20, .54), (0, 1.0)], mat=S.mat("matte", "#4a5652", .7), seg=8, name="spire")
    S.scatter(spire, np.array([(-250, 640, 0), (330, 900, 0), (-520, 1500, 0), (150, 420, 0)]), np.array([62, 74, 70, 56.0]), name="spires")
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
    cy = q.uniform(330, 1900, k)
    for s in (-.8, .8):
        for lamp_, side in ((head, 1), (tail_, -1)):
            ok = np.sign(cx % 92 - 46 + 1e-6) == side
            S.scatter(S.ball(1, mat=lamp_, seg=8, name="lamp"), np.stack([cx[ok] + s, cy[ok], np.full(ok.sum(), .9)], 1), .75, name=f"cars{side}{s}")
    # hills beyond, the power lines' country
    a, r = np.radians(np.linspace(-50, 50, 600)), np.geomspace(3900, 26000, 160)
    A, R = np.meshgrid(a, r)
    X, Y = R * np.sin(A), R * np.cos(A)
    n = noise3(np.stack([X / 5200, Y / 5200, 0 * X], -1).reshape(-1, 3), 5).reshape(X.shape) + .4 * noise3(np.stack([X / 1500, Y / 1500, 0 * X], -1).reshape(-1, 3), 6).reshape(X.shape)
    Z = np.clip((R - 3900) / 4200, 0, 1) * np.maximum(300 + 620 * n, 30)
    far = 1 - np.exp(-R / 22000)[..., None]
    f1 = noise3(np.stack([X / 420, Y / 420, 0 * X], -1).reshape(-1, 3), 7).reshape(X.shape) + .7 * noise3(np.stack([X / 170, Y / 170, 0 * X], -1).reshape(-1, 3), 8).reshape(X.shape)
    wood = np.clip(.5 + 2.2 * f1 + 1.2 * np.gradient(Z, axis=1) / 40, 0, 1)                      # firs on the slopes, snow in the cuts
    _grid(S, X, Y, Z, np.array([.62, .69, .82]) * (1 - far) * (.10 + .90 * wood)[..., None], AIR * .22 * far, "hills")
    for at_, col, e in (((-30, -50, 60), "#ff6a58", 1.5), ((40, 60, 40), "#7dffb0", .5)):
        l = S.light(at_, to=(0, 40, 0), kind="sun", color=col, power=1, size=40)
        l.data.energy = e
        S.on_frame(lambda t, l=l, e=e: setattr(l.data, "energy", e * (.02 + .16 * tw(t, go, go + 1.3))))
    S.light((20, -30, 60), to=(0, 40, 0), kind="sun", color="#9fb8ff", power=1, size=2).data.energy = .20
    S.camera([(START, dict(eye=(-215, 330, 96), to=(60, 1400, 190), lens=32, blur=0)), (END, dict(eye=(-120, 470, 150), to=(105, 1400, 300), lens=29))], hand=.04, near=1)
    S.cam.data.clip_end = 1e5
    S.bloom, S.halation = .40, .08
    return lambda t: None
