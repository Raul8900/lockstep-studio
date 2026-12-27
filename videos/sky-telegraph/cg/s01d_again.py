"""The same spark, as close as it can be seen: the brass, four centimetres of air, his brow, and under it one eye."""
from _washington import *

START, END = at('night', "that's") - .10, at('talk', 'next') - .10


def build(S):
    f = START + .10
    g = at('night', 'guy') - .02
    pose, _ = washington(S, [(f, .36, 1.0), (f + .52, .10, .5), (g, .50, 1.0)], lambda t: tw(t, f, f + .06), lambda t: .05 * tw(t, f + .05, f + .2) + .10 * tw(t, g + .04, g + .18, E.out3), lambda t: (8, 22), shut=lambda t: .5 * (tw(t, f, f + .05) - tw(t, f + .14, f + .30)) + .9 * tw(t, g + .02, g + .08))
    c = (F + TIP) / 2 + Vector((.20, 0, -.14))
    S.camera([(START, dict(eye=(c.x - 1.7, c.y - 6.0, c.z + .25), to=tuple(c), lens=128, focus=(F.x + .15, F.y - .20, F.z - .10), blur=.012)),
              (END, dict(eye=(c.x - 1.5, c.y - 5.0, c.z + .20), to=(c.x + .04, c.y, c.z), lens=128))], hand=.3)
    S.shake(f, .008, .3)
    S.shake(g, .012, .35)
    return pose
