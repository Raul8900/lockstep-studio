"""Render a video's path-traced shots (videos/<slug>/cg/*.py) with Blender Cycles.

  lockstep cg <video>                         every shot, final quality; frames already done are kept
  lockstep cg <video> <shot>...               only these shots
  lockstep cg <video> --tier draft            half size, few samples: for timing and movement (about 2 s a frame)
  lockstep cg <video> <shot> --still 3.2s ... single frames at final quality -> out/cg/<shot>/stills/
  lockstep cg <video> --every 6               every sixth frame (a quick look at a whole shot; the JS side shows
                                              the nearest one it has)
  lockstep cg <video> --from 4 --to 6.5       seconds of the video
  lockstep cg <video> <shot> --from 4 --to 5 --again    those seconds once more, over the frames that are there
  lockstep cg <video> --status                what is rendered, what is missing or out of date
  lockstep cg <video> --keep                  the shot file changed but its picture did not: keep the frames
  lockstep cg <video> <shot>... --shift -12   the edit moved these shots 12 frames earlier: their frames move with them
  lockstep cg <video> --check                 build each shot and its animation, render nothing

Frames go to out/cg/<shot>/<tier>/<video frame number>.jpg, with cg.json (timing, state) and anchors.json (where
each S.anchor() is on screen, frame by frame). A shot is rendered again when its file, a helper module in cg/, or
the narration's timing changed. A render cut short carries on where it stopped. A GPU is used when Cycles finds
one, at full size and more samples.
"""
import argparse
import hashlib
import importlib.util
import json
import os
import re
import subprocess
import sys
import time
from pathlib import Path

import numpy as np

HERE = Path(__file__).resolve().parent
sys.path[:0] = [str(HERE), str(HERE.parent)]
from common import project_dir  # noqa: E402

FPS = 30
#        width, height, samples, noise threshold (GPU: the second row)
# CPU "final" was chosen by eye against 810 x 1440 at 10 samples: no difference at full size, 37 % of the time
REPO_LIGHT = sorted(p for p in (Path(__file__).resolve().parent.parent / "light").glob("*") if p.suffix in (".cpp", ".hpp", ".py"))
TIERS = {"draft": (540, 960, 4, 0.1), "final": (720, 1280, 6, 0.04), "best": (1080, 1920, 24, 0.02)}
GPU_TIERS = {"draft": (540, 960, 16, 0.05), "final": (1080, 1920, 64, 0.015), "best": (1080, 1920, 192, 0.008)}


def uses(project, shot):
    """The files a shot is made of: its own code, the helper modules it imports (and theirs), the pictures in C++ they
    name, and the light renderer."""
    cg, seen, todo = project / "cg", {}, [f"{shot}.py"]
    while todo:
        n = todo.pop()
        f = cg / n
        if n in seen or not f.exists():
            continue
        seen[n] = src = f.read_bytes()
        text = src.decode("utf8", "replace")
        todo += [m + ".py" for m in re.findall(r"^\s*(?:from|import)\s+(\w+)", text, re.M)]
        todo += re.findall(r"[\w-]+\.cpp", text)
    light = REPO_LIGHT if any(n.endswith(".cpp") or b"Light" in t or b"aurora" in t.lower() for n, t in seen.items()) else []
    return [seen[n] for n in sorted(seen)] + [f.read_bytes() for f in light]


def stamp(project, shot):
    """What a shot's picture depends on: the files it is made of and when the words of the beats it names are spoken (not how
    they are written, nor the rest of the narration)."""
    h, beats = hashlib.sha1(), set()
    for src in uses(project, shot):
        h.update(src)
        beats |= set(re.findall(r"""\bat\(\s*['"](\w+)['"]""", src.decode("utf8", "replace")))
    try:
        for w in json.load(open(project / "data/words.json")):
            if w["beat"] not in beats:
                continue
            h.update(f"{w['beat']} {re.sub(r'[^a-z0-9]', '', w['w'].lower())} {w['t0']:.3f} {w['t1']:.3f}".encode())
    except (OSError, ValueError, KeyError, TypeError):
        w = project / "data/words.json"
        h.update(w.read_bytes() if w.exists() else b"")
    return h.hexdigest()[:16]


