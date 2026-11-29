"""A fake `claude -p --output-format stream-json` for AIRTIME_FAKE=1 and the tests.

It reads the bridge's prompt on stdin, prints the stream-json a real engine session prints (init, text,
tool calls in the skill's order, the result with usage) and writes what the engine would write in
videos/<slug>/: the brief, sources, credits, script, word timings, scenes, a real small 1080×1920 MP4
with ffmpeg, its phone copy, subtitles, a contact sheet, data/validation.json and handoff.json.

  AIRTIME_FAKE_SCENARIO    ok (default) | rate_limit_once | auth_fail_once | no_video
  AIRTIME_FAKE_STEP_DELAY  seconds between steps (default 0.25)
  AIRTIME_FAKE_VIDEO_S     video length (default 4)
"""

import json
import os
import re
import subprocess
import sys
import time
import uuid
from pathlib import Path

DELAY = float(os.environ.get("AIRTIME_FAKE_STEP_DELAY", "0.25"))
SCENARIO = os.environ.get("AIRTIME_FAKE_SCENARIO", "ok")
LENGTH = float(os.environ.get("AIRTIME_FAKE_VIDEO_S", "4"))
MODEL = "claude-opus-5-5"


class Session:
    def __init__(self, session_id: str):
        self.sid, self.n, self.turns = session_id, 0, 0
        self.usage = {"input_tokens": 0, "output_tokens": 0, "cache_read_input_tokens": 0,
                      "cache_creation_input_tokens": 0}

    def out(self, msg: dict) -> None:
        print(json.dumps({**msg, "session_id": self.sid}), flush=True)

    def assistant(self, *content: dict, error: str | None = None) -> None:
        self.n += 1
        self.turns += 1
        u = {"input_tokens": 900 + 37 * self.n, "output_tokens": 180 + 11 * self.n,
             "cache_read_input_tokens": 12000 + 400 * self.n, "cache_creation_input_tokens": 300}
        for k in self.usage:
            self.usage[k] += u[k]
        msg = {"type": "assistant", "parent_tool_use_id": None,
               "message": {"id": f"msg_fake_{self.sid[:8]}_{self.n}", "type": "message", "role": "assistant",
                           "model": MODEL, "content": list(content), "usage": u}}
        if error:
            msg["error"] = error
        self.out(msg)

    def say(self, text: str) -> None:
        self.assistant({"type": "text", "text": text})

    def tool(self, name: str, inp: dict, result: str = "ok", do=None) -> None:
        tid = f"toolu_fake_{uuid.uuid4().hex[:12]}"
        self.assistant({"type": "tool_use", "id": tid, "name": name, "input": inp})
        if do:
            do()
        time.sleep(DELAY)
        self.out({"type": "user", "message": {"role": "user", "content": [
            {"type": "tool_result", "tool_use_id": tid, "content": result}]}})

    def result(self, text: str, is_error: bool = False, started: float = 0.0) -> None:
        self.out({"type": "result", "subtype": "success", "is_error": is_error,
                  "duration_ms": int((time.time() - started) * 1000), "duration_api_ms": 900 * self.turns,
                  "num_turns": self.turns, "result": text, "total_cost_usd": 0, "usage": self.usage,
                  "permission_denials": []})


def ffmpeg(*args: str) -> None:
    subprocess.run(["ffmpeg", "-v", "error", "-y", *args], check=True, capture_output=True)


def write(path: Path, text: str) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(text, encoding="utf-8")


def wjson(path: Path, data) -> None:
    write(path, json.dumps(data, indent=1, ensure_ascii=False) + "\n")


