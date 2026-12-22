"""Four cuts on the line and one 0.38 mm over it: four real sheets of paper slide in beside the gap. It will not turn."""
from _lock import *
miss, four, paper, single, budge = at('wrong', 'one', 2), at('wrong', 'four'), at('wrong', 'paper'), at('wrong', 'lock'), at('wrong', 'budge')
START, END = miss - 0.12, at('right', 'now') - 0.12

def build(S):
    world(S); L = Lock(S, ("nearly",))
    m = S.mat("paper", "#8f897a", wear=0)
    sheets = [S.box((15, 4, .078), at=(0, 0, 0), mat=m, name=f"sheet{i}") for i in range(4)]
    S.anchor("stack", sheets[2], (-7.0, -2.0, 0)); S.anchor("gap", None, (17.8, -1.5, LINE + STEP / 2))
    S.camera([
        (START,       dict(eye=(12, -33, 8.6), to=(14.6, 0, 5.4), lens=62, blur=.003, focus=(17, -1.5, 6.4))),
        (paper + .1,  dict(eye=(18.4, -21.0, 7.0), to=(19.2, 0, 6.1), lens=64, blur=.004, focus=(18, -2.2, 6.5))),
        (single,      dict(eye=(18.2, -20.2, 6.95), to=(19.0, 0, 6.1), lens=64)),
        (budge,       dict(eye=(12, -44, 9), to=(14, 0, 4), lens=58, focus=(15, -1.4, 5.5))),
        (END + .1,    dict(eye=(11, -46, 9), to=(13.8, 0, 3.8), lens=58)),
    ], hand=.14)
    S.shake(budge, .006, .3)
    def pose(t):
        L.set("nearly")
        for i, s in enumerate(sheets):
            k = tw(t, four - .1 + i * .11, four + .35 + i * .11, E.out4) * (1 - tw(t, single + .1, single + .5, E.in3))
            s.location = (lerp(60, 26.9 + .22 * i, k), -4.3 - .12 * i, LINE + STEP * (i + .5) / 4)
        L.rotor.rotation_euler.x = math.radians(settle(t, budge, 2.6, 4.5, .12) + settle(t, budge + .5, 2.0, 4.5, .12))
        L.light("red", .45 + .5 * pulse(t, budge, .04, .8) + .3 * pulse(t, budge + .5, .04, .6))
        L.glow[3].default_value = .9 * pulse(t, single, .06, 1.2)
    return pose