def shots_of(project):
    return [p.stem for p in sorted((project / "cg").glob("*.py")) if not p.name.startswith("_")]


def read(p):
    try:
        return json.load(open(p))
    except (OSError, ValueError):
        return {}


def write(p, o):
    tmp = p.with_suffix(f".{os.getpid()}.tmp")
    json.dump(o, open(tmp, "w"))
    os.replace(tmp, p)


def load_shot(project, shot):
    import stage
    stage._load(project)
    sys.path.insert(0, str(project / "cg"))
    spec = importlib.util.spec_from_file_location("cgshot_" + shot, project / "cg" / f"{shot}.py")
    m = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(m)
    for k in ("START", "END", "build"):
        if not hasattr(m, k):
            sys.exit(f"cg/{shot}.py needs START and END (seconds of the video) and build(S)")
    if not m.END > m.START:
        sys.exit(f"cg/{shot}.py: END ({m.END:.2f}) is not after START ({m.START:.2f})")
    return m


def device(scene):
    """'GPU' when Cycles can use one here, else 'CPU'."""
    import bpy
    if os.environ.get("LOCKSTEP_GPU") == "0":
        return "CPU"
    prefs = bpy.context.preferences.addons["cycles"].preferences
    for kind in ("OPTIX", "METAL", "HIP", "CUDA", "ONEAPI"):
        try:
            prefs.compute_device_type = kind
            prefs.refresh_devices()
        except Exception:
            continue
        gpus = [d for d in prefs.devices if d.type == kind]
        if gpus:
            for d in prefs.devices:
                d.use = d.type == kind
            return "GPU"
    prefs.compute_device_type = "NONE"
    return "CPU"


def settings(S, tier, threads=0):
    import bpy
    sc, c = S.scene, S.scene.cycles
    sc.render.engine = "CYCLES"
    c.device = device(sc)
    w, h, spp, thr = (GPU_TIERS if c.device == "GPU" else TIERS)[tier]
    if S.sharp and tier == "final":
        w, h = 1080, 1920
    r = sc.render
    r.resolution_x, r.resolution_y, r.resolution_percentage, r.fps = w, h, 100, FPS
    r.use_persistent_data = True
    r.use_motion_blur, r.motion_blur_shutter = S.shutter > 0, S.shutter
    S._spp, k = spp, S.samples_scale               # a number, or a function of t: more only while the camera is fast
    c.samples, c.use_adaptive_sampling, c.adaptive_threshold = max(1, round(spp * (1 if callable(k) else k))), True, thr
    c.use_animated_seed = False                    # a new seed each frame shimmers more after denoising (measured)
    c.use_denoising, c.denoiser = True, "OPENIMAGEDENOISE"
    c.denoising_input_passes, c.denoising_prefilter = "RGB_ALBEDO_NORMAL", "ACCURATE" if tier in ("final", "best") else "FAST"      # FAST leaves grain on soft edges
    try:
        c.denoising_quality = "HIGH" if tier == "best" else "BALANCED"
    except (AttributeError, TypeError):
        pass
    c.max_bounces, c.diffuse_bounces, c.glossy_bounces, c.transmission_bounces, c.transparent_max_bounces = 8, 3, 4, 8, 32
    if not S.sky_light:
        c.diffuse_bounces = 0
        sc.world.cycles.sampling_method = "NONE"
    c.caustics_reflective = c.caustics_refractive = False
    c.blur_glossy, c.sample_clamp_indirect, c.sample_clamp_direct = 0.6, 6.0, 0.0
    if c.device == "CPU" and tier != "best":      # each costs a CPU a fifth of the frame and is not seen at this size
        c.use_light_tree = False
        for m in bpy.data.materials:
            for nd in (m.node_tree.nodes if m.node_tree else []):
                if nd.type == "TEX_NOISE":
                    nd.inputs["Detail"].default_value = min(3, nd.inputs["Detail"].default_value)
    if threads:
        r.threads_mode, r.threads = "FIXED", threads
    sc.view_settings.view_transform = "AgX"
    for look in (f"AgX - {S.look}", S.look, "None"):
        try:
            sc.view_settings.look = look
            break
        except TypeError:
            continue
    sc.view_settings.exposure = S.exposure
    r.image_settings.file_format, r.image_settings.quality = "JPEG", 100
    r.dither_intensity = 1.0
    lens(S, w)
    return c.device, (w, h), c.samples


