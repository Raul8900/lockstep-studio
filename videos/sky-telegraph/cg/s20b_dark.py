"""No lights: the lamp, the city. No phone. What is left is the sky."""
from _room import *

START, END = at('now', 'no') - .10, at('now', 'you', 2) - .08


def build(S):
    li, ph = at('now', 'lights') + .02, at('now', 'phone') + .02

    def on(w, t):
        if w == "city":
            return 1 - tw(t, li + .05, li + .50)
        t0 = {"lamp": li, "strip": li, "router": li + .06, "laptop": li + .22, "phone": ph}[w]
        a = t - t0
        return 1.0 if a < 0 else .55 * (math.sin(a * 90) > .2) * math.exp(-a / .06)              # it flickers and is gone
    pose = room(S, on, sky=lambda t: 1.0 + 11 * tw(t, li + .1, ph + .3))
    p = PHONE
    S.camera([(START, dict(eye=(.4, -6.4, 2.7), to=(.40, 1.2, 2.75), lens=28, focus=tuple(p), blur=.02)),
              (END, dict(eye=(.95, -4.5, 2.2), to=(.95, 1.0, 2.2), lens=30, focus=tuple(p), blur=.02))], hand=.2)
    return pose
