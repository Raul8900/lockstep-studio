"""Record the narration and extract word timing estimates.

  python3 engine/tts/synth.py <video-dir> [voice] [speed]
  python3 engine/tts/synth.py <video-dir> list            (print the available voices)

Pipeline
  text --misaki G2P--> phonemes per word --Kokoro ONNX--> audio + frames per phoneme
Each duration frame is exactly 600 samples at 24 kHz, so word boundaries are
derived from the model. Audible onsets can differ.

Outputs
  audio/narration_24k.wav     mono narration, takes joined with scripted pauses
  data/words.json             [{w, t0, t1, beat, take, cls}]
  data/takes.json             per-take and per-beat timing
"""
from functools import lru_cache
import json
import os
import re
import sys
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
from common import MODELS, load_config, load_script, need, project_dir, voice_signature  # noqa: E402

ROOT = project_dir()
S = load_script(ROOT)
need(MODELS / "kokoro-v1.0-dur.onnx", "run scripts/setup.sh to download and patch the voice model")
SR = 24000
FRAME = 600  # samples per duration frame

sess = ort.InferenceSession(str(MODELS / "kokoro-v1.0-dur.onnx"),
                            providers=["CPUExecutionProvider"])
voices = np.load(MODELS / "voices-v1.0.bin")
VOCAB = get_vocab()


@lru_cache(maxsize=2)
def phonemizer(british):
    return en.G2P(trf=False, british=british, fallback=espeak.EspeakFallback(british=british))


PAUSE_RE = re.compile(r"\{p:([0-9.]+)\}")


def phonemize(text, british=False):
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
            pauses.append(float(parts[i + 1]))
    clean = " ".join(s for s in segments if s)
    _, mtokens = phonemizer(british)(clean)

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
        _, seg_tokens = phonemizer(british)(seg)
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
    ids, words, pause_after = phonemize(text, british=voice.startswith('b'))
    if not words or not ids or len(ids) > 510:
        sys.exit(f"Use a spoken take of 1–510 phoneme tokens (got {len(ids)}): {text[:80]}")
    for word in words:
        if not word["ids"]:
            sys.exit(f"No pronunciation for {word['text']!r}. Spell it out or supply an IPA override.")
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
    """Stretch the gap after a word to the requested minimum by inserting silence."""
    for idx, min_gap in sorted(pause_after, reverse=True):
        if idx + 1 >= len(words):
            continue
        a, b = words[idx]["s1"], words[idx + 1]["s0"]
        gap = (b - a) / SR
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


# Discover the English voices actually in the installed pack. Keep the language
# consistent with the English text processor, cue matching and optional recognizer.
ENGLISH = sorted(v for v in voices.files if re.fullmatch(r"[ab][fm]_[a-z0-9_]+", v))


def check_voice(name):
    if name not in ENGLISH:
        sys.exit(f"Unknown English voice {name!r}. Installed: {', '.join(ENGLISH)}")


def audition(beat_id, names):
    """Compare the same take without changing the production voice or clock."""
    beat = next((b for b in S.BEATS if b["id"] == beat_id), None)
    if not beat or not beat["takes"]:
        sys.exit("audition needs a beat id with a take from script.py")
    speed = float(beat.get("speed", getattr(S, "SPEED", 1.15)))
    if not 0.9 <= speed <= 1.3:
        sys.exit("Choose a speed from 0.9 to 1.3")
    names = names or list(dict.fromkeys([getattr(S, "VOICE", "af_heart"), "am_michael", "af_bella"]))
    for name in names:
        check_voice(name)
    dest = ROOT / "out/auditions"
    dest.mkdir(parents=True, exist_ok=True)
    for name in names:
        audio, words, pauses = synth_take(beat["takes"][0][0].replace("*", ""), name, speed)
        audio, words = enforce_pauses(audio, words, pauses)
        head, tail = trim_bounds(audio, words)
        clip = fade(audio[head:tail])
        path = dest / f"{S.BEATS.index(beat) + 1:02d}_{name}.wav"
        sf.write(path, clip * (.89 / max(float(np.max(np.abs(clip))), 1e-8)), SR, subtype="PCM_16")
        print(f"{len(clip) / SR:.2f}s  {path}")


def clean_word(text):
    return re.sub(r"^[^\w]+|[^\w]+$", "", text).lower()


def main():
    voice = sys.argv[2] if len(sys.argv) > 2 else getattr(S, "VOICE", "af_heart")
    if voice == "list":
        for prefix, region in (("a", "American English"), ("b", "British English")):
            print(region, ", ".join(v for v in ENGLISH if v.startswith(prefix)))
        return
    if voice == "audition":
        if len(sys.argv) < 4:
            sys.exit("usage: lockstep audition <video> <beat_id> [voice ...]")
        return audition(sys.argv[3], sys.argv[4:])
    check_voice(voice)
    speed = float(sys.argv[3]) if len(sys.argv) > 3 else getattr(S, "SPEED", 1.15)
    out_tag = ""
    if not 0.9 <= speed <= 1.3:
        sys.exit(f"speed {speed}: keep it between 0.9 and 1.3 (1.1-1.2 gives the 190-210 words a minute short-form narration runs at)")
    ids = [b["id"] for b in S.BEATS]
    if not ids or len(ids) != len(set(ids)):
        sys.exit("script.py needs at least one beat, with unique ids")

    pieces = [np.zeros(int(getattr(S, "LEAD_IN", 0.30) * SR), np.float32)]
    cursor = len(pieces[0])
    all_words, takes, beats = [], [], []
    take_no = 0
    for beat in S.BEATS:
        b0 = None
        bspeed = float(beat.get("speed", speed))          # a beat can be slower (the explanation) or faster (the setup)
        if not 0.9 <= bspeed <= 1.3:
            sys.exit(f"beat {beat['id']!r}: speed {bspeed} is outside 0.9-1.3")
        for text, pause in beat["takes"]:
            tts_text = text.replace("*", "")
            audio, words, pause_after = synth_take(tts_text, voice, bspeed)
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
                })
            if b0 is None:
                b0 = all_words[-len(words)]["t0"]
            pieces.append(clip)
            cursor += len(clip)
            plain = re.sub(r"\[([^\]]+)\]\(/[^)]*/\)", r"\1", PAUSE_RE.sub("", tts_text))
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
    meta = {"voice_signature": voice_signature(S), "voice": voice, "speed": speed, "sample_rate": SR,
            "duration": round(len(narration) / SR, 3),
            "speech_end": all_words[-1]["t1"], "word_count": len(all_words)}
    json.dump(all_words, open(ROOT / f"data/words{out_tag}.json", "w"), ensure_ascii=False, indent=0)
    json.dump({"meta": meta, "beats": beats, "takes": takes},
              open(ROOT / f"data/takes{out_tag}.json", "w"), ensure_ascii=False, indent=1)
    from pacing import table
    try:
        print(json.dumps(meta))
        print(table(beats, all_words, meta["duration"], speed, load_config(ROOT)))
        print("  Compare the spoken beats and pauses against the shot plan.")
        sys.stdout.flush()
    except BrokenPipeError:            # piped into `head`: the files are written; the rest of the report is not wanted
        os.dup2(os.open(os.devnull, os.O_WRONLY), sys.stdout.fileno())


if __name__ == "__main__":
    main()
