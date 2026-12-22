"""How exact the word timing of an acted voice is: align recordings whose true timing is known (Kokoro reports its own)
and print the error. Run with models/voice/bin/python: scripts/align_test.py <truth.json>, a list of
{"f": wav, "words": [...], "t": [[start, end], ...]}."""
import json, sys
from pathlib import Path
import numpy as np, soundfile as sf
sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "engine/tts"))
from align import align
E0, E1, C = [], [], []
for r in json.load(open(sys.argv[1])):
    a, sr = sf.read(r["f"])
    t, c = align(a, sr, r["words"])
    d = np.array(t) - np.array(r["t"]); E0 += list(d[:, 0]); E1 += list(d[:, 1]); C.append(c)
for n, e in (("start", np.array(E0) * 1000), ("end", np.array(E1) * 1000)):
    print(f"word {n}: bias {np.median(e):+.0f} ms, typical error {np.median(abs(e)):.0f} ms, 90% within {np.percentile(abs(e), 90):.0f} ms, worst {abs(e).max():.0f} ms ({len(e)} words)")
print(f"confidence {min(C):.2f}-{max(C):.2f}")
