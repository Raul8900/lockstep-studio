'use strict';
/* =====================================================================
   components.js — the two reference stills of the look, built in code for film worlds.
   Taipei 101 and its tuned mass damper, ported from the Taipei 101 video (branch
   video/taipei-101-damper), measured from photographs and published figures:

     the tower    roof 448 m, tip 508 m; a base 105 m tall narrowing 62 → 52 m, eight flared modules
                  of 34.5 m (48 → 55 m), a cap, six crown tiers, the machine block, the spire; every
                  plan a square with two-step notched corners
     the damper   a gold steel ball 5.5 m across of 41 stacked plates, on 8 cables 20 m long, over
                  8 hydraulic pistons angled down to the floor

     refPlan / refPrism / refMerge / refTowerGeos      the tower's shell (positions baked, metres)
     refFacade(T, w, color, emit)                      glass with mullions, spandrels, a few lit rooms
     refDamper(T, w, o)                                the ball, cables, anchor ring and pistons on a
                                                       floor at y = 0 (ball centre at y = 8); o.swing (m)
   ===================================================================== */

const RF = {
  BASE_H: 105, MOD_H: 34.5, MODS: 8, MOD_B: 48, MOD_T: 55,
  BALL_R: 2.75, BALL_Y: 8, ANCHOR_Y: 28,
  GLASS: '#3F8E8A', GOLD: '#D9A23A', STEEL: '#9AA3AB', STEEL_DK: '#545C64', ROD: '#D8DDE1', CABLE: '#C9963A', CITY: '#2A3038',
};

/* the plan: a square of half-side h with two-step notched corners (d: the step), as [x, z] */
function refPlan(h, d) {
  const q = [[h, -h + 2 * d], [h, h - 2 * d], [h - d, h - 2 * d], [h - d, h - d], [h - 2 * d, h - d]];
  const pts = [];
  for (let k = 0; k < 4; k++) for (const [x, z] of q) {
    const a = k * Math.PI / 2, ca = Math.cos(a), sa = Math.sin(a);
    pts.push([x * ca - z * sa, x * sa + z * ca]);
  }
  return pts;
}
/* a prism through the plan, scaled s0 at y0 and s1 at y1, flat-shaded, with caps */
function refPrism(T, plan, y0, y1, s0, s1, caps = [true, true]) {
  const pos = [], n = plan.length;
  const P = (i, y, s) => [plan[i % n][0] * s, y, plan[i % n][1] * s];
  const tri = (a, b, c, out) => {
    const ab = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], ac = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
    const nx = ab[1] * ac[2] - ab[2] * ac[1], ny = ab[2] * ac[0] - ab[0] * ac[2], nz = ab[0] * ac[1] - ab[1] * ac[0];
    const m = [(a[0] + b[0] + c[0]) / 3, 0, (a[2] + b[2] + c[2]) / 3];
    const dot = out === 'up' ? ny : out === 'down' ? -ny : nx * m[0] + nz * m[2];
    if (dot >= 0) pos.push(...a, ...b, ...c); else pos.push(...a, ...c, ...b);
  };
  for (let i = 0; i < n; i++) {
    const a = P(i, y0, s0), b = P(i + 1, y0, s0), c = P(i + 1, y1, s1), d = P(i, y1, s1);
    tri(a, b, c, 'side'); tri(a, c, d, 'side');
  }
  const faces = T.ShapeUtils.triangulateShape(plan.map(([x, z]) => new T.Vector2(x, z)), []);
  if (caps[0]) for (const [i, j, k] of faces) tri(P(i, y0, s0), P(j, y0, s0), P(k, y0, s0), 'down');
  if (caps[1]) for (const [i, j, k] of faces) tri(P(i, y1, s1), P(j, y1, s1), P(k, y1, s1), 'up');
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
  g.computeVertexNormals();
  return g;
}
function refMerge(T, geos) {
  let total = 0; for (const g of geos) total += g.attributes.position.count;
  const pos = new Float32Array(total * 3), nor = new Float32Array(total * 3); let o = 0;
  for (const g of geos) { pos.set(g.attributes.position.array, o * 3); nor.set(g.attributes.normal.array, o * 3); o += g.attributes.position.count; }
  const m = new T.BufferGeometry(); m.setAttribute('position', new T.BufferAttribute(pos, 3)); m.setAttribute('normal', new T.BufferAttribute(nor, 3));
  return m;
}
/* the tower's shell: base, modules (with the ledge where each meets the next), cap, crown, block */
function refTowerGeos(T) {
  const plan = refPlan(0.5, 0.045), g = { glass: [], dark: [], metal: [] };
  g.glass.push(refPrism(T, plan, 0, RF.BASE_H, 62, 52));
  for (let i = 0; i < RF.MODS; i++) {
    const y0 = RF.BASE_H + i * RF.MOD_H;
    g.glass.push(refPrism(T, plan, y0, y0 + RF.MOD_H - 0.6, RF.MOD_B, RF.MOD_T));
    g.metal.push(refPrism(T, plan, y0 + RF.MOD_H - 0.6, y0 + RF.MOD_H, RF.MOD_T + 0.5, RF.MOD_B + 0.6));
  }
  const top = RF.BASE_H + RF.MODS * RF.MOD_H;
  g.dark.push(refPrism(T, plan, top, top + 9, RF.MOD_B + 0.6, 26));
  for (let k = 0; k < 6; k++) { const y0 = top + 9 + k * 6.33; g.dark.push(refPrism(T, plan, y0, y0 + 5.9, 22, 25)); g.metal.push(refPrism(T, plan, y0 + 5.9, y0 + 6.33, 25.4, 22.2)); }
  g.metal.push(refPrism(T, plan, 428, 440, 15, 13.5));
  return g;
}
/* the facade: glass with floor spandrels every 4.3 m and mullions every 1.55 m, a few lit rooms */
function refFacade(T, w, color, emitK) {
  return w.surface({ color, roughness: 0.45, metalness: 0.15, glsl: { albedo: /* glsl */`
    float fl = fract(L.y / 4.3);
    float spand = smoothstep(0.0, 0.03, fl) * (1.0 - smoothstep(0.13, 0.17, fl));
    float hc = abs(N.x) > abs(N.z) ? L.z : L.x;
    float mu = fract(hc / 1.55);
    float mull = (1.0 - smoothstep(0.05, 0.1, mu));
    float frame = max(spand, mull * 0.8);
    base = mix(base, base * 0.42, frame);
    rough = mix(0.22, 0.6, frame);
    float run = hash12(vec2(floor(L.y / 4.3), floor(hc / 9.3) + 17.0));
    float lit = step(0.9, run) * step(0.25, hash12(vec2(floor(L.y / 4.3), floor(hc / 1.55)))) * (1.0 - frame) * step(abs(N.y), 0.6);
    emit = vec3(1.0, 0.68, 0.38) * lit * ${emitK.toFixed(3)};` } });
}

