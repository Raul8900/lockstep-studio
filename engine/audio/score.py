"""Composed score: music written for each video and played through real instrument samples.

For the whole video the engine picks a key, a mode, a tempo and an instrument palette from the
chapters' moods (or from video.json "music"). For each chapter it picks a chord progression, a
bass figure, an arpeggio, a drum pattern, a register and an energy level from that chapter's
mood. Every scene gets a whole number of beats (the tempo flexes by a few percent per scene), so
each change of harmony and arrangement lands exactly on its cut, on a downbeat.

The notes are written as MIDI stems (mido), played by FluidSynth through a General MIDI
SoundFont (GeneralUser GS by default), and mixed with studio effects (pedalboard: EQ,
compression, chorus, a voice pocket around 2.5 kHz, and the Dragonfly Hall reverb when it is
installed). The melodic motif plays in the narrator's pauses, not over the words.

make_audio.py uses it when video.json "music" has no "track" ("engine": "score", the default).
The oscillator score ("engine": "synth") is the fallback when FluidSynth or a SoundFont is
missing. Audition without a video:

  python3 engine/audio/score.py demo wonder out.wav      # demos: wonder, tense, triumph, playful
  python3 engine/audio/score.py plan <video>             # print the plan for a video's chapters

Dependencies: numpy, mido, pedalboard (pip); fluidsynth (system package); a .sf2 SoundFont.
"""
import hashlib
import json
import os
import re
import shutil
import subprocess
import sys
import tempfile
from pathlib import Path

import numpy as np

SR = 48000
REPO = Path(__file__).resolve().parent.parent.parent
MODELS = Path(os.environ.get("LOCKSTEP_MODELS", REPO / "models"))
SOUNDFONT_URL = "https://raw.githubusercontent.com/mrbumpy409/GeneralUser-GS/main/GeneralUser-GS.sf2"
SOUNDFONTS = [
    os.environ.get("LOCKSTEP_SOUNDFONT"),
    MODELS / "soundfonts/GeneralUser-GS.sf2",
    "/opt/soundfonts/GeneralUser-GS.sf2",
    "/usr/share/sounds/sf2/FluidR3_GM.sf2",          # Ubuntu fluid-soundfont-gm (MIT): a fallback bank
]
REVERB_VST3 = ["/usr/lib/vst3/DragonflyHallReverb.vst3", "/usr/local/lib/vst3/DragonflyHallReverb.vst3",
               str(Path.home() / ".vst3/DragonflyHallReverb.vst3")]


def find_soundfont():
    for p in SOUNDFONTS:
        if p and Path(p).is_file() and Path(p).stat().st_size > 1_000_000:
            return Path(p)
    return None


def find_fluidsynth():
    """Use an explicit path, the installed CLI or a project-local portable build."""
    override = os.environ.get("LOCKSTEP_FLUIDSYNTH")
    if override:
        return shutil.which(override)
    cli = "fluidsynth.exe" if os.name == "nt" else "fluidsynth"
    return shutil.which("fluidsynth") or shutil.which(str(MODELS / "fluidsynth/bin" / cli))


def available():
    """(True, '') when the composed score can be rendered here, else (False, why)."""
    missing = []
    if not find_fluidsynth():
        missing.append("FluidSynth CLI (PATH or LOCKSTEP_FLUIDSYNTH)")
    if not find_soundfont():
        missing.append("a SoundFont (scripts/setup.sh downloads GeneralUser GS to models/soundfonts/)")
    for mod in ("mido", "pedalboard"):
        try:
            __import__(mod)
        except ImportError:
            missing.append(f"python module {mod} (pip install {mod})")
    return (not missing, ", ".join(missing))


# ------------------------------------------------------------------ theory
PC = {"C": 0, "B#": 0, "C#": 1, "Db": 1, "D": 2, "D#": 3, "Eb": 3, "E": 4, "Fb": 4, "E#": 5, "F": 5,
      "F#": 6, "Gb": 6, "G": 7, "G#": 8, "Ab": 8, "A": 9, "A#": 10, "Bb": 10, "B": 11, "Cb": 11}
NAMES = ["C", "Db", "D", "Eb", "E", "F", "F#", "G", "Ab", "A", "Bb", "B"]
MODES = {
    "major": [0, 2, 4, 5, 7, 9, 11], "minor": [0, 2, 3, 5, 7, 8, 10], "dorian": [0, 2, 3, 5, 7, 9, 10],
    "mixolydian": [0, 2, 4, 5, 7, 9, 10], "lydian": [0, 2, 4, 6, 7, 9, 11], "phrygian": [0, 1, 3, 5, 7, 8, 10],
    "harmonic minor": [0, 2, 3, 5, 7, 8, 11],
}
MINORISH = {"minor", "dorian", "phrygian", "harmonic minor"}
DEG = {"I": 0, "II": 2, "III": 4, "IV": 5, "V": 7, "VI": 9, "VII": 11}
ROMAN = re.compile(r"^([b#]?)(VII|VI|IV|V|III|II|I|vii|vi|iv|v|iii|ii|i)(°|o|\+)?(maj7|m7|7|9|add9|6|sus2|sus4)?$")
ABSOLUTE = re.compile(r"^([A-G][b#]?)(m(?!aj)|dim|aug|°|\+)?(maj7|m7|7|9|add9|6|sus2|sus4)?$")


def parse_key(s):
    """'E minor', 'Eb major', 'F# dorian', 'Am', 'C' -> (tonic pitch class, mode)."""
    s = str(s).strip()
    m = re.match(r"^([A-G][b#]?)\s*(m(?:in(?:or)?)?|maj(?:or)?|dorian|mixolydian|lydian|phrygian|harmonic minor)?$", s, re.I)
    if not m:
        raise ValueError(f"key {s!r}: write it like 'E minor', 'Bb major' or 'D dorian'")
    tonic = PC[m.group(1)[0].upper() + m.group(1)[1:]]
    mode = (m.group(2) or "major").lower()
    mode = {"m": "minor", "min": "minor", "maj": "major"}.get(mode, mode)
    return tonic, mode


