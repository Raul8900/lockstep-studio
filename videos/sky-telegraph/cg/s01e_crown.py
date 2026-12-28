"""It's midnight: straight up from a clearing in the spruces, into the crown where the rays of the whole sky close (held, no words)."""
from _sky import *
from _spruce import spruce

START, END = at('night', 'midnight', edge='t1') + .14, at('night', "storm's") - .30
# curtains on every side of the point the rays close on: the crown, complete
RING = [
    dict(at=[(-560, 300), (-300, 230), (-120, 170), (40, 165), (170, 95), (190, -30), (110, -150), (-40, -190)], fold=52, seed=3, light=1.5, red=1.3, hem=.8, rays=1.15, width=1.5, patchy=1.0),
    dict(at=[(120, -330), (-60, -260), (-210, -150), (-230, 10), (-150, 120), (-30, 90)], fold=50, seed=17, light=1.3, red=1.6, green=.9, hem=.6, rays=1.2, width=1.5, patchy=1.1),
    dict(at=[(520, 330), (330, 250), (290, 60), (330, -140), (200, -320)], fold=56, seed=12, light=1.2, red=2.0, green=.6, hem=.4, rays=1.2, tight=1.2, width=1.8, patchy=1.2),
    dict(at=[(-70, 60), (-10, 95), (75, 60), (90, -25), (30, -80), (-60, -60), (-95, 0)], fold=34, seed=24, light=.9, red=2.6, green=.25, hem=.2, rays=1.3, tight=1.2, width=1.2, patchy=1.1),
    dict(at=[(-560, 640), (-150, 520), (200, 540), (560, 600)], fold=60, seed=31, light=1.1, red=1.7, green=.8, hem=.6, rays=.9, width=3, patchy=1.2)]


def build(S):
    S.center, S.size = Vector((0, 0, 0)), 10
    sky = Sky(S, RING, bright=lambda t: 13 * (1 + .5 * tw(t, START, START + 1.0)), pace=1.7, stars=.2, core=.8, crown=lambda t: 1.5 * tw(t, START - .2, START + .9) * (1 + .12 * math.sin(t * 5)))
    S.env([sky.round()])
    S.paint(sky.seen, under=True)
    # the clearing: spruces all round, leaning in as one looks up
    q = np.random.RandomState(6)
    trees = [spruce(S, 3 + i, 20 + 3 * i) for i in range(3)]
    a = np.array([-34, -27, -21, -15.5, -8, 3.5, 10, 16.5, 22, 29, 36, -48, 48, -66, 66, -90, 90, -120, 120]) * pi / 180
    r = q.uniform(13, 21, len(a)) + 9 * np.exp(-(a / .22) ** 2)
    S.scatter(trees, np.stack([r * np.sin(a), r * np.cos(a), -2.2 + 0 * a], 1), q.uniform(.75, 1.15, len(a)), turn=np.stack([0 * a, 0 * a, q.uniform(0, TAU, len(a))], 1), name="clearing")
    for l in (S.light((-30, -50, 60), to=(0, 10, 10), kind="sun", color="#ff5a4c", size=40), S.light((40, 60, 70), to=(0, 10, 10), kind="sun", color="#ff6a50", size=30)):
        l.data.energy = 1.8
    d = lambda el, az=0: (100 * math.sin(math.radians(az)) * math.cos(math.radians(el)), 100 * math.cos(math.radians(az)) * math.cos(math.radians(el)), 100 * math.sin(math.radians(el)))
    S.camera([(START, dict(eye=(0, 0, 0), to=d(62, -3), lens=22, roll=0, blur=0)), (END, dict(to=d(76, 1), lens=17, roll=.26))], hand=.05)
    S.bloom, S.halation = .30, .05
    return lambda t: None
