"""Helpers of the shots that are light alone: the Sun (sun.cpp) and the Earth (_earth.py), seen through the shot's own camera."""
from _earth import *


def roll_for(eye, to, up):
    """The roll that makes `up` point up in the picture (S.camera keeps the vertical otherwise)."""
    eye, to, up = Vector(eye), Vector(to), Vector(up)
    d = (to - eye).normalized()
    q = d.to_track_quat("-Z", "Y")
    u = q.inverted() @ up
    return -math.atan2(u.x, u.y)


def ease(t, a, b, p=2.0):
    u = clamp((t - a) / (b - a)) if b > a else float(t >= b)
    return u ** p / (u ** p + (1 - u) ** p)


def light_only(S, bloom=.32, halation=.06, streak=.0):
    S.center, S.size = Vector((0, 0, 0)), 4
    S.bloom, S.halation, S.streak = bloom, halation, streak
