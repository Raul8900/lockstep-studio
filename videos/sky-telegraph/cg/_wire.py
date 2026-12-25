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


def sag(a, b, drop, n=24):
    a, b = np.asarray(a, float), np.asarray(b, float)
    u = np.linspace(0, 1, n)[:, None]
    return a + (b - a) * u - np.array([0, 0, 1.0]) * drop * 4 * u * (1 - u)
