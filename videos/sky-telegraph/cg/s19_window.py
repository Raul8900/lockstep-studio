"""A dark bedroom now; an alarm clock on the sill; what looks like morning in the window: the same valley as in 1859, nobody camping in it.
Out through it, to the first frame."""
from _folk import *

START, END = at('loop', 'so') - .12, at('loop', 'because', edge='t1') + .08


def clock(S, at_):
    """A wind-up alarm clock, built ten times life size and shrunk: five past twelve."""
    g = S.empty(at_, "clock")
    k = 6.2
    g.scale = (1 / k,) * 3
    red = S.mat("paint", "#1d4a52", .22, wear=.4)
    chrome, dark = S.mat("chrome", wear=.4), S.mat("matte", "#101014", .5, wear=0)
    face = S.mat("matte", "#efe8d6", .55, wear=.15, **{"Emission Color": (.75, 1.0, .80, 1), "Emission Strength": .30})
    c = (0, 0, .82)
    S.lathe([(0, -.26), (.55, -.26), (.61, -.22), (.64, -.14), (.64, .18), (.60, .25), (.56, .27), (.54, .24), (.53, .17)], at=c, axis="y", mat=red, parent=g, name="case")
    S.lathe([(.53, .21), (.55, .285), (.60, .29), (.62, .25), (.61, .20)], at=c, axis="y", mat=chrome, parent=g, name="rim")
    S.cyl(.54, .02, at=(0, -.16, .82), axis="y", mat=face, parent=g, name="dial")
    for i in range(60):
        a = TAU * i / 60
        l = .06 if i % 5 == 0 else .025
        S.box((.016 if i % 5 == 0 else .006, .004, l), ((.51 - l / 2) * math.sin(a), -.172, .82 + (.51 - l / 2) * math.cos(a)), dark, rot=(0, a, 0), parent=g, name="tick")
    for i in range(12):
        a = TAU * i / 12
        S.text(str(i or 12), .125, .003, at=(.385 * math.sin(a), -.172, .82 + .385 * math.cos(a) - .0), mat=dark, font="archivo", bevel=0, parent=g)
    H, M, X = (S.empty(c, n) for n in ("hour", "minute", "second"))
    for h, L, w, y in ((H, .27, .034, -.180), (M, .42, .024, -.187), (X, .45, .006, -.194)):
        h.parent = g
        S.prism([(-w / 2, -.06), (w / 2, -.06), (w * .6, L * .7), (0, L), (-w * .6, L * .7)], .004, at=(0, y, 0), mat=S.mat("paint", "#b8302a", .3) if h is X else dark, parent=h, axis="y", name="hand")
    S.cyl(.03, .04, at=(0, -.19, .82), axis="y", mat=chrome, parent=g, name="pin")
    gl = S.cyl(.55, .01, at=(0, -.255, .82), axis="y", mat=S.mat("glass", "#ffffff", 0, wear=0), parent=g, name="glass")
    gl.visible_shadow = False
    for s in (-1, 1):                                                              # bells, legs
        b = S.lathe([(0, .20), (.09, .19), (.19, .14), (.25, .05), (.265, 0), (.255, 0), (.24, .05), (.18, .13), (.08, .175), (0, .185)], at=(s * .34, 0, 1.42), mat=chrome, parent=g, name="bell")
        b.rotation_euler = (0, s * .42, 0)
        S.wire([(s * .30, 0, 1.36), (s * .36, 0, 1.50)], .02, mat=chrome, parent=g, name="stem")
        S.wire([(s * .40, 0, .40), (s * .52, 0, .02)], .035, mat=chrome, parent=g, name="leg")
    S.wire([(0, 0, 1.44), (0, 0, 1.60)], .015, mat=chrome, parent=g, name="hammer")
    S.box((.13, .06, .06), (0, 0, 1.60), chrome, bevel=.015, parent=g, name="hammerhead")
    S.wire([(-.30, 0, 1.62), (-.22, 0, 1.84), (0, 0, 1.92), (.22, 0, 1.84), (.30, 0, 1.62)], .022, mat=chrome, parent=g, name="handle")
    return g, H, M, X


