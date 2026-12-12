"""Check both interiors and the connecting gray in every relevant decoded frame."""
from pathlib import Path
import json
import subprocess
import numpy as np

ROOT = Path(__file__).resolve().parent
movie = ROOT / "dist" / "moonpress_vertical.mp4"
timeline = json.loads((ROOT / "data/timeline.json").read_text(encoding="utf-8"))
fps = timeline["fps"]
# Center strip passes through the axes of both circles. Stay well inside antialiased edges.
width, height = 496, 64
p = subprocess.run(
    ["ffmpeg", "-loglevel", "error", "-i", str(movie), "-an", "-vf",
     f"crop={width}:{height}:292:694,format=rgb24", "-f", "rawvideo", "-"],
    stdout=subprocess.PIPE, check=True
)
frames = np.frombuffer(p.stdout, dtype=np.uint8).reshape(-1,height,width,3)
assert len(frames) == timeline["total"]
left = frames[:, :, :64]
right = frames[:, :, -64:]
centers = np.array([left.mean((1,2)), right.mean((1,2))])
medians = np.array([np.median(roi, axis=(1,2)) for roi in [left,right]])
# The neutral background is fully exposed between the start of "away" + 0.60 and the next beat.
words = json.loads((ROOT / "data/words.json").read_text(encoding="utf-8"))
opening = next(w["t0"] for w in words if w["w"].lower().startswith("away")) + .6
closing = next(s["t0"] for s in timeline["scenes"] if s["id"]=="cause")
joined = frames[int(np.ceil(opening*fps)):int(np.ceil(closing*fps))]
assert len(joined) > 0
evidence = {
 "movie": movie.name,
 "frames": len(frames),
 "regions_xywh": [[292,694,64,64], [724,694,64,64]],
 "intended_rgb": [148,148,148],
 "first_decoded_medians_rgb": medians[:,0].tolist(),
 "all_centers_rgb_min": np.minimum(left.min((0,1,2)), right.min((0,1,2))).tolist(),
 "all_centers_rgb_max": np.maximum(left.max((0,1,2)), right.max((0,1,2))).tolist(),
 "max_difference_between_channel_means": round(float(np.abs(centers[0]-centers[1]).max()),5),
 "max_difference_between_channel_medians": int(np.abs(medians[0]-medians[1]).max()),
 "match_frames_to_one_code_value": int((np.abs(medians[0]-medians[1]).max(axis=-1)<=1).sum()),
 "joined_seconds": [round(opening,3), round(closing,3)],
 "joined_crop_xywh": [292,694,width,height],
 "joined_frames":len(joined),
 "joined_rgb_min":joined.min(axis=(0,1,2)).tolist(),
 "joined_rgb_max":joined.max(axis=(0,1,2)).tolist(),
 "joined_median_rgb": np.median(joined,axis=(0,1,2)).tolist(),
}
print(json.dumps(evidence,indent=2))
(ROOT / "docs/gray_check.json").write_text(json.dumps(evidence,indent=2)+"\n",encoding="utf-8")
assert evidence["max_difference_between_channel_means"] < 1.5
assert evidence["max_difference_between_channel_medians"] <= 1
assert int(joined.max()) - int(joined.min()) <= 2, "joining strip is uneven"
assert abs(float(np.median(joined)) - 148) <= 2, "source gray changed"
