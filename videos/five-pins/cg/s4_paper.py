"""Four cuts on the line and one 0.38 mm over it: four real sheets of paper slide in beside the gap. It will not turn."""
from _lock import *
miss, four, paper, single, budge = at('wrong', 'one', 2), at('wrong', 'four'), at('wrong', 'paper'), at('wrong', 'lock'), at('wrong', 'budge')
START, END = miss - 0.12, at('right', 'now') - 0.12

def build(S):
    world(S); L = Lock(S, ("nearly",))
    m = S.mat("paper", "#8f897a", wear=0)
    sheets = [S.box((15, 2, .078), at=(0, 0, 0), mat=m, name=f"sheet{i}") for i in range(4)]
    S.anchor("stack", sheets[2], (-7.0, -1.0, 0)); S.anchor("gap", None, (17.8, -1.5, LINE + STEP / 2))
    S.camera([
        (START,       dict(eye=(12, -33, 8.6), to=(14.6, 0, 5.4), lens=62, blur=.003, focus=(17, -1.5, 6.4))),
        (four + .15,  dict(eye=(17.2, -13.4, 6.95), to=(18.2, 0, 6.35), lens=64, blur=.0016, focus=(18.6, -1.9, 6.5))),   # the gap, as big as it gets
        (paper + .1,  dict(eye=(17.2, -12.0, 6.85), to=(18.3, 0, 6.4), lens=64, blur=.0014, focus=(18.6, -2.2, 6.5))),
        (single,      dict(eye=(17.0, -11.4, 6.8), to=(18.2, 0, 6.4), lens=64)),
        (budge,       dict(eye=(7, -33, 10), to=(12.2, 0, 4.9), lens=58, blur=.003, focus=(13.8, -1.4, LINE))),
        (END + .1,    dict(eye=(4, -29, 10), to=(10.8, 0, 5.2), lens=58, focus=(9.8, -1.4, LINE))),
    ], hand=.14)
    S.shake(budge, .006, .3)
    def pose(t):
        L.set("nearly")
        for i, s in enumerate(sheets):
            k = tw(t, four - .1 + i * .11, four + .35 + i * .11, E.out4) * (1 - tw(t, single + .1, single + .5, E.in3))
            s.location = (lerp(60, 26.0 + .16 * i, k), -2.95 - .05 * i, LINE + STEP * (i + .5) / 4)
        L.rotor.rotation_euler.x = math.radians(settle(t, budge, 2.6, 4.5, .12) + settle(t, budge + .5, 2.0, 4.5, .12))
        L.light("red", .45 - .22 * tw(t, miss + .6, four) * (1 - tw(t, single, budge)) + .5 * pulse(t, budge, .04, .8) + .3 * pulse(t, budge + .5, .04, .6))
        L.glow[3].default_value = .9 * pulse(t, single, .06, 1.2)
    return pose