def chord(sym, tonic):
    """A roman numeral relative to the tonic ('bVI', 'iv7', 'V', 'ii°') or an absolute name
    ('Dm', 'Bb', 'F#m7') -> (root pitch class, intervals above the root)."""
    m = ROMAN.match(sym)
    if m:
        acc, num, q, ext = m.groups()
        root = (tonic + DEG[num.upper()] + {"b": -1, "#": 1, "": 0}[acc]) % 12
        qual = "dim" if q in ("°", "o") else "aug" if q == "+" else ("maj" if num.isupper() else "min")
    else:
        m = ABSOLUTE.match(sym)
        if not m:
            raise ValueError(f"chord {sym!r}: use a roman numeral (i, bVI, IV, V7, ii°) or a name (Dm, Bb, F#m7)")
        name, q, ext = m.groups()
        root = PC[name]
        qual = {"m": "min", "dim": "dim", "°": "dim", "aug": "aug", "+": "aug"}.get(q or "", "maj")
    iv = {"maj": [0, 4, 7], "min": [0, 3, 7], "dim": [0, 3, 6], "aug": [0, 4, 8]}[qual]
    if ext == "sus2":
        iv = [0, 2, 7]
    elif ext == "sus4":
        iv = [0, 5, 7]
    elif ext in ("7", "m7"):
        iv = iv + [10 if qual != "dim" else 9]
    elif ext == "maj7":
        iv = iv + [11]
    elif ext == "9":
        iv = iv + [10, 14]
    elif ext == "add9":
        iv = iv + [14]
    elif ext == "6":
        iv = iv + [9]
    return root, iv


def chord_pcs(ch):
    root, iv = ch
    return sorted({(root + i) % 12 for i in iv})


def notes_in(pcs, lo, hi):
    return [n for n in range(lo, hi + 1) if n % 12 in pcs]


def voice_chord(ch, prev, lo, hi, n):
    """n chord notes between lo and hi, moving as little as possible from the previous voicing."""
    root, iv = ch
    pcs = [(root + i) % 12 for i in iv]
    pool = notes_in(set(pcs), lo, hi)
    cands = []
    for start in pool:
        if start > hi - 7:
            break
        v, k = [start], pool.index(start)
        while len(v) < n and k + 1 < len(pool):
            k += 1
            v.append(pool[k])
        if len(v) == n and (root % 12) in {x % 12 for x in v}:
            cands.append(v)
    if not cands:
        cands = [pool[:n]]
    if not prev:
        mid = (lo + hi) / 2
        return min(cands, key=lambda v: abs(np.mean(v) - mid))
    return min(cands, key=lambda v: sum(abs(a - b) for a, b in zip(sorted(v), sorted(prev))) + 0.3 * abs(v[0] - prev[0]))


# ------------------------------------------------------------------ palettes (General MIDI programs, 0-based)
# pad: one or two programs layered; kit: GM/GS drum kit; perc: a pitched percussion program or None
PALETTES = {
    "cinematic": dict(bpm=92, pad=[48, 52], bass=43, arp=46, keys=0, lead=60, high=8, kit=48, perc=47, verb=2.8,
                      roles={"lead": (55, 76)}),
    "wonder":    dict(bpm=86, pad=[49, 89], bass=32, arp=46, keys=0, lead=73, high=9, kit=40, perc=47, verb=3.2,
                      roles={"lead": (67, 88)}),
    "tech":      dict(bpm=114, pad=[90, 50], bass=38, arp=5, keys=4, lead=81, high=98, kit=25, perc=None, verb=1.8,
                      roles={"lead": (62, 81)}),
    "playful":   dict(bpm=106, pad=[48], bass=32, arp=45, keys=12, lead=71, high=9, kit=0, perc=None, verb=1.4,
                      roles={"lead": (62, 82)}),
    "dark":      dict(bpm=80, pad=[49, 52], bass=43, arp=0, keys=0, lead=42, high=92, kit=48, perc=116, verb=3.5,
                      roles={"lead": (48, 69), "arp": (43, 67)}),
    "epic":      dict(bpm=96, pad=[48, 61], bass=43, arp=50, keys=0, lead=60, high=8, kit=48, perc=116, verb=2.6,
                      roles={"lead": (55, 76)}),
}
ROLE_RANGE = {"pad": (48, 74), "bass": (33, 50), "arp": (55, 84), "keys": (60, 84), "lead": (60, 81), "high": (76, 98)}
KIT_ALIASES = {"synth": "tech", "soft": "wonder", "pluck": "playful", "deep": "dark", "pulse": "tech"}   # old synth kits

