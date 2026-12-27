"""1859, the Rockies: a camp by a lake under a sky no camera ever caught."""
from _folk import *

START, END = at('night', 'midnight', edge='t1') + .14, at('night', "storm's") - .30


def build(S):
    camp(S)
    S.camera([(START, dict(FIRST, blur=0)), (END, dict(FIRST, eye=(0, 8.0, 1.06), to=(0, 104, 28.5)))], hand=.1)
    S.cam.data.clip_end = 1e5
    S.bloom, S.halation = .28, .05
    return lambda t: None
