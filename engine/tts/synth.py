"""Record the narration and extract exact word timings.

  python3 engine/tts/synth.py <video-dir> [voice] [speed]
  python3 engine/tts/synth.py <video-dir> list            (print the available voices)

Pipeline
  text --misaki G2P--> phonemes per word --Kokoro ONNX--> audio + frames per phoneme
Each duration frame is exactly 600 samples at 24 kHz, so word boundaries are
read straight from the acoustic model rather than estimated.

Outputs
  audio/narration_24k.wav     mono narration, takes joined with scripted pauses
  data/words.json             [{w, t0, t1, beat, take, cls}]
  data/takes.json             per-take and per-beat timing
"""
import hashlib
import json
import os
import re
import subprocess
import sys
import threading
import warnings
from pathlib import Path

import numpy as np
import onnxruntime as ort
import soundfile as sf

warnings.filterwarnings("ignore")

import espeakng_loader
from phonemizer.backend.espeak.wrapper import EspeakWrapper

EspeakWrapper.set_library(espeakng_loader.get_library_path())
EspeakWrapper.set_data_path(espeakng_loader.get_data_path())

from misaki import en, espeak  # noqa: E402
from kokoro_onnx.config import get_vocab  # noqa: E402

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
from common import MODELS, load_script, need, project_dir  # noqa: E402

ROOT = project_dir()
S = load_script(ROOT)
need(MODELS / "kokoro-v1.0-dur.onnx", "run scripts/setup.sh to download and patch the voice model")
SR = 24000
FRAME = 600  # samples per duration frame

# The acted voices (engine/tts/actor.py): Qwen3-TTS, directed in words, several tries of each line, the best kept.
ACTORS = {
    "aiden": "American English, male: bright, close, quick to turn from a whisper to wonder, the default for a new video",
    "ryan": "American English, male: deeper and steadier, for grave or grand subjects",
}
ACTOR_PY = Path(os.environ.get("LOCKSTEP_VOICE", MODELS / "voice/bin/python"))
DIRECTION = ("Tell it like a gripping secret to one friend: close to the microphone, confident and quick, real suspense, "
             "and lean on the surprising words.")
WPM = 172          # words a minute at speed 1.0

sess = ort.InferenceSession(str(MODELS / "kokoro-v1.0-dur.onnx"),
                            providers=["CPUExecutionProvider"])
voices = np.load(MODELS / "voices-v1.0.bin")
VOCAB = get_vocab()
g2p = en.G2P(trf=False, british=False, fallback=espeak.EspeakFallback(british=False))

PAUSE_RE = re.compile(r"\{p:(=?[0-9.]+)\}")          # {p:0.3} at least this long; {p:=0.3} exactly: a longer silence is cut


def pause_of(s):
    """The seconds of a pause marker; negative when they are exact."""
    return -float(s[1:]) if s[0] == "=" else float(s)


def phonemize(text):
    """Return (token ids, per-id word index, words, pause requests).

    words: [{"text": display word, "ids": [index into token ids]}]
    pause requests: [(word index the pause follows, minimum seconds)]
    """
    # Split on pause markers so we know which word each marker follows.
    parts = PAUSE_RE.split(text)
    segments, pauses = [], []
    for i in range(0, len(parts), 2):
        segments.append(parts[i].strip())
        if i + 1 < len(parts):
            pauses.append(pause_of(parts[i + 1]))
    clean = " ".join(s for s in segments if s)
    _, mtokens = g2p(clean)

    ids, words = [], []
    cur = None
    for t in mtokens:
        ph = t.phonemes or ""
        is_punct = not any(ch.isalnum() for ch in t.text)
        if cur is None and not is_punct:
            cur = {"text": "", "ids": []}
            words.append(cur)
        target = cur if cur is not None else (words[-1] if words else None)
        if target is not None:
            target["text"] += t.text
        for ch in ph:
            if ch in VOCAB:
                ids.append(VOCAB[ch])
                if target is not None and not is_punct:
                    target["ids"].append(len(ids) - 1)
                elif target is not None:
                    target.setdefault("punct_ids", []).append(len(ids) - 1)
        if t.whitespace:
            if " " in VOCAB:
                ids.append(VOCAB[" "])
            cur = None
    # Map each pause marker to the last word of the segment preceding it.
    pause_after, count = [], 0
    for seg, p in zip(segments, pauses):
        _, seg_tokens = g2p(seg)
        n = 0
        open_word = False
        for t in seg_tokens:
            is_punct = not any(ch.isalnum() for ch in t.text)
            if not open_word and not is_punct:
                n += 1
                open_word = True
            if t.whitespace:
                open_word = False
        count += n
        pause_after.append((count - 1, p))
    return ids, words, pause_after


