"""The wrong key goes in, the pins ride its teeth, and none of the cuts lands on the line."""
from _lock import *
slide, key, land, line, high, low = at('wrong', 'slide'), at('wrong', 'key', 1, 't1'), at('wrong', 'land'), at('wrong', 'line'), at('wrong', 'high'), at('wrong', 'low')
this1, this2 = at('wrong', 'this'), at('wrong', 'this', 2)
START, END = slide - 0.10, at('wrong', 'one', 2) - 0.12
IN = at('wrong', 'every') - 0.12                                  # the moment the key is home
OUT = 38.0

def build(S):
    world(S); L = Lock(S, ("wrong",))
    S.light((-60, -46, 30), to=(-40, 0, -2), power=0.55, color="#ffe6c4", size=30)      # on the key while it is outside
    S.light((-40, 34, 22), to=(-34, 0, 0), power=0.35, color="#a9c8ff", size=16)
    S.camera([
        (START,       dict(eye=(-88, -17, 15), to=(-24, 0, -1.5), lens=46, blur=.003, focus=(-50, -1.2, -1))),    # over the key, as the hand sees it
        (slide + .45, dict(eye=(-78, -21, 14), to=(-16, 0, -1.0), lens=46, focus=(-30, -1.2, 0))),
        (key + .15,   dict(eye=(-13, -34, 9), to=(1.5, 0, 1.4), lens=52, blur=.004, focus=(4, -1.2, 1))),        # and in with its teeth
        (IN,          dict(eye=(7.5, -31, 8), to=(10.6, 0, 3.8), lens=56, focus=(11, -1.4, 4))),
        (line - .1,   dict(eye=(17.5, -47, 8), to=(13.8, 0, 4), lens=58)),
        (this1 + .3,  dict(eye=(19, -27, 9), to=(17.2, 0, 6.0), lens=62, blur=.005, focus=(17.8, -1.4, 7))),
        (high + .15,  dict(eye=(19.5, -26, 9), to=(17.4, 0, 6.0), lens=62)),
        (this2 + .3,  dict(eye=(21, -26, 7), to=(20.6, 0, 5.0), lens=62, focus=(21.7, -1.4, 5))),
        (END + .1,    dict(eye=(22, -25, 6.6), to=(20.8, 0, 4.9), lens=62)),
    ], hand=.14)
    def pose(t):
        L.set("wrong", back=OUT * (1 - tw(t, slide - .35, IN, E.ioSine)))
        L.light("red", .4 + .8 * pulse(t, land + .2, .25, .9) + .3 * pulse(t, high, .05, .6) + .3 * pulse(t, low, .05, .6))
        L.glow[3].default_value = 1.0 * pulse(t, high - .05, .06, 1.0)
        L.glow[4].default_value = 1.0 * pulse(t, low - .05, .06, 1.0)
    return pose
