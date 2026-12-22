"""The twist: the key was never what the lock felt. It burns away; the five pins stay lined up on its
outline, then on nothing; and the cylinder turns by itself."""
from _lock import *
but, never, key, felt, pins, whatever, lines, opens = (at('twist', w) for w in ('but', 'never', 'key', 'felt', 'pins', 'whatever', 'lines', 'opens'))
START, END = but - 0.30, at('loop', 'so') - 0.10
GONE = (never - .05, key + .30)
GO, DONE = lines - 0.05, opens + 0.50

def build(S):
    world(S); L = Lock(S, ("mine",))
    m = L.keys["mine"].children[0].data.materials[0]                       # it goes from its handle to its tip, along a bright edge
    burn, cut, _ = S.wipe(m, "#ffd890", lo=-60, edge=.3)
    g = S.mat("glow", "#ffcf70", **{"Base Color": (0, 0, 0, 1)})             # and leaves what the pins were feeling: its outline
    trace = S.wire([(x, -1.02, -R + profile(MINE, x)) for x in [1 + .1 * k for k in range(257)]], .07, mat=g, smooth=False, name="trace")
    left, _, drawn = S.wipe(g, "#ffcf70", hi=-60)
    S.camera([
        (START,        dict(eye=(-22, -36, 11), to=(1, 0, .8), lens=50, blur=.003, focus=(2, -1.4, 1))),
        (key + .3,     dict(eye=(1.5, -23, 2.2), to=(8.5, 0, 2.3), lens=50, blur=.0045, focus=(8, -1.4, 2.5))),       # low and close, as the key goes
        (pins + .25,   dict(eye=(19, -22, 1.2), to=(17.2, 0, 3.0), lens=50, focus=(17.8, -1.4, 3.5))),                # past the pins it leaves hanging
        (GO - .25,     dict(eye=(8, -44, 8), to=(11.5, 0, 3.4), lens=50, blur=.003, focus=(12, -3, 4))),
        (DONE,         dict(eye=(-42, -36, 19), to=(4.5, 0, 2.2), lens=52, focus=(2, -4, 3))),                        # and it turns, with nothing in it
        (END + .1,     dict(eye=(-47, -31, 20), to=(4, 0, 2.2), lens=53, focus=(2, -4, 3))),
    ], hand=.12)
    S.shake(DONE - .03, .005, .3)
    def pose(t):
        L.set("mine", turn=90 * tw(t, GO, DONE, E.io3) + settle(t, DONE, 1.6, 6, .1), cylinder=tw(t, GO - .6, GO - .06, E.io2), way=(-46, -1.5, 0))      # the half slides back in from the front, as a cylinder goes in
        x = lerp(-27, 29, tw(t, *GONE, E.ioSine)) if t > GONE[0] else -60
        cut.default_value, burn.default_value, drawn.default_value = x, 7 if t < GONE[1] else 0, x
        left.default_value = 3.2 * (1 - tw(t, GO - .75, GO - .4)); trace.hide_render = t < GONE[0] or t > GO - .4
        L.light("green", .55 + .5 * pulse(t, pins, .05, .9) + .9 * pulse(t, DONE, .04, .9))
        for i, g in enumerate(L.glow):
            g.default_value = .3 + .9 * pulse(t, lerp(felt, pins + .15, i / 4), .05, .8)
    return pose
