'use strict';
/* components.js — the one world of this video: an automatic gearbox laid out along one shaft on a
   dark bench, built in code. From the engine end (+x) to the output end (−x):

     x ≈ 6.0   the torque converter, cut open: the engine's fan (impeller), the second fan (turbine,
               on the input shaft), the stator, and the oil circulating between them
     x ≈ 3.0   two clutch packs (C2, C1): friction discs on the input shaft's hub, steel plates in a
               drum, a piston, and the oil chamber that squeezes them; a valve block feeds them
     x = 0     the hero: a simple planetary gearset — 24-tooth sun (amber, on the input shaft),
               three 12-tooth planets (blue) on a carrier (violet), a 48-tooth ring (steel) inside a
               drum that a red brake band can clamp; C1's drum belongs to the carrier
     x ≈ −2.5  the wheel, on the carrier's output shaft, with a brake disc and caliper

   Every part turns at the speed the gear maths gives (Willis: ωr = ωc − (ωs − ωc)·S/R), and every
   tooth meshes: the planets' and the ring's angles are derived from the sun's and the carrier's.
   With the ring held, the carrier turns at S/(S+R) = 24/72 = 1/3 of the sun: three in, one out.

   Motion is a table integrated once at boot from the narration's cues (speeds → angles), so a frame
   is still a pure function of t.                                                                   */

/* the colour roles, a little deeper for paint under light (the tone mapping lifts and greys bright colours) */
const gbPaint = (role, k = 0.22) => mixToHex(COL[role] || role, '#000000', k);
const GB = { Y: 2.6, S: 24, P: 12, R: 48, M: 0.075, A: 1.35, FACE: 0.34, RING_OUT: 2.05,
  STEEL: '#B7BEC6', STEEL_DK: '#6E767F', FRICTION: '#B9783E', OIL: '#3FD6C6', RUBBER: '#24272C', CASE: '#2A313C' };

