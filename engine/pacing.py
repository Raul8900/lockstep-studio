"""Compare cut durations, speaking rates and silence on the picture timeline."""
import json
import sys
from pathlib import Path

HOLD = 0.6     # a silence at least this long counts as held time


def scene_starts(beats, cfg):
    """Match sceneStart() in engine.js even before rendering the timeline."""
    lead = cfg.get("lead")
    leads = {c["id"]: c.get("lead") for c in cfg.get("chapters", [])}
    times = []
    for index, beat in enumerate(beats):
        value = leads.get(beat["id"])
        if value is None:
            value = lead if lead is not None else .5
        times.append(round(beat["t0"] - value, 3) if index else 0.)
    return times


def table(beats, words, duration, default_speed=None, cfg=None):
    starts = scene_starts(beats, cfg or {})
    gaps = []
    cursor = 0
    for w in words:
        if w["t0"] - cursor >= HOLD:
            gaps.append((cursor, w["t0"]))
        cursor = max(cursor, w["t1"])
    if duration - cursor >= HOLD:
        gaps.append((cursor, duration))
    lines = [f"  {'beat':<13} {'from':>7} {'to':>7} {'length':>7} {'words':>6} {'wpm':>5} {'held':>6}  speed"]
    for k, b in enumerate(beats):
        start = starts[k]
        end = starts[k + 1] if k + 1 < len(beats) else duration
        ws = [w for w in words if w["beat"] == b["id"]]
        if not ws:
            continue
        inner = [nx["t0"] - w["t1"] for w, nx in zip(ws, ws[1:])]
        held = sum(max(0., min(end, b1) - max(start, b0)) for b0, b1 in gaps)
        speaking = (ws[-1]["t1"] - ws[0]["t0"]) - sum(g for g in inner if g >= HOLD)
        wpm = len(ws) / max(speaking, 0.1) * 60
        speed = b.get("speed", default_speed)
        lines.append(f"  {b['id']:<13} {start:7.2f} {end:7.2f} {end - start:6.1f}s {len(ws):6d} {wpm:5.0f} {held:5.1f}s"
                     + (f"  {speed:.2f}" if speed else ""))
    lines.append(f"  length = scene duration. held = share of gaps ≥ {HOLD} s. wpm = rate within the spoken beat.")
    return "\n".join(lines)


def main():
    sys.path.insert(0, str(Path(__file__).resolve().parent))
    from common import load_config, project_dir
    root = project_dir()
    try:
        takes = json.load(open(root / "data/takes.json"))
        words = json.load(open(root / "data/words.json"))
    except FileNotFoundError:
        sys.exit(f"no narration yet: lockstep voice {root.name}")
    print(table(takes["beats"], words, takes["meta"]["duration"], takes["meta"].get("speed"), load_config(root)))


if __name__ == "__main__":
    main()
