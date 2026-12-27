"""A big spruce near enough to see its boughs: trunk, whorls of drooping branches, twigs hung with needles."""
from stage import *


def spruce(S, seed=0, height=22.0, name="spruce"):
    """-> (trunk object, matrices are baked): one mesh, so it can be scattered. About 60 000 small faces."""
    q = np.random.RandomState(seed)
    V, F, base = [], [], 0

    def strip(p, w, side):                                                     # a thin blade along points p
        nonlocal base
        n = len(p)
        V.append(np.concatenate([p - side * w[:, None], p + side * w[:, None]]))
        i = np.arange(n - 1)
        F.append(np.stack([base + i, base + i + 1, base + n + i + 1, base + n + i], 1))
        base += 2 * n
    for lv in range(46):
        f = (lv + .5) / 46
        z = height * (.10 + .90 * f ** .92)
        R = height * .185 * (1 - f) ** .82 + .10
        for b in range(int(5 + 4 * (1 - f))):
            a, r = q.uniform(0, TAU), R * q.uniform(.7, 1.1)
            u = np.linspace(0, 1, 7)
            d, e = np.array([math.cos(a), math.sin(a), 0]), np.array([-math.sin(a), math.cos(a), 0])
            p = d * (u * r)[:, None] + np.array([0, 0, 1.0]) * (z - r * (.42 * u - .20 * u ** 3))[:, None]
            strip(p, .035 * (1 - .8 * u), np.array([0, 0, 1.0]))
            for k in range(int(8 + 20 * r / (height * .185))):                # twigs, hanging
                s = q.uniform(.12, 1)
                o = d * s * r + np.array([0, 0, z - r * (.42 * s - .20 * s ** 3)])
                l = r * .30 * (1.15 - s) + .16
                g = e * q.choice([-1, 1]) * q.uniform(.5, 1) + d * q.uniform(.2, .8) + np.array([0, 0, -q.uniform(.25, .9)])
                g = g / np.linalg.norm(g) * l
                v = np.linspace(0, 1, 4)
                strip(o + g * v[:, None] + np.array([0, 0, -.25 * l]) * (v ** 2)[:, None], l * .13 * (1 - v ** 2) + .012, np.cross(g / l, np.array([.3, .2, 1.0])))
    V, F = np.concatenate(V), np.concatenate(F)
    me = bpy.data.meshes.new(name)
    me.from_pydata(V.tolist(), [], F.tolist())
    o = S._obj(me, name, mat=S.mat("matte", "#22382c", .95, wear=0, **{"Specular IOR Level": .08}))
    return o
