#!/usr/bin/env python3
"""When a path-traced shot's frames are out of date: the one rule, used by the shots' renderer (run.py) and by the video's
(render.js, which asks `stamps.py <video folder>` for {shot: stamp}).
"""
import hashlib
import json
import re
import sys
from pathlib import Path

REPO_LIGHT = sorted(p for p in (Path(__file__).resolve().parent.parent / "light").glob("*") if p.suffix in (".cpp", ".hpp", ".py"))


def uses(project, shot):
    """The files a shot is made of: its own code, the helper modules it imports (and theirs), the pictures in C++ they
    name, and the light renderer."""
    cg, seen, todo = project / "cg", {}, [f"{shot}.py"]
    while todo:
        n = todo.pop()
        f = cg / n
        if n in seen or not f.exists():
            continue
        seen[n] = src = f.read_bytes()
        text = src.decode("utf8", "replace")
        todo += [m + ".py" for m in re.findall(r"^\s*(?:from|import)\s+(\w+)", text, re.M)]
        todo += re.findall(r"[\w-]+\.cpp", text)
    light = REPO_LIGHT if any(n.endswith(".cpp") or b"Light" in t or b"aurora" in t.lower() for n, t in seen.items()) else []
    return [seen[n] for n in sorted(seen)] + [f.read_bytes() for f in light]


def stamp(project, shot):
    """What a shot's picture depends on: the files it is made of and when the words of the beats it names are spoken (not how
    they are written, nor the rest of the narration)."""
    h, beats = hashlib.sha1(), set()
    for src in uses(project, shot):
        h.update(src)
        beats |= set(re.findall(r"""\bat\(\s*['"](\w+)['"]""", src.decode("utf8", "replace")))
    try:
        for w in json.load(open(project / "data/words.json")):
            if w["beat"] not in beats:
                continue
            h.update(f"{w['beat']} {re.sub(r'[^a-z0-9]', '', w['w'].lower())} {w['t0']:.3f} {w['t1']:.3f}".encode())
    except (OSError, ValueError, KeyError, TypeError):
        w = project / "data/words.json"
        h.update(w.read_bytes() if w.exists() else b"")
    return h.hexdigest()[:16]


if __name__ == "__main__":
    P = Path(sys.argv[1]).resolve()
    print(json.dumps({f.stem: stamp(P, f.stem) for f in sorted((P / "cg").glob("*.py")) if not f.name.startswith("_")}))
