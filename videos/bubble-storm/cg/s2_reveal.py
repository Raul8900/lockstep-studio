"""REVEAL: the storm fills the frame; the edge comes in, the planet trembles: a bubble over a field at dusk."""
from _bubble import *

START, END = at('reveal', 'but') + 0.12, at('real', 'and') - 0.06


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
    dusk(S, near=True)
    S.bloom, S.halation = .35, .3
    S.camera([
        (START, dict(dive(START), blur=.002)),
        (START + .35, dict(eye=(.0, -1.62, .36), to=(.24, 0, .34), lens=32)),
        (hand, dict(eye=(.25, -5.7, -.10), to=(0, 0, -.06), lens=46, blur=.008)),
        (END, dict(eye=(.55, -5.1, -.16), to=(0, 0, -.04), lens=46)),
    ], hand=.2)

    def pose(t):
        b.rotation_euler = old.rotation_euler = SPIN(t)
        k = 1 - tw(t, START + .35, START + 1.45, E.ioSine)
        dark.default_value = was.default_value = breath.default_value = k
        d['gain'].default_value = (1 - k) * lerp(2.4, 1.75, tw(t, START, hand))
        old.hide_render = night_.hide_render = skin.hide_render = bool(k <= 0)
    return pose
