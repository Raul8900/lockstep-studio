'use strict';
/* =====================================================================
   components.js — the one world of this video: Taipei 101 in a typhoon at dusk, with its tuned
   mass damper, built in code for a film world (engine/anim/js/film3d.js). Units are metres.

   The tower is measured from reference photographs (Wikimedia Commons "Taipei 101 2009 amk.jpg",
   seen across a corner, so a face's width is the visible width / √2), scaled to the published
   heights (roof 448 m, tip 508 m, the observatory floor 89 at about 382 m):
     base       y 0 → 105      a square that narrows from 62 m to 52 m, round "coins" at the top
     modules    8 × 34.5 m      y 105 → 381, each flaring outward from 48 m to 55 m (≈5°)
     cap        y 381 → 390     a sloping roof in to the crown
     crown      y 390 → 428     six small flared tiers, 22 → 25 m
     block      y 428 → 440     the dark machine block under the spire, 14 m
     spire      y 440 → 508     a needle with a ringed tip
   Every plan is a square with stepped (double-notched) corners, as on the real tower.

   The damper (Taiwan News, CTBUH, Guinness, Cambridge; the 2019 photograph): a gold steel ball 5.5 m
   across made of 41 stacked plates, hanging on 8 cables from the 92nd floor down to the 87th, with
   hydraulic pistons under it. Here: ball centre (0, 377, 0) in the tower's frame, cables 20 m long
   from a ceiling at 397, eight pistons down to the floor at 369, a viewing balcony round it.

   The front (+z) of the tower round the damper floors is cut away (the glass is discarded in the
   facade shader), so the ball can be seen from outside, as in a cutaway drawing.

   Motion: the tower tilts about its base by theta(t) (exaggerated so it reads; the real top moves
   well under a metre), the ball swings relative to the tower by d(t) along x. Both are pure
   functions of t built from the narration's cues (tpMotion). The camera is one continuous path for
   the whole video (tpCam), so the camera never stops between beats.
   ===================================================================== */

const TP = {
  BASE_H: 105, MOD_H: 34.5, MODS: 8, MOD_B: 48, MOD_T: 55,
  BALL: [0, 377, 0], BALL_R: 2.75, ANCHOR_Y: 397, FLOOR_Y: 369,
  CUT: { y0: 361.5, y1: 400.5, x: 19.5, z: -4 },
  GLASS: '#3F8E8A', FRAME: '#22413F', GOLD: '#D9A23A', STEEL: '#9AA3AB', STEEL_DK: '#545C64', CONCRETE: '#8E9196',
  OIL: '#E39A2E', CITY: '#2A3038', GHOST_X: -110,
};

/* ---------------- the motion: theta (tower tilt, rad, about the base, +x lean) and d (the ball's
   swing relative to the tower, m, along the tower's x) ---------------- */
