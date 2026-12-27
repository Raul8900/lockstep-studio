"""The acted voice: Qwen3-TTS (Apache-2.0), directed in words, several takes of each line, the best one kept.

Run by synth.py in the voice environment (models/voice); not called by hand. Reads a job on stdin:
  {"out": dir, "takes": [{"key": hash, "voice": "aiden", "text": spoken text, "words": [...], "direction": "...", "wpm": 195}], "tries": 3}
and writes <key>.flac and <key>.json (word times, the score of every try) for each take not already there. A take
that has been recorded is never recorded again unless its words, direction or voice change: a good performance stays.
A take with "like": the key of another take is spoken in that take's voice (a designed narrator: made once, then kept).

How a take is judged, on what a listener would notice:
  words    it says exactly the text (transcribed back by Whisper): a wrong word costs more than anything else
  ease     pitch that moves as it does when a person talks: 6 to 11 semitones between its low and high notes. Less is flat;
           more is performed, and a performed voice is what listeners call "AI" (the first rule here rewarded it)
  melody   few big swings: up or down 5 semitones or more, a second of speech; talk has a stressed word now and then, not on every phrase
  pace     near the words a minute asked for (a reading more than 6 % off is brought nearer without changing pitch, 10 % at most)
  flow     no hole over 0.45 s where the text has no punctuation, no clipping, clean silence behind the voice
"""
import json
import re
import sys
import time
import warnings
from pathlib import Path

import numpy as np

warnings.filterwarnings("ignore")
sys.path.insert(0, str(Path(__file__).resolve().parent))
from align import align, letters  # noqa: E402

MODEL = "Qwen/Qwen3-TTS-12Hz-1.7B-CustomVoice"
DESIGN = "Qwen/Qwen3-TTS-12Hz-1.7B-VoiceDesign"         # voice "designed": the direction describes who is speaking as well as how
SAME = "Qwen/Qwen3-TTS-12Hz-1.7B-Base"                  # speaks on in the voice of a recording: only ever one that VoiceDesign made here
SR = 24000


def norm(words):
    return "".join(letters(w) for w in words)


def edit(a, b):
    d = np.arange(len(b) + 1)
    for i, x in enumerate(a, 1):
        p, d[0] = d[0], i
        for j, y in enumerate(b, 1):
            p, d[j] = d[j], min(d[j] + 1, d[j - 1] + 1, p + (x != y))
    return int(d[-1])


class Ear:
    def __init__(self, models):
        self.r = None
        d = Path(models) / "asr/sherpa-onnx-whisper-small.en"
        try:
            import sherpa_onnx
            g = lambda k: str(next(d.glob(f"*{k}*")))
            self.r = sherpa_onnx.OfflineRecognizer.from_whisper(encoder=g("encoder"), decoder=g("decoder"), tokens=g("tokens"), num_threads=4)
        except (ImportError, StopIteration):
            print("  (no speech recognition installed: takes are judged on their sound only)", flush=True)

    def hear(self, x16):
        if self.r is None:
            return None
        s = self.r.create_stream()
        s.accept_waveform(16000, x16)
        self.r.decode_stream(s)
        return s.result.text


def hiss(x, word):
    """Seconds of hiss before the first vowel, for a line that opens on s, sh, z or ch (None for the rest): the model
    sometimes starts a line too late and swallows it, and "So" is heard as "Oh"."""
    if not re.match(r"[\"'“‘(]*(s(?!ch)|z|ch|c[eiy])", word.lower()):
        return None
    from scipy.signal import butter, sosfilt
    hi, n = sosfilt(butter(4, 3000, "hp", fs=SR, output="sos"), x), int(0.01 * SR)
    m = min(len(x), int(0.6 * SR)) // n
    rms = lambda a: np.sqrt((a[: m * n].reshape(m, n) ** 2).mean(axis=1)) + 1e-9
    full, high = rms(x), rms(hi)
    on = np.where(full > np.abs(x).max() * 0.01)[0]
    if not len(on):
        return 0.0
    k = on[0]
    while k < m and high[k] > 0.35 * full[k]:
        k += 1
    return (k - on[0]) * 0.01


def swings(st, voiced, big=5.0):
    """How often the voice turns after moving `big` semitones, a second of voiced speech."""
    ok = np.asarray(voiced, bool) & ~np.isnan(st)
    if ok.sum() < 20:
        return 0.0
    c = st[ok]
    c = np.convolve(np.pad(c, 3, "edge"), np.hanning(9)[1:-1] / np.hanning(9)[1:-1].sum(), "valid")      # a slip of one frame is not a melody
    turns, way, lo, hi = 0, 0, c[0], c[0]
    for y in c:
        lo, hi = min(lo, y), max(hi, y)
        if way >= 0 and hi - y > big:
            turns, way, lo, hi = turns + 1, -1, y, y
        elif way <= 0 and y - lo > big:
            turns, way, lo, hi = turns + 1, 1, y, y
    return float(turns / (len(c) * 256 / 16000))