/* ---------------- the motion schedule ---------------- */
let _GBM = null;
function gbMotion() {
  if (_GBM) return _GBM;
  const c = {
    set: beatOf('set').t0 - 0.5, hold: at('low', 'hold'), still: at('low', 'still'), crawl: at('low', 'crawl'),
    three: at('low', 'three'), first: at('low', 'first'), lock: at('direct', 'lock'), spins: at('direct', 'spins'),
    one: at('direct', 'one', 2), clutch: beatOf('clutch').t0 - 0.5, valves: at('clutch', 'valves'), oil: at('clutch', 'oil'),
    squeeze: at('clutch', 'squeeze'), lets: at('clutch', 'lets'), another: at('clutch', 'another'), grabs: at('clutch', 'grabs'),
    shift: at('clutch', 'shift'), conv: beatOf('converter').t0 - 0.5, red: at('converter', 'red'), flings: at('converter', 'flings'),
    fan: at('converter', 'fan'), idle: at('converter', 'idle'), weak: at('converter', 'weak'), brake: at('converter', 'brake'),
    pay: beatOf('payoff').t0 - 0.5, ford: at('payoff', 'ford'), tenspeed: at('payoff', 'ten-speed'), four: at('payoff', 'four'),
    ten: at('payoff', 'ten'), four2: at('payoff', 'four', 2), end: DATA.dur,
  };
  c.spin = c.hold + 0.9;                       // the sun is up to speed: the IN / OUT counters start here
  c.dSpin = c.lock + 0.35;                     // direct: counters start here
  /* the gears of the payoff: ten ticks, the tenth on "ten" */
  c.ticks = []; for (let k = 0; k < 10; k++) c.ticks.push(c.ten - (9 - k) * 0.31);
  /* which part of each of the four sets is held (H), locked (L) or free (F), per gear */
  const PAT = ['HFFL', 'HLFF', 'FHLF', 'LFHF', 'FLFH', 'HFLF', 'FHFL', 'LHFF', 'FFHL', 'LLLL'];
  const patAt = (t) => { let g = -1; for (let k = 0; k < 10; k++) if (t >= c.ticks[k]) g = k; return g; };
  const ramp = (t, a, b, v0, v1) => lerp(v0, v1, tw(t, a, b, E.io2));
  /* the sun (input shaft) speed, rad/s */
  const ws = (t) => {
    if (t < c.hold) return 0.35;
    if (t < c.lock) return ramp(t, c.hold + 0.05, c.spin, 0.35, 3.58);             // 0.57 rev/s: 3 turns in 5.3 s, landing just after "First gear"
    if (t < c.conv) return ramp(t, c.lock, c.lock + 0.5, 3.58, 0.6 * Math.PI);   // 0.3 rev/s: 1 turn by "one turn in"
    if (t < c.ford) return ramp(t, c.conv, c.conv + 0.5, 0.6 * Math.PI, 0);         // stopped at the red light
    return ramp(t, c.ford, c.ford + 1.2, 0, 2.2);
  };
  /* carrier / sun for the hero set: 1 = all as one, 1/3 = ring held */
  const third = GB.S / (GB.S + GB.R);
  const k0 = (t) => {
    if (t < c.pay) {
      let k = 1;
      k = lerp(k, third, tw(t, c.hold, c.hold + 0.3));
      k = lerp(k, 1, tw(t, c.lock, c.lock + 0.3));
      k = lerp(k, third, tw(t, c.lets, c.lets + 0.35));
      return k;
    }
    return kOf(0, t);
  };
  const kOfState = (s) => (s === 'H' ? third : s === 'L' ? 1 : 0.62);
  function kOf(j, t) {
    const g = patAt(t);
    if (g < 0) return j === 0 ? third : 1;
    const prev = g > 0 ? PAT[g - 1][j] : (j === 0 ? 'H' : 'L');
    return lerp(kOfState(prev), kOfState(PAT[g][j]), tw(t, c.ticks[g], c.ticks[g] + 0.18));
  }
  /* the engine (impeller) */
  const wi = (t) => (t >= c.conv && t < c.ford ? 3.1 : t >= c.ford ? lerp(3.1, 3.4, tw(t, c.ford, c.ford + 1)) : ws(t) * 1.06 + 0.15);
  /* the oil's circulation speed in the converter (rad/s round its little circle) */
  const wo = (t) => -(0.6 + 0.55 * Math.abs(wi(t) - ws(t)));
  /* integrate everything once */
  const dt = 1 / 240, n = Math.ceil((c.end + 1) / dt) + 2;
  const th = { s: new Float64Array(n), c: [0, 1, 2, 3].map(() => new Float64Array(n)), i: new Float64Array(n), o: new Float64Array(n) };
  for (let k = 1; k < n; k++) {
    const t = (k - 0.5) * dt, s = ws(t);
    th.s[k] = th.s[k - 1] + s * dt;
    th.c[0][k] = th.c[0][k - 1] + s * k0(t) * dt;
    for (let j = 1; j < 4; j++) th.c[j][k] = th.c[j][k - 1] + s * kOf(j, t) * dt;
    th.i[k] = th.i[k - 1] + wi(t) * dt;
    th.o[k] = th.o[k - 1] + wo(t) * dt;
  }
  const look = (arr, t) => { const x = clamp(t / dt, 0, n - 1.001), i = Math.floor(x), f = x - i; return arr[i] * (1 - f) + arr[i + 1] * f; };
  /* states 0..1 */
  const band = (t) => {                          // the brake band on the ring
    if (t < c.pay) return Math.max(win(t, c.hold - 0.05, c.lock + 0.05, 0.15, 0.25), tw(t, c.conv - 0.05, c.conv + 0.25));
    const g = patAt(t); return g < 0 ? 1 : (PAT[g][0] === 'H' ? 1 : 0);
  };
  const c1 = (t) => win(t, c.lock - 0.05, c.lets + 0.2, 0.3, 0.35);                  // C1 locks sun to carrier
  const c2 = (t) => win(t, c.grabs - 0.35, c.conv - 0.1, 0.35, 0.2);                 // C2 grabs
  const caliper = (t) => win(t, c.conv - 0.4, c.ford + 0.2, 0.2, 0.35);              // the wheel's brake
  const S = { c, PAT, patAt, ticks: c.ticks, third };
  S.sun = (t) => look(th.s, t) + (t > c.conv ? 0.018 * Math.sin(TAU * 4.2 * t) * win(t, c.fan, c.ford, 0.3, 0.3) : 0);  // straining at idle
  S.carrier = (j, t) => look(th.c[j], t);
  S.engine = (t) => look(th.i, t);
  S.oilA = (t) => look(th.o, t);
  S.ws = ws; S.k0 = k0; S.kOf = kOf; S.band = band; S.c1 = c1; S.c2 = c2; S.caliper = caliper;
  /* turns counted from t0 (sun, and carrier of the hero set) */
  S.turnsIn = (t, t0) => Math.max(0, (look(th.s, t) - look(th.s, t0)) / TAU);
  S.turnsOut = (t, t0) => Math.max(0, (look(th.c[0], t) - look(th.c[0], t0)) / TAU);
  /* the oil being sent: feed-line flow 0..1 for C1 and C2 */
  S.feed1 = (t) => Math.max(win(t, c.lock - 0.35, c.lock + 0.5, 0.15, 0.3), win(t, c.oil - 0.3, c.squeeze + 0.9, 0.2, 0.4));
  S.feed2 = (t) => win(t, c.another - 0.4, c.grabs + 0.5, 0.2, 0.4);
  S.wheelX = (t) => (t < c.pay - 0.2 ? lerp(-16, -2.55, tw(t, c.conv + 0.6, c.idle - 0.4, E.out3)) : -2.55 - 40 * tw(t, c.pay - 0.2, c.ford + 0.9, E.in2));
  S.cloneIn = (j, t) => pop3(t, c.ford + 0.5 + 0.22 * (j - 1), 0.5);
  return (_GBM = S);
}

/* ---------------- geometry helpers ---------------- */
/* the outline of a gear: external teeth pointing out, or internal teeth pointing in. Tooth k is
   centred on angle 2πk/N (the mesh-phasing formulas rely on this). */