let _TPM = null;
function tpMotion() {
  if (_TPM) return _TPM;
  const c = {
    soud: at('hook', 'soudelor'), metre: at('hook', 'metre'),
    ball: beatOf('ball').t0 - 0.5, weighs: at('ball', 'weighs'), cables: at('ball', 'cables'),
    real: beatOf('real').t0 - 0.5,
    sway: beatOf('sway').t0 - 0.5, shoves: at('sway', 'shoves'), sideways: at('sway', 'sideways'), springs: at('sway', 'springs'),
    over: at('sway', 'overshoots'), rocking: at('sway', 'rocking'),
    mech: beatOf('mechanism').t0 - 0.5, pend: at('mechanism', 'pendulum'), tuned: at('mechanism', 'tuned'),
    leans: at('mechanism', 'leans'), other: at('mechanism', 'other'), weight: at('mechanism', 'weight'), pulls: at('mechanism', 'pulls'), back: at('mechanism', 'back'),
    oil: beatOf('oil').t0 - 0.5, pistons: at('oil', 'pistons'), push: at('oil', 'push'), holes: at('oil', 'holes'), heat: at('oil', 'heat'),
    pay: beatOf('payoff').t0 - 0.5, cuts: at('payoff', 'cuts'), forty: at('payoff', '40'), and: at('payoff', 'and'), test: at('payoff', 'test'),
    end: DATA.dur,
  };
  /* one rhythm through the video: the ball reaches the end of its swing on "metre" and the tower
     reaches the end of its lean on "leans" (P chosen so both land; see brief) */
  const P = 3.58, w = TAU / P, LAG = 0.8;
  const t0 = c.metre + 0.07 - (LAG - Math.PI / 2 + 2 * TAU) / w;
  const ph = (t) => w * (t - t0);
  /* amplitude envelopes (smooth steps between beats) */
  const env = (t, keys) => {                 // keys: [[time, value], …], eased between
    if (t <= keys[0][0]) return keys[0][1];
    for (let i = 1; i < keys.length; i++) if (t < keys[i][0]) return lerp(keys[i - 1][1], keys[i][1], E.ioSine(prog(t, keys[i - 1][0], keys[i][0])));
    return keys[keys.length - 1][1];
  };
  const thA = (t) => env(t, [[0, 0.0035], [c.ball, 0.0035], [c.sway, 0.004], [c.mech - 0.2, 0.004], [c.mech + 1.0, 0.022], [c.oil, 0.022], [c.oil + 1, 0.006],
    [c.pay - 0.3, 0.006], [c.cuts, 0.024], [c.and, 0.024], [c.end, 0.0035]]);
  const dA = (t) => env(t, [[0, 0.55], [c.metre - 1.6, 1.0], [c.ball + 0.5, 1.0], [c.ball + 2, 0.7], [c.sway, 0.6], [c.mech, 0.9], [c.mech + 1.5, 3.0], [c.oil, 3.0], [c.oil + 1.2, 1.6],
    [c.pay, 1.4], [c.and, 1.4], [c.end, 0.55]]);
  /* the gust in the sway beat: the wind shoves the tower over, it springs back past upright and
     rocks, slowly dying away (a free, lightly damped oscillation) */
  const gust = (t) => {
    if (t < c.shoves - 0.3) return 0;
    const push = 0.020 * tw(t, c.shoves - 0.3, c.sideways + 0.35, E.io2);
    const tr = c.sideways + 0.35;
    if (t < tr) return push;
    const u = t - tr, wg = TAU / 2.3;
    return 0.020 * Math.cos(wg * u) * Math.exp(-u * 0.18) * (1 - tw(t, c.mech - 0.6, c.mech + 0.9, E.ioSine));
  };
  const S = { c, P, w, LAG, ph };
  S.theta = (t) => thA(t) * Math.sin(ph(t)) + gust(t);
  /* the ball swings against the tower's lean, a little behind it */
  S.d = (t) => -dA(t) * Math.sin(ph(t) - LAG) - 28 * gust(t);
  /* the tower without the damper (the payoff's ghost): the same rhythm, its sway 1 / 0.6 as large */
  S.ghost = (t) => S.theta(t) / 0.6;
  S.ghostOn = (t) => win(t, c.cuts - 0.2, c.and + 0.6, 0.6, 0.9);
  /* lightning: double flickers */
  const strikes = [c.soud - 0.05, c.shoves + 0.05, c.test - 0.6];
  S.flash = (t) => { let f = 0; for (const s of strikes) { f = Math.max(f, pulse(t, s, 0.03, 0.18), 0.7 * pulse(t, s + 0.16, 0.03, 0.25), 0.35 * pulse(t, s + 0.42, 0.04, 0.3)); } return f; };
  S.strikes = strikes;
  /* the pistons' heat in the oil beat (0..1), and the oil's flow speed through the holes (−1..1) */
  S.heat = (t) => tw(t, c.push, c.heat + 0.6, E.io2) * (1 - tw(t, c.pay + 0.4, c.pay + 1.6));
  S.flow = (t) => Math.cos(ph(t) - LAG);
  return (_TPM = S);
}

/* the tower's transform: tilt about z through the base (positive theta leans to +x) */
function tpTowerPoint(p, th) {
  const s = Math.sin(th), co = Math.cos(th);
  return [p[0] * co + p[1] * s, -p[0] * s + p[1] * co, p[2]];
}
/* the ball's centre in the tower's frame for a swing d (a pendulum on cables of length Lc) */
function tpBallLocal(d) {
  const Lc = TP.ANCHOR_Y - TP.BALL[1];
  return [d, TP.ANCHOR_Y - Math.sqrt(Math.max(1, Lc * Lc - d * d)), 0];
}
/* a point of the damper rig in world coordinates at time t (for overlays) */
function tpPoint(name, t) {
  const M = tpMotion(), th = M.theta(t), b = tpBallLocal(M.d(t));
  const local = {
    ball: b, ballTop: [b[0], b[1] + TP.BALL_R + 0.3, 2.0], ballSide: [b[0] + TP.BALL_R, b[1], 1.2], ballRest: [0, b[1], 0],
    anchor: [0, TP.ANCHOR_Y, 0], cable: [lerp(b[0] + 2.97 * Math.cos(5 * Math.PI / 8), 3.9 * Math.cos(5 * Math.PI / 8), 0.3), lerp(b[1], TP.ANCHOR_Y - 0.6, 0.3), lerp(2.97, 3.9, 0.3) * Math.sin(5 * Math.PI / 8)], piston: [1.6, TP.FLOOR_Y + 2.6, 3.8],
    crown: [0, 418, 12], top: [0, 381, 28], spire: [0, 470, 0], mid: [0, 250, 30], base: [0, 40, 32],
  }[name];
  return tpTowerPoint(local, th);
}

/* ---------------- geometry ---------------- */
/* the plan: a square of half-side h with two-step notched corners (d: the step), as a list of [x, z] */
function tpPlan(h, d) {
  const q = [[h, -h + 2 * d], [h, h - 2 * d], [h - d, h - 2 * d], [h - d, h - d], [h - 2 * d, h - d]];
  const pts = [];
  for (let k = 0; k < 4; k++) for (const [x, z] of q) {
    const a = k * Math.PI / 2, ca = Math.cos(a), sa = Math.sin(a);
    pts.push([x * ca - z * sa, x * sa + z * ca]);
  }
  return pts;
}
/* a prism through the plan, scaled s0 at y0 and s1 at y1 (sides 1 = the plan as given), flat-shaded,
   with caps. Positions are baked in the tower's frame. */
