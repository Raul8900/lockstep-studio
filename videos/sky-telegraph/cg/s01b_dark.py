"""Who the spark belongs to, against the window: a man black on the red sky, and the arc from his brow to the brass, twice."""
from _washington import *

START, END = .90, at('hook', 'this') - .10


def dark(S, singed=False, edge=.55, hit=(), fear=lambda t: 1.0, jerk=lambda t: 0.0, shut=lambda t: 0.0, bright=lambda t: 9.5):
    """The office with its lamp out: what is left is the sky in the window, and the arc."""
    pose, power = washington(S, list(hit), fear, jerk, lambda t: (4, 20), shut=shut, singed=singed, town=True, bright=bright)
    for o in bpy.data.objects:
        if o.type == "LIGHT" and o.data.type == "AREA":
            o.data.energy *= .05 if o.data.color[2] > .2 and o.data.color[1] > .5 else edge                  # the lamp all but out; the red along his edge stays
    return pose, power


def build(S):
    f = at('hook', 'spark') - .03
    pose, _ = dark(S, hit=[(1.08, .10, .5), (f, .34, 1.15)], jerk=lambda t: .16 * (tw(t, f + .03, f + .10) - tw(t, f + .16, f + .6)), shut=lambda t: .55 * (tw(t, f + .02, f + .07) - tw(t, f + .16, f + .34)))
    q = F + Vector((.42, 0, .18))
    S.camera([(START, dict(eye=(q.x - .7, q.y - 9.6, q.z - .30), to=(q.x, q.y, q.z + .20), lens=50, focus=(F.x, F.y - .2, F.z), blur=.012)),
              (END, dict(eye=(q.x - .5, q.y - 11.4, q.z - .30), to=(q.x, q.y, q.z + .36), lens=50))], hand=.25)
    S.shake(f, .012, .35)
    return pose
