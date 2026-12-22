"""When each word of a known text is spoken in a recording: CTC forced alignment (wav2vec2-base-960h, Apache-2.0).

Used for voices that do not report their own timing (engine/tts/actor.py). Runs in the voice environment
(models/voice). Measured against recordings whose true timing is known: see scripts/align_test.py.
"""
import re

import numpy as np

MODEL = "facebook/wav2vec2-base-960h"
HOP = 320 / 16000          # one step of the model, in seconds
_m = None


def _load():
    global _m
    if _m is None:
        import torch
        from transformers import Wav2Vec2ForCTC, Wav2Vec2Processor
        torch.set_grad_enabled(False)
        p = Wav2Vec2Processor.from_pretrained(MODEL)
        _m = (p, Wav2Vec2ForCTC.from_pretrained(MODEL).eval(), p.tokenizer.get_vocab())
    return _m


def letters(word):
    """The letters a word is said with: digits spelled out, everything else dropped."""
    if re.search(r"\d", word):
        from num2words import num2words
        def say(m):
            s = m.group().replace(",", "")
            if "." in s:
                return num2words(float(s))
            year = "," not in m.group() and len(s) == 4 and 1100 <= int(s) <= 2099 and int(s) % 1000 > 9
            return num2words(int(s), to="year") if year else num2words(int(s))
        word = re.sub(r"\d+(?:,\d{3})*(?:\.\d+)?", say, word)
    return re.sub(r"[^A-Z']", "", word.upper().replace("’", "'"))


def align(audio, sr, words):
    """audio: mono float; words: the text's words in order -> [(start, end) seconds] for each, and the mean
    confidence (0..1) that the recording says exactly these words."""
    import librosa
    import torch
    proc, model, vocab = _load()
    x = audio.astype(np.float32)
    if sr != 16000:
        x = librosa.resample(x, orig_sr=sr, target_sr=16000)
    pad = 3200                                                     # room for a word that starts at once
    x = np.pad(x, pad)
    iv = proc(x, sampling_rate=16000, return_tensors="pt").input_values
    lp = torch.log_softmax(model(iv).logits[0].float(), -1).numpy()
    blank, bar = vocab["<pad>"], vocab["|"]
    toks, owner = [], []
    for i, w in enumerate(words):
        for ch in letters(w) or "E":
            toks.append(vocab[ch]); owner.append(i)
        if i < len(words) - 1:
            toks.append(bar); owner.append(-1)
    # Viterbi over blank-interleaved tokens
    ext = [blank]
    for t in toks:
        ext += [t, blank]
    ext = np.array(ext)
    n, T = len(ext), len(lp)
    same = np.zeros(n, bool)
    same[3::2] = ext[3::2] == ext[1:-2:2]                          # a doubled letter needs a blank between
    D = np.full(n, -np.inf); D[0], D[1] = lp[0, ext[0]], lp[0, ext[1]]
    B = np.zeros((T, n), np.int8)
    for t in range(1, T):
        a, b, c = D, np.r_[-np.inf, D[:-1]], np.r_[-np.inf, -np.inf, D[:-2]]
        c = np.where((np.arange(n) % 2 == 1) & ~same, c, -np.inf)
        S = np.stack([a, b, c]); k = S.argmax(0)
        D = S[k, np.arange(n)] + lp[t, ext]; B[t] = k
    s = n - 1 if D[n - 1] > D[n - 2] else n - 2
    path = np.zeros(T, int)
    for t in range(T - 1, -1, -1):
        path[t] = s
        s -= int(B[t, s])
    first, last, conf = {}, {}, []
    for t in range(T):
        if path[t] % 2:
            i = path[t] // 2
            first.setdefault(i, t); last[i] = t
            if owner[i] >= 0:
                conf.append(lp[t, ext[path[t]]])
    spans = []
    for w in range(len(words)):
        ks = [i for i, o in enumerate(owner) if o == w]
        spans.append([first[ks[0]] * HOP - pad / 16000, last[ks[-1]] * HOP - pad / 16000])
    # a letter's peak comes a little inside its sound: move the edges out to where the sound starts and stops
    hop = 80
    e = np.sqrt(np.convolve(x ** 2, np.ones(240) / 240, "same")[::hop] + 1e-12)
    db = 20 * np.log10(e / e.max())
    at = lambda s: int(np.clip((s + pad / 16000) * 16000 / hop, 0, len(db) - 1))
    quiet = -38
    out = []
    for i, (a, b) in enumerate(spans):
        lo = spans[i - 1][1] if i else -pad / 16000
        hi = spans[i + 1][0] if i + 1 < len(spans) else len(x) / 16000 - pad / 16000
        ka, kb = at(a), at(b)
        gap = np.where(db[at(lo):ka + 1] < quiet)[0]                # silence before it: it starts where the sound does
        a2 = (at(lo) + gap[-1]) * hop / 16000 - pad / 16000 if len(gap) else max((a + lo) / 2, a - EARLY)
        gap = np.where(db[kb:at(hi) + 1] < quiet)[0]
        b2 = (kb + gap[0]) * hop / 16000 - pad / 16000 if len(gap) else min((b + hi) / 2, b + LATE)
        after_pause = bool(i == 0 or a2 - spans[i - 1][1] > 0.08)
        out.append([a2 + (0.040 if after_pause else 0.050), b2 + 0.025])       # calibrated: scripts/align_test.py
    for p, q in zip(out, out[1:]):
        if p[1] > q[0]:
            p[1] = q[0] = (p[1] + q[0]) / 2
    return [(round(max(0, a), 4), round(max(0, b), 4)) for a, b in out], float(np.exp(np.mean(conf))) if conf else 0.0


EARLY, LATE = 0.03, 0.06