/* the damper on a floor at y = 0: returns { group, ball, pistons, parts } (parts: everything that stands
   on the floor, for contact grounding) */
function refDamper(T, w, o = {}) {
  const R = RF.BALL_R, g = new T.Group(); w.add(g);
  const swing = o.swing || 0, Lc = RF.ANCHOR_Y - RF.BALL_Y;
  const b = [swing, RF.ANCHOR_Y - Math.sqrt(Lc * Lc - swing * swing), 0];
  /* the ball: 41 plates, each with a rounded rim, so every seam catches a line of light */
  const gold = w.surface({ color: '#E6B04C', roughness: 0.4, metalness: 0.95, glsl: { albedo: /* glsl */`
    float pl = fract((L.y + 2.75) / (5.5 / 41.0));
    float groove = smoothstep(0.0, 0.07, pl) * (1.0 - smoothstep(0.93, 1.0, pl));
    base *= mix(0.5, 1.0, groove); rough = mix(0.5, rough, groove);
    rough += 0.06 * (fbm4(L.xz * 3.0 + L.y) - 0.5);` } });
  const prof = [], NP = 41, dh = 2 * R / NP;
  prof.push(new T.Vector2(0.001, -R));
  for (let i = 0; i < NP; i++) {
    const y0 = -R + i * dh, y1 = y0 + dh, ym = (y0 + y1) / 2, rr = Math.sqrt(Math.max(0, R * R - ym * ym));
    prof.push(new T.Vector2(Math.max(0.05, rr * 0.982), y0 + 0.004), new T.Vector2(Math.max(0.05, rr * 0.997), y0 + 0.016), new T.Vector2(Math.max(0.05, rr), y0 + 0.03),
      new T.Vector2(Math.max(0.05, rr), y1 - 0.03), new T.Vector2(Math.max(0.05, rr * 0.997), y1 - 0.016), new T.Vector2(Math.max(0.05, rr * 0.982), y1 - 0.004));
  }
  prof.push(new T.Vector2(0.001, R));
  const ballG = new T.Group(); ballG.position.set(...b); g.add(ballG);
  const ball = new T.Mesh(new T.LatheGeometry(prof, 96), gold); ball.castShadow = ball.receiveShadow = true; ballG.add(ball);
  const steel = w.surface({ color: RF.STEEL, roughness: 0.38, metalness: 0.85, glsl: { albedo: `rough += 0.08 * (fbm4(L.xy * 4.0) - 0.5);` } });
  const dark = w.surface({ color: RF.STEEL_DK, roughness: 0.5, metalness: 0.7 });
  const chrome = w.surface({ color: RF.ROD, roughness: 0.25, metalness: 1.0 });
  const waist = new T.Mesh(new T.TorusGeometry(R + 0.12, 0.16, 16, 96), dark); waist.rotation.x = Math.PI / 2; ballG.add(waist);
  const cradle = new T.Mesh(new T.CylinderGeometry(1.7, 1.2, 0.6, 48), w.surface({ color: '#2b3036', roughness: 0.45, metalness: 0.8 })); cradle.position.y = -R - 0.15; ballG.add(cradle);
  /* eight cables from the anchor ring to the waist ring */
  const cableMat = w.surface({ color: RF.CABLE, roughness: 0.4, metalness: 0.8, glsl: { albedo: `base *= 0.8 + 0.2 * step(0.5, fract(L.y * 6.0 + atan(L.x, L.z) * 0.95));` } });
  const up = new T.Vector3(0, 1, 0), tmp = new T.Vector3();
  const rod = (m, a, c) => {
    tmp.set(c[0] - a[0], c[1] - a[1], c[2] - a[2]); const L = tmp.length();
    m.position.set((a[0] + c[0]) / 2, (a[1] + c[1]) / 2, (a[2] + c[2]) / 2);
    m.quaternion.setFromUnitVectors(up, tmp.normalize()); m.scale.set(1, L, 1);
    m.castShadow = m.receiveShadow = true; g.add(m); return m;
  };
  for (let i = 0; i < 8; i++) {
    const a = Math.PI / 8 + i * Math.PI / 4, r = R + 0.22;
    rod(new T.Mesh(new T.CylinderGeometry(0.11, 0.11, 1, 16), cableMat), [3.9 * Math.cos(a), RF.ANCHOR_Y - 0.6, 3.9 * Math.sin(a)], [b[0] + r * Math.cos(a), b[1], b[2] + r * Math.sin(a)]);
  }
  const anchor = new T.Mesh(new T.CylinderGeometry(4.2, 4.2, 1.2, 64), dark); anchor.position.y = RF.ANCHOR_Y - 0.2; g.add(anchor);
  /* eight pistons from bolted feet on the floor up to the ball's underside */
  const pistons = [], parts = [];
  for (let i = 0; i < 8; i++) {
    const a = Math.PI / 4 + i * Math.PI / 4 - Math.PI / 8, ca = Math.cos(a), sa = Math.sin(a);
    const foot = [6.4 * ca, 0.55, 6.4 * sa], end = [b[0] + 1.75 * ca, b[1] - R + 0.35, b[2] + 1.75 * sa];
    const dir = [end[0] - foot[0], end[1] - foot[1], end[2] - foot[2]], Ld = Math.hypot(...dir), u = dir.map((x) => x / Ld);
    const at = (k) => [foot[0] + u[0] * k, foot[1] + u[1] * k, foot[2] + u[2] * k];
    const body = rod(new T.Mesh(new T.CylinderGeometry(0.42, 0.42, 1, 40), steel), foot, at(3.4));
    const cap = rod(new T.Mesh(new T.CylinderGeometry(0.5, 0.5, 1, 40), dark), at(3.2), at(3.55));
    const ram = rod(new T.Mesh(new T.CylinderGeometry(0.15, 0.15, 1, 24), chrome), at(3.4), end);
    const pad = w.box([1.4, 0.5, 1.4], RF.STEEL_DK, { at: [foot[0], 0.25, foot[2]], rot: [0, -a, 0], parent: g, mat: { metalness: 0.7, roughness: 0.5 } });
    for (const bx of [-0.5, 0.5]) for (const bz of [-0.5, 0.5]) {
      const bolt = w.cyl(0.07, 0.12, RF.STEEL, { at: [foot[0] + bx * ca - bz * sa, 0.56, foot[2] + bx * sa + bz * ca], parent: g, mat: { metalness: 0.9, roughness: 0.3 } });
      parts.push(bolt);
    }
    pistons.push({ body, cap, ram, pad }); parts.push(pad, body);
  }
  return { group: g, ball: ballG, pistons, parts, centre: b };
}

