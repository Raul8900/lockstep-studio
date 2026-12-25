"""Boston, the next morning: sun on the desk, and the key taps out a strange request, a spark at its contact and light down the
line with every stroke."""
from _telegraph import *
from _wire import live_wire

START, END = at('sparks', 'so') - .08, at('talk', 'battery', edge='t1') + .22


def morse(words, t0, unit=.058):
    """When the key is down: [(from, to), ...]."""
    code = dict(zip("ABCDEFGHIJKLMNOPQRSTUVWXYZ", ".- -... -.-. -.. . ..-. --. .... .. .--- -.- .-.. -- -. --- .--. --.- .-. ... - ..- ...- .-- -..- -.-- --..".split()))
    out, t = [], t0
    for ch in words:
        if ch == " ":
            t += 4 * unit
            continue
        for d in code[ch]:
            n = 1 if d == "." else 3
            out.append((t, t + n * unit))
            t += (n + 1) * unit
        t += 2 * unit
    return out


def down(marks, t, soft=.012):
    return max((clamp((t - a) / soft) * clamp((b + soft - t) / soft) for a, b in marks if a <= t <= b + soft), default=0.0)


TAPS = morse("CUT OFF YOUR BATTERY", at('talk', 'please') - .10, .046)
EARLY = morse("PO PO BN", at('sparks', 'boston') - .3, .052)


def boston(S):
    """What names the town: a white wooden steeple in tiers on a brick tower, as the Old North Church had, and ships' masts."""
    white, brick, dark = S.mat("matte", "#e6e0d2", .7, wear=.15), S.mat("matte", "#8a4632", .9, wear=.3), S.mat("matte", "#23262b", .5, wear=0)
    x, y = -128, 380
    S.box((21, 21, 112), (x, y, -46), brick, name="tower")
    for w, z0, z1 in ((23, 9, 12), (15.5, 12, 29), (18, 29, 31.4), (11.5, 31.4, 44), (13.6, 44, 46)):
        S.box((w, w, z1 - z0), (x, y, (z0 + z1) / 2), white, name="tier")
    for w, z, h in ((15.5, 20, 11), (11.5, 37.6, 8)):
        for s_ in (-1, 1):
            S.box((w * .24, .6, h), (x + s_ * w * .22, y - w / 2 - .1, z), dark, name="louvre")
    S.lathe([(0, 46), (5.6, 46), (4.6, 50), (.5, 86), (0, 87)], at=(x, y, 0), mat=white, seg=8, name="spire")
    S.lathe([(0, 86), (.35, 86), (.35, 91), (1.3, 92), (.3, 93.4), (.2, 97), (0, 97)], at=(x, y, 0), mat=S.mat("brass", "#d09a48", .3), seg=16, name="vane")
    spar = S.mat("wood", "#2c2119", .9)
    for sx, sy, k in ((34, 430, 1.0), (150, 400, 1.1), (-30, 520, 1.05)):
        for q_, h in ((-17, 104), (0, 118), (16, 98)):
            S.cyl(.62, h * k, at=(sx + q_, sy, -88 + h * k / 2), mat=spar, name="mast")
            for f, w in ((.62, 21), (.78, 15), (.90, 10)):
                S.box((w, .5, .6), (sx + q_, sy - .5, -88 + h * k * f), spar, rot=(0, .04, 0), name="yard")


def desk(S, m, line=True):
    office(S, m, 5.2)
    outside(S, 2)
    boston(S)
    k, L, (pa, pb) = key(S, m, (0, 0, 0), -.16)
    bpy.context.view_layer.update()
    a, b = k.matrix_basis @ pa, k.matrix_basis @ pb
    S.wire([tuple(a), (a.x - .5, a.y + .3, .40), (a.x - 1.4, a.y + 1.2, .05), (-4.5, 2.6, .04), (-8, 2.9, .04)], .024, mat=m["silk"], name="wire")
    if line:
        S.wire([tuple(p) for p in out(b)], .024, mat=m["silk"], name="wire")
    paper = S.mat("matte", "#8f8468", .9, wear=.2)
    for x, y, r in ((-2.6, -.7, .22), (-2.5, -.55, .10), (2.2, -1.1, -.28)):
        S.box((1.7, 2.5, .012), (x, y, .012 + .02 * abs(r)), paper, rot=(0, 0, r), name="form")
    S.wire([(1.7, -1.9, .10), (2.6, -.4, .10)], .045, mat=S.mat("wood", "#c08a3a", .4), name="pencil")
    # an inkwell
    S.lathe([(0, 0), (.34, 0), (.36, .04), (.36, .34), (.20, .44), (.17, .56), (.20, .58), (.13, .58), (.13, .40), (0, .10)], at=(-1.65, 1.6, 0), mat=S.mat("glass", "#a8c8c0", .02, wear=0), name="inkwell")
    return (L, b) if not line else L


