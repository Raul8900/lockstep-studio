"""Where the spark came from: over his shoulder, out through a pane of the window, and up. The sky swells on "small"."""
from _washington import *

START, END = at('hook', 'that') - .06, at('sun', 'four') - .10


def build(S):
    sm = at('hook', 'small')
    pose, _ = washington(S, [], lambda t: .55, lambda t: .9, lambda t: (10, 14), town=True, bright=lambda t: 13 + 9 * tw(t, sm - .2, sm + .35) * (1 - .4 * tw(t, sm + .4, END)))
    px, pz = F.x + .9, TIP.z - 1.56 - .9 + 13.4 * .625                              # the middle of a pane
    n = 9
    K = []
    P = [(0, (px - 1.4, -6.0, F.z + .5), (px - .3, 4.0, F.z + 1.6)), (.28, (px - .5, .2, pz - .7), (px, 12, pz + 2.0)), (.48, (px, WY + .1, pz), (px + .6, WY + 14, pz + 6.0)), (.75, (px + .5, 8.0, pz + 1.0), (px + 1.4, 24, pz + 9.5)), (1, (px + .8, 11.0, pz + 1.8), (px + 1.9, 28, pz + 13))]
    for u, e, to in P:
        K.append((lerp(START, END, u), dict(eye=e, to=to, lens=24, blur=0)))
    S.camera(K, hand=.15, near=.03)
    return pose