function gbOutline(T, N, m, internal) {
  const rp = N * m / 2, p = TAU / N, pts = [];
  const prof = internal
    ? [[-0.40, rp + 1.25 * m], [-0.30, rp + 1.25 * m], [-0.235, rp], [-0.20, rp - 0.55 * m], [-0.15, rp - m], [0.15, rp - m], [0.20, rp - 0.55 * m], [0.235, rp], [0.30, rp + 1.25 * m], [0.40, rp + 1.25 * m]]
    : [[-0.40, rp - 1.25 * m], [-0.29, rp - 1.25 * m], [-0.262, rp - 0.6 * m], [-0.235, rp], [-0.19, rp + 0.55 * m], [-0.13, rp + m], [0.13, rp + m], [0.19, rp + 0.55 * m], [0.235, rp], [0.262, rp - 0.6 * m], [0.29, rp - 1.25 * m], [0.40, rp - 1.25 * m]];
  for (let k = 0; k < N; k++) for (const [f, r] of prof) { const a = p * (k + f); pts.push(new T.Vector2(r * Math.cos(a), r * Math.sin(a))); }
  return pts;
}
const _circ = (T, r, n = 96, rev = false) => { const a = []; for (let i = 0; i < n; i++) { const u = (rev ? -1 : 1) * TAU * i / n; a.push(new T.Vector2(r * Math.cos(u), r * Math.sin(u))); } return a; };
const _extrude = (T, shape, depth, bevel = 0.012) => {
  const g = new T.ExtrudeGeometry(shape, { depth, bevelEnabled: bevel > 0, bevelThickness: bevel, bevelSize: bevel * 0.8, bevelSegments: 2, curveSegments: 24 });
  g.translate(0, 0, -depth / 2); g.computeVertexNormals();
  return g;
};
function gbGearGeo(T, N, bore) {
  const sh = new T.Shape(gbOutline(T, N, GB.M, false));
  if (bore) sh.holes.push(new T.Path(_circ(T, bore, 40, true)));
  return _extrude(T, sh, GB.FACE);
}
function gbRingGeo(T) {
  const sh = new T.Shape(_circ(T, GB.RING_OUT, 160));
  sh.holes.push(new T.Path(gbOutline(T, GB.R, GB.M, true).reverse()));
  return _extrude(T, sh, GB.FACE + 0.06);
}
/* an annulus (a flat ring) of thickness d, axis z, centred on z = 0 */
function gbAnnulus(T, r0, r1, d, bevel = 0.006) {
  const sh = new T.Shape(_circ(T, r1, 96)); sh.holes.push(new T.Path(_circ(T, r0, 64, true)));
  return _extrude(T, sh, d, bevel);
}
/* a group whose local z runs along the world x axis, at world x */
function gbAxis(w, x, parent) {
  const g = w.group({ at: [x, GB.Y, 0], parent });
  g.rotation.set(0, Math.PI / 2, 0);
  return g;
}

/* ---------------- one planetary gearset ---------------- */
/* returns { root, update(θs, θc, held, locked, glow) } — held: the ring is braked (0..1), locked: sun
   and carrier joined (0..1), both only light the parts; the angles carry the motion */
