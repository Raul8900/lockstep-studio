"""REAL: close on the film, straight down on one storm as it spins up: what the hurricane is about to be cut against."""
from _bubble import *

START, END = at('real', 'and') - 0.06, at('real', 'then') + 0.08
TURN = (0.10, -0.12, 0.9)
# a dark room and soft light from all round it, so the whole storm shows; a black ball inside, so only the near film does
LIGHT = [("ramp", [(-90, "#8fa6ee"), (-20, "#d3cbe8"), (20, "#ffe9d2"), (90, "#fff6ea")], 1.05), ("dome", (-.6, -.5, .7), .6, "#fff0e0", 1.6)]


def one(S):
    S.env(LIGHT, seen="#020308")
    m, d = S.film(vortex(S, TURN), 28, 600, gain=2.0, limb=.4)
    b = ball(S, m, 256)
    b.rotation_euler = TURN
    core = ball(S, S.mat("matte", "#000000", 1.0, wear=0, **{"Specular IOR Level": 0.0}), 128, "core")
    core.scale = (.997,) * 3
    return b


def build(S):
    S.center, S.size, S.sharp = Vector((0, 0, 0)), 2.0, True
    one(S)
    S.bloom, S.halation = .3, .25
    S.camera([(START, dict(eye=(.22, -2.75, .26), to=(.06, 0, .10), lens=46, blur=.004)), (at('real', 'faster'), dict(eye=(.08, -2.05, .10), to=(.0, 0, .02), lens=46)),
              (END, dict(eye=(-.05, -1.62, -.05), to=(0, -.4, -.01), lens=46))], hand=.12)
    return lambda t: None
