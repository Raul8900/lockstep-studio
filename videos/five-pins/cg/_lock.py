"""The lock, in millimetres, to the dimensions of a common five-pin house lock (docs/sources.md): plug 12.7 mm across,
first pin 5.87 mm from the face, pins 3.97 mm apart, one depth step 0.381 mm. x runs into the lock from its face (0),
z up, the camera's side is -y. The near half of the housing and of the cylinder are separate, so it can be opened.

Nothing about the pins is keyframed: tip() rides the key's profile, so whatever key goes in, at whatever depth, the
pins stand where they would."""
from stage import *

STEP, PITCH, FIRST, R = 0.381, 3.967, 5.87, 6.35
XS = [FIRST + PITCH * i for i in range(5)]
MINE, WRONG, NEARLY = [3, 7, 2, 8, 4], [6, 3, 5, 2, 7], [3, 7, 2, 7, 4]
TIP = 26.9                                           # the end of a key's blade
LINE = R                                             # the height every cut has to reach
CAP = 19.4                                           # where the springs push against
REST = -1.9                                          # a pin's tip with no key in
LEN = [4.191 + STEP * d for d in MINE]               # the lower halves: cut to this key
DRIVER, PR = 5.0, 1.45
root = lambda d: 8.509 - STEP * d


def profile(cuts, x):
    """Height of the key's edge above its back, x mm from the shoulder."""
    h = min(8.7, (TIP - x) * 1.45 + 0.9)             # the blank, and the slope at its tip
    for i, d in enumerate(cuts):
        h = min(h, root(d) + max(0.0, abs(x - XS[i]) - 0.55) * 0.84)
    return h


def tip(cuts, i, back):
    """Where pin i's tip stands when the key is drawn `back` mm out."""
    best = REST
    for k in range(-7, 8):
        u = k / 7 * PR
        x = XS[i] + back + u
        if x < TIP:
            best = max(best, -R + profile(cuts, x) - max(0.0, abs(u) - 0.45) * 0.95)
    return best


# what the video says has to be true of the model: the right key puts all five cuts on the line, the near miss exactly
# one of them (a single depth step off), the wrong key none
_off = lambda cuts: [round(tip(cuts, i, 0) + LEN[i] - LINE, 3) for i in range(5)]
assert all(abs(d) < 0.005 for d in _off(MINE)), f"the right key leaves cuts off the line: {_off(MINE)}"
assert [abs(d) > 0.005 for d in _off(NEARLY)] == [False, False, False, True, False], f"the near miss: {_off(NEARLY)}"
assert all(abs(d) > 0.3 for d in _off(WRONG)), f"the wrong key: {_off(WRONG)}"


def round_the_pins(r=PR + 0.10, y=-0.10, a=-0.6, b=27.4):
    """The line every cut must reach, as light would draw it: along the edge of the cylinder, and round each pin."""
    pts = [(a, y, LINE)]
    for x in XS:
        t0 = math.asin(-y / r)
        pts += [(x - r * math.cos(t), -r * math.sin(t), LINE) for t in [t0 + (pi - 2 * t0) * k / 24 for k in range(25)]]
    return pts + [(b, y, LINE)]


