"""Shared paths and loaders for the engine scripts.

Every engine script takes the video folder (or its slug under videos/) as its
first argument. Models live outside the video folders so all videos share them.
"""
import hashlib
import importlib.util
import json
import os
import sys
from pathlib import Path

REPO = Path(__file__).resolve().parent.parent
ENGINE = REPO / "engine"
MODELS = Path(os.environ.get("LOCKSTEP_MODELS", REPO / "models"))


def project_dir(arg=None):
    """Resolve a video folder from a path or a slug under videos/."""
    if arg is None:
        arg = sys.argv[1] if len(sys.argv) > 1 else None
    if not arg:
        sys.exit("usage: " + Path(sys.argv[0]).name + " <video-dir or slug> ...")
    for cand in (Path(arg), REPO / "videos" / arg):
        if (cand / "video.json").exists():
            return cand.resolve()
    sys.exit(f"no video project at '{arg}' (expected a folder containing video.json)")


def load_config(project):
    return json.loads((project / "video.json").read_text(encoding="utf-8-sig"))


def load_module(path, name):
    spec = importlib.util.spec_from_file_location(name, path)
    mod = importlib.util.module_from_spec(spec)
    # Agents often rewrite a same-size line twice inside one filesystem tick.
    # Loading source directly avoids accepting stale timestamp-based bytecode.
    exec(compile(Path(path).read_bytes(), str(path), "exec"), mod.__dict__)
    return mod


def load_script(project):
    """The video's narration script (script.py)."""
    return load_module(project / "script.py", "video_script")


def voice_signature(script):
    """Detect changes lost by plain-text comparison, including IPA and pause markers.

    Record script defaults separately from the effective CLI voice/speed overrides.
    """
    fields = {k: getattr(script, k, default) for k, default in [
        ("BEATS", []), ("HIGHLIGHT", {}), ("VOICE", "af_heart"),
        ("SPEED", 1.15), ("LEAD_IN", .30), ("TAIL", 2.6)]}
    return hashlib.sha256(json.dumps(fields, sort_keys=True).encode("utf-8")).hexdigest()


def need(path, hint):
    if not Path(path).exists():
        sys.exit(f"missing {path}\n  -> {hint}")
    return Path(path)


def file_digest(path):
    """Portable SHA-256 for large media, including Python 3.10."""
    digest = hashlib.sha256()
    with path.open("rb") as stream:
        for block in iter(lambda: stream.read(1024 * 1024), b""):
            digest.update(block)
    return digest.hexdigest()


def measured_inputs(root, movie):
    """Only files used in the comparison. Editing review notes is safe."""
    return {p.relative_to(root).as_posix(): file_digest(p)
            for p in [movie, root / "data/timeline.json", root / "audio/narration_24k.wav"]
            if p.is_file() and p.is_relative_to(root)}


def require_current(root, validation):
    for name, digest in validation.get("measured_inputs", {}).items():
        path = (root / name).resolve()
        if not path.is_relative_to(root) or not path.is_file() or file_digest(path) != digest:
            sys.exit(f"Validation is stale ({name}). Rebuild or revalidate the finished film.")
