"""The telegraph office in Washington, the night of 28 August 1859, for the four shots that are in it. Frederick Royce leaned towards the
sounder, "which is against the wall", his forehead "grazed a ground wire", and a man facing him saw a spark jump from his forehead to
the sounder; it "stunned me for an instant". So his brow is on the wire, the sounder just past it, and the window is red with the
aurora. His face is nobody's: no portrait of him was found. Decimetres; he faces -x, turned a little to us."""
from _telegraph import *
from _face import *

YAW, LEAN = -54, 15
PLACE = Matrix.Rotation(math.radians(YAW), 4, "Z") @ Matrix.Rotation(math.radians(LEAN), 4, "X")
BROW = Vector((-.22, -1.345, 3.65))
F = PLACE @ BROW                                            # his forehead, on the wire
TIP = F + Vector((-.46, -.03, -.11))                                                # the sounder's top screw: under five centimetres off
C = F + Vector((.40, 0, -.52))                                                     # the middle of the first frame
N_ = (F + TIP) / 2 + Vector((.27, 0, -.15))                                        # the gap itself
FIRST = dict(eye=(N_.x - 1.22, N_.y - 4.45, N_.z + .18), to=tuple(N_), lens=86, focus=(F.x + .15, F.y - .20, F.z - .10), blur=.012)     # the first frame, and the last: the spark, and one eye on it
MAN = dict(eye=(C.x - 1.7, C.y - 9.6, C.z + .35), to=(C.x - .02, C.y, C.z + .02), lens=86, focus=(F.x + .35, F.y - .35, F.z - .3), blur=.02)     # the man
WY = 4.2
place = lambda a: Matrix.Rotation(math.radians(YAW - 4 * a), 4, "Z") @ Matrix.Rotation(math.radians(LEAN - 11 * a), 4, "X")    # his body, thrown back by a
NECK = Matrix.Translation((0, .15, 1.80))
nodded = lambda b: NECK @ Matrix.Rotation(math.radians(-16 * b), 4, "X") @ NECK.inverted()                                      # his head on it, by b


class Town(Sky):
    """The sky over the town, straight up into it: near the point where all the rays close they thin out into a deep, even red; no point, no disc."""

    def seen(self, t, w, h, cam=None, aa=1):
        a = super().seen(t, w, h, cam, aa)
        c = np.asarray(self.S.view() if cam is None else cam, "f8").reshape(4, 3).copy()
        ca, sa = math.cos(self.lift), math.sin(self.lift)
        for i in range(1, 4):
            x, y, z = c[i]
            c[i] = (x, y * ca - z * sa, y * sa + z * ca)
        _, r, u, f = c
        D, fl = np.array([*self.k["lean"], 1.0]), np.linalg.norm(f)
        z = D @ f / fl
        if z < .02:
            return a
        px, py = np.meshgrid((np.arange(w) + .5) * 2 / w - 1 - D @ r / z * fl, ((np.arange(h) + .5) * 2 - h) / w - D @ u / z * fl)
        R = np.hypot(px, py) * (1 + .22 * np.sin(3 * np.arctan2(py, px) + 1.1) + .12 * np.sin(5 * np.arctan2(py, px) - .6))
        k = smooth(R, .10, .62)[..., None].astype("f4")
        red = self.strength(t) / 9.5 * np.exp(-(R / .75) ** 2)[..., None].astype("f4") * np.array([.34, .030, .040], "f4")
        return a * (.10 + .90 * k) + red * (1 - .55 * k)