/* ---------------- people: a character built in code (reference/characters.md) ----------------
   refCharacter(T, w, o) builds one person, about o.height (1.78 m) tall, feet at the origin, facing +z, and
   returns { g, joints, set(pose), hand: { l, r } }. Every part hangs off a joint (hips → spine → chest → neck →
   head; chest → shoulder → elbow → wrist → hand; hips → hip → knee → ankle), so a pose is a set of angles.
   Shapes are sculpted, not stacked spheres: the head is a deformed sphere with a jaw, cheekbones and eye
   sockets; the hair is a shell with volume over the ears; the beard hangs from the cheeks to the chest; the
   coat is an open shell with lapels and skirts. Every material is matt (cloth 0.7+, skin 0.55, hair 0.6).
   o: skin, hair, beard (colour or null), coat, waistcoat, trousers, shirt, tie, shoes, eyes, hat (true: a
   top hat, in the right hand when pose.hatInHand, else on the head), height. */
function refSurf(T, nu, nv, fn) {
  /* a grid surface: fn(u, v) → [x, y, z] with u, v in [0, 1] */
  const pos = [], idx = [];
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) pos.push(...fn(i / nu, j / nv));
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) {
    const a = j * (nu + 1) + i, b = a + 1, c = a + nu + 1, d = c + 1;
    idx.push(a, c, b, b, c, d);
  }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
  return g;
}
const refLerpTab = (tab, x) => {
  /* a piecewise-linear table [[x, y], …] (x increasing), smoothed */
  if (x <= tab[0][0]) return tab[0][1];
  for (let i = 1; i < tab.length; i++) if (x <= tab[i][0]) {
    const [x0, y0] = tab[i - 1], [x1, y1] = tab[i], t = (x - x0) / (x1 - x0), s = t * t * (3 - 2 * t);
    return y0 + (y1 - y0) * s;
  }
  return tab[tab.length - 1][1];
};
/* a body of revolution with a varying front opening (for coats): r(y) and gap(y) (radians, centred on +z),
   from y0 to y1, squashed front to back by zs; open shells are double-sided */
