"""The Handoff (contract C): the agent's videos/<slug>/handoff.json completed from the engine's own files
(ffprobe, data/validation.json, data/words.json, subtitles, contact sheet, credits, sources), with at
most 8 keyframes and the thumbnail candidates, validated and snapshotted (copied, never linked) to
$AIRTIME_DATA_DIR/artifacts/<job_id>/rev-<n>/."""

import json
import re
import shutil
import subprocess
from pathlib import Path

from jsonschema import Draft202012Validator
from referencing import Registry, Resource

from .util import clip, read_json, write_json

MAX_KEYFRAMES = 8
KEYFRAME_SIZE = (540, 960)
COMPONENT_KINDS = {"custom", "engine", "media", "transition", "overlay", "three"}
# Small text files of the project copied into the snapshot for the critic and the dashboard.
PROJECT_FILES = ("video.json", "style.json", "script.py", "components.js", "caption_phrases.json",
                 "storyboard.py", "media/credits.json")
PROJECT_DIRS = ("docs", "scenes", "data")


class HandoffError(Exception):
    pass


class Schemas:
    """The contracts' JSON Schemas (the schemas win over any prose)."""

    def __init__(self, contracts_dir: Path):
        self.docs: dict[str, dict] = {}
        resources = []
        for p in sorted(Path(contracts_dir).glob("*.schema.json")):
            doc = json.loads(p.read_text(encoding="utf-8"))
            self.docs[p.name.removesuffix(".schema.json")] = doc
            resources.append((doc.get("$id") or p.name, Resource.from_contents(doc)))
        if "handoff" not in self.docs:
            raise HandoffError(f"no contracts in {contracts_dir} (set AIRTIME_CONTRACTS_DIR)")
        self.registry = Registry().with_resources(resources)

    def errors(self, name: str, instance, ref: str | None = None) -> list[str]:
        schema = self.docs[name] if not ref else {"$ref": f"{self.docs[name]['$id']}#/$defs/{ref}"}
        v = Draft202012Validator(schema, registry=self.registry)
        errs = sorted(v.iter_errors(instance), key=lambda e: [str(x) for x in e.absolute_path])
        return [f"{'/'.join(map(str, e.absolute_path)) or '(root)'}: {clip(e.message, 300)}" for e in errs[:20]]


# --- media facts ---------------------------------------------------------------------------------
def probe(mp4: Path) -> dict:
    out = subprocess.run(["ffprobe", "-v", "error", "-print_format", "json", "-show_format", "-show_streams",
                          str(mp4)], capture_output=True, check=True, timeout=120).stdout
    d = json.loads(out)
    v = next((s for s in d.get("streams", []) if s.get("codec_type") == "video"), None)
    if not v:
        raise HandoffError(f"{mp4.name} has no video stream")
    num, _, den = str(v.get("avg_frame_rate") or v.get("r_frame_rate") or "0/1").partition("/")
    fps = float(num) / float(den or 1) if float(den or 1) else 0.0
    duration = float(d.get("format", {}).get("duration") or v.get("duration") or 0)
    return {"duration_s": round(duration, 3), "width": int(v["width"]), "height": int(v["height"]),
            "fps": round(fps, 3), "size_mb": round(mp4.stat().st_size / 1e6, 2)}


def grab(mp4: Path, t: float, out: Path, size: tuple[int, int] | None = None) -> Path:
    out.parent.mkdir(parents=True, exist_ok=True)
    cmd = ["ffmpeg", "-v", "error", "-y", "-ss", f"{max(t, 0):.3f}", "-i", str(mp4), "-frames:v", "1", "-q:v", "3"]
    if size:
        cmd += ["-vf", f"scale={size[0]}:{size[1]}"]
    subprocess.run([*cmd, str(out)], capture_output=True, check=True, timeout=120)
    if not out.exists():
        raise HandoffError(f"no frame at {t:.2f} s")
    return out