class Project:
    def __init__(self, root: Path, slug: str, brief: dict):
        self.v, self.slug, self.brief = root / "videos" / slug, slug, brief
        self.title = (brief.get("title_options") or [brief.get("topic") or "A fake video"])[0]
        self.output = slug.replace("-", "_") + "_vertical"
        hook = (brief.get("hook_options") or [f"Here is something odd about {brief.get('topic', 'this')}."])[0]
        self.beats = [("hook", "The hook", hook),
                      ("idea", "The idea", "Watch what happens when the light finally arrives."),
                      ("payoff", "The payoff", "And that is why tomorrow already started.")]

    def new(self) -> None:
        wjson(self.v / "video.json", {"title": self.title, "output": self.output, "max_seconds": 90,
                                       "music": {"track": "lightless-dawn", "start": 0},
                                       "chapters": [{"id": b[0]} for b in self.beats]})
        wjson(self.v / "media/credits.json", {
            "pale-blue-dot": {"file": "pale-blue-dot.jpg", "kind": "photo", "source": "nasa", "title": "Pale Blue Dot",
                              "author": "NASA/JPL-Caltech", "licence": "Public domain",
                              "page": "https://photojournal.jpl.nasa.gov/catalog/PIA00452",
                              "credit_required": False},
            "lightless-dawn": {"file": "lightless-dawn.mp3", "kind": "music", "source": "incompetech",
                               "title": "Lightless Dawn", "author": "Kevin MacLeod", "licence": "CC BY 4.0",
                               "licence_url": "https://creativecommons.org/licenses/by/4.0/",
                               "page": "https://incompetech.com/music/royalty-free/", "credit_required": True}})

    def docs(self) -> None:
        write(self.v / "docs/sources.md", "# Sources\n\n| Claim | Source |\n|---|---|\n"
              f"| {self.brief.get('topic', 'The topic')} | NASA — https://science.nasa.gov/mission/voyager/ |\n")
        write(self.v / "docs/creative_brief.md", f"# Creative brief — {self.title}\n\n## Story\n"
              + "\n".join(f"- {b[0]}: {b[2]}" for b in self.beats) + "\n\n## Pacing\nBrisk setup; the payoff held.\n")

    def style(self) -> None:
        wjson(self.v / "style.json", {"name": "fake-night", "about": "A fake dark look.",
                                       "palette": {"subject": "#E8EEF7", "accent": "#FFB547", "data": "#9CC7FF",
                                                   "alert": "#FF5A4F", "good": "#7CE0A0"},
                                       "captions": {"key": "#FFB547", "size": 72}})

    def script(self) -> None:
        body = ",\n".join(f'    {{"id": "{b[0]}", "title": "{b[1]}", "takes": [({b[2]!r}, 0.3)]}}' for b in self.beats)
        write(self.v / "script.py", f'"""Narration for “{self.title}”."""\n\nVOICE = "af_heart"\nSPEED = 1.1\n\n'
              f"BEATS = [\n{body},\n]\n")

    def voice(self) -> None:
        words, beats, t = [], [], 0.25
        per = (LENGTH - 0.6) / sum(len(b[2].split()) for b in self.beats)
        for bid, title, text in self.beats:
            t0 = t
            for w in text.split():
                words.append({"w": w, "t0": round(t, 3), "t1": round(t + per * 0.8, 3), "beat": bid, "take": 0,
                              "cls": None})
                t += per
            beats.append({"id": bid, "title": title, "t0": round(t0, 3), "t1": round(t - per * 0.2, 3), "speed": 1.1})
        wjson(self.v / "data/words.json", words)
        wjson(self.v / "data/takes.json", {"meta": {"voice": "af_heart", "speed": 1.1, "duration": LENGTH,
                                                    "word_count": len(words)}, "beats": beats})

    def scenes(self, revision: int) -> None:
        write(self.v / "components.js", "export function LightPulse(ctx, t) {\n  // a pulse leaving Earth\n}\n\n"
              "export function ShrinkingEarth(ctx, t) {\n  // Earth shrinking to a dot\n}\n")
        for i, b in enumerate(self.beats, 1):
            write(self.v / f"scenes/s{i:02d}_{b[0]}.js",
                  f"// {b[1]} (revision {revision})\nexport default function scene(ctx) {{}}\n")

    def build(self, revision: int) -> None:
        dist = self.v / "dist"
        dist.mkdir(parents=True, exist_ok=True)
        mp4 = dist / f"{self.output}.mp4"
        ffmpeg("-f", "lavfi", "-i", f"testsrc2=size=1080x1920:rate=30:duration={LENGTH}",
               "-f", "lavfi", "-i", f"sine=frequency={440 + 110 * revision}:sample_rate=48000:duration={LENGTH}",
               "-vf", f"hue=h={70 * revision}", "-c:v", "libx264", "-preset", "ultrafast", "-crf", "30",
               "-pix_fmt", "yuv420p", "-c:a", "aac", "-b:a", "96k", "-shortest", "-movflags", "+faststart", str(mp4))
        ffmpeg("-i", str(mp4), "-vf", "fps=1,scale=270:480,tile=4x1", "-frames:v", "1", "-q:v", "4",
               str(dist / "contact_sheet.jpg"))
        words = json.loads((self.v / "data/words.json").read_text())
        srt, i = [], 0
        for k in range(0, len(words), 3):
            chunk = words[k:k + 3]
            i += 1
            srt.append(f"{i}\n{_ts(chunk[0]['t0'])} --> {_ts(chunk[-1]['t1'])}\n{' '.join(w['w'] for w in chunk)}\n")
        write(dist / "subtitles.srt", "\n".join(srt))
        wjson(self.v / "data/timeline.json", {"total": int(LENGTH * 30), "dur": LENGTH, "fps": 30, "width": 1080,
                                              "height": 1920, "style": {"name": "fake-night",
                                                                        "fonts": {"disp": "Poppins", "ui": "Inter"}}})
        size = mp4.stat().st_size
        wjson(self.v / "data/validation.json", {
            "file": {"path": f"dist/{mp4.name}", "size_mb": round(size / 1e6, 2), "container": "QuickTime / MOV",
                     "duration_s": LENGTH, "faststart": True},
            "video": {"codec": "h264", "profile": "High", "width": 1080, "height": 1920, "aspect": "9:16",
                      "pix_fmt": "yuv420p", "fps": 30.0, "frames": int(LENGTH * 30)},
            "audio": {"codec": "aac", "profile": "LC", "sample_rate": 48000, "channels": 1, "duration_s": LENGTH},
            "decode_errors": 0, "black_segments": [], "freeze_segments": [],
            "encode_fidelity": {"ssim_all": 0.991, "psnr_avg_db": 48.2},
            "loudness": {"integrated_lufs": -14.1, "range_lu": 2.0, "true_peak_dbtp": -1.6},
            "sync": {"narration_lag_ms_in_mp4": 0, "method": "fake"},
            "final_mix_asr": {"wer_percent": 0.0, "errors": 0, "words": len(words), "diffs": []},
            "captions": {"phrases": i, "two_line": 0, "max_width_px": 780, "x_extent": [150, 930],
                         "y_extent": [1185, 1345], "min_on_screen_s": 0.5, "max_words": 3}})
        write(self.v / "docs/credits.md", "# Media credits\n\nPaste the lines marked *credit required* into the "
              "video's description.\n\n- **pale-blue-dot**: “Pale Blue Dot” by NASA/JPL-Caltech, "
              "Public domain, https://photojournal.jpl.nasa.gov/catalog/PIA00452\n- **lightless-dawn**: “Lightless "
              "Dawn” by Kevin MacLeod, CC BY 4.0 (https://creativecommons.org/licenses/by/4.0/), "
              "https://incompetech.com/music/royalty-free/ — *credit required*\n")

    def share(self) -> None:
        dist = self.v / "dist"
        ffmpeg("-i", str(dist / f"{self.output}.mp4"), "-vf", "scale=540:960", "-c:v", "libx264", "-preset",
               "ultrafast", "-crf", "34", "-c:a", "copy", "-movflags", "+faststart",
               str(dist / f"{self.output}_phone.mp4"))

    def handoff(self, revision: int, decisions: list[dict]) -> None:
        wjson(self.v / "handoff.json", {
            "schema_version": "1", "slug": self.slug, "revision": revision, "status": "completed",
            "script": {"title": self.title},
            "beats": [{"id": b[0], "summary": b[1]} for b in self.beats],
            "components": [{"name": "LightPulse", "kind": "custom", "source": f"videos/{self.slug}/components.js",
                            "used_in": ["hook", "idea"]},
                           {"name": "ShrinkingEarth", "kind": "three", "source": f"videos/{self.slug}/components.js",
                            "used_in": ["payoff"]},
                           {"name": "pale-blue-dot", "kind": "media", "source": "media/pale-blue-dot.jpg",
                            "used_in": ["payoff"]}],
            "publish_kit": {"title_options": [self.title], "description": f"{self.title}. A fake engine cut.",
                            "tags": list((self.brief.get("keywords") or {}).get("primary") or ["fake"]),
                            "hashtags": ["#shorts", "#space"], "category": "Science & Technology",
                            "language": self.brief.get("language", "en"), "altered_content": False,
                            "thumbnail_candidates": [{"t": round(LENGTH * 0.3, 1), "why": "the pulse leaving Earth"},
                                                     {"t": round(LENGTH * 0.8, 1), "why": "Earth as a dot"}],
                            "chapters": [], "pinned_comment": "What would you say if it took a day to arrive?"},
            "decisions": decisions,
            "qa": {"issues": []},
            "notes": f"fake engine session, revision {revision}"})


