"""Totally fine: the light is back on his face. Hair on end, he looks at the thing that did it, and leans in again: the last frame is the first."""
from _washington import *

START, END = at('loop', 'totally') - .08, at('loop', 'because', edge='t1') + .05


def build(S):
    fi, wh = at('loop', 'fine'), at('loop', 'which')
    back = lambda t: .95 * (1 - tw(t, wh + .05, END - .10, E.io2))
    fear = lambda t: .30 * (1 - tw(t, START + .2, fi)) - .35 * tw(t, fi - .1, fi + .2) * (1 - tw(t, wh, wh + .4)) + tw(t, END - .10, END - .04)
    pose, _ = washington(S, [(END - .07, .5, 1.0)], fear, back, lambda t: (lerp(-22, 10, tw(t, wh - .1, wh + .3)), lerp(4, 20, tw(t, END - .5, END - .05))), wink=(START + .16, fi + .30), singed=True, nod=lambda t: -.12 * back(t))
    for o in bpy.data.objects:
        if o.type == "LIGHT" and o.data.type == "AREA" and o.data.color[1] < .2:
            o.data.energy *= .20                                                    # the red behind him: an edge on his hair, not the colour of it
    m = F + Vector((1.05, 0, -.62))
    S.camera([(START, dict(eye=(m.x - 3.9, m.y - 6.95, m.z + .12), to=(m.x + .06, m.y, m.z), lens=66, focus=(F.x + 1.0, F.y - .3, F.z - .30), blur=.02)),
              (wh, dict(eye=(m.x - 3.7, m.y - 6.8, m.z + .15), to=(m.x + .06, m.y, m.z + .02), lens=66)),
              (END, FIRST)], hand=.2)
    return pose