function gbGearset(T, w, x, o = {}) {
  const root = gbAxis(w, x), sc = o.scale || 1;
  root.scale.setScalar(sc);
  const mat = (c, ex = {}) => w.mat(c, Object.assign({ roughness: 0.48, metalness: 0.08 }, ex));
  const mSun = mat(gbPaint('accent', 0.12)), mPl = mat(gbPaint('subject', 0.2)), mCar = mat(gbPaint('data', 0.25)), mRing = w.mat(GB.STEEL, { roughness: 0.36, metalness: 0.55 });
  const sun = new T.Mesh(gbGearGeo(T, GB.S, 0.16), mSun); sun.castShadow = sun.receiveShadow = true; root.add(sun);
  /* the sun's hub and marker (front face, toward −x) */
  const hub = new T.Mesh(new T.CylinderGeometry(0.26, 0.26, 0.16, 40), mSun); hub.rotation.x = Math.PI / 2; hub.position.z = -0.24; sun.add(hub);
  const mk = new T.Mesh(new T.SphereGeometry(0.075, 20, 14), w.mat('ink', { roughness: 0.4 })); mk.position.set(0.56, 0, -0.19); sun.add(mk);
  /* planets */
  const plGeo = gbGearGeo(T, GB.P, 0.11), planets = [];
  for (let i = 0; i < 3; i++) { const p = new T.Mesh(plGeo, mPl); p.castShadow = p.receiveShadow = true; root.add(p); planets.push(p); }
  /* the carrier: a three-armed spider in front, pins through the planets, a plate behind */
  const car = new T.Group(); root.add(car);
  const spHub = new T.Mesh(new T.CylinderGeometry(0.46, 0.46, 0.1, 48), mCar); spHub.rotation.x = Math.PI / 2; spHub.position.z = -0.31; car.add(spHub);
  for (let i = 0; i < 3; i++) {
    const a = TAU * i / 3, arm = new T.Mesh(new T.BoxGeometry(GB.A, 0.2, 0.09), mCar);
    arm.position.set(Math.cos(a) * GB.A / 2, Math.sin(a) * GB.A / 2, -0.31); arm.rotation.z = a; car.add(arm);
    const pin = new T.Mesh(new T.CylinderGeometry(0.13, 0.13, 0.74, 28), mCar); pin.rotation.x = Math.PI / 2;
    pin.position.set(Math.cos(a) * GB.A, Math.sin(a) * GB.A, 0.0); car.add(pin);
    const cap = new T.Mesh(new T.CylinderGeometry(0.17, 0.17, 0.1, 28), mCar); cap.rotation.x = Math.PI / 2; cap.position.set(Math.cos(a) * GB.A, Math.sin(a) * GB.A, -0.33); car.add(cap);
  }
  const cmk = new T.Mesh(new T.SphereGeometry(0.07, 20, 14), w.mat('ink', { roughness: 0.4 })); cmk.position.set(GB.A, 0, -0.39); car.add(cmk);
  const plate = new T.Mesh(gbAnnulus(T, 0.2, 1.62, 0.08), w.mat(gbPaint('data', 0.55), { roughness: 0.6 })); plate.position.z = 0.31; car.add(plate);
  if (o.rods) for (let i = 0; i < 3; i++) {                     // the carrier's link back to C1's drum
    const a = TAU * (i + 0.5) / 3, L = o.rods, rod = new T.Mesh(new T.CylinderGeometry(0.06, 0.06, L, 16), mCar);
    rod.rotation.x = Math.PI / 2; rod.position.set(Math.cos(a) * 1.0, Math.sin(a) * 1.0, 0.31 + L / 2); car.add(rod);
  }
  if (o.output) {                                                 // the output shaft, forward to the wheel
    const L = o.output, sh = new T.Mesh(new T.CylinderGeometry(0.15, 0.15, L, 32), mCar); sh.rotation.x = Math.PI / 2; sh.position.z = -0.31 - L / 2; car.add(sh);
  }
  /* the ring and its drum */
  const ring = new T.Mesh(gbRingGeo(T), mRing); ring.castShadow = ring.receiveShadow = true; root.add(ring);
  const rmk = new T.Mesh(new T.BoxGeometry(0.1, 0.24, 0.03), w.mat('ink', { roughness: 0.4 })); rmk.position.set(0, 1.92, -0.22); ring.add(rmk);
  /* light the parts: held ring (alert), locked sun + carrier (good) */
  const base = { sun: mSun.color.clone(), car: mCar.color.clone(), ring: mRing.color.clone() };
  const cA = new T.Color(COL.alert), cG = new T.Color(COL.good);
  const update = (ts, tc, held = 0, locked = 0, glow = 1) => {
    const S = GB.S, P = GB.P, R = GB.R;
    sun.rotation.z = ts; car.rotation.z = tc;
    for (let i = 0; i < 3; i++) {
      const ph = tc + TAU * i / 3;
      planets[i].position.set(GB.A * Math.cos(ph), GB.A * Math.sin(ph), 0);
      planets[i].rotation.z = ph + Math.PI - Math.PI / P + (ph - ts) * S / P;
    }
    const tp0 = tc + Math.PI - Math.PI / P + (tc - ts) * S / P;
    ring.rotation.z = tc - Math.PI / R - (tc - tp0) * P / R;
    mRing.emissive.copy(cA); mRing.emissiveIntensity = o.ringGlow ? 0.3 * held * glow : 0;
    mSun.emissive.copy(cG); mSun.emissiveIntensity = 0.1 * locked * glow;
    mCar.emissive.copy(cG); mCar.emissiveIntensity = 0.1 * locked * glow;
  };
  return { root, update, ring, sun, car };
}

/* ---------------- a clutch pack ---------------- */
/* along the shaft from world x0 (the gearset side) to x0 + 1.2: friction discs on the hub, steel
   plates in a drum of bars, a piston, the oil chamber behind it. update(θhub, θdrum, open 0..1,
   oil 0..1, glow 0..1) */