class Lock:
    def __init__(S_, S, keys=("mine",), front=True, line=0.075):
        S_.S = S
        shell_m, plug_m = S.mat("gunmetal", "#4a4f59", 0.36, wear=0.03, brushed=0.35), S.mat("brass", "#d3a050", 0.28, wear=0.03, brushed=0.45)
        # housing: a round body with the tower the springs live in
        body, a0 = 10.4, math.asin(5.0 / 10.4)
        arc = [(body * math.sin(a), body * math.cos(a)) for a in [a0 + (TAU - 2 * a0) * k / 90 for k in range(91)]]
        outline = [(5.0, 21.0)] + arc + [(-5.0, 21.0)]
        def halves(o, name):
            out = []
            for side in (1, -1):
                h = o.copy(); h.data = o.data.copy(); S.col.objects.link(h); h.name = name + ("_back" if side > 0 else "_front")
                S.cut(h, S.box((80, 40, 80), at=(13, -20 * side, 5)))
                S.finish(h, 0.10, 30, 3)
                out.append(h)
            bpy.data.objects.remove(o)
            return out
        shell = S.prism(outline[::-1], 27.0, at=(13.5, 0, 0), axis="x", mat=shell_m, name="shell")
        S.cut(shell, S.cyl(R + 0.03, 60, at=(13, 0, 0), axis="x"), *[S.cyl(PR + 0.07, CAP - 2, at=(x, 0, (CAP + 2) / 2)) for x in XS])
        S_.shell_back, S_.shell_front = halves(shell, "shell")
        plug = S.cyl(R, 26.6, at=(13.3, 0, 0), axis="x", mat=plug_m, name="plug")
        slot = S.prism([(-1.08, -8), (1.08, -8), (1.08, -4.1), (0.55, -3.6), (0.55, -2.7), (1.08, -2.2), (1.08, 2.35), (-1.08, 2.35)], 80, at=(13, 0, 0), axis="x")
        S.cut(plug, slot, *[S.cyl(PR + 0.07, 12, at=(x, 0, REST + 6)) for x in XS])
        S_.plug_back, S_.plug_front = halves(plug, "plug")
        bore = S.mat("bronze", "#1d1712", 0.55, wear=0)                       # oiled and dark inside: a bright bore makes the pins look like glass
        for h in (S_.plug_back, S_.plug_front):
            h.data.materials.append(bore); k = len(h.data.materials) - 1
            for f in h.data.polygons:
                q = h.data.vertices[f.vertices[0]].co
                if abs(f.normal.z) < .5 and any(abs(math.hypot(h.data.vertices[v].co.x + 13.3 - x, h.data.vertices[v].co.y) - PR - .07) < .02 for x in XS for v in f.vertices[:1]) and all(any(abs(math.hypot(h.data.vertices[v].co.x + 13.3 - x, h.data.vertices[v].co.y) - PR - .07) < .02 for x in XS) for v in f.vertices):
                    f.material_index = k
        face = S.lathe([(R + 0.25, 0), (9.4, 0), (10.2, 0.5), (10.2, 1.2), (R + 0.25, 1.2), (R + 0.25, 0)], at=(-1.2, 0, 0), axis="x", mat=plug_m, bevel=0.08, name="rose")
        S_.rose = face
        S_.front = S.empty(name="front"); S_.shell_front.parent = S_.front; S_.rose.parent = S_.front
        S_.rotor = S.empty(name="rotor")
        S_.plug_back.parent = S_.plug_front.parent = S_.rotor
        S_.pins, S_.drivers, S_.springs, S_.glow = [], [], [], []
        for i, x in enumerate(XS):
            m = S.mat("gold", "#f0a92e", 0.25, wear=0.02 + i * 1e-3, brushed=0.55)
            L = LEN[i]
            p = S.lathe([(0, 0), (0.42, 0.0), (PR, 1.0), (PR, L), (0, L)], at=(x, 0, 0), mat=m, bevel=0.15, seg=72, name=f"pin{i}")
            p.parent = S_.rotor
            d = S.lathe([(0, 0), (PR, 0), (PR, DRIVER - 0.5), (PR * 0.72, DRIVER), (0, DRIVER)], at=(x, 0, 0), mat=S.mat("steel", "#cfd6e0", 0.23, wear=0.02 + i * 1e-3, brushed=0.55), bevel=0.15, seg=72, name=f"driver{i}")
            s = S.spring(1.18, 0.17, 7.5, 12.5, 3.6, at=(x, 0, 0), mat=S.mat("steel", rough=0.2, wear=0.1))
            S_.pins.append(p); S_.drivers.append(d); S_.springs.append(s)
            sk = S.socket(m, "Emission Strength"); m.node_tree.nodes["Principled BSDF"].inputs["Emission Color"].default_value = (0.42, 0.17, 0.015, 1)
            S_.glow.append(sk)
            S.anchor(f"cut{i}", p, (0, -PR, L)); S.anchor(f"line{i}", None, (x, -PR, LINE)); S.anchor(f"pin{i}", p, (0, -PR, L * 0.45))
        S_.lines = {}
        for name, col in (("red", "#ff2a16"), ("green", "#1fff7a")):
            m = S.mat("glow", col, **{"Base Color": (0, 0, 0, 1)})
            o = S.wire(round_the_pins(), line, mat=m, smooth=False, name=name)
            S_.lines[name] = (o, *S.wipe(m, col))
            o.hide_render = True
            S.anchor(f"{name}_end", None, (29.0, -PR, LINE))
        S_.keys = {}
        for k in keys:
            S_.keys[k] = S_.key(*{"mine": (MINE, "brass", "#e9b85c"), "wrong": (WRONG, "nickel", "#aeb4bd"), "nearly": (NEARLY, "nickel", "#aeb4bd")}[k], k)

    def key(S_, cuts, kind, color, name):
        """A key: blade cut to `cuts`, milled groove, round bow with a hole."""
        S, m = S_.S, S_.S.mat(kind, color, 0.27, wear=0.02, brushed=0.7)
        xs = [-3.0 + (TIP + 3.0) * k / 299 for k in range(300)]
        top = [(x, -R + profile(cuts, x)) if x > 1.0 else (x, -R + 8.7) for x in xs]
        blade = S.prism([(-3.0, -R), (TIP - 0.6, -R), (TIP - 0.1, -R + 0.6)] + top[::-1], 1.95, axis="y", mat=m, name=name + "_blade", smooth=25)
        S.cut(blade, S.box((40, 1.0, 0.85), at=(8.0, -1.2, -3.15)), S.box((40, 1.0, 0.7), at=(8.0, 1.2, -4.6)))
        S.finish(blade, 0.09, 25, 3)
        ring = lambda rx, rz, cx, cz, n, sg=1: [(cx + rx * math.cos(sg * TAU * i / n), cz + rz * math.sin(sg * TAU * i / n)) for i in range(n)]
        bow = S.prism(ring(11.5, 10.5, -14.0, -2.0, 96), 2.3, axis="y", mat=m, holes=[ring(2.6, 2.6, -21.0, -2.0, 48, -1)], name=name + "_bow")
        S.finish(bow, 0.35, 30, 4)
        inner = S.prism(ring(8.4, 7.4, -13.0, -2.0, 96), 2.75, axis="y", mat=m, name=name + "_boss"); S.finish(inner, 0.2, 30, 3)
        g = S.empty(name=name)
        g.parent = S_.rotor
        for o in (blade, bow, inner):
            o.parent = g
        g["cuts"] = cuts
        return g

    # ------------------------------------------------------------- posing, called from pose(t)
    def set(S_, key=None, back=0.0, turn=0.0, lift=None, part=0.0, drop=1.0, open_=1.0, cylinder=False, way=(0, -3, -34)):
        """key: which key and how far (mm) it is still drawn out; turn: the cylinder's angle in degrees; lift: extra
        height per pin; part: a gap opened between the halves; drop 0..1: springs held off (0) or pressing (1);
        open_: how far the near half has moved away (0 closed, 1 gone); cylinder: but keep the cylinder whole (True, or
        0..1 as its near half comes into place, from `way`)."""
        for k, g in S_.keys.items():
            g.location.x = -back if k == key else -400
        cuts = {"mine": MINE, "wrong": WRONG, "nearly": NEARLY}.get(key)
        for i in range(5):
            z = tip(cuts, i, back) if cuts else REST
            z += lift[i] if lift else 0
            S_.pins[i].location.z = z
            top = z + LEN[i] + part
            d = max(top, LINE) if turn else top
            d = lerp(max(d, LINE + 0.15), d, drop) if drop < 1 else d
            S_.drivers[i].location.z = d
            sp = S_.springs[i]
            sp.obj.location.z = d + DRIVER - 0.05
            sp.stretch(CAP - d - DRIVER + 0.05)
        S_.rotor.rotation_euler.x = math.radians(turn)
        # the near half comes towards us, then lifts away out of the top of the frame
        off = Vector((-4 * open_, -13 * E.out2(clamp(open_ * 2.2)), 75 * E.in2(clamp((open_ - 0.18) / 0.82))))
        S_.front.location = off
        for o in (S_.shell_front, S_.rose):
            o.hide_render = open_ > 0.99
        k = float(cylinder)
        # it waits there while hidden: a jump in a frame that shows would smear across it as motion blur
        S_.plug_front.location = Vector((13.3, 0, 0)) + (off if k == 0 and open_ < 0.9999 else Vector(way) * (1 - k))
        S_.plug_front.hide_render = open_ > 0.99 and k == 0

    def light(S_, name, k, a=-0.6, b=27.4):
        """The line of light at the height the cuts must reach: k its strength, from x = a to x = b."""
        o, sk, lo, hi = S_.lines[name]
        lo.default_value, hi.default_value = a, b
        o.hide_render = k < 0.01 or b - a < 0.02
        sk.default_value = 22.0 * k


