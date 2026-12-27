"""stage.py: what a path-traced shot is built with (videos/<slug>/cg/<shot>.py).

A shot file is plain Python run inside Blender's own module (bpy) by engine/blender/run.py:

    from stage import *
    START, END = at('hook', 'right') - 0.25, at('wrong', 'push')      # seconds of the narration

    def build(S):
        S.rig('studio', center=(0, 0, 1), size=4)
        pin = S.cyl(0.2, 1.4, mat=S.mat('brass'), bevel=0.03)
        S.anchor('pin', pin, (0, 0, 0.7))                              # a point overlays can be pinned to
        S.camera([(START, dict(eye=(3, -9, 4), to=(0, 0, 1), lens=60)), (END, dict(eye=(1, -7, 3)))])
        def pose(t):                                                   # pure function of t, like the JS scenes
            pin.location.z = 1 + 0.8 * tw(t, at('hook', 'pins'), at('hook', 'pins') + 0.5, E.outBack)
        return pose

Same helpers as the JS side (at, tw, prog, lerp, clamp, pulse, win, E.*, rng), same clock: Blender's frame
number is the video's frame number. pose(t) is sampled twice per frame and written as animation curves, so
motion blur is the real movement. No random module, no time: use rng(seed).

Axes: x right, y away from the camera, z up. Any unit; `size` in rig() says how big the subject is, and the
textures, lights and dust scale with it.
"""
import json
import math
import re
from pathlib import Path

import bpy                              # first: it provides bmesh and mathutils
import bmesh
import numpy as np
from mathutils import Euler, Matrix, Quaternion, Vector

from fields import Fields, Nodes, fib, noise3  # noqa: E402,F401
from light.light import Light, camera as light_camera  # noqa: E402,F401

FPS, OUT_W, OUT_H = 30, 1080, 1920
TAU = math.tau
pi = math.pi
VERSION = 1

# ------------------------------------------------------------------ the narration clock
_WORDS, _PROJECT = [], None


def _load(project):
    global _WORDS, _PROJECT
    _PROJECT = Path(project)
    f = _PROJECT / "data/words.json"
    _WORDS = json.load(open(f, encoding="utf-8")) if f.exists() else []


def _clean(w):                          # cleanWord() in engine/anim/js/engine.js
    return re.sub(r"^[^a-z0-9]+|[^a-z0-9]+$", "", w.lower())


def at(beat, word, nth=1, edge="t0"):
    """The second a word is spoken: the same call, with the same answer, as at() in a scene file."""
    n = 0
    for w in _WORDS:
        if w["beat"] == beat and _clean(w["w"]) == word:
            n += 1
            if n == nth:
                return w[edge]
    raise SystemExit(f"cue not found: {beat}/{word}#{nth} (lockstep words <video> {beat} prints the words)")


# ------------------------------------------------------------------ maths, matching engine/anim/js/core.js
clamp = lambda x, a=0.0, b=1.0: a if x < a else b if x > b else x
lerp = lambda a, b, t: a + (b - a) * t
prog = lambda t, a, b: (1.0 if t >= b else 0.0) if b == a else clamp((t - a) / (b - a))


class E:
    lin = staticmethod(lambda t: t)
    in2 = staticmethod(lambda t: t * t)
    out2 = staticmethod(lambda t: 1 - (1 - t) ** 2)
    io2 = staticmethod(lambda t: 2 * t * t if t < 0.5 else 1 - (-2 * t + 2) ** 2 / 2)
    in3 = staticmethod(lambda t: t ** 3)
    out3 = staticmethod(lambda t: 1 - (1 - t) ** 3)
    io3 = staticmethod(lambda t: 4 * t ** 3 if t < 0.5 else 1 - (-2 * t + 2) ** 3 / 2)
    out4 = staticmethod(lambda t: 1 - (1 - t) ** 4)
    out5 = staticmethod(lambda t: 1 - (1 - t) ** 5)
    io5 = staticmethod(lambda t: 16 * t ** 5 if t < 0.5 else 1 - (-2 * t + 2) ** 5 / 2)
    inExpo = staticmethod(lambda t: 0 if t == 0 else 2 ** (10 * t - 10))
    outExpo = staticmethod(lambda t: 1 if t == 1 else 1 - 2 ** (-10 * t))
    outBack = staticmethod(lambda t: 1 + 2.70158 * (t - 1) ** 3 + 1.70158 * (t - 1) ** 2)
    outBackSoft = staticmethod(lambda t: 1 + 2.05 * (t - 1) ** 3 + 1.05 * (t - 1) ** 2)
    outElastic = staticmethod(lambda t: t if t in (0, 1) else 2 ** (-10 * t) * math.sin((t * 10 - 0.75) * (TAU / 3)) + 1)
    ioSine = staticmethod(lambda t: -(math.cos(pi * t) - 1) / 2)


tw = lambda t, a, b, e=E.io3: e(prog(t, a, b))
win = lambda t, a, b, fi=0.25, fo=0.25: clamp((t - a) / fi) * clamp((b - t) / fo)


def pulse(t, c, attack=0.08, decay=0.5):
    return 0.0 if t < c - attack else (t - c + attack) / attack if t < c else math.exp(-(t - c) / (decay / 3))


def settle(t, t0, amp=1.0, freq=9.0, decay=0.18):
    """A dying ring after a hit at t0 (a plate struck, a pin landing): add it to a position or an angle."""
    return 0.0 if t < t0 else amp * math.exp(-(t - t0) / decay) * math.sin(TAU * freq * (t - t0))


def rng(seed):
    r = np.random.RandomState(seed)
    return lambda a=0.0, b=1.0: a + (b - a) * float(r.random_sample())


def _rgb(c):
    """'#rrggbb' (sRGB) or an (r, g, b) already linear -> linear rgb."""
    if isinstance(c, str):
        v = [int(c.lstrip("#")[i:i + 2], 16) / 255 for i in (0, 2, 4)]
        return tuple(x / 12.92 if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4 for x in v)
    return tuple(c)


