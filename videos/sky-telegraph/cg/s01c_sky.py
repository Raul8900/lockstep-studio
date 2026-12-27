"""Where the spark came from: over his shoulder, out through a pane of the window, and up. The sky swells on "small"."""
from _washington import *

START, END = at('hook', 'that') - .06, at('sun', 'four') - .10

# curtains on every side of the point the rays close on: the crown, complete
RING = [
    dict(at=[(-560, 300), (-300, 230), (-120, 170), (40, 165), (170, 95), (190, -30), (110, -150), (-40, -190)], fold=52, seed=3, light=1.5, red=1.3, hem=.8, rays=1.15, width=1.5, patchy=1.0),
    dict(at=[(120, -330), (-60, -260), (-210, -150), (-230, 10), (-150, 120), (-30, 90)], fold=50, seed=17, light=1.3, red=1.6, green=.9, hem=.6, rays=1.2, width=1.5, patchy=1.1),
    dict(at=[(520, 330), (330, 250), (290, 60), (330, -140), (200, -320)], fold=56, seed=12, light=1.2, red=2.0, green=.6, hem=.4, rays=1.2, tight=1.2, width=1.8, patchy=1.2),
    dict(at=[(-70, 60), (-10, 95), (75, 60), (90, -25), (30, -80), (-60, -60), (-95, 0)], fold=34, seed=24, light=.9, red=2.6, green=.25, hem=.2, rays=1.3, tight=1.2, width=1.2, patchy=1.1),
    dict(at=[(-560, 640), (-150, 520), (200, 540), (560, 600)], fold=60, seed=31, light=1.1, red=1.7, green=.8, hem=.6, rays=.9, width=3, patchy=1.2)]


def build(S):
    sm = at('hook', 'small')
    pose, _ = washington(S, [], lambda t: .55, lambda t: .9, lambda t: (10, 14), town=True, lines=RING, crown=lambda t: .22 + .22 * tw(t, sm - .2, sm + .35), bright=lambda t: 6 + 3.5 * tw(t, sm - .2, sm + .35) * (1 - .4 * tw(t, sm + .4, END)))
    px, pz = F.x + 1.3, TIP.z - 1.56 - .9 + 13.4 * .625                              # the middle of a pane
    n = 9
    K = []
    P = [(0, (px - 1.4, -6.0, F.z + .5), (px - .3, 4.0, F.z + 1.6)), (.28, (px - .5, .2, pz - .7), (px, 12, pz + 2.0)), (.48, (px, WY + .1, pz), (px + .6, WY + 14, pz + 3.4)), (.75, (px + .5, 8.0, pz + 1.0), (px + 1.4, 24, pz + 4.8)), (1, (px + .8, 11.0, pz + 1.8), (px + 1.9, 28, pz + 7.2))]
    for u, e, to in P:
        K.append((lerp(START, END, u), dict(eye=e, to=to, lens=24, blur=0)))
    S.camera(K, hand=.15, near=.03)
    return pose