def lens(S, w):
    """What the glass and the film do to bright light, worked out on the light itself before it is graded: bloom (a
    soft glow), halation (red light scattered back through the film round a bright edge) and a wide streak."""
    if not (S.bloom or S.halation or S.streak or S._paint):
        return
    import warnings

    import bpy
    with warnings.catch_warnings():
        warnings.simplefilter("ignore")
        ng = bpy.data.node_groups.new("post", "CompositorNodeTree")
        new, L = ng.nodes.new, ng.links.new
        ng.interface.new_socket("Image", in_out="OUTPUT", socket_type="NodeSocketColor")
        if S._paint:                               # a picture worked out by engine/light takes the scene's place, or stands behind it
            r = S.scene.render
            im, S._put_paint = S.picture("paint", np.zeros((r.resolution_y, r.resolution_x, 3), "f4"))
            n = new("CompositorNodeImage")
            n.image = im
            src = n.outputs["Image"]
            if S._paint_under:
                r.film_transparent = True
                rl, dn = new("CompositorNodeRLayers"), new("CompositorNodeDenoise")
                L(rl.outputs["Alpha"], dn.inputs["Image"])       # Cycles cleans the colour, not the alpha: soft edges would be grainy
                hole, over = new("ShaderNodeMix"), new("ShaderNodeMix")
                hole.data_type = over.data_type = "RGBA"
                over.blend_type, over.inputs["Factor"].default_value = "ADD", 1.0
                L(dn.outputs["Image"], hole.inputs["Factor"])
                L(src, hole.inputs["A"])
                hole.inputs["B"].default_value = (0, 0, 0, 1)
                L(hole.outputs["Result"], over.inputs["A"])
                L(rl.outputs["Image"], over.inputs["B"])
                src = over.outputs["Result"]
        else:
            src = new("CompositorNodeRLayers").outputs["Image"]
        img = src

        def glare(kind, strength, size, thr, tint=None):
            g = new("CompositorNodeGlare")
            i = g.inputs
            i["Type"].default_value = kind
            i["Threshold"].default_value, i["Strength"].default_value = thr, strength
            i["Clamp"].default_value, i["Maximum"].default_value = True, 12.0
            if kind == "Bloom":
                i["Size"].default_value = size
            if kind == "Streaks":
                i["Streaks"].default_value, i["Fade"].default_value, i["Iterations"].default_value = 2, size, 4
            if tint:
                i["Tint"].default_value, i["Saturation"].default_value = (*tint, 1), 0.0
            L(src, i["Image"])
            return g
        if S.bloom:
            img = glare("Bloom", S.bloom, 0.6, 1.4).outputs["Image"]
        for on, a in ((S.halation, ("Bloom", S.halation, 0.32, 1.0, (1.0, 0.16, 0.04))), (S.streak, ("Streaks", S.streak, 0.93, 2.5, (0.45, 0.65, 1.0)))):
            if on:
                m = new("ShaderNodeMix")
                m.data_type, m.blend_type, m.inputs["Factor"].default_value = "RGBA", "ADD", 1.0
                L(img, m.inputs["A"])
                L(glare(*a).outputs["Glare"], m.inputs["B"])
                img = m.outputs["Result"]
        L(img, new("NodeGroupOutput").inputs[0])
        S.scene.compositing_node_group = ng
        S.scene.render.use_compositing = True


def prepare(project, shot, tier, threads=0):
    import stage
    m = load_shot(project, shot)
    t0 = time.time()
    S = stage.Stage(project, m.START, m.END, tier)
    S.moved = read(project / "out/cg" / shot / "cg.json").get("moved", 0) / FPS      # --shift: the hand's drift stays with the frames
    pose = m.build(S)
    f0, f1, anchors, moving = S.bake(pose)
    dev, size, spp = settings(S, tier, threads)
    return S, f0, f1, anchors, f"{shot}: {m.START:.2f}-{m.END:.2f}s, {f1 - f0 + 1} frames, {len(S.scene.objects)} objects, {moving} animated channels; built in {time.time() - t0:.1f}s; {dev} {size[0]}x{size[1]}, {spp} samples"


