"""That week, machines spat fire: the sounder's coils arc and throw sparks across the desk."""
from _telegraph import *

START, END = at('field', 'telegraph', edge='t1') + .12, at('sparks', 'spark') - .22


def build(S):
    S.center, S.size = Vector((0, 0, 1)), 3
    m = metals(S)
    sky = Sky(S, bright=9, pace=1.5, lift=.26, stars=0)
    S.env([sky.round((1024, 512))])
    S.paint(sky.seen, under=True)
    office(S, m, 6.0)
    g, Y, (pa, pb) = sounder(S, m, (0, 0, 0), .55)
    bpy.context.view_layer.update()
    w = lambda p: g.matrix_basis @ Vector(p)
    A, B, C = w((-.46, .90, .52)), w((-.27, -.20, 1.05)), w((0, -1.0, 1.06))
    D, E_ = w((.46, .90, .52)), w((.27, -.38, 1.12))
    S.wire([tuple(A), tuple(A + Vector((-.5, .5, .1))), (-3.2, 3.0, .05), (-6, 4, .02)], .022, mat=m["cotton"], name="wire in")
    S.wire([tuple(D), tuple(D + Vector((.5, .4, .1))), (2.8, 3.4, .05), (6, 5, .02)], .022, mat=m["cotton"], name="wire out")
    # sheets of telegrams, one near enough to singe
    paper = S.mat("matte", "#d9caa6", .9, wear=.2)
    for x, y, r in ((-2.3, -1.4, .3), (-2.1, -1.2, .12), (2.5, .9, -.5)):
        S.box((1.5, 2.2, .012), (x, y, .012 + .012 * abs(r)), paper, rot=(0, 0, r), name="form")
    fires = at('sparks', 'machines') - .05, at('sparks', 'spat') - .02, at('sparks', 'fire') - .04, at('sparks', 'fire') + .34
    arcs = [(fires[0], .20, A, B, .55, (-.25, 0, .35)), (fires[1], .30, B, w((-.62, -.98, .24)), .9, (-.35, -.25, .1)), (fires[2], .55, A, C, 1.0, (-.34, -.34, .40)), (fires[3], .40, D, w((.62, -.70, .24)), .9, (.35, 0, .3))]
    one = bolt(S, "arc", r=.015)
    two = bolt(S, "arc2", r=.008)
    lamp = S.light((0, 0, 1.4), kind="point", color="#b4ccff", power=1.0, size=.06, name="flash")
    ember = S.light((0, -.6, .5), kind="point", color="#ff9a3c", power=1.0, size=.3, name="embers")
    lamp.visible_glossy = ember.visible_glossy = lamp.visible_camera = ember.visible_camera = False
    shower(S, "sparks", [(t + .02, tuple(b), k) for t, _, _, b, k, _ in arcs] + [(fires[2] + .22, tuple(B), .8)], n=300, floor=.0, speed=(8, 34), size=.0024, power=420, near=9.0, colour="#ffa348")
    S.light((-5, -4, 5), to=(0, 0, .8), color="#ffb070", power=.30, size=2.2)
    S.light((5, 7, 7), to=(0, 0, .8), color="#4dffa0", power=.42, size=4)
    S.light((-7, 6, 6), to=(0, 0, 1), color="#a060ff", power=.45, size=4)
    a, b = START, END
    S.camera([(a, dict(eye=(1.6, -5.2, 2.0), to=(-.05, .1, 1.0), lens=44, focus=(0, -.3, 1.0), blur=.012)), (b, dict(eye=(.7, -4.3, 1.75), to=(-.05, .1, 1.0)))], hand=.35, near=.05)
    for f in fires[1:]:
        S.shake(f, .012, .3)
    S.bloom, S.halation = .45, .10

    def strike(t, draw=True):
        L, mid = 0, None
        for i, put in enumerate((one, two)):
            live = [(t0, d, p, q, k, o) for t0, d, p, q, k, o in arcs if t0 <= t < t0 + d]
            if live:
                t0, d, p, q, k, o = live[-1]
                f = k * (.55 + .45 * math.sin(t * 173 + i) ** 2) * (1 - .5 * (t - t0) / d)
                if draw:
                    put(t, p, q, f, seed=i, bow=o)
                L, mid = max(L, f), (p + q) / 2 + Vector(o) * .6
            elif draw:
                put(t, (0, 0, -900), (0, 0, -901), 0)
        return L, mid
    S.on_frame(strike)

    def pose(t):
        L, mid = strike(t, False)
        if mid is not None:
            lamp.location = mid + Vector((0, -.25, .25))
        lamp.data.energy = 70 * L
        hot = sum(k * math.exp(-(t - t0) / .28) for t0, _, _, _, k, _ in arcs if t >= t0)
        ember.data.energy = 12 * hot
        Y.rotation_euler.x = PULL * (1 if L > 0 and int(t * 22) % 2 else 0)
    return pose
