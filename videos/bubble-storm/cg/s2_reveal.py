"""REVEAL: the storm fills the frame; the edge comes in, the planet trembles: a bubble over a field at dusk."""
from _bubble import *

START, END = at('reveal', 'but') + 0.12, at('real', 'and') - 0.06


def build(S):
    S.center, S.size, S.sharp = Vector((0, 0, 0)), 2.0, True
    m, d = film(S, 112, 600, tile=2, gain=2.4, light=[("sky", "dusk-field", 1.0, DUSK)])
    b = ball(S, m, 192)
    hand, bub = at('reveal', 'hand', edge='t1'), at('reveal', 'bubble')
    S.deform(b, lambda t, V: wobble(t, V, hand - .25, .055))
    dusk(S)
    S.bloom, S.halation = .35, .3
    S.camera([
        (START, dict(eye=(-.50, -1.16, .30), to=(-.14, -.10, .30), lens=30, blur=.002)),
        (START + .35, dict(eye=(-.46, -1.32, .28), to=(-.12, 0, .26), lens=30)),
        (hand, dict(eye=(.25, -5.7, -.10), to=(0, 0, -.06), lens=46, blur=.012)),
        (END, dict(eye=(.55, -5.1, -.16), to=(0, 0, -.04), lens=46)),
    ], hand=.2)

    def pose(t):
        b.rotation_euler = (0.10, -0.12, 0.42 + 0.035 * t)
        b.location = (0, 0, .03 * math.sin(1.1 * t))
    return pose
