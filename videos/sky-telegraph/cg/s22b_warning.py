"""The warning we would get."""
from _room import *

START, END = at('loop', "we'd") - .10, at('loop', 'and') - .10


def build(S):
    a = at('loop', 'maybe') - .02
    pose = room(S, lambda w, t: 1.0 if w != "lamp" else .22, sky=lambda t: 1.6, alert=lambda t: tw(t, a, a + .16, E.outBack))
    p = PHONE
    S.camera([(START, dict(eye=(p.x - .55, p.y - 3.7, p.z + .55), to=(p.x, p.y, p.z + .02), lens=60, focus=(p.x, p.y - .05, p.z), blur=.03)),
              (END, dict(eye=(p.x - .40, p.y - 2.75, p.z + .42), to=(p.x, p.y, p.z), lens=60))], hand=.2)
    S.shake(a, .010, .5)
    return pose
