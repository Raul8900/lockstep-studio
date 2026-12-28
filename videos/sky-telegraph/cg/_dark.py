"""The operator against the window: a man black on the red sky, with the lamp out."""
from _washington import *


def dark(S, singed=False, edge=.55, hit=(), fear=lambda t: 1.0, jerk=lambda t: 0.0, shut=lambda t: 0.0, bright=lambda t: 9.5):
    """The office with its lamp out: what is left is the sky in the window, and the arc."""
    pose, power = washington(S, list(hit), fear, jerk, lambda t: (4, 20), shut=shut, singed=singed, town=True, bright=bright)
    for o in bpy.data.objects:
        if o.type == "LIGHT" and o.data.type == "AREA":
            o.data.energy *= .05 if o.data.color[2] > .2 and o.data.color[1] > .5 else edge                  # the lamp all but out; the red along his edge stays
    return pose, power
