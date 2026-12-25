"""Glowing threads in space, drawn over a picture a Light made (or over black): field lines, a current in a wire, a path on a map.

    strokes(img, S.view(), [(P, width, colour), ...], ball=(centre, radius))
"""
import ctypes
import os
from pathlib import Path

import numpy as np

from .light import HERE, build

_fn = {}


def strokes(img, cam, lines, keep, ball=None, near=1e-3):
    """Add lines to img ([h, w, 3] linear, bottom row first), seen by cam (twelve numbers: light.camera, S.view()).
    lines: (P [n, 3], half width in the world's units: a number or [n], colour: 3 or [n, 3]); what is behind `ball` is hidden."""
    if "fn" not in _fn:
        f = ctypes.CDLL(str(build(HERE / "lines.cpp", keep))).lines_draw
        f.restype = None
        _fn["fn"] = f
    h, w = img.shape[:2]
    e, r, u, a = np.asarray(cam, "f8").reshape(4, 3)
    k = np.linalg.norm(a)
    a = a / k
    rows = []
    for P, wide, col in lines:
        P = np.asarray(P, "f8")
        d = P - e
        z = d @ a
        ok = z > near
        zz = np.where(ok, z, 1)
        s = np.broadcast_to(np.asarray(wide, "f8"), len(P)) * k / zz * w / 2
        if ball is not None:
            c, R = np.asarray(ball[0], "f8"), ball[1]
            L = np.linalg.norm(d, axis=1)
            n = d / np.maximum(L, 1e-12)[:, None]
            b = n @ (e - c)
            q = b * b - ((e - c) @ (e - c) - R * R)
            ok &= ~((q > 0) & (-b - np.sqrt(np.maximum(q, 0)) > 0) & (-b - np.sqrt(np.maximum(q, 0)) < L - 1e-6 * R))
        row = np.empty((len(P) + 1, 6), "f4")
        row[:-1, 0], row[:-1, 1] = (d @ r / zz * k + 1) * w / 2, (d @ u / zz * k) * w / 2 + h / 2
        row[:-1, 2] = np.where(ok, s, 0)
        row[:-1, 3:] = np.broadcast_to(np.asarray(col, "f4"), (len(P), 3))
        row[-1] = 0
        rows.append(row)
    if rows:
        A = np.ascontiguousarray(np.concatenate(rows), "f4")
        F = ctypes.POINTER(ctypes.c_float)
        _fn["fn"](img.ctypes.data_as(F), w, h, A.ctypes.data_as(F), len(A), int(os.environ.get("LOCKSTEP_THREADS") or os.cpu_count() or 4))
    return img