function tpPrism(T, plan, y0, y1, s0, s1, caps = [true, true]) {
  const pos = [], n = plan.length, cx = 0, cz = 0;
  const P = (i, y, s) => [plan[i % n][0] * s, y, plan[i % n][1] * s];
  const tri = (a, b, c, out) => {                     // outward: flip if the normal points inward
    const ab = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], ac = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
    const nx = ab[1] * ac[2] - ab[2] * ac[1], ny = ab[2] * ac[0] - ab[0] * ac[2], nz = ab[0] * ac[1] - ab[1] * ac[0];
    const m = [(a[0] + b[0] + c[0]) / 3 - cx, 0, (a[2] + b[2] + c[2]) / 3 - cz];
    const dot = out === 'up' ? ny : out === 'down' ? -ny : nx * m[0] + nz * m[2];
    if (dot >= 0) pos.push(...a, ...b, ...c); else pos.push(...a, ...c, ...b);
  };
  for (let i = 0; i < n; i++) {
    const a = P(i, y0, s0), b = P(i + 1, y0, s0), c = P(i + 1, y1, s1), d = P(i, y1, s1);
    tri(a, b, c, 'side'); tri(a, c, d, 'side');
  }
  const contour = plan.map(([x, z]) => new T.Vector2(x, z)), faces = T.ShapeUtils.triangulateShape(contour, []);
  if (caps[0]) for (const [i, j, k] of faces) tri(P(i, y0, s0), P(j, y0, s0), P(k, y0, s0), 'down');
  if (caps[1]) for (const [i, j, k] of faces) tri(P(i, y1, s1), P(j, y1, s1), P(k, y1, s1), 'up');
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
  g.computeVertexNormals();
  return g;
}
function tpMerge(T, geos) {
  let total = 0; for (const g of geos) total += g.attributes.position.count;
  const pos = new Float32Array(total * 3), nor = new Float32Array(total * 3); let o = 0;
  for (const g of geos) { pos.set(g.attributes.position.array, o * 3); nor.set(g.attributes.normal.array, o * 3); o += g.attributes.position.count; }
  const m = new T.BufferGeometry(); m.setAttribute('position', new T.BufferAttribute(pos, 3)); m.setAttribute('normal', new T.BufferAttribute(nor, 3));
  return m;
}

/* the tower's shell: base, modules, cap, crown, block (the parts with a glass facade) */
function tpTowerGeos(T) {
  const plan = tpPlan(0.5, 0.045);
  const g = { glass: [], dark: [], metal: [] };
  g.glass.push(tpPrism(T, plan, 0, TP.BASE_H, 62, 52));
  for (let i = 0; i < TP.MODS; i++) {
    const y0 = TP.BASE_H + i * TP.MOD_H;
    g.glass.push(tpPrism(T, plan, y0, y0 + TP.MOD_H - 0.6, TP.MOD_B, TP.MOD_T));
    g.metal.push(tpPrism(T, plan, y0 + TP.MOD_H - 0.6, y0 + TP.MOD_H, TP.MOD_T + 0.5, TP.MOD_B + 0.6));      // the ledge where each module meets the next
  }
  const top = TP.BASE_H + TP.MODS * TP.MOD_H;          // 381
  g.glass.push(tpPrism(T, plan, top, top + 9, TP.MOD_B + 0.6, 26));
  for (let k = 0; k < 6; k++) { const y0 = top + 9 + k * 6.33; g.dark.push(tpPrism(T, plan, y0, y0 + 5.9, 22, 25)); g.metal.push(tpPrism(T, plan, y0 + 5.9, y0 + 6.33, 25.4, 22.2)); }
  g.metal.push(tpPrism(T, plan, 428, 440, 15, 13.5));
  return g;
}