def qa_from_validation(v: dict | None, max_seconds: float = 180) -> dict:
    """The QA summary and the engine's hard requirements (engine/summary.py) from data/validation.json."""
    if not v:
        return {"passed": False, "summary": {}, "issues": ["no data/validation.json: the engine's QA did not run"]}
    f, vid, a, lo = (v.get(k) or {} for k in ("file", "video", "audio", "loudness"))
    sync = (v.get("sync") or {}).get("narration_lag_ms_in_mp4")
    asr = v.get("final_mix_asr") or {}
    caps = v.get("captions") or {}
    summary = {"loudness_lufs": lo.get("integrated_lufs"), "true_peak_dbtp": lo.get("true_peak_dbtp"),
               "sync_ms": sync, "wer_percent": asr.get("wer_percent"),
               "freeze_segments": len(v.get("freeze_segments") or []),
               "black_segments": len(v.get("black_segments") or []),
               "decode_errors": v.get("decode_errors"), "lint_warnings": None}
    checks = [
        ("1080 x 1920", vid.get("width") is None or (vid.get("width"), vid.get("height")) == (1080, 1920)),
        ("30 fps", vid.get("fps") is None or round(float(vid["fps"])) == 30),
        ("H.264 + AAC", vid.get("codec") in (None, "h264") and a.get("codec") in (None, "aac")),
        ("streamable (faststart)", f.get("faststart") is not False),
        (f"length <= {max_seconds:.0f} s", f.get("duration_s") is None or f["duration_s"] <= max_seconds),
        ("decodes cleanly", not v.get("decode_errors")),
        ("no black frames", not v.get("black_segments")),
        ("audio/picture sync within 20 ms", sync is None or abs(sync) <= 20),
        ("loudness -14 LUFS +/- 1", lo.get("integrated_lufs") is None or abs(lo["integrated_lufs"] + 14) <= 1),
        ("true peak <= -1 dBTP", lo.get("true_peak_dbtp") is None or lo["true_peak_dbtp"] <= -1),
        ("captions inside the safe width", not caps.get("x_extent")
         or (caps["x_extent"][0] >= 60 and caps["x_extent"][1] <= 1020)),
        ("encode fidelity (SSIM >= 0.98)", not (v.get("encode_fidelity") or {}).get("ssim_all")
         or v["encode_fidelity"]["ssim_all"] >= 0.98),
        ("voice intelligible in the mix", "wer_percent" not in asr or asr["wer_percent"] < 3.0
         or asr.get("errors", 99) <= 2),
    ]
    failed = [name for name, ok in checks if not ok]
    return {"passed": not failed, "summary": summary, "issues": [f"QA failed: {n}" for n in failed]}


# --- project facts -------------------------------------------------------------------------------
def script_lines(words: list[dict]) -> list[dict]:
    lines: list[dict] = []
    key = object()
    for w in words or []:
        if not isinstance(w, dict) or "t0" not in w:
            continue
        k = (w.get("beat"), w.get("take"))
        if k != key:
            lines.append({"id": f"l{len(lines) + 1}", "beat": w.get("beat"), "words": [], "start_s": w["t0"]})
            key = k
        lines[-1]["words"].append(str(w.get("w", "")))
        lines[-1]["end_s"] = w.get("t1", w["t0"])
    return [{"id": ln["id"], "beat": ln["beat"], "text": " ".join(ln["words"]).strip(),
             "start_s": round(float(ln["start_s"]), 3), "end_s": round(float(ln["end_s"]), 3)} for ln in lines]


def beats_from(takes: dict | None, lines: list[dict], summaries: dict[str, str]) -> list[dict]:
    beats = []
    for b in (takes or {}).get("beats") or []:
        if isinstance(b, dict) and b.get("id") and "t0" in b:
            beats.append({"id": b["id"], "start_s": round(float(b["t0"]), 3),
                          "end_s": round(float(b.get("t1", b["t0"])), 3),
                          "summary": summaries.get(b["id"]) or b.get("title") or ""})
    if not beats:
        for ln in lines:
            if ln["beat"] and (not beats or beats[-1]["id"] != ln["beat"]):
                beats.append({"id": ln["beat"], "start_s": ln["start_s"], "end_s": ln["end_s"],
                              "summary": summaries.get(ln["beat"], "")})
            elif beats:
                beats[-1]["end_s"] = ln["end_s"]
    return beats


def credits_facts(credits: dict | None) -> tuple[list[dict], dict]:
    media, music = [], {"track": None, "credit": None}
    for key, e in (credits or {}).items():
        if not isinstance(e, dict):
            continue
        title, author, licence = e.get("title") or key, e.get("author"), e.get("licence") or "unknown"
        if e.get("kind") == "music" and not music["track"]:
            page = e.get("page") or e.get("download")
            music = {"track": title,
                     "credit": f"“{title}” by {author or 'unknown'}, {licence}" + (f", {page}" if page else "")}
        else:
            media.append({"file": f"media/{e.get('file') or key}", "title": title, "licence": licence,
                          "author": author, "source_url": e.get("page") or e.get("download")})
    return media, music


