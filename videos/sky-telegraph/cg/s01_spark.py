"""The first frame: the spark is already in the air. It strikes again on the word, and throws his head back."""
from _washington import *

START, END = 0.0, at('hook', 'there') - .06


def build(S):
    f, f2 = at('hook', 'spark') - .03, at('hook', 'forehead') - .02
    fear = lambda t: max(clamp((.75 if t < f else 0) * (1 - .35 * tw(t, .3, f))), tw(t, f, f + .07) * (1 - .25 * tw(t, f + .4, f2)), tw(t, f2, f2 + .06))
    jerk = lambda t: tw(t, f2 + .05, f2 + .16, E.out3) * (1 - .8 * tw(t, f2 + .3, f2 + 1.1, E.io2)) + .25 * (tw(t, f + .04, f + .12) - tw(t, f + .15, f + .5))
    pose, _ = washington(S, [(-.10, .42, 1.0), (f, .30, 1.0), (f2, .46, 1.0)], fear, jerk, lambda t: (14 - 6 * tw(t, f, f + .1), 8), wink=(f + .10, f2 + .10))
    S.camera([(START, dict(FIRST, focus=(F.x + .1, F.y - .1, F.z - .2), blur=.03)),
              (END, dict(eye=(C.x - 2.0, C.y - 7.3, C.z + .25), to=(C.x + .04, C.y, C.z + .06), lens=86))], hand=.25)
    for x in (.02, f, f2):
        S.shake(x, .014, .35)
    return pose