/* ---------------- the world ---------------- */
let _TPW = null, _TPH = null;
function tpWorld() {
  if (_TPW) return _TPW;
  const M = tpMotion(), c = M.c;
  const h = {};
  _TPW = world3d(async (T, w) => {
    /* the storm at dusk: low cloud, a dim sun behind it, cool haze */
    const SUN = (() => { const v = [0.75, 0.16, 0.55], l = Math.hypot(...v); return v.map((x) => x / l); })();
    const sky = await w.atmosphere({
      sun: SUN, sunColor: [2.2, 1.6, 1.25], zenith: [0.030, 0.045, 0.075], horizon: [0.30, 0.34, 0.40], ground: [0.03, 0.035, 0.04],
      sunSize: 0.02, clouds: 0.92, cloudHeight: 1100, cloudScale: 650, wind: [0.03, 0.012], stars: 0,
      haze: { density: 0.00055, falloff: 0.0016, tint: [0.62, 0.70, 0.82], sunScatter: 0.002 }, env: 1.0,
    });
    h.sky = sky.uniforms;
    h.sky0 = { z: h.sky.uZenith.value.clone(), hz: h.sky.uHorizon.value.clone() };
    /* a soft key from the camera's side, a cool fill from the other; lightning adds a white flash */
    h.key = w.sun({ dir: [SUN[0] * 900, SUN[1] * 900 + 300, SUN[2] * 900], intensity: 1.6, color: '#dfe6ef', shadow: false });
    h.fill = w.sun({ dir: [-700, 300, -200], intensity: 0.5, color: '#9fb4d6', shadow: false });
    h.bolt = w.sun({ dir: [-300, 900, 500], intensity: 0, color: '#e8eeff', shadow: false });

    /* ground and city */
    const groundMat = w.surface({ color: '#22272c', roughness: 0.9, glsl: { albedo: /* glsl */`
      float n = fbm4(P.xz * 0.004); base *= 0.8 + 0.4 * n;
      vec2 g = abs(fract(P.xz / 90.0) - 0.5); float road = smoothstep(0.47, 0.49, max(g.x, g.y)); base = mix(base, vec3(0.05), road * 0.8);` } });
    const ground = new T.Mesh(new T.PlaneGeometry(14000, 14000), groundMat); ground.rotation.x = -Math.PI / 2; ground.position.y = -0.5; w.add(ground);
    const cityMat = w.surface({ color: TP.CITY, roughness: 0.8, glsl: { albedo: /* glsl */`
      vec2 cell = floor(vec2(P.x + P.z, P.y) / vec2(4.0, 3.6));
      float lit = step(0.72, hash12(cell + floor(P.xz / 37.0))) * step(0.4, fract((P.x + P.z) / 4.0)) * step(0.35, fract(P.y / 3.6)) * step(abs(N.y), 0.5);
      emit = vec3(1.0, 0.72, 0.42) * lit * 0.55;` } });
    const NB = 2600, city = w.instances(new T.BoxGeometry(1, 1, 1), cityMat, NB); city.frustumCulled = false; city.castShadow = false;
    { const R = rng(101); let k = 0;
      while (k < NB) {
        const x = (R() - 0.5) * 3600, z = (R() - 0.5) * 3600, r = Math.hypot(x, z);
        if (r < 170 || r > 1900) continue;
        if (Math.abs(((x % 90) + 90) % 90 - 45) > 34 || Math.abs(((z % 90) + 90) % 90 - 45) > 34) continue;   // keep to the blocks
        const big = R() < 0.07, ht = big ? 60 + R() * 110 : 12 + R() * 45 * (1 - r / 2600);
        const wd = 14 + R() * 22, dp = 14 + R() * 22;
        city.set(k++, [x, ht / 2, z], [wd, ht, dp], [0, R() * 0.3, 0]);
      }
      city.commit(); }
    /* the podium (the mall round the tower's foot) */
    const podMat = w.surface({ color: '#5d6872', roughness: 0.7 });
    const pod = new T.Mesh(new T.BoxGeometry(150, 34, 110), podMat); pod.position.set(0, 17, -25); w.add(pod);
    /* hills round the basin, far off in the haze */
    const hillMat = w.surface({ color: '#2b3a36', roughness: 1, glsl: { albedo: `base *= 0.75 + 0.5 * fbm4(P.xz * 0.002);` } });
    for (let i = 0; i < 9; i++) {
      const a = -0.6 + i * 0.55 + hash(i) * 0.3, r = 3400 + hash(i + 9) * 1500, s = 900 + hash(i + 3) * 900;
      const hill = new T.Mesh(new T.SphereGeometry(1, 24, 12), hillMat);
      hill.scale.set(s, 260 + hash(i + 5) * 420, s * 0.8); hill.position.set(Math.sin(a) * r, -40, -Math.cos(a) * r); w.add(hill);
    }

    /* ---------- the tower ---------- */
    const tower = new T.Group(); w.add(tower); h.tower = tower;
    const cutU = { uCut: { value: 1 }, uCutY: { value: new T.Vector2(TP.CUT.y0, TP.CUT.y1) }, uCutX: { value: TP.CUT.x }, uCutZ: { value: TP.CUT.z } };
    const CUT = /* glsl */`if (uCut > 0.5 && L.y > uCutY.x && L.y < uCutY.y && abs(L.x) < uCutX && L.z > uCutZ) discard;`;
    const facade = (color, emitK) => w.surface({ color, roughness: 0.42, metalness: 0.1, side: T.DoubleSide, uniforms: cutU, glsl: { albedo: /* glsl */`
      ${CUT}
      float fl = fract(L.y / 4.3);
      float spand = smoothstep(0.0, 0.03, fl) * (1.0 - smoothstep(0.13, 0.17, fl));
      float hc = abs(N.x) > abs(N.z) ? L.z : L.x;
      float mu = fract(hc / 1.55);
      float mull = (1.0 - smoothstep(0.05, 0.1, mu));
      float frame = max(spand, mull * 0.8);
      base = mix(base, base * 0.42, frame);
      rough = mix(0.32, 0.6, frame);
      float run = hash12(vec2(floor(L.y / 4.3), floor(hc / 9.3) + 17.0));
      float lit = step(0.86, run) * step(0.25, hash12(vec2(floor(L.y / 4.3), floor(hc / 1.55)))) * (1.0 - frame) * step(abs(N.y), 0.6);
      emit = vec3(1.0, 0.78, 0.5) * lit * ${emitK.toFixed(3)};` } });
    const geos = tpTowerGeos(T);
    const mGlass = facade(TP.GLASS, 0.38), mDark = facade('#2e5b5a', 0.2);
    const mMetal = w.surface({ color: '#aab3b9', roughness: 0.5, metalness: 0.3, side: T.DoubleSide, uniforms: cutU, glsl: { albedo: CUT } });
    const shellGlass = new T.Mesh(tpMerge(T, geos.glass), mGlass), shellDark = new T.Mesh(tpMerge(T, geos.dark), mDark), shellMetal = new T.Mesh(tpMerge(T, geos.metal), mMetal);
    tower.add(shellGlass, shellDark, shellMetal);
    /* the round "coins" over the entrance face (one each side, as on the real base) */
    const coinMat = w.surface({ color: '#c9cdd1', roughness: 0.45, metalness: 0.4 });
    for (let k = 0; k < 4; k++) for (const sx of [-1, 1]) {
      const coin = new T.Mesh(new T.CylinderGeometry(6.5, 6.5, 1.2, 48), coinMat);
      const a = k * Math.PI / 2, off = 26.6;
      coin.rotation.x = Math.PI / 2; coin.rotation.y = a;
      const lx = sx * 14, lz = off; coin.position.set(lx * Math.cos(a) + lz * Math.sin(a), 98, -lx * Math.sin(a) + lz * Math.cos(a));
      coin.rotation.set(0, a, 0); coin.rotateX(Math.PI / 2);
      tower.add(coin);
    }
    /* the spire: a ring, a needle, a ringed tip */
    const spireMat = w.surface({ color: '#b9bfc4', roughness: 0.45, metalness: 0.4 });
    const ringD = new T.Mesh(new T.CylinderGeometry(9, 9.5, 1.4, 48), spireMat); ringD.position.y = 441; tower.add(ringD);
    const needle = new T.Mesh(new T.CylinderGeometry(0.9, 2.4, 50, 24), spireMat); needle.position.y = 466; tower.add(needle);
    for (let i = 0; i < 9; i++) { const r = new T.Mesh(new T.CylinderGeometry(1.15, 1.15, 1.0, 20), spireMat); r.position.y = 486 + i * 2.1; tower.add(r); }
    const tip = new T.Mesh(new T.CylinderGeometry(0.25, 0.9, 6, 12), spireMat); tip.position.y = 505; tower.add(tip);

    /* ---------- inside the cut: floors, the atrium, the damper ---------- */
    const slabMat = w.surface({ color: TP.CONCRETE, roughness: 0.85 });
    const widthAt = (y) => (y < 381 ? lerp(TP.MOD_B, TP.MOD_T, (y - (TP.BASE_H + 7 * TP.MOD_H)) / TP.MOD_H) : lerp(TP.MOD_B, 26, (y - 381) / 9));
    const slab = (y, holeR, side) => {
      const s = (side || widthAt(y)) / 2 - 0.6, sh = new T.Shape(tpPlan(s, s * 0.09).map(([x, z]) => new T.Vector2(x, z)));
      if (holeR) { const hp = new T.Path(); hp.absarc(0, 0, holeR, 0, TAU, true); sh.holes.push(hp); }
      const g = new T.ExtrudeGeometry(sh, { depth: 0.55, bevelEnabled: false, curveSegments: 48 });
      g.rotateX(Math.PI / 2); g.translate(0, y, 0);
      const m = new T.Mesh(g, slabMat); tower.add(m); return m;
    };
    slab(TP.FLOOR_Y, 0); slab(373.6, 8.6); slab(382.4, 8.6, 24.5); slab(386.7, 12, 23.6); slab(391.0, 12, 22.6); slab(TP.ANCHOR_Y + 0.6, 0, 22);
    for (const y of [362.4, 365.7]) slab(y, 0);
    /* a glass railing round each balcony */
    const railMat = new T.MeshPhysicalMaterial({ color: new T.Color('#cfe4ea'), roughness: 0.15, transmission: 0.0, transparent: true, opacity: 0.35, side: T.DoubleSide });
    for (const y of [373.6, 382.4]) { const rail = new T.Mesh(new T.CylinderGeometry(8.7, 8.7, 1.1, 64, 1, true), railMat); rail.position.y = y + 0.55; tower.add(rail); }
    const core = new T.Mesh(new T.BoxGeometry(22, 40, 2), w.surface({ color: '#40474e', roughness: 0.9 })); core.position.set(0, 380, -13); tower.add(core);
    /* warm interior light */
    for (const [x, y, z, I] of [[0, 393, 6, 1400], [-9, 380, 8, 700], [9, 371, 8, 600]]) { const L = new T.PointLight(0xffc98a, I, 60, 2); L.position.set(x, y, z); tower.add(L); }

    /* the ball: 41 stacked plates, a steel ring at its waist */
    const goldMat = w.surface({ color: TP.GOLD, roughness: 0.42, metalness: 0.55, glsl: { albedo: /* glsl */`
      float pl = fract((L.y + 2.75) / (5.5 / 41.0));
      float groove = smoothstep(0.0, 0.08, pl) * (1.0 - smoothstep(0.92, 1.0, pl));
      base *= mix(0.55, 1.0, groove); h = 0.012 * groove;
      emit = base * 0.05;` } });
    const prof = [];
    const R = TP.BALL_R, NP = 41, dh = 2 * R / NP;
    prof.push(new T.Vector2(0.001, -R));
    for (let i = 0; i < NP; i++) {
      const y0 = -R + i * dh, y1 = y0 + dh, ym = (y0 + y1) / 2, rr = Math.sqrt(Math.max(0, R * R - ym * ym));
      prof.push(new T.Vector2(Math.max(0.05, rr * 0.985), y0 + 0.004), new T.Vector2(Math.max(0.05, rr), y0 + 0.02), new T.Vector2(Math.max(0.05, rr), y1 - 0.02), new T.Vector2(Math.max(0.05, rr * 0.985), y1 - 0.004));
    }
    prof.push(new T.Vector2(0.001, R));
    const ballG = new T.Group(); tower.add(ballG); h.ballG = ballG;
    const ball = new T.Mesh(new T.LatheGeometry(prof, 72), goldMat); ballG.add(ball);
    const steelMat = w.surface({ color: TP.STEEL, roughness: 0.5, metalness: 0.5 }), darkSteel = w.surface({ color: TP.STEEL_DK, roughness: 0.6, metalness: 0.4 });
    const waist = new T.Mesh(new T.TorusGeometry(R + 0.12, 0.16, 12, 72), darkSteel); waist.rotation.x = Math.PI / 2; ballG.add(waist);
    const cradle = new T.Mesh(new T.CylinderGeometry(1.7, 1.2, 0.6, 32), darkSteel); cradle.position.y = -R - 0.15; ballG.add(cradle);
    /* eight cables: from the ceiling ring down past the ball to its waist ring (painted gold) */
    const cableMat = w.surface({ color: '#C9963A', roughness: 0.5, metalness: 0.4 });
    const cables = []; for (let i = 0; i < 8; i++) { const m = new T.Mesh(new T.CylinderGeometry(0.11, 0.11, 1, 10), cableMat); tower.add(m); cables.push(m); }
    const anchorRing = new T.Mesh(new T.CylinderGeometry(4.2, 4.2, 1.2, 40), darkSteel); anchorRing.position.y = TP.ANCHOR_Y - 0.2; tower.add(anchorRing);
    /* eight pistons from the ball's underside down and out to the floor; the hero piston (k = 0,
       toward the camera) is cut open in the oil beat to show the oil going through the holes */
    const pistons = [];
    for (let i = 0; i < 8; i++) {
      const a = Math.PI / 4 + i * Math.PI / 4 - Math.PI / 8;
      const body = new T.Mesh(new T.CylinderGeometry(0.42, 0.42, 3.4, 24), steelMat), rod = new T.Mesh(new T.CylinderGeometry(0.15, 0.15, 3.4, 12), w.surface({ color: '#d8dde1', roughness: 0.3, metalness: 0.7 }));
      const foot = new T.Mesh(new T.BoxGeometry(1.4, 0.5, 1.4), darkSteel);
      tower.add(body, rod, foot);
      pistons.push({ a, body, rod, foot });
    }
    /* the hero piston, cut open: a half shell, the oil inside, the piston head with its holes, and
       jets of oil going through them */
    const hero = new T.Group(); tower.add(hero); h.hero = hero;
    const heatU = { uHeat: { value: 0 } };
    const shell = new T.Mesh(new T.CylinderGeometry(0.62, 0.62, 3.6, 40, 1, true, Math.PI * 0.5, Math.PI), w.surface({ color: TP.STEEL, roughness: 0.45, metalness: 0.5, side: T.DoubleSide }));
    const oilMat = w.surface({ color: TP.OIL, roughness: 0.3, uniforms: heatU, glsl: { albedo: /* glsl */`
      vec3 hot = vec3(1.0, 0.36, 0.08);
      base = mix(base, hot, uHeat * 0.7);
      emit = mix(vec3(0.25, 0.12, 0.02), hot * 2.2, uHeat) * (0.6 + 0.4 * fbm4(L.xy * 6.0 + vec2(0.0, uT * 2.0)));` } });
    const oil = new T.Mesh(new T.CylinderGeometry(0.58, 0.58, 3.5, 40, 1, false, Math.PI * 0.5, Math.PI), oilMat);
    const head = new T.Mesh(new T.CylinderGeometry(0.585, 0.585, 0.3, 40, 1, false, Math.PI * 0.5, Math.PI), w.surface({ color: '#cfd5da', roughness: 0.35, metalness: 0.6 }));
    const heroRod = new T.Mesh(new T.CylinderGeometry(0.16, 0.16, 3.6, 12), w.surface({ color: '#d8dde1', roughness: 0.3, metalness: 0.7 }));
    hero.add(shell, oil, head, heroRod);
    const jetMat = new T.MeshStandardMaterial({ color: new T.Color('#ffb24a'), emissive: new T.Color('#ff8a2a'), emissiveIntensity: 2.2, roughness: 0.4 });
    const jets = w.instances(new T.SphereGeometry(0.05, 8, 6), jetMat, 60); jets.frustumCulled = false; jets.castShadow = false;
    hero.add(jets);   // posed in the hero's frame (instances are added to the scene; re-parent)

    /* ---------- the ghost tower (the payoff: the same tower with no damper) ---------- */
    const ghostMat = new T.MeshBasicMaterial({ color: new T.Color(COL.alert), transparent: true, opacity: 0.0, depthWrite: false, side: T.DoubleSide });
    const ghost = new T.Group(); w.add(ghost);
    const gAll = tpMerge(T, [...geos.glass, ...geos.dark, ...geos.metal]);
    ghost.add(new T.Mesh(gAll, ghostMat));
    const gNeedle = new T.Mesh(new T.CylinderGeometry(0.9, 2.4, 66, 12), ghostMat); gNeedle.position.y = 474; ghost.add(gNeedle);
    const edgeMat = new T.LineBasicMaterial({ color: new T.Color(COL.alert), transparent: true, opacity: 0 });
    const edges = new T.LineSegments(new T.EdgesGeometry(gAll, 20), edgeMat); ghost.add(edges);
    h.ghost = ghost;

    /* ---------- rain: thin streaks round the camera ---------- */
    const NR = 2200, rainMat = new T.MeshBasicMaterial({ color: new T.Color('#a9bccd'), transparent: true, opacity: 0.32, depthWrite: false });
    const rain = w.instances(new T.BoxGeometry(0.018, 1.5, 0.018), rainMat, NR); rain.frustumCulled = false; rain.castShadow = rain.receiveShadow = false;
    const RR = rng(7), drops = []; for (let i = 0; i < NR; i++) drops.push([RR(), RR(), RR(), 0.8 + 0.4 * RR()]);

    const tmp = new T.Vector3(), up = new T.Vector3(0, 1, 0), q = new T.Quaternion();
    const place = (m, a, b, r) => {               // a cylinder of height 1 (or its own length) from a to b
      tmp.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]); const L = tmp.length();
      m.position.set((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2);
      m.quaternion.setFromUnitVectors(up, tmp.normalize());
      if (r != null) m.scale.set(1, L / r, 1);
    };
    h.placeRod = place;

    return (t) => {
      const th = M.theta(t), d = M.d(t);
      tower.rotation.z = -th; tower.position.set(0, 0, 0);
      /* the ball on its cables */
      const b = tpBallLocal(d); ballG.position.set(b[0], b[1], b[2]);
      const sw = Math.atan2(d, TP.ANCHOR_Y - b[1]); ballG.rotation.z = -sw * 0.0;
      for (let i = 0; i < 8; i++) {
        const a = Math.PI / 8 + i * Math.PI / 4, r = R + 0.22;
        const top = [3.9 * Math.cos(a), TP.ANCHOR_Y - 0.6, 3.9 * Math.sin(a)], bot = [b[0] + r * Math.cos(a), b[1], b[2] + r * Math.sin(a)];
        place(cables[i], top, bot, 1);
      }
      /* pistons: the foot fixed to the floor, the body pointing at the ball's underside, the rod
         reaching the ball */
      for (const p of pistons) {
        const ca = Math.cos(p.a), sa = Math.sin(p.a);
        const foot = [6.4 * ca, TP.FLOOR_Y + 0.55, 6.4 * sa], end = [b[0] + 1.75 * ca, b[1] - R + 0.35, b[2] + 1.75 * sa];
        p.foot.position.set(foot[0], foot[1] - 0.2, foot[2]); p.foot.rotation.y = -p.a;
        const dir = [end[0] - foot[0], end[1] - foot[1], end[2] - foot[2]], Ld = Math.hypot(...dir), u = dir.map((x) => x / Ld);
        const bEnd = [foot[0] + u[0] * 3.4, foot[1] + u[1] * 3.4, foot[2] + u[2] * 3.4];
        place(p.body, foot, bEnd, 3.4);
        const rStart = [foot[0] + u[0] * 2.6, foot[1] + u[1] * 2.6, foot[2] + u[2] * 2.6];
        place(p.rod, rStart, end, 3.4);
        p.u = u; p.foot0 = foot; p.end = end; p.L = Ld;
      }
      /* the hero piston: a cut-open copy over piston 0 in the oil beat */
      const hp = pistons[1], showHero = false;
      hero.visible = showHero; hp.body.visible = !showHero;
      if (showHero) {
        hero.position.set(...hp.foot0); hero.quaternion.setFromUnitVectors(up, tmp.set(...hp.u));
        hero.rotateY(-hp.a + Math.PI * 0.0);
        shell.position.y = 1.8; oil.position.y = 1.75;
        const hy = clamp(hp.L - 2.0, 0.6, 3.0); head.position.y = hy; heroRod.position.y = hy + 1.8;
        heatU.uHeat.value = M.heat(t);
        const f = M.flow(t);
        for (let i = 0; i < 60; i++) {
          const lane = i % 3, xs = (lane - 1) * 0.3, s = (i / 60 * 7.13) % 1;
          const u = ((s + t * (0.9 + 0.1 * lane) * Math.sign(f || 1)) % 1 + 1) % 1, k = Math.abs(f);
          const yy = hy + (f >= 0 ? 1 : -1) * (u * 1.1 - 0.15);
          const vis = k > 0.15 && u < 0.95;
          jets.set(i, vis ? [xs + 0.04 * Math.sin(i * 3.1 + u * 9), yy, 0.25 + 0.05 * Math.cos(i)] : [0, -999, 0], vis ? (0.6 + 0.6 * (1 - u)) * k : 0.0001);
        }
        jets.commit();
      }
      /* the ghost */
      const go = M.ghostOn(t);
      ghost.visible = go > 0.001; ghost.rotation.z = -M.ghost(t); ghost.position.x = TP.GHOST_X;
      ghostMat.opacity = 0.32 * go; edgeMat.opacity = 0.75 * go;
      /* lightning */
      const fl = M.flash(t);
      h.bolt.intensity = 9 * fl;
      h.sky.uZenith.value.copy(h.sky0.z).multiplyScalar(1 + 10 * fl);
      h.sky.uHorizon.value.copy(h.sky0.hz).multiplyScalar(1 + 2.5 * fl);
      /* rain round the camera, slanting with the wind, never inside the tower */
      const cam = tpCam(t), cp = cam.from;
      const inside = Math.abs(cp[0]) < 30 && Math.abs(cp[2]) < 30 && cp[1] < 460;
      const box = 70, fall = 30;
      for (let i = 0; i < NR; i++) {
        const [a, bb, cc, sp] = drops[i];
        const y = cp[1] + box - (((bb * 2 * box + t * fall * sp) % (2 * box)) + 2 * box) % (2 * box);
        const x = cp[0] + (a - 0.5) * 2 * box + (cp[1] + box - y) * 0.35, z = cp[2] + (cc - 0.5) * 2 * box;
        const hid = inside || (Math.abs(x) < 34 && Math.abs(z) < 34 && y < 460);
        rain.set(i, hid ? [0, -999, 0] : [x, y, z], hid ? 0.0001 : [1, sp, 1], [0, 0, -0.33]);
      }
      rain.commit();
    };
  }, { film: { samples: 8, shutter: 0.5, aperture: 0, exposure: 1.15, saturation: 1.05, contrast: 1.04, bloom: 0.1, vignette: 0.25, grain: 0.01, near: 0.5, far: 8000 } });
  _TPH = h;
  return _TPW;
}