def synth_take(text, voice, speed):
    ids, words, pause_after = phonemize(text)
    assert 0 < len(ids) <= 510, f"take too long: {len(ids)} tokens"
    style = voices[voice][len(ids) - 1].astype(np.float32)
    audio, dur = sess.run(None, {
        "tokens": np.array([[0, *ids, 0]], dtype=np.int64),
        "style": style,
        "speed": np.array([speed], dtype=np.float32),
    })
    dur = dur.ravel()
    assert int(dur.sum()) * FRAME == len(audio), "duration/audio mismatch"
    edges = np.concatenate([[0], np.cumsum(dur)]) * FRAME  # sample offset of each boundary
    # token i (0-based in ids) occupies edges[i+1] .. edges[i+2]
    for w in words:
        w["s0"] = int(edges[w["ids"][0] + 1])
        w["s1"] = int(edges[w["ids"][-1] + 2])
    return audio.astype(np.float32), words, pause_after


def actor_takes(voice, speed, tries):
    """Have the acted voice record every take -> {(beat, n): (audio, words, pause_after)}."""
    if not ACTOR_PY.exists():
        sys.exit(f"the acted voice {voice!r} is not installed: scripts/setup.sh --with-voice (about 6 GB), or use VOICE = \"af_heart\"")
    store = ROOT / "data/takes"                     # committed: a performance is recorded once and kept
    cast = getattr(S, "CAST", {})
    jobs, index, roles = [], {}, {}

    def job(who, line, spoken, how, wpm):
        key = hashlib.sha1(json.dumps([who, line, how, wpm]).encode()).hexdigest()[:16]
        jobs.append({"key": key, "voice": who, "text": line, "words": [w.replace("\u00a0", " ") for w in spoken], "direction": how, "wpm": wpm})
        return key
    for beat in S.BEATS:
        for n, (text, _pause, *rest) in enumerate(beat["takes"]):
            shown, spoken, pauses = [], [], []
            for i, part in enumerate(PAUSE_RE.split(text.replace("*", ""))):
                if i % 2:
                    pauses.append((len(shown) - 1, pause_of(part)))
                    continue
                # [shown](spoken) says one thing and captions another; a /phonetic/ override is for the other voices
                part = re.sub(r"\[([^\]]+)\]\(/[^)]*/\)", r"\1", part)
                said = re.sub(r"\[([^\]]+)\]\(([^)]*)\)", lambda m: m.group(2).replace(" ", "\u00a0"), part).split(" ")
                show = re.sub(r"\[([^\]]+)\]\(([^)]*)\)", lambda m: m.group(1).replace(" ", "\u00a0"), part).split(" ")
                shown += [w for w in show if w.strip()]
                spoken += [w for w in said if w.strip()]
            assert len(shown) == len(spoken), f"{beat['id']}: shown and spoken words differ in number: {text!r}"
            line = " ".join(spoken).replace("\u00a0", " ")
            shown = [w.replace("\u00a0", " ") for w in shown]
            who = next((r["as"] for r in rest if isinstance(r, dict) and "as" in r), None)
            if who:                                 # a line of someone in the CAST: recorded with that person's other lines, as one performance
                if who not in cast:
                    sys.exit(f"beat {beat['id']!r}: nobody called {who!r} in CAST ({', '.join(cast) or 'it is empty'})")
                r = roles.setdefault(who, {"lines": [], "words": [], "at": []})
                r["at"].append(((beat["id"], n), len(r["words"]), shown, pauses))
                r["lines"].append(line)
                r["words"] += spoken
                continue
            how = " ".join(x for x in (getattr(S, "DIRECTION", DIRECTION), beat.get("direction", ""), *(r for r in rest if isinstance(r, str))) if x)
            index[beat["id"], n] = (job(voice, line, spoken, how, round(WPM * float(beat.get("speed", speed)))), 0, shown, pauses, None)
    for who, r in roles.items():
        c = cast[who]
        key = job(c["voice"], " ".join(r["lines"]), r["words"], c["direction"], round(WPM * c.get("speed", 1.0)))
        for k, i0, shown, pauses in r["at"]:
            index[k] = (key, i0, shown, pauses, who)
    if any(not (store / (j["key"] + ".json")).exists() for j in jobs):
        print(f"recording {voice}: up to {tries} tries of each new line, the best one kept (about {'half a minute' if tries < 2 else 'two minutes'} a line on a CPU)", flush=True)
        env = {**os.environ, "HF_HOME": os.environ.get("HF_HOME", str(MODELS / "hf")), "PYTHONWARNINGS": "ignore", "TRANSFORMERS_VERBOSITY": "error"}
        p = subprocess.Popen([str(ACTOR_PY), str(Path(__file__).with_name("actor.py"))], stdin=subprocess.PIPE, stdout=subprocess.PIPE, stderr=subprocess.PIPE, text=True, env=env)
        err = []
        th = threading.Thread(target=lambda: err.extend(p.stderr), daemon=True)
        th.start()
        p.stdin.write(json.dumps({"out": str(store), "models": str(MODELS), "tries": tries, "takes": jobs}))
        p.stdin.close()
        for ln in p.stdout:
            if ln.startswith("  "):
                print(ln, end="", flush=True)
        if p.wait():
            sys.exit("the voice failed:\n" + "".join(err[-12:]))
    keep = {j["key"] for j in jobs}
    for f in store.glob("*.*"):                     # takes of lines that are no longer in the script
        if f.stem not in keep and f.suffix in (".flac", ".json"):
            f.unlink()
    out = {}
    for k, (key, i0, shown, pauses, who) in index.items():
        a, _ = sf.read(store / f"{key}.flac", dtype="float32")
        every = json.load(open(store / f"{key}.json", encoding="utf-8"))["times"]
        times = every[i0:i0 + len(shown)]
        if who:                                     # this line out of the performance, cut in the silences round it
            c0 = 0 if i0 == 0 else int((every[i0 - 1][1] + times[0][0]) / 2 * SR)
            c1 = len(a) if i0 + len(shown) == len(every) else int((times[-1][1] + every[i0 + len(shown)][0]) / 2 * SR)
            a, times = a[c0:c1], [(t0 - c0 / SR, t1 - c0 / SR) for t0, t1 in times]
            if cast[who].get("wire"):
                a = down_the_wire(a)
        words = [{"text": w, "s0": int(t0 * SR), "s1": min(len(a), int(t1 * SR))} for w, (t0, t1) in zip(shown, times)]
        e = np.sqrt(np.convolve(a * a, np.ones(1200) / 1200, "same"))
        a = a * (0.11 / max(1e-4, float(np.sqrt(np.mean(e[e > e.max() * 0.12] ** 2)))))         # every take equally loud
        out[k] = (a, words, pauses)
    return out


