"""That week, telegraph machines had been spitting sparks: the key's two contacts part, and the storm's current jumps the gap: a white
arc, a flame "about half the size of an ordinary jet of gas" (Springfield), "streams of fire" (Pittsburgh). Only there, where a circuit breaks."""
from _telegraph import *
from _hand import *

START, END = at('field', 'telegraph', edge='t1') + .12, at('sparks', 'one') - .12


def build(S):
    S.center, S.size = Vector((0, 0, .6)), 2.4
    m = metals(S)
    sky = Sky(S, bright=9, pace=1.5, lift=.26, stars=0)
    S.env([sky.round()])
    S.paint(sky.seen, under=True)
    office(S, m, 6.0)
    g, L, (pa, pb) = key(S, m, (0, 0, 0), .34)
    s, Y, (qa, qb) = sounder(S, m, (1.95, 2.15, 0), -.35)
    bpy.context.view_layer.update()
    k, l = g.matrix_basis, s.matrix_basis
    a, b, c, d = k @ pa, k @ pb, l @ qa, l @ qb
    S.wire([tuple(a), (a.x - .4, a.y + .5, .40), (-1.5, 2.9, .05), (-4.6, 4.4, .04)], .024, mat=m["cotton"], name="wire in")
    S.wire([tuple(b), (b.x + .25, b.y + .35, .42), (c.x - .5, c.y - .2, .30), tuple(c)], .024, mat=m["silk"], name="to the sounder")
    S.wire([tuple(d), (d.x + .4, d.y + .4, .45), (4.4, 4.4, .05), (7, 5, .04)], .024, mat=m["cotton"], name="wire out")
    paper = S.mat("matte", "#d9caa6", .9, wear=.2)
    for x, y, r in ((-1.9, .5, .3), (-1.75, .7, .12)):
        S.box((1.5, 2.2, .012), (x, y, .012 + .012 * abs(r)), paper, rot=(0, 0, r), name="form")
    gap = k @ Vector(GAP)
    w, sp, en = at('sparks', 'telegraph'), at('sparks', 'spitting'), at('sparks', 'sparks')
    fires = [(START + .22, .14, .55), (w + .12, .20, .8), (sp - .02, .30, 1.0), (en - .04, .42, 1.0), (en + .42, .20, .7)]         # the lever lifts: (when, how long it burns, how strong)
    arc = bolt(S, "arc", n=2, segs=14, r=.0075, colour="#cfdcff", power=140)
    flame = tongue(S, tuple(gap), .30)
    shower(S, "sparks", [(t + .01, tuple(gap), f) for t, _, f in fires] + [(en + .16, tuple(gap), .8)], n=170, floor=.0, speed=(4, 15), size=.0022, power=460, near=4.0, colour="#ffa348", life=(.10, .34))
    lamp = S.light(tuple(gap + Vector((-.10, -.24, .10))), kind="point", color="#cfdcff", power=1.0, size=.05, name="flash")
    ember = S.light(tuple(gap + Vector((0, -.25, .25))), kind="point", color="#ff9a3c", power=1.0, size=.25, name="fire")
    for q in (lamp, ember):
        q.visible_glossy = q.visible_camera = False
    S.light((-5, -4, 5), to=(0, 0, .5), color="#ffb070", power=.30, size=2.2)
    S.light((5, 7, 7), to=(0, 0, .5), color="#4dffa0", power=.42, size=4)
    S.light((-7, 6, 6), to=(0, 0, .6), color="#c060ff", power=.45, size=4)
    S.camera([(START, dict(eye=(-1.35, -3.35, 1.25), to=(.22, .30, .74), lens=42, focus=tuple(gap), blur=.010)),
              (END, dict(eye=(-.80, -2.25, .92), to=(.10, .02, .56), lens=44))], hand=.3, near=.05)
    for f, _, k_ in fires[2:4]:
        S.shake(f, .008, .3)
    S.bloom, S.halation = .45, .10
    H = hand(S, L, at=(-.10, -.94, .160), turn=(-14, 0, 10), curl=REST, thumb=(30, 20, 20), spread=3, bend=6)
    away = lambda t: tw(t, en + .02, en + .13) * (1 - .25 * tw(t, en + .3, END))                # the big one throws his hand off it
    hammer = Vector((0, -.46, -.18))                                               # the hammer's tip, on the lever

    def burn(t):
        return max((f * (1 - .45 * (t - a) / d) * (.72 + .28 * math.sin(t * 171) ** 2) for a, d, f in fires if a <= t < a + d), default=0.0)

    def lift(t):
        """The lever: down just before each break, then up, and held off by the operator's start."""
        a = -.012
        for t0, d, f in fires:
            a = a * (1 - tw(t, t0 - .10, t0 - .05)) + DOWN * .16 * tw(t, t0 - .10, t0 - .05) if t < t0 else a if t > t0 + d + .22 else -.012 - .115 * f * tw(t, t0, t0 + .05) * (1 - tw(t, t0 + d, t0 + d + .2))
        return a

    def strike(t):
        f = burn(t)
        tip = k @ (Vector((0, .18, .47)) + Matrix.Rotation(lift(t), 3, "X") @ hammer)
        arc(t, *((tuple(gap), tuple(tip), f) if f else ((0, 0, -900), (0, 0, -901), 0)), wild=.10, fork=.05, bow=(-.012, -.02, 0))
        flame(t, f)
    S.on_frame(strike)

    def pose(t):
        f = burn(t)
        L.rotation_euler.x = lift(t)
        H.location = (-.10 + .16 * away(t), -.94 - .42 * away(t), .160 + .40 * away(t))
        lamp.data.energy = 16 * f
        ember.data.energy = 5.5 * sum(q * math.exp(-(t - a) / .25) for a, _, q in fires if t >= a)
        Y.rotation_euler.x = PULL * (0 if f else 1)                                # broken here, the line lets the sounder go
    return pose
