"""Start a clean project. --example explicitly copies the playable Moon test."""
import argparse
import json
import shutil
from pathlib import Path
from common import REPO


def main():
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument("slug")
    ap.add_argument("title", nargs="?")
    ap.add_argument("--into", type=Path, default=REPO / "videos")
    ap.add_argument("--example", action="store_true")
    args = ap.parse_args()
    import re
    if not re.fullmatch(r"[a-z0-9][a-z0-9-]{1,60}", args.slug):
        ap.error("use 2–61 lowercase letters, digits or hyphens, starting with a letter or digit")
    title = args.title or args.slug.replace("-", " ").title()
    dest = args.into.resolve() / args.slug
    if dest.exists():
        ap.error(f"{dest} already exists")
    output = args.slug.replace("-", "_") + "_vertical"
    if args.example:
        shutil.copytree(REPO / "templates/video", dest, ignore=shutil.ignore_patterns(
            "out", "audio", "data", "__pycache__", "*.pyc"))
        cfg = json.loads((dest / "video.json").read_text(encoding="utf-8"))
        cfg.update(title=title, output=output)
    else:
        for folder in ("docs", "media", "scenes"):
            (dest / folder).mkdir(parents=True, exist_ok=True)
        shutil.copy(REPO / "templates/creative_brief.md", dest / "docs/creative_brief.md")
        (dest / "docs/sources.md").write_text(
            "# Evidence\n\n<!-- Map spoken and visible claims to sources or reproducible derivations. -->\nTODO\n",
            encoding="utf-8")
        (dest / "docs/report_notes.md").write_text(
            "<!-- Add actual review findings, changes and limits after inspecting the render. -->\n", encoding="utf-8")
        (dest / "media/credits.json").write_text("{}\n", encoding="utf-8")
        (dest / "style.json").write_text('{\n  "name": "TODO"\n}\n', encoding="utf-8")
        (dest / "script.py").write_text('''"""One id per shot-plan row. Every take ends with seconds of quiet."""
VOICE = "af_heart"
SPEED = 1.04
LEAD_IN = 0.08
TAIL = 0.25
BEATS = [
    # {"id": "hook", "title": "Opening", "takes": [("First spoken line.", 0.25)]},
]
HIGHLIGHT = {}  # lowercase spoken word -> "k" for the caption accent
''', encoding="utf-8")
        cfg = {"title": title, "output": output, "max_seconds": 180, "lead": 0.12, "chapters": []}
    (dest / "video.json").write_text(json.dumps(cfg, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    for doc in (dest / "docs").glob("*.md"):
        src = doc.read_text(encoding="utf-8")
        if "__TITLE__" in src:
            doc.write_text(src.replace("__TITLE__", title), encoding="utf-8")
    print(f"created {dest}")
    if not args.example:
        print("Fill docs/sources.md and docs/creative_brief.md. Set a style and write script.py.")
        print("Run lockstep brief, voice and captions --draft. The Moon reference lives in templates/video/.")


if __name__ == "__main__":
    main()
