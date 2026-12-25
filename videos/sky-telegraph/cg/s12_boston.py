"""Boston, the next morning: sun on the desk, and the key taps out a strange request."""
from _telegraph import *

START, END = at('sparks', 'storm') - .10, at('talk', 'battery', edge='t1') + .22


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


def desk(S, m):
    office(S, m, 5.2)
    outside(S, 1)
    # the State House's front: a white colonnade over arches, a pediment, rows of windows
    white, dark = S.mat("matte", "#d9d3c6", .8, wear=.2), S.mat("matte", "#2a2624", .5, wear=0)
    S.scatter(S.cyl(1.7, 30, mat=white, name="column"), np.array([(-255 + 7.6 * (i - 3.5), 525, -10.0) for i in range(8)]), 1.0, turn=np.zeros(8), name="colonnade")
    S.box((66, 8, 5), (-255, 526, 7.5), white, name="entablature")
    S.box((66, 8, 3), (-255, 526, -26), white, name="balcony")
    S.box((58, 1, 28), (-255, 529.4, -10), dark, name="loggia")
    S.prism([(-28, 0), (28, 0), (0, 13)], 8, at=(-255, 545, 10), mat=white, axis="y", name="pediment")
    S.box((114, 62, 3), (-255, 560, 10), white, name="cornice")
    W = np.array([(-255 + s_ * x, 529.5, z) for s_ in (-1, 1) for x in (38, 48) for z in (-46, -26, -6)], float)
    S.scatter(S.box((4.4, 1.2, 9), (0, 0, 0), dark, name="pane"), W, 1.0, turn=np.zeros(len(W)), name="panes")
    S.scatter(S.box((6.2, .8, 11), (0, 0, 0), white, name="casing"), W + [0, .3, 0], 1.0, turn=np.zeros(len(W)), name="casings")
    k, L, (pa, pb) = key(S, m, (0, 0, 0), -.16)
    bpy.context.view_layer.update()
    a, b = k.matrix_basis @ pa, k.matrix_basis @ pb
    S.wire([tuple(a), (a.x - .5, a.y + .3, .40), (a.x - 1.4, a.y + 1.2, .05), (-4.5, 2.6, .04), (-8, 2.9, .04)], .024, mat=m["silk"], name="wire")
    S.wire([tuple(b), (b.x + .4, b.y + .4, .38), (b.x + 1.2, b.y + 1.5, .05), (3.0, 3.3, .04), (3.3, 4.7, .9)], .024, mat=m["silk"], name="wire")
    paper = S.mat("matte", "#8f8468", .9, wear=.2)
    for x, y, r in ((-2.6, -.7, .22), (-2.5, -.55, .10), (2.2, -1.1, -.28)):
        S.box((1.7, 2.5, .012), (x, y, .012 + .02 * abs(r)), paper, rot=(0, 0, r), name="form")
    S.wire([(1.7, -1.9, .10), (2.6, -.4, .10)], .045, mat=S.mat("wood", "#c08a3a", .4), name="pencil")
    # an inkwell
    S.lathe([(0, 0), (.34, 0), (.36, .04), (.36, .34), (.20, .44), (.17, .56), (.20, .58), (.13, .58), (.13, .40), (0, .10)], at=(-1.65, 1.6, 0), mat=S.mat("glass", "#a8c8c0", .02, wear=0), name="inkwell")
    return L


def morning(S, dim=1.0):
    S.sky(height=14, turn=.9, strength=.46 * dim)
    s = S.light((7.5, 8.2, 7.2), to=(0, 0, .4), kind="sun", color="#ffd59a", power=1, size=1.2)
    s.data.energy = 9.0 * dim
    S.light((-6, -6, 6), to=(0, 0, .3), color="#9fbbe0", power=.35, size=5)
    S.motes(90, box=(6, 7, 3.7), r=.006, power=.8)


def build(S):
    S.center, S.size = Vector((0, 0, .6)), 3
    m = metals(S)
    L = desk(S, m)
    morning(S)
    mid = at('talk', 'please') - .3
    S.camera([(START, dict(eye=(2.15, -5.1, 2.1), to=(.05, .15, .62), lens=42, focus=(0, -.6, .55), blur=.010)),
              (mid, dict(eye=(1.85, -3.75, 1.3), to=(.05, -.12, .52), lens=46, blur=.010)),
              (END, dict(eye=(1.55, -3.15, 1.02), to=(.06, -.30, .46), lens=48, focus=(.1, -.62, .5)))], hand=.2, near=.05)
    S.bloom, S.halation = .32, .06

    def pose(t):
        L.rotation_euler.x = DOWN * (max(down(EARLY, t), down(TAPS, t)) - .15) * 1.15
    return pose
