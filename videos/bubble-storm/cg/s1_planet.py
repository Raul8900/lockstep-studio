"""HOOK + STORMS: a planet's lit limb comes up out of black space; then the camera drops and flies low over its storms."""
from _bubble import *

START, END = 0.0, at('reveal', 'but') + 0.12


def build(S):
    S.center, S.size, S.sharp = Vector((0, 0, 0)), 2.0, True
    # one great soft light from the left and behind: a day side, a night side, a rim that burns
    space = [("dome", (-.80, -.42, .42), .92, "#fff3e6", 9.0), ("dome", (.62, .78, -.18), .22, "#6f8cff", 1.1)]
    S.env(space, seen="#010206")
    m, d = film(S, 118, 610, tile=2, limb=.30)
    b = ball(S, m, 256)
    core = ball(S, S.mat("matte", "#000000", 1.0, wear=0, **{"Specular IOR Level": 0.0}), 128, "core")      # a planet hides the stars behind it
    core.scale = (.997,) * 3
    stars(S)
    drop = at('storms', 'storms')
    S.bloom, S.halation, S.streak = .38, .30, .05
    S.camera([
        (START, dict(eye=(.62, -2.55, .55), to=(.55, 0, .92), lens=34, blur=0.0)),
        (drop, dict(eye=(.30, -2.02, .62), to=(.34, 0, .86), lens=34)),
        (at('storms', 'around', edge='t1'), dict(eye=(-.18, -1.36, .52), to=(.10, -.12, .74), lens=30)),
        (END, dict(eye=(-.62, -1.10, .36), to=(-.20, -.10, .42), lens=30)),
    ], hand=.05)

    def pose(t):
        b.rotation_euler = (0.10, -0.12, 0.42 + 0.035 * t)
    return pose