# name: base colour, metallic, roughness, extra Principled inputs
METALS = {
    "brass": ("#e3b566", 0.20), "gold": ("#ffcf6b", 0.16), "copper": ("#e89a78", 0.22), "bronze": ("#a9764a", 0.30),
    "steel": ("#c9ccd2", 0.24), "chrome": ("#eceef2", 0.05), "aluminium": ("#dfe1e4", 0.32), "nickel": ("#d8cfbf", 0.18),
    "iron": ("#6c6a69", 0.48), "gunmetal": ("#3c3f45", 0.34),
}
SOLIDS = {
    "plastic": ("#d8d8da", 0.32, {}), "rubber": ("#15161a", 0.78, {}), "ceramic": ("#f1efe9", 0.12, {"Coat Weight": 0.6}),
    "paint": ("#c23b2c", 0.35, {"Coat Weight": 0.8, "Coat Roughness": 0.06}), "matte": ("#8d9097", 0.85, {}),
    "paper": ("#ece5d6", 0.9, {}), "velvet": ("#4a1622", 0.9, {"Sheen Weight": 1.0, "Sheen Roughness": 0.35}),
    "bone": ("#e6dcc4", 0.45, {"Subsurface Weight": 0.25}), "wax": ("#efe2bd", 0.38, {"Subsurface Weight": 0.6}),
    "leaf": ("#4d8a35", 0.45, {"Subsurface Weight": 0.15}), "flesh": ("#c98a72", 0.42, {"Subsurface Weight": 0.5}),
}


