"""The cylinder turns: gold goes with it, steel stays behind."""
from _lock import *
sud, nothing, way = at('turn', 'suddenly'), at('turn', 'nothing'), at('turn', 'way', 1, 't1')
START, END = at('turn', 'and') - 0.30, at('yale', "it's") - 0.12
GO, DONE = nothing + 0.12, way + 0.75

def build(S):
    r = world(S); r["rim"].data.energy *= .5; r["top"].data.energy *= .3; L = Lock(S, ("mine",))
    S.camera([
        (START,       dict(eye=(-6, -44, 15), to=(9, 0, 4.2), lens=52, blur=.003, focus=(8, -5, 6))),           # along the clean line
        (GO,          dict(eye=(-34, -47, 20), to=(0, 0, 2.0), lens=46, focus=(0, -5, 3))),                   # round to the front
        (GO + .55,    dict(eye=(-44, -40, 21), to=(-3.6, 0, 1.4), lens=46, focus=(-2, -5, 2))),                 # with the turn
        (DONE,        dict(eye=(-49, -31, 29), to=(-3.8, 0, 1.0), lens=47, focus=(-1, -4, 2))),
        (END + .1,    dict(eye=(-51, -27, 31), to=(-3.4, 0, 1.2), lens=49, focus=(0, -4, 2))),
    ], hand=.12)
    S.shake(DONE - .03, .006, .35)
    def pose(t):
        k = tw(t, GO, DONE, lambda x: E.io3(x) if x < 1 else 1)
        L.set("mine", turn=90 * k + settle(t, DONE, 1.6, 6, .1), cylinder=True)
        L.light("green", .55 + .8 * pulse(t, GO, .05, .7) + 1.0 * pulse(t, DONE, .04, .9))
        for i, g in enumerate(L.glow): g.default_value = .3 + 1.0 * pulse(t, lerp(GO + .3, DONE - .1, i / 4), .08, .9)      # the halves it takes along
    return pose
