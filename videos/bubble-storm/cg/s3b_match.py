"""SAME PATTERN: the same storm, set down where the hurricane's eye stands in the film before it."""
from _bubble import *
from s3_vortex import one

START, END = at('real', 'same') - 0.40, at('colour', 'and') - 0.08


def build(S):
    S.center, S.size, S.sharp = Vector((0, 0, 0)), 2.0, True
    one(S)
    S.bloom, S.halation = .3, .25
    S.anchor('eye', None, (0, -1, 0))
    S.camera([(START, dict(eye=(-.42, -1.98, -.62), to=(-.16, -.96, -.30), lens=40, blur=.003)), (END, dict(eye=(-.40, -1.84, -.60), to=(-.15, -.96, -.28), lens=40))], hand=.10)
    return lambda t: None
