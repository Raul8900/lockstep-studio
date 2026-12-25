"""Sounds of real things, from physics rather than beeps (used by make_audio.py).

A struck object rings in modes: partials at ratios fixed by its shape, each dying at its own rate (high ones sooner,
and faster in a soft material), started by the contact's own short noise. A scrape is a row of tiny contacts. Each
sound is built from what it is made of and how big it is, varies a little every time like a real one, and is always the
same for the same cue. Everything here returns mono at 48 kHz, peak about 1.
"""
import numpy as np
from scipy import signal

SR = 48000

# partial ratios of the shape, how fast the material swallows its ring (seconds at 1 kHz), how much of the contact is noise
MODES = {
    "bar": [1.0, 2.756, 5.404, 8.933, 13.34, 18.64],              # a free bar: pins, keys, tools
    "plate": [1.0, 1.52, 2.31, 2.92, 3.65, 4.3, 5.05, 5.98, 7.1, 8.4],   # a plate or housing: denser, no clear note
    "bowl": [1.0, 2.32, 4.25, 6.63, 9.38, 12.2],                  # a glass, a cup, a bell-like shell
    "block": [1.0, 1.83, 2.71, 3.9, 5.2],                         # a solid lump
}
MATERIAL = {   # decay of a 1 kHz mode (s), extra damping of high modes, noise in the hit, brightness of the hit (Hz)
    "steel": (0.16, 0.55, 0.45, 11000), "brass": (0.20, 0.7, 0.4, 9000), "iron": (0.10, 0.8, 0.55, 6500),
    "glass": (0.22, 0.6, 0.25, 12000), "ceramic": (0.10, 0.8, 0.35, 9000), "stone": (0.03, 1.0, 0.8, 5000),
    "wood": (0.035, 1.1, 0.5, 3800), "plastic": (0.02, 1.2, 0.5, 5000), "paper": (0.008, 1.0, 1.0, 7000),
}


def band(x, lo, hi, order=2):
    return signal.sosfilt(signal.butter(order, [max(20, lo), min(hi, SR / 2 - 200)], "band", fs=SR, output="sos"), x)


def low(x, fc, order=2):
    return signal.sosfilt(signal.butter(order, min(fc, SR / 2 - 200), "low", fs=SR, output="sos"), x)


def high(x, fc, order=2):
    return signal.sosfilt(signal.butter(order, fc, "high", fs=SR, output="sos"), x)


def unit(x):
    return x / max(1e-9, np.abs(x).max())


def strike(material="steel", f0=2400.0, shape="bar", r=None, dur=None, soft=0.0, ring=1.0, body=0.0, body_hz=160.0):
    """One hit. f0: the lowest mode (small thing high, big thing low); soft 0..1: a padded contact; ring: how long it
    sounds against a free one (held or mounted things: 0.2-0.5); body: the thump of what it is fixed to."""
    r = r or np.random.default_rng(1)
    dec, hf, nz, bright = MATERIAL[material]
    n = int((dur or min(2.5, 0.12 + dec * ring * 7)) * SR)
    t = np.arange(n) / SR
    y = np.zeros(n)
    for k, q in enumerate(MODES[shape]):
        f = f0 * q * (1 + r.normal(0, 0.006))
        if f > 19000:
            break
        tau = dec * ring * (1000 / f) ** (0.35 + 0.4 * hf)
        a = (1 / (1 + k)) ** (0.55 + 1.3 * soft) * r.uniform(0.65, 1.0)
        # two close modes beat against each other, as in anything not perfectly round
        y += a * np.exp(-t / tau) * (np.sin(2 * np.pi * f * t + r.uniform(0, 6.28)) + 0.5 * np.sin(2 * np.pi * f * 1.004 * t + r.uniform(0, 6.28)))
    m = int(0.012 * SR)
    hit = low(r.standard_normal(n), bright * (1 - 0.7 * soft)) * np.exp(-t / (0.0016 + 0.004 * soft))
    y = unit(y) * (1 - 0.5 * nz) + unit(hit) * nz
    if body:
        b = np.sin(2 * np.pi * (body_hz * t + body_hz * 0.35 * 0.02 * (1 - np.exp(-t / 0.02))))
        b = np.tanh(3.0 * b) * np.exp(-t / 0.045)              # driven: its harmonics are what a phone speaker can play
        y = y + body * (b + 0.4 * low(r.standard_normal(n), 500) * np.exp(-t / 0.02))
    y[:48] *= np.linspace(0, 1, 48)
    y[-m:] *= np.linspace(1, 0, m)
    return unit(y)


