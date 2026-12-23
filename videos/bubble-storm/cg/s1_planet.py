"""HOOK + STORMS: a planet with a great storm on it; the camera drops and flies low over it as it swallows a smaller one."""
from _bubble import *

START, END = 0.0, at('reveal', 'but') + 0.12


def build(S):
    S.center, S.size, S.sharp = Vector((0, 0, 0)), 2.0, True
    S.env(SPACE, seen="#010206")
    m, d = S.film(planet(S), 60, 610, limb=.30, cap=CAP)
    b = ball(S, m, 256)
    night(S)
    air(S)
    stars(S)
    drop, near = at('storms', 'storms'), at('storms', 'around', edge='t1')
    S.bloom, S.halation, S.streak = .38, .30, .05
    S.samples_scale = lambda t: 1 + 3.5 * tw(t, drop, drop + .35) * (1 - tw(t, near - .05, near + .25))     # clean while the camera drops
    g = great(near)
    S.camera([
        (START, dict(FIRST, blur=0.0)),
        (drop, dict(eye=(.10, -2.05, .46), to=(.08, 0, .34), lens=29)),
        (near, dict(eye=(g.x - .30, g.y - .92, g.z + .10), to=(g.x - .03, g.y, g.z - .07), lens=29)),
        (END, dive(END)),
    ], hand=.05)

    def pose(t):
        b.rotation_euler = SPIN(t)
    return pose
