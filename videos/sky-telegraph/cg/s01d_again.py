"""The same spark, close: his eye, his brow, the arc."""
from _washington import *

START, END = at('night', "that's") - .10, at('talk', 'next') - .10


def build(S):
    f = START + .10
    g = at('night', 'guy') - .02
    pose, _ = washington(S, [(f, .34, 1.0), (g, .50, 1.0)], lambda t: tw(t, f, f + .07), lambda t: .22 * tw(t, f + .05, f + .2) + .6 * tw(t, g + .04, g + .18, E.out3), lambda t: (20, 2), wink=(f + .12,))
    c = F + Vector((-.10, 0, -.26))
    S.camera([(START, dict(eye=(c.x - 3.6, c.y - 5.6, c.z - .10), to=(c.x, c.y, c.z), lens=112, focus=(F.x + .08, F.y - .25, F.z - .40), blur=.022)),
              (END, dict(eye=(c.x - 3.2, c.y - 4.9, c.z - .05), to=(c.x + .05, c.y, c.z + .02), lens=112))], hand=.3)
    S.shake(f, .010, .3)
    S.shake(g, .014, .35)
    return pose