out = lambda b: [tuple(b), (b.x + .4, b.y + .4, .38), (b.x + 1.2, b.y + 1.5, .05), (3.0, 3.3, .04), (3.3, 4.7, .9)]


def morning(S, dim=1.0):
    S.sky(height=14, turn=.9, strength=.46 * dim)
    s = S.light((7.5, 8.2, 7.2), to=(0, 0, .4), kind="sun", color="#ffd59a", power=1, size=1.2)
    s.data.energy = 9.0 * dim
    S.light((-6, -6, 6), to=(0, 0, .3), color="#9fbbe0", power=.35, size=5)
    S.motes(90, box=(6, 7, 3.7), r=.006, power=.8)


def build(S):
    S.center, S.size = Vector((0, 0, .6)), 3
    m = metals(S)
    L, b = desk(S, m, line=False)
    S.sky(height=12, turn=.9, strength=.36)
    S.light((5.2, 8.6, 6.2), to=(0, 0, .4), kind="sun", color="#ffb866", power=1, size=.9).data.energy = 15
    S.light((-6, -6, 6), to=(0, 0, .3), color="#9fbbe0", power=.26, size=5)
    S.motes(120, box=(6, 7, 3.7), r=.006, power=1.0)
    _, run = live_wire(S, out(b)[:-1] + [(3.3, 4.55, .62), (3.32, 4.75, 1.03), (3.4, 5.3, 1.5), (3.4, 6.2, 1.9), (3.4, 9, 3)], .017, base="#2a4a38", name="line", metal=False)
    k = Matrix.Rotation(-.16, 4, "Z") @ Vector((0, -.28, .30))                       # where the hammer meets the anvil
    dot = S.ball(.022, at=tuple(k), mat=S.mat("glow", "#dfe8ff", **{"Emission Strength": 90}), name="contact")
    flash = S.light(tuple(k + Vector((.10, -.22, .06))), kind="point", color="#bcd2ff", power=1.0, size=.05, name="flash")
    flash.visible_glossy = flash.visible_camera = False
    b_, p_ = at('sparks', 'boston'), at('talk', 'please')
    strokes = [a for a, _ in EARLY + TAPS]
    shower(S, "sparks", [(a, tuple(k), .5) for a in strokes[::2]], n=26, floor=.0, speed=(3, 13), size=.0030, power=300, near=5.0, colour="#ffc070")
    S.camera([(START, dict(eye=(1.05, -2.25, .86), to=(.05, -.10, .50), lens=46, focus=tuple(k), blur=.010)),
              (b_ + .15, dict(eye=(1.55, -3.55, 1.22), to=(.04, .10, .74), lens=40, focus=(0, -.5, .5), blur=.007)),
              (p_ - .15, dict(eye=(1.10, -2.75, .98), to=(.03, -.12, .58), lens=43, blur=.009)),
              (END, dict(eye=(.62, -1.75, .66), to=(.02, -.26, .37), lens=48, focus=tuple(k), blur=.010))], hand=.2, near=.05)
    S.bloom, S.halation = .40, .10

    def pose(t):
        q = max(down(EARLY, t), down(TAPS, t))
        L.rotation_euler.x = DOWN * (q - .15) * 1.15
        dot.scale = (max(q, .01),) * 3
        flash.data.energy = 2.6 * q
        run(99, 1, 0, (.25 if t > b_ - .3 else 0) + 9 * q)
    return pose
