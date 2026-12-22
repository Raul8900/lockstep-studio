"""Four cuts on the line and one 0.38 mm over it: four real sheets of paper slide in beside the gap. It will not turn."""
from _lock import *
miss, four, paper, single, budge = at('wrong', 'one', 2), at('wrong', 'four'), at('wrong', 'paper'), at('wrong', 'lock'), at('wrong', 'budge')
START, END = miss - 0.12, at('right', 'now') - 0.12

def build(S):
    world(S); L = Lock(S, ("nearly",), line=.03)
    S.exposure = -0.2
    m = S.mat("paper", "#d2ccbe", wear=0.3)
    def sheet(i):                                                   # office paper, 0.095 mm: flat, its edge cut clean
        r = rng(i + 5); bm = bmesh.new(); nx, ny, ph, skew = 40, 4, r(0, 6), r(-.10, .10)
        g = [[bm.verts.new((-7.5 + 15 * u / nx + skew * (v / ny - .5) * (1 - u / nx), -.325 + .65 * v / ny, .003 * math.sin(u * .35 + ph))) for u in range(nx + 1)] for v in range(ny + 1)]
        for v in range(ny):
            for u in range(nx): bm.faces.new((g[v][u], g[v][u + 1], g[v + 1][u + 1], g[v + 1][u]))
        o = S._mesh(bm, f"sheet{i}", 0, 30, mat=m)
        md = o.modifiers.new("thick", "SOLIDIFY"); md.thickness, md.offset = .088, 0
        return o
    sheets = [sheet(i) for i in range(4)]
    S.anchor("g0", None, (17.2, -PR, LINE)); S.anchor("g1", None, (17.2, -PR, LINE + STEP))
    eye = LINE + STEP / 2                                           # level with the gap and far off, so the stack and the gap can be compared
    S.camera([
        (START,       dict(eye=(12, -40, 8.2), to=(14.6, 0, 5.2), lens=76, blur=.003, focus=(17, -1.5, 6.4))),
        (four + .15,  dict(eye=(17.4, -30, eye), to=(18.0, 0, 5.75), lens=132, blur=.0020, focus=(18.4, -1.7, 6.5))),   # the gap, as big as it gets
        (paper + .1,  dict(eye=(17.4, -28.4, eye), to=(18.2, 0, 5.8), lens=134, blur=.0020, focus=(18.4, -1.7, 6.5))),
        (single,      dict(eye=(17.4, -27.6, eye), to=(18.2, 0, 5.8), lens=134)),
        (budge,       dict(eye=(7, -33, 10), to=(12.2, 0, 4.9), lens=58, blur=.003, focus=(13.8, -1.4, LINE))),
        (END + .1,    dict(eye=(4, -29, 10), to=(10.8, 0, 5.2), lens=58, focus=(9.8, -1.4, LINE))),
    ], hand=.14)
    S.shake(budge, .006, .3)
    def pose(t):
        L.set("nearly")
        for i, s in enumerate(sheets):
            k = tw(t, four - .1 + i * .11, four + .35 + i * .11, E.out4) * (1 - tw(t, single + .1, single + .5, E.in3))
            s.location = (lerp(60, 25.9 + .07 * ((i * 3) % 4), k), -1.83, LINE + STEP * (i + .5) / 4)
        L.rotor.rotation_euler.x = math.radians(settle(t, budge, 2.6, 4.5, .12) + settle(t, budge + .5, 2.0, 4.5, .12))
        L.light("red", .45 - .22 * tw(t, miss + .6, four) * (1 - tw(t, single, budge)) + .5 * pulse(t, budge, .04, .8) + .3 * pulse(t, budge + .5, .04, .6))
        L.glow[3].default_value = .9 * pulse(t, single, .06, 1.2)
    return pose