# ------------------------------------------------------------------ moods
# e: energy 0-1. minor/major: progressions for videos in a minor-like / major-like key (roman
# numerals relative to the tonic). bpc: bars per chord. Layer levels 0-1 (0 = silent).
M = dict
MOODS = {
    "drone":      M(e=0.15, minor=["i", "bVI"], major=["Iadd9", "IV"], bpc=2, pad=0.8, bass=0.5, arp=0, keys=0.3, lead=0, high=0.25,
                    drums="none", bass_pat="hold"),
    "calm":       M(e=0.25, minor=["i", "bVI", "bIII", "bVII"], major=["I", "V", "vi", "IV"], bpc=1, pad=0.75, bass=0.55, arp=0.4,
                    arp_rate=2, keys=0.5, lead=0, high=0.3, drums="none", bass_pat="hold"),
    "wonder":     M(e=0.35, minor=["i", "bVI", "bIII", "IV"], major=["Imaj7", "II", "IV", "I"], bpc=1, pad=0.7, bass=0.55, arp=0.55,
                    arp_rate=4, arp_pat="updown", keys=0.5, lead=0, high=0.6, drums="soft", bass_pat="root5"),
    "light":      M(e=0.4, minor=["i", "bVII", "bVI", "bVII"], major=["I", "IV", "vi", "V"], bpc=1, pad=0.6, bass=0.6, arp=0.6,
                    arp_rate=2, keys=0.45, lead=0, high=0.25, drums="soft", bass_pat="root5"),
    "mystery":    M(e=0.3, minor=["i", "bVI", "iv", "V"], major=["vi", "bVI", "vi", "III"], bpc=1, pad=0.7, bass=0.6, arp=0.4,
                    arp_rate=2, arp_pat="broken", keys=0.35, lead=0, high=0.45, drums="none", bass_pat="hold"),
    "playful":    M(e=0.5, minor=["i", "bVII", "bVI", "V"], major=["I", "vi", "ii", "V"], bpc=1, pad=0.35, bass=0.7, arp=0.7,
                    arp_rate=2, arp_pat="bounce", keys=0.6, lead=0, high=0.35, drums="brushy", bass_pat="bounce"),
    "groove":     M(e=0.55, minor=["i", "iv", "bVII", "bIII"], major=["I", "bVII", "IV", "I"], bpc=1, pad=0.55, bass=0.75, arp=0.6,
                    arp_rate=4, keys=0.3, lead=0, high=0.2, drums="groove", bass_pat="syncop"),
    "mechanical": M(e=0.55, minor=["i", "i", "bVI", "bVII"], major=["I", "I", "IV", "V"], bpc=1, pad=0.45, bass=0.7, arp=0.6,
                    arp_rate=4, arp_pat="repeat", keys=0, lead=0, high=0.2, drums="tick", bass_pat="pulse8"),
    "build":      M(e=0.6, minor=["iv", "bVI", "bVII", "V"], major=["IV", "V", "vi", "V"], bpc=1, pad=0.7, bass=0.75, arp=0.7,
                    arp_rate=4, keys=0.25, lead=0.4, high=0.25, drums="build", bass_pat="pulse8", swell=True),
    "drive":      M(e=0.75, minor=["i", "bVI", "bIII", "bVII"], major=["vi", "IV", "I", "V"], bpc=1, pad=0.7, bass=0.85, arp=0.75,
                    arp_rate=4, keys=0.25, lead=0.45, high=0.3, drums="drive", bass_pat="pulse8"),
    "dark":       M(e=0.45, minor=["i", "iv", "bVI", "V"], major=["vi", "iii", "IV", "iv"], bpc=2, pad=0.75, bass=0.65, arp=0.4,
                    arp_rate=1, arp_pat="low", keys=0.3, lead=0, high=0, drums="half", bass_pat="hold", perc="taiko", shift=-12),
    "tense":      M(e=0.4, minor=["i", "bII", "i", "bII"], major=["vi", "bVI", "vi", "bVI"], bpc=1, pad=0.6, bass=0.6, arp=0.5,
                    arp_rate=4, arp_pat="pedal", keys=0, lead=0, high=0.15, drums="none", bass_pat="ostinato", perc="pulse"),
    "bright":     M(e=0.7, minor=["bVI", "bIII", "bVII", "IV"], major=["I", "V", "vi", "IV"], bpc=1, pad=0.65, bass=0.8, arp=0.85,
                    arp_rate=4, keys=0.5, lead=0.35, high=0.5, drums="groove", bass_pat="root5"),
    "triumph":    M(e=0.85, minor=["bVI", "bVII", "I", "I"], major=["IV", "V", "I", "I"], bpc=1, pad=0.85, bass=0.9, arp=0.6,
                    arp_rate=4, keys=0.2, lead=0.7, high=0.35, drums="drive", bass_pat="pulse8", perc="hits"),
    "finale":     M(e=0.8, minor=["bVI", "bVII", "i", "bIII"], major=["vi", "IV", "I", "V"], bpc=1, pad=0.85, bass=0.85, arp=0.75,
                    arp_rate=4, keys=0.3, lead=0.55, high=0.45, drums="groove", bass_pat="root5", resolve=True),
}
DEFAULT_CYCLE = ["light", "groove", "build", "drive", "dark", "bright", "tense"]
LAYERS = ("pad", "bass", "arp", "keys", "lead", "high")

# 16 steps per 4/4 bar. X loud, x normal, o soft, . rest
DRUMS = {
    "none":   {},
    "soft":   {36: "x.......o.......", 70: "..o...o...o...o."},
    "brushy": {36: "x.....o.x.......", 37: "....x.......x...", 42: "o.o.o.o.o.o.o.o."},
    "groove": {36: "x.....x...x.....", 38: "....x.......x...", 42: "x.o.x.o.x.o.x.o."},
    "drive":  {36: "x...x...x...x...", 38: "....x.......x...", 42: "oxoxoxoxoxoxoxox", 46: "..............o."},
    "half":   {36: "x.........o.....", 38: "........x.......", 42: "o...o...o...o..."},
    "tick":   {37: "x...x...x...x...", 42: "oooooooooooooooo", 36: "x.......x......."},
    "build":  {36: "x...x...x...x...", 42: "o.o.o.o.o.o.o.o."},
}
VEL = {"X": 1.0, "x": 0.78, "o": 0.45}
# The GS Orchestra kit keeps its hi-hats and cymbals on other keys (41-53 are timpani there)
KIT_MAP = {48: {42: 27, 44: 28, 46: 29, 51: 30, 49: 57}}


def mood_spec(mood, idx, n):
    """Resolve a chapter's mood (a name or {"like": name, ...overrides}) to a full dict."""
    if mood is None:
        mood = "drone" if idx == 0 else "finale" if idx == n - 1 else DEFAULT_CYCLE[(idx - 1) % len(DEFAULT_CYCLE)]
    if isinstance(mood, str):
        if mood not in MOODS:
            raise ValueError(f"unknown mood {mood!r}; choose from: " + ", ".join(MOODS))
        out = dict(MOODS[mood], name=mood)
    else:
        like = mood.get("like", "light")
        if like not in MOODS:
            raise ValueError(f"unknown mood like={like!r}; choose from: " + ", ".join(MOODS))
        out = dict(MOODS[like], name=like + "*")
        for k, v in mood.items():
            if k in ("prog", "ch"):                 # "ch" is the old synth's name for the chord cycle
                out["prog"] = list(v)
            elif k == "energy":
                out["e"] = float(v)
            elif k in LAYERS:
                out[k] = float(v)
            elif k in ("drums", "bass_pat", "arp_pat", "arp_rate", "bpc", "perc", "palette", "key", "lift", "swell", "resolve", "shift"):
                out[k] = v
    return out


# ------------------------------------------------------------------ the plan
def _seed(*parts):
    return int(hashlib.sha256("|".join(map(str, parts)).encode()).hexdigest()[:8], 16)


VALENCE = {"bright": 1, "wonder": 1, "playful": 1, "triumph": 1, "finale": 0.5, "light": 0.5, "calm": 0.3, "groove": 0.2,
           "drive": 0, "build": 0, "mechanical": -0.2, "drone": -0.3, "mystery": -0.7, "tense": -0.8, "dark": -1}


