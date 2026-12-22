"""The keyhole fills the frame; the camera swings round as the lock opens and the pins light up; then in to the cuts."""
from _lock import *
five, tiny, pins, front, locked, every, them, cut, two = at('hook', 'five'), at('hook', 'tiny'), at('hook', 'pins'), at('hook', 'front'), at('hook', 'locked'), at('hook', 'every'), at('hook', 'them'), at('hook', 'cut'), at('hook', 'two')
START, END = 0.0, at('cuts', 'springs') - 0.12

def build(S):
    world(S); L = Lock(S, (), door=True); inside = face(S)
    S.camera([
        (-0.45,         HOLE_IN),
        (0.0,           HOLE),
        (tiny,          dict(eye=(-27, -52, 13), to=(9, 0, 3), lens=60, focus=(6, -1.4, 4))),
        (pins + 0.35,   dict(eye=(-3, -62, 12), to=(12, 0, 3.6), lens=60, focus=(13, -1.4, 5))),
        (front + .1,    dict(eye=(-10.5, -25, 9.2), to=(8.0, 0, 3.9), lens=58, blur=.005, focus=(6.5, -1.4, 4.4))),
        (locked + .35,  dict(eye=(-8.5, -24, 8.4), to=(8.4, 0, 3.8), lens=58, focus=(9.9, -1.4, 4.4))),
        (them + .1,     dict(eye=(25, -27, 7.6), to=(16.6, 0, 4.2), lens=58, focus=(17.8, -1.4, 4.6))),
        (cut + 0.12,    dict(eye=(15.5, -54, 9), to=(13.8, 0, 4.0), lens=60, blur=.003)),
        (END + 0.1,     dict(eye=(17.5, -50.5, 8.6), to=(13.9, 0, 4.2), lens=60)),
    ], hand=.12)
    S.shake(locked + .02, .007, .35)
    def pose(t):
        gap = 0.95 * tw(t, cut - 0.02, cut + 0.16, E.outBack) + settle(t, cut + .1, .06, 9, .12)
        L.set(open_=tw(t, 0.05, pins + 0.05, E.ioSine), part=gap, lift=[abs(settle(t, .03 * i, 1.7, 3.2, .17)) for i in range(5)])      # something in there just moved
        L.rotor.rotation_euler.x = math.radians(settle(t, locked + .02, 2.8, 5, .13))      # someone tries the door
        inside(1 - tw(t, .12, .6))
        for i, g in enumerate(L.glow):
            on = lerp(five, pins + 0.12, i / 4)
            g.default_value = 0.9 * pulse(t, on, .05, .9) + .6 * pulse(t, lerp(every, them + .15, i / 4), .06, .5) + 0.45 * pulse(t, lerp(two + .25, two + .85, i / 4), .05, .7)
    return pose
