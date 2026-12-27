"""The first frame: the spark, already in the air, and one eye on it; then back, to whose eye it is. It strikes again on the word, and throws his head back."""
from _washington import *

START, END = 0.0, at('hook', 'there') - .06


def build(S):
    f, f2 = at('hook', 'spark') - .03, at('hook', 'forehead') - .02
    fly = lambda t: tw(t, f2 + .09, f2 + .34, E.out3) * (1 - .18 * tw(t, f2 + .34, END, E.io2))                      # held for a tenth of a second, then he goes
    jump = lambda t: .16 * (tw(t, f + .03, f + .10) - tw(t, f + .12, f + .5))
    fear = lambda t: max(1 - .35 * tw(t, 1.0, 1.4), tw(t, f, f + .06)) * (1 - .15 * tw(t, f + .4, f2 - .1))
    screw = lambda t: .55 * (tw(t, f + .02, f + .07) - tw(t, f + .16, f + .34)) + tw(t, f2 + .01, f2 + .07) * (1 - tw(t, f2 + .20, f2 + .30))
    pose, _ = washington(S, [(-.10, .62, 1.0), (.72, .14, .7), (1.08, .10, .5), (f, .32, 1.0), (f2, .20, 1.2)], fear, lambda t: jump(t) + fly(t), lambda t: (10 - 14 * tw(t, f2 + .1, f2 + .2), 22 - 6 * tw(t, 1.0, 1.5) + 6 * tw(t, f, f + .1) - 24 * tw(t, f2 + .1, f2 + .2)), shut=screw, singed=f2 + .16)
    S.camera([(START, FIRST), (.42, dict(FIRST, eye=(N_.x - 1.18, N_.y - 4.25, N_.z + .18))), (f - .12, MAN),
              (f2 + .06, dict(eye=(C.x - 1.9, C.y - 7.9, C.z + .30), to=(C.x + .02, C.y, C.z + .04), lens=86)),
              (f2 + .36, dict(eye=(C.x - 1.3, C.y - 8.6, C.z + .10), to=(C.x + .62, C.y + .2, C.z + .16), lens=86, focus=(F.x + 1.1, F.y - .3, F.z), blur=.02)),
              (END, dict(eye=(C.x - 1.3, C.y - 8.2, C.z + .10), to=(C.x + .66, C.y + .2, C.z + .18), lens=86, focus=(F.x + 1.1, F.y - .3, F.z), blur=.02))], hand=.25)
    for x in (.02, f, f2):
        S.shake(x, .014, .35)
    return pose