def render_one(S, frame, path):
    import bpy
    tmp = path.with_name(f"{path.stem}.part{os.getpid()}.jpg")
    S.scene.render.filepath = str(tmp)
    S.scene.frame_set(frame)
    S._before(frame / FPS)
    if S._paint:
        r = S.scene.render
        S._put_paint(np.nan_to_num(S._paint(frame / FPS, r.resolution_x, r.resolution_y)))
    if callable(S.samples_scale):
        S.scene.cycles.samples = max(1, round(S._spp * S.samples_scale(frame / FPS)))
    bpy.ops.render.render(write_still=True)
    from PIL import Image, ImageFilter
    with Image.open(tmp) as im:                  # enlarged once, well (Lanczos), and sharpened by as much as that softened it
        im = im.convert("RGB")
        if im.width < 1080:
            k = 1080 / im.width
            im = im.resize((1080, 1920), Image.LANCZOS).filter(ImageFilter.UnsharpMask(radius=0.9 * k, percent=70, threshold=1))
        im.save(tmp, quality=95, subsampling=0)
    os.replace(tmp, path)


def worker(project, shot, tier, frames, threads):
    os.environ["LOCKSTEP_THREADS"] = str(threads)  # for a Light: this worker's share of the machine
    S, *_ = prepare(project, shot, tier, threads)
    d = project / "out/cg" / shot / tier
    for f in frames:
        render_one(S, f, d / f"{f:05d}.jpg")
        print(f"F {f}", flush=True)


def secs(s):
    return float(str(s).rstrip("s")) if "s" in str(s) or "." in str(s) else int(s) / FPS


