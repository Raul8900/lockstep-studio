"""A quick, close stand-in for the film's finish (AgX and bloom), to look at light while it is being designed."""
import numpy as np

_IN = np.array([[.842479062253094, .0784335999999992, .0792237451477643], [.0423282422610123, .878468636469772, .0791661274605434], [.0423756549057051, .0784336, .879142973793104]])
_OUT = np.array([[1.19687900512017, -.0980208811401368, -.0990297440797205], [-.0528968517574562, 1.15190312990417, -.0989611768448433], [-.0529716355144438, -.0980434501171241, 1.15107367264116]])


def blur(a, s):
    from numpy.fft import irfft2, rfft2
    h, w = a.shape[:2]
    p = int(3 * s)
    a = np.pad(a, ((p, p), (p, p), (0, 0)))
    H, W = a.shape[:2]
    g = np.exp(-2 * (np.pi * s) ** 2 * (np.fft.fftfreq(H)[:, None] ** 2 + np.fft.rfftfreq(W)[None] ** 2))[..., None]
    return np.maximum(irfft2(rfft2(a, axes=(0, 1)) * g, s=(H, W), axes=(0, 1))[p:p + h, p:p + w], 0)


def film(a, exposure=0.0, bloom=.3, punch=True):
    """Linear light [h, w, 3], bottom row first -> an 8-bit picture, top row first."""
    a = np.maximum(np.asarray(a, "f8")[::-1] * 2 ** exposure, 0)
    if bloom:
        hot = np.minimum(np.maximum(a - 1, 0), 12)
        s = a.shape[1] / 1080
        a = a + bloom * (.5 * blur(hot, 8 * s) + .3 * blur(hot, 30 * s) + .2 * blur(hot, 90 * s))
    v = np.clip((np.log2(np.maximum(a @ _IN.T, 1e-10)) + 12.47393) / 16.5, 0, 1)
    v = 15.5 * v ** 6 - 40.14 * v ** 5 + 31.96 * v ** 4 - 6.868 * v ** 3 + .4298 * v ** 2 + .1191 * v - .00232
    if punch:
        v = np.maximum(v, 0) ** 1.18
        l = (v @ np.array([.2126, .7152, .0722]))[..., None]
        v = l + 1.25 * (v - l)
    v = np.clip(v @ _OUT.T, 0, 1)
    return (v * 255 + .5).astype("u1")
