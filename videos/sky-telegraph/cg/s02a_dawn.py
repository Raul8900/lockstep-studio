""""Wake up to daylight": down from the brightest sky anyone there had seen onto the camp it has woken, lit like morning."""
from _folk import *

START, END = at('night', 'that') - .10, at('night', 'and') - .04


def build(S):
    camp(S)
    S.camera([(START, dict(eye=(.55, 5.6, 1.10), to=(-3, 104, 47), lens=22, roll=0, blur=0)),
              (START + .95, dict(eye=(.40, 6.6, 1.08), to=(-1, 104, 33), lens=23, roll=0)),
              (END, dict(eye=(.30, 8.6, 1.06), to=(.6, 104, 21), lens=25, roll=0))], hand=.12)
    S.cam.data.clip_end = 1e5
    S.bloom, S.halation = .30, .05
    return lambda t: None