function gbClutch(T, w, x0, drumColor) {
  const root = gbAxis(w, x0), END = 1.2;
  const hubG = new T.Group(), drumG = new T.Group(); root.add(hubG); root.add(drumG);
  const mHub = w.mat(gbPaint('accent', 0.12), { roughness: 0.5 }), mDrum = w.mat(drumColor === GB.STEEL ? drumColor : gbPaint(drumColor, 0.25), { roughness: 0.42, metalness: drumColor === GB.STEEL ? 0.5 : 0.08 });
  const mFr = w.mat(GB.FRICTION, { roughness: 0.75 }), mSt = w.mat(GB.STEEL, { roughness: 0.32, metalness: 0.6 });
  const hub = new T.Mesh(new T.CylinderGeometry(0.4, 0.4, END, 40), mHub); hub.rotation.x = Math.PI / 2; hub.position.z = END / 2; hubG.add(hub);
  for (let i = 0; i < 8; i++) { const a = TAU * i / 8, b = new T.Mesh(new T.BoxGeometry(0.07, 0.07, END - 0.04), mHub); b.position.set(0.42 * Math.cos(a), 0.42 * Math.sin(a), END / 2); b.rotation.z = a; hubG.add(b); }
  /* the drum: two end rings and eight bars */
  for (const z of [0.02, END]) { const r = new T.Mesh(gbAnnulus(T, 0.96, 1.16, 0.06), mDrum); r.position.z = z; drumG.add(r); }
  const back = new T.Mesh(gbAnnulus(T, 0.44, 1.16, 0.06), mDrum); back.position.z = END + 0.03; drumG.add(back);
  for (let i = 0; i < 8; i++) { const a = TAU * (i + 0.5) / 8, b = new T.Mesh(new T.BoxGeometry(0.1, 0.1, END), mDrum); b.position.set(1.09 * Math.cos(a), 1.09 * Math.sin(a), END / 2 + 0.01); b.rotation.z = a; drumG.add(b); }
  /* plates: S F S F S F S F S F S, front (z = 0.06) to back */
  const order = 'SFSFSFSFSFS', TH = { S: 0.04, F: 0.055 }, plates = [];
  const gS = gbAnnulus(T, 0.5, 1.04, TH.S), gF = gbAnnulus(T, 0.43, 0.96, TH.F);
  for (const k of order) { const m = new T.Mesh(k === 'S' ? gS : gF, k === 'S' ? mSt : mFr); m.castShadow = m.receiveShadow = true; (k === 'S' ? drumG : hubG).add(m); plates.push({ k, m }); }
  /* friction grooves: a few radial marks on each disc show it turning */
  const groove = w.mat('#5a3519', { roughness: 0.9 });
  for (const p of plates) if (p.k === 'F') for (let i = 0; i < 6; i++) { const a = TAU * i / 6, g = new T.Mesh(new T.BoxGeometry(0.46, 0.035, TH.F + 0.012), groove); g.position.set(0.7 * Math.cos(a), 0.7 * Math.sin(a), 0); g.rotation.z = a; p.m.add(g); }
  const piston = new T.Mesh(gbAnnulus(T, 0.45, 1.02, 0.1), w.mat(GB.STEEL_DK, { roughness: 0.4, metalness: 0.5 })); drumG.add(piston);
  const mOil = new T.MeshStandardMaterial({ color: new T.Color(GB.OIL), emissive: new T.Color(GB.OIL), emissiveIntensity: 0.2, roughness: 0.3, transparent: true, opacity: 0.92 });
  const oil = new T.Mesh(gbAnnulus(T, 0.46, 1.0, 1, 0), mOil); drumG.add(oil);
  const cG = new T.Color(COL.good);
  const update = (th, td, open, fill, glow = 0) => {
    hubG.rotation.z = th; drumG.rotation.z = td;
    const gap = 0.07 * open; let z = 0.07;
    for (const p of plates) { const d = TH[p.k]; p.m.position.z = z + d / 2; z += d + gap; }
    piston.position.z = z + 0.05;
    const c0 = z + 0.1, c1 = END - 0.005;
    oil.scale.z = Math.max(0.001, c1 - c0); oil.position.z = (c0 + c1) / 2;
    mOil.emissiveIntensity = 0.12 + 0.9 * fill; mOil.opacity = 0.35 + 0.6 * fill;
    mFr.emissive.copy(cG); mFr.emissiveIntensity = 0.18 * glow;
  };
  return { root, update, at: (z) => [x0 + z, GB.Y, 0], end: END };
}

/* ---------------- the torque converter ---------------- */
/* centred on world x0. Static cut-away shells (the cut faces the camera's side: +z, a little up),
   spinning vanes inside, a stator, the engine's flange; the oil is drawn as particles. */