def choose_palette(specs):
    votes = {"cinematic": 0.5}
    for s in specs:
        n = s["name"].rstrip("*")
        for pal, moods in (("wonder", ("wonder", "calm", "light")), ("tech", ("mechanical", "groove", "drive")),
                           ("dark", ("dark", "tense", "mystery")), ("playful", ("playful",)),
                           ("epic", ("triumph", "build")), ("cinematic", ("drone", "bright", "finale"))):
            if n in moods:
                votes[pal] = votes.get(pal, 0) + 1
    return max(votes, key=votes.get)


def make_plan(scenes, dur, cfg, slug="video", resolve_at=None):
    """scenes: [{"id", "t0", "t1", "mood"}]; cfg: video.json "music"; resolve_at: seconds after which
    the last chapter may settle on its final chord (just after the last word). Returns the plan."""
    n = len(scenes)
    specs = [mood_spec(s.get("mood"), i, n) for i, s in enumerate(scenes)]
    rnd = np.random.default_rng(_seed(slug, cfg.get("seed", 0)))
    palette = cfg.get("palette") or KIT_ALIASES.get(cfg.get("kit", ""), None) or choose_palette(specs)
    if palette not in PALETTES:
        raise ValueError(f"music.palette {palette!r}: choose from " + ", ".join(PALETTES))
    pal = PALETTES[palette]
    if cfg.get("key") and cfg["key"] != "auto":
        tonic, mode = parse_key(cfg["key"])
    else:
        val = np.mean([VALENCE.get(s["name"].rstrip("*"), 0) for s in specs]) if specs else 0
        mode = "major" if val > 0.15 else "minor"
        choices = ["C", "D", "Eb", "F", "G", "A", "Bb"] if mode == "major" else ["D", "E", "F#", "G", "A", "B", "C"]
        tonic = PC[choices[rnd.integers(len(choices))]]
    energy = np.mean([s["e"] for s in specs]) if specs else 0.5
    bpm = cfg.get("bpm", "auto")
    bpm = float(bpm) if bpm not in (None, "auto") else round(pal["bpm"] * (0.94 + 0.14 * energy))
    if not 60 <= bpm <= 160:
        raise ValueError(f"music.bpm = {bpm:g}: choose 60-160")
    beat = 60.0 / bpm
    out = []
    for i, (sc, sp) in enumerate(zip(scenes, specs)):
        t0, t1 = float(sc["t0"]), float(sc["t1"])
        nb = max(1, int(round((t1 - t0) / beat)))
        lb = (t1 - t0) / nb                           # this scene's beat: a whole number of beats fills it
        bars, left = [], nb
        while left > 0:
            take = 4 if left >= 4 else left
            if left == 5:
                take = 5
            bars.append(take)
            left -= take
        s_tonic, s_mode = tonic, mode
        if sp.get("key"):
            s_tonic, s_mode = parse_key(sp["key"])
        s_tonic = (s_tonic + int(sp.get("lift", 0))) % 12
        prog = sp.get("prog") or sp["minor" if s_mode in MINORISH else "major"]
        starts = np.cumsum([0] + bars[:-1]) * lb + t0
        res_from = len(bars) - 2                      # the final chord: from the first bar after the last word
        if resolve_at is not None:
            later = [k for k, st in enumerate(starts) if st >= resolve_at - lb / 2]
            res_from = later[0] if later else len(bars) - 1
        res_from = max(1 if len(bars) > 1 else 0, min(res_from, len(bars) - 1))
        chords = []
        for bi, blen in enumerate(bars):
            ci = (bi // max(1, int(sp.get("bpc", 1)))) % len(prog)
            sym = prog[ci]
            res = bool(sp.get("resolve")) and i == n - 1 and bi >= res_from
            if res:
                sym = "I" if s_mode in MINORISH else "Iadd9"
            chords.append(dict(t=float(starts[bi]), beats=blen, sym=sym, ch=chord(sym, s_tonic), res=res))
        if sp.get("palette", palette) not in PALETTES:
            raise ValueError(f"chapter {sc.get('id', i)!r}: palette {sp['palette']!r}; choose from " + ", ".join(PALETTES))
        out.append(dict(id=sc.get("id", str(i)), t0=t0, t1=t1, beat=lb, bpm=round(60 / lb, 1), spec=sp,
                        palette=sp.get("palette", palette), tonic=s_tonic, mode=s_mode, bars=chords))
    return dict(palette=palette, key=f"{NAMES[tonic]} {mode}", tonic=tonic, mode=mode, bpm=bpm, dur=dur,
                scenes=out, motif=make_motif(rnd))


def make_motif(rnd):
    """A short figure in scale steps, used across the video so the score has one recognisable idea."""
    shapes = [[0, 2, 4, 2], [4, 2, 1, 0], [0, 4, 3, 2, 0], [2, 4, 5, 4], [0, 1, 2, 4], [4, 5, 4, 2, 0], [0, -1, 0, 2, 4]]
    steps = shapes[rnd.integers(len(shapes))]
    rhythms = [[0, 1, 2, 3], [0, 1.5, 2, 3], [0, 0.5, 1, 2], [0, 1, 1.5, 2.5, 3], [0, 0.75, 1.5, 3]]
    fit = [r for r in rhythms if len(r) >= len(steps)]
    r = fit[rnd.integers(len(fit))][:len(steps)]
    return dict(steps=[int(s) for s in steps], beats=[float(b) for b in r])


def describe(plan):
    lines = [f"palette {plan['palette']}, key {plan['key']}, {plan['bpm']:g} bpm"]
    for s in plan["scenes"]:
        prog = " ".join(b["sym"] for b in s["bars"][:8]) + (" …" if len(s["bars"]) > 8 else "")
        lines.append(f"  {s['t0']:6.2f}-{s['t1']:6.2f}  {s['id']:<12} {s['spec']['name']:<11} {s['bpm']:5.1f} bpm  "
                     f"{NAMES[s['tonic']]} {s['mode']:<6} {prog}")
    return "\n".join(lines)


# ------------------------------------------------------------------ notes
class Stem:
    def __init__(self, name, channel):
        self.name, self.channel, self.ev, self.notes = name, channel, [], []   # ev: (seconds, order, kind, a, b)
        self.kit = 0

    def program(self, t, prog):
        self.ev.append((t, 1, "program", prog, 0))

    def cc(self, t, num, val):
        self.ev.append((t, 1, "cc", num, int(np.clip(val, 0, 127))))

    def note(self, t, dur, pitch, vel):
        if self.channel == 9:
            pitch = KIT_MAP.get(self.kit, {}).get(pitch, pitch)
        if dur <= 0.01 or not 0 <= pitch <= 127:
            return
        self.notes.append((max(0.0, t), dur, int(pitch), int(np.clip(round(vel), 1, 127))))

    def events(self):
        """Control events plus note on/off. A note re-struck while it still sounds is cut just before
        the new strike, so an earlier note's release never silences a later one."""
        out, by = list(self.ev), {}
        for t, d, p, v in self.notes:
            by.setdefault(p, []).append((t, d, v))
        for p, ns in by.items():
            ns.sort()
            for k, (t, d, v) in enumerate(ns):
                end = t + d
                if k + 1 < len(ns):
                    end = min(end, ns[k + 1][0] - 0.002)
                if end - t > 0.005:
                    out.append((t, 2, "on", p, v))
                    out.append((end, 0, "off", p, 0))
        return out


def compose(plan, speech=None, slug="video", seed=0):
    """Plan -> dict of Stems."""
    rnd = np.random.default_rng(_seed(slug, "notes", seed))
    speech = speech or []

    def talking(t):
        return any(a - 0.08 <= t <= b + 0.05 for a, b in speech)

    def free(t0, t1):
        return not any(a - 0.1 < t1 and t0 < b + 0.05 for a, b in speech)

    S = {"pad": Stem("pad", 0), "pad2": Stem("pad2", 1), "bass": Stem("bass", 2), "arp": Stem("arp", 3),
         "keys": Stem("keys", 4), "lead": Stem("lead", 5), "high": Stem("high", 6), "perc": Stem("perc", 7),
         "drums": Stem("drums", 9)}
    prev = {"pad": None, "lead": None}
    last_prog = {}
    nsc = len(plan["scenes"])
    motif = plan["motif"]

    def hum(t, amount=0.006):
        return t + rnd.uniform(-amount, amount)

    for si, sc in enumerate(plan["scenes"]):
        sp, pal = sc["spec"], PALETTES[sc["palette"]]
        e, lb = sp["e"], sc["beat"]
        ranges = dict(ROLE_RANGE, **pal.get("roles", {}))
        shift = int(sp.get("shift", 0))
        nxt = plan["scenes"][si + 1]["spec"]["e"] if si + 1 < nsc else None
        final = si == nsc - 1

        progs = {"pad": pal["pad"][0], "pad2": pal["pad"][1] if len(pal["pad"]) > 1 else None, "bass": pal["bass"],
                 "arp": pal["arp"], "keys": pal["keys"], "lead": pal["lead"], "high": pal["high"], "perc": pal["perc"]}
        for name, p in progs.items():
            if p is not None and last_prog.get(name) != p:
                S[name].program(max(0.0, sc["t0"] - 0.05), p)
                last_prog[name] = p
        if last_prog.get("kit") != pal["kit"]:
            S["drums"].program(max(0.0, sc["t0"] - 0.05), pal["kit"])
            last_prog["kit"] = pal["kit"]
        S["drums"].kit = pal["kit"]

        def vel(level, accent=1.0, spread=6):
            return (34 + 78 * level * (0.62 + 0.38 * e)) * accent + rnd.uniform(-spread, spread)

        # expression: steady, or a swell across the scene
        for name in ("pad", "pad2", "lead", "arp"):
            if sp.get("swell"):
                for k in range(21):
                    S[name].cc(sc["t0"] + (sc["t1"] - sc["t0"]) * k / 20, 11, 62 + 65 * k / 20)
            else:
                S[name].cc(sc["t0"], 11, 108)

        bars = sc["bars"]
        for bi, bar in enumerate(bars):
            bt, nbeats, ch = bar["t"], bar["beats"], bar["ch"]
            bend = bt + nbeats * lb
            last_bar = bi == len(bars) - 1
            resolving = bar.get("res", False)
            first_res = resolving and (bi == 0 or not bars[bi - 1].get("res"))
            pcs = chord_pcs(ch)
            root = ch[0]

            # pads: re-voiced at every chord change, held to the next one
            if sp["pad"] > 0:
                lo, hi = ranges["pad"]
                v = voice_chord(ch, prev["pad"], lo + shift // 2, hi + shift // 2, 4)
                prev["pad"] = v
                hold = (sc["t1"] - bt) if resolving else nbeats * lb
                for p in v:
                    S["pad"].note(bt, hold + 0.04, p, vel(sp["pad"], 0.95, 3))
                if progs["pad2"] is not None:
                    for p in v[1:]:
                        S["pad2"].note(bt, hold + 0.04, p + 12, vel(sp["pad"] * 0.6, 0.9, 3))

            # bass
            if sp["bass"] > 0:
                lo, hi = ranges["bass"]
                r = notes_in({root}, lo, hi)
                r = r[len(r) // 2] if len(r) > 1 else (r[0] if r else lo)
                fifth = r + 7
                pat = sp.get("bass_pat", "hold")
                if resolving:
                    S["bass"].note(bt, sc["t1"] - bt, r, vel(sp["bass"], 1.0))
                elif pat == "hold":
                    S["bass"].note(bt, nbeats * lb * 0.98, r, vel(sp["bass"]))
                elif pat == "root5":
                    S["bass"].note(bt, 2 * lb * 0.95, r, vel(sp["bass"]))
                    if nbeats >= 3:
                        S["bass"].note(bt + 2 * lb, (nbeats - 2) * lb * 0.95, fifth if rnd.random() < 0.6 else r, vel(sp["bass"], 0.85))
                elif pat == "pulse8":
                    for k in range(nbeats * 2):
                        S["bass"].note(hum(bt + k * lb / 2, 0.003), lb / 2 * 0.8, r, vel(sp["bass"], 1.0 if k % 2 == 0 else 0.75))
                elif pat == "ostinato":
                    for k in range(nbeats * 2):
                        S["bass"].note(bt + k * lb / 2, lb / 2 * 0.6, r if k % 4 != 3 else r + 1 if sp["name"].startswith("tense") else r,
                                       vel(sp["bass"], 0.9 if k % 2 == 0 else 0.7))
                elif pat == "syncop":
                    for pos, length, acc in ((0, 0.75, 1.0), (0.75, 0.5, 0.75), (1.5, 1.0, 0.85), (2.5, 0.5, 0.75), (3, 0.75, 0.9)):
                        if pos < nbeats:
                            S["bass"].note(hum(bt + pos * lb, 0.004), length * lb * 0.9, r if pos != 2.5 else fifth, vel(sp["bass"], acc))
                elif pat == "bounce":
                    for k in range(nbeats):
                        S["bass"].note(bt + k * lb, lb * 0.45, r if k % 2 == 0 else fifth, vel(sp["bass"], 1.0 if k % 2 == 0 else 0.8))

            # arpeggio / ostinato
            if sp["arp"] > 0 and not resolving:
                lo, hi = ranges["arp"]
                if sp.get("arp_pat") == "low":
                    lo, hi = lo - 7, hi - 12
                tones = notes_in(set(pcs), lo, hi)
                if tones:
                    rate = int(sp.get("arp_rate", 2))
                    if sp.get("half"):
                        rate = max(1, rate // 2)
                    steps = nbeats * rate
                    pat = sp.get("arp_pat", "up")
                    base = len(tones) // 3
                    seq = tones[base:base + 4] if len(tones) >= base + 4 else tones[:4]
                    for k in range(steps):
                        t = bt + k * lb / rate
                        if pat == "updown":
                            ring = seq + seq[-2:0:-1]
                            p = ring[k % len(ring)]
                        elif pat == "repeat":
                            p = seq[0] if k % 2 == 0 else seq[min(2, len(seq) - 1)]
                        elif pat == "pedal":
                            p = seq[0] if k % 2 == 0 else seq[min(1, len(seq) - 1)] + (1 if k % 8 >= 4 else 0)
                        elif pat == "broken":
                            p = seq[[0, 2, 1, 3][k % 4] % len(seq)]
                        elif pat == "bounce":
                            p = seq[[0, 2, 1, 2][k % 4] % len(seq)]
                        elif pat == "low":
                            p = seq[k % len(seq)]
                        else:
                            p = seq[k % len(seq)]
                        acc = 1.0 if k % rate == 0 else 0.72
                        if talking(t):
                            acc *= 0.8
                        length = lb / rate * (0.55 if pat in ("bounce", "repeat", "pedal") else 0.9)
                        S["arp"].note(hum(t, 0.004) if k % rate else t, length, p, vel(sp["arp"], acc, 5))

            # the motif: on the keys, at phrase starts, in the narrator's pauses
            if sp["keys"] > 0 and not resolving and bi % 2 == 0:
                lo, hi = ranges["keys"]
                scale = MODES["minor" if sc["mode"] in MINORISH else "major"]
                tonic_note = notes_in({sc["tonic"]}, lo, hi)[0]
                for step, b in zip(motif["steps"], motif["beats"]):
                    t = bt + b * lb
                    if t >= sc["t1"] - 0.05:
                        break
                    octv, deg = divmod(step, 7)
                    p = tonic_note + 12 * octv + scale[deg]
                    if b == int(b):                                       # strong beats snap to the chord
                        p = min(notes_in(set(pcs), p - 4, p + 4) or [p], key=lambda q: abs(q - p))
                    d = lb * (0.9 if b == motif["beats"][-1] else 0.8)
                    if free(t, t + d):
                        S["keys"].note(t, d * 1.6, p, vel(sp["keys"], 1.0 if b == 0 else 0.85, 4))
                    elif sp["keys"] >= 0.45 and rnd.random() < 0.25:
                        S["keys"].note(t, d, p, vel(sp["keys"] * 0.5, 0.8, 3))

            # lead: a long sustained line on the top chord tone, moving by step where it can
            if sp["lead"] > 0:
                lo, hi = ranges["lead"]
                cand = notes_in(set(pcs), lo, hi)
                if cand:
                    if prev["lead"] is None:
                        p = cand[len(cand) * 2 // 3]
                    else:
                        p = min(cand, key=lambda q: (abs(q - prev["lead"]) if q != prev["lead"] else 0.6) + 0.02 * abs(q - (lo + hi) / 2))
                    if resolving:
                        p = min(notes_in({sc["tonic"]}, lo, hi) or [p], key=lambda q: abs(q - p))
                    prev["lead"] = p
                    hold = (sc["t1"] - bt) if resolving else nbeats * lb * 0.96
                    acc = 0.75 if talking(bt + lb) else 1.0
                    S["lead"].note(bt, hold, p, vel(sp["lead"], acc, 4))

            # sparkle: sparse high notes, mostly in pauses
            if sp["high"] > 0 and not resolving:
                lo, hi = ranges["high"]
                cand = notes_in(set(pcs), lo, hi)
                for k in range(nbeats * 2):
                    t = bt + k * lb / 2
                    pr = sp["high"] * (0.45 if k % 2 == 0 else 0.2) * (0.35 if talking(t) else 1.0)
                    if cand and rnd.random() < pr:
                        S["high"].note(hum(t), lb * 0.6, cand[rnd.integers(len(cand))], vel(sp["high"], 0.8, 8))

            # drums
            pat = DRUMS.get(sp.get("drums", "none"), {})
            if pat and not resolving:
                for note, row in pat.items():
                    for k in range(min(16, nbeats * 4)):
                        c = row[k]
                        if c == ".":
                            continue
                        t = bt + k * lb / 4
                        if sp.get("half") and note == 42 and k % 8:
                            continue
                        a = VEL[c] * (0.8 if talking(t) and note in (38, 37, 46) else 1.0)
                        S["drums"].note(hum(t, 0.003) if k % 4 else t, lb / 4 * 0.9, note, (30 + 80 * a) * (0.6 + 0.4 * e))
                if sp.get("drums") == "build":                  # snare builds through the scene, rolls into the cut
                    prog_frac = (bi + 1) / len(bars)
                    if prog_frac > 0.5:
                        for k in range(0, nbeats * 4, 2 if not last_bar else 1):
                            t = bt + k * lb / 4
                            S["drums"].note(t, lb / 8, 38, 30 + 70 * prog_frac * (0.5 + 0.5 * k / (nbeats * 4)))

            # pitched percussion
            perc = sp.get("perc")
            if pal["perc"] is not None and perc and not resolving:
                lo = notes_in({sc["tonic"]}, 33, 45)[0]
                if perc == "taiko":
                    for pos, a in ((0, 1.0), (2.5, 0.7)):
                        if pos < nbeats:
                            S["perc"].note(bt + pos * lb, lb * 1.5, lo, vel(0.8, a))
                elif perc == "pulse":
                    for k in range(nbeats):
                        S["perc"].note(bt + k * lb, lb * 0.8, lo, vel(0.45, 1.0 if k == 0 else 0.7))
                elif perc == "hits" and bi % 2 == 0:
                    S["perc"].note(bt, lb * 2, lo, vel(0.9))
                    S["perc"].note(bt, lb * 2, lo + 7, vel(0.7))

            # the final resolution: one hit and a cymbal swell, everything else rings
            if first_res:
                S["drums"].note(bt, lb * 4, 49, 70 + 30 * e)
                if pal["perc"] is not None:
                    S["perc"].note(bt, lb * 4, notes_in({sc["tonic"]}, 33, 45)[0], vel(0.9))
                if sp["high"] > 0:
                    lo, hi = ranges["high"]
                    up = notes_in(set(pcs), lo, hi)[:5]
                    for k, p in enumerate(up):
                        S["high"].note(bt + 0.5 * lb + k * lb / 3, lb * 3, p, vel(sp["high"], 0.75, 4))

        # into a scene that lifts: a roll on the last beat and a crash on the cut
        if nxt is not None and nxt - e >= 0.12:
            tb = sc["t1"] - lb
            roll_note, roll_ch = (pal["perc"], "perc") if pal["perc"] == 47 else (38, "drums")
            p = notes_in({sc["tonic"]}, 33, 45)[0] if roll_ch == "perc" else 38
            k = 0
            while tb + k * lb / 8 < sc["t1"] - 0.02:
                S[roll_ch].note(tb + k * lb / 8, lb / 8, p, 25 + 60 * k / 8)
                k += 1
            S["drums"].note(sc["t1"], lb * 2, 49, 55 + 50 * (nxt - e))
    return S


# ------------------------------------------------------------------ rendering
def write_midi(stem, path, end_t):
    import mido
    tpq, tps = 960, 1920                      # 120 bpm: 1920 ticks per second
    mf = mido.MidiFile(ticks_per_beat=tpq)
    tr = mido.MidiTrack()
    mf.tracks.append(tr)
    tr.append(mido.MetaMessage("set_tempo", tempo=500000, time=0))
    ch = stem.channel
    tr.append(mido.Message("control_change", channel=ch, control=7, value=110, time=0))
    tr.append(mido.Message("control_change", channel=ch, control=91, value=0, time=0))   # no SoundFont reverb/chorus:
    tr.append(mido.Message("control_change", channel=ch, control=93, value=0, time=0))   # the mix adds its own
    last = 0
    for t, order, kind, a, b in sorted(stem.events(), key=lambda x: (round(x[0] * tps), x[1])):
        tick = int(round(t * tps))
        dt, last = tick - last, tick
        if kind == "on":
            msg = mido.Message("note_on", channel=ch, note=a, velocity=b, time=dt)
        elif kind == "off":
            msg = mido.Message("note_off", channel=ch, note=a, velocity=0, time=dt)
        elif kind == "program":
            msg = mido.Message("program_change", channel=ch, program=a, time=dt)
        else:
            msg = mido.Message("control_change", channel=ch, control=a, value=b, time=dt)
        tr.append(msg)
    tr.append(mido.MetaMessage("end_of_track", time=max(0, int(round(end_t * tps)) - last)))
    mf.save(path)


def fluid(mid, wav, sf2, sr):
    cmd = [find_fluidsynth(), "-ni", "-q", "-g", "0.5", "-r", str(sr), "-O", "float", "-T", "wav",
           "-o", "synth.reverb.active=0", "-o", "synth.chorus.active=0", "-o", "synth.polyphony=512",
           "-F", str(wav), str(sf2), str(mid)]
    r = subprocess.run(cmd, capture_output=True, text=True)
    if r.returncode != 0 or not Path(wav).exists():
        raise RuntimeError(f"fluidsynth failed: {r.stderr[-400:]}")


def _reverb(decay):
    from pedalboard import Reverb, load_plugin
    for p in REVERB_VST3:
        if Path(p).exists():
            try:
                v = load_plugin(p)
                v.dry_level, v.early_level, v.late_level = 0.0, 18.0, 70.0
                v.size_m, v.decay_s, v.predelay_ms = 30.0, float(decay), 18.0
                v.low_cut_hz, v.high_cut_hz, v.width = 120.0, 9000.0, 100.0
                return v, "Dragonfly Hall"
            except Exception:
                pass
    return Reverb(room_size=min(0.95, 0.45 + decay / 8), damping=0.45, wet_level=1.0, dry_level=0.0, width=1.0), "pedalboard Reverb"


# stem: (gain dB, reverb send 0-1, chain)
def _chains():
    from pedalboard import Chorus, Compressor, HighpassFilter, HighShelfFilter, LowpassFilter, LowShelfFilter, PeakFilter
    return {
        "pad":   (0.0, 0.55, [HighpassFilter(110), LowShelfFilter(250, -2.0), Chorus(rate_hz=0.25, depth=0.12, mix=0.25)]),
        "pad2":  (-3.0, 0.65, [HighpassFilter(200), HighShelfFilter(7000, -2.0)]),
        "bass":  (-1.0, 0.06, [HighpassFilter(40), LowpassFilter(2200), Compressor(-22, 3.0, 8, 160)]),
        "arp":   (-4.0, 0.42, [HighpassFilter(180), PeakFilter(3000, -2.5, 0.8)]),
        "keys":  (-3.0, 0.40, [HighpassFilter(150)]),
        "lead":  (-4.0, 0.38, [HighpassFilter(140), PeakFilter(2600, -3.0, 0.9)]),
        "high":  (-8.0, 0.60, [HighpassFilter(500)]),
        "perc":  (-3.0, 0.30, [HighpassFilter(40), LowShelfFilter(90, -3.0), Compressor(-18, 2.5, 5, 200)]),
        "drums": (-4.0, 0.14, [HighpassFilter(30), Compressor(-20, 3.0, 4, 120), HighShelfFilter(9000, -2.0)]),
    }


def mixdown(stems, palette, sr, n, log=print):
    from pedalboard import Compressor, HighpassFilter, Limiter, PeakFilter, Pedalboard
    chains = _chains()
    dry = np.zeros((2, n), np.float32)
    send = np.zeros((2, n), np.float32)
    for name, x in stems.items():
        if x is None:
            continue
        x = x[:, :n] if x.shape[1] >= n else np.pad(x, ((0, 0), (0, n - x.shape[1])))
        gain, s, fx = chains[name]
        y = Pedalboard(fx)(x.astype(np.float32), sr) * (10 ** (gain / 20))
        dry += y
        send += y * s
    verb, which = _reverb(PALETTES[palette]["verb"])
    wet = verb(send, sr)
    log(f"   reverb: {which}")
    mix = dry + wet[:, :n] * 0.9
    from pedalboard import LowShelfFilter
    master = Pedalboard([HighpassFilter(40), HighpassFilter(40), LowShelfFilter(80, -2.0),   # phones play nothing below ~80 Hz PeakFilter(2500, -3.0, 0.7),   # leave a pocket for the voice
                         Compressor(-20, 2.0, 25, 250), Limiter(-1.5, 120)])
    mix = master(mix, sr)
    peak = float(np.abs(mix).max())
    if peak > 0:
        mix = mix / peak * 10 ** (-1.5 / 20)
    return mix.T.astype(np.float64)


def render(scenes, dur, cfg=None, slug="video", speech=None, resolve_at=None, sr=SR, keep=None, log=print):
    """Compose and render the score. Returns (stereo float array of round(dur*sr) samples, plan)."""
    from pedalboard.io import AudioFile
    cfg = cfg or {}
    sf2 = find_soundfont()
    plan = make_plan(scenes, dur, cfg, slug, resolve_at)
    log("   " + describe(plan).replace("\n", "\n   "))
    log(f"   soundfont: {sf2.name}")
    stems = compose(plan, speech, slug, cfg.get("seed", 0))
    n = int(round(dur * sr))
    out = {}
    with tempfile.TemporaryDirectory() as td:
        for name, st in stems.items():
            if not st.notes:
                out[name] = None
                continue
            mid, wav = Path(td) / f"{name}.mid", Path(td) / f"{name}.wav"
            write_midi(st, mid, dur + 4.0)
            fluid(mid, wav, sf2, sr)
            with AudioFile(str(wav)) as f:
                x = f.read(f.frames)
            out[name] = x if x.shape[0] == 2 else np.vstack([x[0], x[0]])
            if keep:
                Path(keep).mkdir(parents=True, exist_ok=True)
                shutil.copy(mid, Path(keep) / mid.name)
    mix = mixdown(out, plan["palette"], sr, n, log)
    return mix, plan


def plan_json(plan):
    """The plan without internals, for data/music_plan.json."""
    return {"palette": plan["palette"], "key": plan["key"], "bpm": plan["bpm"], "motif": plan["motif"],
            "scenes": [{"id": s["id"], "t0": round(s["t0"], 3), "t1": round(s["t1"], 3), "mood": s["spec"]["name"],
                        "bpm": s["bpm"], "key": f"{NAMES[s['tonic']]} {s['mode']}", "palette": s["palette"],
                        "chords": [b["sym"] for b in s["bars"]]} for s in plan["scenes"]]}


# ------------------------------------------------------------------ demos and CLI
DEMOS = {
    "wonder":  (dict(palette="wonder"), [("hook", 0, 6.2, "drone"), ("idea", 6.2, 13.8, "wonder"), ("how", 13.8, 20.5, "light"),
                                         ("payoff", 20.5, 28.0, "finale")]),
    "tense":   (dict(palette="dark"), [("hook", 0, 5.5, "tense"), ("machine", 5.5, 13.0, "mechanical"), ("cost", 13.0, 19.5, "dark"),
                                       ("brink", 19.5, 26.0, "build")]),
    "triumph": (dict(palette="epic"), [("start", 0, 6.0, "light"), ("climb", 6.0, 12.4, "build"), ("run", 12.4, 19.0, "drive"),
                                       ("win", 19.0, 27.5, "triumph")]),
    "playful": (dict(palette="playful"), [("intro", 0, 6.5, "playful"), ("twist", 6.5, 13.0, "groove"), ("end", 13.0, 22.0, "bright")]),
}


def _write_wav(path, x, sr):
    from pedalboard.io import AudioFile
    with AudioFile(str(path), "w", sr, 2, bit_depth=24) as f:
        f.write(x.T.astype(np.float32))


def main(argv):
    if len(argv) >= 3 and argv[0] == "demo":
        name, out = argv[1], argv[2]
        cfg, sc = DEMOS[name]
        cfg = dict(cfg, **(json.loads(argv[3]) if len(argv) > 3 else {}))
        scenes = [dict(id=i, t0=a, t1=b, mood=m) for i, a, b, m in sc]
        ok, why = available()
        if not ok:
            sys.exit("cannot render the composed score: " + why)
        mix, plan = render(scenes, sc[-1][2], cfg, slug="demo-" + name, resolve_at=sc[-1][2] - 3.0)
        fo = int(1.2 * SR)
        mix[-fo:] *= np.linspace(1, 0, fo)[:, None] ** 1.5
        _write_wav(out, mix, SR)
        print(f"wrote {out}")
        return
    if len(argv) >= 2 and argv[0] == "plan":
        sys.path.insert(0, str(REPO / "engine"))
        from common import load_config, project_dir
        root = project_dir(argv[1])
        cfg = load_config(root)
        tl = json.load(open(root / "data/timeline.json"))
        moods = {c["id"]: c.get("mood") for c in cfg.get("chapters", [])}
        bounds = [s["t0"] for s in tl["scenes"]] + [tl["dur"]]
        scenes = [dict(id=s["id"], t0=bounds[i], t1=bounds[i + 1], mood=moods.get(s["id"])) for i, s in enumerate(tl["scenes"])]
        print(describe(make_plan(scenes, tl["dur"], cfg.get("music", {}), root.name)))
        return
    sys.exit(__doc__)


if __name__ == "__main__":
    main(sys.argv[1:])
