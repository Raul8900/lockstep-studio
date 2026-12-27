"""Shared paths and loaders for the engine scripts.

Every engine script takes the video folder (or its slug under videos/) as its
first argument. Models live outside the video folders so all videos share them.
"""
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
    return json.load(open(project / "video.json", encoding="utf-8"))


def load_module(path, name):
    spec = importlib.util.spec_from_file_location(name, path)
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    return mod


def load_script(project):
    """The video's narration script (script.py)."""
    return load_module(project / "script.py", "video_script")


def need(path, hint):
    if not Path(path).exists():
        sys.exit(f"missing {path}\n  -> {hint}")
    return Path(path)


def voice_facts(meta):
    """(who spoke, how the words were timed) for the documents, from takes.json's meta: the full voices have plain
    names (designed, ryan), Kokoro's have a prefix (af_heart)."""
    if "_" in meta["voice"]:
        return (f"Kokoro-82M neural TTS (Apache-2.0), voice `{meta['voice']}`, speed {meta['speed']:.2f}, synthesised locally",
                "phoneme durations reported by the voice model, 25 ms resolution")
    return (f"Qwen3-TTS neural TTS (Apache-2.0), voice `{meta['voice']}`, {'a voice made from a written description, ' if meta['voice'] == 'designed' else ''}the most natural of several takes kept, synthesised locally",
            "each take aligned to its own words by a speech model")


def music_facts(cfg, plan_file):
    """The engine's own music in one phrase, as it was made (data/music_plan.json for the composed score)."""
    mus = cfg.get("music", {})
    try:
        plan = json.load(open(plan_file, encoding="utf-8")) if mus.get("engine", "score") == "score" else None
    except (OSError, json.JSONDecodeError):
        plan = None
    if plan:
        return f"Original score in {plan['key']}, about {plan['bpm']:g} BPM ({plan['palette']} palette), written from the moods in video.json and played through the GeneralUser GS sample bank (FluidSynth)"
    bpm = mus.get("bpm", 100)
    return f"Original, synthesised at {bpm if isinstance(bpm, (int, float)) else 100:g} BPM ({mus.get('kit', 'synth')} kit), arranged per chapter from the moods in video.json"
