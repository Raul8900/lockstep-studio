"""REVEAL: the same planet in the same black space, and one move back: space brightens into dusk, the planet clears into a bubble."""
from _bubble import *

START, END = at('reveal', 'but') + 0.12, at('real', 'and') - 0.06


space = lambda t: 1 - tw(t, START + .10, START + 1.25, E.ioSine)              # 1: black space, as the last shot left it. 0: the evening


def unlit(S, m):
    """Holds a material back in the dark: gives back how much of it is seen, 0..1."""
    N = Nodes(m.node_tree)
    out = next(n for n in m.node_tree.nodes if n.type == "OUTPUT_MATERIAL")
    was, k = out.inputs[0].links[0].from_socket, N.value(1.0)
    N.set(out.inputs[0], N.new("ShaderNodeMixShader", _in=(k, N.new("ShaderNodeEmission", _in=((0, 0, 0), 0.0)), was)))
    S.track(k)
    return k


def build(S):
    S.center, S.size, S.sharp = Vector((0, 0, 0)), 2.0, True
    sun = [evening(S), ("dome", (-.55, -.62, .56), .020, "#fff2dc", 60.0)]      # and one hard glint
    w = planet(S)
    m, d = S.film(w, 60, 610, gain=2.4, light=sun, cap=CAP)
    # over it, the planet as the last shot lit it, and the night inside: both melt away, and what is left is a bubble
    dark = night(S)
    m0, _ = S.film(w, 60, 610, limb=.30, light=SPACE, cap=CAP, name="planet")
    was = fading(S, m0)
    skin, breath = air(S)
    b = ball(S, m, 192)
    hand, bub = at('reveal', 'hand', edge='t1'), at('reveal', 'bubble')
    S.deform(b, lambda t, V: wobble(t, V, hand - .25, .055))
    old, night_ = ball(S, m0, 256, "planet"), bpy.data.objects["night"]
    S.deform(old, lambda t, V: 1.0015 * wobble(t, V, hand - .25, .055))
    S.deform(skin, lambda t, V: wobble(t, V, hand - .25, .055))
    S.deform(night_, lambda t, V: .985 * wobble(t, V, hand - .25, .055))
    dusk(S, near=True, dim=lambda t: 1 - space(t))
    grass = unlit(S, bpy.data.objects["meadow"].data.materials[0])
    flies = fading(S, bpy.data.materials["firefly"])
    far = fading(S, stars(S).data.materials[0])
    S.bloom, S.halation = .35, .3
    S.samples_scale = lambda t: 1 + 1.5 * tw(t, START, START + .12) * (1 - tw(t, START + .8, START + 1.3))      # clean while the camera is fast
    S.camera([
        (START, dict(dive(START), blur=0.0)),
        (START + 1.15, dict(eye=(.12, -3.35, .16), to=(.10, 0, .12), lens=39, blur=.004)),
        (hand, dict(eye=(.25, -5.7, -.10), to=(0, 0, -.06), lens=46, blur=.008)),
        (END, dict(eye=(.55, -5.1, -.16), to=(0, 0, -.04), lens=46)),
    ], hand=.2)

    def pose(t):
        b.rotation_euler = old.rotation_euler = SPIN(t)
        k = 1 - tw(t, START + .45, START + 1.55, E.ioSine)
        grass.default_value = flies.default_value = 1 - space(t)
        far.default_value = space(t)
        dark.default_value = was.default_value = breath.default_value = k
        d['gain'].default_value = (1 - k) * lerp(2.4, 1.75, tw(t, START, hand))
        old.hide_render = night_.hide_render = skin.hide_render = bool(k <= 0)
    return pose