def _ts(t: float) -> str:
    ms = int(round(t * 1000))
    return f"{ms // 3600000:02d}:{ms // 60000 % 60:02d}:{ms // 1000 % 60:02d},{ms % 1000:03d}"


def main(argv: list[str]) -> int:
    if "--version" in argv or "-v" in argv:
        print("2.1.332 (Claude Code, fake)")
        return 0
    # The bridge must run Claude Code headless with the subscription: print mode, stream-json, never --bare.
    for flag in ("-p", "--verbose", "--session-id", "--append-system-prompt"):
        if flag not in argv:
            print(f"fake claude: missing {flag}", file=sys.stderr)
            return 2
    if "--bare" in argv or argv[argv.index("--output-format") + 1] != "stream-json":
        print("fake claude: --bare or a non stream-json output was requested", file=sys.stderr)
        return 2
    if os.environ.get("ANTHROPIC_API_KEY") or os.environ.get("CLAUDECODE"):
        print("fake claude: the parent's API key or Claude session leaked into the child", file=sys.stderr)
        return 2
    sid = argv[argv.index("--session-id") + 1]
    prompt = sys.stdin.read()
    started = time.time()
    root = Path.cwd()
    s = Session(sid)
    s.out({"type": "system", "subtype": "init", "cwd": str(root), "model": MODEL, "permissionMode": "acceptEdits",
           "tools": ["Bash", "Read", "Write", "Edit", "Glob", "Grep", "WebSearch", "WebFetch", "Skill"],
           "skills": ["explainer-video"], "apiKeySource": "none"})
    m = re.search(r"Job (\S+), revision (\d+)", prompt)
    slug_m = re.search(r"Use the slug `([a-z0-9-]+)`", prompt) or re.search(r"videos/([a-z0-9][a-z0-9-]*)/", prompt)
    if not m or not slug_m:
        s.say("I could not find the job in the prompt.")
        s.result("no job in the prompt", is_error=True, started=started)
        return 1
    revision, slug = int(m.group(2)), slug_m.group(1)
    brief = json.loads((root / ".airtime/brief.json").read_text()) if (root / ".airtime/brief.json").exists() else {}
    p = Project(root, slug, brief)
    marker = root / ".airtime" / f"fake-{SCENARIO}-rev{revision}"

    if SCENARIO == "auth_fail_once" and not marker.exists():
        marker.parent.mkdir(exist_ok=True)
        marker.touch()
        s.assistant({"type": "text", "text": "Invalid API key · Please run /login"}, error="authentication_failed")
        s.result("Invalid API key · Please run /login", is_error=True, started=started)
        return 1

    if revision == 0:
        s.say("Reading the brief and the explainer-video skill; the owner is away, so I'll decide and record choices.")
        s.tool("Skill", {"skill": "explainer-video"}, "loaded")
        if not (p.v / "video.json").exists():
            s.tool("Bash", {"command": f'bin/lockstep new {slug} "{p.title}"'}, f"created videos/{slug}", p.new)
        s.tool("WebSearch", {"query": brief.get("topic", slug)}, "3 results")
        s.tool("Write", {"file_path": str(p.v / "docs/sources.md")}, "written", p.docs)
        s.tool("Write", {"file_path": str(p.v / "docs/creative_brief.md")}, "written")
        s.tool("Bash", {"command": f"bin/lockstep brief {slug}"}, "brief: ok")
        if SCENARIO == "rate_limit_once" and not marker.exists():
            marker.parent.mkdir(exist_ok=True)
            marker.touch()
            text = f"Claude AI usage limit reached|{int(time.time()) + 3600}"
            s.assistant({"type": "text", "text": text}, error="rate_limit")
            s.result(text, is_error=True, started=started)
            return 1
        s.tool("Bash", {"command": f'bin/lockstep find {slug} photo "pale blue dot"'}, "12 candidates")
        s.tool("Bash", {"command": f"bin/lockstep take {slug} last 1 --as pale-blue-dot"}, "taken")
        s.tool("Write", {"file_path": str(p.v / "style.json")}, "written", p.style)
        s.tool("Write", {"file_path": str(p.v / "script.py")}, "written", p.script)
        if SCENARIO == "no_video":
            s.say("I stopped before recording the voice.")
            s.result("Not finished: stopped before the voice.", started=started)
            return 0
        s.tool("Bash", {"command": f"bin/lockstep voice {slug} && bin/lockstep words {slug}"}, "recorded", p.voice)
        s.tool("Write", {"file_path": str(p.v / "components.js")}, "written", lambda: p.scenes(0))
        s.tool("Bash", {"command": f"bin/lockstep lint {slug}"}, "0 errors, 0 warnings")
        s.tool("Bash", {"command": f"bin/lockstep build {slug}", "timeout": 600000}, "verdict: PASS",
               lambda: p.build(0))
        s.tool("Bash", {"command": f"bin/lockstep share {slug}"}, "phone copy", p.share)
        s.tool("Write", {"file_path": str(p.v / "handoff.json")}, "written", lambda: p.handoff(0, [
            {"question": "Which photograph for the payoff?", "choice": "Pale Blue Dot (NASA, 1990)",
             "alternatives": ["Earthrise (1968)"]}]))
        s.say("Finished: the video passed every QA check.")
        s.result("Finished: the video passed every QA check.", started=started)
        return 0

    s.say(f"Applying the review notes for revision {revision}.")
    s.tool("Read", {"file_path": str(p.v / "handoff.json")}, "read")
    s.tool("Edit", {"file_path": str(p.v / "scenes/s01_hook.js")}, "edited", lambda: p.scenes(revision))
    s.tool("Bash", {"command": f"bin/lockstep render {slug} && bin/lockstep assemble {slug} && "
                               f"bin/lockstep validate {slug}"}, "verdict: PASS", lambda: p.build(revision))
    s.tool("Bash", {"command": f"bin/lockstep share {slug}"}, "phone copy", p.share)
    s.tool("Write", {"file_path": str(p.v / "handoff.json")}, "written", lambda: p.handoff(revision, [
        {"question": f"How to apply round {revision}'s first note?", "choice": "Opened on the motion",
         "alternatives": ["kept the title card shorter"]}]))
    s.say(f"Finished revision {revision}.")
    s.result(f"Finished revision {revision}.", started=started)
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