function gbConverter(T, w, x0) {
  const R0 = 0.92, r = 0.46, root = gbAxis(w, x0);
  const cutDir = Math.atan2(0.42, 0.9);                         // the cut's centre, in the world y-z plane, from +z toward +y
  /* lathe φ for a world direction (y, z) = (−ρ cos φ, −ρ sin φ) */
  const phiOf = (ang) => Math.atan2(-Math.cos(ang), -Math.sin(ang));  // ang: angle from +z toward +y
  const gapW = 1.75, phC = phiOf(cutDir);
  const shell = (sign, color) => {
    const pts = []; for (let i = 0; i <= 28; i++) { const a = Math.PI * i / 28; pts.push(new T.Vector2(R0 + r * Math.cos(a), sign * r * Math.sin(a))); }
    const g = new T.LatheGeometry(pts, 72, phC + gapW / 2, TAU - gapW);
    const m = new T.Mesh(g, w.mat(color, { roughness: 0.42, metalness: color === GB.STEEL ? 0.5 : 0.1, side: T.DoubleSide }));
    m.rotation.x = Math.PI / 2; m.castShadow = m.receiveShadow = true; root.add(m); return m;
  };
  shell(1, GB.STEEL);                 // the impeller's shell, engine side (+z local = +x world)
  shell(-1, gbPaint('accent', 0.12));  // the turbine's shell
  /* vanes: half-discs in the meridional plane, 16 per fan */
  const vane = (sign) => { const g = new T.CircleGeometry(r * 0.93, 20, sign > 0 ? 0 : Math.PI, Math.PI); g.rotateX(Math.PI / 2); g.translate(R0, 0, 0); return g; };
  const fan = (sign, color) => {
    const g = new T.Group(); root.add(g);
    const geo = vane(sign), m = w.mat(color, { roughness: 0.45, metalness: 0.15, side: T.DoubleSide });
    for (let i = 0; i < 16; i++) { const v = new T.Mesh(geo, m); v.rotation.z = TAU * i / 16; v.castShadow = true; g.add(v); }
    return g;
  };
  const imp = fan(1, '#D5D9DE'), tur = fan(-1, gbPaint('accent', 0.12));
  /* the stator: a small bladed ring between them, near the axis */
  const stat = new T.Group(); root.add(stat);
  const sring = new T.Mesh(new T.TorusGeometry(R0 - r - 0.02, 0.05, 12, 48), w.mat(GB.STEEL_DK, { roughness: 0.5 })); stat.add(sring);
  for (let i = 0; i < 11; i++) { const a = TAU * i / 11, b = new T.Mesh(new T.BoxGeometry(0.2, 0.025, 0.16), w.mat(GB.STEEL_DK, { roughness: 0.5 })); b.position.set((R0 - r + 0.08) * Math.cos(a), (R0 - r + 0.08) * Math.sin(a), 0); b.rotation.set(0.5, 0, a); stat.add(b); }
  /* the engine's flange (flexplate) with bolts, spinning with the impeller */
  const fl = new T.Group(); root.add(fl);
  const flm = w.mat(GB.STEEL_DK, { roughness: 0.45, metalness: 0.5 });
  const disc = new T.Mesh(new T.CylinderGeometry(1.5, 1.5, 0.07, 72), flm); disc.rotation.x = Math.PI / 2; disc.position.z = r + 0.35; fl.add(disc);
  const crank = new T.Mesh(new T.CylinderGeometry(0.32, 0.32, 0.6, 32), flm); crank.rotation.x = Math.PI / 2; crank.position.z = r + 0.68; fl.add(crank);
  for (let i = 0; i < 8; i++) { const a = TAU * i / 8, b = new T.Mesh(new T.CylinderGeometry(0.07, 0.07, 0.12, 12), w.mat('ink', { roughness: 0.4 })); b.rotation.x = Math.PI / 2; b.position.set(1.25 * Math.cos(a), 1.25 * Math.sin(a), r + 0.3); fl.add(b); }
  const ln = new T.Mesh(new T.CylinderGeometry(0.035, 0.035, r + 0.3, 8), flm); ln.rotation.x = Math.PI / 2; ln.position.z = (r + 0.3) / 2; fl.add(ln);
  /* the oil: particles circulating round the torus section, swirling with the impeller */
  const NO = 240, oil = w.instances(new T.SphereGeometry(0.038, 10, 8), new T.MeshStandardMaterial({ color: new T.Color(GB.OIL), emissive: new T.Color(GB.OIL), emissiveIntensity: 1.1, roughness: 0.4 }), NO);
  oil.castShadow = false;
  const part = []; const rr = rng(11);
  for (let i = 0; i < NO; i++) part.push({ psi: rr() * TAU, a0: rr() * TAU, rad: r * (0.3 + 0.55 * rr()), sw: 0.6 + 0.4 * rr(), sp: 0.85 + 0.3 * rr() });
  const update = (ti, tt, oa, show = 1) => {
    imp.rotation.z = ti; tur.rotation.z = tt; fl.rotation.z = ti;
    for (let i = 0; i < NO; i++) {
      const p = part[i], a = p.a0 + oa * p.sp, rho = R0 + p.rad * Math.cos(a), zz = p.rad * Math.sin(a);
      const psi = p.psi + ti * 0.55 * p.sw + (zz < 0 ? tt * 0.4 : 0);
      /* local (ρ, ψ, z) → world: x = x0 + z, y = Y + ρ cos ψ·…: the group maps local x → −z, y → y, z → x */
      const lx = rho * Math.cos(psi), ly = rho * Math.sin(psi);
      const inCut = Math.cos(Math.atan2(ly, -lx) - cutDir) > Math.cos(gapW / 2 + 0.05);
      oil.set(i, show > 0.01 && inCut ? [x0 + zz, GB.Y + ly, -lx] : [x0, -50, 0], 0.7 + 0.5 * show);
    }
    oil.commit();
  };
  return { root, update, R0, r, x0 };
}

