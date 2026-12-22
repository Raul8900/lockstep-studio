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
        (START,        dict(eye=(-22, -36, 11), to=(1, 0, .8), lens=50, blur=.003, focus=(2, -1.4, 1))),
        (key + .3,     dict(eye=(1.5, -23, 2.2), to=(8.5, 0, 2.3), lens=50, blur=.0045, focus=(8, -1.4, 2.5))),       # low and close, as the key goes
        (pins + .25,   dict(eye=(19, -22, 1.2), to=(17.2, 0, 3.0), lens=50, focus=(17.8, -1.4, 3.5))),                # past the pins it leaves hanging
        (GO - .15,     dict(eye=(12, -34, 5), to=(13, 0, 3.6), lens=50, blur=.003, focus=(13.6, -1.4, 5))),
        (DONE,         dict(eye=(-42, -36, 19), to=(4.5, 0, 2.2), lens=52, focus=(2, -4, 3))),                        # and it turns, with nothing in it
        (END + .1,     dict(eye=(-47, -31, 20), to=(4, 0, 2.2), lens=53, focus=(2, -4, 3))),
    ], hand=.12)
    S.shake(DONE - .03, .005, .3)
    def pose(t):
        L.set("mine", turn=90 * tw(t, GO, DONE, E.io3) + settle(t, DONE, 1.6, 6, .1), cylinder=tw(t, GO - .5, GO - .06, E.out3))
        for _, a in alphas: a.default_value = 1 - tw(t, *GONE, E.ioSine)
        L.light("green", .55 + .5 * pulse(t, pins, .05, .9) + .9 * pulse(t, DONE, .04, .9))
        for i, g in enumerate(L.glow):
            g.default_value = .3 + .9 * pulse(t, lerp(felt, pins + .15, i / 4), .05, .8)
    return pose
