"""The springs draw the steel halves back, then drive them down across the edge of the cylinder: it tries to turn, and cannot."""
from _lock import *
springs, shove, top, down, part_, turns, jam = (at('cuts', w) for w in ('springs', 'shove', 'top', 'down', 'part', 'turns', 'jam'))
END_LIGHT = 5000
START, END = springs - 0.12, at('wrong', 'slide') - 0.10

def build(S):
    world(S); L = Lock(S, ())
    end = S.track(S.light((-48, 25, -5), to=(0, 0, -1), power=0, color="#ffdcae", size=26).data, "energy")       # for the end of the cylinder, when we come to see it
    S.camera([
        (START,        dict(eye=(7, -31, 13), to=(11, 0, 9.2), lens=60, blur=.0045, focus=(10, -1.4, 9.5))),
        (top,          dict(eye=(12, -35, 13), to=(13.4, 0, 7.2), lens=60, focus=(13.5, -1.4, 8))),
        (down + .1,    dict(eye=(14.5, -41, 9), to=(13.8, 0, 3.8), lens=60, focus=(13.8, -1.4, 5))),
        (part_ + .1,    dict(eye=(-21, -35, 12), to=(5.5, 0, 2.6), lens=52, blur=.003, focus=(3, -1.4, 4))),
        (turns,        dict(eye=(-33, -17, 11), to=(2.5, 0, 1.9), lens=60, blur=.003, focus=(1, -1.4, 4))),       # from the end of the cylinder: here its turning shows
        (jam - .1,     dict(eye=(-29, -18, 11.2), to=(3.0, 0, 2.6), lens=62, focus=(2, -1.4, 5))),
        (END + .1,     dict(eye=(-22, -18.5, 11.4), to=(3.6, 0, 3.6), lens=64, focus=(3.8, -1.4, LINE))),        # and in, to the steel that stops it
    ], hand=.12)
    for i in range(5): S.shake(down + i * .055, .0035, .22)
    S.shake(jam, .007, .35)
    def pose(t):
        end.energy = END_LIGHT * tw(t, part_ - .1, turns, E.ioSine)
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
        L.rotor.rotation_euler.x = math.radians(heave(t, turns, 6) + heave(t, jam, 9) + heave(t, jam + .55, 9))
        x = lerp(-.6, 27.4, tw(t, part_ - .1, turns, E.io2))                    # the edge it has to clear, drawn along it
        L.light("red", .7 + .5 * pulse(t, jam, .04, .8) + .3 * pulse(t, jam + .55, .04, .6) if t > part_ - .1 else 0, b=x)
    return pose
