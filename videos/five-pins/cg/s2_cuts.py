"""The springs draw the steel halves back, then drive them down across the edge of the cylinder: it tries to turn, and cannot."""
from _lock import *
springs, shove, top, down, part_, turns, jam = (at('cuts', w) for w in ('springs', 'shove', 'top', 'down', 'part', 'turns', 'jam'))
START, END = springs - 0.12, at('wrong', 'slide') - 0.10

def build(S):
    world(S); L = Lock(S, ())
    S.camera([
        (START,        dict(eye=(7, -31, 13), to=(11, 0, 9.2), lens=60, blur=.0045, focus=(10, -1.4, 9.5))),
        (top,          dict(eye=(12, -35, 13), to=(13.4, 0, 8.6), lens=60, focus=(13.5, -1.4, 8))),
        (down + .1,    dict(eye=(14.5, -41, 9), to=(13.8, 0, 5.2), lens=60, focus=(13.8, -1.4, 5))),
        (part_ + .15,   dict(eye=(17, -47, 9), to=(13.8, 0, 4.2), lens=60, blur=.003)),
        (turns + .35,  dict(eye=(1.5, -25, 11.5), to=(9.3, 0, 5.4), lens=58, focus=(9.8, -1.4, LINE))),       # down to the edge itself
        (jam + .1,     dict(eye=(3.5, -23, 10.6), to=(9.9, 0, 5.5), lens=58, focus=(9.8, -1.4, LINE))),
        (END + .1,     dict(eye=(8.5, -21.5, 9.6), to=(11.2, 0, 5.6), lens=58, focus=(13.8, -1.4, LINE))),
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
        k = settle(t, turns, 2.0, 4.5, .12) + settle(t, jam, 3.2, 4.5, .13) + settle(t, jam + .55, 2.2, 4.5, .12)
        L.rotor.rotation_euler.x = math.radians(k)
        x = lerp(-.6, 27.4, tw(t, part_ - .1, turns, E.io2))                    # the edge it has to clear, drawn along it
        L.light("red", .7 + .5 * pulse(t, jam, .04, .8) + .3 * pulse(t, jam + .55, .04, .6) if t > part_ - .1 else 0, b=x)
    return pose