def face(S):
    """Light for the shots that look at the lock's front: a big soft card for the face to reflect, and a warm glow deep
    in the keyhole, as if something were alive in there. The first frame of the video and its last."""
    S.light((-46, -44, 34), to=(0, 0, 0), power=0.24, color="#ffe6c4", size=34)
    S.light((-60, 30, 6), to=(0, 0, 0), power=0.34, color="#a9c8ff", size=26)
    a = S.track(S.light((9, 0, 5.4), to=(-4, 0, -1), power=0, color="#ff9a2e", size=1.6).data, "energy")
    m = S.mat("glow", "#ffb347", **{"Emission Strength": 0.0}); g = S.socket(m, "Emission Strength")
    back = S.cyl(6.0, 0.2, at=(27.4, 0, 0), axis="x", mat=m, name="lamp")       # behind the pins, seen only through the keyhole
    def lit(k):
        """How bright it is in there, 0..1."""
        a.energy, g.default_value, back.hide_render = 2600 * k, 9 * k, k < .01
    return lit


# the keyhole, passed through at speed: the end of the loop and the start of the hook are one move
HOLE_IN = dict(eye=(-52, -3.2, 1.6), to=(0, 0, -1.4), lens=82, blur=.0035, focus=(-1, 0, 0))
HOLE = dict(eye=(-43, -5, 2.5), to=(0, 0, -1.2), lens=82, blur=.0035, focus=(-1, 0, 0))


def world(S, floor=True):
    """The set every shot shares: one warm key, one cool rim, a low fill, a dark matt ground."""
    r = S.rig("studio", center=(13, 0, 5), size=30, floor_z=-16, floor=floor, floor_mat=S.mat("matte", "#050608", 0.7, wear=0, **{"Specular IOR Level": 0.12}))
    S.exposure, S.look, S.bloom = 0.15, "High Contrast", 0.30
    return r
