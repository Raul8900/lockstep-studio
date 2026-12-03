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
  g.glass.push(refPrism(T, plan, top, top + 9, RF.MOD_B + 0.6, 26));
  for (let k = 0; k < 6; k++) { const y0 = top + 9 + k * 6.33; g.dark.push(refPrism(T, plan, y0, y0 + 5.9, 22, 25)); g.metal.push(refPrism(T, plan, y0 + 5.9, y0 + 6.33, 25.4, 22.2)); }
  g.metal.push(refPrism(T, plan, 428, 440, 15, 13.5));
  return g;
}
/* the facade: glass with floor spandrels every 4.3 m and mullions every 1.55 m, a few lit rooms */
function refFacade(T, w, color, emitK) {
  return w.surface({ color, roughness: 0.3, metalness: 0.15, glsl: { albedo: /* glsl */`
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
  const gold = w.surface({ color: '#E6B04C', roughness: 0.17, metalness: 0.95, glsl: { albedo: /* glsl */`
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
  const chrome = w.surface({ color: RF.ROD, roughness: 0.14, metalness: 1.0 });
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
