from _breakfast import *

START, END = at('night', 'that') - .10, at('night', "it's") - .10
Z = .66


def build(S):
    fx, fy = FIRE
    z = float(shore_height(np.array([fx]), np.array([fy]))[0])
    S.center, S.size = Vector((fx, fy, z + .3)), 1.0
    sky = Sky(S, stars=.12, core=.7)
    S.env([sky.round()])
    S.paint(sky.seen, under=True)
    mountains(S)
    bank(S, 9000)
    lake(S)
    fl, _ = fire_light(S, .20)
    skylight(S, .8)
    logs(S, fx, fy + .14, z, .92)
    flames(S, (fx - .02, fy - .06, z + .01), .74)
    flames(S, (fx + .09, fy + .10, z + .02), .56, name="fire2")
    # two flat stones at the fire's near edge carry the pan
    rock = S.mat("concrete", "#4a4340", .9, wear=.8)
    for dx, dy, sx in ((-.17, -.34, .13), (.16, -.33, .12), (.0, -.10, .10), (.43, -.10, .13)):
        o = S.ball(1, at=(fx + dx, fy + dy, z + .05), mat=rock, name="hearth")
        o.scale = (sx, sx * .8, .085)
    skillet(S, (fx, fy - .25, z + .155), -.55)
    pot(S, (fx + .43, fy - .06, z + .135), 2.6)
    on = lambda x, y: (x, y, float(shore_height(np.array([x]), np.array([y]))[0]))
    person(S, on(fx + .98, fy + 1.95), .2, STAND, coat="#3a2c20", trousers="#2b2a30", seed=1)
    person(S, on(fx - .70, fy + 2.75), -.15, POINT, coat="#2b2e38", trousers="#3a2f26", felt="#1f1a17", scarf=None, seed=3)
    # the trodden ground: gravel, twigs, needles
    q = np.random.RandomState(5)
    n = 5200
    x, y = fx + q.uniform(-1.6, 1.6, n), fy + q.uniform(-1.35, .9, n)
    sz = .0035 + .018 * q.uniform(0, 1, n) ** 5
    peb = [S.ball(1, mat=S.mat("concrete", c, .9, wear=.5), seg=8, name="pebble") for c in ("#6a5c50", "#4c443e", "#7c6a58")]
    S.scatter(peb, np.stack([x, y, shore_height(x, y) + sz * .25], 1), np.stack([sz * 1.3, sz, sz * .7], 1), turn=np.stack([0 * x, 0 * x, q.uniform(0, TAU, n)], 1), name="gravel")
    tw_ = S.wire([(-.5, 0, 0), (0, .04, .02), (.5, -.02, 0)], .012, mat=S.mat("wood", "#4a3422", .9), name="needle")
    n = 2600
    x, y = fx + q.uniform(-1.5, 1.5, n), fy + q.uniform(-1.3, .8, n)
    S.scatter(tw_, np.stack([x, y, shore_height(x, y) + .004], 1), q.uniform(.02, .11, n), turn=np.stack([0 * x, q.uniform(-.15, .15, n), q.uniform(0, TAU, n)], 1), name="needles")
    a, b = START, END
    S.camera([(a, dict(eye=(fx - .28, fy - 1.28, z + .52), to=(fx + .06, fy - .10, z + .32), lens=27, focus=(fx, fy - .34, z + .16), blur=.006)),
              (b, dict(eye=(fx - .05, fy - 1.16, z + .47), to=(fx + .08, fy - .08, z + .35)))], hand=.2, near=.02)
    S.cam.data.clip_end = 1e5
    S.bloom, S.halation = .28, .08
    return lambda t: None
