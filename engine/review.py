"""Inspect the actual cut at phone scale. No engagement score is inferred."""
import argparse
from fractions import Fraction
import json
import math
from pathlib import Path
import subprocess

import numpy as np
from PIL import Image, ImageDraw, ImageFont

from check_brief import parse_plan, read, sections
from common import load_config, need, project_dir

W, H = 216, 384
COLS = 5


def quiet(a, b, words):
    """Longest word-free stretch inside the visible cut, including neighbouring speech."""
    cursor, longest = a, 0
    for word in words:
        if word["t1"] <= a or word["t0"] >= b:
            continue
        longest = max(longest, word["t0"] - cursor)
        cursor = max(cursor, word["t1"])
    return round(max(longest, b - cursor), 3)


def frames_for(scene, marks, fps, count):
    """Use actual presentation instants on either side of a hard cut."""
    first = max(0, math.ceil(scene["t0"] * fps - 1e-7))
    last = min(count - 1, math.ceil(scene["t1"] * fps - 1e-7) - 1)
    if first > last:
        return []
    labels = {first: "in", last: "out"}
    for m in marks:
        if scene["t0"] <= m["t"] < scene["t1"]:
            i = min(last, max(first, round(m["t"] * fps)))
            labels[i] = m["label"]
    # Subdivide the largest uncovered time interval first.
    while len(labels) < COLS:
        keys = sorted(labels)
        if len(keys) < 2:
            break
        a, b = max(zip(keys, keys[1:]), key=lambda pair: pair[1] - pair[0])
        if b - a < 2:
            break
        labels[(a + b) // 2] = ""
    return sorted(labels.items())


def motion_rows(scenes, marks, fps, count):
    """Five adjacent samples, with the requested instant in the middle when possible."""
    step = max(1, round(fps * .09))
    events = [(0., "Opening")] + [(s["t0"], "Cut to " + s["id"]) for s in scenes[1:]]
    events.extend((m["t"], m["label"]) for m in marks)
    rows = []
    for t, title in sorted(events):
        centre = min(count - 1, max(0, round(t * fps)))
        if title.startswith("Cut to "):
            centre = min(count - 1, math.ceil(t * fps - 1e-7))
        # Include the exact neighbours even at 30 fps. Wider handles show
        # direction. At the ends use available frames on the other side.
        chosen = set()
        for offset in (0, -1, 1, -2*step, 2*step, -step, step, -2, 2, -3, 3, -4, 4):
            if 0 <= centre + offset < count:
                chosen.add(centre + offset)
            if len(chosen) == COLS:
                break
        samples = [(i, "target" if i == centre else "") for i in sorted(chosen)]
        rows.append({"title": title, "time": t, "samples": samples})
    return rows


def inspect_clip(path, picks, scenes, fps, cap_y):
    """Stream one decode. Compare only the visible subject band, away from captions."""
    cmd = ["ffmpeg", "-v", "error", "-i", str(path), "-an", "-vf", f"scale={W}:{H}:flags=area",
           "-pix_fmt", "rgb24", "-f", "rawvideo", "-"]
    wanted = {i for scene in picks for i, _ in scene}
    images, changes = {}, [[] for _ in scenes]
    step = max(1, round(fps / 5))
    prev = None
    k = i = 0
    with subprocess.Popen(cmd, stdout=subprocess.PIPE) as proc:
        while True:
            raw = proc.stdout.read(W * H * 3)
            if not raw:
                break
            if i in wanted:
                images[i] = Image.frombytes("RGB", (W, H), raw)
            if i % step == 0:
                now = np.frombuffer(raw, np.uint8).reshape(H, W, 3)[54:int((cap_y - 145) / 5):3, 14:182:3].astype(float)
                while k + 1 < len(scenes) and i / fps >= scenes[k + 1]["t0"]:
                    k += 1
                    prev = None
                if prev is not None:
                    changes[k].append(float(np.abs(now - prev).mean()))
                prev = now
            i += 1
    if proc.returncode or not wanted.issubset(images):
        raise SystemExit("Could not decode review samples. Rebuild this cut and check its duration.")
    return images, changes


def font(n):
    for face in ("DejaVuSans.ttf", "arial.ttf", "/System/Library/Fonts/Supplemental/Arial.ttf"):
        try:
            return ImageFont.truetype(face, n)
        except OSError:
            pass
    return ImageFont.load_default()


def draw_sheet(path, images, rows, fps, title):
    gap, header, height = 8, 64, H + 70
    bands = sum(max(1, math.ceil(len(r["samples"]) / COLS)) for r in rows)
    sheet = Image.new("RGB", (COLS * (W + gap) + gap, header + height * bands), "#101518")
    d = ImageDraw.Draw(sheet)
    small, big = font(14), font(20)
    d.text((12, 14), title, font=big, fill="#F0E7CE")
    y = header
    for r in rows:
        samples = r["samples"]
        for start in range(0, max(1, len(samples)), COLS):
            if "title" in r:
                msg = f"{r['time']:.3f}s   /   {r['title'][:100]}"
            else:
                msg = f"{r['beat']}   /   {r['length']:.2f}s   /   {r['quiet']:.2f}s longest gap   /   {r['sounds']} cues"
            d.text((10, y), msg, font=small, fill="#93DDD1")
            for j, (i, label) in enumerate(samples[start:start + COLS]):
                x = gap + j * (W + gap)
                sheet.paste(images[i], (x, y + 24))
                if label == "target":
                    d.rectangle((x-2, y+22, x+W+1, y+H+25), outline="#FFCF67", width=2)
                d.text((x, y + H + 30), f"{i / fps:.2f}  {label[:18]}", font=small, fill="#F0E7CE")
            y += height
    sheet.save(path, quality=92)


def review(root, mode):
    data, out = root / "data", root / "out"
    out.mkdir(exist_ok=True)
    tl = json.loads(need(data / "timeline.json", "run meta first").read_text(encoding="utf-8"))
    words = json.loads((data / "words.json").read_text(encoding="utf-8"))
    title = load_config(root).get("output", root.name)
    video = root / "dist" / (title + ".mp4") if mode == "final" else out / f"{mode}.mp4"
    need(video, "render the selected cut before reviewing")
    probe = subprocess.check_output(["ffprobe", "-v", "error", "-select_streams", "v:0",
                                     "-show_entries", "stream=avg_frame_rate,nb_frames", "-of", "json", str(video)])
    stream = json.loads(probe)["streams"][0]
    fps, count = float(Fraction(stream["avg_frame_rate"])), int(stream["nb_frames"])
    expected = math.ceil(tl["total"] * fps / tl["fps"] - 1e-7)
    if count != expected:
        raise SystemExit(f"Video has {count} frames. Timeline expects {expected}. Rebuild this cut.")
    fields = sections(read(root / "docs/creative_brief.md"))
    plan = {key: (action, inference) for key, action, inference in parse_plan(fields["shot plan"])} if "promise" in fields else {}
    scenes = tl["scenes"]
    marks = list(tl.get("review", []))
    if mode != "clean" and tl["caps"]:
        first = tl["caps"][0]
        marks.insert(0, {"t": (first["show0"] + first["show1"]) / 2, "label": "first phrase"})
    samples = [frames_for(s, marks, fps, count) for s in scenes]
    motion = motion_rows(scenes, tl.get("review", []), fps, count)
    images, changes = inspect_clip(video, samples + [row["samples"] for row in motion],
                                   scenes, fps, tl["style"]["captions"]["y"])
    rows = []
    for sc, picks, diffs in zip(scenes, samples, changes):
        a, b = sc["t0"], sc["t1"]
        action, inference = plan.get(sc["id"], ("", ""))
        ws = [w for w in words if w["beat"] == sc["id"]]
        notes = []
        if not picks:
            notes.append("No frame at this sampling rate. Inspect at 30 fps.")
        if ws and ws[-1]["t1"] > b:
            notes.append(f"Picture cuts {ws[-1]['t1'] - b:.2f}s before speech ends. Check the overlap.")
        if len(diffs) >= 5 and max(diffs) < 1:
            notes.append("Little change in the subject area. Intentional hold?")
        for c in tl["caps"]:
            if a <= c["t0"] < b and (c["show1"] - c["show0"] < .35 or c["width"] > 720 or c.get("size", 70) < 56):
                notes.append(f"{c['t0']:.2f}s check time, size and right edge of {c['text']!r}")
        row = dict(beat=sc["id"], start=a, length=round(b - a, 3), quiet=quiet(a, b, words),
                   sounds=sum(a <= e["t"] < b for e in tl["sfx"]), samples=picks, action=action,
                   inference=inference, notes=notes)
        rows.append(row)
        print(f"{a:6.2f}s  {sc['id']}   {action}   {inference}")
        for note in notes:
            print("          check", note)
    base = out / (mode + "-review")
    draw_sheet(base.with_suffix(".jpg"), images, rows, fps, f"{mode.upper()}    /    {title}    /    {fps:g} fps")
    strips = []
    for start in range(0, len(motion), 10):
        name = f"{mode}-motion-{1 + start // 10:02d}.jpg"
        strips.append(name)
        draw_sheet(out / name, images, motion[start:start+10], fps, f"{mode.upper()}    /    Motion around cuts and cues")
    report = dict(cut=mode, fps=fps, frames=count, beats=rows, marks=tl.get("review", []), motion_sheets=strips)
    print("Motion strips:", ", ".join(strips))
    base.with_suffix(".json").write_text(json.dumps(report, indent=2, ensure_ascii=False), encoding="utf-8")
    print(f"Open {base}.jpg and watch {video}. Samples are review prompts, not a verdict.")


if __name__ == "__main__":
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument("video")
    ap.add_argument("mode", choices=("draft", "clean", "final"), default="final", nargs="?")
    args = ap.parse_args()
    review(project_dir(args.video), args.mode)