class Stage(Fields):
    def __init__(self, project, start, end, tier):
        bpy.ops.wm.read_factory_settings(use_empty=True)
        import addon_utils
        addon_utils.enable("cycles", default_set=True)
        self.project, self.start, self.end, self.tier = Path(project), start, end, tier
        self.scene = bpy.context.scene
        self.col = self.scene.collection
        self.size, self.center = 4.0, Vector((0, 0, 0))
        self._mats, self._poses, self._tracked, self._anchors, self._shakes = {}, [], [], {}, []
        self._cam_keys, self._hand, self.cam = None, 0.0, None
        self.moved = 0.0                             # seconds an edit moved this shot after it was rendered (cg --shift)
        self.exposure, self.look, self.bloom = 0.0, "Medium High Contrast", 0.22
        self.halation, self.streak = 0.0, 0.0        # film's red glow round a bright edge; a wide lens streak
        self.samples_scale = 1.0
        self.sharp = False                           # True: rendered at the full 1080 x 1920, not enlarged to it
        self.sky_light = True                      # False: surroundings are seen and mirrored but light nothing by themselves
        self._hooks, self._haze, self._env = [], None, None
        self._paint, self._paint_under = None, False
        self.shutter = 0.5
        w = bpy.data.worlds.new("world")
        self.scene.world = w
        _nodes(w)
        self.background("#0a0c11", 1.0)

    # -------------------------------------------------------------- objects
    def _obj(self, data, name, loc=(0, 0, 0), rot=(0, 0, 0), mat=None, parent=None):
        o = bpy.data.objects.new(name, data)
        self.col.objects.link(o)
        o.location, o.rotation_euler = loc, rot
        if mat is not None:
            o.data.materials.append(mat)
        if parent is not None:
            o.parent = parent
        return o

    def _mesh(self, bm, name, bevel=0.0, smooth=35, segs=4, **k):
        me = bpy.data.meshes.new(name)
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
        bm.to_mesh(me)
        bm.free()
        o = self._obj(me, name, **k)
        self.finish(o, bevel, smooth, segs)
        return o

    def finish(self, o, bevel=0.0, smooth=35, segs=4):
        """Round the hard edges (bevel, in scene units) and shade the curved faces smooth. Nothing real has a
        perfectly sharp edge: the thin highlight along a bevel is most of what makes metal look like metal."""
        if smooth:
            for p in o.data.polygons:
                p.use_smooth = True
            o.data.set_sharp_from_angle(angle=math.radians(smooth))
        if bevel:
            m = o.modifiers.new("bevel", "BEVEL")
            m.width, m.segments, m.limit_method, m.angle_limit = bevel, segs, "ANGLE", math.radians(smooth or 35)
            m.harden_normals, m.use_clamp_overlap = True, True
        return o

    def empty(self, at=(0, 0, 0), name="group", parent=None):
        """A pivot: parent things to it and move them as one."""
        return self._obj(None, name, loc=at, parent=parent)

    def box(self, size, at=(0, 0, 0), mat=None, bevel=0.0, rot=(0, 0, 0), name="box", **k):
        bm = bmesh.new()
        bmesh.ops.create_cube(bm, size=1)
        bmesh.ops.scale(bm, vec=size, verts=bm.verts)
        return self._mesh(bm, name, bevel, loc=at, rot=rot, mat=mat, **k)

    def ball(self, r, at=(0, 0, 0), mat=None, seg=96, name="ball", **k):
        bm = bmesh.new()
        bmesh.ops.create_uvsphere(bm, u_segments=seg, v_segments=seg // 2, radius=r)
        return self._mesh(bm, name, 0, 180, loc=at, mat=mat, **k)

    def lathe(self, profile, at=(0, 0, 0), mat=None, axis="z", seg=128, bevel=0.0, name="lathe", **k):
        """A turned part: profile [(radius, height), ...] from the bottom up, spun round the axis. Radius 0 at an
        end closes it; repeat the first point last for a hollow ring."""
        bm = bmesh.new()
        ring = []
        for r, z in profile:
            if r < 1e-6:
                ring.append([bm.verts.new((0, 0, z))])
            else:
                ring.append([bm.verts.new((r * math.cos(TAU * i / seg), r * math.sin(TAU * i / seg), z)) for i in range(seg)])
        for a, b in zip(ring, ring[1:]):
            for i in range(seg):
                j = (i + 1) % seg
                q = ([a[0], b[j], b[i]] if len(a) == 1 else [a[i], a[j], b[0]] if len(b) == 1 else [a[i], a[j], b[j], b[i]])
                if len(set(q)) >= 3:
                    bm.faces.new(q)
        bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-6)
        if axis in "xy":
            bmesh.ops.rotate(bm, cent=(0, 0, 0), matrix=Matrix.Rotation(pi / 2, 3, "Y" if axis == "x" else "X"), verts=bm.verts)
        return self._mesh(bm, name, bevel, loc=at, mat=mat, **k)

    def cyl(self, r, h, at=(0, 0, 0), mat=None, axis="z", bevel=0.0, r2=None, name="cyl", **k):
        """A cylinder (or a cone frustum with r2 at the top) centred on `at`."""
        return self.lathe([(0, -h / 2), (r, -h / 2), (r if r2 is None else r2, h / 2), (0, h / 2)], at, mat, axis, bevel=bevel, name=name, **k)

    def tube(self, r, inner, h, at=(0, 0, 0), mat=None, axis="z", bevel=0.0, name="tube", **k):
        return self.lathe([(inner, -h / 2), (r, -h / 2), (r, h / 2), (inner, h / 2), (inner, -h / 2)], at, mat, axis, bevel=bevel, name=name, **k)

    def prism(self, outline, depth, at=(0, 0, 0), mat=None, bevel=0.0, axis="y", holes=(), smooth=35, name="prism", **k):
        """A flat outline [(x, z), ...] (counter-clockwise), with optional holes, given a depth: keys, gears, plates.
        axis 'y': the outline faces the camera; 'z': it lies flat; 'x': it faces the side."""
        cu = bpy.data.curves.new(name, "CURVE")
        cu.dimensions, cu.fill_mode, cu.extrude = "2D", "BOTH", depth / 2
        for poly in (outline, *holes):
            sp = cu.splines.new("POLY")
            sp.points.add(len(poly) - 1)
            for p, (x, y) in zip(sp.points, poly):
                p.co = (x, y, 0, 1)
            sp.use_cyclic_u = True
        tmp = bpy.data.objects.new("tmp", cu)
        self.col.objects.link(tmp)
        me = bpy.data.meshes.new_from_object(tmp.evaluated_get(bpy.context.evaluated_depsgraph_get()))
        bpy.data.objects.remove(tmp)
        bm = bmesh.new()
        bm.from_mesh(me)
        bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-5)
        bmesh.ops.dissolve_limit(bm, angle_limit=0.002, verts=bm.verts, edges=bm.edges)
        M = {"y": Matrix.Rotation(pi / 2, 3, "X"), "x": Matrix.Rotation(pi / 2, 3, "Z") @ Matrix.Rotation(pi / 2, 3, "X"), "z": Matrix.Identity(3)}[axis]
        bmesh.ops.rotate(bm, cent=(0, 0, 0), matrix=M, verts=bm.verts)
        return self._mesh(bm, name, bevel, smooth, loc=at, mat=mat, **k)

    def wire(self, points, r, at=(0, 0, 0), mat=None, closed=False, smooth=True, name="wire", **k):
        """A round wire, pipe or cable through the points."""
        cu = bpy.data.curves.new(name, "CURVE")
        cu.dimensions, cu.bevel_depth, cu.bevel_resolution, cu.use_fill_caps = "3D", r, 6, True
        sp = cu.splines.new("NURBS" if smooth else "POLY")
        sp.points.add(len(points) - 1)
        for p, c in zip(sp.points, points):
            p.co = (*c, 1)
        if smooth:
            sp.order_u, sp.use_endpoint_u, sp.resolution_u = 4, not closed, 6
        sp.use_cyclic_u = closed
        return self._obj(cu, name, loc=at, mat=mat, **k)

    def spring(self, r, wire, turns, long, short, at=(0, 0, 0), mat=None, name="spring", seg=20, **k):
        """A coil spring standing on `at`, z up. spring.stretch(length) sets its length between short and long: the
        coils close up and the wire stays round."""
        n, ring = int(turns * seg), 10
        def shape(L):
            out = []
            for i in range(n + 1):
                u = i / n
                a = TAU * turns * u
                z = wire + (L - 2 * wire) * clamp((u - 0.06) / 0.88)               # closed ends, like a real one
                c, d = Vector((r * math.cos(a), r * math.sin(a), z)), Vector((math.cos(a), math.sin(a), 0))
                for j in range(ring):
                    b = TAU * j / ring
                    out.append(c + d * (wire * math.cos(b)) + Vector((0, 0, wire * math.sin(b))))
            return out
        bm = bmesh.new()
        vs = [bm.verts.new(p) for p in shape(long)]
        for i in range(n):
            for j in range(ring):
                a, b = i * ring + j, i * ring + (j + 1) % ring
                bm.faces.new([vs[a], vs[b], vs[b + ring], vs[a + ring]])
        bm.faces.new(vs[:ring][::-1]); bm.faces.new(vs[-ring:])
        o = self._mesh(bm, name, 0, 180, loc=at, mat=mat, **k)
        o.shape_key_add(name="long")
        kb = o.shape_key_add(name="short")
        for v, p in zip(kb.data, shape(short)):
            v.co = p
        self.track(kb, "value")
        return _Spring(o, kb, long, short)

    def text(self, s, size, depth=0.05, at=(0, 0, 0), mat=None, font=None, bevel=0.01, rot=(pi / 2, 0, 0), name="text", **k):
        """Solid lettering standing in the scene. font: a .ttf path or a file name under assets/fonts."""
        cu = bpy.data.curves.new(name, "FONT")
        cu.body, cu.size, cu.extrude, cu.bevel_depth, cu.align_x, cu.align_y = s, size, depth / 2, bevel, "CENTER", "CENTER"
        f = self._font(font)
        if f:
            cu.font = bpy.data.fonts.load(str(f))
        return self._obj(cu, name, loc=at, rot=rot, mat=mat, **k)

    def _font(self, font):
        if font and Path(font).exists():
            return font
        base = Path(__file__).resolve().parents[2] / "assets/fonts"
        return next((p for p in sorted(base.rglob("*.ttf")) if font and font.lower() in p.name.lower()), None)

    def cut(self, a, *others, keep=False, mode="DIFFERENCE"):
        """Cut the others out of a (a bore, a keyway, a section). Applied at once; the cutters are removed. Give a
        its bevel after cutting: finish(a, bevel)."""
        mods = [m for m in a.modifiers if m.type == "BEVEL"]
        for m in mods:
            m.show_viewport = False
        def box(me):
            v = np.array([v.co[:] for v in me.vertices])
            return (v.min(0), v.max(0)) if len(v) else None
        for b in others:
            lo, hi = box(a.data)
            slack = float((hi - lo).max()) * 1e-3
            # a cutter whose face lies exactly on the part's own corners can leave the cutter behind instead of a hole.
            # What is left can never be bigger than the part was, so check; then the other solver, then a hair's move
            for attempt in range(6):
                m = a.modifiers.new("cut", "BOOLEAN")
                m.operation, m.solver, m.object = mode, ("MANIFOLD", "EXACT")[attempt % 2], b
                bpy.context.view_layer.update()
                dg = bpy.context.evaluated_depsgraph_get()
                me = bpy.data.meshes.new_from_object(a.evaluated_get(dg), depsgraph=dg)
                a.modifiers.remove(m)
                bb = box(me)
                if bb and (mode != "DIFFERENCE" or ((bb[0] >= lo - slack).all() and (bb[1] <= hi + slack).all())):
                    break
                if attempt % 2:
                    b.location += Vector((0.37, 0.61, 0.23)) * slack * 0.2 * attempt
            else:
                raise SystemExit(f"cut: could not cut {a.name} with {b.name}; is each a closed solid?")
            a.data = me
        for m in mods:
            m.show_viewport = True
        if not keep:
            for b in others:
                bpy.data.objects.remove(b)
        return self.finish(a, 0)

    def glb(self, name, at=(0, 0, 0), scale=1.0, rot=(0, 0, 0)):
        """A model from media/ (lockstep find <video> model ...), standing on a pivot that can be moved."""
        f = self._media(name, (".glb", ".gltf"))
        before = set(bpy.data.objects)
        bpy.ops.import_scene.gltf(filepath=str(f))
        g = self.empty(at, name)
        for o in set(bpy.data.objects) - before - {g}:
            if o.parent is None:
                o.parent = g
        g.scale, g.rotation_euler = (scale,) * 3, rot
        return g

    def _media(self, name, exts):
        base = self.project / "media"
        for p in [base / name, *(base / (name + e) for e in exts), *(q for e in exts for q in sorted((base / name).glob("*" + e)))]:
            if p.is_file():
                return p
        raise SystemExit(f"no media/{name} ({' or '.join(exts)}): lockstep find / take, or lockstep media <video> restore")

    # -------------------------------------------------------------- materials
    def mat(self, kind="matte", color=None, rough=None, wear=0.35, brushed=0.0, **inputs):
        """A material by name. Metals: brass gold copper bronze steel chrome aluminium nickel iron gunmetal.
        Others: plastic rubber ceramic paint matte paper velvet bone wax leaf flesh, glass frosted water, glow, wood,
        concrete. color '#rrggbb'; rough 0..1; wear 0..1: smudges, fine scratches and uneven polish, which is what
        stops a surface looking computer-made (0 only for something just wiped clean); brushed 0..1: lathe or brush
        lines round the part. Any Principled input by name: mat('steel', **{'Coat Weight': 1})."""
        key = json.dumps([kind, color, rough, wear, brushed, sorted((k, str(v)) for k, v in inputs.items())])
        if key in self._mats:
            return self._mats[key]
        m = bpy.data.materials.new(kind)
        nt = _nodes(m)
        b = nt.nodes["Principled BSDF"]
        L = nt.links.new
        S = b.inputs
        ex = {}
        if kind in METALS:
            c, r = METALS[kind]
            S["Metallic"].default_value = 1.0
        elif kind in SOLIDS:
            c, r, ex = SOLIDS[kind]
        elif kind in ("glass", "frosted", "water"):
            c, r = ("#ffffff", {"glass": 0.0, "frosted": 0.28, "water": 0.0}[kind])
            ex = {"Transmission Weight": 1.0, "IOR": 1.333 if kind == "water" else 1.5}
            wear = min(wear, 0.15)
        elif kind == "glow":
            c, r = "#ffffff", 0.5
            ex = {"Emission Strength": 6.0, "Emission Color": (*_rgb(color or "#ffe2b0"), 1)}
            wear = 0
        elif kind in ("wood", "concrete"):
            c, r = ("#8a5a34", 0.5) if kind == "wood" else ("#8b8984", 0.88)
        else:
            raise SystemExit(f"no material {kind!r}")
        r = r if rough is None else rough
        rgb = _rgb(color or c)
        S["Base Color"].default_value = (*rgb, 1)
        S["Roughness"].default_value = r
        for k, v in {**ex, **inputs}.items():
            S[k].default_value = v
        if wear or brushed or kind in ("wood", "concrete"):
            co = nt.nodes.new("ShaderNodeTexCoord").outputs["Object"]
            u = 1 / max(self.size, 1e-6)
            def noise(scale, detail=6, stretch=(1, 1, 1), rough_=0.55):
                mp = nt.nodes.new("ShaderNodeMapping")
                mp.inputs["Scale"].default_value = [s * u * scale for s in stretch]
                L(co, mp.inputs["Vector"])
                n = nt.nodes.new("ShaderNodeTexNoise")
                n.inputs["Scale"].default_value, n.inputs["Detail"].default_value, n.inputs["Roughness"].default_value = 1.0, detail, rough_
                L(mp.outputs[0], n.inputs["Vector"])
                return n.outputs[0]
            def ramp(x, a, b_, lo, hi):
                mr = nt.nodes.new("ShaderNodeMapRange")
                for i, v in zip((1, 2, 3, 4), (a, b_, lo, hi)):
                    mr.inputs[i].default_value = v
                L(x, mr.inputs[0])
                return mr.outputs[0]
            def bump(h, strength, dist, chain=None):
                bn = nt.nodes.new("ShaderNodeBump")
                bn.inputs["Strength"].default_value, bn.inputs["Distance"].default_value = strength, dist * self.size
                L(h, bn.inputs["Height"])
                if chain:
                    L(chain, bn.inputs["Normal"])
                return bn.outputs[0]
            nrm = None
            if wear:
                L(ramp(noise(26, 8, rough_=0.7), 0.30, 0.75, max(0.02, r - 0.06 * wear), min(1, r + 0.16 * wear)), S["Roughness"])
                nrm = bump(noise(60, 3, (1, 14, 1)), 0.10 * wear, 0.0016, nrm)                   # fine scratches
                nrm = bump(noise(7, 2), 0.05 * wear, 0.004, nrm)                                  # hand-made unevenness
            if brushed:
                nrm = bump(noise(220, 2, (0.03, 0.03, 1)), 0.25 * brushed, 0.0012, nrm)
                S["Anisotropic"].default_value = 0.6 * brushed
            if kind in ("wood", "concrete"):
                grain = noise(5 if kind == "wood" else 14, 10, (1, 1, 9) if kind == "wood" else (1, 1, 1), 0.65)
                mix = nt.nodes.new("ShaderNodeMix")
                mix.data_type = "RGBA"
                L(ramp(grain, 0.35, 0.65, 0, 1), mix.inputs["Factor"])
                mix.inputs["A"].default_value = (*(x * 0.45 for x in rgb), 1)
                mix.inputs["B"].default_value = (*(min(1, x * 1.25) for x in rgb), 1)
                L(mix.outputs["Result"], S["Base Color"])
                nrm = bump(grain, 0.35, 0.004, nrm)
            if nrm:
                L(nrm, S["Normal"])
        self._mats[key] = m
        return m

    def textured(self, name, scale=1.0, rough=None, metal=0.0, tint=None, depth=0.5):
        """A material from a photographed texture set in media/<name>/ (lockstep find <video> texture ...), or from one
        picture: colour, roughness and normal maps projected from all sides, so no unwrapping is needed. scale:
        how many times it repeats across the subject's size."""
        base = self.project / "media"
        files = sorted(p for p in ([*(base / name).rglob("*")] if (base / name).is_dir() else base.glob(name + ".*")) if p.suffix.lower() in (".jpg", ".jpeg", ".png", ".webp"))
        def find(*keys):
            return next((p for p in files if any(k in p.stem.lower() for k in keys)), None)
        col, rgh, nor = find("diff", "color", "colour", "albedo", "base") or (files[0] if files else None), find("rough"), find("nor_gl", "normalgl", "nor", "normal")
        if col is None:
            raise SystemExit(f"no pictures for texture media/{name}")
        m = bpy.data.materials.new(name)
        nt = _nodes(m)
        b, L = nt.nodes["Principled BSDF"], nt.links.new
        mp = nt.nodes.new("ShaderNodeMapping")
        mp.inputs["Scale"].default_value = (scale / self.size,) * 3
        L(nt.nodes.new("ShaderNodeTexCoord").outputs["Object"], mp.inputs["Vector"])
        def img(p, data=False):
            n = nt.nodes.new("ShaderNodeTexImage")
            n.image, n.projection, n.projection_blend = bpy.data.images.load(str(p), check_existing=True), "BOX", 0.25
            if data:
                n.image.colorspace_settings.name = "Non-Color"
            L(mp.outputs[0], n.inputs[0])
            return n.outputs[0]
        c = img(col)
        if tint:
            mx = nt.nodes.new("ShaderNodeMix")
            mx.data_type, mx.blend_type = "RGBA", "MULTIPLY"
            mx.inputs["Factor"].default_value, mx.inputs["B"].default_value = 1.0, (*_rgb(tint), 1)
            L(c, mx.inputs["A"])
            c = mx.outputs["Result"]
        L(c, b.inputs["Base Color"])
        b.inputs["Metallic"].default_value = metal
        if rough is not None or rgh is None:
            b.inputs["Roughness"].default_value = 0.6 if rough is None else rough
        else:
            L(img(rgh, True), b.inputs["Roughness"])
        if nor is not None:
            n = nt.nodes.new("ShaderNodeNormalMap")
            n.inputs["Strength"].default_value = depth
            L(img(nor, True), n.inputs["Color"])
            L(n.outputs[0], b.inputs["Normal"])
        return m

    # -------------------------------------------------------------- light
    def background(self, color="#0a0c11", strength=1.0, light=None):
        """The colour behind everything. light: the colour it lights the scene with, if different."""
        nt = self.scene.world.node_tree
        bg = nt.nodes["Background"]
        bg.inputs[0].default_value, bg.inputs[1].default_value = (*_rgb(light or color), 1), strength

    def hdri(self, name, strength=1.0, turn=0.0, show=False, color="#0a0c11"):
        """Light the scene with a photographed surrounding from media/ (.hdr or .exr): the quickest way to real
        reflections. Hidden from the camera unless show=True (color is seen instead)."""
        nt = self.scene.world.node_tree
        L = nt.links.new
        bg, out = nt.nodes["Background"], nt.nodes["World Output"]
        env = nt.nodes.new("ShaderNodeTexEnvironment")
        env.image = bpy.data.images.load(str(self._media(name, (".hdr", ".exr"))))
        mp = nt.nodes.new("ShaderNodeMapping")
        mp.inputs["Rotation"].default_value[2] = turn
        L(nt.nodes.new("ShaderNodeTexCoord").outputs["Generated"], mp.inputs[0])
        L(mp.outputs[0], env.inputs[0])
        L(env.outputs[0], bg.inputs[0])
        bg.inputs[1].default_value = strength
        if not show:
            flat = nt.nodes.new("ShaderNodeBackground")
            flat.inputs[0].default_value = (*_rgb(color), 1)
            mix, lp = nt.nodes.new("ShaderNodeMixShader"), nt.nodes.new("ShaderNodeLightPath")
            L(lp.outputs["Is Camera Ray"], mix.inputs[0]); L(bg.outputs[0], mix.inputs[1]); L(flat.outputs[0], mix.inputs[2])
            L(mix.outputs[0], out.inputs[0])

    def light(self, at, to=None, power=1.0, color="#ffffff", size=None, kind="area", height=None, spread=None, angle=40, name="light"):
        """kind 'area' (a soft panel that also shows in reflections; height makes it a strip), 'spot' (a beam of
        `angle` degrees), 'point', 'sun'. power 1.0 lights the subject well from its own distance, whatever the scale."""
        l = bpy.data.lights.new(name, kind.upper())
        o = self._obj(l, name, loc=at)
        to = self.center if to is None else Vector(to)
        d = to - Vector(at)
        o.rotation_euler = d.to_track_quat("-Z", "Y").to_euler()
        l.color = _rgb(color)
        s = size or self.size * 0.6
        if kind == "sun":
            l.energy, l.angle = 3.0 * power, math.radians(1.0 if size is None else size)
        else:
            l.energy = power * 34 * d.length_squared * (4 if kind == "spot" else 1)
            if kind == "area":
                l.size = s
                if height:
                    l.shape, l.size_y = "RECTANGLE", height
                if spread:
                    l.spread = math.radians(spread)
                o.visible_camera = False
            else:
                l.shadow_soft_size = s * 0.12
                if kind == "spot":
                    l.spot_size, l.spot_blend = math.radians(angle), 0.6
        return o

    def rig(self, name="studio", center=(0, 0, 0), size=4.0, key="#ffe8cf", rim="#9cc4ff", floor=True, floor_z=None, floor_mat=None):
        """A lit set around a subject of `size` at `center`. studio: a big warm key, a cool rim strip, a dark floor
        that reflects a little. noir: one hard beam and a rim, deep shadow. bright: a pale, open, shadow-soft set.
        gold: low warm sun through haze. cold: blue moonlight with a warm practical. Returns the lights by name so a
        shot can animate them: r['key'].data.energy (track it: S.track(r['key'].data, 'energy'))."""
        c, s = Vector(center), size
        self.center, self.size = c, s
        P = lambda x, y, z: c + Vector((x, y, z)) * s
        A = self.light
        if name == "studio":
            self.background("#090b10", 1.0, light="#141a26")
            r = {"key": A(P(-1.5, -1.6, 1.9), power=1.5, color=key, size=s * 1.3), "rim": A(P(1.7, 1.4, 1.1), power=1.9, color=rim, size=s * 0.35, height=s * 2.4),
                 "top": A(P(0.1, 0.3, 2.4), power=0.55, size=s * 1.6), "kick": A(P(1.4, -1.8, 0.1), power=0.22, color=rim, size=s),
                 # behind and above the camera, large and dim: what a flat face turned to the camera reflects
                 "front": A(P(-0.5, -3.4, 1.6), power=0.28, color=key, size=s * 2.6, height=s * 1.6)}
            fl = self.mat("matte", "#0c0e13", 0.36, wear=0)
        elif name == "noir":
            self.background("#050609", 1.0, light="#080a10")
            r = {"key": A(P(-1.6, -0.7, 2.2), power=1.7, color=key, kind="spot", angle=38), "rim": A(P(1.8, 1.5, 0.9), power=1.6, color=rim, size=s * 0.25, height=s * 2)}
            fl = self.mat("matte", "#0f1116", 0.3, wear=0)
        elif name == "bright":
            self.background("#dfe3e8", 1.0, light="#cfd6e0")
            r = {"key": A(P(-1.4, -1.4, 2.2), power=1.3, color=key, size=s * 1.8), "rim": A(P(1.8, 1.2, 1.6), power=0.9, size=s)}
            fl = self.mat("matte", "#d9dce1", 0.5, wear=0)
        elif name == "gold":
            self.background("#2b1a10", 1.0, light="#4a2c18")
            r = {"key": A(P(2.6, 1.8, 0.8), power=2.0, color="#ff9d45", kind="sun", size=1.5), "fill": A(P(-1.6, -1.6, 1.4), power=0.5, color="#8fb0ff", size=s * 1.6)}
            fl = self.mat("matte", "#5a4231", 0.6)
        elif name == "cold":
            self.background("#070b14", 1.0, light="#101c33")
            r = {"key": A(P(-1.8, 1.0, 2.2), power=1.4, color="#9fc0ff", size=s * 0.8), "warm": A(P(1.4, -1.0, 0.7), power=0.7, color="#ffb066", size=s * 0.3)}
            fl = self.mat("matte", "#10151f", 0.35, wear=0)
        else:
            raise SystemExit(f"no light rig {name!r}: studio, noir, bright, gold, cold")
        if floor:
            bm = bmesh.new()                                         # a floor curving up into the wall: no horizon line
            n, w, d = 24, s * 14, s * 5
            rows = [(-s * 8, 0.0), (d, 0.0)] + [(d + s * 2 * math.sin(i / n * pi / 2), s * 2 * (1 - math.cos(i / n * pi / 2))) for i in range(1, n + 1)] + [(d + s * 2, s * 12)]
            vs = [[bm.verts.new((x, y, z)) for x in (-w, w)] for y, z in rows]
            for a, b in zip(vs, vs[1:]):
                bm.faces.new([a[0], a[1], b[1], b[0]])
            o = self._mesh(bm, "floor", 0, 180, mat=floor_mat or fl)
            o.location = (c.x, c.y, c.z - s * 0.5 if floor_z is None else floor_z)
            r["floor"] = o
        return r

    def motes(self, n=60, box=None, r=None, seed=3, power=0.7, drift=0.05):
        """Dust hanging in the light: near specks go out of focus into soft discs and give the air depth."""
        g, s, rr = rng(seed), self.size, r or self.size * 0.0016
        bx = box or (s * 1.1, s * 1.6, s * 1.6)
        m = self.mat("glow", "#ffe9cc", **{"Emission Strength": power})
        for i in range(n):
            o = self.ball(rr * g(0.5, 1.5), seg=12, mat=m, name="mote")
            p, a, sp = self.center + Vector((g(-1, 1) * bx[0], g(-1, 1) * bx[1], g(-1, 1) * bx[2])), g(0, TAU), g(0.5, 1.4)
            def pose(t, o=o, p=p, a=a, sp=sp):
                t -= self.moved
                o.location = p + Vector((math.sin(t * 0.5 * sp + a), math.cos(t * 0.37 * sp + a), 0.8 * math.sin(t * 0.29 * sp + 2 * a))) * drift * s
            self._poses.append(pose)

    # -------------------------------------------------------------- camera
    def camera(self, keys, hand=0.15, near=None):
        """The camera's path: [(t, {eye, to, lens, focus, blur, roll}), ...]. What a key leaves out keeps the value
        before it. The move runs through the keys without stopping at them (repeat a key to hold). lens in mm on a
        24 mm wide vertical frame (35 wide, 50 natural, 85-100 close and flat); focus: a point, or an object followed
        as it moves (default: `to`); blur: how shallow the focus is (0 everything sharp, 0.004 gentle, 0.01 macro);
        hand: a breath of handheld movement (0 locked off)."""
        cam = bpy.data.cameras.new("cam")
        self.cam = self._obj(cam, "cam")
        self.scene.camera = self.cam
        cam.sensor_fit, cam.sensor_width, cam.sensor_height = "HORIZONTAL", 24, 24 * OUT_H / OUT_W
        cam.dof.use_dof = True
        cam.dof.aperture_blades = 0
        cam.clip_start, cam.clip_end = near or self.size * 0.002, self.size * 400
        full, cur = [], dict(lens=50.0, blur=0.004, roll=0.0, focus=None)
        for t, k in keys:
            cur = {**cur, **k}
            full.append((t, dict(cur)))
        self._cam_keys, self._hand = full, hand
        T = np.array([k[0] for k in full], float)
        ch = lambda f: _Curve(T, np.array([f(k) for _, k in full], float))
        self._cam_fn = {"eye": ch(lambda k: k["eye"]), "to": ch(lambda k: k["to"]), "lens": ch(lambda k: [k["lens"]]), "blur": ch(lambda k: [k["blur"]]), "roll": ch(lambda k: [k["roll"]])}
        return self.cam

    def shake(self, t0, amp=0.01, dur=0.5):
        """A knock of the camera at t0 (a slam, a landing): amp as a fraction of the distance to the subject."""
        self._shakes.append((t0, amp, dur))

    def _pose_camera(self, t):
        f = self._cam_fn
        eye, to = Vector(f["eye"](t)), Vector(f["to"](t))
        d = (to - eye).length
        h = self._hand * 0.006 * d
        th = t - self.moved
        n = lambda s, a: math.sin(th * 1.13 * s + a) * 0.6 + math.sin(th * 2.71 * s + 1.7 * a) * 0.3 + math.sin(th * 5.3 * s + 2.3 * a) * 0.1
        eye += Vector((n(1, 0.3), n(0.9, 2.1), n(1.1, 4.4))) * h
        to += Vector((n(0.8, 5.2), 0, n(1.2, 1.1))) * h * 0.5
        for t0, amp, dur in self._shakes:
            if t0 <= t < t0 + dur:
                k = amp * d * (1 - (t - t0) / dur) ** 2
                to += Vector((math.sin((t - t0) * 91), 0, math.cos((t - t0) * 77))) * k
        q = (to - eye).to_track_quat("-Z", "Y") @ Quaternion((0, 0, 1), f["roll"](t)[0])
        self.cam.location, self.cam.rotation_euler = eye, q.to_euler()
        lens, blur = float(f["lens"](t)[0]), float(f["blur"](t)[0])
        # the focus point eases from one key's to the next's
        keys = self._cam_keys
        def pt(k):
            v = k["focus"]
            return Vector(f["to"](t)) if v is None else v.matrix_world.translation if hasattr(v, "matrix_world") else Vector(v)
        fp = pt(keys[-1][1]) if t >= keys[-1][0] else pt(keys[0][1])
        for (ta, a), (tb, b) in zip(keys, keys[1:]):
            if ta <= t < tb:
                fp = pt(a).lerp(pt(b), E.ioSine(prog(t, ta, tb)))
        fd = max(1e-3, -(q.inverted() @ (fp - eye)).z)
        cd = self.cam.data
        cd.lens, cd.dof.focus_distance = lens, fd
        cd.dof.aperture_fstop = (lens / 1000) / (2 * max(blur, 1e-6) * fd)

    # -------------------------------------------------------------- animation
    def track(self, owner, prop="default_value"):
        """Also animate something that is not an object's place: a shader input (socket), a shape key (key,
        'value'). A light's power and colour, and a material's colour, glow and alpha, are followed without asking. Set it in pose(t) like anything else."""
        self._tracked.append((owner, prop))
        return owner

    def socket(self, mat, name):
        """A material's input, tracked, to change in pose(t): s = S.socket(m, 'Emission Strength'); s.default_value = ..."""
        return self.track(mat.node_tree.nodes["Principled BSDF"].inputs[name])

    def wipe(self, mat, color="#ffffff", value=0.0, lo=None, hi=None, edge=0.0, axis="x"):
        """Show a material only between lo and hi along a world axis, to draw something in or burn it away along its
        length (an object fading as a whole goes to mud). edge: a bright rim that wide at the lo side, glowing in
        `color` with strength `value`; edge=0 makes the whole of it glow. Gives back (strength, lo, hi), to set in
        pose(t): lo.default_value = x. Use it on a material of its own: everything sharing it is wiped too."""
        nt = mat.node_tree
        b, L = nt.nodes["Principled BSDF"], nt.links.new
        def num(v):
            n = nt.nodes.new("ShaderNodeValue")
            n.outputs[0].default_value = v
            return self.track(n.outputs[0])
        def op(kind, a, c):
            n = nt.nodes.new("ShaderNodeMath")
            n.operation = kind
            for i, v in enumerate((a, c)):
                if isinstance(v, (int, float)):
                    n.inputs[i].default_value = v
                else:
                    L(v, n.inputs[i])
            return n.outputs[0]
        sep = nt.nodes.new("ShaderNodeSeparateXYZ")
        L(nt.nodes.new("ShaderNodeNewGeometry").outputs["Position"], sep.inputs[0])
        at_ = sep.outputs["xyz".index(axis)]
        k, l, h = num(value), num(-1e6 if lo is None else lo), num(1e6 if hi is None else hi)
        L(op("MULTIPLY", op("GREATER_THAN", at_, l), op("LESS_THAN", at_, h)), b.inputs["Alpha"])
        b.inputs["Emission Color"].default_value = (*_rgb(color), 1)
        L(op("MULTIPLY", k, op("LESS_THAN", at_, op("ADD", l, edge))) if edge else k, b.inputs["Emission Strength"])
        return k, l, h

    def anchor(self, name, obj=None, offset=(0, 0, 0)):
        """A named point (on an object, following it, or fixed in the world) whose place on screen is written for every
        frame: overlays in the JS scene are pinned to it with cg.at(name, t)."""
        self._anchors[name] = (obj, Vector(offset))

    def bake(self, pose):
        """Sample every pose at each half frame and write it as curves; and each anchor's place on screen."""
        if pose:
            self._poses.insert(0, pose)
        if self._cam_fn is None:
            raise SystemExit("the shot has no camera: S.camera([...])")
        f0, f1 = math.floor(self.start * FPS), math.ceil(self.end * FPS)
        F = np.arange(f0 - 1, f1 + 1.01, 0.5)
        chans = [(o, p, n) for o in bpy.data.objects for p, n in (("location", 3), ("rotation_euler", 3), ("scale", 3), ("hide_render", 0))]
        self._apply_haze()
        cd = self.cam.data
        have = {(o.as_pointer(), p) for o, p in self._tracked}
        auto = [(l, p) for l in bpy.data.lights for p in ("energy", "color")]                 # a light dimmed or a glow turned up in pose(t) just works
        for m in bpy.data.materials:
            for n in m.node_tree.nodes if m.node_tree else ():
                if n.type == "VALUE":
                    auto.append((n.outputs[0], "default_value"))
                elif n.type in ("BSDF_PRINCIPLED", "EMISSION"):
                    auto += [(k, "default_value") for k in n.inputs if not k.is_linked and k.name in ("Strength", "Emission Strength", "Color", "Emission Color", "Base Color", "Alpha")]
        self._tracked += [(o, p) for o, p in auto if (o.as_pointer(), p) not in have]
        chans += [(cd, "lens", 0), (cd.dof, "focus_distance", 0), (cd.dof, "aperture_fstop", 0)] + [(o, p, len(v) if hasattr(v := getattr(o, p), "__len__") else 0) for o, p in self._tracked]
        rec = [np.zeros((len(F), max(n, 1))) for *_, n in chans]
        vl, anchors = bpy.context.view_layer, {}
        for i, f in enumerate(F):
            t = float(f / FPS)
            for p in self._poses:
                p(t)
            vl.update()
            self._pose_camera(t)
            for (o, p, n), a in zip(chans, rec):
                a[i] = getattr(o, p)
            if self._anchors and f == int(f) and f0 <= f <= f1:
                vl.update()
                anchors[int(f)] = self._project_anchors()
        moving = 0
        for (o, p, n), a in zip(chans, rec):
            if p == "rotation_euler":
                a[:] = np.unwrap(a, axis=0)
            if np.ptp(a, axis=0).max() < 1e-7:
                continue
            moving += 1
            idb = o.id_data
            if idb.animation_data is None:
                idb.animation_data_create()
            ad = idb.animation_data
            if ad.action is None:
                ad.action = bpy.data.actions.new("a")
            path = p if o == idb else o.path_from_id(p)
            for j in range(max(n, 1)):
                fc = ad.action.fcurve_ensure_for_datablock(idb, path, index=j if n else 0)
                fc.keyframe_points.add(len(F))
                fc.keyframe_points.foreach_set("co", np.column_stack([F, a[:, j]]).ravel())
                fc.keyframe_points.foreach_set("interpolation", [0 if p == "hide_render" else 1] * len(F))
                fc.update()
        return f0, f1, anchors, moving

    def _project_anchors(self):
        cd, M = self.cam.data, self.cam.matrix_world
        inv, eye, dg = M.inverted(), M.translation, bpy.context.evaluated_depsgraph_get()
        out = {}
        for name, (o, off) in self._anchors.items():
            p = o.matrix_world @ off if o is not None else off
            c = inv @ p
            z = max(1e-6, -c.z)
            x = OUT_W / 2 + c.x / z * cd.lens / 24 * OUT_W
            y = OUT_H / 2 - c.y / z * cd.lens / 24 * OUT_W
            d = p - eye
            hit, loc, *_ = self.scene.ray_cast(dg, eye, d.normalized(), distance=d.length * 0.995)
            seen = c.z < 0 and not (hit and (loc - p).length > self.size * 0.03)
            out[name] = [round(x, 1), round(y, 1), int(seen)]
        return out

    _cam_fn = None