/* ---------------- the world ---------------- */
let _GW = null;
function gbWorld() {
  if (_GW) return _GW;
  const M = gbMotion(), c = M.c;
  const h = { x: { conv: 6.15, c2: 3.15, c1: 1.65, gear: 0, wheel: -2.55 } };
  _GW = world3d(async (T, w) => {
    w.studio({ light: [-6, 10, 9], intensity: 2.3, area: 9 });
    w.ground({ color: mixToHex(STYLE.bg, '#ffffff', 0.06), size: 600, y: -0.002, roughness: 0.95 });
    w.fog(STYLE.bg, 30, 90);
    w.sun({ dir: [7, 5, -6], intensity: 0.55, shadow: false, color: '#9FB8FF' });          // a cool rim from behind
    /* the hero, its band, three silent partners for the payoff */
    const g0 = gbGearset(T, w, h.x.gear, { rods: h.x.c1 - 0.31, output: 2.3 });
    const clones = [1, 2, 3].map((j) => { const g = gbGearset(T, w, -1.6 * j, { scale: [1, 0.86, 0.94, 0.8][j], ringGlow: true }); g.root.scale.setScalar(0.0001); return g; });
    /* the brake band round the ring drum, anchored to the bench */
    const mBand = w.mat(gbPaint('alert', 0.15), { roughness: 0.5, side: T.DoubleSide });
    const bandG = new T.CylinderGeometry(1, 1, 0.42, 96, 1, true, 1.5 * Math.PI + 0.3, TAU - 0.6);
    const band = new T.Mesh(bandG, mBand); band.rotation.z = Math.PI / 2; band.position.set(h.x.gear, GB.Y, 0); band.castShadow = true; w.add(band);
    const anchor = w.box([0.3, GB.Y - 2.05, 0.5], GB.CASE, { at: [h.x.gear, (GB.Y - 2.05) / 2, 0] });
    /* the input shaft (sun), from the gearset to the turbine */
    const inG = gbAxis(w, 0), inShaft = new T.Mesh(new T.CylinderGeometry(0.14, 0.14, h.x.conv - 0.4, 32), w.mat(gbPaint('accent', 0.12), { roughness: 0.45 }));
    inShaft.rotation.x = Math.PI / 2; inShaft.position.z = (h.x.conv - 0.4) / 2; inG.add(inShaft);
    const stripe = new T.Mesh(new T.BoxGeometry(0.04, 0.05, h.x.conv - 0.5), w.mat('ink')); stripe.position.set(0, 0.14, (h.x.conv - 0.4) / 2); inG.add(stripe);
    /* clutch packs */
    const C1 = gbClutch(T, w, h.x.c1, 'data'), C2 = gbClutch(T, w, h.x.c2, GB.STEEL);
    /* the valve block and its feed lines */
    const vbx = (h.x.c1 + h.x.c2) / 2 + 0.6;
    const vb = w.box([2.6, 0.5, 0.9], GB.CASE, { at: [vbx, 1.0, 1.45] });
    w.box([0.3, 0.75, 0.3], GB.STEEL_DK, { at: [vbx, 0.37, 1.45] });
    const feedPts = (xc) => [[xc, 1.25, 1.3], [xc, 1.45, 1.05], [xc, GB.Y - 1.3, 0.5], [xc, GB.Y - 1.02, 0.08]];
    const f1 = w.line(feedPts(h.x.c1 + 1.12), { color: GB.STEEL_DK, radius: 0.045, glow: false }), f2 = w.line(feedPts(h.x.c2 + 1.12), { color: GB.STEEL_DK, radius: 0.045, glow: false });
    const drops = w.instances(new T.SphereGeometry(0.06, 12, 8), new T.MeshStandardMaterial({ color: new T.Color(GB.OIL), emissive: new T.Color(GB.OIL), emissiveIntensity: 1.3 }), 24);
    drops.castShadow = false;
    /* the converter */
    const CV = gbConverter(T, w, h.x.conv);
    /* the wheel: tyre, rim, lug nuts, brake disc and caliper */
    const wheel = gbAxis(w, h.x.wheel), wspin = new T.Group(); wheel.add(wspin);
    const tyre = new T.Mesh(new T.TorusGeometry(1.2, 0.4, 28, 80), w.mat(GB.RUBBER, { roughness: 0.85 })); tyre.castShadow = true; wspin.add(tyre);
    const rim = new T.Mesh(new T.CylinderGeometry(0.95, 0.95, 0.5, 64), w.mat('#C8CDD3', { roughness: 0.35, metalness: 0.6 })); rim.rotation.x = Math.PI / 2; wspin.add(rim);
    for (let i = 0; i < 5; i++) {
      const a = TAU * i / 5, hole = new T.Mesh(new T.CylinderGeometry(0.19, 0.19, 0.52, 24), w.mat('#3A3F46', { roughness: 0.6 }));
      hole.rotation.x = Math.PI / 2; hole.position.set(0.58 * Math.cos(a), 0.58 * Math.sin(a), -0.01); wspin.add(hole);
      const nut = new T.Mesh(new T.CylinderGeometry(0.05, 0.05, 0.56, 10), w.mat('ink')); nut.rotation.x = Math.PI / 2; nut.position.set(0.25 * Math.cos(a + 0.6), 0.25 * Math.sin(a + 0.6), 0); wspin.add(nut);
    }
    const disc = new T.Mesh(new T.CylinderGeometry(1.0, 1.0, 0.07, 64), w.mat('#9097A0', { roughness: 0.4, metalness: 0.6 })); disc.rotation.x = Math.PI / 2; disc.position.z = 0.95; wspin.add(disc);
    for (let i = 0; i < 12; i++) { const a = TAU * i / 12, s = new T.Mesh(new T.BoxGeometry(0.3, 0.03, 0.075), w.mat('#5F666E')); s.position.set(0.7 * Math.cos(a), 0.7 * Math.sin(a), 0.95); s.rotation.z = a + 0.4; wspin.add(s); }
    const mCal = w.mat('alert', { roughness: 0.45 });
    const caliper = new T.Mesh(new T.BoxGeometry(0.34, 0.46, 0.5), mCal); caliper.position.set(h.x.wheel + 0.95, GB.Y + 0.96, 0.0); caliper.castShadow = true; w.add(caliper);
    const calG = new T.Mesh(new T.BoxGeometry(0.1, 0.5, 0.1), w.mat(GB.CASE)); calG.position.set(h.x.wheel + 0.95, GB.Y + 1.25, 0); w.add(calG);
    const cA = new T.Color(gbPaint('alert', 0.15)), cSt = new T.Color(GB.STEEL_DK);
    h.band = band; h.CV = CV; h.C1 = C1; h.C2 = C2; h.g0 = g0;
    return (t) => {
      const ts = M.sun(t), tc = M.carrier(0, t), pay = t >= c.pay;
      const held = M.band(t), l1 = M.c1(t);
      /* the hero set; in the payoff it follows the gear patterns like the others */
      const g = M.patAt(t), pat = g >= 0 ? M.PAT[g] : 'HLLL';
      const flash = g >= 0 ? 1 - 0.5 * tw(t, M.ticks[g], M.ticks[g] + 0.25) : 1;
      g0.update(ts, tc, held, pay ? (pat[0] === 'L' ? 1 : 0) : l1, pay ? flash + 0.4 : 1);
      for (let j = 1; j < 4; j++) {
        const cl = clones[j - 1], k = M.cloneIn(j, t);
        cl.root.scale.setScalar(Math.max(0.0001, k * [1, 0.86, 0.94, 0.8][j]));
        const s = pay ? pat[j] : 'L';
        cl.update(ts * (1 + 0.15 * j), M.carrier(j, t) * (1 + 0.15 * j), s === 'H' ? 1 : 0, s === 'L' ? 1 : 0, flash + 0.4);
      }
      /* the band: closed (r 2.08, glowing) or open (r 2.24, dull) */
      band.scale.set(lerp(2.25, 2.085, held), 1, lerp(2.25, 2.085, held));
      mBand.emissive.copy(cA); mBand.emissiveIntensity = 0.55 * held;
      mBand.color.copy(cSt).lerp(cA, held);
      inG.rotation.z = ts;
      /* clutch packs: C1 = hub (sun) / drum (carrier); C2 = hub (sun) / its own drum, still until it grabs */
      const l2 = M.c2(t);
      C1.update(ts, tc, 1 - l1, l1 + 0.35 * M.feed1(t), l1);
      const g2 = c.grabs - 0.35;                              // C2's drum: still, then dragged up to the hub's speed as it grabs
      C2.update(ts, t < g2 ? 0 : (ts - M.sun(g2)) * l2, 1 - l2, l2 + 0.35 * M.feed2(t), l2);
      /* oil in the feed lines: drops travelling up the line while it feeds */
      const fd = [M.feed1(t), M.feed2(t)], lines = [f1, f2];
      for (let L = 0; L < 2; L++) for (let i = 0; i < 12; i++) {
        const u = (i / 12 + t * 0.9) % 1, on = fd[L] > 0.02;
        drops.set(L * 12 + i, on ? lines[L].curve.getPoint(u).toArray() : [0, -50, 0], on ? 0.4 + 0.6 * fd[L] : 0.0001);
      }
      drops.commit();
      /* the converter: impeller with the engine, turbine with the input shaft */
      CV.update(M.engine(t), ts, M.oilA(t), 1);
      /* the wheel: on the output shaft; slides away for the payoff */
      const wx = M.wheelX(t), cal = M.caliper(t);
      wheel.position.x = wx; wspin.rotation.z = tc;
      caliper.position.x = wx + 0.95; calG.position.x = wx + 0.95;
      caliper.scale.set(lerp(1.5, 1, cal), 1, 1);
      mCal.emissive.copy(cA); mCal.emissiveIntensity = 0.6 * cal; mCal.color.copy(cA).multiplyScalar(lerp(0.5, 1, cal));
    };
  });
  _GW.h = h;
  return _GW;
}

