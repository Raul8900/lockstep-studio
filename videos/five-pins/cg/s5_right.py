"""The right key. Counted faster and faster, five cuts come onto one line, and the line goes green."""
from _lock import *
now, key, every, notch, line, onel = at('right', 'now'), at('right', 'key', 1, 't1'), at('right', 'each'), at('right', 'notch'), at('right', 'line'), at('right', 'one', 3)
count = [at('right', 'one', 2), at('right', 'two'), at('right', 'three'), at('right', 'four'), at('right', 'five')]
START, END = now - 0.12, at('turn', 'and') - 0.30
IN = every - 0.10
OUT = 42.0

def build(S):
    world(S); L = Lock(S, ("mine",))
    S.light((-34, 30, 20), to=(-26, 0, 0), power=0.6, color="#a9c8ff", size=16)        # behind the key: a cool edge against the dark
    S.light((-30, -34, 26), to=(-24, 0, 0), power=0.34, color="#ffe6c4", size=22)
    # the count runs faster and faster: tight on the first pin, then one pull back that gathers speed with it, until all five stand on one line
    step = [((-1, -21, 8.6), (6.3, 0, 5.2)), ((2, -25, 8.7), (7.9, 0, 5.0)), ((5.5, -31, 8.8), (9.9, 0, 4.8)), ((9, -39, 9), (11.9, 0, 4.5)), ((12.3, -53, 9.7), (13.7, 0, 4.1))]
    counting = []
    for i, (eye, to) in enumerate(step):
        k = dict(eye=eye, to=to, lens=60, blur=.004, focus=(XS[i], -1.4, 5.4))
        counting += [(count[i] + .08, k)]
    counting += [(onel - .24, dict(k, eye=Vector(to) + (Vector(eye) - Vector(to)) * .97))]
    S.camera([
        (START,          dict(eye=(0, -38, 20), to=(-41, 0, -4.5), lens=44, blur=.003, focus=(-28, -1, 0))),    # the whole key, coming at us
        (now + .5,       dict(eye=(1, -35, 17), to=(-34, 0, -3.2), lens=44, focus=(-28, -1, 0))),
        (key,            dict(eye=(-4, -33, 9.5), to=(-9, 0, .2), lens=47, focus=(-6, -1.2, 0))),
        (key + .7,       dict(eye=(4, -33, 7.5), to=(7, 0, 2.8), lens=56, focus=(8, -1.2, 2))),
        (IN,             dict(eye=(11, -31, 5.5), to=(11.4, 0, 2.6), lens=58, focus=(11, -1.3, 2.6))),
        (notch + .1,     dict(eye=(8.5, -17.5, 3.4), to=(8.9, 0, 1.7), lens=58, blur=.005, focus=(9.8, -1.3, 1.5))),        # one tooth, one pin
        (count[0] - .5,  dict(eye=(8.0, -17.0, 3.6), to=(8.6, 0, 1.8), lens=58, focus=(9.8, -1.3, 1.5))),
        *counting,
        (line - .05,     dict(eye=(13.5, -50, LINE), to=(13.8, 0, 3.9), lens=60, blur=.003, focus=(13.8, -1.4, LINE))),      # level with it: one straight line
        (line + .45,     dict(eye=(13.0, -47.5, LINE), to=(13.7, 0, 4.0), lens=60)),
        (END + .1,       dict(eye=(-9, -45, LINE), to=(11.6, 0, 4.2), lens=60, focus=(9, -1.4, LINE))),                   # round it, still level: it stays one
    ], hand=.12)
    a, b = onel, line + .22
    def pose(t):
        L.set("mine", back=OUT * (1 - tw(t, now + .1, IN, E.ioSine)))
        L.keys["mine"].rotation_euler.x = math.radians(-75 * (1 - tw(t, START - .5, key - .1, E.io2)))      # it rolls upright, the light running over it
        x = lerp(-.6, 27.4, tw(t, a, b, E.io2))
        L.light("red", .42 * (1 if t < b else 0), a=max(-.6, x))
        L.lines["red"][0].location.y = .03 if t > a - .03 else 0       # a hair behind the green while both show: two surfaces in one place hide each other
        L.light("green", (.9 + .5 * pulse(t, b, .05, 1.0)) if t > a else 0, b=x)
        for i, g in enumerate(L.glow):
            g.default_value = 1.3 * pulse(t, count[i], .05, .7) + .32 * tw(t, count[i], count[i] + .2) + .7 * pulse(t, lerp(a, b, (XS[i] + .6) / 28), .05, .9)
    return pose