function refShell(T, rTab, y0, y1, o = {}) {
  const zs = o.zs || 0.72, nu = o.nu || 64, nv = o.nv || 40, gap = o.gap || (() => 0), xs = o.xs || 1, zoff = o.zoff || 0;
  return refSurf(T, nu, nv, (u, v) => {
    const y = y1 + (y0 - y1) * v, gp = gap(y), phi = gp / 2 + u * (TAU - gp), r = refLerpTab(rTab, y);
    return [Math.sin(phi) * r * xs, y, Math.cos(phi) * r * zs + zoff];
  });
}
/* a tube along a list of points with a radius per point (limbs, brows, moustache) */
function refTube(T, pts, radii, seg = 20) {
  const curve = new T.CatmullRomCurve3(pts.map((p) => new T.Vector3(...p)));
  const n = Math.max(12, pts.length * 8), frames = curve.computeFrenetFrames(n, false), pos = [], idx = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n, c = curve.getPointAt(t), N = frames.normals[i], B = frames.binormals[i];
    const r = refLerpTab(radii.map((rr, k) => [k / (radii.length - 1), rr]), t);
    for (let j = 0; j <= seg; j++) {
      const a = (j / seg) * TAU;
      pos.push(c.x + r * (Math.cos(a) * N.x + Math.sin(a) * B.x), c.y + r * (Math.cos(a) * N.y + Math.sin(a) * B.y), c.z + r * (Math.cos(a) * N.z + Math.sin(a) * B.z));
    }
  }
  for (let i = 0; i < n; i++) for (let j = 0; j < seg; j++) { const a = i * (seg + 1) + j, b = a + 1, c = a + seg + 1, d = c + 1; idx.push(a, b, c, b, d, c); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
  return g;
}
/* a limb: a lathe from the joint down (y = 0 → -len), radius table over t in [0, 1], ends rounded */
function refLimb(T, len, rTab, zs = 1, capTop = true, capEnd = 0.8) {
  const pts = [];
  const r0 = rTab[0][1], r1 = rTab[rTab.length - 1][1];
  if (capTop) for (let k = 0; k <= 6; k++) { const a = (k / 6) * Math.PI / 2; pts.push(new T.Vector2(Math.sin(a) * r0, r0 * Math.cos(a) * 0.8)); }
  else pts.push(new T.Vector2(0, 0.01), new T.Vector2(r0 * 0.98, 0.01));
  for (let k = 1; k < 24; k++) { const t = k / 24; pts.push(new T.Vector2(refLerpTab(rTab, t), -t * len)); }
  for (let k = 0; k <= 6; k++) { const a = (k / 6) * Math.PI / 2; pts.push(new T.Vector2(Math.cos(a) * r1, -len - Math.sin(a) * r1 * capEnd)); }
  pts.reverse();                                    // a lathe wants its profile bottom to top, so the faces point out
  const g = new T.LatheGeometry(pts, 28); if (zs !== 1) g.scale(1, 1, zs); g.computeVertexNormals(); return g;
}
function refCharacter(T, w, o = {}) {
  const sc = (o.height || 1.78) / 1.78;
  const matt = (c, r, glsl, extra = {}) => w.surface(Object.assign({ color: c, roughness: r, glsl: glsl ? { albedo: glsl } : undefined }, extra));
  const clothGlsl = /* glsl */`float n = fbm4(L.xy * 140.0 + L.z * 90.0); base *= 0.9 + 0.2 * n; rough = 0.8;`;
  const mSkin = matt(o.skin || '#D7A487', 0.55, /* glsl */`
    float n = fbm4(L.xy * 60.0 + L.z * 40.0); base *= 0.95 + 0.1 * n;
    base = mix(base, base * vec3(1.05, 0.86, 0.84), smoothstep(0.55, 0.85, fbm4(L.xy * 9.0 + 3.0)) * 0.5);
    rough = 0.5 + 0.12 * n;`);
  const grey = (o.grey || 0).toFixed(3);
  const mHair = matt(o.hair || '#5C4330', 0.6, /* glsl */`
    float a = atan(L.x, L.z);
    float s = fbm4(vec2(a * 30.0 + L.y * 20.0, L.y * 8.0)), f = fbm4(vec2(a * 160.0 + L.y * 60.0, L.y * 25.0));
    base = mix(base, vec3(0.42, 0.4, 0.38), ${grey} * smoothstep(0.45, 0.8, f) * (0.6 + 0.6 * smoothstep(0.03, 0.08, abs(L.x))));
    base *= 0.4 + 0.75 * s + 0.45 * f; rough = 0.55 + 0.1 * f; h = 0.0018 * (s + f);`, { side: T.DoubleSide });
  const mBeard = matt(o.beard || '#3E2B1D', 0.62, /* glsl */`
    float s = fbm4(vec2(L.x * 120.0 + sin(L.y * 30.0) * 0.6, L.y * 14.0)), f = fbm4(vec2(L.x * 420.0, L.y * 50.0));
    base = mix(base, vec3(0.42, 0.4, 0.38), ${grey} * 0.6 * smoothstep(0.55, 0.85, f));
    base *= 0.45 + 0.7 * s + 0.4 * f; rough = 0.62; h = 0.0022 * (s + f);`, { side: T.DoubleSide });
  const mBrow = matt(o.beard || '#3E2B1D', 0.7);
  const mCoat = matt(o.coat || '#151418', 0.8, clothGlsl, { side: T.DoubleSide });
  const mFacing = matt(o.coat || '#151418', 0.75, /* glsl */`base *= 0.82;`, { side: T.DoubleSide });      // the lapel facing: a satin sheen, still matt
  const mVest = matt(o.waistcoat || '#2A282C', 0.78, clothGlsl, { side: T.DoubleSide });
  const mTrou = matt(o.trousers || '#38383B', 0.8, clothGlsl);
  const mShirt = matt(o.shirt || '#E6E0D4', 0.72, /* glsl */`base *= 0.96 + 0.06 * fbm4(L.xy * 200.0);`, { side: T.DoubleSide });
  const mTie = matt(o.tie || '#121116', 0.55);
  const mShoe = matt(o.shoes || '#0f0e10', 0.7), mSole = matt('#070607', 0.9);
  const mWhite = w.surface({ color: '#E8E2DA', roughness: 0.25 }), mIris = w.surface({ color: o.eyes || '#6A8294', roughness: 0.25 }), mPupil = w.surface({ color: '#0a0b0d', roughness: 0.2 });
  const mLip = matt('#B07868', 0.55);
  const mHat = matt('#18171B', 0.62, null, { side: T.DoubleSide }), mBand = matt('#0d0c0f', 0.45), mLining = matt('#5a1f22', 0.7, null, { side: T.DoubleSide });
  const g = new T.Group(); g.scale.setScalar(sc);
  const add = (parent, geo, mat, at, rot, s) => {
    const m = new T.Mesh(geo, mat); if (at) m.position.set(...at); if (rot) m.rotation.set(...rot); if (s) m.scale.set(...s);
    m.castShadow = true; m.receiveShadow = true; parent.add(m); return m;
  };
  const J = (parent, at) => { const j = new T.Group(); j.position.set(...at); parent.add(j); return j; };
  const joints = {};
  /* ---- hips, pelvis ---- */
  const HIP = 0.97;
  const hips = J(g, [0, HIP, 0]); joints.hips = hips;
  add(hips, refShell(T, [[-0.185, 0.0], [-0.175, 0.06], [-0.15, 0.11], [-0.1, 0.15], [-0.04, 0.163], [0.02, 0.166], [0.1, 0.152], [0.14, 0.148]], -0.185, 0.14, { zs: 0.64, nv: 30 }), mTrou);
  /* ---- legs: thigh and shin taper into each other; the shin's top sits inside the thigh's end ---- */
  joints.leg = {};
  for (const [side, sx] of [['l', 1], ['r', -1]]) {
    const hipJ = J(hips, [sx * 0.09, -0.06, 0]);
    const knee = J(hipJ, [0, -0.43, 0]);
    const ankle = J(knee, [0, -0.41, 0]);
    /* the shoe: a rounded upper, longer in front of the ankle, on a thin sole */
    const shoe = refSurf(T, 40, 20, (u, v) => {
      const a = -u * TAU, b = v * Math.PI, len = 0.13, wd = 0.046;   // wound so the faces point out
      const fz = Math.sin(b) * Math.sin(a), x = Math.sin(b) * Math.cos(a) * wd * (1 - 0.18 * Math.max(0, fz));
      const y = Math.cos(b) * 0.05 * (1 - 0.45 * Math.max(0, fz));
      return [x, Math.max(-0.035, y) - 0.022, fz * len + 0.05];
    });
    add(ankle, shoe, mShoe);
    add(ankle, new T.SphereGeometry(1, 32, 12), mSole, [0, -0.06, 0.05], null, [0.047, 0.007, 0.132]);
    joints.leg[side] = { hip: hipJ, knee, ankle };
  }
  /* ---- spine, chest, torso ---- */
  const spine = J(hips, [0, 0.1, 0]); joints.spine = spine;
  const chest = J(spine, [0, 0, 0]); joints.chest = chest;
  const torsoR = [[-0.14, 0.15], [-0.04, 0.142], [0.06, 0.142], [0.18, 0.156], [0.3, 0.17], [0.36, 0.168], [0.41, 0.148], [0.45, 0.1], [0.47, 0.06]];
  add(chest, refShell(T, torsoR, -0.14, 0.47, { zs: 0.66, nv: 40 }), mShirt);
  /* waistcoat: closed to the top button, a small V of shirt above it */
  add(chest, refShell(T, torsoR.map(([y, r]) => [y, r + 0.006]), -0.12, 0.4, { zs: 0.67, gap: (y) => refLerpTab([[0.28, 0.0], [0.4, 0.75]], y) }), mVest);
  for (let i = 0; i < 5; i++) add(chest, new T.SphereGeometry(0.0065, 10, 8), mTie, [0, -0.05 + i * 0.065, refLerpTab(torsoR, -0.05 + i * 0.065) * 0.67 + 0.007]);
  /* shirt collar and cravat round the neck */
  add(chest, refShell(T, [[0.42, 0.07], [0.5, 0.06]], 0.42, 0.5, { zs: 0.95, zoff: 0.01, gap: () => 0.45 }), mShirt);
  add(chest, refShell(T, [[0.41, 0.074], [0.45, 0.066]], 0.405, 0.45, { zs: 0.95, zoff: 0.012 }), mTie);
  add(chest, new T.SphereGeometry(0.028, 16, 12), mTie, [0, 0.405, 0.082], null, [1.3, 0.8, 0.6]);
  /* the frock coat, one shell from the collar to the knee: open in a V at the chest, buttoned at the waist,
     the skirts parting below; wide lapels with a silk facing */
  const coatR = [[-0.66, 0.24], [-0.4, 0.215], [-0.2, 0.192], [-0.08, 0.178], [0.06, 0.162], [0.18, 0.168], [0.3, 0.182], [0.36, 0.184], [0.41, 0.166], [0.45, 0.118], [0.49, 0.086]];
  const coatGap = (y) => refLerpTab([[-0.66, 1.2], [-0.3, 0.45], [-0.08, 0.12], [0.04, 0.1], [0.12, 0.3], [0.26, 0.75], [0.4, 1.05], [0.49, 1.15]], y);
  add(spine, refShell(T, coatR, -0.66, 0.49, { zs: 0.69, gap: coatGap, nv: 90 }), mCoat);
  for (const sx of [1, -1]) {
    const lap = refSurf(T, 12, 90, (u, v) => {
      const y = 0.45 - v * 0.38, gp = coatGap(y), wdt = refLerpTab([[0.07, 0.0], [0.18, 0.2], [0.34, 0.4], [0.37, 0.26], [0.385, 0.44], [0.45, 0.36]], y);
      const phi = sx * (gp / 2 + u * wdt), r = refLerpTab(coatR, y) + 0.006 + 0.005 * Math.sin(u * Math.PI);
      return [Math.sin(phi) * r, y, Math.cos(phi) * r * 0.69];
    });
    add(spine, lap, mFacing);
  }
  for (const y of [-0.02, 0.06]) add(spine, new T.SphereGeometry(0.0095, 12, 8), mTie, [0.022, y, refLerpTab(coatR, y) * 0.69 + 0.004]);
  /* ---- arms: sleeve, cuff, hand ---- */
  joints.arm = {}; const hands = {};
  for (const [side, sx] of [['l', 1], ['r', -1]]) {
    const sh = J(chest, [sx * 0.17, 0.375, -0.005]);
    add(sh, new T.SphereGeometry(0.06, 24, 16), mCoat, [0, -0.01, 0]);
    const el = J(sh, [0, -0.3, 0]);
    add(el, refShell(T, [[-0.29, 0.033], [-0.26, 0.038]], -0.29, -0.26, { zs: 1 }), mShirt);           // the cuff
    const wr = J(el, [0, -0.28, 0]);
    /* the hand: palm, four fingers in two joints, a thumb; the palm faces the body */
    const hand = J(wr, [0, 0, 0]);
    add(hand, new T.SphereGeometry(1, 24, 16), mSkin, [0, -0.014, 0], null, [0.019, 0.024, 0.026]);
    add(hand, new T.SphereGeometry(1, 24, 16), mSkin, [0, -0.052, 0.003], null, [0.021, 0.05, 0.044]);
    const fingers = [];
    for (let k = 0; k < 4; k++) {
      const z = 0.03 - k * 0.0195, len = [0.05, 0.055, 0.052, 0.042][k];
      const f1 = J(hand, [0, -0.094, z]);
      add(f1, refLimb(T, len * 0.55, [[0, 0.0092], [1, 0.0085]]), mSkin);
      const f2 = J(f1, [0, -len * 0.55, 0]);
      add(f2, refLimb(T, len * 0.48, [[0, 0.0085], [1, 0.0074]]), mSkin);
      fingers.push([f1, f2]);
    }
    const th = J(hand, [-sx * 0.006, -0.035, 0.036]); th.rotation.set(0.55, 0, sx * 0.3);
    add(th, refLimb(T, 0.036, [[0, 0.0115], [1, 0.01]]), mSkin);
    const th2 = J(th, [0, -0.036, 0]); add(th2, refLimb(T, 0.03, [[0, 0.01], [1, 0.0085]]), mSkin);
    hands[side] = hand;
    joints.arm[side] = { sh, el, wr, hand, fingers, thumb: [th, th2] };
  }
  /* ---- neck and head ---- */
  const neck = J(chest, [0, 0.45, 0.005]); joints.neck = neck;
  add(neck, refLimb(T, 0.09, [[0, 0.05], [1, 0.056]]), mSkin, [0, 0.085, 0]);
  const head = J(neck, [0, 0.1, 0.012]); joints.head = head; head.scale.setScalar(o.headScale || 1);
  /* the skull and face: a sphere deformed into a head (eyes halfway down, the jaw narrower than the cranium,
     cheekbones, eye sockets and a brow ridge) */
  const HX = 0.077, HY = 0.117, HZ = 0.097;
  const shape = (x, y, z) => {
    let sx = 1, sz = 1;
    if (y < 0) { const t = -y; sx *= 1 - (o.jaw != null ? o.jaw : 0.28) * Math.pow(t, 1.5); sz *= 1 - (z > 0 ? 0.08 : 0.28) * t; }
    if (z < 0 && y > -0.3) sz *= 1.06;
    if (z > 0 && y > 0.25) sz *= 1 - 0.08 * (y - 0.25);
    let px = x * HX * sx, py = y * HY, pz = z * HZ * sz;
    const bump = (cx, cy, cz, rad, amt) => amt * Math.exp(-((x - cx) ** 2 + (y - cy) ** 2 + (z - cz) ** 2) / (rad * rad));
    let dn = 0;
    for (const s of [1, -1]) { dn += bump(s * 0.55, -0.08, 0.76, 0.22, 0.005); dn -= bump(s * 0.4, 0.03, 0.88, 0.16, 0.006); }
    dn += bump(0, 0.2, 0.96, 0.3, 0.003);
    const Lh = Math.hypot(px, py, pz); return [px + px / Lh * dn, py + py / Lh * dn, pz + pz / Lh * dn];
  };
  const headGeo = new T.SphereGeometry(1, 72, 54); { const p = headGeo.attributes.position;
    for (let i = 0; i < p.count; i++) { const [a, b, c] = shape(p.getX(i), p.getY(i), p.getZ(i)); p.setXYZ(i, a, b, c); } headGeo.computeVertexNormals(); }
  add(head, headGeo, mSkin);
  /* the surface of the face at (x, y), read off the deformed sphere */
  const faceZ = (x, y) => { const p = headGeo.attributes.position; let best = 0, bd = 1e9;
    for (let i = 0; i < p.count; i++) { const z = p.getZ(i); if (z <= 0) continue; const d = (p.getX(i) - x) ** 2 + (p.getY(i) - y) ** 2; if (d < bd) { bd = d; best = z; } }
    return best; };
  /* eyes: white, iris, pupil, upper and lower lids; brows */
  for (const s of [1, -1]) {
    const es = o.eyeScale || 1, ex = s * 0.032 * (1 + (es - 1) * 0.35), ey = 0.006, ez = faceZ(ex, ey) - 0.009 * es, eg = J(head, [ex, ey, ez]); eg.scale.setScalar(es);
    add(eg, new T.SphereGeometry(0.0125, 24, 18), mWhite);
    add(eg, new T.SphereGeometry(0.01255, 24, 8, 0, TAU, 0, 0.6), mIris, null, [Math.PI / 2, 0, 0]);
    add(eg, new T.SphereGeometry(0.0126, 16, 6, 0, TAU, 0, 0.26), mPupil, null, [Math.PI / 2, 0, 0]);
    add(eg, new T.SphereGeometry(0.0134, 24, 12, 0, TAU, 0, 1.12), mSkin, null, [0.3, 0, s * 0.06]);      // upper lid
    add(eg, new T.SphereGeometry(0.013, 24, 12, 0, TAU, 0, 0.72), mSkin, null, [Math.PI - 0.3, 0, 0]);   // lower lid
    const bz = (x, y) => faceZ(x, y) + 0.002;
    add(head, refTube(T, [[s * 0.012, 0.026, bz(s * 0.012, 0.026)], [s * 0.031, 0.032, bz(s * 0.031, 0.032)], [s * 0.052, 0.027, bz(s * 0.052, 0.027) - 0.002]], [0.0045, 0.0055, 0.0032], 10), mBrow);
    add(head, new T.SphereGeometry(1, 16, 12), mSkin, [s * (HX - 0.004), -0.004, -0.004], [0, s * 0.3, 0], [0.011, 0.03, 0.02]);   // ear
  }
  /* nose: a straight bridge to a rounded tip, the wings either side */
  { const zb = faceZ(0, 0.004), zt = faceZ(0, -0.03);
    add(head, refTube(T, [[0, 0.018, zb - 0.002], [0, -0.006, zb + 0.006], [0, -0.028, zt + 0.013]], [0.0065, 0.0078, 0.0095], 16), mSkin);
    add(head, new T.SphereGeometry(0.0094, 18, 14), mSkin, [0, -0.03, zt + 0.011]);
    for (const s of [1, -1]) add(head, new T.SphereGeometry(0.0074, 14, 10), mSkin, [s * 0.0105, -0.035, zt + 0.003], null, [1, 0.8, 1]);
  }
  add(head, new T.SphereGeometry(0.018, 16, 10), mLip, [0, -0.06, faceZ(0, -0.06) - 0.01], null, [1.1, 0.35, 0.6]);
  /* hair: a cap from the crown to a hairline that is high on the forehead, low over the ears and at the
     nape; thick over the ears and swept back on top, thinning to nothing at the hairline */
  { const hl = o.hairline || 0.7, hs = o.hairShort ? 0.82 : 1, edge = (phi) => refLerpTab([[0, hl], [0.5, hl + 0.06], [0.9, 0.98], [1.25, 1.75 * hs + 0.2 * (1 - hs)], [1.6, 1.95 * hs], [2.3, 2.05 * hs], [Math.PI, 2.1 * hs]], Math.abs(phi));
    const hair = refSurf(T, 96, 40, (u, v) => {
      const phi = (u - 0.5) * TAU, th = v * edge(phi);
      const x = Math.sin(th) * Math.sin(phi), y = Math.cos(th), z = Math.sin(th) * Math.cos(phi);
      const [a, b, c] = shape(x, y, z);
      const side = Math.exp(-((Math.abs(phi) - 1.55) ** 2) / 0.35) * Math.exp(-((y + 0.02) ** 2) / 0.12);     // full over the ears
      const swept = Math.max(0, y) * 0.6 + Math.max(0, -z) * 0.35 + 0.9 * Math.max(0, z) * Math.max(0, y - 0.5);                                                 // volume swept back
      const thin = 1 - Math.pow(v, 6);                                                                             // thins at the hairline
      const comb = 0.0028 * Math.sin(phi * 34 + th * 5 + Math.sin(phi * 7) * 2) + 0.0018 * Math.sin(phi * 71 - th * 9);
      const off = (0.004 + (o.hairSide || 0.03) * side + 0.016 * swept + comb) * thin + 0.0012;
      const L = Math.hypot(a, b, c); return [a + a / L * off, b + b / L * off, c + c / L * off];
    });
    add(head, hair, mHair);
  }
  /* beard: from below the cheekbones, round the jaw and chin, hanging to the chest; a moustache over the mouth */
  if (o.beard !== null) {
    const bf = o.beardFull || 1, top = (phi) => refLerpTab([[0, -0.07], [0.4, -0.055], [0.85, -0.035], [1.25, -0.02], [1.65, -0.005 + 0.02 * (bf - 1)]], Math.abs(phi));
    const bot = bf > 1 ? (phi) => refLerpTab([[0, -0.245], [0.8, -0.235], [1.35, -0.15], [1.65, -0.06]], Math.abs(phi)) : (phi) => refLerpTab([[0, -0.34], [0.8, -0.3], [1.35, -0.18], [1.65, -0.08]], Math.abs(phi));
    const rad = bf > 1 ? (y) => refLerpTab([[-0.245, 0.03], [-0.225, 0.078], [-0.19, 0.103], [-0.13, 0.108], [-0.07, 0.102], [-0.03, 0.092], [0.0, 0.083]], y) : (y) => refLerpTab([[-0.34, 0.008], [-0.31, 0.034], [-0.25, 0.062], [-0.17, 0.082], [-0.1, 0.089], [-0.04, 0.085], [0.0, 0.079]], y);
    const beard = refSurf(T, 56, 40, (u, v) => {
      const phi = (u - 0.5) * 3.3, y = top(phi) + (bot(phi) - top(phi)) * v;
      const lk = bf > 1 ? 0.55 : 1, lump = 1 + lk * (0.06 * Math.sin(phi * 11 + y * 45) * v + 0.035 * Math.sin(phi * 23 - y * 70) * v) + 0.04 * v;
      const r = rad(y) * lump * (1 - 0.15 * Math.pow(1 - v, 4));
      return [Math.sin(phi) * r * (bf > 1 ? 1.12 : 1.08), y, Math.cos(phi) * r * 0.86 + 0.02];
    });
    add(head, beard, mBeard);
    const zm = faceZ(0, -0.046);
    for (const s of [1, -1]) add(head, refTube(T, o.mous === 'full'
      ? [[0, -0.04, zm + 0.008], [s * 0.016, -0.044, zm + 0.006], [s * 0.031, -0.055, zm - 0.001], [s * 0.04, -0.07, zm - 0.01]]   // a full moustache that runs down into the beard
      : [[0, -0.041, zm + 0.01], [s * 0.016, -0.046, zm + 0.007], [s * 0.032, -0.062, zm - 0.004], [s * 0.042, -0.085, zm - 0.014]], o.mous === 'full' ? [0.0075, 0.0095, 0.0095, 0.009] : [0.0058, 0.0072, 0.0066, 0.004], 14), mBeard);
  }
  /* ---- the top hat ---- */
  let hat = null;
  if (o.hat) {
    hat = new T.Group();
    add(hat, new T.LatheGeometry([[0, 0.172], [0.088, 0.172], [0.091, 0.166], [0.087, 0.09], [0.083, 0.02], [0.084, 0.0]].map(([x, y]) => new T.Vector2(x, y)), 48), mHat, null, null, [1, 1, 1.16]);
    add(hat, new T.CircleGeometry(0.082, 40), mLining, [0, 0.004, 0], [-Math.PI / 2, 0, 0], [1, 1.16, 1]);
    add(hat, new T.CylinderGeometry(0.0855, 0.0845, 0.026, 48, 1, true), mBand, [0, 0.016, 0], null, [1, 1, 1.16]);
    add(hat, refSurf(T, 72, 6, (u, v) => {
      const a = u * TAU, r = 0.084 + v * 0.052, curl = 0.024 * Math.pow(Math.sin(a), 2) * Math.pow(v, 2.2) - 0.003 * v;
      return [Math.sin(a) * r, curl, Math.cos(a) * r * 1.16];
    }), mHat);
  }
  /* ---- poses ---- */
  const ARM = { raise: 0.04, spread: 0.1, roll: 0, elbow: 0.18, wrist: 0, curl: 0.35 }, LEG = { step: 0, spread: 0.02, knee: 0, foot: 0 };
  const NEUTRAL = { lean: 0, twist: 0, headYaw: 0, headPitch: 0, headRoll: 0, hips: 0, crouch: 0, hatInHand: false };
  /* the limbs are one smooth tube through their joints, rebuilt on each pose, so a bent knee or elbow is a
     continuous sleeve, never two capsules meeting at a seam */
  const tubes = [];
  const V3 = new T.Vector3();
  const loc = (obj, parent, off) => parent.worldToLocal(obj.localToWorld(V3.set(...off)).clone()).toArray();
  for (const side of ['l', 'r']) {
    const Lg = joints.leg[side], A = joints.arm[side];
    tubes.push({ parent: hips, mat: mTrou, pts: [[Lg.hip, [0, 0.04, 0]], [Lg.hip, [0, -0.2, 0]], [Lg.knee, [0, 0, 0]], [Lg.knee, [0, -0.2, 0]], [Lg.ankle, [0, 0.02, 0]], [Lg.ankle, [0, -0.03, 0.012]]],
      radii: [0.084, 0.074, 0.057, 0.051, 0.056, 0.062] });
    tubes.push({ parent: chest, mat: mCoat, pts: [[A.sh, [0, 0.0, 0]], [A.sh, [0, -0.15, 0]], [A.el, [0, 0, 0]], [A.el, [0, -0.14, 0]], [A.el, [0, -0.262, 0]]],
      radii: [0.06, 0.056, 0.049, 0.046, 0.044] });
  }
  for (const tb of tubes) { tb.mesh = new T.Mesh(new T.BufferGeometry(), tb.mat); tb.mesh.castShadow = tb.mesh.receiveShadow = true; tb.parent.add(tb.mesh); }
  function rebuildTubes() {
    g.updateMatrixWorld(true);
    for (const tb of tubes) {
      const pts = tb.pts.map(([j, off]) => loc(j, tb.parent, off));
      tb.mesh.geometry.dispose(); tb.mesh.geometry = refTube(T, pts, tb.radii, 28);
    }
  }
  function set(pose = {}) {
    const P = Object.assign({}, NEUTRAL, pose);
    spine.rotation.set(P.lean, P.twist * 0.6, -(P.sway || 0) * 1.6); chest.rotation.set(P.lean * 0.4, P.twist * 0.4, 0);
    head.rotation.set(P.headPitch, P.headYaw * 0.7, P.headRoll); neck.rotation.set(P.headPitch * 0.3, P.headYaw * 0.3, 0);
    hips.position.y = HIP - P.crouch; hips.rotation.set(0, P.hips, P.sway || 0);
    for (const [side, sx] of [['l', 1], ['r', -1]]) {
      const a = Object.assign({}, ARM, (pose.arm || {})[side] || {}), A = joints.arm[side];
      A.sh.rotation.order = 'ZXY'; A.sh.rotation.set(-a.raise, sx * a.roll, sx * a.spread);
      A.el.rotation.set(-a.elbow, sx * (a.forearm || 0), 0); A.wr.rotation.set(a.wrist, 0, sx * (a.wristSide || 0));
      for (const [f1, f2] of A.fingers) { f1.rotation.z = -sx * a.curl * 1.1; f2.rotation.z = -sx * a.curl * 1.3; }
      A.thumb[0].rotation.z = sx * (0.3 - a.curl * 0.4);
      const l = Object.assign({}, LEG, (pose.leg || {})[side] || {}), Lg = joints.leg[side];
      Lg.hip.rotation.set(-l.step, 0, sx * l.spread - (P.sway || 0)); Lg.knee.rotation.set(l.knee, 0, 0); Lg.ankle.rotation.set(l.step - l.knee + l.foot, 0, -sx * l.spread);   // the legs counter the hips' tilt, so the feet stay flat
    }
    rebuildTubes();
    if (hat) {
      if (P.hatInHand) { hands.r.add(hat); hat.position.set(-0.01, -0.2, 0.0); hat.rotation.set(0, 0, Math.PI / 2); }
      else { head.add(hat); hat.position.set(0, 0.088, -0.006); hat.rotation.set(-0.06, 0, 0); }
    }
  }
  set({});
  return { g, joints, set, hand: hands, hat, NEUTRAL };
}
