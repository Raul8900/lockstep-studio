'use strict';
/* =====================================================================
   kit3d.js — things built in code for a 3D world: no downloaded models, no
   generated imagery. Everything here is three.js shapes, materials and maths,
   posed from t, so it renders the same every time.

   Inside world3d(async (T, w) => { … }) every helper below is on w:

     w.studio({ color: 'bg', floor: '#1b2230' })        a seamless stage: floor, fog, soft key light, shadows
     const cell = w.capsule(0.6, 2.2, 'good', { at: [0, 1.2, 0], toon: true })    a shape, placed
     const word = w.label('3.8 cm', { size: 0.5, color: 'accent' })                text standing in the world
     const path = w.line([[0, 0, 0], [2, 1, 0], [4, 0, 0]], { color: 'accent' })   a tube that draws itself on
     const dots = w.instances(new T.SphereGeometry(0.05, 12, 8), w.glow('good'), 400)
     const pic = await w.picture('fleming-lab', { width: 2.4, at: [0, 1.6, -2] })  a real photograph, framed, in the world

     return (t) => {                                   // set every pose from t
       cell.rotation.y = t * 0.4;
       word.scale.setScalar(pop3(t, c.num));
       path.draw(tw(t, c.a, c.b));
     };

   Edges are bevelled in a film world (o.bevel, metres; default 2% of the smallest side, 0 for toon
   shapes): a rounded edge catches a line of light from the rim, which is most of the difference
   between a primitive and an object.

   People are built per video as jointed characters (joint groups posed from t) in the video's
   components.js, or loaded as a licensed rigged glTF (w.model); .claude/skills/explainer-video/
   reference/characters.md has the method and the bar.
   ===================================================================== */

/* a scale that pops from 0 to 1 at t0 (overshooting a little), for things that appear */
const pop3 = (t, t0, d = 0.45) => (t <= t0 ? 0.0001 : Math.max(0.0001, E.outBack(clamp((t - t0) / d))));

/* a box with rounded edges and corners: a subdivided box whose vertices are pulled onto a rounded
   shell (as three.js's RoundedBoxGeometry does), with the subdivisions packed into the rounded band */
function _roundedBox(T, sx, sy, sz, r, seg = 3) {
  r = Math.max(0, Math.min(r, sx / 2, sy / 2, sz / 2) - 1e-5);
  const n = seg * 2 + 1, g = new T.BoxGeometry(sx, sy, sz, n, n, n), P = g.attributes.position, Nm = g.attributes.normal;
  const half = [sx / 2, sy / 2, sz / 2], v = new T.Vector3(), inner = new T.Vector3(), d = new T.Vector3();
  const remap = (x, h) => {                          // uniform grid -> seg steps across each rounded band, one across the middle
    const k = Math.round((x / (2 * h) + 0.5) * n);
    if (k <= seg) return -h + r * (k / seg);
    if (k >= seg + 1) return h - r * ((n - k) / seg);
    return x;
  };
  for (let i = 0; i < P.count; i++) {
    v.set(remap(P.getX(i), half[0]), remap(P.getY(i), half[1]), remap(P.getZ(i), half[2]));
    inner.set(Math.max(-half[0] + r, Math.min(half[0] - r, v.x)), Math.max(-half[1] + r, Math.min(half[1] - r, v.y)), Math.max(-half[2] + r, Math.min(half[2] - r, v.z)));
    d.subVectors(v, inner);
    if (d.lengthSq() > 1e-12 && r > 0) { d.normalize(); v.copy(inner).addScaledVector(d, r); Nm.setXYZ(i, d.x, d.y, d.z); }
    P.setXYZ(i, v.x, v.y, v.z);
  }
  P.needsUpdate = true; Nm.needsUpdate = true;
  return g;
}
/* a cylinder (or a tapered one: r at the bottom, r2 at the top) with rounded rims, turned on a lathe */
function _roundedCyl(T, r, r2, h, b, radial = 48, seg = 4) {
  b = Math.max(0, Math.min(b, r * 0.5, r2 * 0.5, h / 2 - 1e-5));
  const pts = [new T.Vector2(0, -h / 2)];
  const arc = (cx, cy, a0, a1) => { for (let i = 0; i <= seg; i++) { const a = a0 + (a1 - a0) * i / seg; pts.push(new T.Vector2(cx + Math.cos(a) * b, cy + Math.sin(a) * b)); } };
  arc(r - b, -h / 2 + b, -Math.PI / 2, 0);
  arc(r2 - b, h / 2 - b, 0, Math.PI / 2);
  pts.push(new T.Vector2(0, h / 2));
  const g = new T.LatheGeometry(pts, radial);
  g.computeVertexNormals();
  return g;
}