def mix(*parts):
    """[(sound, delay s, gain), ...] laid over each other"""
    n = max(int(d * SR) + len(x) for x, d, _ in parts)
    y = np.zeros(n)
    for x, d, g in parts:
        i = int(d * SR)
        y[i:i + len(x)] += x * g
    return unit(y)


def scrape(material, dur, r, rate=420.0, f0=3200.0, rough=0.5):
    """One surface dragged along another: grains of contact, more and brighter as it moves faster (the middle)."""
    n = int(dur * SR)
    t = np.linspace(0, 1, n)
    speed = np.sin(np.pi * np.clip(t, 0, 1)) ** 0.55
    imp = (r.random(n) < rate * (0.3 + speed) / SR) * r.standard_normal(n) * (0.4 + speed)
    dec, _, _, bright = MATERIAL[material]
    y = np.zeros(n)
    for q, a in ((1.0, 1.0), (1.71, 0.7), (2.63, 0.5), (4.1, 0.3)):
        f = min(f0 * q, 17000)
        bw = f / 22
        y += a * signal.sosfilt(signal.butter(1, [f - bw, min(f + bw, SR / 2 - 200)], "band", fs=SR, output="sos"), imp * 40 + 0.02 * rough * r.standard_normal(n) * speed)
    y = unit(y) + 0.35 * rough * unit(band(r.standard_normal(n), 900, bright * 0.7)) * speed ** 2
    return unit(y * np.minimum(1, np.minimum(t * 25, (1 - t) * 18)))


def whoosh(dur, r, lo=180.0, hi=2600.0, peak=0.55):
    """Air moved by something passing: a resonant band that opens towards `peak` and closes after it, no hiss."""
    n = int(dur * SR)
    t = np.linspace(0, 1, n)
    w = np.where(t < peak, (t / peak) ** 2.2, ((1 - t) / (1 - peak)) ** 1.6)
    src = r.standard_normal(n)
    out, blk = np.zeros(n), 1024
    win = np.hanning(blk * 2)
    for i in range(0, n - blk * 2, blk):                          # the band follows the movement, block by block
        k = w[i + blk]
        fc = lo * (hi / lo) ** k
        out[i:i + blk * 2] += band(src[i:i + blk * 2], fc * 0.55, fc * 1.7, 1) * win
    return unit(out * (0.08 + w)) * np.minimum(1, (1 - t) * 30)


def boom(dur, r, f0=48.0, grit=0.3):
    """A cinematic hit: a falling sub, a chest thump, and the room it happened in."""
    n = int(dur * SR)
    t = np.arange(n) / SR
    f = f0 * (1 + 1.4 * np.exp(-t / 0.045))
    sub = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t / (dur * 0.24))
    # harmonics so a phone, which plays nothing under 150 Hz, still hears it land
    knock = np.tanh(3 * np.sin(2 * np.pi * np.cumsum(f * 3) / SR)) * np.exp(-t / 0.07)
    air = low(r.standard_normal(n), 1400) * np.exp(-t / (dur * 0.13))
    return unit(sub + 0.32 * knock + grit * unit(air) * 0.8)


def edges(y, a=0.15, b=0.4):
    """A sound that goes on for a while, brought in over a and out over b seconds."""
    t = np.arange(len(y)) / SR
    return y * np.minimum(1, t / max(1e-3, a)) * np.minimum(1, (t[-1] - t) / max(1e-3, b))


