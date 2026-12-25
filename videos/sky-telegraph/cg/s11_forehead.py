"""A spark leapt from one operator's forehead: a man in profile against the red window, bent to his sounder. Decimetres."""
from _telegraph import *
from _profile import *

START, END = at('sparks', 'spark') - .22, at('sparks', 'storm') - .10


def build(S):
    S.center, S.size = Vector((0, 0, 4)), 6
    m = metals(S)
    sky = Sky(S, bright=11, pace=1.4, lift=.36, stars=0)
    S.env([sky.round((1024, 512))])
    S.paint(sky.seen, under=True)
    office(S, m, 7.0)
    cloth = S.mat("matte", "#0b0908", .9, wear=0)
    P = outline()
    K = 2.55
    base = Vector((-1.75, .6, 4.55))
    fig = relief(S, P, K, base, cloth, n=760, paint=[(placed(p), c, l, s) for p, c, l, s in FACE])
    # the arm, resting on the desk by the key
    S.wire([(-3.0, .1, 2.6), (-2.7, -.5, 1.2), (-1.7, -.6, .55), (-.4, -.55, .42), (.35, -.5, .36)], .46, mat=cloth, name="sleeve")
    skin = S.mat("flesh", "#8a5238", .6)
    S.wire([(.15, -.5, .38), (.55, -.5, .46), (.95, -.5, .42)], .21, mat=skin, name="wrist")
    palm = S.ball(1, at=(1.02, -.50, .42), mat=skin, name="palm")
    palm.scale = (.34, .30, .17)
    for j, (dy, l, up) in enumerate(((-.27, .52, .16), (-.10, .66, .20), (.07, .64, .19), (.22, .52, .14))):         # fingers, half closed on the board's edge
        S.wire([(1.18, -.5 + dy * .8, .46), (1.18 + l * .45, -.5 + dy, .46 + up), (1.18 + l * .85, -.5 + dy, .36 + up * .4), (1.18 + l, -.5 + dy, .24)], .070, mat=skin, name="finger")
    S.wire([(.92, -.74, .40), (1.10, -.92, .34), (1.34, -.98, .24)], .080, mat=skin, name="thumb")
    S.wire([(.10, -.5, .37), (.24, -.5, .40)], .30, mat=S.mat("matte", "#c9c0ae", .9), name="cuff")
    g, Y, (pa, pb) = sounder(S, m, (2.45, .3, 0), -1.25)
    bpy.context.view_layer.update()
    tip = g.matrix_basis @ Vector((0, -1.0, 1.56))
    # the forehead: the point of the outline nearest the brow
    i = np.argmin(np.hypot(*(P - turned(turned([(.385, .765)], -.24, np.array([-.12, -.10])), -.13, np.array([-.3, -2.4]))[0]).T))
    F = base + Vector((P[i][0] * K - .015, -.10, P[i][1] * K))
    # an oil lamp turned low, behind him
    S.lathe([(0, 0), (.62, 0), (.66, .06), (.30, .16), (.16, .5), (.42, .8), (.56, 1.1), (.36, 1.4), (.2, 1.5), (0, 1.5)], at=(-4.6, 3.4, 0), mat=m["brass"], name="lamp")
    ch = S.lathe([(.26, 1.5), (.34, 1.75), (.40, 2.1), (.26, 2.7), (.20, 3.5), (.19, 3.5), (.25, 2.7), (.39, 2.1), (.33, 1.75), (.25, 1.5)], at=(-4.6, 3.4, 0), mat=S.mat("glass", "#fff1dd", .02, wear=0), name="chimney")
    ch.visible_shadow = False
    S.ball(.13, at=(-4.6, 3.4, 1.95), mat=S.mat("glow", "#ffb35a", **{"Emission Strength": 60}), name="flame").scale = (.7, .7, 2.0)
    S.light((-4.6, 3.2, 2.2), kind="point", color="#ff9e4a", power=1.0, size=.2).data.energy = 60
    S.light((3, 7.5, 9), to=(-1, 0, 5), color="#ff4a3c", power=1.6, size=6)
    t0 = at('sparks', 'leapt') + .02
    arc = bolt(S, "arc", n=3, segs=44, r=.017, power=90)
    dot = S.ball(.10, at=(0, 0, 0), mat=S.mat("glow", "#dfe8ff", **{"Emission Strength": 120}), name="contact")
    dot.visible_shadow = False
    lamp = S.light((0, 0, 0), kind="point", color="#bcd2ff", power=1.0, size=.10, name="flash")
    lamp.visible_glossy = lamp.visible_camera = False
    hit = [(t0, .16, 1.0), (t0 + .24, .10, .7), (at('sparks', 'forehead') - .02, .34, 1.0), (at('sparks', 'forehead') + .42, .07, .5)]
    shower(S, "sparks", [(t0 + .02, tuple(tip), .7), (hit[2][0] + .02, tuple(tip), 1.0)], n=190, floor=0, speed=(7, 27), size=.0034, power=320)
    S.anchor("arc", offset=tuple((F + tip) / 2))
    a, b = START, END
    S.camera([(a, dict(eye=(.7, -13.6, 4.6), to=(.15, 0, 4.4), lens=36, focus=(0, 0, 4.4), blur=.02)), (b, dict(eye=(.55, -10.6, 4.7), to=(.25, 0, 4.3)))], hand=.2)
    S.bloom, S.halation = .45, .10
    for x in hit[:1] + hit[2:3]:
        S.shake(x[0], .010, .3)

    power = lambda t: max((f * (.6 + .4 * math.sin(t * 190) ** 2) for x, d, f in hit if x <= t < x + d), default=0)
    back = lambda t: -.075 * sum(tw(t, x, x + .09) for x, _, f in hit if f == 1.0) * (1 - .35 * tw(t, hit[2][0] + .35, b))       # his head goes back

    def brow(t):
        q, a_ = F - base, back(t)
        return base + Vector((q.x * math.cos(a_) + q.z * math.sin(a_), q.y, q.z * math.cos(a_) - q.x * math.sin(a_)))
    S.on_frame(lambda t: arc(t, brow(t) if power(t) else (0, 0, -900), tip if power(t) else (0, 0, -901), power(t), wild=.10, fork=.12, bow=(.62, -.1, .10)))

    def pose(t):
        k = power(t)
        lamp.location = brow(t).lerp(tip, .32) + Vector((.15, -.75, .1))
        lamp.data.energy = 620 * k
        fig.rotation_euler.y = back(t)
        dot.location = brow(t) if k else (0, 0, -900)
        dot.scale = (max(k, .01),) * 3
        Y.rotation_euler.x = PULL * (int(t * 9) % 3 == 0)
    return pose