def build(S):
    camp(S, END, people=False)
    Y, Z, W = 3.18, .60, .62                                                       # the window: its wall, its sill, half its width
    white, wall = S.mat("paint", "#6f675c", .5, wear=.5), S.mat("matte", "#4a4644", .95)
    S.box((2 * W + .20, .26, .045), (-.30, Y - .06, Z - .022), white, bevel=.008, name="sill")
    for s in (-1, 1):
        S.box((.06, .10, 1.7), (-.30 + s * (W + .03), Y, Z + .85), white, bevel=.006, name="jamb")
        S.box((3, .12, 5), (-.30 + s * (W + 1.56), Y + .02, 1.6), wall, name="wall")
    S.box((2 * W, .05, .05), (-.30, Y - .02, Z + .66), white, bevel=.006, name="sash")                 # the lower half stands open
    S.box((.035, .04, 1.06), (-.30, Y, Z + 1.20), white, bevel=.004, name="bar")
    S.box((2 * W + .2, .10, .06), (-.30, Y, Z + 1.72), white, bevel=.006, name="head")
    S.box((2 * W + .2, .12, 2), (-.30, Y + .02, Z + 2.75), wall, name="over")
    S.box((2 * W + .2, .12, 1.4), (-.30, Y + .02, Z - .75), wall, name="under")
    # the room behind us, dark: nothing but the window lights it
    dark = S.mat("matte", "#3a3634", .95, wear=0)
    for size, at_ in (((8, .2, 6), (-.3, -2.2, 1.6)), ((.2, 5.6, 6), (-3.6, .5, 1.6)), ((.2, 5.6, 6), (3.0, .5, 1.6)), ((8, 5.6, .2), (-.3, .5, 4.3)), ((8, 5.55, .2), (-.3, .42, -.9))):
        S.box(size, at_, dark, name="room")
    g, H, M, X = clock(S, (-.02, Y - .10, Z))
    g.rotation_euler = (0, 0, .30)
    # a curtain, breathing
    n = 90
    u, v = np.meshgrid(np.linspace(0, 1, n), np.linspace(0, 1, n))
    net = S.mat("velvet", "#c9b9ae", .9, wear=0, **{"Transmission Weight": .25})
    for s, x0 in ((-1, -.30 - W - .10), (1, -.30 + W + .10)):
        me = bpy.data.meshes.new("curtain")
        i = np.arange(n * n).reshape(n, n)
        me.from_pydata(np.zeros((n * n, 3)).tolist(), [], np.stack([i[:-1, :-1], i[:-1, 1:], i[1:, 1:], i[1:, :-1]], -1).reshape(-1, 4).tolist())
        for f in me.polygons:
            f.use_smooth = True
        o = S._obj(me, "curtain", mat=net)

        def fn(t, V, s=s, x0=x0):
            blow = (1 - v) ** 1.5 * (.05 + .03 * np.sin(t * 1.3 + 2 * v))
            x = x0 - s * (.36 * u) * (1 - .25 * (1 - v)) - s * blow * u
            y = Y - .13 + .034 * np.sin(u * 30 + .6 * np.sin(v * 3 + t * .8)) - blow * 1.6 * (.4 + u)
            return np.stack([x, y, Z - .25 + 2.0 * v], -1).reshape(-1, 3)
        S.deform(o, fn)
    S.light((-.9, 1.5, 1.7), to=(-.05, Y - .1, .7), color="#ffd9bd", power=.030, size=.35)
    S.light((-.22, 2.30, .93), to=(-.02, Y - .1, .735), color="#ffe6cf", power=.022, size=.12)
    S.light((.75, Y - .02, 1.05), to=(-.02, Y - .1, .72), color="#ff2f3c", power=.10, size=.12)
    pas = at('loop', 'because') - .25
    chk = at('loop', 'check')
    S.camera([(START, dict(eye=(-.13, 2.34, .90), to=(-.075, 3.1, .800), lens=31, focus=(-.02, Y - .12, .73), blur=.008, roll=0)),
              (chk, dict(eye=(-.17, 2.42, .91), to=(-.10, 3.3, .845), lens=30, focus=(-.02, Y - .12, .73), blur=.007)),
              (pas, dict(eye=(-.34, 3.02, .95), to=(-.18, 6, 1.75), lens=25, focus=(0, 100, 20), blur=.0004)),
              (END, dict(FIRST, focus=(0, 100, 20), blur=0))], hand=.03, near=.01)
    S.cam.data.clip_end = 1e5
    S.bloom, S.halation = .28, .05

    def pose(t):
        m = 5 + (t - START) / 60
        M.rotation_euler.y, H.rotation_euler.y = TAU * m / 60, TAU * m / 720
        X.rotation_euler.y = TAU * (20 + math.floor((t - START) * 2) / 2 + clamp(((t - START) * 2 % 1) * 5)) / 60
    return pose