def credits_text(md: str | None) -> str | None:
    """The credit lines the licences require (docs/credits.md, lines marked *credit required*)."""
    lines = []
    for ln in (md or "").splitlines():
        m = re.match(r"\s*[-*]\s+(?:\*\*[^*]+\*\*:\s*)?(.+?)\s*—\s*\*credit required\*\s*$", ln)
        if m:
            lines.append(m.group(1))
    return "\n".join(lines) or None


_URL = re.compile(r"https?://[^\s|)>\]]+")


def sources_from_md(md: str | None) -> list[dict]:
    out = []
    for ln in (md or "").splitlines():
        s = ln.strip()
        if s.startswith("|"):
            cells = [c.strip() for c in s.strip("|").split("|")]
            if len(cells) < 2 or set(cells[0]) <= set("-: ") or cells[0].lower() == "claim":
                continue
            urls = _URL.findall(" ".join(cells[1:]))
            claim = cells[0]
        elif s.startswith(("-", "*")):
            urls = _URL.findall(s)
            claim = _URL.sub("", s.lstrip("-* ")).strip(" —-:;,")
        else:
            continue
        if urls and claim:
            out.append({"claim": clip(claim, 500), "url": urls[0].rstrip(".,;")})
    return out


def style_facts(vdir: Path, slug: str) -> dict | None:
    st = read_json(vdir / "style.json")
    if not isinstance(st, dict):
        return None
    tl_fonts = ((read_json(vdir / "data/timeline.json") or {}).get("style") or {}).get("fonts") or {}
    fonts = list(dict.fromkeys(tl_fonts.values() if isinstance(tl_fonts, dict) else tl_fonts))
    palette = {k: v for k, v in (st.get("palette") or {}).items() if isinstance(v, str)}
    return {"name": st.get("name"), "palette": palette, "fonts": [str(f) for f in fonts],
            "path": f"videos/{slug}/style.json"}


def components_facts(agent: list | None, vdir: Path, slug: str, media: list[dict]) -> list[dict]:
    out = []
    for c in agent or []:
        if isinstance(c, dict) and c.get("name"):
            out.append({"name": str(c["name"]),
                        "kind": c.get("kind") if c.get("kind") in COMPONENT_KINDS else "custom",
                        "source": str(c["source"]) if c.get("source") else None,
                        "used_in": [str(u) for u in c.get("used_in") or [] if u]})
    if out:
        return out
    js = vdir / "components.js"
    if js.exists():
        text = js.read_text(encoding="utf-8", errors="replace")
        for name in dict.fromkeys(re.findall(r"^(?:export\s+)?(?:function|class)\s+([A-Za-z_$][\w$]*)", text, re.M)):
            out.append({"name": name, "kind": "custom", "source": f"videos/{slug}/components.js", "used_in": []})
    out += [{"name": Path(m["file"]).stem, "kind": "media", "source": m["file"], "used_in": []} for m in media]
    return out


# --- the handoff ---------------------------------------------------------------------------------
def _pick(seq: list, n: int) -> list:
    if len(seq) <= n:
        return list(seq)
    return [seq[round(i * (len(seq) - 1) / (n - 1))] for i in range(n)]


