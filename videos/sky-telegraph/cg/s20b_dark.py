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
    pose = room(S, on, sky=lambda t: .5 + 4.5 * tw(t, ph + .05, ph + .55), note="No service")
    p = PHONE
    S.camera([(START, dict(eye=(.30, -7.4, 2.35), to=(.35, .3, 1.75), lens=29, focus=tuple(p), blur=.01)),
              (li + .06, dict(eye=(.45, -7.1, 2.30), to=(.45, .3, 1.75), lens=29, focus=tuple(p), blur=.01)),
              (ph - .04, dict(eye=(1.08, -3.7, 1.55), to=(1.30, .1, 1.25), lens=31, focus=tuple(p), blur=.01)),
              (END, dict(eye=(1.12, -3.4, 1.50), to=(1.30, .1, 1.32), lens=31, focus=tuple(p), blur=.01))], hand=.2)
    return pose