def washington(S, hit, fear, jerk, look, wink=(), lit=None, bright=lambda t: 8.5, singed=False, town=False, jaw=lambda t: 0.0, shaved=False, crown=0.0, lines=None, nod=None, shut=lambda t: 0.0):
    """hit: [(when a spark starts, how long, how strong)]; fear(t) 0..1 in his face; jerk(t): how far his head is thrown back, 0..1, or
    pushed further in, below 0; nod(t): his head on his neck, the same unless told; look(t) -> yaw, pitch of the eyes; wink: moments he blinks;
    shut(t): his eyes screwed up, 0..1; singed: his hair on end, always or from a moment on."""
    nod = nod or jerk
    m = metals(S)
    body = S.empty((0, 0, 0), "body")
    h = head(S, body, scorch=BROW if singed is True else None)
    groom(S, h, singed, shaved)
    dressed(S, body)
    S.center, S.size = F.copy(), 4
    sky = (Town if town else Sky)(S, lines, bright=bright, pace=1.4, lift=.40, stars=.35 if town else 0, crown=crown, core=.35 if town else 0)
    S.env([sky.round()])
    S.paint(sky.seen, under=True)
    sz = TIP.z - 1.56
    plaster, paint = S.mat("matte", "#3c332a", .92, wear=.3), S.mat("matte", "#8f866f", .55, wear=.5)
    cx, W, z0, z1 = F.x + 1.3, 9.0, sz - .9, sz + 12.5
    for size, at_ in (((14, .5, 40), (cx + W / 2 + 7, WY + .25, 10)), ((14, .5, 40), (cx - W / 2 - 7, WY + .25, 10)), ((W, .5, 20), (cx, WY + .25, z0 - 10)), ((W, .5, 14), (cx, WY + .25, z1 + 7))):
        S.box(size, at_, plaster, name="wall")
    for x in (-W / 2, -W / 6, W / 6, W / 2):
        S.box((.30 if abs(x) > W / 3 else .16, .34, z1 - z0), (cx + x, WY, (z0 + z1) / 2), paint, bevel=.04, name="mullion")
    for k in range(5):
        S.box((W + .3, .32, .30 if k in (0, 4) else .15), (cx, WY, z0 + (z1 - z0) * k / 4), paint, bevel=.04, name="bar")
    # the sounder on its shelf, just past his brow: its arch towards him, its coils away
    turn = 1.20
    d = Vector((math.sin(turn), -math.cos(turn), 0))
    at_ = Vector((TIP.x, TIP.y, sz)) - d
    S.box((7.0, 3.4, .30), (TIP.x + .26 - 3.5, at_.y + .5, sz - .15), m["wood"], bevel=.05, name="shelf")
    g, Y, (pa, pb) = sounder(S, m, tuple(at_), turn)
    bpy.context.view_layer.update()
    for q in (pa, pb):
        w = g.matrix_basis @ q
        S.wire([tuple(w), (w.x - .4, w.y + .4, w.z + .10), (w.x - 1.4, w.y + 1.2, sz + .05), (w.x - 4, w.y + 1.4, sz + .03)], .022, mat=m["cotton"], name="wire")
    # the ground wire he grazes: slack, from the wall above, past his brow, down
    gx, gy = F.x - .030, F.y - .01
    S.wire([(gx - 1.9, WY - .1, F.z + 7.5), (gx - 1.25, WY - 1.4, F.z + 3.6), (gx - .52, gy + .7, F.z + 1.15), (gx - .13, gy + .08, F.z + .36), (gx, gy, F.z + .14), (gx - .10, gy + .12, F.z - .06), (gx - .50, gy + .9, F.z - .55), (gx - .95, gy + 2.0, sz - .6)], .017, mat=m["copper"], name="ground wire")
    if town:                                                                        # what the window looks out on: roofs, chimneys, the line leaving over them
        roofs(S)
    # an oil lamp out of the frame, low and warm; the sky's red from behind
    S.light((F.x - 3.4, F.y - 4.6, F.z - .6), to=(F.x + .8, F.y, F.z - .9), color="#ffc994", power=.34, size=1.5)
    S.light((F.x + 4.5, F.y + 3.6, F.z + 3), to=(F.x + 1.2, F.y, F.z - .5), color="#ff3626", power=1.5, size=4)
    S.light((F.x - 3.0, F.y + 3.6, F.z + 3.4), to=(F.x + .4, F.y, F.z - .2), color="#ff4a34", power=.8, size=3)
    # the spark
    arc = bolt(S, "arc", n=4, segs=18, r=.0105, power=230)
    lamp = S.light((0, 0, 0), kind="point", color="#bcd2ff", power=1.0, size=.16, name="flash")
    lamp.visible_glossy = lamp.visible_camera = False
    if hit:
        shower(S, "sparks", [(x, tuple(TIP), q * .7) for x, _, q in hit if x >= 0], n=60, speed=(16, 44), size=.0026, power=300, life=(.03, .10), near=.7, up=.8)                  # thin, straight, quick: gone before they fall
    power = lambda t: max((q * (.62 + .38 * math.sin(t * 190) ** 2) for x, d_, q in hit if x <= t < x + d_), default=0)
    at_brow = lambda t: place(jerk(t)) @ nodded(nod(t)) @ BROW                                      # it stays on his skin: drawn out as his head flies back
    S.on_frame(lambda t: arc(t, tuple(at_brow(t)), tuple(TIP), power(t), wild=.13, fork=.26, bow=(-.02, -.06, .07)) if power(t) else arc(t, (0, 0, -900), (0, 0, -901), 0))
    lids = lambda t: max(shut(t), max((math.exp(-((t - x) / .045) ** 2) for x in wink), default=0))
    h["move"](lambda t: dict(wide=max(0, fear(t)) * (1 - lids(t)), blink=min(1, lids(t)), brow=max(0, fear(t)) * (1 - 1.2 * shut(t)), jaw=.08 + max(0, fear(t)) + jaw(t), squint=max(shut(t), -fear(t)), pinch=max(shut(t), .6 * fear(t), 0)))
    S.bloom, S.halation = .24, .12

    def pose(t):
        k = power(t)
        lamp.location = at_brow(t).lerp(TIP, .6) + Vector((-.16, -.62, .10))           # off his skin, or it burns out
        lamp.data.energy = 21 * k
        a = jerk(t)
        body.matrix_basis = place(a)
        h["group"].matrix_basis = nodded(nod(t))
        h["look"](*look(t))
        Y.rotation_euler.x = PULL * (int(t * 9) % 3 == 0)
    return pose, power


