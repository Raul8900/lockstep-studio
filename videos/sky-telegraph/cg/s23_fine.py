"""Totally fine. He blinks, hair on end, looks at the thing that did it, and leans in again: the last frame is the first."""
from _washington import *

START, END = at('loop', 'and') - .10, at('loop', 'because', edge='t1') + .05


def build(S):
    fi, wh = at('loop', 'fine'), at('loop', 'which')
    back = lambda t: 1.25 * (1 - tw(t, wh + .05, END - .10, E.io2))
    fear = lambda t: .55 * (1 - tw(t, START + .5, fi)) - .35 * tw(t, fi - .1, fi + .2) * (1 - tw(t, wh, wh + .4)) + .75 * tw(t, END - .10, END - .04)
    pose, _ = washington(S, [(END - .07, .5, 1.0)], fear, back, lambda t: (lerp(-22, 14, tw(t, wh - .1, wh + .3)), lerp(4, 8, tw(t, wh, END))), wink=(START + .35, START + .62, fi + .25), singed=True)
    m = F + Vector((.55, 0, -.75))
    S.camera([(START, dict(eye=(m.x - 4.6, m.y - 6.6, m.z + .10), to=(m.x + .1, m.y, m.z), lens=66, focus=(F.x + .35, F.y - .2, F.z - .35), blur=.02)),
              (wh, dict(eye=(m.x - 4.2, m.y - 6.4, m.z + .15), to=(m.x + .1, m.y, m.z + .02), lens=66)),
              (END, dict(FIRST, focus=(F.x + .1, F.y - .1, F.z - .2), blur=.03))], hand=.2)
    return pose
