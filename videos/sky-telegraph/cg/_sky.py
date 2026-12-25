"""The aurora of 1859: one sky for the whole video, seen directly and lighting everything under it (engine/light/aurora.cpp)."""
from light import aurora
from light.light import HERE, Light
from stage import *

# Curtains, seen from above in km, the camera looking along +y. In the Rockies the field tips towards the south, ahead of a
# camera facing the peaks, so all the rays close on one point of the sky 65 degrees up in front of it: the crown.
CROWN = [
    dict(at=[(-560, 420), (-330, 310), (-130, 215), (40, 175), (190, 100), (150, -20), (-40, -60)], fold=56, seed=3, light=1.5, red=1.3, hem=.8, rays=1.05, width=1.6, patchy=1.2),
    dict(at=[(560, 430), (340, 340), (170, 270), (20, 215), (-140, 165), (-300, 70)], fold=58, seed=12, light=1.1, red=1.9, green=.7, hem=.5, rays=1.1, tight=1.2, width=1.6, patchy=1.3),
    dict(at=[(-420, 20), (-150, 80), (60, 70), (240, 110), (420, 70)], fold=60, seed=24, light=.8, red=2.8, green=.35, hem=.3, rays=1.15, tight=1.3, patchy=1.2),
    dict(at=[(-560, 640), (-150, 560), (200, 590), (560, 640)], fold=60, seed=31, light=1.2, red=1.7, green=.8, hem=.6, rays=.9, width=3, patchy=1.2)]
LEAN = (.02, .45)


class Sky:
    def __init__(self, S, lines=None, bright=13.0, veil=.7, hem=.45, stars=.3, lean=LEAN, turn=0.0, pace=1.0, n=1536, zero=0.0, lift=0.0, core=0.0, crown=0.0):
        self.S, self.C = S, aurora.Curtains(lines or CROWN, n=n)
        self.L = Light(HERE / "aurora.cpp", S.project / "out/cg/_light")
        self.k = dict(lean=lean, veil=veil, hem=hem)
        self.bright, self.stars, self.turn, self.pace, self.zero, self.lift = bright, stars, turn, pace, zero, lift
        self.core, self.crown = core, crown
        self._at = None

    def map(self, t):
        if self._at is None or self._at[0] != t:
            m = self.C.map((t - self.zero) * self.pace)
            self._at = (t, [m, aurora.soft(m, 60)])
        return self._at[1]

    def strength(self, t):
        return self.bright(t) if callable(self.bright) else self.bright

    def seen(self, t, w, h, cam=None, aa=1):
        """What the camera sees of it."""
        c = np.asarray(self.S.view() if cam is None else cam, "f8").copy()
        if self.lift:                                                              # through a window: the sky brought down to it
            q, a, b = c.reshape(4, 3), math.cos(self.lift), math.sin(self.lift)
            for i in range(4):
                if np.linalg.norm(q[i]) > 1e-9 and i:
                    x, y, z = q[i]
                    q[i] = (x, y * a - z * b, y * b + z * a)
            c = q.ravel()
        if self.turn:                                                              # the whole sky, turned about the vertical
            q = np.array([[math.cos(-self.turn), -math.sin(-self.turn), 0], [math.sin(-self.turn), math.cos(-self.turn), 0], [0, 0, 1]])
            c = (c.reshape(4, 3) @ q.T).ravel()
        a = self.L(w, h, aurora.pack(c, bright=self.strength(t), stars=self.stars, steps=150, **self.k), self.map(t), aa=aa)
        if self.core:                                                              # the hearts of the rays, towards white; the gaps stay dark
            x = a.max(-1, keepdims=True)
            u = np.clip((x - .30) / 1.0, 0, 1)
            u = u * u * (3 - 2 * u) * self.core
            a = a * (1 + 1.6 * u) + x * u * np.array([.10, .34, .32], "f4")
        k = self.crown(t) if callable(self.crown) else self.crown
        if k > 0:                                                                  # where every ray points: light upon light
            e, r, u_, f = c.reshape(4, 3)
            D = np.array([*self.k["lean"], 1.0])
            fl = np.linalg.norm(f)
            z = D @ f / fl
            if z > .02:
                X, Y = D @ r / z * fl, D @ u_ / z * fl
                px, py = np.meshgrid((np.arange(w) + .5) * 2 / w - 1 - X, ((np.arange(h) + .5) * 2 - h) / w - Y)
                R, th = np.hypot(px, py), np.arctan2(py, px)
                ray = sum(q * np.sin(m * th + s * t + 2.1 * m) for m, q, s in ((5, .30, .30), (9, .28, -.42), (17, .25, .55), (31, .20, -.7), (53, .14, .9)))
                G = np.exp(-(R / .13) ** 2) * 1.5 + np.exp(-R / .20) * np.clip(.55 + .8 * ray, 0, 2) * 1.0
                a = a + (k * G)[..., None].astype("f4") * np.array([1.0, .50, .46], "f4")
        return a

    def round(self, size=(2048, 1024)):
        """The same sky as surroundings: S.env([sky.round()])."""
        w, h = size

        def fn(t):
            a = self.L(w, h, aurora.pack(None, look=1, bright=self.strength(t), stars=0, steps=90, **self.k), self.map(t))
            # its middle is +x with the camera's ahead (+y) a quarter turn to the left; turn it by whole pixels
            return np.roll(a, -round(self.turn / TAU * w), 1) if self.turn else a
        return ("live", fn, size, 1.0)
