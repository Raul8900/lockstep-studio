"""A wire that light can run along."""
from stage import *
from fields import Nodes
from stage import _rgb


def live_wire(S, points, r, base="#1a1512", colour="#ffcf82", axis="y", name="line", metal=True):
    """-> run(head, length, strength, rest=0): the light's head along the axis, how long its tail is, how bright; rest: glow everywhere."""
    m = S.mat("copper" if metal else "matte", base, .35, wear=.2).copy()                 # its own, not the shared one
    nt = m.node_tree
    b = next(n for n in nt.nodes if n.type == "BSDF_PRINCIPLED")
    N = Nodes(nt)
    g = nt.nodes.new("ShaderNodeNewGeometry")
    sp = nt.nodes.new("ShaderNodeSeparateXYZ")
    nt.links.new(g.outputs["Position"], sp.inputs[0])
    u = sp.outputs["xyz".index(axis)]
    head, tail, k, rest = (N.value(0) for _ in range(4))
    d = N.math("SUBTRACT", head, u)                                                # behind the head: positive
    f = N.mul(N.math("EXPONENT", N.mul(N.math("DIVIDE", d, tail), -1)), N.step(d, 0, .02))
    N.set(b.inputs["Emission Color"], (*_rgb(colour)[:3], 1))
    N.set(b.inputs["Emission Strength"], N.add(N.mul(f, k), rest))
    o = S.wire([tuple(p) for p in points], r, mat=m, name=name)

    def run(h, length, strength, still=0.0):
        head.default_value, tail.default_value, k.default_value, rest.default_value = h, max(length, 1e-4), strength, still
    return o, run


def current_wire(S, points, r, base="#1a1512", colour="#ffcf82", axis="y", wave=11.0, name="line", metal=True):
    """A wire that shows its current: the whole of it is as bright as the current is strong, everywhere at once, as a telegraph line is; what drifts
    along it shows which way it flows. -> run(how strong, how far the drift has come)."""
    m = S.mat("copper" if metal else "matte", base, .35, wear=.2).copy()
    nt = m.node_tree
    b = next(n for n in nt.nodes if n.type == "BSDF_PRINCIPLED")
    N = Nodes(nt)
    u = N.new("ShaderNodeSeparateXYZ", out="xyz".index(axis), _in=(N.new("ShaderNodeNewGeometry", out=None).outputs["Position"],))
    k, d = N.value(0), N.value(0)
    x = N.sub(u, d)
    hump = lambda L, off, p: N.math("POWER", N.add(.5, N.mul(N.math("SINE", N.add(N.mul(x, TAU / L), off)), .5)), p)
    N.set(b.inputs["Emission Color"], (*_rgb(colour)[:3], 1))
    N.set(b.inputs["Emission Strength"], N.mul(k, N.add(.42, N.add(N.mul(hump(wave, 0, 5), 1.5), N.mul(hump(wave * .37, 1.3, 7), .8)))))
    o = S.wire([tuple(p) for p in points], r, mat=m, name=name)

    def run(level, drift):
        k.default_value, d.default_value = level, drift
    return o, run


def swell(marks, n=400):
    """A current that swings: marks [(time, value)], value from -1 to 1 -> I(t), its running sum (for the drift)."""
    T, V = zip(*marks)
    t = np.linspace(T[0], T[-1], n)
    i = np.clip(np.searchsorted(T, t, "right") - 1, 0, len(T) - 2)
    u = (t - np.take(T, i)) / (np.take(T, i + 1) - np.take(T, i))
    v = np.take(V, i) + (np.take(V, i + 1) - np.take(V, i)) * u * u * (3 - 2 * u)
    s = np.concatenate([[0], np.cumsum((v[1:] + v[:-1]) / 2 * np.diff(t))])
    return (lambda q: float(np.interp(q, t, v))), (lambda q: float(np.interp(q, t, s)))


def sag(a, b, drop, n=24):
    a, b = np.asarray(a, float), np.asarray(b, float)
    u = np.linspace(0, 1, n)[:, None]
    return a + (b - a) * u - np.array([0, 0, 1.0]) * drop * 4 * u * (1 - u)
