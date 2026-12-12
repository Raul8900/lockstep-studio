"""Small audio controls shared by tracks and both synthesized scores."""
from functools import lru_cache
import json
import math
import subprocess
import numpy as np


def apply_music_levels(audio, rate, scenes, chapters):
    """Trim the bed by chapter. Apply equal-time ramps around picture cuts.

    Work in linear gain. Ramp windows never overlap even on short inserts.
    """
    levels = {c["id"]: c.get("music_db", 0) for c in chapters}
    if not levels:
        return
    limits = [max(0, min(len(audio), round(s["t0"] * rate))) for s in scenes] + [len(audio)]
    gains = []
    for scene in scenes:
        value = levels.get(scene["id"], 0)
        if type(value) not in (float, int) or not math.isfinite(value) or not -96 <= value <= 12:
            raise ValueError(f"{scene['id']}: chapter music_db must be between -96 and +12 dB")
        gains.append(10 ** (value / 20))
    cursor = 0
    for i in range(1, len(scenes)):
        if gains[i-1] == gains[i]:
            continue
        cut = limits[i]
        pad = min(round(rate * .18), (cut-limits[i-1])//2, (limits[i+1]-cut)//2)
        audio[cursor:cut-pad] *= gains[i-1]
        if pad:
            progress = np.linspace(0, 1, 2*pad, endpoint=False)
            blend = .5 - .5 * np.cos(np.pi * progress)
            audio[cut-pad:cut+pad] *= (gains[i-1] + (gains[i]-gains[i-1]) * blend)[:, None]
        cursor = cut+pad
    if gains:
        audio[cursor:] *= gains[-1]


def loop_track(audio, size, rate):
    """Fit a music track to a longer timeline, keeping short loops well-defined."""
    if len(audio) >= size:
        return audio[:size]
    if len(audio) < 2:
        raise ValueError("Cannot loop an empty or single-sample recording")
    width = min(round(1.5 * rate), len(audio)//2)
    ramp = np.linspace(0, 1, width)[:, None]
    join = audio[-width:] * (1-ramp) + audio[:width] * ramp
    # Between successive crossfades, play the middle of the original exactly once.
    block = np.concatenate([join, audio[width:len(audio)-width]])
    needed = size - (len(audio)-width)
    return np.concatenate([audio[:-width], np.tile(block, (math.ceil(needed/len(block)), 1))[:needed]])


def sample_spec(root, event):
    """Resolve a recorded cue through credits, never a path embedded in a scene."""
    name = event.get("name")
    entries = root / "media/credits.json"
    credits = json.loads(entries.read_text(encoding="utf-8-sig")) if entries.is_file() else {}
    rec = credits.get(name) if isinstance(name, str) else None
    if not rec or rec.get("kind") not in ("sound", "music") or not rec.get("licence"):
        raise ValueError(f"sample {name!r} needs a credited audio file in media/credits.json")
    base = (root / "media").resolve()
    path = (base / rec.get("file", "")).resolve()
    if not path.is_relative_to(base) or not path.is_file():
        raise ValueError(f"{name}: audio file missing from media/. Restore the credited recording.")
    def number(key, default):
        val = event.get(key, default)
        if type(val) not in (int, float) or not math.isfinite(val):
            raise ValueError(f"{name}: sample {key} must be a finite number")
        return val
    start = number("start", 0)
    dur = number("dur", None) if "dur" in event else None
    volume, pan = number("gain", 1), number("pan", 0)
    fade_in, fade_out = number("fadeIn", .002), number("fadeOut", .012)
    if start < 0 or (dur is not None and dur <= 0):
        raise ValueError(f"{name}: sample start must be nonnegative and dur must be positive")
    if volume < 0 or not -1 <= pan <= 1 or min(fade_in, fade_out) < 0:
        raise ValueError(f"{name}: use nonnegative gain and fades, pan from -1 to 1")
    if "pitch" in event:
        raise ValueError(f"{name}: sample cues preserve the recorded pitch")
    return path, start, dur, volume, pan, fade_in, fade_out


@lru_cache(maxsize=4)
def decode_sample(path, start, duration, rate):
    # Bound the decode to the requested interval. The cache is local to one mix.
    result = subprocess.run(["ffmpeg", "-v", "error", "-protocol_whitelist", "file,pipe",
                             "-ss", str(start), "-i", str(path), "-t", str(duration),
                             "-map", "0:a:0", "-f", "f32le", "-ac", "2", "-ar", str(rate), "-"],
                            capture_output=True)
    if result.returncode:
        raise ValueError(f"Could not read {path.name}: {result.stderr.decode('utf-8', 'replace')[-300:]}")
    audio = np.frombuffer(result.stdout, dtype="<f4").reshape(-1, 2)
    if len(audio) < 2 or not np.isfinite(audio).all():
        raise ValueError(f"No usable audio in {path.name} at {start:g} s")
    return audio


def recorded_cue(root, event, rate, end_time):
    path, start, dur, volume, pan, attack, release = sample_spec(root, event)
    remaining = end_time - event["t"]
    if remaining <= 0:
        raise ValueError(f"sample {path.name} starts after the film ends")
    x = decode_sample(path, start, min(dur or remaining, remaining), rate).copy()
    # Optional balance preserves the stereo image at the centre.
    x[:, 0] *= min(1., 1.-pan)
    x[:, 1] *= min(1., 1.+pan)
    a, b = (min(round(arg*rate), len(x)//2) for arg in (attack, release))
    if a:
        x[:a] *= np.linspace(0, 1, a)[:, None]
    if b:
        x[-b:] *= np.linspace(1, 0, b)[:, None]
    return x, volume, 0.0