/* ---------- the kit ---------- */
function kit3d(T, w, world) {
  const filmWorld = !!(world && world.o && world.o.film);
  const bevelOf = (o, dims) => (o.toon || o.glow ? (o.bevel || 0) : o.bevel != null ? o.bevel : filmWorld ? 0.02 * Math.min(...dims) : 0);
  const scene = w.scene;
  const col = (c, fb) => new T.Color(c == null ? fb : (COL[c] || c));
  const _toonRamp = (() => { const d = new Uint8Array([70, 70, 70, 255, 160, 160, 160, 255, 255, 255, 255, 255]); const t = new T.DataTexture(d, 3, 1, T.RGBAFormat); t.minFilter = t.magFilter = T.NearestFilter; t.needsUpdate = true; return t; })();
  const toon = (c, o = {}) => new T.MeshToonMaterial(Object.assign({ color: col(c, '#ffffff'), gradientMap: _toonRamp }, o));
  const material = (c, o = {}) => (o.glow ? w.glow(c, o.glow === true ? 2 : o.glow) : o.toon ? toon(c) : w.mat(c, o.mat || {}));
  const place = (mesh, o = {}) => {
    if (o.at) mesh.position.set(o.at[0], o.at[1], o.at[2]);
    if (o.rot) mesh.rotation.set(o.rot[0], o.rot[1], o.rot[2]);
    mesh.traverse((m) => { if (m.isMesh) { m.castShadow = o.shadow !== false; m.receiveShadow = o.shadow !== false; } });
    (o.parent || scene).add(mesh);
    if (o.outline) outline(mesh, o.outline === true ? '#000000' : o.outline);
    return mesh;
  };
  /* a dark inverted shell round a mesh: the cartoon outline */
  function outline(obj, color = '#000000', thick = 0.04) {
    const m = new T.MeshBasicMaterial({ color: col(color), side: T.BackSide });
    const shells = [];
    obj.traverse((o) => { if (o.isMesh && !o.userData.shell) shells.push(o); });
    for (const o of shells) {
      const s = new T.Mesh(o.geometry, m); s.userData.shell = true;
      o.geometry.computeBoundingSphere();
      s.scale.setScalar(1 + thick / Math.max(0.05, o.geometry.boundingSphere.radius));
      o.add(s);
    }
    return obj;
  }
  const kit = {
    toon, outline,
    /* shapes, placed: o.at, o.rot, o.toon, o.glow, o.outline, o.parent, o.mat (extra material settings) */
    box(size, c, o = {}) {
      const b = bevelOf(o, size);
      return place(new T.Mesh(b > 0 ? _roundedBox(T, size[0], size[1], size[2], b, o.bevelSegments || 3) : new T.BoxGeometry(size[0], size[1], size[2]), material(c, o)), o);
    },
    ball(r, c, o = {}) { return place(new T.Mesh(new T.SphereGeometry(r, 48, 32), material(c, o)), o); },
    cyl(r, h, c, o = {}) {
      const r2 = o.r2 == null ? r : o.r2, b = bevelOf(o, [r * 2, h]);
      return place(new T.Mesh(b > 0 && r2 > 0 ? _roundedCyl(T, r, r2, h, b, 48, o.bevelSegments || 4) : new T.CylinderGeometry(r2, r, h, 48), material(c, o)), o);
    },
    capsule(r, len, c, o = {}) { return place(new T.Mesh(new T.CapsuleGeometry(r, len, 12, 32), material(c, o)), o); },
    cone(r, h, c, o = {}) { return place(new T.Mesh(new T.ConeGeometry(r, h, 48), material(c, o)), o); },
    torus(r, tube, c, o = {}) { return place(new T.Mesh(new T.TorusGeometry(r, tube, 24, 64), material(c, o)), o); },
    group(o = {}) { return place(new T.Group(), o); },

    /* a seamless stage for motion graphics: the floor runs into fog of the same colour, so there is no
       horizon; soft image-based light, a key light with soft shadows. o.color (background), o.floor */
    studio(o = {}) {
      const bg = o.color == null ? STYLE.bg : (COL[o.color] || o.color);
      w.background(bg); w.fog(bg, o.near || 9, o.far || 32);
      w.room(o.env == null ? 0.55 : o.env);
      w.ground({ color: o.floor || mixToHex(bg, '#ffffff', 0.06), roughness: 0.95 });
      w.sun({ dir: o.light || [3, 7, 4], intensity: o.intensity || 2.2, area: o.area || 8 });
      w.ambient('#ffffff', 0.15);
    },

    /* text standing in the world (a card that always faces the camera unless o.flat): size is its
       height in metres; o.color, o.weight, o.font (F.disp), o.outline (dark rim, default on) */
    label(str, o = {}) {
      const px = 160, font = fontCSS(o.weight || 900, px, o.font || F.disp), c = document.createElement('canvas'), g = c.getContext('2d');
      g.font = font; const tw0 = Math.ceil(g.measureText(str).width) + 60;
      c.width = tw0; c.height = Math.round(px * 1.45);
      g.font = font; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
      if (o.outline !== false) { g.strokeStyle = 'rgba(0,0,0,0.85)'; g.lineWidth = px * 0.12; g.strokeText(str, tw0 / 2, c.height / 2); }
      g.fillStyle = o.color == null ? COL.ink : (COL[o.color] || o.color); g.fillText(str, tw0 / 2, c.height / 2);
      const tex = new T.CanvasTexture(c); tex.colorSpace = T.SRGBColorSpace; tex.anisotropy = 8;
      const h = o.size || 0.4, wd = h * c.width / c.height;
      const obj = o.flat
        ? new T.Mesh(new T.PlaneGeometry(wd, h), new T.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, side: T.DoubleSide }))
        : new T.Sprite(new T.SpriteMaterial({ map: tex, depthWrite: false }));
      if (!o.flat) obj.scale.set(wd, h, 1);
      obj.userData.baseScale = [obj.scale.x, obj.scale.y];
      return place(obj, Object.assign({ shadow: false }, o));
    },

    /* a tube along points that draws itself on: line.draw(k), k 0..1. o.color, o.radius, o.glow */
    line(points, o = {}) {
      const curve = new T.CatmullRomCurve3(points.map((p) => new T.Vector3(p[0], p[1], p[2])), false, 'catmullrom', o.tension == null ? 0.5 : o.tension);
      const segs = o.segments || 200, geo = new T.TubeGeometry(curve, segs, o.radius || 0.025, 10, false);
      const mesh = place(new T.Mesh(geo, o.glow === false ? w.mat(o.color || 'accent') : w.glow(o.color || 'accent', o.glow || 1.6)), Object.assign({ shadow: false }, o));
      const per = geo.index.count / segs;
      mesh.draw = (k) => { geo.setDrawRange(0, Math.round(segs * clamp(k)) * per); return mesh; };
      mesh.curve = curve; mesh.draw(o.drawn == null ? 1 : o.drawn);
      return mesh;
    },

    /* an arrow from a to b that grows from a: arrow.grow(k) */
    arrow(a, b, o = {}) {
      const g = new T.Group(), A = new T.Vector3(...a), B = new T.Vector3(...b), d = B.clone().sub(A), L = d.length(), r = o.radius || 0.04;
      const mat = o.glow ? w.glow(o.color || 'accent', o.glow) : w.mat(o.color || 'accent');
      const shaft = new T.Mesh(new T.CylinderGeometry(r, r, 1, 16), mat), head = new T.Mesh(new T.ConeGeometry(r * 2.6, r * 6, 20), mat);
      g.add(shaft); g.add(head);
      g.position.copy(A); g.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), d.clone().normalize());
      g.grow = (k) => {
        const len = Math.max(0.0001, L * clamp(k)), hl = Math.min(r * 6, len);
        shaft.scale.set(1, Math.max(0.0001, len - hl), 1); shaft.position.y = (len - hl) / 2;
        head.position.y = len - hl / 2; head.scale.setScalar(k <= 0 ? 0.0001 : 1);
        return g;
      };
      g.grow(o.grown == null ? 1 : o.grown);
      return place(g, Object.assign({ shadow: false }, o, { at: null }));
    },

    /* many copies of one shape, each placed every frame: dots.set(i, [x, y, z], scale, [rx, ry, rz]) then dots.commit() */
    instances(geo, mat, n) {
      const mesh = new T.InstancedMesh(geo, mat, n), m = new T.Matrix4(), q = new T.Quaternion(), e = new T.Euler(), p = new T.Vector3(), s = new T.Vector3();
      mesh.castShadow = mesh.receiveShadow = true;
      mesh.set = (i, pos, sc = 1, rot = null) => {
        p.set(pos[0], pos[1], pos[2]); q.setFromEuler(rot ? e.set(rot[0], rot[1], rot[2]) : e.set(0, 0, 0));
        if (Array.isArray(sc)) s.set(sc[0], sc[1], sc[2]); else s.setScalar(Math.max(0.0001, sc));
        mesh.setMatrixAt(i, m.compose(p, q, s));
      };
      mesh.commit = () => { mesh.instanceMatrix.needsUpdate = true; };
      for (let i = 0; i < n; i++) mesh.set(i, [0, -1000, 0], 0.0001);
      mesh.commit();
      scene.add(mesh);
      return mesh;
    },

    /* a real photograph from media/ as a framed board in the world (graded like every picture):
       o.width (metres), o.at, o.rot, o.frame (colour; false for none), o.lit (true: lit by the scene's rig) */
    async picture(name, o = {}) {
      const file = CREDITS[name] && CREDITS[name].file ? 'project/media/' + CREDITS[name].file : `project/media/${name}.jpg`;
      const im = await new Promise((res, rej) => { const x = new Image(); x.onload = () => res(x); x.onerror = () => rej(new Error('no picture ' + file + ' — take one with lockstep find / take')); x.src = file; });
      const c = _graded(im, im.naturalWidth, im.naturalHeight, {});
      const tex = new T.CanvasTexture(c); tex.colorSpace = T.SRGBColorSpace; tex.anisotropy = 8;
      const wd = o.width || 2, ht = wd * im.naturalHeight / im.naturalWidth, g = new T.Group();
      /* o.lit: a print on a board in the scene, lit by its rig like everything round it (matt paper), so it never
         glows brighter than the world; the default is a backlit, unlit picture */
      const face = o.lit ? new T.MeshStandardMaterial({ map: tex, roughness: o.lit.roughness || 0.85, metalness: 0 }) : new T.MeshBasicMaterial({ map: tex, toneMapped: false });
      const pm = new T.Mesh(new T.PlaneGeometry(wd, ht), face); if (o.lit) pm.receiveShadow = true; g.add(pm);
      if (o.frame !== false) { const f = new T.Mesh(new T.BoxGeometry(wd + 0.08, ht + 0.08, 0.04), w.mat(o.frame || '#f2efe8')); f.position.z = -0.025; g.add(f); }
      g.size = [wd, ht];
      return place(g, o);
    },

    /* a person built by engine/human (python3 engine/human/build_human.py spec.json media/<name>.glb): a real
       body with skin, eyes, hair and clothes on one MakeHuman rig. Loaded at its built height (metres), its
       materials swapped for matt, lit, procedural ones by kind (skin, hair, cotton, denim, knit, wool, leather,
       canvas), and posed in code: p.set(pose) every frame. o: at, turn, look (overrides per material kind).
       Pose (radians; every field optional, 0 = standing straight with arms hanging):
         lean, side, twist         the spine: forward bend, sideways bend, turn of the chest (spread down it)
         head: {yaw, pitch, roll}  neck and head
         hips: {shift, tilt, turn} weight on one leg: shift moves the pelvis sideways (metres), tilt drops
                                    the free hip, turn rotates the pelvis
         arm: {l, r}: {down, fwd, out, twist, elbow, wrist, wristSide, curl, thumb, palm}
                                    down/fwd/out: where the upper arm points, in the chest's frame (unit-free,
                                    normalised; default {down: 1, out: 0.12, fwd: 0.04}); elbow bends the forearm
                                    forward; curl closes the fingers (0 open, 1 fist); palm [x, y, z]: where the
                                    palm faces, in the chest's frame (+x the figure's left, +z forward)
         leg: {l, r}: {fwd, out, knee, toe}  fwd/out swing the thigh; knee bends; the foot stays flat on the
                                    floor unless toe (lifts the heel)
       The lower foot is kept on the floor.
       Holding a prop (after p.set): p.palm(side) -> {center, normal, fingers, across, wrist} in world space;
       seat the prop against the palm along normal, then p.grasp(side, sdf, {only, thumb}) closes each finger
       and the thumb until it touches the prop's surface (sdf: world point -> signed distance; p.sdf.cylinder(
       centre, axis, r0, r1, height) for a cup or a hat's crown), so the fingers wrap it and never pass through. */
    async person(name, o = {}) {
      const m = await w.model(name, { at: o.at, turn: o.turn, shadows: true });
      /* three.js drops '.' from node names (foot.L → footL): names here are written as MakeHuman's */
      const san = (n) => n.replace(/[[\].:/]/g, ''), B = (n) => { const b = m.bones.get(san(n)); if (!b) throw new Error(`person ${name}: no bone ${n}`); return b; };
      /* the stylised look's sculpted hair: big locks that run with the combing (the builder's flow
         coordinates: u round the parting or the tie, v along the strands), each lock a rounded ridge with a
         groove between, two scales of lock (n1, n2 a turn), a little tone per lock; matt with one soft sheen.
         Periodic in u, so the seam never shows */
      const sculptHair = (n1, n2, wa = 1, depth = 1, con = 1) => ({ roughness: 0.78, specularIntensity: 0.35,  /* matt: dark hair stays dark under a cool rim, not a grey-blue sheen */ glsl: /* glsl */`
          float uu = UV.x, vv = 1.0 - UV.y, a = 6.2831853 * uu;
          vec2 pc = vec2(cos(a), sin(a));
          float wob = fbm4(pc * 1.6 + vec2(vv * 3.0, 0.0)) - 0.5, wob2 = fbm4(pc * 4.0 + vec2(0.0, vv * 7.0)) - 0.5;
          /* the locks, the bundles inside each lock and the strands all follow the same combing (one wobble, scaled
             with the count), so the inner lines run with the lock and never cross it as contour lines (wood grain) */
          float x1 = uu * ${n1.toFixed(1)} + wob * ${(0.9 * wa).toFixed(2)} + wob2 * 0.12;
          float x2 = uu * ${n2.toFixed(1)} + wob * ${(0.9 * wa * n2 / n1).toFixed(2)} + wob2 * ${(0.12 * n2 / n1).toFixed(2)};
          float x3 = uu * ${(n2 * 6).toFixed(1)} + wob * ${(0.9 * wa * n2 * 6 / n1).toFixed(2)} + wob2 * ${(0.12 * n2 * 6 / n1).toFixed(2)};
          /* each scale fades out where a pixel spans most of a lock (no moiré on a far figure) */
          float f1 = clamp(2.0 - fwidth(x1) * 4.0, 0.0, 1.0), f2 = clamp(2.0 - fwidth(x2) * 4.0, 0.0, 1.0), f3 = clamp(2.0 - fwidth(x3) * 3.0, 0.0, 1.0);
          /* a lock is a broad soft rounded mass with a narrow soft parting between it and the next: flat-topped,
             not the ridge of a carving */
          float g1 = fract(x1), g2 = fract(x2);
          float l1 = mix(0.75, smoothstep(0.0, 0.3, g1) * smoothstep(1.0, 0.7, g1), f1);
          float l2 = mix(0.7, smoothstep(0.0, 0.45, g2) * smoothstep(1.0, 0.55, g2), f2);
          float st = mix(0.5, hash11(mod(floor(x3), ${(n2 * 6).toFixed(1)}) + 7.7) * (0.6 + 0.4 * vnoise(vec2(floor(x3) * 0.37, vv * 9.0))), f3);
          float tone = hash11(mod(floor(x1), ${n1.toFixed(1)}) + 3.1) - 0.5;
          base *= mix(0.9, 0.83 + 0.11 * l1 + 0.04 * l2 + 0.08 * tone + 0.07 * (st - 0.5), ${con.toFixed(2)});
          rough = 0.8 - 0.03 * l1; h = ${(0.0013 * depth).toFixed(5)} * l1 + ${(0.0004 * depth).toFixed(5)} * l2 + ${(0.00012 * depth).toFixed(5)} * st;`, light: /* glsl */`
          float sh = pow(clamp(1.0 - abs(dot(N, V)), 0.0, 1.0), 3.0);
          outgoingLight += base * 0.04 * sh * length(outgoingLight);` });
      /* materials by kind */
      const fab = {
        skin: { roughness: 0.58, glsl: /* glsl */`
          /* the fine detail is in the body's texture (pores, creases); the noise only varies the sheen, sampled
             in three planes so it never streaks along a surface */
          float n = (fbm4(L.xy * 400.0) + fbm4(L.yz * 400.0) + fbm4(L.zx * 400.0)) / 3.0;
          rough = 0.62 + 0.08 * n; h = 0.00008 * n;`, light: /* glsl */`
          /* light that passes through skin: the shadow side is warmed, not greyed */
          float sss = pow(1.0 - abs(dot(N, V)), 2.0) * 0.06;
          outgoingLight += base * vec3(0.9, 0.35, 0.25) * sss * length(outgoingLight);` },
        hair: { roughness: 0.62, glsl: /* glsl */`
          float a = atan(L.x, L.z);
          float s = fbm4(vec2(a * 22.0, L.y * 9.0)), f = vnoise(vec2(a * 70.0 + s * 3.0, L.y * 12.0));
          float st = vnoise(vec2(a * 260.0 + s * 6.0, L.y * 30.0));
          base *= 0.72 + 0.3 * s + 0.12 * f + 0.1 * st * clamp(2.0 - length(fwidth(L)) * 260.0, 0.0, 1.0);
          rough = 0.45 + 0.2 * f; h = 0.0006 * (s + f);` , light: /* glsl */`
          /* the sheen of hair: a soft band where the light grazes the strands */
          float sh = pow(clamp(1.0 - abs(dot(N, V)), 0.0, 1.0), 3.0);
          outgoingLight += base * 0.25 * sh * length(outgoingLight);` },
        /* a beard: wavy locks running down, matt, low contrast (no long light streaks), a faint sheen */
        'hair:beard': { roughness: 0.75, glsl: /* glsl */`
          /* locks about a centimetre wide and three long (the angle round the body times ~0.1 m is the arc) */
          float a = atan(L.x, L.z);
          float w = fbm4(vec2(a * 12.0, L.y * 40.0));
          float c = fbm4(vec2(a * 30.0 + w * 2.0, L.y * 85.0 + w * 1.5));
          float lock = smoothstep(0.3, 0.7, c);
          base *= 0.82 + 0.16 * lock + 0.08 * w;
          rough = 0.74 + 0.08 * lock; h = 0.0012 * lock;`, light: /* glsl */`
          float sh = pow(clamp(1.0 - abs(dot(N, V)), 0.0, 1.0), 3.0);
          outgoingLight += base * 0.1 * sh * length(outgoingLight);` },
        'hair:sculpt': sculptHair(12, 36, 1, 0.5, 0.65),
        'hair:lock': sculptHair(10, 30),
        /* a sculpted beard: locks that wander more and stand less proud (no planks) */
        'hair:beardsculpt': sculptHair(26, 80, 3.0, 0.3, 0.4),
        'hair:mlock': sculptHair(6, 16, 1, 0.6, 0.6),
        /* the stylised look's hair as one fused sculpted mass: its locks are in the shape, the strands are
           cut a little deeper than on a cap so the mass reads as hair, not clay */
        'hair:fused': sculptHair(16, 44, 1, 1.0, 0.85),
        /* a fused beard (its u runs three turns to the turn: its locks span a small angle from their combing point):
           soft wandering clumps at low contrast; fine strands at full contrast over a long hanging beard read as
           the grain of carved wood */
        'hair:beardfused': sculptHair(6, 15, 2.2, 0.6, 0.45),
        /* the stylised look's brows: one soft matt shape, no strands */
        'hair:brow': { roughness: 0.85, glsl: /* glsl */`rough = 0.85;` },
        /* a sculpted hair mesh (the base kit's): the locks are in the shape and the grooves in its vertex colour;
           only a fine strand grain is added, running down the head, and a soft sheen where the light grazes */
        'hair:mesh': { roughness: 0.8, specularIntensity: 0.35, glsl: /* glsl */`
          float g = fbm4(vec2(L.x * 900.0 + L.z * 900.0, L.y * 120.0)) - 0.5;
          float fg = clamp(2.0 - length(fwidth(L)) * 900.0, 0.0, 1.0);
          base *= 1.0 + 0.12 * g * fg; rough = 0.78; h = 0.00015 * g * fg;`, light: /* glsl */`
          float sh = pow(clamp(1.0 - abs(dot(N, V)), 0.0, 1.0), 3.0);
          outgoingLight += base * 0.05 * sh * length(outgoingLight);` },
        /* the stylised look's skin: smooth and warm, no pores, no sheen noise; a soft wrap of warm light into the
           shadow side (skin's own scatter) and a gentle rim, satin at most */
        'skin:smooth': { roughness: 0.66, glsl: /* glsl */`rough = 0.66;`, light: /* glsl */`
          /* painted skin: the light is measured in units of the skin's own colour, then laid back on as that
             colour. A strong key or rim rolls off (skin never bleaches to a pale grey-white patch), the shadow side
             turns warmer and redder (skin's scatter) and never goes black; the light's own tint stays, a little */
          const vec3 W3 = vec3(0.2126, 0.7152, 0.0722);
          float bl = max(dot(base, W3), 1e-4);
          float s = max(dot(outgoingLight, W3), 0.0) / bl;
          float sc = 1.15 * s / (1.0 + 0.15 * s) + 0.06 * exp(-6.0 * s);
          /* the film's tone curve greys bright warm colours: the skin goes in a little richer, so it comes out as
             the colour the spec asked for, not a pale beige */
          base = max(mix(vec3(bl), base, 1.4), vec3(0.0));
          vec3 warm = mix(vec3(1.14, 0.8, 0.72), vec3(1.0), smoothstep(0.08, 0.9, sc));
          vec3 tint = clamp(outgoingLight / max(base * s, vec3(1e-4)), vec3(0.6), vec3(1.6));
          outgoingLight = base * sc * warm * mix(vec3(1.0), tint, 0.3);
          float sss = pow(1.0 - abs(dot(N, V)), 2.0) * 0.08;
          outgoingLight += base * vec3(0.95, 0.4, 0.3) * sss * length(outgoingLight);` },
        'cloth:cotton': { roughness: 0.9, glsl: /* glsl */`
          /* the weave fades out where a pixel spans more than a few threads (no moiré on a far figure) */
          float aa = clamp(2.0 - length(fwidth(L)) * 2400.0 / 0.8, 0.0, 1.0);
          float wv = sin(L.x * 2400.0) * sin(L.y * 2400.0) * aa;
          float n = fbm4(L.xy * 40.0 + L.z * 30.0);
          base *= 0.94 + 0.09 * n + 0.015 * wv; rough = 0.86; h = 0.0006 * n;          // the weave in colour only: as relief it shimmers` },
        'cloth:denim': { roughness: 0.9, glsl: /* glsl */`
          float tw = sin((L.x + L.z) * 1800.0 + L.y * 1800.0) * clamp(2.0 - length(fwidth(L)) * 1800.0 / 0.8, 0.0, 1.0);
          float n = fbm4(L.xy * 18.0 + L.z * 11.0), streak = fbm4(vec2(L.x * 60.0 + L.z * 40.0, L.y * 4.0));
          base *= 0.86 + 0.18 * n + 0.08 * tw; base = mix(base, base * 1.35 + 0.03, smoothstep(0.55, 0.85, streak) * 0.45);
          rough = 0.88; h = 0.00012 * tw + 0.0008 * n;` },
        'cloth:knit': { roughness: 0.95, glsl: /* glsl */`
          float rib = sin(atan(L.x, L.z) * 160.0) * 0.5 * clamp(2.0 - length(fwidth(L)) * 900.0 / 0.8, 0.0, 1.0) + 0.5;
          float n = fbm4(L.xy * 50.0 + L.z * 40.0);
          base *= 0.95 + 0.05 * rib + 0.06 * n; rough = 0.95; h = 0.00006 * rib + 0.0004 * n;` },
        'cloth:wool': { roughness: 0.92, glsl: /* glsl */`
          float n = fbm4(L.xy * 120.0 + L.z * 90.0), c = fbm4(L.xy * 12.0 + L.z * 9.0);
          base *= 0.88 + 0.12 * n + 0.08 * c; rough = 0.92; h = 0.0004 * n;` },
        'cloth:canvas': { roughness: 0.8, glsl: /* glsl */`
          float wv = sin(L.x * 1500.0) * sin(L.z * 1500.0 + L.y * 1500.0) * clamp(2.0 - length(fwidth(L)) * 1500.0 / 0.8, 0.0, 1.0);
          base *= 0.95 + 0.05 * wv; rough = 0.78; h = 0.0001 * wv;` },
        leather: { roughness: 0.6, glsl: /* glsl */`
          float n = voronoi(L.xy * 260.0 + L.z * 200.0).x;
          base *= 0.92 + 0.12 * n; rough = 0.68 + 0.12 * n; h = 0.0002 * n;      // satin at most, never glossy` },
        eye: { roughness: 0.25 },
      };
      for (const mesh of m.meshes()) {
        const old = mesh.material, [part, kind] = (old.name || '|').split('|');
        const geo = mesh.geometry;
        if (!geo.attributes.uv) geo.setAttribute('uv', new T.BufferAttribute(new Float32Array(geo.attributes.position.count * 2), 2));
        let f = Object.assign({}, fab[kind] || fab[kind && kind.split(':')[0]] || { roughness: old.roughness }, (o.look || {})[kind] || {});
        /* textured hair draws its own strands: keep only the sheen */
        if (kind === 'hair' && old.map) f = Object.assign({}, f, { glsl: 'rough = 0.78;', specularIntensity: 0.4 });
        const mo = { color: old.color.clone(), roughness: f.roughness, metalness: 0, side: old.side, key: 'person:' + kind };
        if (f.specularIntensity != null) mo.specularIntensity = f.specularIntensity;
        if (old.map) mo.map = old.map;
        /* strand cards (MakeHuman's hair, brows and lashes) are cut out by their texture's alpha, hashed: each
           film sample keeps a strand pixel with the chance its alpha gives, so the samples average to the
           texture's soft strand ends (a hard alpha test cuts a ragged line along the hairline) */
        if (old.alphaTest > 0) { mo.alphaHash = true; mo.side = T.DoubleSide; }
        if (geo.attributes.color) mo.vertexColors = true;
        if (kind === 'eye') { mo.clearcoat = 0.3; mo.clearcoatRoughness = 0.3; }      /* one soft highlight: a hard glassy one reads as a doll's eye */
        const glsl = f.glsl || f.light ? { albedo: f.glsl || '', light: f.light || '' } : null;
        mesh.material = w.surface ? w.surface(Object.assign(mo, glsl ? { glsl } : {})) : new T.MeshStandardMaterial(mo);
        mesh.material.name = old.name;
        mesh.frustumCulled = false;
      }
      /* the rest pose, measured once: every bone's head in the model's frame (rest rotations are identity) */
      m.root.updateMatrixWorld(true);
      const inv = new T.Matrix4().copy(m.root.matrixWorld).invert();
      const rest = new Map();
      for (const [n, b] of m.bones) rest.set(n, new T.Vector3().setFromMatrixPosition(b.matrixWorld).applyMatrix4(inv));
      const R = (n) => rest.get(san(n)), dirOf = (a, b) => R(b).clone().sub(R(a)).normalize();
      const root = B('root'), rootRest = root.position.clone();
      const Q = (ax, ang) => new T.Quaternion().setFromAxisAngle(ax, ang);
      const X = new T.Vector3(1, 0, 0), Y = new T.Vector3(0, 1, 0), Z = new T.Vector3(0, 0, 1);
      const worldQ = (b) => { const q = new T.Quaternion(); let x = b; const chain = []; while (x && x.isBone) { chain.unshift(x.quaternion); x = x.parent; } for (const c of chain) q.multiply(c); return q; };
      /* aim a bone (rest direction a→b) along d, given in the model frame, keeping a twist about the bone */
      const aim = (bone, a, b, d, twist = 0) => {
        const qp = worldQ(B(bone).parent).invert();
        const r = dirOf(a, b), q = new T.Quaternion().setFromUnitVectors(r, d.clone().normalize().applyQuaternion(qp));
        B(bone).quaternion.copy(q.multiply(Q(r, twist)));
      };
      const fingers = [...m.bones.keys()].filter((n) => /^finger[1-5]-[1-3][LR]$/.test(n));
      /* the palm's normal at rest (the A-pose's palms face down and a little back): fingers curl toward it */
      /* measured from the rest hand: the thumb's side and the middle finger's direction give the palm (in
         the model's frame +x is the figure's left, so the left hand's palm is fingers × thumb side) */
      const palmOf = (S) => {
        const lat = R('finger1-1.' + S).clone().sub(R('finger5-1.' + S)), fd = dirOf('finger3-1.' + S, 'finger3-3.' + S);
        return (S === 'L' ? new T.Vector3().crossVectors(fd, lat) : new T.Vector3().crossVectors(lat, fd)).normalize();
      };
      const PALM = { L: palmOf('L'), R: palmOf('R') };
      const feetY = Math.min(R('foot.L').y, R('foot.R').y);
      const p = {
        object: m.object, model: m,
        set(s = {}) {
          for (const b of m.bones.values()) b.quaternion.identity();
          root.position.copy(rootRest);
          const hp = s.hips || {};
          /* the pelvis: the free hip drops (tilt), the pelvis turns; the spine leans and twists in three parts */
          root.quaternion.copy(Q(Z, hp.tilt || 0)).multiply(Q(Y, hp.turn || 0));
          root.position.x += (hp.shift || 0);
          const sp = ['spine05', 'spine04', 'spine03', 'spine02', 'spine01'];
          for (const n of sp) B(n).quaternion.copy(Q(X, (s.lean || 0) / 5)).multiply(Q(Z, ((s.side || 0) - (hp.tilt || 0) * 0.9) / 5)).multiply(Q(Y, ((s.twist || 0) - (hp.turn || 0) * 0.6) / 5));
          const hd = s.head || {};
          for (const n of ['neck01', 'neck02', 'neck03']) B(n).quaternion.copy(Q(Y, (hd.yaw || 0) * 0.2)).multiply(Q(X, (hd.pitch || 0) * 0.2)).multiply(Q(Z, (hd.roll || 0) * 0.2));
          B('head').quaternion.copy(Q(Y, (hd.yaw || 0) * 0.4)).multiply(Q(X, (hd.pitch || 0) * 0.4)).multiply(Q(Z, (hd.roll || 0) * 0.4));
          m.root.updateMatrixWorld(true);
          /* arms, in the chest's frame */
          const chest = worldQ(B('spine01'));
          for (const side of ['l', 'r']) {
            const a = Object.assign({ down: 1, out: 0.09, fwd: 0.03 }, (s.arm || {})[side] || {}), S = side === 'l' ? 'L' : 'R', sg = side === 'l' ? 1 : -1;
            const d = new T.Vector3(sg * a.out, -a.down, a.fwd).applyQuaternion(chest);
            aim('upperarm01.' + S, 'upperarm01.' + S, 'lowerarm01.' + S, d, sg * (a.twist || 0));
            const ra = dirOf('upperarm01.' + S, 'lowerarm01.' + S), rf = dirOf('lowerarm01.' + S, 'wrist.' + S);
            const ax = new T.Vector3().crossVectors(ra, Z).normalize();
            /* the forearm: a little of the elbow's natural bend, plus the asked bend; the forearm turned palm-in */
            B('lowerarm01.' + S).quaternion.copy(Q(ax, (a.elbow || 0) + 0.12));
            /* the forearm turned so the palm faces where a relaxed hand's does (in toward the thigh and a
               little back), whatever the arm did; pronate adds to that (+ turns the palm back) */
            {
              const fw = rf.clone().applyQuaternion(worldQ(B('lowerarm01.' + S))).normalize();
              const pw = PALM[S].clone().applyQuaternion(worldQ(B('lowerarm01.' + S)));
              const tg = (a.palm ? new T.Vector3(...a.palm) : new T.Vector3(-sg, 0, -0.3)).applyQuaternion(chest);
              pw.addScaledVector(fw, -pw.dot(fw)); tg.addScaledVector(fw, -tg.dot(fw));
              const ang = Math.atan2(fw.dot(new T.Vector3().crossVectors(pw, tg)), pw.dot(tg));
              B('lowerarm01.' + S).quaternion.multiply(Q(rf, ang + sg * (a.pronate || 0)));
            }
            const wa = new T.Vector3().crossVectors(rf, Z).normalize();
            B('wrist.' + S).quaternion.copy(Q(wa, a.wrist || 0)).multiply(Q(Z, sg * (a.wristSide || 0)));
            const curl = a.curl != null ? a.curl : 0.25;
            for (const fn of fingers) {
              if (!fn.endsWith(S)) continue;
              const thumb = fn.startsWith('finger1');
              const seg = +fn.split('-')[1][0], c = thumb ? (a.thumb != null ? a.thumb : curl * 0.5) : curl;
              const nx = fn.replace(/-(\d)/, (q, k) => '-' + (+k + 1)), r = rest.has(san(nx)) ? dirOf(fn, nx) : dirOf(fn.replace(/-(\d)/, (q, k) => '-' + (+k - 1)), fn);
              const axf = new T.Vector3().crossVectors(r, PALM[S]).normalize();
              /* a relaxed hand: the middle joint bends most, and each finger a little more toward the little one */
              const fi = +fn[6], fk = thumb ? 0.5 : [0, 0, 0.8, 1.0, 1.12, 1.25][fi];
              B(fn).quaternion.copy(Q(axf, c * [0, 0.6, 1.1, 0.8][seg] * fk));
            }
          }
          /* legs: hip to knee aimed, the knee bent back, the foot flat on the floor (turned with the pelvis) */
          const pel = worldQ(root);
          for (const side of ['l', 'r']) {
            const g = Object.assign({ fwd: 0, out: 0.025 }, (s.leg || {})[side] || {}), S = side === 'l' ? 'L' : 'R', sg = side === 'l' ? 1 : -1;
            const d = new T.Vector3(sg * g.out, -1, g.fwd).applyQuaternion(Q(Y, hp.turn || 0));
            aim('upperleg01.' + S, 'upperleg01.' + S, 'lowerleg01.' + S, d, g.twist || 0);
            B('lowerleg01.' + S).quaternion.copy(Q(X, g.knee || 0));
            m.root.updateMatrixWorld(true);
            const fq = worldQ(B('foot.' + S).parent).invert().multiply(Q(Y, (hp.turn || 0) + sg * (g.splay != null ? g.splay : 0.12))).multiply(Q(X, -(g.toe || 0)));
            B('foot.' + S).quaternion.copy(fq);
          }
          /* the lower ankle back on the floor */
          m.root.updateMatrixWorld(true);
          const yL = new T.Vector3().setFromMatrixPosition(B('foot.L').matrixWorld).applyMatrix4(inv).y;
          const yR = new T.Vector3().setFromMatrixPosition(B('foot.R').matrixWorld).applyMatrix4(inv).y;
          root.position.y += feetY - Math.min(yL, yR);
          m.root.updateMatrixWorld(true);
          return p;
        },
        /* where a hand is (after set): the palm's centre on its skin, the palm's normal (out of the palm), the
           fingers' direction and the knuckles' line (index to little), all in world space */
        palm(side) {
          const S = side === 'l' ? 'L' : 'R', P3 = (n) => new T.Vector3().setFromMatrixPosition(B(n).matrixWorld);
          m.root.updateMatrixWorld(true);
          const wr = P3('wrist.' + S), k2 = P3('finger2-1.' + S), k5 = P3('finger5-1.' + S), k3 = P3('finger3-1.' + S);
          const fd = k3.clone().sub(wr).normalize(), lat = k2.clone().sub(k5).normalize();
          const n = (S === 'L' ? new T.Vector3().crossVectors(fd, lat) : new T.Vector3().crossVectors(lat, fd)).normalize();
          const c = k2.clone().lerp(k5, 0.5).lerp(wr, 0.4).addScaledVector(n, 0.012);
          return { center: c, normal: n, fingers: fd, across: lat, wrist: wr };
        },
        /* close a hand round a prop: sdf(p) is the prop's signed distance (metres, world space, < 0 inside).
           Each finger's three joints close together (the knuckle and the middle joint most); a phalanx that
           touches the surface stops the joints before it and the ones after it keep closing, so the finger
           wraps the shape as a real one does. A finger that touches nothing closes to a loose curl.
           o: skin (finger radius, metres), only (finger numbers), thumb (false leaves it as posed) */
        grasp(side, sdf, o = {}) {
          const S = side === 'l' ? 'L' : 'R', P3 = (n) => new T.Vector3().setFromMatrixPosition(B(n).matrixWorld);
          const skin = o.skin != null ? o.skin : 0.0085, step = 0.02, out = {};
          m.root.updateMatrixWorld(true);
          for (let fi = 1; fi <= 5; fi++) {
            if (o.only && !o.only.includes(fi)) continue;
            if (fi === 1 && o.thumb === false) continue;
            const thumb = fi === 1, ns = [1, 2, 3].map((k) => `finger${fi}-${k}.${S}`);
            const axes = ns.map((fn, j) => new T.Vector3().crossVectors(j < 2 ? dirOf(fn, ns[j + 1]) : dirOf(ns[1], fn), PALM[S]).normalize());
            const rate = thumb ? [0.7, 0.9, 1.0] : [1.0, 1.0, 0.7], lim = thumb ? [0.9, 1.1, 1.2] : [1.5, 1.7, 1.2];
            const tipLen = R(ns[2]).distanceTo(R(ns[1])) * 0.85, a = [0, 0, 0], live = [true, true, true];
            const pose = () => { ns.forEach((fn, j) => B(fn).quaternion.copy(Q(axes[j], a[j]))); B(ns[0]).updateMatrixWorld(true); };
            const segs = () => {
              const j0 = P3(ns[0]), j1 = P3(ns[1]), j2 = P3(ns[2]), tip = j2.clone().add(j2.clone().sub(j1).normalize().multiplyScalar(tipLen));
              return [[j0.clone().lerp(j1, 0.5), j1], [j1.clone().lerp(j2, 0.5), j2], [j2.clone().lerp(tip, 0.5), tip]];
            };
            const touch = () => segs().map((q) => Math.min(...q.map(sdf)) <= skin);
            const was = ns.map((fn) => B(fn).quaternion.clone());
            pose();
            /* the open finger already in the prop: open the knuckle back a little (a hand spread round a wide shape) */
            for (let k = 1; k <= 8 && touch().some(Boolean); k++) { a[0] = -0.05 * k; pose(); }
            if (touch().some(Boolean)) {        // still in it: leave the finger as posed
              ns.forEach((fn, j) => B(fn).quaternion.copy(was[j])); B(ns[0]).updateMatrixWorld(true); out[fi] = 'inside'; continue;
            }
            for (let it = 0; it < 200 && live.some(Boolean); it++) {
              const prev = a.slice();
              for (let j = 0; j < 3; j++) if (live[j]) a[j] = Math.min(lim[j], a[j] + step * rate[j]);
              pose();
              const t = touch(), k = t.lastIndexOf(true);
              if (k >= 0) {                     // that phalanx is on the surface: hold every joint up to it
                for (let j = 0; j <= k; j++) { a[j] = prev[j]; live[j] = false; }
                pose();
              }
              for (let j = 0; j < 3; j++) if (a[j] >= lim[j]) live[j] = false;
            }
            out[fi] = a.map((x) => +x.toFixed(2));
          }
          m.root.updateMatrixWorld(true);
          return out;
        },
      };
      /* signed distances for props a hand closes on (world space): an upright or tilted cylinder whose radius
         may change along it (r0 at the -h end, r1 at the +h end), and a flat ring (a brim) */
      p.sdf = {
        cylinder(c, axis, r0, r1, h) {
          const ax = axis.clone().normalize(), d = new T.Vector3();
          return (q) => { d.copy(q).sub(c); const y = d.dot(ax), rr = Math.sqrt(Math.max(0, d.lengthSq() - y * y)), r = r0 + (r1 - r0) * Math.min(1, Math.max(0, (y + h) / (2 * h)));
            const dr = rr - r, dy = Math.abs(y) - h; return dr > 0 && dy > 0 ? Math.hypot(dr, dy) : Math.max(dr, dy); };
        },
      };
      p.set({});
      return p;
    },
  };
  return kit;
}