def judge(x, words, wpm, ear):
    import librosa
    x16 = librosa.resample(x, orig_sr=SR, target_sr=16000)
    times, conf = align(x, SR, words)
    n = {}
    heard = ear.hear(x16)
    # letters, not words: "you're" for "your" or "push in" for "pushing" is the same sound
    n["heard"] = heard
    a, b = norm(words), norm((heard or "").split())
    n["wrong"] = edit(a, b) / max(1, len(a)) if heard is not None else max(0.0, 0.6 - conf)
    f0, v, _ = librosa.pyin(x16, fmin=65, fmax=420, sr=16000, frame_length=1024)
    f = f0[v & ~np.isnan(f0)]
    st = 12 * np.log2(f / np.median(f)) if len(f) > 20 else np.zeros(2)
    n["range"] = float(np.ptp(np.percentile(st, [5, 95])))
    n["swings"] = swings(12 * np.log2(f0 / np.median(f)) if len(f) > 20 else np.zeros(2), v)
    gaps = [(q[0] - p[1], w) for p, q, w in zip(times, times[1:], words)]
    n["hole"] = max([g for g, w in gaps if not re.search(r"[.,;:!?—–-]['\"”’)]?$", w)] or [0])
    held = sum(max(0, g - 0.35) for g, _ in gaps)
    n["wpm"] = len(words) / max(0.3, times[-1][1] - times[0][0] - held) * 60
    e = librosa.feature.rms(y=x16)[0]
    n["floor"] = float(20 * np.log10(np.percentile(e, 4) / e.max() + 1e-9))
    n["clip"] = float((np.abs(x) > 0.995).mean())
    n["conf"] = conf
    s = 10.0
    s -= 40 * max(0, n["wrong"] - 0.03)
    s -= 0.5 * max(0, 6 - n["range"]) + 0.5 * max(0, n["range"] - 11)
    s -= 3 * max(0, n["swings"] - 0.8)
    s -= 4 * max(0, abs(np.log(n["wpm"] / wpm)) - 0.06)
    s -= 6 * max(0, n["hole"] - 0.45)
    s -= 0.08 * max(0, n["floor"] + 42) + (3 if n["clip"] > 1e-4 else 0)
    h = hiss(x, words[0])
    if h is not None:
        n["hiss"] = h
        s -= 60 * max(0, 0.05 - h)
    n["score"] = float(s)
    return n, times


def main():
    job = json.load(sys.stdin)
    out = Path(job["out"])
    out.mkdir(parents=True, exist_ok=True)
    todo = [t for t in job["takes"] if not (out / (t["key"] + ".json")).exists()]
    if not todo:
        return
    import os
    import soundfile as sf
    import torch
    from qwen_tts import Qwen3TTSModel
    torch.set_num_threads(os.cpu_count() or 4)
    gpu = torch.cuda.is_available()
    model = lambda t: SAME if t.get("like") else DESIGN if t["voice"] == "designed" else MODEL
    todo.sort(key=lambda t: (DESIGN, SAME, MODEL).index(model(t)))   # one model in memory at a time, and a voice made before it is used
    m = have = None
    known = {}
    ear = Ear(job["models"])
    t0 = time.time()
    for k, t in enumerate(todo):
        want = model(t)
        if want != have:
            m = None
            m, have = Qwen3TTSModel.from_pretrained(want, device_map="cuda" if gpu else "cpu", dtype=torch.bfloat16), want
        best = None
        tries = []
        for i in range(job.get("tries", 3) + 2):                    # two more only when none is good enough
            if i >= job.get("tries", 3) and best and best[0]["score"] > 7:
                break
            seed = int(t["key"][:6], 16) + i
            torch.manual_seed(seed)
            say = dict(text=t["text"], language="English", max_new_tokens=int(12 * (4 + len(t["words"]) * 0.9)))
            if have == SAME:
                if t["like"] not in known:
                    a, _ = sf.read(out / (t["like"] + ".flac"), dtype="float32")
                    known[t["like"]] = m.create_voice_clone_prompt(ref_audio=(a, SR), ref_text=json.load(open(out / (t["like"] + ".json"), encoding="utf-8"))["text"])
                wav, sr = m.generate_voice_clone(voice_clone_prompt=known[t["like"]], **say)
            else:
                wav, sr = m.generate_voice_design(instruct=t["direction"], **say) if have == DESIGN else m.generate_custom_voice(speaker=t["voice"], instruct=t["direction"], **say)
            x = np.asarray(wav[0], np.float32)
            assert sr == SR
            if len(x) < 0.12 * SR * len(t["words"]):                 # it broke off
                continue
            n, times = judge(x, t["words"], t["wpm"], ear)
            n["seed"] = seed
            tries.append({a: round(b, 3) if isinstance(b, float) else b for a, b in n.items()})
            if best is None or n["score"] > best[0]["score"]:
                best = (n, times, x)
        if best is None:
            sys.exit(f"the voice could not say: {t['text']!r}")
        n, times, x = best
        off = t["wpm"] / n["wpm"]
        rate = float(np.clip(off, 0.94, 1.10)) if abs(off - 1) > 0.06 else 1.0          # stretched speech is heard: only when it is well off the pace, and never far
        if rate != 1:
            from pedalboard import time_stretch
            x = time_stretch(x, SR, stretch_factor=rate, high_quality=True, preserve_formants=True)[0].astype(np.float32)
            times, _ = align(x, SR, t["words"])
        x = x / max(1e-6, float(np.abs(x).max())) * 0.89
        sf.write(out / (t["key"] + ".flac"), x, SR, subtype="PCM_16")
        json.dump({"voice": t["voice"], "text": t["text"], "direction": t["direction"], "rate": round(rate, 3), "words": t["words"], "times": times, "chosen": n["seed"], "tries": tries},
                  open(out / (t["key"] + ".json"), "w"), ensure_ascii=False, indent=1)
        flag = "" if n["wrong"] <= 0.03 else f"   CHECK: heard “{n['heard']}”"
        print(f"  take {k + 1}/{len(todo)}: best of {len(tries)}, score {n['score']:.1f}, pitch range {n['range']:.0f} st, {n['swings']:.1f} swings/s, {n['wpm'] * rate:.0f} wpm, {time.time() - t0:.0f}s{flag}", flush=True)


if __name__ == "__main__":
    main()
