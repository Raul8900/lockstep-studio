"""1859, the Rockies: a camp by a lake under a sky no camera ever caught."""
from _folk import *

START, END = 0.0, at('hook', 'they') - .10


def build(S):
    camp(S)
    S.camera([(START, dict(FIRST, blur=0)), (END, dict(FIRST, eye=(-.1, 5.6, .95), to=(0, 104, 32)))], hand=.1)
    S.cam.data.clip_end = 1e5
    S.bloom, S.halation = .28, .05
    return lambda t: None