def down_the_wire(x):
    """A voice as if it came through an old line: no lows, no air, a little torn. Still every word clear."""
    from scipy.signal import butter, sosfilt
    y = sosfilt(butter(3, [240, 4300], "bp", fs=SR, output="sos"), x)
    y = y + 0.5 * sosfilt(butter(2, [1300, 2900], "bp", fs=SR, output="sos"), x)
    y = np.tanh(2.2 * y / max(1e-6, float(np.abs(y).max()))) * 0.6
    return y.astype(np.float32)


def trim_bounds(audio, words, pad=0.045):
    """Cut the silence the model adds before the first and after the last word."""
    thr = 10 ** (-42 / 20)
    env = np.abs(audio)
    loud = np.where(env > thr)[0]
    head = max(0, min(words[0]["s0"], int(loud[0])) - int(pad * SR))
    tail = min(len(audio), max(words[-1]["s1"], int(loud[-1])) + int(0.09 * SR))
    return head, tail


def fade(x, n_in=96, n_out=480):
    x = x.copy()
    x[:n_in] *= np.linspace(0, 1, n_in, dtype=np.float32)
    x[-n_out:] *= np.linspace(1, 0, n_out, dtype=np.float32)
    return x


def enforce_pauses(audio, words, pause_after):
    """Stretch the gap after a word to the requested minimum by inserting silence, or (a negative gap: exactly that
    long) also cut silence out of it, as an editor tightens a performance."""
    for idx, min_gap in sorted(pause_after, reverse=True):
        if idx + 1 >= len(words):
            continue
        a, b = words[idx]["s1"], words[idx + 1]["s0"]
        gap, exact = (b - a) / SR, min_gap < 0
        min_gap = abs(min_gap)
        if exact and gap > min_gap:                     # out of the middle of the silence: the end of one word and the breath before the next stay
            n, k = b - a - round(min_gap * SR), 120
            csum = np.concatenate([[0], np.cumsum(np.abs(audio[a:b]))])
            i = a + int(np.argmin(csum[n:] - csum[:-n]))
            left, right = audio[:i].copy(), audio[i + n:].copy()
            left[-k:] *= np.linspace(1, 0, k, dtype=np.float32)
            right[:k] *= np.linspace(0, 1, k, dtype=np.float32)
            audio = np.concatenate([left, right])
            for w in words[idx + 1:]:
                w["s0"] -= n
                w["s1"] -= n
            continue
        if gap >= min_gap:
            continue
        # insert at the quietest point of the existing gap
        if b - a > 240:
            win = 120
            seg = np.abs(audio[a:b])
            csum = np.convolve(seg, np.ones(win), mode="valid")
            cut = a + int(np.argmin(csum)) + win // 2
        else:
            cut = (a + b) // 2
        extra = int((min_gap - gap) * SR)
        left, right = audio[:cut].copy(), audio[cut:].copy()
        k = min(120, len(left), len(right))
        left[-k:] *= np.linspace(1, 0, k, dtype=np.float32)
        right[:k] *= np.linspace(0, 1, k, dtype=np.float32)
        audio = np.concatenate([left, np.zeros(extra, np.float32), right])
        for w in words[idx + 1:]:
            w["s0"] += extra
            w["s1"] += extra
    return audio, words