def pops(n, r, rate, lo, hi, tau=(0.0004, 0.004), big=3.0):
    """Little explosions at random moments, most small and a few large, each a burst of its own pitch."""
    y = np.zeros(n + SR // 4)
    for i in np.flatnonzero(r.random(n) < rate / SR):
        a, f, d = r.random() ** big, np.exp(r.uniform(np.log(lo), np.log(hi))), r.uniform(*tau)
        m = int(min(0.2, d * 9) * SR)
        t = np.arange(m) / SR
        y[i:i + m] += a * np.exp(-t / d) * (0.6 * np.sin(2 * np.pi * f * t + r.uniform(0, 6.28)) + 0.6 * r.standard_normal(m))
    return y[:n]


def discharge(dur, r, p=1.0):
    """Electricity through air: a crack, then the arc re-striking a hundred-odd times a second, never quite evenly."""
    n = int(dur * SR)
    t = np.arange(n) / SR
    gate, i = np.zeros(n), 0
    while i < n:
        m = int(SR / (118 * p) * r.uniform(0.6, 1.5))
        gate[i:i + m] = r.uniform(0.25, 1.0) * np.exp(-np.arange(min(m, n - i)) / (0.0022 * SR))
        i += m
    hiss = high(r.standard_normal(n), 1700) + 0.7 * band(r.standard_normal(n), 500, 2600)
    crack = low(r.standard_normal(n), 9000) * np.exp(-t / 0.006) * 2.2
    die = np.minimum(1, (dur - t) / (dur * 0.55)) ** 1.3
    return unit((unit(hiss * gate) * (0.55 + 0.45 * np.exp(-t / 0.08)) + 0.25 * unit(band(gate - gate.mean(), 90, 900))) * die + unit(crack) * 0.9)


def make(typ, e, r):
    """(mono sound, gain, reverb send) for a foley cue, or None if it is not one of these"""
    p, d = e.get("pitch", 1.0), e.get("dur")
    big = e.get("size", 1.0)
    m = e.get("of")
    if typ == "click":        # a small part seats: a pin, a switch, a clasp
        return mix((strike(m or "brass", 2900 * p, "bar", r, ring=0.22, body=0.5, body_hz=310 * p), 0, 1), (strike(m or "steel", 4300 * p, "bar", r, ring=0.12), 0.011, 0.4)), 0.34, 0.16
    if typ == "clack":        # a harder, larger contact
        return mix((strike(m or "steel", 1500 * p, "plate", r, ring=0.3, body=0.7, body_hz=210 * p), 0, 1), (strike(m or "steel", 2600 * p, "bar", r, ring=0.2), 0.018, 0.45)), 0.40, 0.2
    if typ == "clunk":        # a heavy bolt or latch goes home: two contacts and a deep body
        return mix((strike(m or "steel", 760 * p, "plate", r, ring=0.45, body=0.9, body_hz=165 * p), 0, 0.8), (strike(m or "iron", 1150 * p, "plate", r, ring=0.35, body=1.0, body_hz=128 * p), 0.052, 1.0), (strike("steel", 3100 * p, "bar", r, ring=0.3), 0.055, 0.25)), 0.62, 0.26
    if typ == "jam":          # it tries to move and is stopped: dull, dead, no ring
        return mix((strike(m or "iron", 520 * p, "plate", r, soft=0.55, ring=0.16, body=0.9, body_hz=175 * p), 0, 1), (strike(m or "steel", 1900 * p, "plate", r, ring=0.1), 0.004, 0.35)), 0.55, 0.12
    if typ == "tap":          # one touch on a surface: of 'wood' (default), 'glass', 'stone', 'ceramic', 'plastic'
        mat = m or "wood"
        f = {"wood": 620, "glass": 2300, "stone": 900, "ceramic": 1700, "plastic": 1100}.get(mat, 1400)
        return strike(mat, f * p / big ** 0.5, "bowl" if mat in ("glass", "ceramic") else "block", r, body=0.5 if mat in ("wood", "stone") else 0.15), 0.34, 0.2
    if typ == "ting":         # something thin left ringing: a glass, a blade, a coin
        return strike(m or "glass", 2100 * p, "bowl", r, ring=3.2, dur=2.0), 0.22, 0.45
    if typ == "scrape":       # metal (or `of`) drawn along metal: a key going in, a blade, a bolt
        return scrape(m or "brass", d or 0.6, r, f0=3000 * p), 0.20, 0.12
    if typ == "spring":       # a coil let go
        n = int(0.5 * SR)
        t = np.arange(n) / SR
        y = sum(a * np.sin(2 * np.pi * f * p * (1 + 0.03 * np.sin(2 * np.pi * 27 * t) * np.exp(-t / 0.1)) * t) * np.exp(-t / tau) for f, a, tau in ((640, 1, 0.09), (1370, 0.7, 0.07), (2410, 0.5, 0.05), (3900, 0.3, 0.03)))
        return unit(y + 0.3 * strike("steel", 2600 * p, "bar", r, dur=0.5)), 0.24, 0.2
    if typ == "sheet":        # paper slid over paper
        n = int((d or 0.32) * SR)
        t = np.linspace(0, 1, n)
        y = band(r.standard_normal(n), 1800, 9000) * np.sin(np.pi * t) ** 0.7 * (0.6 + 0.4 * low(r.standard_normal(n), 60) * 12)
        return unit(y), 0.13, 0.08
    if typ == "air":          # the camera moves: felt more than heard
        return whoosh(d or 0.9, r, 140 * p, 1700 * p), 0.26, 0.25
    if typ == "rush":         # a fast fly-through
        return mix((whoosh(d or 1.1, r, 160 * p, 4200 * p, 0.68), 0, 1), (whoosh(d or 1.1, r, 60, 420, 0.7), 0, 0.8)), 0.40, 0.35
    if typ == "boom":         # the biggest moment of the video: once, twice at most
        return boom(d or 2.4, r, 46 * p), 0.80, 0.5
    if typ == "drop":         # the floor falls away: a sub that sinks
        n = int((d or 1.4) * SR)
        t = np.linspace(0, 1, n)
        f = 92 * p * 2 ** (-1.5 * t)
        y = np.sin(2 * np.pi * np.cumsum(f) / SR)
        return unit(y + 0.35 * np.tanh(2.5 * np.sin(4 * np.pi * np.cumsum(f) / SR))) * np.minimum(1, t * 12) * (1 - t) ** 1.2, 0.55, 0.2
    if typ == "suck":         # the breath before a hit: a tail played backwards, cut dead
        n = int((d or 0.8) * SR)
        t = np.linspace(0, 1, n)
        y = sum(a * np.sin(2 * np.pi * f * t * n / SR) for f, a in ((220, 0.5), (331, 0.4), (554, 0.3))) * 0.4 + unit(band(r.standard_normal(n), 500, 7000))
        return unit(y * t ** 3.2) * np.minimum(1, (1 - t) * 90), 0.30, 0.1
    if typ == "beat":         # a heartbeat: lub-dub
        lub, dub = boom(0.34, r, 52 * p, 0.15), boom(0.28, r, 63 * p, 0.12)
        return mix((lub, 0, 1), (dub, 0.21, 0.7)), 0.55, 0.12
    if typ == "crackle":      # a wood fire: its breath, and the sap in the logs going off
        n = int((d or 3.0) * SR)
        breath = unit(band(r.standard_normal(n), 90, 700)) * (0.7 + 0.3 * unit(low(r.standard_normal(n), 3)))
        return edges(unit(0.30 * breath + unit(pops(n, r, 26, 700 * p, 5200 * p)) + 0.5 * unit(pops(n, r, 3, 240 * p, 900 * p, (0.004, 0.012)))), 0.25, 0.5), 0.30, 0.10
    if typ == "sizzle":       # fat in a hot pan
        n = int((d or 2.0) * SR)
        return edges(unit(unit(pops(n, r, 900, 2600 * p, 9500 * p, (0.0003, 0.0012), 2.0)) + 0.35 * unit(high(r.standard_normal(n), 3800))), 0.08, 0.35), 0.16, 0.06
    if typ == "arc":          # a spark jumping a gap: a crack and the buzz of the arc
        return discharge(d or 0.35, r, p), 0.42, 0.30
    if typ == "hum":          # a wire carrying current, a machine under load: a chord on one low note, beating
        n = int((d or 2.0) * SR)
        t = np.arange(n) / SR
        y = sum(a * np.sin(2 * np.pi * 110 * p * k * (1 + 0.0012 * q) * t + q) for k, a in ((1, 0.8), (2, 1.0), (3, 0.5), (4, 0.45), (6, 0.25), (8, 0.12)) for q in (0, 1.7, 3.1))
        return edges(unit(y) * (0.8 + 0.2 * np.sin(2 * np.pi * 5.3 * t)), 0.3, 0.5), 0.20, 0.30
    if typ == "rumble":       # something enormous moving: the ground, a storm, a field
        n = int((d or 2.0) * SR)
        x = unit(band(r.standard_normal(n), 34 * p, 150 * p)) * (0.6 + 0.4 * unit(low(r.standard_normal(n), 7)))
        return edges(unit(x + 0.45 * unit(np.tanh(4 * band(x, 60, 320)))), 0.12, 0.8), 0.50, 0.35
    return None


TYPES = ("crackle", "sizzle", "arc", "hum", "rumble", "click", "clack", "clunk", "jam", "tap", "ting", "scrape", "spring", "sheet", "air", "rush", "boom", "drop", "suck", "beat")
