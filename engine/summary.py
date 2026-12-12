"""Print the verdict for a finished build from data/validation.json.

  python3 engine/summary.py <video-dir>

Exit status 0 only if every hard requirement passes. Items marked "check" need a human
(or the agent) to look at the named output; they do not fail the build by themselves.
"""
import json
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from common import load_config, need, project_dir, require_current  # noqa: E402

ROOT = project_dir()
CFG = load_config(ROOT)
V = json.load(open(need(ROOT / "data/validation.json", "run: lockstep validate <video>")))
require_current(ROOT, V)
TL = json.load(open(ROOT / "data/timeline.json"))
MAX_S = float(CFG.get("max_seconds", 180))
f, v, a, lo = V["file"], V["video"], V["audio"], V["loudness"]
rows, failed = [], 0


def row(name, ok, detail):
    global failed
    if ok is False:
        failed += 1
    rows.append(("PASS" if ok is True else "FAIL" if ok is False else "check", name, detail))


row("1080 x 1920, 9:16", v["width"] == 1080 and v["height"] == 1920, f"{v['width']} x {v['height']}")
row("30 fps, all frames present", v["fps"] == 30 and v["frames"] == TL["total"], f"{v['fps']:.0f} fps, {v['frames']} of {TL['total']} frames")
row("H.264 + AAC in MP4", v["codec"] == "h264" and a["codec"] == "aac", f"{v['codec']} {v['profile']} / {a['codec']} {a['sample_rate']} Hz")
if "color" in v:
    row("BT.709 tags and range", True if v["color"] == "bt709/bt709/bt709 tv" else None, v["color"])
delta = V["sync"].get("stream_end_delta_ms")
if delta is not None:
    row("audio and video end together", abs(delta) <= 20, f"audio minus video {delta:+g} ms")
row("streamable (index first)", bool(f.get("faststart")), "faststart" if f.get("faststart") else "moov atom is at the end")
row(f"length <= {MAX_S:.0f} s", f["duration_s"] <= MAX_S, f"{f['duration_s']:.2f} s")
row("decodes cleanly", V["decode_errors"] == 0, f"{V['decode_errors']} errors")
row("no black frames", not V["black_segments"], f"{len(V['black_segments'])} segments " + str(V["black_segments"][:4] if V["black_segments"] else ""))
lag = V["sync"]["narration_lag_ms_in_mp4"]
row("audio/picture sync", abs(lag) <= 20, f"{lag:+d} ms")
row("loudness -14 LUFS +/- 1", abs(lo["integrated_lufs"] + 14) <= 1.0, f"{lo['integrated_lufs']} LUFS")
row("true peak <= -1 dBTP", lo["true_peak_dbtp"] <= -1.0, f"{lo['true_peak_dbtp']} dBTP")
caps = V.get("captions")
if caps:
    row("captions inside safe width", caps["x_extent"][0] >= 60 and caps["x_extent"][1] <= 1020, f"x {caps['x_extent']}, widest {caps['max_width_px']} px")
    row("caption phone margins", None if caps["x_extent"][1] > 900 or caps["y_extent"][1] > 1470 or caps.get("min_size_px", 70) < 56 else True,
        f"right edge {caps['x_extent'][1]}, bottom {caps['y_extent'][1]}, smallest {caps.get('min_size_px', '?')} px")
    row("caption duration and length", None if caps["min_on_screen_s"] < 0.35 or caps["max_words"] > 5 else True,
        f"shortest on screen {caps['min_on_screen_s']} s, longest {caps['max_words']} words")
else:
    row("caption layout measured", False, "No caption data in the timeline")
fid = V.get("encode_fidelity") or {}
if fid.get("ssim_all") is not None:
    row("encode fidelity", fid["ssim_all"] >= 0.98, f"SSIM {fid['ssim_all']:.4f}")
else:
    row("encode fidelity", None, "not measured")
asr = V.get("final_mix_asr", {})
if "wer_percent" in asr:
    # under 3 % passes; in a very short script one misheard word is already 3 %, so 1-2 differences are flagged to listen to, not failed
    verdict = True if asr["wer_percent"] < 3.0 else None if asr["errors"] <= 2 else False
    row("speech recognition in the mix", verdict, f"{asr['wer_percent']} % word error ({asr['errors']} of {asr['words']})" + (f"  {asr['diffs']}" if asr.get("diffs") else ""))
else:
    row("speech recognition in the mix", None, "not measured: " + str(asr.get("skipped") or asr.get("error") or "unavailable")[:90])
for key, label in [("mix_only", "listen for masking"), ("both", "pronunciation or spelling")]:
    cases = V.get("speech_review", {}).get(key)
    if cases:
        row(label, None, ", ".join(cases[:4]))
fz = V.get("freeze_segments", [])
row("continuous motion", None if fz else True, "no holds" if not fz else f"{len(fz)} static holds: " + ", ".join(f"{s:.1f}-{e:.1f}s" for s, e in fz[:8]))

print()
print(f"  {Path(f['path']).name}   {f['duration_s']:.2f} s   {f['size_mb']} MB   {v['bitrate_mbps']} Mbps")
for st, name, detail in rows:
    print(f"  {st:<5} {name:<30} {detail}")
print()
if failed:
    print(f"  {failed} requirement(s) FAILED — this is not a finished video yet.")
else:
    notes = sum(1 for r in rows if r[0] == "check")
    print("  all hard requirements pass" + (f"; {notes} item(s) to look at above." if notes else "."))
    print(f"  next: watch the MP4 and check {ROOT.name}/out/final-review.jpg and the mobile previews before calling it done.")
sys.exit(1 if failed else 0)
