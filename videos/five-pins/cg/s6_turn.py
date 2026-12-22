"""The cylinder turns: gold goes with it, steel stays behind."""
from _lock import *
sud, nothing, way = at('turn', 'suddenly'), at('turn', 'nothing'), at('turn', 'way', 1, 't1')
START, END = at('turn', 'and') - 0.30, at('yale', "it's") - 0.12
GO, DONE = nothing + 0.12, way + 0.75

def build(S):
    world(S); L = Lock(S, ("mine",))
    S.camera([
        (START,       dict(eye=(-20, -62, 24), to=(5, 0, 3.0), lens=50, blur=.0025, focus=(4, -5, 5))),
        (GO,          dict(eye=(-30, -54, 22), to=(3.5, 0, 2.6), lens=50)),
        (DONE,        dict(eye=(-36, -36, 27), to=(5, 0, 2.8), lens=52, focus=(4, -3, 6))),
        (END + .1,    dict(eye=(-36, -33, 28), to=(5.5, 0, 3.0), lens=53)),
    ], hand=.12)
    S.shake(DONE - .03, .006, .35)
    def pose(t):
        k = tw(t, GO, DONE, lambda x: E.io3(x) if x < 1 else 1)
        L.set("mine", turn=90 * k + settle(t, DONE, 1.6, 6, .1), cylinder=True)
        L.light("green", .55 + .8 * pulse(t, GO, .05, .7) + 1.0 * pulse(t, DONE, .04, .9))
        for g in L.glow: g.default_value = .35
    return pose