# The voices worth using: Kokoro's own quality grades (VOICES.md of hexgrad/Kokoro-82M). Everything
# else is C+ or lower and is the "robotic" sound to avoid.
BEST = {
    "af_heart": ("A", "American English, female: warm, expressive, the most natural — the default"),
    "af_bella": ("A-", "American English, female: brighter and more energetic"),
}


def clean_word(text):
    return re.sub(r"^[^\w]+|[^\w]+$", "", text).lower()


def main():
    voice = sys.argv[2] if len(sys.argv) > 2 else getattr(S, "VOICE", "af_heart")
    if voice == "list":
        speed = 1.0
    else:
        speed = float(sys.argv[3]) if len(sys.argv) > 3 else getattr(S, "SPEED", 1.15)
    out_tag = ""
    if voice == "list":
        print("Acted voices, directed in words (DIRECTION in script.py, \"direction\" per beat); several tries of each line, the best kept:")
        for v, desc in ACTORS.items():
            print(f"  {v:<10} {desc}" + ("" if ACTOR_PY.exists() else "   (not installed: scripts/setup.sh --with-voice)"))
        print("Quick voices: a minute of narration in seconds, less alive (the best Kokoro has, by its authors' own grades):")
        for v, (grade, desc) in BEST.items():
            print(f"  {v:<10} {grade:<3} {desc}")
        print("The other Kokoro voices are graded C+ or lower and sound synthetic; they are not offered.")
        return
    if voice not in BEST and voice not in ACTORS:
        sys.exit(f"voice {voice!r} is not one of the voices worth using ({', '.join([*ACTORS, *BEST])}): the other Kokoro voices are graded B- or lower by "
                 "Kokoro's authors and sound noticeably synthetic. `lockstep voice <video> list` shows the choice.")
    if not 0.9 <= speed <= 1.3:
        sys.exit(f"speed {speed}: keep it between 0.9 and 1.3 (1.1-1.2 gives the 190-210 words a minute short-form narration runs at)")
    ids = [b["id"] for b in S.BEATS]
    assert len(ids) == len(set(ids)), "beat ids in script.py must be unique"

    acted = actor_takes(voice, speed, int(getattr(S, "TRIES", 3))) if voice in ACTORS else None
    pieces = [np.zeros(int(getattr(S, "LEAD_IN", 0.30) * SR), np.float32)]
    cursor = len(pieces[0])
    all_words, takes, beats = [], [], []
    take_no = 0
    for beat in S.BEATS:
        b0 = None
        bspeed = float(beat.get("speed", speed))          # a beat can be slower (the explanation) or faster (the setup)
        if not 0.9 <= bspeed <= 1.3:
            sys.exit(f"beat {beat['id']!r}: speed {bspeed} is outside 0.9-1.3")
        for n, (text, pause, *rest) in enumerate(beat["takes"]):
            who = next((r["as"] for r in rest if isinstance(r, dict) and "as" in r), None)
            tts_text = text.replace("*", "")
            audio, words, pause_after = acted[beat["id"], n] if acted else synth_take(re.sub(r"\[([^\]]+)\]\((?!/)[^)]*\)", r"\1", tts_text), voice, bspeed)
            audio, words = enforce_pauses(audio, words, pause_after)
            head, tail = trim_bounds(audio, words)
            clip = fade(audio[head:tail])
            t_start = cursor / SR
            for w in words:
                key = clean_word(w["text"])
                all_words.append({
                    "w": w["text"],
                    "t0": round((cursor + w["s0"] - head) / SR, 4),
                    "t1": round((cursor + w["s1"] - head) / SR, 4),
                    "beat": beat["id"],
                    "take": take_no,
                    "cls": getattr(S, "HIGHLIGHT", {}).get(key),
                    **({"who": who} if who else {}),
                })
            if b0 is None:
                b0 = all_words[-len(words)]["t0"]
            pieces.append(clip)
            cursor += len(clip)
            plain = re.sub(r"\[([^\]]+)\]\([^)]*\)", r"\1", PAUSE_RE.sub("", tts_text))
            plain = re.sub(r"\s+", " ", plain).strip()
            takes.append({"take": take_no, "beat": beat["id"], "text": plain,
                          "t0": all_words[-len(words)]["t0"], "t1": all_words[-1]["t1"],
                          "pause_after": pause})
            gap = np.zeros(int(pause * SR), np.float32)
            pieces.append(gap)
            cursor += len(gap)
            take_no += 1
        beats.append({"id": beat["id"], "title": beat["title"], "t0": b0,
                      "t1": all_words[-1]["t1"], "speed": bspeed})
    pieces.append(np.zeros(int(getattr(S, "TAIL", 2.6) * SR), np.float32))
    narration = np.concatenate(pieces)
    peak = float(np.abs(narration).max())
    narration = narration / peak * 0.89

    (ROOT / "audio").mkdir(exist_ok=True)
    (ROOT / "data").mkdir(exist_ok=True)
    sf.write(ROOT / f"audio/narration_24k{out_tag}.wav", narration, SR, subtype="PCM_16")
    meta = {"voice": voice, "speed": speed, "sample_rate": SR,
            "duration": round(len(narration) / SR, 3),
            "speech_end": all_words[-1]["t1"], "word_count": len(all_words)}
    json.dump(all_words, open(ROOT / f"data/words{out_tag}.json", "w"), ensure_ascii=False, indent=0)
    json.dump({"meta": meta, "beats": beats, "takes": takes},
              open(ROOT / f"data/takes{out_tag}.json", "w"), ensure_ascii=False, indent=1)
    from pacing import table
    try:
        print(json.dumps(meta))
        print(table(beats, all_words, meta["duration"]))
        print("  Check it against the brief's Pacing plan: the beats that carry the story (the mechanism, the real")
        print("  footage, the reveal) are the long ones, with held time; setup beats are short. (lockstep pacing)")
        sys.stdout.flush()
    except BrokenPipeError:            # piped into `head`: the files are written; the rest of the report is not wanted
        os.dup2(os.open(os.devnull, os.O_WRONLY), sys.stdout.fileno())


if __name__ == "__main__":
    main()
