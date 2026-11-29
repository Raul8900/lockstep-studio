"""A run's input files, copied into its empty temp dir.

Images become JPEGs: at most one contact sheet (a file named *contact* or *sheet*, fitted in
1568 px, the model's useful maximum) and at most 8 other images (keyframes, thumbnail candidates)
fitted in 540×960. Text files (subtitles, JSON) are copied and also inlined in the prompt. Every
image is attached to the first message, so roles see them without spending a tool turn.
"""

import base64
import shutil
from dataclasses import dataclass, field
from pathlib import Path

from PIL import Image

IMAGE_EXT = {".jpg", ".jpeg", ".png", ".webp", ".bmp", ".gif"}
TEXT_EXT = {".srt", ".vtt", ".txt", ".md", ".json", ".csv", ".yaml", ".yml"}
FRAME_BOX = (540, 960)
SHEET_BOX = (1568, 1568)
MAX_FRAMES = 8
MAX_TEXT_CHARS = 60_000


@dataclass
class Prepared:
    images: list[tuple[str, str]] = field(default_factory=list)  # (name in workdir, original)
    texts: list[tuple[str, str, str]] = field(default_factory=list)  # (name, original, content)
    others: list[tuple[str, str]] = field(default_factory=list)  # (name, original)
    left_out: list[str] = field(default_factory=list)

    def names(self) -> dict[str, str]:
        """Every way the model may refer to a file (copied or original name) → original path."""
        out = {}
        for name, orig, *_ in self.images + self.texts + self.others:
            out[name] = orig
            out[Path(orig).name] = orig
            out[orig] = orig
        return out


def _sample(items: list, k: int) -> list:
    if len(items) <= k:
        return items
    step = (len(items) - 1) / (k - 1)
    return [items[round(i * step)] for i in range(k)]


def is_sheet(path: str) -> bool:
    name = Path(path).name.lower()
    return "contact" in name or "sheet" in name


def prepare(files: list[str], workdir: Path) -> Prepared:
    out = Prepared()
    used: set[str] = set()

    def unique(name: str) -> str:
        stem, suffix, n = Path(name).stem, Path(name).suffix, 2
        while name in used:
            name, n = f"{stem}-{n}{suffix}", n + 1
        used.add(name)
        return name

    images = [f for f in files if Path(f).suffix.lower() in IMAGE_EXT]
    sheets = [f for f in images if is_sheet(f)][:1]
    frames = [f for f in images if f not in sheets]
    keep = _sample(frames, MAX_FRAMES)
    out.left_out = [Path(f).name for f in images if f not in sheets and f not in keep]
    for f in sheets + keep:
        name = unique(Path(f).stem + ".jpg")
        with Image.open(f) as im:
            im = im.convert("RGB")
            im.thumbnail(SHEET_BOX if f in sheets else FRAME_BOX, Image.Resampling.LANCZOS)
            im.save(workdir / name, "JPEG", quality=85)
        out.images.append((name, f))
    for f in files:
        if Path(f).suffix.lower() in IMAGE_EXT:
            continue
        name = unique(Path(f).name)
        shutil.copyfile(f, workdir / name)
        if Path(f).suffix.lower() in TEXT_EXT:
            text = Path(f).read_text("utf-8", errors="replace")
            if len(text) > MAX_TEXT_CHARS:
                text = text[:MAX_TEXT_CHARS] + "\n[… truncated]"
            out.texts.append((name, f, text))
        else:
            out.others.append((name, f))
    return out


def image_block(path: Path) -> dict:
    data = base64.b64encode(path.read_bytes()).decode("ascii")
    return {"type": "image", "source": {"type": "base64", "media_type": "image/jpeg", "data": data}}
