"""The right key. Counted one by one, five cuts come onto one line, and the line goes green."""
from _lock import *
now, key, every, notch, line, onel = at('right', 'now'), at('right', 'key', 1, 't1'), at('right', 'each'), at('right', 'notch'), at('right', 'line'), at('right', 'one', 3)
count = [at('right', 'one', 2), at('right', 'two'), at('right', 'three'), at('right', 'four'), at('right', 'five')]
START, END = now - 0.12, at('turn', 'and') - 0.30
IN = every - 0.10

def build(S):
    world(S); L = Lock(S, ("mine",))
    S.camera([
        (START,          dict(eye=(-13, -40, 9), to=(-1, 0, 1.5), lens=60, blur=.0045, focus=(1, -1.2, 0))),
        (key + .2,       dict(eye=(1, -36, 7.5), to=(7, 0, 2.6), lens=60, focus=(9, -1.2, 1.5))),
        (IN,             dict(eye=(12, -38, 7), to=(13.4, 0, 3.4), lens=58, focus=(14, -1.3, 3.4))),
        (count[0] - .1,  dict(eye=(5, -35, 8.5), to=(8.6, 0, 4.6), lens=60, focus=(7, -1.4, 5.8))),
        (count[4],       dict(eye=(17, -35, 8.5), to=(17.0, 0, 4.6), lens=60, focus=(20, -1.4, 5.8))),
        (onel,           dict(eye=(14.5, -54, 8.5), to=(13.7, 0, 4.0), lens=60, blur=.0025, focus=(13.7, -1.4, 6.2))),
        (END + .1,       dict(eye=(12, -48, 8), to=(13.7, 0, 4.4), lens=60)),
    ], hand=.12)
    a, b = onel, line + .22
    def pose(t):
        L.set("mine", back=33 * (1 - tw(t, now + .05, IN, E.io2)))
        x = lerp(-.6, 27.4, tw(t, a, b, E.io2))
        L.light("red", .42 * (1 if t < b else 0), a=max(-.6, x))
        L.light("green", (.9 + .5 * pulse(t, b, .05, 1.0)) if t > a else 0, b=x)
        for i, g in enumerate(L.glow):
            g.default_value = 1.3 * pulse(t, count[i], .05, .7) + .32 * tw(t, count[i], count[i] + .2) + .7 * pulse(t, lerp(a, b, (XS[i] + .6) / 28), .05, .9)
    return pose
