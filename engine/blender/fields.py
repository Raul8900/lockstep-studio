"""fields.py: what a shot needs numbers for rather than objects. Mixed into Stage (stage.py).

  S.points(fn, n, mat)        a cloud of n spheres whose places are a function of time: spray, sparks, stars, snow, dust
  S.deform(obj, fn)           a surface whose every vertex is a function of time: a wobble, a wave, a tear, cloth
  S.scatter(kinds, P, ...)    one thing in a hundred thousand places, for the memory of one: grass, a crowd, a city
  S.env([...]) S.sky(...)     the surroundings: a photographed sky, a soft dome of light, a computed sun and sky
  S.film(...)                 a soap film or an oil film: its colours computed from its thickness, noise-free
  S.haze(...)                 air: distance fades into the light, more near the ground, brighter towards the sun
  S.on_frame(fn)              fn(t) just before each frame is drawn, for anything else

fn is a pure function of t, as pose(t) is; arrays are numpy. Motion blur comes from the same function: where each
point is a moment later.
"""
import json
import math
import os
import subprocess
import sys
from pathlib import Path

import bpy
import numpy as np
from mathutils import Vector

FPS = 30
_DT = 1 / 240                     # over which a velocity is measured


def fib(n):
    """n directions spread evenly over a sphere: array [n, 3]."""
    i = np.arange(n) + .5
    z, a = 1 - 2 * i / n, i * math.pi * (1 + 5 ** .5)
    r = np.sqrt(1 - z * z)
    return np.stack([r * np.cos(a), r * np.sin(a), z], 1)


def noise3(P, seed=0, octaves=3, scale=1.0):
    """Smooth noise about -1..1 at points [n, 3] (or [n, 2]): sums of random waves, quick and the same every time."""
    r = np.random.RandomState(seed)
    P = np.asarray(P, float).reshape(len(P), -1)
    out, amp = np.zeros(len(P)), 1.0
    for _ in range(octaves):
        k = r.randn(10, P.shape[1]) * scale
        out += amp * np.sin(P @ k.T + r.uniform(0, 2 * math.pi, 10)).sum(1) / 10 ** .5
        scale, amp = scale * 2.03, amp * .5
    return out * .8


class Nodes:
    """Shader nodes written like sums: N.mul(a, N.sin(b)); a number or another node's output anywhere."""
    def __init__(self, nt):
        self.nt = nt

    def new(self, kind, out=0, _in=(), **props):
        n = self.nt.nodes.new(kind)
        for k, v in props.items():
            setattr(n, k, v)
        for i, v in enumerate(_in):
            if v is not None:
                self.set(n.inputs[i], v)
        return n if out is None else n.outputs[out]

    def set(self, sock, v):
        if hasattr(v, "is_output") or hasattr(v, "links"):
            self.nt.links.new(v, sock)
        elif isinstance(v, (tuple, list, Vector)) and sock.type == "RGBA" and len(v) == 3:
            sock.default_value = (*v, 1)
        else:
            sock.default_value = v

    def math(self, op, *a, clamp=False):
        return self.new("ShaderNodeMath", _in=a, operation=op, use_clamp=clamp)

    def vec(self, op, *a, out=0):
        return self.new("ShaderNodeVectorMath", out=out, _in=a, operation=op)

    add = lambda s, a, b: s.math("ADD", a, b)
    sub = lambda s, a, b: s.math("SUBTRACT", a, b)
    mul = lambda s, a, b: s.math("MULTIPLY", a, b)
    div = lambda s, a, b: s.math("DIVIDE", a, b)
    pow = lambda s, a, b: s.math("POWER", a, b)
    dot = lambda s, a, b: s.vec("DOT_PRODUCT", a, b, out=1)

    def scale(self, c, k):
        n = self.nt.nodes.new("ShaderNodeVectorMath")
        n.operation = "SCALE"
        self.set(n.inputs[0], c)
        self.set(n.inputs[3], k)
        return n.outputs[0]

    def step(self, x, a, b):
        """0 where x is below a, 1 above b, eased between."""
        return self.new("ShaderNodeMapRange", _in=(x, a, b, 0.0, 1.0), interpolation_type="SMOOTHSTEP")

    def value(self, v=0.0):
        n = self.nt.nodes.new("ShaderNodeValue")
        n.outputs[0].default_value = v
        return n.outputs[0]


def _attr(data, name, kind, values, domain="POINT"):
    a = data.attributes.get(name) or data.attributes.new(name, kind, domain)
    a.data.foreach_set("value" if kind in ("FLOAT", "INT") else "vector", np.asarray(values, "i4" if kind == "INT" else "f4").ravel())