/* where things are, in the world, for pinning overlays */
function gbPoint(name) {
  const x = gbWorld().h.x, Y = GB.Y;
  return {
    sun: [x.gear - 0.3, Y + 0.25, 0.55], planet: [x.gear - 0.25, Y + 1.15, -0.55], ring: [x.gear - 0.2, Y + 1.95, 0.6],
    band: [x.gear, Y + 1.5, 1.55], c1: [x.c1 + 0.55, Y + 1.05, 0.45], c1oil: [x.c1 + 1.1, Y - 0.75, 0.45], c2: [x.c2 + 0.55, Y + 1.05, 0.45],
    valves: [x.c1 + 1.6, 1.25, 1.7], turbine: [x.conv - 0.45, Y + 0.55, 1.15], impeller: [x.conv + 0.45, Y + 0.6, 1.15],
    engine: [x.conv + 0.85, Y + 1.4, 0.2], caliper: [x.wheel + 0.95, Y + 1.0, 0.2], carrier: [x.gear - 0.35, Y - 0.7, -0.7],
  }[name];
}

/* a camera orbiting a target: az 0 = from −x (the output end, looking at the gearset's face),
   az 90 = from +z (side on); el: degrees up */
function gbCam(to, dist, az, el, fov = 34) {
  const a = az * Math.PI / 180, e = el * Math.PI / 180;
  return { from: [to[0] - dist * Math.cos(e) * Math.cos(a), to[1] + dist * Math.sin(e), to[2] + dist * Math.cos(e) * Math.sin(a)], to, fov };
}
/* a label pinned to a part of the world: the plate sits on the left or right of the frame at y,
   its whole width inside the safe area (pointer draws a left label to the left of lx) */
function gbTag(ctx, v, name, side, y, label, color, p, t, size = 40) {
  if (!v || p <= 0) return;
  const pw = measure(ctx, label, size, 800, F.disp) + size;
  const [tx, ty] = v.project(Array.isArray(name) ? name : gbPoint(name));
  const L = 84, R = y > 960 ? 930 : 1000;                       // inside the side margins and left of the buttons
  const fitsL = tx - 40 - pw >= L, fitsR = tx + 40 + pw <= R;
  const left = side === 'left' ? (fitsL || !fitsR) : (!fitsR && fitsL), flipped = (side === 'left') !== left;
  /* at its own margin when it fits; flipped to the other side, it stays beside its target */
  const lx = left ? (flipped ? Math.max(L + pw, tx - 40) : Math.max(L + pw, Math.min(L + 6 + pw, tx - 40)))
                  : (flipped ? Math.min(R - pw, tx + 40) : Math.min(R - pw, Math.max(R - 6 - pw, tx + 40)));
  pointer(ctx, tx, ty, lx, y, label, { p, color, t, size });
}