def roofs(S, seed=4):
    q = np.random.RandomState(seed)
    dark, brick = S.mat("matte", "#0d0a0b", .9, wear=0), S.mat("matte", "#1d1110", .9, wear=.2)
    n = 70
    x, y = q.uniform(-160, 200, n), 40 + 260 * q.uniform(0, 1, n) ** .8
    h = q.uniform(24, 40, n) * (1 + .15 * (y > 180))
    wx, dy = q.uniform(14, 26, n), q.uniform(14, 22, n)
    S.scatter(S.box((1, 1, 1), mat=brick, name="house"), np.stack([x, y, -34 + h / 2 - 14], 1), np.stack([wx, dy, h], 1), name="town")
    S.box((700, 330, 2), (20, 185, -46), dark, name="ground")
    k = q.uniform(0, 1, n) < .75                                                    # somebody is up: lamplight in a window here and there
    S.scatter(S.box((1.5, .3, 2.3), mat=S.mat("glow", "#ffb45e", **{"Emission Strength": 3.2}), name="lamplit"), np.stack([x + q.uniform(-.3, .3, n) * wx, y - dy / 2 - .2, -34 + h - 14 - q.uniform(4, 9, n)], 1)[k], 1.0, name="lamplit windows")
    S.scatter(S.prism([(-.56, 0), (.56, 0), (0, .5)], 1.06, mat=dark, axis="x", name="roof"), np.stack([x, y, -34 + h - 14], 1), np.stack([q.uniform(16, 26, n), q.uniform(16, 24, n), q.uniform(8, 14, n)], 1), name="roofs")
    S.scatter(S.box((1.8, 1.8, 9), mat=dark, name="stack"), np.stack([x + 3, y, -34 + h - 6], 1), 1.0, name="chimneys")
    wood, iron = S.mat("wood", "#120c08", .9), S.mat("iron", "#1a1518", .5)
    for px, py, ph in ((9, 34, 20), (22, 95, 32), (40, 190, 46)):
        S.cyl(.8, ph + 60, at=(px, py, (ph - 60) / 2), mat=wood, name="pole")
        S.box((9, .8, .9), (px, py, ph - 2), wood, name="arm")
    for s in (-3.6, 3.6):
        S.wire([(3 + s * .3, WY + .6, 11), (9 + s, 34, 18.6), (15 + s, 62, 23.5), (22 + s, 95, 30.6), (31 + s, 140, 36), (40 + s, 190, 44.6)], .06, mat=iron, name="line")