def main():
    ap = argparse.ArgumentParser(usage=__doc__)
    ap.add_argument("video")
    ap.add_argument("shots", nargs="*")
    ap.add_argument("--tier", default="final", choices=list(TIERS))
    ap.add_argument("--still", nargs="+")
    ap.add_argument("--every", type=int, default=1)
    ap.add_argument("--from", dest="t0", type=float)
    ap.add_argument("--to", dest="t1", type=float)
    ap.add_argument("--workers", type=int, default=0)
    ap.add_argument("--shift", type=int, metavar="FRAMES")
    for f in ("status", "keep", "check", "quiet", "again"):
        ap.add_argument("--" + f, action="store_true")
    ap.add_argument("--worker", help=argparse.SUPPRESS)
    a = ap.parse_args()
    project = project_dir(a.video)
    shots = a.shots or shots_of(project)
    unknown = [s for s in shots if not (project / "cg" / f"{s}.py").exists()]
    if unknown:
        sys.exit(f"no cg/{unknown[0]}.py in {project.name}; it has: {', '.join(shots_of(project)) or 'no path-traced shots'}")
    if a.worker:
        j = json.loads(a.worker)
        return worker(project, shots[0], a.tier, j["frames"], j["threads"])
    if not shots:
        print("no path-traced shots (cg/*.py)")
        return
    bad, broken = 0, []
    for shot in shots:
        out = project / "out/cg" / shot
        d = out / a.tier
        d.mkdir(parents=True, exist_ok=True)
        info, now = read(out / "cg.json"), stamp(project, shot)
        if a.shift:
            if not info:
                sys.exit(f"{shot} has no frames to shift")
            for t in TIERS:
                fr = sorted((out / t).glob("?????.jpg"), reverse=a.shift > 0)       # from the far end, so none lands on another
                for p in fr:
                    p.rename(p.with_name(f"{int(p.stem) + a.shift:05d}.jpg"))
            info |= {"first": info["first"] + a.shift, "last": info["last"] + a.shift, "moved": info.get("moved", 0) + a.shift, "stamps": {t: now for t in info.get("stamps", {})}}
            write(out / "cg.json", info)
            print(f"{shot}: frames moved by {a.shift}, now {info['first']}-{info['last']}")
            continue
        if a.keep:
            info["stamps"] = {t: now for t in info.get("stamps", {})}
            write(out / "cg.json", info)
            print(f"{shot}: frames kept")
            continue
        if a.status:
            for t in TIERS:
                n = len(list((out / t).glob("?????.jpg")))
                if n:
                    print(f"  {shot:<18} {t:<6} {n} of {info.get('last', 0) - info.get('first', 0) + 1} frames" + ("" if info.get("stamps", {}).get(t) == now else "   OUT OF DATE (the shot or the narration changed)"))
            continue
        if a.still:
            S, *_, line = prepare(project, shot, a.tier)
            print(line)
            (out / "stills").mkdir(exist_ok=True)
            for s in a.still:
                f = round(secs(s) * FPS)
                t = time.time()
                p = out / "stills" / f"{f:05d}_{f / FPS:.2f}s.jpg"
                render_one(S, f, p)
                print(f"  {p}  {time.time() - t:.1f}s", flush=True)
            continue
        try:
            S, f0, f1, anchors, line = prepare(project, shot, a.tier)
        except (Exception, SystemExit) as e:
            if not a.check:
                raise
            import traceback                     # --check goes on, so one run names every shot that is broken
            where = [x for x in traceback.extract_tb(e.__traceback__) if "/cg/" in x.filename]
            print(f"{shot}: FAILS" + (f" at {Path(where[-1].filename).name}:{where[-1].lineno}" if where else "") + f"  {e}", flush=True)
            broken.append(shot)
            continue
        print(line, flush=True)
        write(out / "anchors.json", {"first": f0, "names": list(S._anchors), "at": [anchors.get(f, {}) for f in range(f0, f1 + 1)]})
        if a.check:
            continue
        if info.get("stamps", {}).get(a.tier) != now:
            old = list(d.glob("*.jpg"))
            for p in old:
                p.unlink()
            if old:
                print(f"  the shot or the narration changed: {len(old)} {a.tier} frames dropped")
        write(out / "cg.json", {"first": f0, "last": f1, "start": S.start, "end": S.end, "moved": info.get("moved", 0), "stamps": {**info.get("stamps", {}), a.tier: now}})
        want = [f for f in range(f0, f1 + 1) if (f - f0) % a.every == 0 or f == f1]
        want = [f for f in want if (a.t0 is None or f >= a.t0 * FPS) and (a.t1 is None or f <= a.t1 * FPS)]
        todo = [f for f in want if a.again or not (d / f"{f:05d}.jpg").exists()]
        if not todo:
            print(f"  all {len(want)} frames are there")
            continue
        cores = os.cpu_count() or 4
        n = a.workers or (1 if S.scene.cycles.device == "GPU" or len(todo) < 8 else max(1, min(4, cores // 2)))
        n = min(n, len(todo))
        t0, done = time.time(), 0
        env = {**os.environ, "PYTHONUNBUFFERED": "1"}
        procs = [subprocess.Popen([sys.executable, __file__, str(project), shot, "--tier", a.tier, "--worker",
                                   json.dumps({"frames": todo[k::n], "threads": max(1, cores // n)})], stdout=subprocess.PIPE, stderr=subprocess.STDOUT, text=True, env=env) for k in range(n)]
        import selectors
        sel = selectors.DefaultSelector()
        for p in procs:
            sel.register(p.stdout, selectors.EVENT_READ, p)
        tail, last = {p.pid: [] for p in procs}, 0
        while sel.get_map():
            for key, _ in sel.select():
                ln = key.fileobj.readline()
                if not ln:
                    sel.unregister(key.fileobj)
                    continue
                if ln.startswith("F "):
                    done += 1
                    el = time.time() - t0
                    if not a.quiet and (el - last > 30 or done == len(todo)):
                        last = el
                        print(f"  {shot} {done}/{len(todo)} frames, {el / done:.1f} s each, {el / done * (len(todo) - done) / 60:.0f} min left", flush=True)
                else:
                    tail[key.data.pid] = (tail[key.data.pid] + [ln.rstrip()])[-12:]
        for p in procs:
            if p.wait():
                bad = 1
                print("\n".join(tail[p.pid]))
        if done < len(todo):
            print(f"  {shot}: {len(todo) - done} frames NOT rendered (run the same command again to carry on)")
            bad = 1
    sys.exit(1 if bad or broken else 0)


if __name__ == "__main__":
    main()