def build_handoff(*, job_id: str, revision: int, slug: str, worktree: Path, brief: dict, engine: dict,
                  started_at: float, out_dir: Path, build_seconds: float | None) -> dict:
    """Complete, snapshot and return the handoff (not yet validated)."""
    vdir = worktree / "videos" / slug
    if not vdir.is_dir():
        raise HandoffError(f"videos/{slug}/ does not exist: the session did not start the project")
    vj = read_json(vdir / "video.json", {}) or {}
    output = vj.get("output") or slug
    mp4 = vdir / "dist" / f"{output}.mp4"
    if not mp4.exists():
        cands = sorted((p for p in (vdir / "dist").glob("*.mp4") if not p.stem.endswith("_phone")),
                       key=lambda p: p.stat().st_mtime)
        if not cands:
            raise HandoffError(f"no MP4 in videos/{slug}/dist/: the video was not built")
        mp4 = cands[-1]
    phone = mp4.with_name(f"{mp4.stem}_phone.mp4")
    agent_file = vdir / "handoff.json"
    agent = read_json(agent_file) if agent_file.exists() and agent_file.stat().st_mtime >= started_at else None
    agent = agent if isinstance(agent, dict) else {}
    notes = [agent["notes"]] if isinstance(agent.get("notes"), str) and agent["notes"].strip() else []
    if not agent:
        notes.append("The session did not write handoff.json for this revision; Airtime filled it from the "
                      "engine's files.")
    fresh = mp4.stat().st_mtime >= started_at

    if out_dir.exists():
        shutil.rmtree(out_dir)
    out_dir.mkdir(parents=True)

    def keep(src: Path, name: str) -> str | None:
        if not src.is_file():
            return None
        dst = out_dir / name
        dst.parent.mkdir(parents=True, exist_ok=True)
        shutil.copy2(src, dst)
        return str(dst)

    video_path = keep(mp4, "video.mp4")
    phone_path = keep(phone, "video_phone.mp4")
    if not phone_path:
        notes.append("No phone copy (bin/lockstep share did not run).")
    facts = probe(Path(video_path))
    vpath = vdir / "data/validation.json"
    # QA counts only when it ran on this cut: `bin/lockstep build` validates after assembling the MP4
    validated = vpath.exists() and vpath.stat().st_mtime >= max(started_at, mp4.stat().st_mtime)
    validation_raw = read_json(vpath)
    validation_path = keep(vdir / "data/validation.json", "validation.json")
    words_path = keep(vdir / "data/words.json", "words.json")
    srt_path = keep(vdir / "dist/subtitles.srt", "subtitles.srt")
    sheet_path = keep(vdir / "dist/contact_sheet.jpg", "contact_sheet.jpg")
    for name in PROJECT_FILES:
        keep(vdir / name, f"project/{name}")
    for d in PROJECT_DIRS:
        for p in sorted((vdir / d).rglob("*")) if (vdir / d).is_dir() else []:
            if p.is_file() and p.stat().st_size < 2_000_000:
                keep(p, f"project/{p.relative_to(vdir)}")

    # script, beats
    lines = script_lines(read_json(vdir / "data/words.json", []) or [])
    summaries = {b["id"]: str(b.get("summary") or "") for b in agent.get("beats") or []
                 if isinstance(b, dict) and b.get("id")}
    beats = beats_from(read_json(vdir / "data/takes.json"), lines, summaries)
    title = str((agent.get("script") or {}).get("title") or vj.get("title") or brief.get("topic") or slug)

    # QA: the engine's numbers, the engine's hard requirements, plus what the agent knows is wrong
    qa = qa_from_validation(validation_raw if isinstance(validation_raw, dict) else None,
                            float(vj.get("max_seconds") or 180))
    agent_qa = agent.get("qa") if isinstance(agent.get("qa"), dict) else {}
    lint = (agent_qa.get("summary") or {}).get("lint_warnings") if isinstance(agent_qa.get("summary"), dict) else None
    qa["summary"]["lint_warnings"] = lint if isinstance(lint, int) else None
    qa["issues"] = qa["issues"] + [str(i) for i in agent_qa.get("issues") or [] if i]
    if not fresh:
        qa["issues"].append(f"The video was not rebuilt in revision {revision}.")
    elif vpath.exists() and not validated:
        qa["passed"] = False
        qa["issues"].append("data/validation.json is older than this cut: QA did not run on it.")

    # frames: keyframes at the beats (or evenly), thumbnail candidates where the agent pointed
    dur = facts["duration_s"]
    times = [round((b["start_s"] + b["end_s"]) / 2, 1) for b in beats if b["end_s"] > b["start_s"]]
    if len(times) < 3:
        times = [round((i + 0.5) * dur / MAX_KEYFRAMES, 1) for i in range(MAX_KEYFRAMES)]
    times = [min(t, max(dur - 0.1, 0)) for t in _pick(times, MAX_KEYFRAMES)]
    keyframes = [{"t": t, "path": str(grab(Path(video_path), t, out_dir / f"keyframes/{t:06.1f}.jpg", KEYFRAME_SIZE))}
                 for t in dict.fromkeys(times)]
    pk = agent.get("publish_kit") if isinstance(agent.get("publish_kit"), dict) else {}
    wanted = [c for c in pk.get("thumbnail_candidates") or [] if isinstance(c, dict)
              and isinstance(c.get("t"), int | float)][:5]
    if not wanted:
        wanted = [{"t": round(dur * f, 1), "why": f"frame at {round(dur * f, 1)} s"} for f in (0.25, 0.5, 0.75)]
    thumbs = []
    for i, c in enumerate(wanted, 1):
        t = min(max(float(c["t"]), 0), max(dur - 0.1, 0))
        path = grab(Path(video_path), t, out_dir / f"thumbs/t{i:02d}.jpg")
        thumbs.append({"path": str(path), "t": round(t, 2), "why": clip(str(c.get("why") or ""), 300) or None})

    # credits, sources, style, components
    credits = read_json(vdir / "media/credits.json", {}) or {}
    media, music = credits_facts(credits if isinstance(credits, dict) else {})
    credits_md = (vdir / "docs/credits.md").read_text(encoding="utf-8") if (vdir / "docs/credits.md").exists() else None
    sources_md = (vdir / "docs/sources.md").read_text(encoding="utf-8") if (vdir / "docs/sources.md").exists() else None
    sources = sources_from_md(sources_md)

    titles = [clip(str(t).strip(), 100) for t in (pk.get("title_options") or brief.get("title_options") or [title])
              if str(t).strip()][:5] or [clip(title, 100)]
    kw = brief.get("keywords") or {}
    tags = [str(t)[:100] for t in (pk.get("tags") or [*(kw.get("primary") or []), *(kw.get("secondary") or [])]) if t]
    hashtags = ["#" + re.sub(r"\s+", "", str(h).lstrip("#")) for h in pk.get("hashtags") or [] if str(h).strip("# ")]
    if not hashtags and brief.get("format") == "short":
        hashtags = ["#shorts"]
    credit_lines = credits_text(credits_md) or pk.get("credits_text")
    description = str(pk.get("description") or "").strip() or "\n\n".join(
        x for x in (brief.get("angle"), "Sources:\n" + "\n".join(s["url"] for s in sources[:8]) if sources else None,
                    credit_lines) if x)
    chapters = [{"t": float(c["t"]), "title": str(c["title"])} for c in pk.get("chapters") or []
                if isinstance(c, dict) and isinstance(c.get("t"), int | float) and c.get("title")]
    decisions = [{"question": str(d["question"]), "choice": str(d["choice"]),
                  "alternatives": [str(a) for a in d.get("alternatives") or []]}
                 for d in agent.get("decisions") or [] if isinstance(d, dict) and d.get("question") and d.get("choice")]

    status = "completed" if agent.get("status", "completed") == "completed" and qa["passed"] and fresh else "unfinished"
    handoff = {
        "schema_version": "1", "job_id": job_id, "revision": revision, "slug": slug, "status": status,
        "video": {"path": video_path, "phone_path": phone_path, **facts},
        "script": {"title": title, "text": " ".join(ln["text"] for ln in lines), "lines": lines,
                   "words_path": words_path},
        "beats": beats,
        "components": components_facts(agent.get("components"), vdir, slug, media),
        "style": style_facts(vdir, slug),
        "media": media, "music": music, "sources": sources,
        "qa": {"passed": qa["passed"], "validation_path": validation_path, "summary": qa["summary"],
               "issues": qa["issues"]},
        "frames": {"contact_sheet": sheet_path, "keyframes": keyframes},
        "captions": {"srt": srt_path, "language": brief.get("language") or "en"},
        "publish_kit": {
            "title_options": titles, "description": clip(description, 5000) or title, "tags": tags,
            "hashtags": hashtags, "category": pk.get("category") or "Education",
            "language": pk.get("language") or brief.get("language") or "en", "made_for_kids": False,
            "altered_content": bool(pk.get("altered_content", False)), "thumbnail_candidates": thumbs,
            "chapters": chapters, "credits_text": credit_lines,
            "pinned_comment": str(pk["pinned_comment"]) if pk.get("pinned_comment") else None},
        "decisions": decisions,
        "engine": {**engine, "build_seconds": round(build_seconds, 1) if build_seconds is not None else None},
        "notes": "\n".join(notes) or None,
    }
    write_json(out_dir / "handoff.json", handoff)
    return handoff