class _Spring:
    def __init__(self, obj, kb, long, short):
        self.obj, self._kb, self._long, self._short = obj, kb, long, short

    def stretch(self, length):
        self._kb.value = clamp((self._long - length) / (self._long - self._short))


class _Curve:
    """Monotone cubic through (T, V): the camera glides through its keys, never overshoots, and holds between two
    equal ones. Outside the keys it keeps the end value."""
    def __init__(self, T, V):
        self.T, self.V = T, V
        n = len(T)
        self.M = np.zeros_like(V)
        if n > 1:
            h = np.diff(T)[:, None]
            d = np.diff(V, axis=0) / h
            for i in range(1, n - 1):
                a, b, ha, hb = d[i - 1], d[i], h[i - 1], h[i]
                w1, w2 = 2 * hb + ha, hb + 2 * ha
                with np.errstate(divide="ignore", invalid="ignore"):
                    self.M[i] = np.where(a * b > 0, (w1 + w2) / (w1 / a + w2 / b), 0)

    def __call__(self, t):
        T, V, M = self.T, self.V, self.M
        if t <= T[0] or len(T) == 1:
            return V[0]
        if t >= T[-1]:
            return V[-1]
        i = int(np.searchsorted(T, t, "right")) - 1
        h = T[i + 1] - T[i]
        s = (t - T[i]) / h
        return ((1 + 2 * s) * (1 - s) ** 2) * V[i] + s * (1 - s) ** 2 * h * M[i] + s * s * (3 - 2 * s) * V[i + 1] + s * s * (s - 1) * h * M[i + 1]


def _nodes(idb):
    import warnings
    with warnings.catch_warnings():
        warnings.simplefilter("ignore")
        idb.use_nodes = True
    return idb.node_tree
