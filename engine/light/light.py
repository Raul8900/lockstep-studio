"""Light worked out ray by ray (light.hpp), called with numpy from anywhere: Blender's Python or the system's.

    aurora = Light(project / "cg/aurora.cpp")              compiled on first use (g++ or clang++), kept in out/cg/_light/
    rgb = aurora(1080, 1920, [t, 0.4, ...], [texture])      [h, w, 3] linear light, the bottom row first
"""
import ctypes
import hashlib
import os
import re
import shutil
import subprocess
from pathlib import Path

import numpy as np

HERE = Path(__file__).resolve().parent


class _Tex(ctypes.Structure):
    _fields_ = [("a", ctypes.POINTER(ctypes.c_float)), ("w", ctypes.c_int), ("h", ctypes.c_int), ("c", ctypes.c_int)]


def _sources(p, seen=()):
    """The file and every file it includes by name, beside it or here."""
    s = p.read_bytes()
    out = [s]
    for q in re.findall(rb'^#include "([^"]+)"', s, re.M):
        f = next((d / q.decode() for d in (p.parent, HERE) if (d / q.decode()).exists()), None)
        if f and f not in seen:
            out += _sources(f, (*seen, f))
    return out


def build(src, keep):
    """Compile a C++ file for this very processor, once; the library's path."""
    src = Path(src)
    cc = os.environ.get("CXX") or shutil.which("g++") or shutil.which("clang++") or shutil.which("c++")
    flags = ["-O3", "-march=native", "-ffast-math", "-std=c++17", "-shared", "-fPIC", "-pthread", "-Wno-psabi", f"-I{HERE}", f"-I{src.parent}"]
    cpu = subprocess.run([cc, "-march=native", "-E", "-dM", "-x", "c++", os.devnull], capture_output=True).stdout if cc else b""
    key = hashlib.sha1(b"".join(_sources(src)) + " ".join(flags[:4]).encode() + cpu).hexdigest()[:12]
    so = Path(keep) / f"{src.stem}-{key}.so"
    if not so.exists():
        if not cc:
            raise SystemExit("a C++ compiler is needed (g++ or clang++): apt install g++, or xcode-select --install on a Mac")
        so.parent.mkdir(parents=True, exist_ok=True)
        tmp = so.with_suffix(f".{os.getpid()}.tmp")
        r = subprocess.run([cc, *flags, str(src), "-o", str(tmp)], capture_output=True, text=True)
        if r.returncode:
            raise SystemExit(f"{src.name} does not compile:\n" + "\n".join(x for x in r.stderr.splitlines() if "error" in x or "^" in x)[:3000])
        os.replace(tmp, so)
    return so


class Light:
    def __init__(self, src, keep=None):
        so = build(src, keep or Path(src).parent.parent / "out/cg/_light")
        self.fn = ctypes.CDLL(str(so)).light_draw
        self.fn.restype = None

    def __call__(self, w, h, u=(), tex=(), aa=1, threads=0):
        out = np.empty((h, w, 3), "f4")
        P = ctypes.POINTER(ctypes.c_float)
        U = np.ascontiguousarray(np.concatenate([np.ravel(np.asarray(x, "f4")) for x in u] or [np.zeros(1)]).astype("f4"))
        hold = [np.ascontiguousarray(t if t.ndim == 3 else t[..., None], "f4") for t in tex]
        T = (_Tex * max(1, len(hold)))(*[_Tex(t.ctypes.data_as(P), t.shape[1], t.shape[0], t.shape[2]) for t in hold])
        self.fn(out.ctypes.data_as(P), int(w), int(h), U.ctypes.data_as(P), T, int(aa), int(threads or os.environ.get("LOCKSTEP_THREADS") or os.cpu_count() or 4))
        return out


def camera(eye, to, lens=50.0, up=(0, 0, 1), roll=0.0):
    """Twelve numbers for ray(): eye, right, up, ahead. lens in mm on the same 24 mm-wide upright frame as S.camera
    (a 50 mm lens sees 27 degrees across and 46 up)."""
    e, t = np.asarray(eye, float), np.asarray(to, float)
    a = (t - e) / np.linalg.norm(t - e)
    r = np.cross(a, up)
    r /= np.linalg.norm(r)
    u = np.cross(r, a)
    c, s = np.cos(roll), np.sin(roll)
    r, u = r * c + u * s, u * c - r * s
    return np.concatenate([e, r, u, a * lens / 12]).astype("f4")