/* ---------------- the camera: one path for the whole video ---------------- */
let _TPC = null;
function tpCamKeys() {
  if (_TPC) return _TPC;
  const M = tpMotion(), c = M.c;
  const B = TP.BALL;
  const K0 = { from: [170, 300, 420], to: [0, 368, 0], fov: 34 };
  _TPC = [
    [0, K0],
    [c.metre - 0.9, { from: [12, 379.5, 30], to: [0, 377.5, 0], fov: 34 }],
    [c.ball + 0.3, { from: [16, 380, 30], to: [0, 377, 0], fov: 38 }],
    [c.weighs + 0.8, { from: [6, 379.5, 19], to: [0, 377, 0], fov: 40 }],
    [c.cables + 0.2, { from: [-9, 376, 18], to: [0, 383, 0], fov: 42 }],
    [c.real, { from: [-12, 375, 20], to: [0, 388, 0], fov: 44 }],
    [c.sway, { from: [-260, 300, 820], to: [0, 250, 0], fov: 36 }],
    [c.rocking + 0.4, { from: [-120, 270, 900], to: [0, 250, 0], fov: 36 }],
    [c.mech - 0.2, { from: [-60, 300, 760], to: [0, 300, 0], fov: 34 }],
    [c.pend - 0.4, { from: [0, 386, 165], to: [0, 379, 0], fov: 32 }],
    [c.back + 0.8, { from: [10, 384, 150], to: [0, 378, 0], fov: 32 }],
    [c.oil + 0.4, { from: [13, 372.5, 19], to: [0, 372.5, 0], fov: 40 }],
    [c.heat + 0.5, { from: [9, 371.5, 13], to: [1.5, 371.6, 2.0], fov: 38 }],
    [c.pay + 0.6, { from: [120, 280, 1000], to: [-55, 250, 0], fov: 36 }],
    [c.and - 0.1, { from: [60, 260, 980], to: [-55, 250, 0], fov: 36 }],
    [c.end, K0],
  ];
  return _TPC;
}
function tpCam(t) { return camPath(t, tpCamKeys(), { ease: E.ioSine }); }
