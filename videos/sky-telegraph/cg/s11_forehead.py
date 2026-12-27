"""Frederick Royce, Washington, 28 August 1859, in his own words: leaning towards the sounder, "which is against the wall", one hand on its
iron plate, his forehead "grazed a ground wire", and a man facing him saw a spark jump from his forehead to the sounder. A hand's
breadth would be too much: a few hundred volts leap no further than a finger's. So: his brow is on the wire, the sounder just past it. All of it against the red window, as he would have seen it. Decimetres."""
from _telegraph import *
from _hand import *
from _profile import *

START, END = at('sparks', 'one') - .12, at('sparks', 'storm') - .10
NOD, LEAN = -.30, -.19


def build(S):
    S.center, S.size = Vector((0, 0, 4)), 6
    m = metals(S)
    sky = Sky(S, bright=11, pace=1.4, lift=.36, stars=0)
    S.env([sky.round()])
    S.paint(sky.seen, under=True)
    S.box((26, 11, .5), (0, -.6, -.25), m["wood"], bevel=.05, name="desk")
    cloth = S.mat("matte", "#0b0908", .9, wear=0)
    P = outline(NOD, LEAN)
    K = 2.55
    base = Vector((-1.95, .6, 4.45))
    i = np.argmin(np.hypot(*(P - placed(np.array([(.385, .765)]), NOD, LEAN)[0]).T))
    F = base + Vector((P[i][0] * K - .01, -.12, P[i][1] * K))                       # his forehead
    tip = F + Vector((.27, .06, -.13))                                            # the sounder's top screw
    sz = tip.z - 1.56                                                              # the shelf it stands on
    gx = F.x + .012                                                                # the ground wire
    # the wall, and in it the window the shelf stands under
    WY, x0, x1, z0, z1 = 2.6, gx + .34 - 6.0, gx + .34 + 6.0, sz - .1, 15.5
    plaster, paint = S.mat("matte", "#3c332a", .92, wear=.3), S.mat("matte", "#8f866f", .55, wear=.5)
    for size, at_ in (((12, .5, 30), (x1 + 6, WY + .25, 10)), ((12, .5, 30), (x0 - 6, WY + .25, 10)), ((x1 - x0, .5, 3), (( x0 + x1) / 2, WY + .25, z0 - 1.5)), ((x1 - x0, .5, 12), ((x0 + x1) / 2, WY + .25, z1 + 6))):
        S.box(size, at_, plaster, name="wall")
    for x in (x0, (x0 + x1) / 2, x1):
        S.box((.30 if x in (x0, x1) else .18, .34, z1 - z0), (x, WY, (z0 + z1) / 2), paint, bevel=.04, name="mullion")
    for k in range(4):
        S.box((x1 - x0 + .3, .32, .30 if k in (0, 3) else .17), ((x0 + x1) / 2, WY, z0 + (z1 - z0) * k / 3), paint, bevel=.04, name="bar")
    S.box((x1 - x0 + .9, .9, .22), ((x0 + x1) / 2, WY - .3, z0 - .24), paint, bevel=.05, name="sill")
    # the man
    fig = relief(S, P, K, base, cloth, n=760, paint=[(placed(p, NOD, LEAN), c, l, s) for p, c, l, s in FACE])
    # the shelf against the wall, its iron plate, the sounder on it
    turn = -1.25
    d = Vector((math.sin(turn), -math.cos(turn), 0))
    at_ = Vector((tip.x, tip.y, sz)) - d
    S.box((5.6, 3.5, .30), (at_.x + 1.2, WY - 1.75, sz - .27), m["wood"], bevel=.05, name="shelf")
    for bx in (at_.x - .9, at_.x + 2.6):
        S.prism([(0, 0), (0, -2.0), (-.18, -2.0), (-2.4, -.16), (-2.4, 0)], .16, at=(bx, WY, sz - .42), mat=m["iron"], axis="x", bevel=.02, name="bracket")
    S.box((3.3, 2.7, .12), (at_.x - .10, at_.y - .1, sz - .06), m["iron"], bevel=.03, name="iron plate")
    g, Y, (pa, pb) = sounder(S, m, tuple(at_), turn)
    bpy.context.view_layer.update()
    for q in (pa, pb):
        w = g.matrix_basis @ q
        S.wire([tuple(w), (w.x + .3, w.y + .3, w.z + .15), (w.x + .6, WY - .06, w.z + 1.2), (w.x + .6, WY - .05, w.z + 9)], .022, mat=m["cotton"], name="wire")
    # his arm: the hand flat on the plate
    hand_at = Vector((tip.x + .62, -.74, sz + .045))
    hand(S, None, at=tuple(hand_at), turn=(-3, 0, -78), curl={"Index": (4, 8, 4), "Middle": (3, 8, 4), "Ring": (5, 9, 5), "Little": (6, 10, 6)}, thumb=(-16, 4, 4), spread=7, scale=.98, skin="#8a5238", coat="#0d0b0b", sleeve=1.7, bend=-10, cuff=.05)
    S.wire([(-3.2, -.05, 3.2), (-2.6, -.6, 2.7), (-1.9, -.95, 2.9), (hand_at.x - 3.05, -1.14, hand_at.z - .02)], .50, mat=cloth, name="sleeve")
    # the ground wire: down the window's bar on staples, slack where it passes his brow
    S.wire([(gx + .35, WY - .05, 14), (gx + .34, WY - .05, F.z + 3.4), (gx + .20, WY - .5, F.z + 1.9), (gx + .02, F.y + .30, F.z + .55), (gx, F.y + .02, F.z + .02), (gx + .02, F.y + .30, F.z - .60), (gx + .10, 1.4, F.z - 1.9), (gx + .12, WY - .08, sz - 1.4), (gx + .12, WY - .05, .1)], .020, mat=m["copper"], name="ground wire")
    # an oil lamp on the shelf, past the sounder: it lights his face
    lx, ly = at_.x + 2.35, 1.2
    S.lathe([(0, 0), (.50, 0), (.53, .05), (.24, .13), (.13, .40), (.34, .64), (.45, .88), (.29, 1.12), (.16, 1.2), (0, 1.2)], at=(lx, ly, sz - .12), mat=m["brass"], name="lamp")
    S.lathe([(.21, 1.2), (.27, 1.4), (.32, 1.7), (.21, 2.15), (.16, 2.8), (.15, 2.8), (.20, 2.15), (.31, 1.7), (.26, 1.4), (.20, 1.2)], at=(lx, ly, sz - .12), mat=S.mat("glass", "#fff1dd", .02, wear=0), name="chimney").visible_shadow = False
    S.ball(.11, at=(lx, ly, sz + 1.44), mat=S.mat("glow", "#ffb35a", **{"Emission Strength": 60}), name="flame").scale = (.7, .7, 2.0)
    S.light((lx - .3, ly - .9, sz + 1.7), kind="point", color="#ffa550", power=1.0, size=.25).data.energy = 26
    S.light((F.x + 3.2, -5.0, F.z + 1.2), to=(F.x - .3, 0, F.z - .3), color="#ffb878", power=.07, size=2.0)            # a breath of it on the side we see
    S.light((F.x + 1.0, 7.5, F.z + 4), to=(F.x - .6, 0, F.z - .4), color="#ff4a3c", power=1.5, size=6)                  # the sky's red on his edge
    # the spark
    j, f = at('sparks', 'jumped') + .03, at('sparks', 'forehead') - .02
    hit = [(j, .30, 1.0), (j + .46, .12, .6), (f, .40, 1.0), (f + .52, .10, .5)]
    arc = bolt(S, "arc", n=1, segs=12, r=.0085, power=260)
    dot = S.ball(.026, at=(0, 0, 0), mat=S.mat("glow", "#dfe8ff", **{"Emission Strength": 160}), name="contact")
    dot.visible_shadow = False
    lamp = S.light((0, 0, 0), kind="point", color="#bcd2ff", power=1.0, size=.08, name="flash")
    lamp.visible_glossy = lamp.visible_camera = False
    shower(S, "sparks", [(j + .02, tuple(tip), .5), (f + .02, tuple(tip), .8)], n=46, floor=sz, speed=(3, 9), size=.0024, power=360)
    c = F.lerp(tip, .5)
    S.camera([(START, dict(eye=(c.x + .05, -10.0, c.z - .1), to=(c.x - .30, 0, c.z - .62), lens=38, focus=(F.x, -.1, F.z), blur=.014)),
              (END, dict(eye=(c.x + .15, -5.9, c.z + .12), to=(c.x - .10, 0, c.z - .26), lens=42))], hand=.2)
    S.bloom, S.halation = .42, .10
    for x in (j, f):
        S.shake(x, .008, .3)
    power = lambda t: max((q * (.6 + .4 * math.sin(t * 190) ** 2) for x, d_, q in hit if x <= t < x + d_), default=0)
    back = lambda t: -.045 * sum(tw(t, x + .10, x + .22) for x in (j, f)) * (1 - .35 * tw(t, f + .55, END + .3))               # it throws his head back

    def brow(t):
        q, a_ = F - base, back(t)
        return base + Vector((q.x * math.cos(a_) + q.z * math.sin(a_), q.y, q.z * math.cos(a_) - q.x * math.sin(a_)))
    S.on_frame(lambda t: arc(t, *((tuple(brow(t)), tuple(tip), power(t)) if power(t) else ((0, 0, -900), (0, 0, -901), 0)), wild=.05, fork=.0, bow=(.0, -.01, .02)))

    def pose(t):
        k = power(t)
        lamp.location = brow(t).lerp(tip, .5) + Vector((.02, -.34, .06))
        lamp.data.energy = 62 * k
        fig.rotation_euler.y = back(t)
        dot.location = brow(t) if k else (0, 0, -900)
        dot.scale = (max(k, .01),) * 3
        Y.rotation_euler.x = PULL * (int(t * 9) % 3 == 0)
    return pose