class Fields:
    def on_frame(self, fn):
        """Call fn(t) just before each frame is drawn (after every curve has been set for that moment)."""
        self._hooks.append(fn)
        return fn

    def _before(self, t):
        for fn in self._hooks:
            fn(t)

    # -------------------------------------------------------------- light worked out ray by ray (engine/light)
    def paint(self, fn, under=False):
        """The picture is worked out by fn(t, w, h) -> [h, w, 3] linear light, bottom row first (a Light, engine/light:
        an aurora, the Sun, a glowing cloud, a planet's air) instead of being path-traced. It gets the same lens, film
        and grade as every other shot. S.camera(...) steers it: give fn's picture S.view(). under=True: it is the
        background, and what the scene holds is path-traced in front of it (S.env's ("live", ...) lights that with it)."""
        self._paint, self._paint_under = fn, under
        if not under:
            self.sharp = True

    def view(self):
        """Where the camera is this moment, as the twelve numbers a Light's ray() takes. Inside paint's fn, or on_frame."""
        m = self.cam.matrix_world
        c = [np.array(m.col[i][:3]) for i in range(4)]
        return np.concatenate([c[3], c[0], c[1], -c[2] * self.cam.data.lens / 12]).astype("f4")

    # -------------------------------------------------------------- many, and moving
    def points(self, fn, n, mat=None, name="points"):
        """n spheres. fn(t) -> (P [n, 3], r) where r is one radius or [n] radii (0 hides one). They are true spheres
        to the renderer, not meshes: a hundred thousand cost little. Blurred by their own movement."""
        from stage import _rgb  # noqa: F401  (the same module that mixes this in)
        pc = bpy.data.pointclouds.new(name)
        pc.resize(n)
        o = self._obj(pc, name, mat=mat)

        def put(t):
            P, r = fn(t)
            P = np.asarray(P, "f4")
            _attr(pc, "position", "FLOAT_VECTOR", P)
            _attr(pc, "radius", "FLOAT", np.broadcast_to(np.asarray(r, "f4"), (n,)))
            if self.shutter:
                _attr(pc, "velocity", "FLOAT_VECTOR", (np.asarray(fn(t + _DT)[0], "f4") - P) / _DT)
            pc.update_tag()
        put(self.start)
        self.on_frame(put)
        return o

    def deform(self, o, fn, blur=True):
        """Move every vertex of an object: fn(t, V) -> V, both [n, 3] in the object's own space, V being where they
        were when this was called."""
        me = o.data
        V0 = np.empty(len(me.vertices) * 3, "f4")
        me.vertices.foreach_get("co", V0)
        V0 = V0.reshape(-1, 3)

        def put(t):
            V = np.asarray(fn(t, V0), "f4")
            me.vertices.foreach_set("co", V.ravel())
            if blur and self.shutter:
                _attr(me, "velocity", "FLOAT_VECTOR", (np.asarray(fn(t + _DT, V0), "f4") - V) / _DT)
            me.update()
        put(self.start)
        self.on_frame(put)
        return o

    def scatter(self, kinds, P, scale=1.0, turn=None, normal=None, which=None, name="scatter"):
        """The same few objects in many places. kinds: an object or a list of them (they leave the scene themselves);
        P [n, 3]; scale one, [n] or [n, 3]; turn: the angle about z, or [n, 3] Euler angles; which [n]: the index in
        kinds (default: at random). Memory is that of the kinds alone, so n can be in the hundreds of thousands."""
        kinds = list(kinds) if isinstance(kinds, (list, tuple)) else [kinds]
        n = len(P)
        me = bpy.data.meshes.new(name)
        me.vertices.add(n)
        me.vertices.foreach_set("co", np.asarray(P, "f4").ravel())
        r = np.random.RandomState(n % 9973)
        s = np.broadcast_to(np.asarray(scale, "f4").reshape(-1, 1) if np.ndim(scale) == 1 else np.asarray(scale, "f4"), (n, 3))
        t = r.uniform(0, 2 * math.pi, n) if turn is None else np.asarray(turn, float)
        rot = t if t.ndim == 2 else np.stack([np.zeros(n), np.zeros(n), np.broadcast_to(t, (n,))], 1)
        _attr(me, "s", "FLOAT_VECTOR", s)
        _attr(me, "e", "FLOAT_VECTOR", rot)
        _attr(me, "k", "INT", r.randint(0, len(kinds), n) if which is None else which)
        o = self._obj(me, name)
        col = bpy.data.collections.new(name + "-kinds")
        for i, q in enumerate(kinds):
            for c in list(q.users_collection):
                c.objects.unlink(q)
            q.name = f"{i:03d}"                                      # Separate Children goes by name
            col.objects.link(q)
        ng = bpy.data.node_groups.new(name, "GeometryNodeTree")
        ng.interface.new_socket("Geometry", in_out="INPUT", socket_type="NodeSocketGeometry")
        ng.interface.new_socket("Geometry", in_out="OUTPUT", socket_type="NodeSocketGeometry")
        N, L = ng.nodes.new, ng.links.new
        gi, go = N("NodeGroupInput"), N("NodeGroupOutput")
        ci, ip = N("GeometryNodeCollectionInfo"), N("GeometryNodeInstanceOnPoints")
        ci.inputs["Collection"].default_value = col
        ci.inputs["Separate Children"].default_value = ci.inputs["Reset Children"].default_value = True
        def named(k, kind):
            a = N("GeometryNodeInputNamedAttribute")
            a.data_type = kind
            a.inputs["Name"].default_value = k
            return a.outputs[0]
        L(gi.outputs[0], ip.inputs["Points"])
        L(ci.outputs[0], ip.inputs["Instance"])
        ip.inputs["Pick Instance"].default_value = True
        L(named("k", "INT"), ip.inputs["Instance Index"])
        e = N("FunctionNodeEulerToRotation")
        L(named("e", "FLOAT_VECTOR"), e.inputs[0])
        L(e.outputs[0], ip.inputs["Rotation"])
        L(named("s", "FLOAT_VECTOR"), ip.inputs["Scale"])
        L(ip.outputs[0], go.inputs[0])
        o.modifiers.new("scatter", "NODES").node_group = ng
        return o

    def meadow(self, x=(-20, 20), y=(2, 120), z=0.0, height=1.0, n=26000, color="#4c6a2c", tip="#c9b56a", lean=(.25, .0), wind=0.0, seed=5, painted=None):
        """A field of grass: n tufts of some forty blades each over x by y, more of them near than far (y is away from
        the camera), light coming through the blades. height: of a tall blade; lean: which way it is combed; wind:
        how far it sways that way (up to 2000 tufts). Low light
        from behind it is what makes it glow. painted: (colour, strength) of the sky's light on it, laid on instead of
        traced: only the lamps are then traced, and once (this goes for the whole shot: S.sky_light = False). A fifth of
        the time, for grass that is close, soft or passing. Gives back the scattered object."""
        r = np.random.RandomState(seed)
        m = self.mat("leaf", color, .55, wear=0)
        N = Nodes(m.node_tree)
        from stage import _rgb
        up = N.new("ShaderNodeAttribute", out="Fac", attribute_name="up")
        mx = N.new("ShaderNodeMix", out=None, data_type="RGBA")
        N.set(mx.inputs["Factor"], N.pow(up, 1.6))
        dark = tuple(v * .22 for v in _rgb(color))
        mx.inputs["A"].default_value, mx.inputs["B"].default_value = (*dark, 1), (*_rgb(tip), 1)
        tr = N.new("ShaderNodeBsdfTranslucent", _in=(mx.outputs["Result"],))
        b = m.node_tree.nodes["Principled BSDF"]
        N.set(b.inputs["Base Color"], mx.outputs["Result"])
        out = next(q for q in m.node_tree.nodes if q.type == "OUTPUT_MATERIAL")
        if painted:
            c_ = mx.outputs["Result"]
            body = N.new("ShaderNodeMixShader", _in=(.5, N.new("ShaderNodeBsdfDiffuse", _in=(c_,)), tr))
            sky = N.new("ShaderNodeEmission", _in=(N.vec("MULTIPLY", c_, tuple(_rgb(painted[0]))), N.mul(N.pow(up, 1.2), painted[1])))
            m.node_tree.links.new(N.new("ShaderNodeAddShader", _in=(body, sky)), out.inputs[0])
            self.sky_light = False
        else:
            m.node_tree.links.new(N.new("ShaderNodeMixShader", _in=(.5, b.outputs[0], tr)), out.inputs[0])
        kinds, raw = [], []
        for k in range(6):
            V, F, U = [], [], []
            for _ in range(42):
                a, d = r.uniform(0, 2 * math.pi), r.uniform(0, .5) ** .7 * height * .55
                bx, by = d * math.cos(a), d * math.sin(a)
                h, w = height * r.uniform(.45, 1.05), height * r.uniform(.008, .017)
                ta, bend = r.uniform(0, 2 * math.pi), r.uniform(.08, .5) * h
                tx, ty = bend * math.cos(ta) + lean[0] * h, bend * math.sin(ta) + lean[1] * h
                fa = r.uniform(0, math.pi)
                i0, seg = len(V), 5
                for j in range(seg + 1):
                    s_ = j / seg
                    ww = w * (1 - s_ ** 2.2) + 1e-4 * height
                    cx, cy, cz = bx + tx * s_ ** 2, by + ty * s_ ** 2, h * (s_ - .18 * (bend / h) * s_ ** 2)
                    V += [(cx - ww * math.cos(fa), cy - ww * math.sin(fa), cz), (cx + ww * math.cos(fa), cy + ww * math.sin(fa), cz)]
                    U += [s_, s_]
                    if j:
                        q = i0 + 2 * j
                        F.append((q - 2, q - 1, q + 1, q))
            raw.append((np.array(V, "f4"), np.array(F, "i4"), np.array(U, "f4")))
            if n <= 2000:
                continue
            me = bpy.data.meshes.new("tuft")
            me.from_pydata(V, [], F)
            _attr(me, "up", "FLOAT", U)
            kinds.append(self._obj(me, "tuft", mat=m))
        # as many tufts to a stretch of the picture as to any other: the step from one to the next grows with distance
        d0 = max(1.0, y[0] + 4 * height)
        d1 = d0 + y[1] - y[0]
        yy = d0 * (d1 / d0) ** r.uniform(0, 1, n) - d0 + y[0]
        k = np.clip((yy - y[0] + d0) / d1, .12, 1)
        xx = (x[0] + x[1]) / 2 + r.uniform(-.5, .5, n) * (x[1] - x[0]) * k
        big = 1 + 1.6 * k ** 2
        P = np.stack([xx, yy, np.full(n, float(z))], 1)
        patch = noise3(P[:, :2] / (height * 9), seed + 1)
        s_ = np.stack([big, big, .8 + .28 * patch + r.uniform(-.12, .12, n)], 1)
        turn = r.uniform(-.5, .5, n)
        if n > 2000:
            return self.scatter(kinds, P, s_, turn=turn, name="meadow")
        # a few tufts, close to: one mesh of them all (tufts that overlap are far dearer to look through one by one), and it can sway
        V, F, U, m0 = [], [], [], 0
        for i in range(n):
            v, f, u_ = raw[i % len(raw)]
            v, c, s1 = v * s_[i], math.cos(turn[i]), math.sin(turn[i])
            V.append(np.stack([v[:, 0] * c - v[:, 1] * s1, v[:, 0] * s1 + v[:, 1] * c, v[:, 2]], 1) + P[i])
            F.append(f + m0)
            U.append(u_)
            m0 += len(v)
        V, U = np.concatenate(V), np.concatenate(U)
        me = bpy.data.meshes.new("meadow")
        me.from_pydata(V.tolist(), [], np.concatenate(F).tolist())
        _attr(me, "up", "FLOAT", U)
        o = self._obj(me, "meadow", mat=m)
        if wind:
            q = V[:, 0] / (height * 1.6) + V[:, 1] / (height * 2.3)
            own = noise3(V[:, :2] / (height * .12), seed + 2)
            to = np.array((*(np.array(lean) / (np.linalg.norm(lean) or 1)), 0.0))
            self.deform(o, lambda t, W: W + (wind * height * .16 * U ** 2 * (np.sin(1.5 * t - q * 3) + .45 * np.sin(4.1 * t + 5 * own)))[:, None] * to)
        return o

    # -------------------------------------------------------------- the surroundings
    def env(self, parts, seen=None):
        """What surrounds the scene, lights it and is reflected in it: a list, added together, of
          ("sky", "name", strength, turn)          a photographed sky from media/ (lockstep find <video> hdri ...)
          ("dome", (x, y, z), width, colour, k)    a soft light from that direction; width 0.1 a window, 1 half the sky
          ("glow", (x, y, z), width, colour, k)    the glow round a low sun: brightest there, fading with no edge anywhere
          ("strip", (x, y, z), (w, h), colour, k)  a tall or wide panel that way, soft at its edges: a window, a lamp
          ("live", fn, (w, h), k)                  a sky that moves: fn(t) -> [h, w, 3] linear light all round, bottom row first,
                                                   its middle along +x, as a Light draws it (engine/light/aurora.cpp)
          ("ramp", [(degrees up, colour), ...], k) a sky by height: S.env([("ramp", [(-2, "#0a0a14"), (0, "#ff9a5a"), (20, "#2a2050")], 1)])
        seen: what the camera sees instead, a colour or a list of the same kind (None: it sees the surroundings). S.film()
        reflects `parts`, so a bubble can carry a bright sky in front of a dark one."""
        from stage import _rgb
        nt = self.scene.world.node_tree
        nt.nodes.clear()
        N = Nodes(nt)
        bg = N.new("ShaderNodeBackground", out=None)
        d = N.new("ShaderNodeTexCoord", out="Generated")
        fl = None
        if seen is not None:
            self._env = None if isinstance(seen, str) else list(seen)
            fl = N.new("ShaderNodeBackground", _in=((*_rgb(seen), 1) if self._env is None else self._env_light(N, d),))
        self._env = list(parts)
        N.set(bg.inputs[0], self._env_light(N, d))
        sh = bg.outputs[0]
        if fl is not None:
            sh = N.new("ShaderNodeMixShader", _in=(N.new("ShaderNodeLightPath", out="Is Camera Ray"), sh, fl))
        nt.links.new(sh, N.new("ShaderNodeOutputWorld", out=None).inputs[0])

    def _env_light(self, N, d):
        """The light arriving from direction d (a node output), as a colour that can be brighter than white."""
        from stage import _rgb
        total = None
        for kind, *a in self._env:
            if kind == "sky":
                name, k, turn = a[0], a[1] if len(a) > 1 else 1.0, a[2] if len(a) > 2 else 0.0
                if callable(k):                                                       # light that comes or goes: k(t)
                    fn, k = k, N.value(k(self.start))
                    self.on_frame(lambda t, sock=k, fn=fn: setattr(sock, "default_value", float(fn(t))))
                e = N.nt.nodes.new("ShaderNodeTexEnvironment")
                e.image = bpy.data.images.load(name if "/" in name else str(self._media(name, (".hdr", ".exr"))), check_existing=True)
                m = N.nt.nodes.new("ShaderNodeMapping")
                m.inputs["Rotation"].default_value[2] = turn
                N.set(m.inputs[0], d)
                N.set(e.inputs[0], m.outputs[0])
                c = N.scale(e.outputs[0], k)
            elif kind == "live":
                fn, size, k = a[0], a[1], a[2] if len(a) > 2 else 1.0
                im, put = self.picture("live", np.zeros((size[1], size[0], 3), "f4"))
                self.on_frame(lambda t, put=put, fn=fn: put(fn(t)))
                e = N.nt.nodes.new("ShaderNodeTexEnvironment")
                e.image = im
                N.set(e.inputs[0], d)
                c = N.scale(e.outputs[0], k)
            elif kind == "ramp":
                stops, k = a[0], a[1] if len(a) > 1 else 1.0
                r = N.nt.nodes.new("ShaderNodeValToRGB")
                r.color_ramp.interpolation = "B_SPLINE" if len(stops) > 3 else "EASE"
                x = lambda deg: (math.sin(math.radians(deg)) + 1) / 2
                el = r.color_ramp.elements
                while len(el) < len(stops):
                    el.new(.5)
                for e, (deg, col) in zip(el, sorted(stops)):
                    e.position = x(deg)
                    e.color = (*_rgb(col), 1)
                N.set(r.inputs[0], N.math("MULTIPLY_ADD", N.new("ShaderNodeSeparateXYZ", out=2, _in=(N.vec("NORMALIZE", d),)), .5, .5))
                c = N.scale(r.outputs[0], k)
            else:
                at_, w, col, k = a
                v = Vector(at_).normalized()
                if kind == "glow":
                    x = N.dot(d, tuple(v))
                    f = N.math("EXPONENT", N.div(N.sub(x, 1.0), 1 - math.cos(min(math.pi, w * math.pi * .5))))
                elif kind == "dome":
                    x = N.dot(d, tuple(v))
                    f = N.step(x, math.cos(min(math.pi, w * math.pi * .75)), 1.0)
                else:
                    u = v.cross((0, 0, 1)).normalized() if abs(v.z) < .99 else Vector((1, 0, 0))
                    q = u.cross(v)
                    f = N.step(N.dot(d, tuple(v)), 0, .1)
                    for ax, s in ((u, w[0]), (q, w[1])):
                        f = N.mul(f, N.sub(1.0, N.step(N.math("ABSOLUTE", N.div(N.dot(d, tuple(ax)), N.math("MAXIMUM", N.dot(d, tuple(v)), .01))), s * .42, s * .5)))
                c = N.scale(tuple(_rgb(col)), N.mul(f, k))
            total = c if total is None else N.vec("ADD", total, c)
        return total

    def place(self, name, build, eye=(0, 0, 0), size=8192, samples=48, up=(-50, 62), wide=130, version=1):
        """A whole landscape for the price of one picture. build(S) makes it (meadow, scatter, lights, haze, env with
        its own sky); it is rendered once, all round from `eye`, kept in out/cg/_places/, and taken away again. Gives
        back an entry for S.env's lists: S.env(sky, seen=[place]). For whatever stays far off or out of focus while the
        camera works near something; what the camera travels through has to be built. up: from how many degrees
        below the horizon to how many above; wide: degrees across, ahead being +y; size: pixels all the way round."""
        p = self.project / "out/cg/_places" / f"{name}-{version}.exr"
        if not p.exists():
            import time
            t0 = time.time()
            old = {q: q.hide_render for q in bpy.data.objects}
            for q in old:
                q.hide_render = True                                 # the shot's own things are not in the view
            keep = (self._env, self._haze, self._cam_fn, self.cam, list(self._hooks), self.scene.world)
            self.scene.world = bpy.data.worlds.new("place")
            from stage import _nodes
            _nodes(self.scene.world)
            self._haze = None
            build(self)
            self._before(self.start)
            self._apply_haze()
            sc, c, r = self.scene, self.scene.cycles, self.scene.render
            cam = bpy.data.cameras.new("place")
            o = self._obj(cam, "place", loc=eye, rot=(math.pi / 2, 0, 0))
            cam.type, cam.panorama_type, cam.clip_end = "PANO", "EQUIRECTANGULAR", 1e5
            sc.camera = o
            r.engine, c.device, c.samples, c.use_adaptive_sampling, c.adaptive_threshold = "CYCLES", "CPU", samples, True, .02
            c.use_denoising, c.denoiser, c.max_bounces, c.sample_clamp_indirect = True, "OPENIMAGEDENOISE", 5, 6.0
            r.resolution_x, r.resolution_y, r.resolution_percentage = size, size // 2, 100
            r.use_border, r.use_crop_to_border = True, False
            r.border_min_x, r.border_max_x = .5 - wide / 720, .5 + wide / 720
            r.border_min_y, r.border_max_y = .5 + up[0] / 180, .5 + up[1] / 180
            f = r.image_settings
            f.file_format, f.color_mode, f.color_depth = "OPEN_EXR", "RGB", "16"
            p.parent.mkdir(parents=True, exist_ok=True)
            tmp = p.with_name(f"{p.stem}.part{os.getpid()}.exr")
            r.filepath = str(tmp)
            print(f"rendering the place '{name}' once, {size} px round", flush=True)
            bpy.ops.render.render(write_still=True)
            os.replace(tmp, p)
            print(f"  {time.time() - t0:.0f} s -> {p}", flush=True)
            for q in [q for q in bpy.data.objects if q not in old]:
                bpy.data.objects.remove(q)
            for q, h in old.items():
                q.hide_render = h
            r.use_border = False
            self._env, self._haze, self._cam_fn, self.cam, self._hooks, sc.world = keep
            sc.camera = self.cam
            self._mats.clear()                                       # its materials carry its haze
        return ("sky", str(p), 1.0, -math.pi / 2)                  # a camera looks ahead at the middle of its picture, a sky to the side

    def sky(self, height=8.0, turn=0.0, strength=1.0, haze=1.0, disc=False, sun=True, power=1.0):
        """A computed clear sky with the sun `height` degrees up (8: golden, 2: red, 45: noon, -2: dusk), at `turn`
        degrees from straight ahead (0 behind the subject, 90 to the right, 180 behind the camera), and the sun
        itself as a light. haze 1 clear, 4 dusty. Gives back the sun's light (None if sun=False)."""
        nt = self.scene.world.node_tree
        nt.nodes.clear()
        N = Nodes(nt)
        s = N.new("ShaderNodeTexSky", out=None, sky_type="MULTIPLE_SCATTERING")
        s.sun_disc, s.sun_elevation, s.sun_rotation, s.aerosol_density = disc, math.radians(height), math.radians(turn), haze
        bg = N.new("ShaderNodeBackground", out=None, _in=(s.outputs[0], 0.12 * strength))
        nt.links.new(bg.outputs[0], N.new("ShaderNodeOutputWorld", out=None).inputs[0])
        self._env = None
        if not sun or height < -1:
            return None
        a, e = math.radians(turn), math.radians(max(height, 1))
        d = Vector((math.sin(a) * math.cos(e), math.cos(a) * math.cos(e), math.sin(e)))
        warm = np.clip((height + 2) / 40, 0, 1) ** .6
        col = "#%02x%02x%02x" % (255, int(120 + 125 * warm), int(45 + 190 * warm))
        return self.light(self.center + d * self.size * 30, to=self.center, kind="sun", color=col, power=power, size=.8)

    def haze(self, density=0.02, height=None, color="#8fa6c8", sun=None, sun_color="#ffb066", sun_power=2.0, base=0.0):
        """Air. What is far fades into `color`; with height, the air thins above base (mist lying on a field); with
        sun=(x, y, z), a direction, it glows towards the sun. density: how much is lost in one `size` of distance. It is worked
        out per ray instead of being traced as a volume, so it costs nothing and has no grain. Call it last:
        materials made after it are clear of it."""
        self._haze = dict(density=density / self.size, height=height, color=color, sun=sun, sun_color=sun_color, sun_power=sun_power, base=base)

    def _apply_haze(self):
        from stage import _rgb
        h = self._haze
        if not h:
            return
        for m in bpy.data.materials:
            nt = m.node_tree
            if not nt or m.get("no_haze"):
                continue
            out = next((n for n in nt.nodes if n.type == "OUTPUT_MATERIAL" and n.inputs[0].is_linked), None)
            if out is None:
                continue
            N = Nodes(nt)
            old = out.inputs[0].links[0].from_socket
            geo = N.new("ShaderNodeNewGeometry", out=None)
            dist = N.new("ShaderNodeCameraData", out="View Distance")
            tau = N.mul(dist, h["density"])
            back = geo.outputs["Incoming"]                           # from the surface back to the eye
            if h["height"]:
                z1 = N.new("ShaderNodeSeparateXYZ", out=2, _in=(geo.outputs["Position"],))
                dz = N.mul(N.new("ShaderNodeSeparateXYZ", out=2, _in=(back,)), dist)          # eye height above the surface
                H = h["height"]
                a = N.math("EXPONENT", N.div(N.sub(h["base"], z1), H))
                x = N.div(dz, H)
                safe = N.math("MULTIPLY_ADD", N.math("LESS_THAN", N.math("ABSOLUTE", x), 1e-3), 2e-3, x)
                tau = N.mul(tau, N.math("MINIMUM", N.mul(a, N.div(N.sub(1.0, N.math("EXPONENT", N.mul(safe, -1.0))), safe)), 40.0))
            f = N.sub(1.0, N.math("EXPONENT", N.mul(tau, -1.0)))
            f = N.mul(f, N.new("ShaderNodeLightPath", out="Is Camera Ray"))
            col = tuple(_rgb(h["color"]))
            if h["sun"]:
                c = N.math("MAXIMUM", N.mul(N.dot(back, tuple(Vector(h["sun"]).normalized())), -1.0), 0.0)
                g = N.add(N.mul(N.pow(c, 6.0), .35), N.mul(N.pow(c, 60.0), .65))
                col = N.vec("ADD", col, N.scale(tuple(_rgb(h["sun_color"])), N.mul(g, h["sun_power"])))
            em = N.new("ShaderNodeEmission", _in=(col, 1.0))
            nt.links.new(N.new("ShaderNodeMixShader", _in=(f, old, em)), out.inputs[0])

    # -------------------------------------------------------------- a film a few hundred nanometres thick
    def flow(self, t0, t1, size=(1536, 768), rate=0.010, warm=2.2, **k):
        """Swirling thickness for S.film(): jets, storms and filaments, simulated once (minutes, on the processor),
        kept in out/cg/_sim/ and shared by every shot that asks for the same thing. t0..t1: seconds of the video;
        rate: how far it moves in a frame; warm: how long it has been stirred before t0; seed, jets, speed, eddies,
        buoyancy: see engine/sim/film.py."""
        import hashlib
        import re
        f0, f1 = math.floor(t0 * FPS), math.ceil(t1 * FPS)
        spec = dict(size=list(size), rate=rate, warm=warm, n=f1 - f0 + 1, **k)
        code = Path(__file__).resolve().parent.parent / "sim/film.py"
        key = hashlib.sha1((json.dumps(spec, sort_keys=True) + re.search(r"^VERSION = (\d+)", code.read_text(), re.M)[1]).encode()).hexdigest()[:12]
        d = self.project / "out/cg/_sim" / key
        if not (d / "done").exists():
            d.mkdir(parents=True, exist_ok=True)
            print(f"simulating {spec['n']} frames of flow at {size[0]} x {size[1]} -> {d}", flush=True)
            env = {k_: v for k_, v in os.environ.items() if not k_.startswith("PYTHON")}
            subprocess.run([os.environ.get("LOCKSTEP_PYTHON", "python3"), str(code), str(d), json.dumps(spec)], check=True, env=env)
        return lambda t: np.load(d / f"{int(np.clip(round((t - self.moved) * FPS) - f0, 0, spec['n'] - 1)):05d}.npy").astype("f4")

    def picture(self, name, a):
        """A numpy array [rows from the bottom, columns, 1 or 3] as an image for a shader; gives back the image and a
        function that replaces its contents."""
        a = np.asarray(a, "f4")
        h, w = a.shape[:2]
        im = bpy.data.images.new(name, w, h, alpha=False, float_buffer=True, is_data=True)
        buf = np.ones((h, w, 4), "f4")

        def put(a):
            buf[..., :3] = np.asarray(a, "f4").reshape(h, w, -1)
            im.pixels.foreach_set(buf.ravel())
            im.update()
            im.update_tag()
        put(a)
        return im, put

    def lens(self, light=None, gain=1.0, n=1.333, name="lens"):
        """Drops of water, without noise: what a clear ball shows is worked out, not sampled. Each point of it looks at the
        surroundings (S.env, or `light`, a list like it) along the line bent twice by a ball of index n, which is why a drop holds
        the view upside down, and mirrors them at its edge. For thousands of small drops (S.points) that a denoiser would
        smear into cloud. Put the light to be caught in the list: a ("glow", ...) low behind them makes every one a spark."""
        from stage import _nodes
        m = bpy.data.materials.new(name)
        nt = _nodes(m)
        nt.nodes.clear()
        N = Nodes(nt)
        g = N.new("ShaderNodeNewGeometry", out=None).outputs
        c = N.math("MAXIMUM", N.dot(g["Normal"], g["Incoming"]), 0.0)
        side = N.vec("SUBTRACT", g["Normal"], N.scale(g["Incoming"], c))                 # across the line of sight, as long as the sine
        s = N.math("MINIMUM", N.vec("LENGTH", side, out=1), .999)
        turn = N.mul(N.sub(N.math("ARCSINE", s), N.math("ARCSINE", N.div(s, n))), 2.0)
        d = N.vec("SUBTRACT", N.scale(g["Incoming"], N.mul(N.math("COSINE", turn), -1.0)), N.scale(side, N.div(N.math("SINE", turn), N.math("MAXIMUM", s, 1e-4))))
        f = N.math("MULTIPLY_ADD", N.pow(N.sub(1.0, c), 5.0), .98, .02)
        if light is not None:
            env, self._env = self._env, light
        through, off = self._env_light(N, d), self._env_light(N, N.new("ShaderNodeTexCoord", out="Reflection"))
        if light is not None:
            self._env = env
        em = N.new("ShaderNodeEmission", _in=(N.vec("ADD", N.scale(through, N.sub(1.0, f)), N.scale(off, f)), gain))
        nt.links.new(em, N.new("ShaderNodeOutputMaterial", out=None).inputs[0])
        m["no_haze"] = True
        return m

    def film(self, field, thin=120.0, thick=700.0, tile=1, gain=1.0, light=None, n=1.333, pole=(0, 0, 1), limb=1.0, vary=0.0, fade=0.0, cap=(.66, .86), name="film"):
        """A soap film (n=1.33) or an oil slick (n=1.5), coloured by nothing but its thickness in nanometres: 0 black,
        100 silver, 200 gold, 270 magenta, 330 blue, 400 green, then paler orders. field: a function of t from
        S.flow(), or an array 0..1, wrapped on the object by longitude and latitude about its own z; it runs from
        `thin` to `thick`. It reflects S.env() directly, with no sampling, so it is free of noise at a few samples; it
        does not mirror objects. limb: the most it may return at its edge, where it is
        seen edge on (1 as in life, 0.2 for a planet's soft limb). vary: for many bubbles sharing it, how different each
        is, 0..1 (its own part of the flow, its own thickness, some further drained, its horizon a little higher or lower). fade: a distance over which it pales
        into the air (0: never), so a crowd has near and far. cap: how near the poles (|z|) the
        map gives way to a flat patch. gain: brighter than real life (a film returns at most 8 % of the light).
        Gives back the material and its dials, each a value to animate in pose(t) (d["drain"].default_value = ...):
        thin, thick; drain 0..1, how much thinner the top is than the bottom; black, how far down the black film
        reaches (2 none, 1 the top, 0 half way, -1 all of it), ink, how far that edge runs out into lobes and
        pools (0 a level line, .6 like ink in water; churn, set to a slow function of t, keeps them turning over) and band, how wide the silver under it is; hole, radians torn open round `pole`; gain."""
        sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "sim"))
        import film as F
        from stage import _nodes
        m = bpy.data.materials.new(name)
        nt = _nodes(m)
        nt.nodes.clear()
        N = Nodes(nt)
        get_ = field if callable(field) else (lambda t: field)
        img, put = self.picture(name + "-h", get_(self.start))
        if callable(field):
            self.on_frame(lambda t: put(get_(t)))
        lut, _ = self.picture(name + "-lut", F.colours(n=n))
        dial = {}
        for k, v in (("thin", thin), ("thick", thick), ("drain", 0.0), ("black", 2.0), ("gain", gain), ("hole", 0.0), ("ink", 0.0), ("churn", 0.0), ("band", .22)):
            dial[k] = N.value(v)
            self.track(dial[k])
        p = N.vec("NORMALIZE", N.new("ShaderNodeTexCoord", out="Object"))
        xyz = N.new("ShaderNodeSeparateXYZ", out=None, _in=(p,)).outputs
        u = N.add(N.div(N.math("ARCTAN2", xyz[1], xyz[0]), 2 * math.pi), .5)
        v = N.div(N.math("ARCCOSINE", N.mul(xyz[2], -1.0)), math.pi)
        own = N.mul(N.new("ShaderNodeObjectInfo", out="Random"), vary) if vary else 0.0
        if vary:
            u, v = N.math("MULTIPLY_ADD", own, 7.31, u), N.math("MULTIPLY_ADD", own, 3.17, v)

        def look(uv):
            tx = N.new("ShaderNodeTexImage", out=None, image=img, interpolation="Cubic", extension="REPEAT")
            N.set(tx.inputs[0], uv)
            return N.new("ShaderNodeSeparateColor", _in=(tx.outputs[0],))
        h01 = look(N.new("ShaderNodeCombineXYZ", _in=(N.mul(u, float(tile)), N.mul(v, float(tile)))))
        # near the poles a map pinches into a star: there the same field is laid on flat, and the two are eased together
        k = 1.12 * tile / (2 * math.pi)
        south = N.math("LESS_THAN", xyz[2], 0.0)
        flat = look(N.new("ShaderNodeCombineXYZ", _in=(N.math("MULTIPLY_ADD", xyz[0], k, .31), N.add(N.math("MULTIPLY_ADD", xyz[1], 2 * k, .27), N.mul(south, .41)))))
        cap_ = N.step(N.math("ABSOLUTE", xyz[2]), *cap)
        h01 = N.add(N.mul(h01, N.sub(1.0, cap_)), N.mul(flat, cap_))
        nm = N.math("MULTIPLY_ADD", h01, N.sub(dial["thick"], dial["thin"]), dial["thin"])
        if vary:
            nm = N.mul(nm, N.math("MULTIPLY_ADD", N.math("FRACT", N.mul(own, 13.7)), .7 * vary, 1 - .35 * vary))
        nm = N.mul(nm, N.sub(1.0, N.mul(N.add(dial["drain"], N.mul(N.math("FRACT", N.mul(own, 29.3)), .6)) if vary else dial["drain"], N.pow(N.math("MULTIPLY_ADD", xyz[2], .5, .5), 1.4))))
        # the black film: a cap a few molecules thick that spreads from the top, its edge sharp, and silver all along it
        blot = N.new("ShaderNodeTexNoise", _in=(p, dial["churn"], 1.7, 1.5, .5, 2.0, 0.0, 1.1), noise_dimensions="4D")
        e = N.sub(N.add(N.add(xyz[2], N.mul(N.sub(h01, .5), .08)), N.mul(N.sub(blot, .5), dial["ink"])), dial["black"])
        cap, by = N.step(e, 0.0, .015), N.step(e, N.sub(-.02, dial["band"]), -.02)
        nm = N.add(N.mul(nm, N.sub(1.0, by)), N.mul(by, 104.0))
        nm = N.add(N.mul(nm, N.sub(1.0, cap)), N.mul(cap, 6.0))
        geo = N.new("ShaderNodeNewGeometry", out=None)
        c = N.math("ABSOLUTE", N.dot(geo.outputs["Normal"], geo.outputs["Incoming"]))
        lt = N.new("ShaderNodeTexImage", out=None, image=lut, extension="EXTEND")
        N.set(lt.inputs[0], N.new("ShaderNodeCombineXYZ", _in=(N.div(nm, F.NM), c)))
        R = lt.outputs[0] if limb >= 1 else N.vec("MINIMUM", lt.outputs[0], (limb,) * 3)
        if light is not None:
            env, self._env = self._env, light
        mirror = N.new("ShaderNodeTexCoord", out="Reflection")
        if vary:
            mirror = N.vec("NORMALIZE", N.vec("ADD", mirror, N.new("ShaderNodeCombineXYZ", _in=(0.0, 0.0, N.mul(N.sub(N.math("FRACT", N.mul(own, 53.1)), .5), 1.0 * vary)))))
        L = self._env_light(N, mirror)
        if light is not None:
            self._env = env
        far = N.math("EXPONENT", N.div(N.new("ShaderNodeCameraData", out="View Distance"), -fade)) if fade else 1.0
        em = N.new("ShaderNodeEmission", _in=(N.vec("MULTIPLY", R, L), N.mul(dial["gain"], far) if fade else dial["gain"]))
        through = N.vec("SUBTRACT", (1, 1, 1), R)
        add = N.new("ShaderNodeAddShader", _in=(em, N.new("ShaderNodeBsdfTransparent", _in=(through,))))
        a = N.math("ARCCOSINE", N.math("MINIMUM", N.dot(p, tuple(Vector(pole).normalized())), 1.0))
        rag = N.mul(N.sub(N.new("ShaderNodeTexNoise", _in=(p, None, 9.0, 3.0)), .5), N.math("MINIMUM", N.mul(dial["hole"], .16), .10))
        open_ = N.math("LESS_THAN", N.add(a, rag), dial["hole"])
        sh = N.new("ShaderNodeMixShader", _in=(open_, add, N.new("ShaderNodeBsdfTransparent")))
        nt.links.new(sh, N.new("ShaderNodeOutputMaterial", out=None).inputs[0])
        m["no_haze"] = True
        self.film_nodes = (N, dict(h=h01, nm=nm, p=p, xyz=xyz, shader=add))
        return m, dial
