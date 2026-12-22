"""The right key. Counted one by one, five cuts come onto one line, and the line goes green."""
from _lock import *
now, key, every, notch, line, onel = at('right', 'now'), at('right', 'key', 1, 't1'), at('right', 'each'), at('right', 'notch'), at('right', 'line'), at('right', 'one', 3)
count = [at('right', 'one', 2), at('right', 'two'), at('right', 'three'), at('right', 'four'), at('right', 'five')]
START, END = now - 0.12, at('turn', 'and') - 0.30
IN = every - 0.10
OUT = 42.0

def build(S):
    world(S); L = Lock(S, ("mine",))
    S.light((-34, 30, 20), to=(-26, 0, 0), power=0.45, color="#a9c8ff", size=16)        # behind the key: a cool edge against the dark
    S.light((-30, -34, 26), to=(-24, 0, 0), power=0.35, color="#ffe6c4", size=22)
    S.camera([
        (START,          dict(eye=(2, -31, 13), to=(-27, 0, -1.5), lens=40, blur=.0035, focus=(-19, -1, 0))),     # the whole key, coming at us
        (key,            dict(eye=(-5, -33, 9), to=(-9, 0, .4), lens=48, focus=(-6, -1.2, 0))),
        (key + .7,       dict(eye=(4, -33, 7.5), to=(7, 0, 2.8), lens=56, focus=(8, -1.2, 2))),
        (IN,             dict(eye=(12, -38, 7), to=(13.4, 0, 3.4), lens=58, focus=(14, -1.3, 3.4))),
        (count[0] - .1,  dict(eye=(5, -35, 8.5), to=(8.6, 0, 4.6), lens=60, focus=(7, -1.4, 5.8))),
        (count[4],       dict(eye=(17, -35, 8.5), to=(17.0, 0, 4.6), lens=60, focus=(20, -1.4, 5.8))),
        (onel,           dict(eye=(14.5, -54, 8.5), to=(13.7, 0, 4.0), lens=60, blur=.0025, focus=(13.7, -1.4, 6.2))),
        (END + .1,       dict(eye=(12, -48, 8), to=(13.7, 0, 4.4), lens=60)),
    ], hand=.12)
    a, b = onel, line + .22
    def pose(t):
        L.set("mine", back=OUT * (1 - tw(t, now - .1, IN, E.ioSine)))
        L.keys["mine"].rotation_euler.x = math.radians(-75 * (1 - tw(t, START - .5, key - .1, E.io2)))      # it rolls upright, the light running over it
        x = lerp(-.6, 27.4, tw(t, a, b, E.io2))
        L.light("red", .42 * (1 if t < b else 0), a=max(-.6, x))
        L.light("green", (.9 + .5 * pulse(t, b, .05, 1.0)) if t > a else 0, b=x)
        for i, g in enumerate(L.glow):
            g.default_value = 1.3 * pulse(t, count[i], .05, .7) + .32 * tw(t, count[i], count[i] + .2) + .7 * pulse(t, lerp(a, b, (XS[i] + .6) / 28), .05, .9)
    return pose
