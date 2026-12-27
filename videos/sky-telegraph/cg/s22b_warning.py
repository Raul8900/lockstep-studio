"""The warning we would get. The phone sits high in the frame: the caption goes under it, never over the hours."""
from _room import *

START, END = at('loop', "we'd") - .10, at('loop', 'and') - .10


def build(S):
    a = at('loop', 'maybe') - .02
    pose = room(S, lambda w, t: 1.0 if w != "lamp" else .22, sky=lambda t: 2.6, alert=lambda t: tw(t, a, a + .16, E.outBack))
    for o in bpy.data.objects:
        if o.type == "FONT" and o.data.body == "18":
            o.location.x -= .05                                    # a 1 is all white space on its left: centred by eye, not by its box
    p = PHONE
    S.camera([(START, dict(eye=(p.x - 1.25, p.y - 4.3, p.z + .62), to=(p.x + .02, p.y, p.z - .16), lens=60, focus=(p.x, p.y - .05, p.z), blur=.02)),
              (END, dict(eye=(p.x - .98, p.y - 3.45, p.z + .46), to=(p.x + .01, p.y, p.z - .22), lens=60))], hand=.2)
    S.shake(a, .010, .5)
    return pose
