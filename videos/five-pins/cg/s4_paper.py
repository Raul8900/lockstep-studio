"""Four cuts on the line and one 0.38 mm over it: four real sheets of paper slide in beside the gap. It will not turn."""
from _lock import *
miss, and_, four, paper, single, budge = at('wrong', 'one', 2), at('wrong', 'and'), at('wrong', 'four'), at('wrong', 'paper'), at('wrong', 'lock'), at('wrong', 'budge')
END_LIGHT = 14000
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
    end = S.track(S.light((-60, -34, 34), to=(-12, 0, -2), power=0, color="#cfe0ff", size=30).data, "energy")     # for the handle, when we come back to it
    S.camera([
        (START,       dict(eye=(12, -40, 8.2), to=(14.6, 0, 5.2), lens=76, blur=.003, focus=(17, -1.5, 6.4))),
        (four + .15,  dict(eye=(17.4, -30, eye), to=(18.0, 0, 5.75), lens=132, blur=.0020, focus=(18.4, -1.7, 6.5))),   # the gap, as big as it gets
        (paper + .1,  dict(eye=(17.4, -28.4, eye), to=(18.2, 0, 5.8), lens=134, blur=.0020, focus=(18.4, -1.7, 6.5))),
        (and_,        dict(eye=(17.4, -27.6, eye), to=(18.2, 0, 5.8), lens=134)),
        (budge - .1,  dict(eye=(-54, -29, 21), to=(-4.5, 0, -.6), lens=54, blur=.0025, focus=(-8, -1.4, 0))),                # back to the key's handle: whoever holds it feels this
        (END + .1,    dict(eye=(-50, -28, 20), to=(-4, 0, -.2), lens=56, focus=(-7, -1.4, 0))),
    ], hand=.14)
    S.shake(budge, .006, .3)
    def pose(t):
        end.energy = END_LIGHT * tw(t, and_, budge - .1, E.ioSine)
        L.set("nearly")
        for i, s in enumerate(sheets):
            k = tw(t, four - .1 + i * .11, four + .35 + i * .11, E.out4) * (1 - tw(t, single + .1, single + .5, E.in3))
            s.location = (lerp(60, 25.9 + .07 * ((i * 3) % 4), k), -1.83, LINE + STEP * (i + .5) / 4)
        L.rotor.rotation_euler.x = math.radians(heave(t, budge, 9) + heave(t, budge + .5, 9))
        L.light("red", .45 - .22 * tw(t, miss + .6, four) * (1 - tw(t, single, budge)) + .5 * pulse(t, budge, .04, .8) + .3 * pulse(t, budge + .5, .04, .6))
        L.glow[3].default_value = .9 * pulse(t, single, .06, 1.2)
    return pose
