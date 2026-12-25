"""Boston hears the answer: the key's own desk again, the wire bright."""
from _wire import live_wire
from s12_boston import *

START, END = at('talk', 'very') - .12, at('talk', 'much') - .10
REPLY = morse("VERY WELL INDEED", START + .1, .046)


def build(S):
    S.center, S.size = Vector((0, 0, .6)), 3
    m = metals(S)
    L = desk(S, m)
    morning(S, .55)
    room(S)
    g, Y, (pa, pb) = sounder(S, m, (1.9, .6, 0), -.5)
    bpy.context.view_layer.update()
    c = g.matrix_basis @ pb
    _, run = live_wire(S, [tuple(c), (c.x + .3, c.y + .4, .55), (3.15, 2.3, .05), (3.25, 3.2, .05), (3.3, 3.85, .30), (3.32, 4.10, .92), (3.36, 4.45, 1.03), (3.4, 4.9, 1.22), (3.4, 5.3, 1.5), (3.4, 6.2, 1.9), (3.4, 9, 3)], .013, base="#2a4a38", name="line", metal=False)
    lamp = S.light((c.x, c.y - .2, .9), kind="point", color="#ffc070", power=1.0, size=.2, name="glow")
    S.camera([(START, dict(eye=(3.9, -3.3, 1.75), to=(1.95, .3, .95), lens=46, focus=(1.8, -.3, 1.1), blur=.012)), (END, dict(eye=(3.3, -2.9, 1.55), to=(1.95, .35, .95)))], hand=.2, near=.05)
    S.bloom, S.halation = .40, .08

    def pose(t):
        k = down(REPLY, t)
        Y.rotation_euler.x = PULL * k
        run(99, 1, 0, 2.4 + 12 * k)
        lamp.data.energy = 4 + 22 * k
        L.rotation_euler.x = -.007
    return pose
