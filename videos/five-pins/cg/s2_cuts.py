"""The springs draw the steel halves back, then drive them down across the edge of the cylinder: it tries to turn, and cannot."""
from _lock import *
springs, shove, top, down, part_, turns, jam = (at('cuts', w) for w in ('springs', 'shove', 'top', 'down', 'part', 'turns', 'jam'))
START, END = springs - 0.12, at('wrong', 'slide') - 0.10

def build(S):
    world(S); L = Lock(S, ())
    S.camera([
        (START,        dict(eye=(7, -31, 13), to=(11, 0, 9.2), lens=60, blur=.0045, focus=(10, -1.4, 9.5))),
        (top,          dict(eye=(12, -35, 13), to=(13.4, 0, 7.2), lens=60, focus=(13.5, -1.4, 8))),
        (down + .1,    dict(eye=(14.5, -41, 9), to=(13.8, 0, 3.8), lens=60, focus=(13.8, -1.4, 5))),
        (part_ + .1,    dict(eye=(-21, -35, 12), to=(5.5, 0, 2.6), lens=52, blur=.003, focus=(3, -1.4, 4))),
        (turns + .1,    dict(eye=(-15, -30, 11.5), to=(5.9, 0, 3.6), lens=55, focus=(5, -1.4, 5))),       # the end of the cylinder: it wants to turn
        (jam + .1,     dict(eye=(1.0, -24.5, 10.8), to=(9.2, 0, 5.3), lens=58, focus=(8.5, -1.4, LINE))),   # and on to what stops it
        (END + .1,     dict(eye=(5.5, -21.5, 9.8), to=(10.6, 0, 5.6), lens=58, focus=(9.8, -1.4, LINE))),
    ], hand=.12)
    for i in range(5): S.shake(down + i * .055, .0035, .22)
    S.shake(jam, .007, .35)
    def pose(t):
        load = 1.1 * tw(t, springs, top, E.ioSine)                              # the springs draw back before they strike
        L.set(drop=1)
        for i in range(5):
            hit = down + i * .055 - .02
            k = tw(t, hit - .13, hit, E.in3)
            low = REST + LEN[i]
            d = lerp(LINE + 0.35 + load, low, k) + abs(settle(t, hit, .42, 6, .09))
            L.drivers[i].location.z = d
            L.springs[i].obj.location.z = d + DRIVER - .05
            L.springs[i].stretch(CAP - d - DRIVER + .05)
            L.glow[i].default_value = .25 * (1 - k)
        k = settle(t, turns, 3.6, 4.0, .14) + settle(t, jam, 4.6, 4.0, .14) + settle(t, jam + .55, 3.4, 4.0, .13)
        L.rotor.rotation_euler.x = math.radians(k)
        x = lerp(-.6, 27.4, tw(t, part_ - .1, turns, E.io2))                    # the edge it has to clear, drawn along it
        L.light("red", .7 + .5 * pulse(t, jam, .04, .8) + .3 * pulse(t, jam + .55, .04, .6) if t > part_ - .1 else 0, b=x)
    return pose
