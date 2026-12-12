"""Measure the jack's motion in the actual decoded film, in screen pixels."""
from pathlib import Path
import json
import subprocess
import numpy as np

root = Path(__file__).resolve().parent
timeline = json.loads((root/"data/timeline.json").read_text(encoding="utf-8"))
fps = timeline["fps"]
times = {item["label"]: item["t"] for item in timeline["review"]}
start = round(times["Clamped"]*fps)
end = round(times["Extended"]*fps)
reset = round(times["Reset"]*fps)
movie = root/"dist/five_feet.mp4"
width, height = 1080, 292
cmd = ["ffmpeg","-v","error","-ss",str(start/fps),"-i",str(movie),"-an",
       "-frames:v",str(reset-start+1),"-vf",f"crop={width}:{height}:0:780,format=rgb24","-f","rawvideo","-"]


def locate(a, colour, x0):
    """Track the leading vertical edge. The shoe centre contains dark bolts and a moving highlight."""
    r, g, b = a[:,x0:].transpose(2,0,1)
    mask = ((r > 135) & (g < 126) & (b < 100)) if colour == "red" else ((r > 220) & (g > 209) & (b > 181))
    xs = np.flatnonzero(mask.mean(axis=0) > .74)
    if len(xs) < 8:
        raise RuntimeError(f"{colour} marker lost")
    return float(xs[0] + x0)


load, clamp = [], []
with subprocess.Popen(cmd, stdout=subprocess.PIPE) as proc:
    for frame in range(start, reset+1):
        chunk = proc.stdout.read(width*height*3)
        pixels = np.frombuffer(chunk, dtype=np.uint8).reshape(height,width,3)
        # White stripe on the support. Sample the band shared by the open and closed shoe.
        load.append(locate(pixels[20:72], "white",635))
        clamp.append(locate(pixels[224:238,:520], "red",0))
if proc.returncode:
    raise RuntimeError("Video decode failed")

a, b = np.array(load), np.array(clamp)
k = end-start
result = dict(frames=len(load), start_frame=start, extended_frame=end, reset_frame=reset,
              support_travel_px=a[k]-a[0], shoe_travel_px=b[-1]-b[k],
              max_shoe_drift_during_push_px=np.ptp(b[:k+1]),
              max_support_drift_during_reset_px=np.ptp(a[k:]))
print(json.dumps(result,indent=2))
assert abs(result["support_travel_px"] - 254) <= 2
assert abs(result["shoe_travel_px"] - 254) <= 2
assert result["max_shoe_drift_during_push_px"] <= 2
assert result["max_support_drift_during_reset_px"] <= 2
assert min(np.diff(a)) >= -2 and min(np.diff(b)) >= -2
(root/"docs/motion_check.json").write_text(json.dumps(result,indent=2)+"\n", encoding="utf-8")
