"""The twist: the key was never what the lock felt. It fades out of the cylinder; the five pins stay lined up on
nothing; and the cylinder turns by itself."""
from _lock import *
but, never, key, felt, pins, whatever, lines, opens = (at('twist', w) for w in ('but', 'never', 'key', 'felt', 'pins', 'whatever', 'lines', 'opens'))
START, END = but - 0.30, at('loop', 'so') - 0.10
GONE = (never - .05, key + .45)
GO, DONE = lines - 0.05, opens + 0.50

def build(S):
    world(S); L = Lock(S, ("mine",))
    alphas = []
    for o in L.keys["mine"].children:
        m = o.data.materials[0]
        if all(m != q for q, _ in alphas): alphas.append((m, S.socket(m, "Alpha")))
    S.camera([
        (START,        dict(eye=(-8, -50, 13), to=(5, 0, 2.6), lens=56, blur=.003, focus=(6, -1.4, 3))),
        (key + .3,     dict(eye=(4, -46, 10), to=(11, 0, 3.4), lens=56, focus=(13, -1.4, 4))),
        (pins + .2,    dict(eye=(13, -40, 8.5), to=(13.4, 0, 4.0), lens=58, focus=(13.6, -1.4, 5))),
        (GO,           dict(eye=(6, -48, 11), to=(12, 0, 3.6), lens=56, blur=.0025)),
        (DONE,         dict(eye=(-24, -46, 20), to=(7, 0, 3.0), lens=54, focus=(5, -4, 4))),
        (END + .1,     dict(eye=(-28, -43, 21), to=(6.5, 0, 3.0), lens=54)),
    ], hand=.12)
    S.shake(DONE - .03, .005, .3)
    def pose(t):
        L.set("mine", turn=90 * tw(t, GO, DONE, E.io3) + settle(t, DONE, 1.6, 6, .1), cylinder=t > GO - .02)
        for _, a in alphas: a.default_value = 1 - tw(t, *GONE, E.ioSine)
        L.light("green", .55 + .5 * pulse(t, pins, .05, .9) + .9 * pulse(t, DONE, .04, .9))
        for i, g in enumerate(L.glow):
            g.default_value = .3 + .9 * pulse(t, lerp(felt, pins + .15, i / 4), .05, .8)
    return pose
