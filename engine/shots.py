"""Save short draft passages and compare two versions on a common clock."""
import argparse
from fractions import Fraction
import json
import math
from pathlib import Path
import re
import subprocess
import sys
from tempfile import TemporaryDirectory

from PIL import Image, ImageDraw

from common import ENGINE, file_digest, need, project_dir
from review import font

FPS = 30


def name(value):
    if (not re.fullmatch(r"[a-z][a-z0-9-]{0,31}", value)
            or re.fullmatch(r"aux|nul|prn|con|(?:lpt|com)\d", value)):
        raise argparse.ArgumentTypeError("Use a short lowercase name starting with a letter, e.g. close-up")
    return value


def frame(value):
    if not re.fullmatch(r"(?:\d+(?:\.\d+)?|\.\d+)s?", value):
        raise argparse.ArgumentTypeError("Give seconds, e.g. 8.4s")
    return math.floor(Fraction(value.rstrip("s")) * FPS + Fraction(1, 2))


def shoot(root, folder, args):
    data = need(root/"data/takes.json", "Record the voice first.")
    total = math.floor(json.loads(data.read_text(encoding="utf-8"))["meta"]["duration"] * FPS + .5)
    if not 0 <= args.start < args.end <= total:
        sys.exit(f"Choose a nonempty interval between 0 and {total/FPS:.3f}s.")
    subprocess.run([sys.executable, str(ENGINE/"make_captions.py"), str(root)], check=True)
    subprocess.run([sys.executable, str(ENGINE/"lint.py"), str(root), "--static"], check=True)
    node = ["node", str(ENGINE/"render.js"), str(root)]
    if not args.clean:
        subprocess.run(node + ["meta", "--tier", "draft"], check=True)
        subprocess.run([sys.executable, str(ENGINE/"audio/make_audio.py"), str(root)], check=True)
    opts = ["--fps", str(args.fps)] + (["--clean"] if args.clean else [])
    subprocess.run(node + ["shot", args.name, str(args.start), str(args.end)] + opts, check=True)
    movie = folder / (args.name + ".mp4")
    meta = dict(first=args.start, stop=args.end, fps=args.fps, clean=args.clean, sha256=file_digest(movie))
    movie.with_suffix(".json").write_text(json.dumps(meta, indent=2) + "\n", encoding="utf-8")
    print(f"Source frames {args.start} to {args.end-1}, sampling at {args.fps} fps. "
          f"Use another name to keep both versions.")


def read_shot(folder, label):
    movie = folder / (name(label) + ".mp4")
    meta = movie.with_suffix(".json")
    if not (movie.is_file() and meta.is_file()):
        sys.exit(f"No shot named {label}. Run lockstep shot first.")
    data = json.loads(meta.read_text(encoding="utf-8"))
    if file_digest(movie) != data["sha256"]:
        sys.exit(f"Movie and timing record disagree. Rebuild shot {label}.")
    return movie, data


def matching(a, b):
    for k in ("first", "stop", "fps", "clean"):
        if a[k] != b[k]:
            sys.exit("Use the same source interval, fps and --clean setting for both shots.")
    return math.ceil((a["stop"] - a["first"]) * a["fps"] / FPS)


def samples(timing, count, at):
    if not at:
        return sorted({round(i*(count-1)/4) for i in range(5)})
    if len(at) > 8 or any(not timing["first"] <= f < timing["stop"] for f in at):
        sys.exit("Pick up to eight times inside the shot, in seconds from the start of the film.")
    return sorted({min(count-1, round((f-timing["first"])*timing["fps"]/FPS)) for f in at})


def compare(folder, left, right, at):
    if left == right:
        sys.exit("Choose two distinct shot names.")
    a, timing = read_shot(folder, left)
    b, other = read_shot(folder, right)
    count = matching(timing, other)
    picks = samples(timing, count, at)
    # All generated comparison names contain underscores. Authored cuts never do.
    stem = f"{left}_vs_{right}"
    out = folder/(stem + ".mp4")
    header = Image.new("RGB", (864, 48), "#101518")
    draw = ImageDraw.Draw(header)
    for i, label in enumerate((left, right)):
        draw.text((i*432+14, 11), "AB"[i] + "   " + label, font=font(19), fill="#93DDD1")
    with TemporaryDirectory(dir=folder) as tmp:
        title = Path(tmp)/"title.png"
        header.save(title)
        result = Path(tmp)/"cut.mp4"
        subprocess.run(["ffmpeg", "-v", "error", "-i", str(a), "-i", str(b),
                        "-framerate", str(timing["fps"]), "-i", str(title),
                        "-filter_complex", "[0:v][1:v]hstack=shortest=1[p];[2:v]format=yuv420p[t];"
                        "[t][p]vstack,format=yuv420p[out]", "-map", "[out]", "-an",
                        "-frames:v", str(count), "-c:v", "libx264", "-preset", "veryfast",
                        "-crf", "17", "-movflags", "+faststart", str(result)], check=True)
        # Decode the comparison and line up both versions at the same instants.
        select = "+".join(f"eq(n\\,{i})" for i in picks)
        raw = subprocess.check_output(["ffmpeg", "-v", "error", "-i", str(result), "-an",
                                       "-vf", f"select={select},setpts=N/({timing['fps']}*TB),scale=432:408:flags=area",
                                       "-pix_fmt", "rgb24", "-f", "rawvideo", "-"])
        size = 432*408*3
        if len(raw) != size * len(picks):
            sys.exit("Unexpected frame count. Check both shots.")
        sheet = Image.new("RGB", (222*len(picks)-6, 840), "#101518")
        draw = ImageDraw.Draw(sheet)
        for j, i in enumerate(picks):
            pair = Image.frombytes("RGB", (432, 408), raw[size*j:size*(j+1)])
            sheet.paste(pair.crop((0, 0, 216, 408)), (222*j, 0))
            sheet.paste(pair.crop((216, 0, 432, 408)), (222*j, 408))
            t = timing["first"]/FPS + i/timing["fps"]
            draw.text((222*j+8, 818), f"{t:.3f} s", font=font(15), fill="#F0E7CE")
        sheet.save(out.with_suffix(".jpg"), quality=92)
        result.replace(out)
    print(f"Silent comparison, A on the left and B on the right: {out}")
    print(f"Matched frames, A above B: {out.with_suffix('.jpg')}")


def main():
    ap = argparse.ArgumentParser(description=__doc__)
    sub = ap.add_subparsers(dest="mode", required=True)
    shot = sub.add_parser("shot")
    shot.add_argument("video")
    shot.add_argument("name", type=name)
    shot.add_argument("start", type=frame)
    shot.add_argument("end", type=frame)
    shot.add_argument("--fps", type=int, choices=(10, 15, 30), default=15)
    shot.add_argument("--clean", action="store_true")
    diff = sub.add_parser("compare")
    diff.add_argument("video")
    diff.add_argument("a", type=name)
    diff.add_argument("b", type=name)
    diff.add_argument("--at", nargs="+", type=frame, metavar="SECONDS")
    args = ap.parse_args()
    root = project_dir(args.video)
    folder = root/"out/shots"
    folder.mkdir(parents=True, exist_ok=True)
    try:
        if args.mode == "shot":
            shoot(root, folder, args)
        else:
            compare(folder, args.a, args.b, args.at)
    except subprocess.CalledProcessError as exc:
        sys.exit(exc.returncode)


if __name__ == "__main__":
    main()
