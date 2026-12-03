'use strict';
/* =====================================================================
   components.js — the one world of this video: a Greek harbour at golden hour. A thirty-oared
   galley (the Ship of Theseus) lies at the quay; behind it, on the quay, an open shipwright's shed
   with a ship's skeleton on stocks; a white town on the hills, the Acropolis far off in the haze.
   Far to the west of the harbour (x = −3000) stands the second set: Ise Shrine's two plots.

   The hull is built from planks (strakes along the length, each cut into segments), every plank
   its own mesh with its own slot, so a plank can pop out, fly and click into the same slot of the
   other hull. Old planks are dark umber, new planks pale honey (the colour language of the video).

   People: Hobbes (from Wright's portrait), Plutarch (stylised, no likeness claimed) and "you", a
   modern figure whose body is a river of cells. Every pose and plank is a pure function of t, built
   from the narration's cues (shMotion). Units are metres; y = 0 is the water.
   ===================================================================== */

const SH = {
  L: 26, B: 1.8,               // hull length, half-beam (v2: a bigger galley)
  K: 7, J: 10,                 // strakes per side, segments per strake
  HARBOUR: [0, 0.36, 4.4],     // the harbour ship's origin (keel ~ −0.7 below the water)
  SHED: [0, 2.55, -10],        // the rebuilt ship on its stocks in the shed
  QUAY_Y: 0.9,                 // the quay's top
  HOBBES: [14.2, 0.9, -1.3],
  PLUTARCH: [-15.5, 0.9, -1.2],
  YOU: [-12.6, 0.9, -1.0],
  TWIN: [-14.9, 0.9, -1.25],   // the "you" rebuilt from the cells you lost (the loop)
  ISE: [-3000, 0, 0],
  OLD: '#5A3A24', NEW: '#D9A865', RIB: '#7A5634', BRONZE: '#B5803F', STONE: '#CDBE9E', PAVE: '#D8CCB0',
  TILE: '#B5553A', WALL: '#EFE7D6', WATER: '#24636E', SAIL: '#E9DFC8', ROPE: '#B99A66',
};
SH.N = SH.K * SH.J * 2;
const SUN = (() => { const v = [0.5, 0.17, 0.85], l = Math.hypot(...v); return v.map((x) => x / l); })();

/* ---------------- the hull's shape ---------------- */
/* station u ∈ [−1, 1] (stern → bow) and girth v ∈ [0, 1] (keel → gunwale) → local [x, y, z] (side s) */
function shHalfWidth(u) {
  const a = Math.abs(u);
  return SH.B * (u > 0 ? Math.pow(Math.max(0, 1 - Math.pow(a, 2.0)), 0.62) : Math.pow(Math.max(0, 1 - Math.pow(a, 2.6)), 0.5));
}
function shGun(u) { return 1.12 + 0.3 * u * u + 0.6 * Math.pow(Math.max(0, -u), 5); }
function shKeel(u) { return -1.05 + 0.38 * Math.pow(Math.abs(u), 4); }
function shPt(u, v, s) {
  const th = v * Math.PI / 2, hw = shHalfWidth(u), g = shGun(u), k = shKeel(u);
  const z = hw * Math.pow(Math.sin(th), 0.75);
  const y = k + (g - k) * (1 - Math.pow(Math.cos(th), 1.15));
  return [u * SH.L / 2, y, s * z];
}
/* the plank slots: index i → { s, k, j, u0, u1, v0, v1 } */
function shSlots() {
  const out = [];
  const U = (j) => lerp(-0.955, 0.955, j / SH.J), V = (k) => k / SH.K;
  for (const s of [1, -1]) for (let k = 0; k < SH.K; k++) for (let j = 0; j < SH.J; j++) out.push({ s, k, j, u0: U(j), u1: U(j + 1), v0: V(k), v1: V(k + 1) });
  return out;
}

/* ---------------- poses ---------------- */
/* a pose: lean (+ forward), twist (chest yaw), headPitch (+ down), headYaw, crouch (0..1),
   l / r arms [forward raise, out raise, elbow bend], step [x, z], tilt, turn (whole body yaw) */
const POSE0 = { lean: 0, twist: 0, headPitch: 0, headYaw: 0, crouch: 0, l: [0.05, 0.12, 0.15], r: [0.05, 0.12, 0.15], step: [0, 0], tilt: 0, turn: 0 };
function pmix(a, b, k) {
  if (k <= 0) return a; if (k >= 1) return b;
  const o = {};
  for (const key of Object.keys(POSE0)) {
    const x = a[key] == null ? POSE0[key] : a[key], y = b[key] == null ? POSE0[key] : b[key];
    if (Array.isArray(x)) o[key] = x.map((v, i) => lerp(v, y[i], k));
    else o[key] = lerp(x, y, k);
  }
  return o;
}
const P = (o) => Object.assign({}, POSE0, o);
function poseAt(t, keys) {
  let cur = keys[0][1];
  for (let i = 1; i < keys.length; i++) {
    const [t0, p, d = 0.4] = keys[i];
    if (t < t0) break;
    cur = pmix(cur, p, E.ioSine(clamp((t - t0) / d)));
  }
  return cur;
}
function breathe3(t, p, seed = 0) {
  return Object.assign({}, p, { headYaw: p.headYaw + 0.04 * Math.sin(t * 0.7 + seed), lean: p.lean + 0.012 * Math.sin(t * 1.6 + seed), tilt: p.tilt + 0.01 * Math.sin(t * 0.9 + seed * 2) });
}

/* ---------------- the motion: every time from a spoken word ---------------- */
let _SHM = null;
function shMotion() {
  if (_SHM) return _SHM;
  const first = (id) => DATA.words.find((w) => w.beat === id).t0;
  const c = {
    thomas: at('hook', 'thomas'), hobbes0: at('hook', 'hobbes'), theseus0: at('hook', 'theseus'), planks0: at('hook', 'planks'),
    story: first('story') - 0.5, plutarch: at('story', 'plutarch'), athens: at('story', 'athens'), centuries: at('story', 'centuries'),
    every: at('story', 'every'), rotted: at('story', 'rotted'), swapped: at('story', 'swapped'), newA: at('story', 'new'),
    gut: first('gut') - 0.5, original: at('gut', 'original'), left: at('gut', 'left'), never: at('gut', 'never'), same: at('gut', 'same'),
    twist: first('twist') - 0.5, hobbesT: at('twist', 'hobbes'), twistW: at('twist', 'twist'), someone: at('twist', 'someone'), keeps: at('twist', 'keeps'),
    comes: at('twist', 'comes'), rebuilds: at('twist', 'rebuilds'), order: at('twist', 'order'), now: at('twist', 'now'), two: at('twist', 'two'),
    both: at('twist', 'both'), one: at('twist', 'one'), called: at('twist', 'called'), absurd: at('twist', 'absurd'),
    ise: first('ise') - 0.5, japan: at('ise', "japan's"), iseW: at('ise', 'ise'), rebuilt: at('ise', 'rebuilt'), y20: at('ise', '20'), beside: at('ise', 'beside'),
    answer: first('answer') - 0.5, depends: at('answer', 'depends'), wood: at('answer', 'wood'), rebuiltA: at('answer', 'rebuilt'), theseusA: at('answer', "theseus's"),
    harbour: at('answer', 'harbour'), numerically: at('answer', 'numerically'), another: at('answer', 'another'),
    you: first('you') - 0.5, person: at('you', 'person'), stays: at('you', 'stays'), river: at('you', 'river'), spring: at('you', 'spring'),
    youre: at('you', "you're"), harbourY: at('you', 'harbour'), everyY: at('you', 'every'), n330: at('you', '330'), cells: at('you', 'cells'),
    thats: at('you', "that's"), n4: at('you', '4'), second: at('you', 'second'), most: at('you', 'most'), blood: at('you', 'blood'),
    n100: at('you', '100'), n30: at('you', '30'), trillion: at('you', 'trillion'), whole: at('you', 'whole'),
    nowY: at('you', 'now'), imagine: at('you', 'imagine'), keptY: at('you', 'kept'), lost: at('you', 'lost'), rebuiltY: at('you', 'rebuilt'),
    end: DATA.dur,
  };
  /* the shots inside beats */
  c.portrait = c.thomas - 0.15;          // the real portrait (hook)
  c.hobChar = c.portrait + 2.55;          // into the character, same framing
  c.dolly = c.every - 0.35;               // story: Plutarch gives way to the hull
  c.wide2 = c.now - 0.25;                 // twist: two ships
  c.absurdShot = c.called - 0.35;         // twist: Hobbes, absurd
  c.mech0 = c.someone - 0.3;              // twist: the mechanism shot
  c.woodShot = c.wood - 0.75;             // answer: the old wood
  c.harbShot = c.harbour - 0.35;          // answer: the harbour ship
  c.youShot = c.river - 0.45;             // you: the figure
  c.youWide = c.youre - 0.3;              // you: beside the harbour ship
  c.youEnd = c.everyY - 0.25;             // you: 330 billion a day
  c.secShot = c.thats - 0.25;             // you: 3.8 million a second, mostly blood
  c.dayShot = c.n100 - 0.3;               // you: 30 trillion in about 100 days
  c.twinShot = c.nowY - 0.25;             // you: rebuilt from the cells you lost (runs into the opening)

  /* plank processes */
  const slots = shSlots(), n = slots.length;
  const slotIx = (s, k, j) => slots.findIndex((q) => q.s === s && q.k === k && q.j === j);
  const firstA = [slotIx(1, 4, 3), slotIx(1, 5, 3), slotIx(1, 3, 3)];
  const ordA = firstA.concat(slots.map((_, i) => i).filter((i) => !firstA.includes(i)).sort((a, b) => hash(a * 7.13 + 1) - hash(b * 7.13 + 1)));
  const rankA = new Array(n); ordA.forEach((i, r) => { rankA[i] = r; });
  const rankB = slots.map((sl) => ((SH.J - 1 - sl.j) * SH.K + sl.k) / (SH.J * SH.K - 1) * 0.97 + (sl.s > 0 ? 0 : 0.03));
  const A0 = c.every - 0.15, A1 = c.left + 0.15;
  const RW0 = c.twist + 0.2, RW1 = c.hobbesT + 0.5;
  const B0 = c.someone - 0.05, FD = 1.3, SW = Math.max(c.order - c.someone + 0.1, c.now - 0.3 - FD - B0);
  const POP = 0.28, NEWIN = 0.4;
  const S = { c, slots, A0, A1, RW0, RW1, B0, SW, FD };

  /* state of slot i at process time: returns { h: 'old'|'new'|'none', hk (0..1 slide of the new plank in),
     o: { mode: 'harbour'|'pop'|'fly'|'shed'|'gone'|'dissolve', k }, glow } */
  const firstB = [slotIx(1, 4, 5), slotIx(1, 4, 4), slotIx(1, 5, 5)];
  const ordB = firstB.concat(slots.map((_, i) => i).filter((i) => !firstB.includes(i)).sort((a, b) => rankB[a] - rankB[b]));
  const posB = new Array(n); ordB.forEach((i, r) => { posB[i] = r; });
  const FB = [0, 1.15, 2.1], TB = 2.75;   // the first three take off alone; the rest follow from TB, faster and faster
  const startB = (i) => posB[i] < 3 ? FB[posB[i]] : TB + (SW - TB) * Math.pow((posB[i] - 3) / (n - 4), 0.8);
  const procB = (i, tau) => {
    if (posB[i] < 3 && tau >= 0) {          /* a slow, single flight: pop, glow, a long arc, settle */
      const p = startB(i), age = tau - p, FDs = 2.0, POPs = 0.45;
      if (age < 0) return { h: 'old', o: { mode: 'harbour' }, glow: prog(tau, p - 0.35, p) };
      const hk = prog(age, POPs + 0.15, POPs + 0.15 + 0.7), h = age > POPs + 0.15 ? 'new' : 'none';
      if (age < POPs) return { h, hk, o: { mode: 'pop', k: age / POPs }, glow: 1 };
      if (age < FDs) return { h, hk, o: { mode: 'fly', k: (age - POPs) / (FDs - POPs) }, glow: 1 };
      return { h, hk, o: { mode: 'shed', k: 1 }, glow: 1 - prog(age, FDs, FDs + 0.8) };
    }
    const p = posB[i] < 3 ? rankB[i] * SW : startB(i);
    if (tau < p - 0.25) return { h: 'old', o: { mode: 'harbour' }, glow: 0 };
    if (tau < p) return { h: 'old', o: { mode: 'harbour' }, glow: prog(tau, p - 0.25, p) };
    const age = tau - p;
    const hk = prog(age, POP + 0.1, POP + 0.1 + NEWIN);
    const h = age > POP + 0.1 ? 'new' : 'none';
    if (age < POP) return { h, hk, o: { mode: 'pop', k: age / POP }, glow: 1 };
    if (age < FD) return { h, hk, o: { mode: 'fly', k: (age - POP) / (FD - POP) }, glow: 1 };
    return { h, hk, o: { mode: 'shed', k: 1 }, glow: 1 - prog(age, FD, FD + 0.6) };
  };
  const FA = [0, 1.45, 2.6], TA = 3.6, WA = A1 - A0 - 1.0;   // three slow swaps, close up; then the rest, faster and faster
  const procA = (i, tau) => {
    const r = rankA[i], slow = r < 3, f = slow ? 2.0 : 1;
    const p = slow ? FA[r] : TA + (WA - TA) * Math.pow((r - 3) / (n - 4), 0.75);
    if (tau < p) return { h: 'old', o: { mode: 'harbour' }, glow: 0 };
    const age = tau - p, pop = POP * f, dis = 0.75 * f, nin = NEWIN * f;
    const hk = prog(age, pop + 0.05, pop + 0.05 + nin);
    const h = age > pop + 0.05 ? 'new' : 'none';
    if (age < pop) return { h, hk, o: { mode: 'pop', k: age / pop }, glow: 0 };
    if (age < pop + dis) return { h, hk, o: { mode: 'dissolve', k: (age - pop) / dis }, glow: 0 };
    return { h, hk, o: { mode: 'gone' }, glow: 0 };
  };
  const ALLNEW = { h: 'new', hk: 1, o: { mode: 'gone' }, glow: 0 };
  const DONE = { h: 'new', hk: 1, o: { mode: 'shed', k: 1 }, glow: 0 };
  const ALLOLD = { h: 'old', o: { mode: 'harbour' }, glow: 0 };
  S.slot = (i, t) => {
    if (t < c.story) return procB(i, SW * (0.18 + 0.42 * t / c.story));      // the hook: planks already flying
    if (t < c.twist) return t < A0 ? ALLOLD : procA(i, t - A0);
    if (t < RW0) return ALLNEW;
    if (t < RW1) return procA(i, (A1 - A0 + 2.0) * (1 - E.io2(prog(t, RW0, RW1))));  // the rewind
    if (t < c.ise) return t < B0 ? ALLOLD : procB(i, t - B0);
    return DONE;
  };
  S.shedVisible = (t) => true;
  S.rewinding = (t) => t > RW0 && t < RW1;
  /* the answer: the rebuilt ship glows as "Theseus's" */
  S.shedGlow = (t) => (t > c.answer && t < c.you ? tw(t, c.rebuiltA - 0.1, c.rebuiltA + 0.5) * (1 - tw(t, c.harbShot - 0.1, c.harbShot + 0.4)) : 0);

  /* Hobbes */
  const watch = (t) => P({ headPitch: -0.05, headYaw: -0.5 + 0.25 * Math.sin(t * 0.5), l: [0.35, 0.1, 1.35], r: [0.08, 0.12, 0.25], lean: 0.05 });
  const finger = P({ headPitch: -0.08, headYaw: 0.15, r: [1.25, 0.15, 1.75], l: [0.35, 0.1, 1.3], lean: 0.03 });
  const shakeP = (t) => P({ headPitch: 0.06, headYaw: 0.28 * Math.sin((t - c.absurd) * 9) * Math.exp(-Math.max(0, t - c.absurd) * 1.2), l: [0.6, 0.55, 0.9], r: [0.6, 0.55, 0.9], lean: 0.04 });
  const point = P({ headPitch: 0.0, headYaw: -0.35, twist: -0.3, turn: -0.75, r: [1.4, 0.35, 0.1], l: [0.3, 0.1, 1.3], lean: 0.02 });
  const chest = P({ headPitch: 0.12, headYaw: 0.1, r: [0.35, -0.42, 1.5], l: [0.1, 0.12, 0.3], lean: 0.05 });
  S.hobbes = (t) => {
    let p;
    if (t < c.story) p = poseAt(t, [[0, watch(t)], [c.planks0 - 0.4, P({ headPitch: -0.12, headYaw: -0.95, l: [0.35, 0.1, 1.35], r: [0.08, 0.12, 0.25], lean: 0.04, twist: -0.2 }), 0.9]]);
    else if (t < c.ise) p = poseAt(t, [[0, P({ headPitch: 0.02, headYaw: 0.1, l: [0.35, 0.1, 1.35], r: [0.08, 0.12, 0.25], lean: 0.05 })],
      [c.twistW - 0.5, finger, 0.45], [c.someone + 0.2, watch(t), 0.6], [c.absurdShot, P({ headPitch: 0.05, headYaw: 0.05, l: [0.35, 0.1, 1.3], r: [0.1, 0.12, 0.3], lean: 0.04 }), 0.3],
      [c.absurd - 0.3, shakeP(t), 0.25]]);
    else if (t < c.you) p = poseAt(t, [[0, P({ headPitch: 0.02, headYaw: 0.2, l: [0.35, 0.1, 1.35], r: [0.08, 0.12, 0.25], lean: 0.05 })], [c.depends - 0.25, point, 0.5]]);
    else p = poseAt(t, [[0, P({ headPitch: 0.04, headYaw: 0.15, l: [0.35, 0.1, 1.35], r: [0.08, 0.12, 0.25], lean: 0.05 })], [c.person - 0.15, chest, 0.5]]);
    return breathe3(t, p, 1);
  };
  /* Plutarch: unrolls his scroll, then gestures to the ship */
  S.plutarch = (t) => breathe3(t, poseAt(t, [[0, P({ headPitch: 0.25, headYaw: 0.05, l: [0.95, 0.2, 1.2], r: [0.95, -0.2, 1.2] })],
    [c.athens - 0.2, P({ headPitch: 0.0, headYaw: 0.5, twist: 0.2, l: [0.9, 0.15, 1.25], r: [1.25, -0.5, 0.25] }), 0.55]]), 2);
  /* you: standing, breathing */
  S.you = (t) => breathe3(t, P({ headPitch: 0.02, l: [0.04, 0.1, 0.12], r: [0.04, 0.1, 0.12] }), 3);
  return (_SHM = S);
}

/* ---------------- geometry ---------------- */
/* a plank: the patch of the hull between (u0..u1) × (v0..v1) on side s, thick, with UVs (x: metres
   along the hull, y: across the plank), centred on its own centroid. Returns { geo, ctr, nrm } */
function shPlankGeo(T, sl, gap = 0.012) {
  const NU = 10, NV = 4, TH = 0.055;
  const du = (sl.u1 - sl.u0), dv = (sl.v1 - sl.v0);
  const ua = sl.u0 + du * gap * 0.5, ub = sl.u1 - du * gap * 0.5, va = sl.v0 + dv * 0.04, vb = sl.v1 - dv * 0.04;
  const pts = [], nrms = [];
  const at = (a, b) => shPt(lerp(ua, ub, a), lerp(va, vb, b), sl.s);
  for (let iv = 0; iv <= NV; iv++) for (let iu = 0; iu <= NU; iu++) {
    const a = iu / NU, b = iv / NV, p = at(a, b);
    const e = 1e-3, pu = at(a + e, b), pv = at(a, b + e);
    const tu = [pu[0] - p[0], pu[1] - p[1], pu[2] - p[2]], tv = [pv[0] - p[0], pv[1] - p[1], pv[2] - p[2]];
    let nn = [tu[1] * tv[2] - tu[2] * tv[1], tu[2] * tv[0] - tu[0] * tv[2], tu[0] * tv[1] - tu[1] * tv[0]];
    const l = Math.hypot(...nn) || 1; nn = nn.map((x) => x / l);
    if (nn[2] * sl.s < 0 || (Math.abs(nn[2]) < 0.2 && nn[1] > 0)) nn = nn.map((x) => -x);
    pts.push(p); nrms.push(nn);
  }
  const mid = pts[Math.floor(NV / 2) * (NU + 1) + Math.floor(NU / 2)], mn = nrms[Math.floor(NV / 2) * (NU + 1) + Math.floor(NU / 2)];
  const pos = [], uv = [], idx = [];
  const len = (ub - ua) * SH.L / 2;
  /* outer then inner grid */
  for (let layer = 0; layer < 2; layer++) for (let q = 0; q < pts.length; q++) {
    const p = pts[q], nn = nrms[q], off = layer ? -TH : 0;
    pos.push(p[0] + nn[0] * off - mid[0], p[1] + nn[1] * off - mid[1], p[2] + nn[2] * off - mid[2]);
    uv.push((q % (NU + 1)) / NU * len, Math.floor(q / (NU + 1)) / NV);
  }
  const G = (layer, iu, iv) => layer * pts.length + iv * (NU + 1) + iu;
  for (let iv = 0; iv < NV; iv++) for (let iu = 0; iu < NU; iu++) {
    const a = G(0, iu, iv), b = G(0, iu + 1, iv), cc = G(0, iu + 1, iv + 1), d = G(0, iu, iv + 1);
    idx.push(a, b, cc, a, cc, d);
    const a2 = G(1, iu, iv), b2 = G(1, iu + 1, iv), c2 = G(1, iu + 1, iv + 1), d2 = G(1, iu, iv + 1);
    idx.push(a2, c2, b2, a2, d2, c2);
  }
  /* the edges */
  const edge = (list) => { for (let q = 0; q < list.length - 1; q++) { const [a, b] = [list[q], list[q + 1]]; idx.push(G(0, ...a), G(1, ...a), G(1, ...b), G(0, ...a), G(1, ...b), G(0, ...b)); } };
  const bottom = [], top = [], left = [], right = [];
  for (let iu = 0; iu <= NU; iu++) { bottom.push([iu, 0]); top.push([NU - iu, NV]); }
  for (let iv = 0; iv <= NV; iv++) { right.push([NU, iv]); left.push([0, NV - iv]); }
  edge(bottom); edge(right); edge(top); edge(left);
  const geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
  geo.setIndex(idx); geo.computeVertexNormals();
  return { geo, ctr: mid, nrm: mn };
}

/* the static parts of a galley: keel, ribs, stem and stern posts, gunwale rails; and, when dressed,
   deck, ram, mast and furled sail, oars. Returns a Group */
function shFrame(T, w, mats, o = {}) {
  const g = new T.Group();
  const tube = (pts, r, mat, closed = false) => {
    const curve = new T.CatmullRomCurve3(pts.map((p) => new T.Vector3(...p)), closed, 'catmullrom', 0.5);
    const m = new T.Mesh(new T.TubeGeometry(curve, Math.max(16, pts.length * 6), r, 10, closed), mat);
    m.castShadow = m.receiveShadow = true; g.add(m); return m;
  };
  /* keel */
  const kp = []; for (let i = 0; i <= 24; i++) { const u = lerp(-0.99, 0.99, i / 24); kp.push([u * SH.L / 2, shKeel(u) - 0.05, 0]); }
  tube(kp, 0.11, mats.rib);
  /* ribs */
  const nr = o.ribs || 17;
  for (let r = 0; r < nr; r++) {
    const u = lerp(-0.86, 0.86, r / (nr - 1)), pts = [];
    for (let i = 0; i <= 12; i++) pts.push(shPt(u, 1 - i / 12, 1).map((x, q) => (q === 2 ? x * 0.985 : x)));
    for (let i = 1; i <= 12; i++) pts.push(shPt(u, i / 12, -1).map((x, q) => (q === 2 ? x * 0.985 : x)));
    tube(pts.map((p) => [p[0], p[1] + 0.01, p[2]]), 0.05, mats.rib);
  }
  /* gunwale rails */
  for (const s of [1, -1]) { const pts = []; for (let i = 0; i <= 30; i++) { const u = lerp(-0.975, 0.97, i / 30); const p = shPt(u, 1, s); pts.push([p[0], p[1] + 0.035, p[2] * 1.01]); } tube(pts, 0.06, mats.rail); }
  /* stem (bow) and the curling stern post (aphlaston), scaled to the hull */
  const fx = SH.L / 20, fy = 1.2;
  const S2 = (pts) => pts.map(([x, y, z]) => [x * fx, y * fy, z]);
  tube([[9.3 * fx, shKeel(0.93) - 0.05, 0], ...S2([[10.05, -0.4, 0], [10.25, 0.6, 0], [10.15, 1.5, 0], [9.95, 1.85, 0]])], 0.15, mats.rib);
  const sternPts = S2([[-10.0, -0.3, 0], [-10.55, 0.9, 0], [-10.75, 2.1, 0], [-10.45, 3.1, 0], [-9.85, 3.55, 0], [-9.4, 3.35, 0], [-9.55, 3.05, 0]]);
  tube([[-9.3 * fx, shKeel(-0.93) - 0.05, 0], ...sternPts], 0.16, mats.rib);
  /* the aphlaston's fan: thinner curled ribs spreading either side of the post */
  for (const dz of [-0.36, -0.18, 0.18, 0.36]) {
    const sp = Math.abs(dz) / 0.36;
    tube(sternPts.slice(2).map(([x, y, z], i) => [x + 0.12 * sp * i, y - 0.1 * sp * i, dz * (0.4 + 0.25 * i)]), 0.07, mats.rib);
  }
  if (o.dressed) {
    const DY = shGun(0) - 0.32;
    /* deck */
    const sh = new T.Shape();
    for (let i = 0; i <= 40; i++) { const u = lerp(-0.92, 0.92, i / 40); sh.lineTo(u * SH.L / 2, shHalfWidth(u) * 0.93); }
    for (let i = 40; i >= 0; i--) { const u = lerp(-0.92, 0.92, i / 40); sh.lineTo(u * SH.L / 2, -shHalfWidth(u) * 0.93); }
    const deck = new T.Mesh(new T.ShapeGeometry(sh, 40), mats.deck); deck.rotation.x = -Math.PI / 2; deck.position.y = DY; deck.receiveShadow = true; g.add(deck);
    const box = (sx, sy, sz, at, mat, rot) => { const m = new T.Mesh(new T.BoxGeometry(sx, sy, sz), mat); m.position.set(...at); if (rot) m.rotation.set(...rot); m.castShadow = m.receiveShadow = true; g.add(m); return m; };
    /* raised decks at bow and stern, each with a low rail */
    { const ub = 0.8, us = -0.8, xb = ub * SH.L / 2, xs = us * SH.L / 2;
      box(2.6, 0.14, shHalfWidth(0.86) * 1.9, [xb + 0.9, shGun(0.85) - 0.12, 0], mats.deck);
      box(3.0, 0.14, shHalfWidth(-0.86) * 1.9, [xs - 0.9, shGun(-0.85) - 0.1, 0], mats.deck);
      for (const s of [1, -1]) box(3.0, 0.32, 0.07, [xs - 0.9, shGun(-0.85) + 0.1, s * shHalfWidth(-0.86) * 0.92], mats.rail); }
    /* rowing benches (thwarts) and the thirty oars, drawn in and laid along the benches */
    for (let i = 0; i < 15; i++) { const u = lerp(-0.6, 0.62, i / 14), hw = shHalfWidth(u); box(0.24, 0.09, hw * 1.86, [u * SH.L / 2, DY + 0.34, 0], mats.rail); }
    { const oarG = new T.CylinderGeometry(0.045, 0.05, 6.6, 8), bladeG = new T.BoxGeometry(0.07, 1.1, 0.26);
      for (const s of [1, -1]) for (let i = 0; i < 6; i++) {
        const og = new T.Group(); og.position.set(-0.6 + 0.35 * i * s, DY + 0.45 + 0.07 * (i % 2), s * (0.45 + 0.13 * i)); og.rotation.z = Math.PI / 2 + 0.02 * (i - 2.5); g.add(og);
        const oar = new T.Mesh(oarG, mats.oar); oar.castShadow = true; og.add(oar);
        const blade = new T.Mesh(bladeG, mats.oar); blade.position.y = -3.4; blade.rotation.y = Math.PI / 2; blade.castShadow = true; og.add(blade);
      } }
    /* a painted band under the rail, and the tholes the oars pull against */
    for (const s of [1, -1]) { const pts = []; for (let i = 0; i <= 40; i++) { const u = lerp(-0.96, 0.95, i / 40); const p = shPt(u, 0.955, s); pts.push([p[0], p[1], p[2] * 1.03]); } tube(pts, 0.055, mats.paint); }
    { const tg = new T.CylinderGeometry(0.03, 0.035, 0.26, 8);
      for (const s of [1, -1]) for (let i = 0; i < 15; i++) { const u = lerp(-0.62, 0.66, i / 14), p = shPt(u, 1, s); const m = new T.Mesh(tg, mats.rib); m.position.set(p[0], p[1] + 0.17, p[2] * 1.01); m.castShadow = true; g.add(m); } }
    /* the bronze ram and the smaller ram above it */
    const ram = new T.Mesh(new T.ConeGeometry(0.34, 2.0, 20), mats.bronze); ram.rotation.z = -Math.PI / 2; ram.position.set(10.75 * fx + 0.2, -0.3, 0); ram.scale.set(1, 1, 0.75); ram.castShadow = true; g.add(ram);
    const ramB = new T.Mesh(new T.CylinderGeometry(0.4, 0.4, 0.45, 20), mats.bronze); ramB.rotation.z = -Math.PI / 2; ramB.position.set(10.05 * fx + 0.1, -0.3, 0); ramB.scale.set(1, 1, 0.8); g.add(ramB);
    const pro = new T.Mesh(new T.ConeGeometry(0.17, 0.8, 16), mats.bronze); pro.rotation.z = -Math.PI / 2; pro.position.set(10.25 * fx + 0.35, 0.55, 0); g.add(pro);
    /* catheads: short beams across the bow */
    box(0.24, 0.24, shHalfWidth(0.78) * 2 + 1.0, [0.78 * SH.L / 2, shGun(0.78) - 0.05, 0], mats.rail);
    /* two steering oars at the stern quarters */
    for (const s of [1, -1]) {
      const u = -0.8, sg = new T.Group(); sg.position.set(u * SH.L / 2, shGun(u) + 0.35, s * (shHalfWidth(u) + 0.22)); sg.rotation.set(s * 0.16, 0, -0.5); g.add(sg);
      const shaft = new T.Mesh(new T.CylinderGeometry(0.08, 0.09, 4.4, 10), mats.oar); shaft.position.y = -2.0; shaft.castShadow = true; sg.add(shaft);
      const blade = new T.Mesh(new T.BoxGeometry(0.09, 1.6, 0.55), mats.oar); blade.position.y = -3.9; blade.rotation.y = Math.PI / 2; blade.castShadow = true; sg.add(blade);
      const tiller = new T.Mesh(new T.CylinderGeometry(0.04, 0.04, 1.0, 8), mats.rib); tiller.position.set(0, 0.1, -s * 0.45); tiller.rotation.x = Math.PI / 2; sg.add(tiller);
    }
    /* mast, yard and the furled sail with its brails; stays and shrouds */
    const MX = 1.0, MH = 11.2, top = DY + MH;
    const mast = new T.Mesh(new T.CylinderGeometry(0.12, 0.17, MH, 14), mats.rail); mast.position.set(MX, DY + MH / 2, 0); mast.castShadow = true; g.add(mast);
    const cap = new T.Mesh(new T.BoxGeometry(0.36, 0.42, 0.32), mats.rib); cap.position.set(MX, top - 0.05, 0); g.add(cap);
    const yard = new T.Mesh(new T.CylinderGeometry(0.08, 0.08, 12.4, 10), mats.rail); yard.rotation.x = Math.PI / 2; yard.position.set(MX, top - 0.5, 0); g.add(yard);
    const sail = new T.Mesh(new T.CapsuleGeometry(0.27, 11.2, 6, 14), mats.sail); sail.rotation.x = Math.PI / 2; sail.position.set(MX, top - 0.82, 0); sail.scale.set(1, 1, 1.25); sail.castShadow = true; g.add(sail);
    for (let i = 0; i < 7; i++) { const r = new T.Mesh(new T.TorusGeometry(0.3, 0.025, 6, 18), mats.rope); r.position.set(MX, top - 0.8, -5.0 + i * (10 / 6)); r.scale.set(1, 1.2, 1); g.add(r); }
    tube([[MX, top - 0.2, 0], [9.95 * fx, 1.85 * fy, 0]], 0.022, mats.rope);
    tube([[MX, top - 0.2, 0], [-10.3 * fx, 3.2 * fy, 0]], 0.022, mats.rope);
    for (const s of [1, -1]) for (const dx of [-0.9, 0.9]) { const p = shPt((MX + dx) / (SH.L / 2), 1, s); tube([[MX, top - 0.35, 0], [p[0], p[1] + 0.05, p[2]]], 0.014, mats.rope); }
    /* a pennant at the stern */
    { const fl = new T.Mesh(new T.PlaneGeometry(0.9, 0.32), mats.paint); fl.position.set(-9.9 * fx + 0.45, 3.65 * fy + 0.05, 0); fl.material = mats.paint; g.add(fl); }
    if (o.oars) {
    const oarG = new T.CylinderGeometry(0.035, 0.04, 5.2, 8), bladeG = new T.BoxGeometry(0.06, 0.95, 0.24);
    for (const s of [1, -1]) for (let i = 0; i < 15; i++) {
      const u = lerp(-0.62, 0.66, i / 14), p = shPt(u, 0.97, s);
      const og = new T.Group(); og.position.set(p[0], p[1] + 0.05, p[2]); g.add(og);
      const oar = new T.Mesh(oarG, mats.oar); og.add(oar); oar.rotation.x = s * Math.PI / 2; oar.position.set(0, 0, s * 2.1);
      const blade = new T.Mesh(bladeG, mats.oar); blade.position.set(0, 0, s * 4.55); blade.rotation.x = Math.PI / 2; og.add(blade);
      og.rotateX(s * 0.42);
    }
    }
  }
  return g;
}

/* a person, 1.8 m, feet at the origin, facing +z. kind: 'hobbes' | 'plutarch' | 'you'. Returns { g, set(pose), hand } */
function shFigure(T, w, kind) {
  const ghost = kind === 'you';
  const m = (c, r = 0.65) => {
    const mm = w.mat(c, { roughness: r });
    if (ghost) { mm.transparent = true; mm.opacity = 0.26; mm.depthWrite = false; mm.emissive = new T.Color(c); mm.emissiveIntensity = 0.12; }
    return mm;
  };
  const C = {
    hobbes: { coat: '#1C1D23', trou: '#1A1B20', skin: '#E7BFA0', hair: '#E6DFD2', brow: '#DCD6CB', mous: '#B48A6C', beard: '#E3DED4', shoe: '#141315' },
    plutarch: { coat: '#E9E1CF', trou: '#E9E1CF', skin: '#C99A72', hair: '#8C8478', brow: '#6E665C', mous: '#958C80', beard: '#9A9184', shoe: '#7A5634', trim: '#9C4A2E' },
    you: { coat: '#9FE6F0', trou: '#9FE6F0', skin: '#9FE6F0', hair: '#9FE6F0', brow: '#9FE6F0', mous: null, beard: null, shoe: '#9FE6F0' },
  }[kind];
  const mCoat = m(C.coat, 0.7), mTrou = m(C.trou, 0.75), mSkin = m(C.skin, 0.55), mHair = m(C.hair, 0.85), mShoe = m(C.shoe, 0.45);
  const mDark = ghost ? m('#9FE6F0') : w.mat('#17120f', { roughness: 0.4 }), mWhite = w.mat('#F3EFE6', { roughness: 0.8, side: T.DoubleSide });
  const mBrow = m(C.brow, 0.85);
  const g = new T.Group();
  const V = (x, y) => new T.Vector2(x, y);
  const add = (parent, geo, mat, at = [0, 0, 0], rot = null, sc = null) => {
    const mesh = new T.Mesh(geo, mat); mesh.position.set(at[0], at[1], at[2]);
    if (rot) mesh.rotation.set(rot[0], rot[1], rot[2]); if (sc) mesh.scale.set(sc[0], sc[1], sc[2]);
    mesh.castShadow = !ghost; mesh.receiveShadow = !ghost; parent.add(mesh); return mesh;
  };
  const HIP = 0.93;
  const root = new T.Group(); g.add(root);
  const hips = new T.Group(); hips.position.y = HIP; root.add(hips);
  add(hips, new T.SphereGeometry(0.155, 24, 16), mTrou, [0, -0.02, 0], null, [1, 0.6, 0.78]);
  const legs = [];
  for (const sx of [1, -1]) {
    const hipJ = new T.Group(); hipJ.position.set(sx * 0.085, -0.03, 0); hips.add(hipJ);
    add(hipJ, new T.CapsuleGeometry(0.07, 0.3, 6, 16), mTrou, [0, -0.21, 0]);
    const knee = new T.Group(); knee.position.y = -0.44; hipJ.add(knee);
    add(knee, new T.CapsuleGeometry(0.058, 0.3, 6, 16), kind === 'plutarch' ? mSkin : mTrou, [0, -0.2, 0]);
    const ankle = new T.Group(); ankle.position.y = -0.43; knee.add(ankle);
    add(ankle, new T.SphereGeometry(0.062, 18, 12), mShoe, [0, -0.025, 0.055], null, [0.85, 0.6, 1.9]);
    legs.push({ hipJ, knee, ankle });
  }
  const chest = new T.Group(); hips.add(chest);
  const torsoProf = [[0.0, 0.0], [0.15, 0.0], [0.152, 0.08], [0.142, 0.18], [0.163, 0.31], [0.182, 0.41], [0.172, 0.48], [0.11, 0.535], [0.0, 0.55]].map(([r, y]) => V(r, y));
  add(chest, new T.LatheGeometry(torsoProf, 32), mCoat, [0, 0, 0], null, [1, 1, 0.7]);
  if (kind === 'hobbes') {
    /* a long black gown, closed, to the shins; the falling-band collar, white, spread over the chest */
    const gown = add(hips, new T.CylinderGeometry(0.17, 0.27, 0.74, 30, 1, true), mCoat, [0, -0.33, 0], null, [1, 1, 0.8]);
    gown.material = mCoat.clone(); gown.material.side = T.DoubleSide;
    for (const sx of [1, -1]) add(chest, new T.BoxGeometry(0.03, 0.5, 0.02), w.mat('#121318', { roughness: 0.7 }), [sx * 0.045, 0.26, 0.112], [-0.06, 0, 0]);
    const band = add(chest, new T.CylinderGeometry(0.068, 0.165, 0.115, 30, 1, true, -1.15, 2.3), mWhite, [0, 0.485, 0.0], [0.0, 0, 0], [1, 1, 0.78]);
    band.rotation.y = 0;
    add(chest, new T.BoxGeometry(0.27, 0.1, 0.012), mWhite, [0, 0.46, 0.112], [-0.55, 0, 0]);
  } else if (kind === 'plutarch') {
    /* chiton to the ankles, a himation wrapped over the left shoulder, a red-brown border */
    const robe = add(hips, new T.CylinderGeometry(0.17, 0.29, 0.86, 30, 1, true), mCoat, [0, -0.41, 0], null, [1, 1, 0.82]);
    robe.material = mCoat.clone(); robe.material.side = T.DoubleSide;
    const drape = w.mat('#B8763E', { roughness: 0.85 });
    add(chest, new T.CapsuleGeometry(0.075, 0.55, 6, 16), drape, [0.0, 0.3, 0.06], [0, 0, -0.72], [1.25, 1, 0.75]);
    add(chest, new T.CapsuleGeometry(0.07, 0.55, 6, 16), drape, [0.0, 0.3, -0.06], [0, 0, -0.72], [1.25, 1, 0.75]);
    add(hips, new T.TorusGeometry(0.29, 0.016, 8, 40), m(C.trim, 0.7), [0, -0.83, 0], [Math.PI / 2, 0, 0], [1, 0.82, 1]);
  } else {
    /* "you": t-shirt and trousers, read through the glass body */
    add(chest, new T.TorusGeometry(0.06, 0.012, 8, 24), m('#BFF3FA'), [0, 0.52, 0.02], [Math.PI / 2 - 0.25, 0, 0]);
  }
  /* head */
  const neck = new T.Group(); neck.position.y = 0.53; chest.add(neck);
  add(neck, new T.CylinderGeometry(0.045, 0.05, 0.09, 14), mSkin, [0, 0.03, 0]);
  const head = new T.Group(); head.position.y = 0.155; neck.add(head);
  add(head, new T.SphereGeometry(0.108, 32, 24), mSkin, [0, 0, 0], null, [0.9, 1.08, 1.0]);
  add(head, new T.SphereGeometry(0.021, 12, 10), mSkin, [0, -0.008, 0.106], null, [0.8, 1.05, 1.0]);
  if (!ghost) for (const sx of [1, -1]) {
    add(head, new T.SphereGeometry(0.0145, 12, 10), mWhite, [sx * 0.037, 0.016, 0.091], null, [1.2, 0.8, 0.6]);
    add(head, new T.SphereGeometry(0.0095, 10, 8), mDark, [sx * 0.037, 0.016, 0.099]);
    add(head, new T.BoxGeometry(0.042, 0.011, 0.012), mBrow, [sx * 0.04, 0.042, 0.098], [0, 0, sx * -0.14]);
    add(head, new T.SphereGeometry(0.022, 10, 8), mSkin, [sx * 0.098, 0.0, -0.005], null, [0.45, 0.9, 0.7]);
  }
  if (kind === 'hobbes') {
    /* bald crown; long white hair from the temples back, falling to the shoulders */
    add(head, new T.SphereGeometry(0.114, 32, 16, Math.PI * 0.62, Math.PI * 1.76, 1.05, 1.5), mHair, [0, 0.0, -0.004], null, [0.96, 1.04, 1.06]);
    for (const sx of [1, -1]) {
      add(head, new T.SphereGeometry(0.062, 16, 14), mHair, [sx * 0.108, -0.1, -0.035], [0, 0, sx * 0.12], [0.62, 1.75, 1.08]);
      add(head, new T.SphereGeometry(0.045, 12, 10), mHair, [sx * 0.122, -0.215, -0.03], null, [0.85, 1.0, 1.15]);
    }
    add(head, new T.CapsuleGeometry(0.075, 0.12, 6, 14), mHair, [0, -0.13, -0.085], [0.2, 0, 0], [1.25, 1, 0.8]);
    /* the moustache (ginger and white) and the tuft on the chin */
    for (const sx of [1, -1]) add(head, new T.CapsuleGeometry(0.0075, 0.034, 4, 8), m(C.mous, 0.8), [sx * 0.019, -0.04, 0.101], [0, 0, sx * 1.3]);
    add(head, new T.ConeGeometry(0.02, 0.06, 12), m(C.beard, 0.85), [0, -0.105, 0.085], [Math.PI + 0.25, 0, 0]);
  } else if (kind === 'plutarch') {
    add(head, new T.SphereGeometry(0.118, 32, 16, 0, TAU, 0, 1.2), mHair, [0, 0.016, -0.008], [-0.25, 0, 0], [0.96, 1.0, 1.05]);
    add(head, new T.SphereGeometry(0.112, 24, 16, Math.PI * 0.85, Math.PI * 1.3, 0.5, 2.0), mHair, [0, -0.005, -0.012], null, [1.0, 1.0, 1.04]);
    add(head, new T.SphereGeometry(0.096, 24, 16), m(C.beard, 0.9), [0, -0.12, 0.03], [0.2, 0, 0], [1.0, 1.02, 0.76]);
    add(head, new T.SphereGeometry(0.055, 14, 10), m(C.beard, 0.9), [0, -0.205, 0.045], [0.3, 0, 0], [1.2, 1.05, 0.7]);
    for (const sx of [1, -1]) add(head, new T.SphereGeometry(0.045, 14, 10), m(C.beard, 0.9), [sx * 0.08, -0.06, 0.0], null, [0.55, 1.1, 0.9]);
    add(head, new T.SphereGeometry(0.03, 12, 8), m(C.mous, 0.85), [0, -0.04, 0.098], null, [1.5, 0.45, 0.6]);
  } else {
    add(head, new T.SphereGeometry(0.117, 32, 16, 0, TAU, 0, 1.25), mHair, [0, 0.02, -0.01], [-0.3, 0, 0], [0.96, 1.0, 1.05]);
  }
  /* arms */
  const arms = [];
  let hand = null;
  for (const sx of [1, -1]) {
    const sh = new T.Group(); sh.position.set(sx * 0.2, 0.47, 0); sh.rotation.order = 'ZXY'; chest.add(sh);
    add(sh, new T.SphereGeometry(0.068, 16, 12), mCoat, [0, 0, 0]);
    add(sh, new T.CapsuleGeometry(kind === 'hobbes' ? 0.075 : 0.058, 0.2, 6, 14), mCoat, [0, -0.14, 0]);
    const el = new T.Group(); el.position.y = -0.29; sh.add(el);
    const fore = kind === 'hobbes' ? mCoat : mSkin;
    add(el, new T.CapsuleGeometry(kind === 'hobbes' ? 0.066 : 0.05, 0.19, 6, 14), fore, [0, -0.12, 0]);
    if (kind === 'hobbes') add(el, new T.CylinderGeometry(0.05, 0.055, 0.03, 14), mWhite, [0, -0.245, 0]);
    const hd = new T.Group(); hd.position.y = -0.275; el.add(hd);
    add(hd, new T.SphereGeometry(0.045, 16, 12), mSkin, [0, -0.04, 0.005], null, [0.75, 1.15, 0.55]);
    add(hd, new T.SphereGeometry(0.018, 10, 8), mSkin, [-sx * 0.03, -0.02, 0.02], null, [0.8, 1.4, 0.8]);
    if (sx > 0) hand = hd;
    arms.push({ sh, el, hand: hd, sx });
  }
  if (kind === 'plutarch') {
    /* the scroll, in the left hand */
    const scroll = new T.Group(); scroll.position.set(0, -0.06, 0.04); scroll.rotation.set(0, 0, Math.PI / 2); hand.add(scroll);
    add(scroll, new T.CylinderGeometry(0.03, 0.03, 0.3, 16), w.mat('#EDE2C6', { roughness: 0.8 }), [0, 0, 0]);
    add(scroll, new T.CylinderGeometry(0.012, 0.012, 0.38, 8), w.mat('#6B4A2C', { roughness: 0.6 }), [0, 0, 0]);
  }
  return {
    g, root, chest, hips, head, arms, legs,
    set(p) {
      const a = Math.min(1.2, p.crouch * 1.3);
      hips.position.y = HIP - (0.44 * (1 - Math.cos(a)) + 0.43 * (1 - Math.cos(a)));
      hips.position.x = p.step[0]; hips.position.z = p.step[1];
      for (const Lg of legs) { Lg.hipJ.rotation.x = -a; Lg.knee.rotation.x = 2 * a; Lg.ankle.rotation.x = -a; }
      chest.rotation.set(p.lean + a * 0.35, p.twist, p.tilt || 0);
      head.rotation.set(p.headPitch, p.headYaw, 0);
      root.rotation.y = p.turn || 0;
      for (const A of arms) {
        const v = A.sx > 0 ? p.l : p.r;
        A.sh.rotation.set(-v[0], 0, A.sx * v[1]);
        A.el.rotation.x = -v[2];
      }
    },
  };
}

/* ---------------- the world ---------------- */
let _SHW = null, _SHH = null;
function shWorld() {
  if (_SHW) return _SHW;
  const M = shMotion(), c = M.c;
  const h = {};
  _SHW = world3d(async (T, w) => {
    await w.atmosphere({
      sun: SUN, sunColor: [11, 6.0, 2.6], zenith: [0.05, 0.15, 0.42], horizon: [1.0, 0.74, 0.48], ground: [0.12, 0.1, 0.08],
      sunSize: 0.012, clouds: 0.3, cloudHeight: 1800, cloudScale: 800, wind: [0.002, 0.0006], stars: 0,
      haze: { density: 0.0006, falloff: 0.012, tint: [1.0, 0.82, 0.64], sunScatter: 0.01 }, env: 0.85,
    });
    const sunL = w.sun({ dir: [SUN[0] * 60, SUN[1] * 60, SUN[2] * 60], intensity: 5.2, color: '#ffc48a', area: 30 });
    sunL.shadow.camera.far = 140; sunL.shadow.mapSize.set(4096, 4096); sunL.shadow.bias = -0.0003;
    w.sun({ dir: [-20, 14, -12], intensity: 0.5, color: '#bcd0ec', shadow: false });
    h.sunL = sunL;

    /* ======== materials ======== */
    const wood = (col, old) => w.surface({ color: col, roughness: old ? 0.86 : 0.55, uniforms: { uGlow: { value: 0 } }, glsl: { albedo: /* glsl */`
      vec2 q = UV;
      float warp = fbm(vec2(q.x * 0.22, q.y * 1.5 + 3.1)) * 2.2;
      float ring = 0.5 + 0.5 * sin((q.y * 7.0 + warp + 0.7 * fbm(vec2(q.x * 0.9, q.y * 4.0))) * 6.2832);
      float fine = vnoise(vec2(q.x * 2.2, q.y * 70.0));
      base *= 0.76 + 0.2 * ring + 0.1 * fine;
      float edge = smoothstep(0.0, 0.09, q.y) * smoothstep(1.0, 0.91, q.y);
      base *= mix(0.5, 1.0, edge);
      vec2 tn = vec2((fract(q.x / 0.9) - 0.5) * 0.9, (min(abs(q.y - 0.27), abs(q.y - 0.73))) * 0.4);
      float peg = 1.0 - smoothstep(0.016, 0.026, length(tn));
      ${old ? `
      float wx = fbm(vec2(q.x * 0.6, q.y * 2.0));
      base = mix(base, vec3(0.34, 0.32, 0.29), 0.38 * wx);
      base *= 0.8 + 0.28 * fbm(q * vec2(1.7, 3.0) + 7.0);
      float crack = smoothstep(0.9, 0.985, ridged(vec2(q.x * 0.55, q.y * 5.0 + 2.0)));
      base *= 1.0 - 0.5 * crack;` : `
      base *= 1.02 + 0.06 * fbm(q * vec2(0.5, 2.0));`}
      base = mix(base, base * 0.3, peg);
      h = 0.0015 * fine + 0.001 * ring - 0.002 * peg ${old ? '- 0.003 * crack' : ''};
      emit = vec3(1.0, 0.62, 0.18) * uGlow * (0.6 + 0.4 * (1.0 - edge));` } });
    const mats = {
      old: wood(SH.OLD, true), oldFly: wood(SH.OLD, true), neu: wood(SH.NEW, false),
      rib: w.surface({ color: SH.RIB, roughness: 0.75, glsl: { albedo: `base *= 0.85 + 0.2 * fbm(vec2(P.x * 0.8 + P.z * 3.0, P.y * 6.0));` } }),
      rail: w.surface({ color: '#6E4B2D', roughness: 0.65, glsl: { albedo: `base *= 0.85 + 0.2 * fbm(vec2(P.x * 3.0 + P.z * 3.0, P.y * 12.0));` } }),
      deck: w.surface({ color: '#A57A4C', roughness: 0.8, glsl: { albedo: `base *= 0.82 + 0.25 * step(0.08, fract(P.z * 4.0)) * (0.8 + 0.3 * hash11(floor(P.z * 4.0)));` } }),
      bronze: w.surface({ color: SH.BRONZE, roughness: 0.35, metalness: 0.85 }), sail: w.surface({ color: SH.SAIL, roughness: 0.9 }),
      rope: w.surface({ color: SH.ROPE, roughness: 0.9 }), oar: w.surface({ color: '#8B6A44', roughness: 0.7 }),
      paint: w.surface({ color: '#8E3424', roughness: 0.7, side: T.DoubleSide, glsl: { albedo: `base *= 0.88 + 0.14 * fbm(P.xz * 1.3);` } }),
    };
    mats.oldFly.uniforms.uGlow.value = 0.2;
    h.mats = mats;

    /* ======== water, quay, land ======== */
    const water = w.surface({ color: SH.WATER, roughness: 0.12, glsl: { albedo: /* glsl */`
      vec2 q = P.xz;
      float r = fbm(q * 0.35 + vec2(uT * 0.05, uT * 0.03)) + 0.5 * fbm(q * 1.3 - vec2(uT * 0.08, -uT * 0.05));
      h = 0.025 * r;
      base *= 0.8 + 0.25 * fbm(q * 0.05);
      rough = 0.08 + 0.1 * fbm(q * 0.2);` } });
    const sea = new T.Mesh(new T.PlaneGeometry(9000, 9000, 1, 1), water); sea.rotation.x = -Math.PI / 2; sea.receiveShadow = true; w.add(sea);
    h.water = water;
    const pave = w.surface({ color: SH.PAVE, roughness: 0.85, glsl: { albedo: /* glsl */`
      vec2 q = P.xz / vec2(1.6, 1.0); vec2 id = floor(q + vec2(0.5 * floor(q.y), 0.0)); vec2 f = fract(q + vec2(0.5 * floor(q.y), 0.0));
      float seam = smoothstep(0.0, 0.04, f.x) * smoothstep(1.0, 0.96, f.x) * smoothstep(0.0, 0.06, f.y) * smoothstep(1.0, 0.94, f.y);
      base *= (0.86 + 0.2 * hash12(id)) * mix(0.72, 1.0, seam) * (0.9 + 0.12 * fbm(P.xz * 0.4));` } });
    const quayFace = w.surface({ color: SH.STONE, roughness: 0.85, glsl: { albedo: /* glsl */`
      vec2 q = vec2(P.x / 1.4, P.y / 0.45); vec2 id = floor(q + vec2(0.5 * floor(q.y), 0.0)); vec2 f = fract(q + vec2(0.5 * floor(q.y), 0.0));
      float seam = smoothstep(0.0, 0.05, f.x) * smoothstep(1.0, 0.95, f.x) * smoothstep(0.0, 0.08, f.y) * smoothstep(1.0, 0.92, f.y);
      base *= (0.8 + 0.25 * hash12(id)) * mix(0.6, 1.0, seam);
      base = mix(base * 0.55, base, smoothstep(-0.2, 0.35, P.y));` } });
    const quay = new T.Mesh(new T.BoxGeometry(400, 3.2, 40), [quayFace, quayFace, pave, pave, quayFace, quayFace]);
    quay.position.set(0, SH.QUAY_Y - 1.6, -20); quay.receiveShadow = quay.castShadow = true; w.add(quay);
    /* the hills behind the town: a displaced sheet */
    const hillMat = w.surface({ color: '#B49A6E', roughness: 0.95, glsl: { albedo: /* glsl */`
      float n = fbm(P.xz * 0.02) * 0.7 + 0.3 * fbm(P.xz * 0.15);
      base = mix(vec3(0.42, 0.35, 0.22), vec3(0.62, 0.52, 0.34), n);
      base = mix(base, vec3(0.28, 0.33, 0.18), smoothstep(0.55, 0.75, fbm(P.xz * 0.06 + 3.0)) * 0.7);` } });
    const hillH = (x, z) => {
      const d = Math.max(0, -z - 40);
      return d * 0.14 + 22 * Math.max(0, Math.sin(x * 0.009 + 1.3)) * Math.min(1, d / 120) + 8 * Math.sin(x * 0.031) * Math.min(1, d / 80);
    };
    { const geo = new T.PlaneGeometry(1400, 700, 140, 70); geo.rotateX(-Math.PI / 2); geo.translate(0, 0, -390);
      const p = geo.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, SH.QUAY_Y - 0.05 + hillH(p.getX(i), p.getZ(i)));
      geo.computeVertexNormals(); const hills = new T.Mesh(geo, hillMat); hills.receiveShadow = true; w.add(hills); }
    /* the town: white houses with terracotta roofs, up the slope */
    const houseG = new T.BoxGeometry(1, 1, 1), roofG = new T.CylinderGeometry(0.72, 0.72, 1, 3, 1);
    roofG.rotateZ(Math.PI / 2); roofG.scale(1, 0.38, 1);
    const houseM = w.surface({ color: SH.WALL, roughness: 0.9, glsl: { albedo: `base *= 0.9 + 0.12 * hash13(floor(P * 0.25));` } });
    const roofM = w.surface({ color: SH.TILE, roughness: 0.8, glsl: { albedo: `base *= 0.75 + 0.35 * step(0.15, fract(P.x * 3.0)) * (0.85 + 0.2 * hash13(floor(P * 0.5)));` } });
    const NH = 420, houses = w.instances(houseG, houseM, NH), roofs = w.instances(roofG, roofM, NH);
    { const R = rng(1655); let k = 0;
      for (let tries = 0; tries < 4000 && k < NH; tries++) {
        const x = (R() - 0.5) * 360, z = -22 - Math.pow(R(), 0.8) * 230;
        if (Math.abs(x) < 26 && z > -40) continue;                         // keep the shed's surroundings open
        if (Math.hypot(x - 70, z + 260) < 60) continue;                    // the Acropolis rock
        const sx = 4 + R() * 5, sz = 4 + R() * 5, sy = 3 + R() * 3.5, y = SH.QUAY_Y + hillH(x, z) - 0.3, ry = (R() - 0.5) * 0.4;
        houses.set(k, [x, y + sy / 2, z], [sx, sy, sz], [0, ry, 0]);
        roofs.set(k, [x, y + sy + 0.55, z], [sx * 1.05, 1.6 + R() * 0.6, sz * 1.08], [0, ry, 0]); k++;
      }
      houses.commit(); roofs.commit(); }
    /* olive and cypress trees */
    const treeG = new T.SphereGeometry(1, 12, 8), cypG = new T.ConeGeometry(1, 1, 10);
    const leafM = w.surface({ color: '#5E6B38', roughness: 0.95, glsl: { albedo: `base *= 0.75 + 0.4 * fbm(P.xz * 1.5 + P.y);` } });
    const NT = 260, trees = w.instances(treeG, leafM, NT), cyps = w.instances(cypG, w.surface({ color: '#3B4A28', roughness: 0.95 }), 80);
    { const R = rng(31); let k = 0, kc = 0;
      for (let tries = 0; tries < 3000 && (k < NT || kc < 80); tries++) {
        const x = (R() - 0.5) * 420, z = -24 - Math.pow(R(), 0.7) * 260;
        if (Math.abs(x) < 24 && z > -36) continue;
        const y = SH.QUAY_Y + hillH(x, z);
        if (R() < 0.75 && k < NT) { const s = 1.6 + R() * 2.2; trees.set(k++, [x, y + s * 0.8, z], [s * 1.2, s, s * 1.1]); }
        else if (kc < 80) { const s = 6 + R() * 6; cyps.set(kc++, [x, y + s / 2, z], [1.1, s, 1.1]); }
      }
      trees.commit(); cyps.commit(); }
    /* the Acropolis: a flat-topped rock with a temple, far off in the haze */
    { const rock = new T.Mesh(new T.SphereGeometry(1, 48, 24), w.surface({ color: '#B59A74', roughness: 0.95, glsl: { albedo: `base *= 0.8 + 0.3 * ridged(P.xz * 0.05 + P.y * 0.03);` } }));
      const ax = 70, az = -270, ay = SH.QUAY_Y + hillH(ax, az);
      rock.scale.set(60, 34, 38); rock.position.set(ax, ay - 2, az); w.add(rock);
      const top = ay + 30;
      const marble = w.surface({ color: '#EADFC9', roughness: 0.8 });
      const base = new T.Mesh(new T.BoxGeometry(34, 2, 16), marble); base.position.set(ax, top + 1, az); w.add(base);
      const colG = new T.CylinderGeometry(0.75, 0.85, 10, 12), cols = w.instances(colG, marble, 46); let k = 0;
      for (let i = 0; i < 17; i++) for (const zz of [-6.8, 6.8]) cols.set(k++, [ax - 15 + i * 1.875, top + 7, az + zz], 1);
      for (let i = 1; i < 7; i++) for (const xx of [-15, 15]) cols.set(k++, [ax + xx, top + 7, az - 6.8 + i * 1.94], 1);
      cols.commit();
      const ent = new T.Mesh(new T.BoxGeometry(33, 2.2, 15), marble); ent.position.set(ax, top + 13.1, az); w.add(ent);
      const roof = new T.Mesh(new T.CylinderGeometry(8.6, 8.6, 33, 3, 1), marble); roof.rotation.z = Math.PI / 2; roof.scale.set(1, 1, 0.33); roof.position.set(ax, top + 15.3, az); w.add(roof); }

    /* ======== the shipwright's shed, on the quay ======== */
    { const S0 = SH.SHED, gy = SH.QUAY_Y, timber = w.surface({ color: '#6A4A2E', roughness: 0.75 });
      const postG = new T.BoxGeometry(0.35, 6.0, 0.35);
      for (const x of [-16.5, -5.5, 5.5, 16.5]) for (const z of [-4.8, -15.2]) { const p = new T.Mesh(postG, timber); p.position.set(x, gy + 3.0, S0[2] - (-10 - z) + 0); p.position.z = z; p.castShadow = p.receiveShadow = true; w.add(p); }
      for (const z of [-4.8, -15.2]) { const b = new T.Mesh(new T.BoxGeometry(33.6, 0.35, 0.4), timber); b.position.set(0, gy + 6.0, z); b.castShadow = true; w.add(b); }
      const tiles = w.surface({ color: SH.TILE, roughness: 0.8, side: T.DoubleSide, glsl: { albedo: /* glsl */`
        float row = fract(L.z * 2.6); float col = fract(L.x * 2.2 + 0.5 * floor(L.z * 2.6));
        base *= (0.72 + 0.32 * smoothstep(0.0, 0.25, row)) * (0.85 + 0.25 * smoothstep(0.1, 0.5, abs(col - 0.5) * 2.0)) * (0.88 + 0.2 * hash12(floor(vec2(L.x * 2.2, L.z * 2.6))));` } });
      for (const s of [-1]) {
        const roof = new T.Mesh(new T.BoxGeometry(35, 0.18, 6.6), tiles);
        roof.position.set(0, gy + 7.55, -10 + s * 2.85); roof.rotation.x = s * 0.5; roof.castShadow = true; roof.receiveShadow = true; w.add(roof);
      }
      const ridge = new T.Mesh(new T.BoxGeometry(35, 0.4, 0.4), timber); ridge.position.set(0, gy + 9.05, -10); w.add(ridge);
      for (const x of [-16.5, -5.5, 5.5, 16.5]) { const tie = new T.Mesh(new T.BoxGeometry(0.25, 0.3, 10.6), timber); tie.position.set(x, gy + 6.0, -10); w.add(tie); }
      /* the back wall, planked, so the skeleton reads against it */
      const wall = new T.Mesh(new T.BoxGeometry(33.4, 6.0, 0.2), w.surface({ color: '#5A4029', roughness: 0.85, glsl: { albedo: `base *= 0.82 + 0.22 * step(0.06, fract(P.y * 2.6)) * (0.8 + 0.3 * hash11(floor(P.y * 2.6)));` } }));
      wall.position.set(0, gy + 3.0, -15.3); wall.receiveShadow = true; w.add(wall);
      /* stocks under the keel, a ladder, timber stacks */
      for (let i = 0; i < 9; i++) { const u = lerp(-0.78, 0.78, i / 8), x = u * SH.L / 2, top = SH.SHED[1] + shKeel(u) - 0.13;
        const b = new T.Mesh(new T.BoxGeometry(0.6, top - gy, 1.3), timber); b.position.set(x, gy + (top - gy) / 2, -10); b.castShadow = b.receiveShadow = true; w.add(b);
        for (const s of [1, -1]) { const pr = new T.Mesh(new T.CylinderGeometry(0.07, 0.07, 2.6, 8), timber); pr.position.set(x, gy + 1.15, -10 + s * 1.55); pr.rotation.x = -s * 0.45; w.add(pr); } }
      const stack = new T.Mesh(new T.BoxGeometry(5, 0.5, 1.2), w.surface({ color: '#8C6A45', roughness: 0.8, glsl: { albedo: `base *= 0.8 + 0.25 * step(0.1, fract(P.y * 8.0));` } }));
      stack.position.set(-14, gy + 0.25, -13.4); stack.castShadow = true; w.add(stack);
    }
    /* quay dressing: bollards, amphorae, a coil of rope */
    { const stone = w.surface({ color: '#B9AA8A', roughness: 0.85 }), clay = w.surface({ color: '#B8673F', roughness: 0.75 });
      for (const x of [-17.5, -6, 7, 17.5, 34, -34]) { const b = new T.Mesh(new T.CylinderGeometry(0.22, 0.3, 0.7, 14), stone); b.position.set(x, SH.QUAY_Y + 0.35, -0.6); b.castShadow = true; w.add(b); }
      const ampProf = [[0, 0], [0.05, 0.02], [0.17, 0.25], [0.22, 0.48], [0.2, 0.62], [0.08, 0.72], [0.06, 0.86], [0.08, 0.9], [0, 0.9]].map(([r, y]) => new T.Vector2(r, y));
      const ampG = new T.LatheGeometry(ampProf, 20);
      const amps = [[-23.0, -2.6], [-22.4, -3.1], [-23.6, -3.2], [-22.0, -2.5], [9.5, -2.6], [10.1, -3.0], [18.5, -2.4]];
      for (const [x, z] of amps) { const a = new T.Mesh(ampG, clay); a.position.set(x, SH.QUAY_Y, z); a.rotation.z = (hash(x) - 0.5) * 0.1; a.castShadow = true; w.add(a); }
      /* mooring lines from bow and stern to the bollards, and a gangplank */
      { const H = SH.HARBOUR, rope = (a, b, sag) => { const m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 - sag, (a[2] + b[2]) / 2];
          const cv = new T.CatmullRomCurve3([a, m, b].map((p) => new T.Vector3(...p))); const r = new T.Mesh(new T.TubeGeometry(cv, 30, 0.035, 8), mats.rope); r.castShadow = true; w.add(r); };
        const bow = shPt(0.9, 1, -1), st = shPt(-0.88, 1, -1);
        rope([H[0] + bow[0], H[1] + bow[1], H[2] + bow[2]], [17.5, SH.QUAY_Y + 0.6, -0.6], 0.55);
        rope([H[0] + st[0], H[1] + st[1], H[2] + st[2]], [-17.5, SH.QUAY_Y + 0.6, -0.6], 0.55);
        const gx = 3.5, gp = shPt(gx / (SH.L / 2), 1, -1), a = [gx, SH.QUAY_Y + 0.05, -0.4], b = [gx, H[1] + gp[1] + 0.05, H[2] + gp[2]];
        const len = Math.hypot(b[1] - a[1], b[2] - a[2]), plank = new T.Mesh(new T.BoxGeometry(0.75, 0.07, len), mats.rail);
        plank.position.set(gx, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2); plank.rotation.x = -Math.atan2(b[1] - a[1], b[2] - a[2]); plank.castShadow = plank.receiveShadow = true; w.add(plank); }
      const coil = new T.Mesh(new T.TorusGeometry(0.4, 0.09, 8, 24), mats.rope); coil.rotation.x = Math.PI / 2; coil.position.set(-6.5, SH.QUAY_Y + 0.09, -0.9); w.add(coil);
      /* two small boats further along the quay */
      for (const [x, z, r] of [[-38, 3.2, 0.05], [36, 3.0, -0.04]]) {
        const bt = new T.Mesh(new T.SphereGeometry(1, 24, 12, 0, TAU, Math.PI / 2, Math.PI / 2), w.surface({ color: '#7D5A3A', roughness: 0.75, side: T.DoubleSide }));
        bt.scale.set(4.2, 0.9, 1.2); bt.position.set(x, 0.42, z); bt.rotation.y = r; w.add(bt);
      }
    }

    /* ======== the two hulls ======== */
    const harbour = shFrame(T, w, mats, { dressed: true }); harbour.position.set(...SH.HARBOUR); w.add(harbour);
    const shed = shFrame(T, w, mats, { dressed: false }); shed.position.set(...SH.SHED); w.add(shed);
    h.harbour = harbour; h.shed = shed;
    const slots = M.slots, planks = [];
    const eyeW = w.mat('#F1ECE2', { roughness: 0.6 }), eyeD = w.mat('#1D1A18', { roughness: 0.5 }), eyeR = w.mat('#9C2F22', { roughness: 0.6 });
    const addEye = (mesh, sl, g) => {
      if (!(sl.k === SH.K - 2 && sl.j === SH.J - 1)) return;
      const e = new T.Group(); mesh.add(e);
      const p = shPt(lerp(sl.u0, sl.u1, 0.55), lerp(sl.v0, sl.v1, 0.5), sl.s);
      e.position.set(p[0] - g.ctr[0] + g.nrm[0] * 0.012, p[1] - g.ctr[1] + g.nrm[1] * 0.012, p[2] - g.ctr[2] + g.nrm[2] * 0.012);
      e.lookAt(e.position.x + g.nrm[0], e.position.y + g.nrm[1], e.position.z + g.nrm[2]);
      const a = new T.Mesh(new T.CircleGeometry(0.27, 24), eyeW); a.scale.set(1.5, 0.85, 1); e.add(a);
      const r = new T.Mesh(new T.CircleGeometry(0.14, 20), eyeR); r.position.z = 0.003; e.add(r);
      const b = new T.Mesh(new T.CircleGeometry(0.08, 16), eyeD); b.position.z = 0.006; e.add(b);
    };
    for (let i = 0; i < slots.length; i++) {
      const sl = slots[i], G = shPlankGeo(T, sl);
      const o = new T.Mesh(G.geo, mats.old), n = new T.Mesh(G.geo, mats.neu);
      for (const mm of [o, n]) { mm.castShadow = mm.receiveShadow = true; w.add(mm); addEye(mm, sl, G); }
      planks.push({ sl, ctr: G.ctr, nrm: G.nrm, o, n, sd: hash(i * 3.7 + 2) });
    }
    h.planks = planks;

    /* ======== Ise: two plots in a cedar grove ======== */
    const I = SH.ISE;
    { const ground = new T.Mesh(new T.BoxGeometry(900, 2, 900), w.surface({ color: '#4E5A34', roughness: 0.95, glsl: { albedo: `base *= 0.7 + 0.4 * fbm(P.xz * 0.15);` } }));
      ground.position.set(I[0], 0.0, I[2]); ground.receiveShadow = true; w.add(ground);
      const gravel = w.surface({ color: '#ECE8DE', roughness: 0.95, glsl: { albedo: `base *= 0.85 + 0.2 * hash12(floor(P.xz * 9.0)); h = 0.004 * hash12(floor(P.xz * 18.0));` } });
      const cedar = w.surface({ color: '#2F3D24', roughness: 0.95, glsl: { albedo: `base *= 0.7 + 0.45 * fbm(vec2(P.x + P.z, P.y) * 0.6);` } });
      const trunkM = w.surface({ color: '#5B3B2A', roughness: 0.9 });
      const NC = 340, cones = w.instances(new T.ConeGeometry(1, 1, 10), cedar, NC), trunks = w.instances(new T.CylinderGeometry(0.4, 0.55, 1, 8), trunkM, NC);
      const R = rng(20); let k = 0;
      for (let tries = 0; tries < 6000 && k < NC; tries++) {
        const x = (R() - 0.5) * 220, z = (R() - 0.5) * 220;
        if (Math.abs(x) < 34 && Math.abs(z) < 17) continue;
        if (z > 8 && x > -30 && x < 75 && z < 110 && x > z * 0.2 - 30) continue;
        const hgt = 22 + R() * 16, rad = 3 + R() * 2;
        trunks.set(k, [I[0] + x, 1 + hgt * 0.25, I[2] + z], [1, hgt * 0.5, 1]);
        cones.set(k++, [I[0] + x, 1 + hgt * 0.62, I[2] + z], [rad, hgt * 0.8, rad]);
      }
      cones.commit(); trunks.commit();
      const halls = [];
      for (const [dx, isNew] of [[-14, false], [14, true]]) {
        const plot = new T.Mesh(new T.BoxGeometry(24, 0.2, 26), gravel); plot.position.set(I[0] + dx, 1.1, I[2]); plot.receiveShadow = true; w.add(plot);
        /* the fences */
        const fM = w.surface({ color: isNew ? '#D8B884' : '#8D8676', roughness: 0.85 });
        for (const s of [1, -1]) { const f = new T.Mesh(new T.BoxGeometry(22, 1.6, 0.25), fM); f.position.set(I[0] + dx, 2.0, I[2] + s * 12); f.castShadow = true; w.add(f); }
        for (const s of [1, -1]) { const f = new T.Mesh(new T.BoxGeometry(0.25, 1.6, 24), fM); f.position.set(I[0] + dx + s * 11, 2.0, I[2]); f.castShadow = true; w.add(f); }
        /* the hall: raised floor on pillars, walls, a deep thatched gable roof, chigi and katsuogi */
        const hall = new T.Group(); hall.position.set(I[0] + dx, 1.2, I[2]); w.add(hall);
        const timberC = isNew ? '#D9B47E' : '#86806F', thatchC = isNew ? '#B6914E' : '#6A6455';
        const tM = w.surface({ color: timberC, roughness: 0.75, glsl: { albedo: `base *= 0.85 + 0.2 * fbm(vec2(P.x * 3.0, P.y * 0.6));` } });
        const thM = w.surface({ color: thatchC, roughness: 0.95, side: T.DoubleSide, glsl: { albedo: `base *= 0.75 + 0.35 * fbm(vec2(P.x * 6.0, P.y * 2.0 + P.z * 0.5));` } });
        const pillars = [];
        for (const px of [-4.5, -1.5, 1.5, 4.5]) for (const pz of [-2.8, 2.8]) {
          const p = new T.Mesh(new T.CylinderGeometry(0.28, 0.3, 4.0, 14), tM); p.position.set(px, 2.0, pz); p.castShadow = true; hall.add(p); pillars.push(p);
        }
        for (const px of [-6.2, 6.2]) { const p = new T.Mesh(new T.CylinderGeometry(0.32, 0.34, 6.8, 14), tM); p.position.set(px, 3.4, 0); p.castShadow = true; hall.add(p); pillars.push(p); }
        const floor = new T.Mesh(new T.BoxGeometry(10.6, 0.3, 6.8), tM); floor.position.set(0, 2.2, 0); floor.castShadow = true; hall.add(floor);
        const walls = new T.Mesh(new T.BoxGeometry(9.4, 2.4, 5.6), tM); walls.position.set(0, 3.55, 0); walls.castShadow = true; hall.add(walls);
        const rail = new T.Mesh(new T.BoxGeometry(10.8, 0.12, 7.0), tM); rail.position.set(0, 2.8, 0); hall.add(rail);
        for (const s of [1, -1]) { const r = new T.Mesh(new T.BoxGeometry(12.6, 0.55, 5.4), thM); r.position.set(0, 6.1, s * 2.25); r.rotation.x = s * 0.62; r.castShadow = true; hall.add(r); }
        const ridgeB = new T.Mesh(new T.BoxGeometry(12.8, 0.6, 0.9), tM); ridgeB.position.set(0, 7.7, 0); hall.add(ridgeB);
        for (let i = 0; i < 10; i++) { const kk = new T.Mesh(new T.CylinderGeometry(0.22, 0.22, 1.5, 10), tM); kk.rotation.x = Math.PI / 2; kk.position.set(-4.8 + i * 1.07, 8.15, 0); kk.castShadow = true; hall.add(kk); }
        for (const s of [1, -1]) for (const q of [1, -1]) { const ch = new T.Mesh(new T.BoxGeometry(0.22, 3.0, 0.4), tM); ch.position.set(s * 6.1, 8.3, q * 0.55); ch.rotation.x = q * 0.55; ch.castShadow = true; hall.add(ch); }
        const stair = new T.Mesh(new T.BoxGeometry(1.6, 0.25, 2.4), tM); stair.position.set(0, 1.1, 4.0); stair.rotation.x = 0.55; hall.add(stair);
        halls.push({ hall, pillars, isNew });
      }
      h.iseHalls = halls;
    }

    /* ======== the people ======== */
    const hob = shFigure(T, w, 'hobbes'); hob.g.position.set(...SH.HOBBES); hob.g.rotation.y = -0.55; w.add(hob.g);
    const plu = shFigure(T, w, 'plutarch'); plu.g.position.set(...SH.PLUTARCH); plu.g.rotation.y = 0.3; w.add(plu.g);
    const you = shFigure(T, w, 'you'); you.g.position.set(...SH.YOU); you.g.rotation.y = 0.35; w.add(you.g);
    h.hob = hob; h.plu = plu; h.you = you;
    /* the river of cells in "you": particles flowing up the legs and spine, down the arms */
    const paths = [
      [[0.085, 0.06, 0.01], [0.085, 0.5, 0.0], [0.07, 0.92, 0.0], [0.0, 1.05, 0.0], [0.0, 1.3, 0.0], [0.0, 1.5, 0.0], [0.0, 1.7, 0.02], [0.0, 1.8, 0.0]],
      [[-0.085, 0.06, 0.01], [-0.085, 0.5, 0.0], [-0.07, 0.92, 0.0], [0.0, 1.05, 0.0], [0.0, 1.3, 0.0], [0.0, 1.45, 0.0], [0.2, 1.4, 0.0], [0.22, 1.12, 0.01], [0.24, 0.86, 0.03]],
      [[0.085, 0.06, 0.01], [0.085, 0.5, 0.0], [0.07, 0.92, 0.0], [0.0, 1.05, 0.0], [0.0, 1.3, 0.0], [0.0, 1.45, 0.0], [-0.2, 1.4, 0.0], [-0.22, 1.12, 0.01], [-0.24, 0.86, 0.03]],
      [[-0.085, 0.06, 0.01], [-0.085, 0.5, 0.0], [-0.07, 0.92, 0.0], [0.0, 1.05, 0.0], [0.0, 1.35, 0.0], [0.0, 1.62, 0.02], [0.0, 1.78, 0.0]],
    ].map((pts) => new T.CatmullRomCurve3(pts.map((p) => new T.Vector3(...p))));
    const NCELL = 1500, cellG = new T.SphereGeometry(1, 8, 6);
    const cellOld = w.instances(cellG, new T.MeshStandardMaterial({ color: new T.Color('#C4672A'), emissive: new T.Color('#C4672A'), emissiveIntensity: 0.9, roughness: 0.5 }), NCELL);
    const cellNew = w.instances(cellG, new T.MeshStandardMaterial({ color: new T.Color('#FFE2A6'), emissive: new T.Color('#FFD58A'), emissiveIntensity: 1.6, roughness: 0.5 }), NCELL);
    const cellBlood = w.instances(cellG, new T.MeshStandardMaterial({ color: new T.Color('#D8322A'), emissive: new T.Color('#C8241C'), emissiveIntensity: 1.1, roughness: 0.5 }), NCELL);
    /* the loop: a second "you", built from the cells you lost (old amber cells flying across) */
    const NTW = 1100, twinC = w.instances(cellG, new T.MeshStandardMaterial({ color: new T.Color('#C4672A'), emissive: new T.Color('#D9782F'), emissiveIntensity: 1.2, roughness: 0.5 }), NTW);
    for (const q of [cellOld, cellNew, cellBlood, twinC]) { q.castShadow = false; q.frustumCulled = false; }
    h.cells = { paths, NCELL, cellOld, cellNew, cellBlood, NTW, twinC };

    const tmpV = new T.Vector3(), up = new T.Vector3(0, 1, 0);
    /* the plank in flight: an arc from the harbour slot to the shed slot */
    const slotPos = (pl, hull) => [hull[0] + pl.ctr[0], hull[1] + pl.ctr[1], hull[2] + pl.ctr[2]];
    return (t) => {
      water.uniforms.uT.value = t;
      /* the light follows the set */
      const atIse = t >= c.ise && t < c.answer;
      const ctr = atIse ? [I[0], 0, I[2]] : [0, 0, -3];
      sunL.position.set(ctr[0] + SUN[0] * 60, ctr[1] + SUN[1] * 60, ctr[2] + SUN[2] * 60); sunL.target.position.set(...ctr); sunL.target.updateMatrixWorld();
      /* the planks */
      const glowShed = M.shedGlow(t);
      mats.old.uniforms.uGlow.value = 0.0;
      for (let i = 0; i < planks.length; i++) {
        const pl = planks[i], st = M.slot(i, t), Hh = SH.HARBOUR, Sh = SH.SHED, nm = pl.nrm;
        /* the new plank, in the harbour hull */
        if (st.h === 'new') {
          const k = st.hk == null ? 1 : E.out3(st.hk), off = (1 - k) * 0.7;
          const p = slotPos(pl, Hh); pl.n.visible = true;
          pl.n.position.set(p[0] + nm[0] * off, p[1] + nm[1] * off + (1 - k) * 0.3, p[2] + nm[2] * off);
          pl.n.scale.setScalar(Math.max(0.001, 0.4 + 0.6 * k)); pl.n.rotation.set(0, 0, 0);
        } else pl.n.visible = false;
        /* the old plank */
        const o = st.o; pl.o.visible = true; pl.o.scale.setScalar(1); pl.o.rotation.set(0, 0, 0);
        pl.o.material = (o.mode === 'fly' || o.mode === 'pop' || st.glow > 0.02) && t >= c.twist && t < c.ise ? mats.oldFly : (t < c.story && (o.mode === 'fly' || o.mode === 'pop') ? mats.oldFly : mats.old);
        if (o.mode === 'harbour') { const p = slotPos(pl, Hh); pl.o.position.set(...p); }
        else if (o.mode === 'gone') pl.o.visible = false;
        else if (o.mode === 'pop') {
          const k = E.out2(o.k), p = slotPos(pl, Hh);
          pl.o.position.set(p[0] + nm[0] * 0.55 * k, p[1] + nm[1] * 0.55 * k + 0.25 * k, p[2] + nm[2] * 0.55 * k);
          pl.o.rotation.set(0.1 * k * (pl.sd - 0.5), 0, 0.15 * k * (pl.sd - 0.5));
        } else if (o.mode === 'dissolve') {
          const k = o.k, p = slotPos(pl, Hh);
          pl.o.position.set(p[0] + nm[0] * (0.55 + 1.2 * k), p[1] + 0.25 + nm[1] * 0.55 + 2.4 * E.out2(k), p[2] + nm[2] * (0.55 + 1.2 * k));
          pl.o.rotation.set(0.6 * k * (pl.sd - 0.5), 0.8 * k, 0.4 * k);
          pl.o.scale.setScalar(Math.max(0.001, 1 - E.in2(k)));
        } else if (o.mode === 'fly') {
          const k = o.k, a = slotPos(pl, Hh), b = slotPos(pl, Sh);
          const a2 = [a[0] + nm[0] * 0.55, a[1] + nm[1] * 0.55 + 0.25, a[2] + nm[2] * 0.55], b2 = [b[0] + nm[0] * 0.6, b[1] + nm[1] * 0.6 + 0.35, b[2] + nm[2] * 0.6];
          const kk = E.io2(k), land = prog(k, 0.86, 1);
          const peak = 7.5 + 2.0 * pl.sd;
          let x = lerp(a2[0], b2[0], kk), y = lerp(a2[1], b2[1], kk) + peak * 4 * kk * (1 - kk), z = lerp(a2[2], b2[2], kk);
          if (land > 0) { const ll = E.out2(land); x = lerp(x, b[0], ll); y = lerp(y, b[1], ll); z = lerp(z, b[2], ll); }
          pl.o.position.set(x, y, z);
          const spin = Math.sin(kk * Math.PI);
          pl.o.rotation.set(0.5 * spin * (pl.sd - 0.5), 0.3 * spin, 0.35 * spin * (0.5 - pl.sd));
        } else if (o.mode === 'shed') { const p = slotPos(pl, Sh); pl.o.position.set(...p); }
      }
      mats.old.uniforms.uGlow.value = glowShed * 0.55;
      /* the people */
      hob.set(M.hobbes(t)); plu.set(M.plutarch(t)); you.set(M.you(t));
      hob.g.visible = !atIse; plu.g.visible = t < c.gut + 0.5; you.g.visible = t > c.you - 0.1;
      /* the cells */
      { const { paths: ps, NCELL: nc, cellOld: co, cellNew: cn, cellBlood: cb, NTW, twinC } = h.cells;
        const show = t > c.you - 0.1, g = you.g, HIDE = [0, -999, 0];
        /* old cells give way to new: a share at "every day", all of them by "30 trillion" */
        const sw = 0.3 * tw(t, c.everyY - 0.3, c.cells + 0.6, E.io2) + 0.7 * tw(t, c.n30 - 0.2, c.whole + 0.4, E.io2);
        const bl = tw(t, c.blood - 0.25, c.blood + 0.45, E.io2) * (1 - tw(t, c.n100 - 0.3, c.n30, E.io2));
        /* the flow: steady, quick through "every second", then steady again; integrated so it never jumps */
        const phase = (x) => x + 1.6 * (Math.max(0, Math.min(x, c.blood + 0.6) - (c.n4 + 0.1)));
        const cr = Math.cos(g.rotation.y), sr = Math.sin(g.rotation.y);
        const toWorld = (G, lx, ly, lz) => { const cc = Math.cos(G.ry), ss = Math.sin(G.ry); return [G.x + lx * cc + lz * ss, G.y + ly, G.z - lx * ss + lz * cc]; };
        const ph = phase(t);
        for (let i = 0; i < nc; i++) {
          if (!show) { co.set(i, HIDE, 0.0001); cn.set(i, HIDE, 0.0001); cb.set(i, HIDE, 0.0001); continue; }
          const pth = ps[i % ps.length], sp = 0.11 + 0.05 * hash(i + 0.3), u = (hash(i * 1.37) + ph * sp) % 1;
          pth.getPointAt(u, tmpV);
          const a = hash(i * 2.1) * TAU, rr = 0.06 * Math.sqrt(hash(i * 5.3));
          const lx = tmpV.x + Math.cos(a) * rr, ly = tmpV.y, lz = tmpV.z + Math.sin(a) * rr * 0.8;
          const wp = [g.position.x + lx * cr + lz * sr, g.position.y + ly, g.position.z - lx * sr + lz * cr];
          const isNew = hash(i * 9.1) < 0.3 + 0.7 * sw, isBlood = isNew && hash(i * 3.3) < 0.9 * bl;
          const s = 0.013 + 0.01 * hash(i * 4.4);
          co.set(i, isNew ? HIDE : wp, isNew ? 0.0001 : s);
          cn.set(i, isNew && !isBlood ? wp : HIDE, isNew && !isBlood ? s : 0.0001);
          cb.set(i, isBlood ? wp : HIDE, isBlood ? s * 1.1 : 0.0001);
        }
        co.commit(); cn.commit(); cb.commit();
        /* the twin: each lost cell leaves the figure, arcs across and settles into the same place in a second body */
        const G1 = { x: g.position.x, y: g.position.y, z: g.position.z, ry: g.rotation.y }, Tw = SH.TWIN, G2 = { x: Tw[0], y: Tw[1], z: Tw[2], ry: 0.45 };
        for (let j = 0; j < NTW; j++) {
          const t0 = c.imagine - 0.2 + 2.6 * Math.pow(hash(j * 1.91), 1.3), age = t - t0;
          if (age < 0 || !show) { twinC.set(j, HIDE, 0.0001); continue; }
          const pth = ps[j % ps.length], u = hash(j * 2.71);
          pth.getPointAt(u, tmpV);
          const a = hash(j * 4.1) * TAU, rr = 0.06 * Math.sqrt(hash(j * 6.3));
          const lx = tmpV.x + Math.cos(a) * rr, ly = tmpV.y, lz = tmpV.z + Math.sin(a) * rr * 0.8;
          const A = toWorld(G1, lx, ly, lz), B = toWorld(G2, lx, ly, lz), k = E.io2(clamp(age / 1.15)), arc = (0.5 + 0.5 * hash(j * 8.8)) * 4 * k * (1 - k);
          const drift = 0.006 * Math.sin(t * 2.0 + j);
          twinC.set(j, [lerp(A[0], B[0], k), lerp(A[1], B[1], k) + arc + drift, lerp(A[2], B[2], k)], (0.012 + 0.009 * hash(j * 4.4)) * (0.6 + 0.4 * k));
        }
        twinC.commit(); }
      /* Ise: the old hall's pillars lift away after "beside" */
      if (h.iseHalls) for (const H of h.iseHalls) H.hall.visible = atIse;
    };
  }, { film: { samples: 5, shutter: 0.5, aperture: 0, exposure: 1.05, saturation: 1.05, contrast: 1.04, bloom: 0.08, vignette: 0.22, grain: 0.01, near: 0.05, far: 2500 } });
  _SHH = h;
  return _SHW;
}

/* a world point for overlays */
function shPoint(name) {
  const H = SH.HARBOUR, S = SH.SHED;
  return {
    harbourMid: [H[0], H[1] + 1.2, H[2]], shedMid: [S[0], S[1] + 1.4, S[2]], harbourSide: [H[0] + 2, H[1] + 0.7, H[2] + 1.3],
    shedSide: [S[0] - 2, S[1] + 0.6, S[2] + 1.3], hobbesHead: [SH.HOBBES[0], SH.HOBBES[1] + 1.75, SH.HOBBES[2]],
    youHead: [SH.YOU[0], SH.YOU[1] + 1.8, SH.YOU[2]],
  }[name];
}
/* the camera with a soft focus on what it looks at */
function shCam(k) {
  const d = Math.hypot(k.from[0] - k.to[0], k.from[1] - k.to[1], k.from[2] - k.to[2]);
  return Object.assign({}, k, { focus: d, aperture: k.aperture == null ? 0.02 * clamp((14 - d) / 8) : k.aperture });
}
function shPath(t, keys) { return shCam(camPath(t, keys, { ease: E.ioSine })); }

/* ---------------- the shots: one camera for the whole video ---------------- */
let _SHC = null;
function shShots() {
  if (_SHC) return _SHC;
  const c = shMotion().c, I = SH.ISE, Hb = SH.HOBBES, Y = SH.YOU;
  /* Hobbes in close-up: in front of him, a little to his left */
  const hobClose = (d = 2.7, fov = 34) => { const a = -0.55 + 0.18, f = [Math.sin(a), Math.cos(a)];
    return { from: [Hb[0] + f[0] * d, Hb[1] + 1.55, Hb[2] + f[1] * d], to: [Hb[0], Hb[1] + 1.45, Hb[2]], fov }; };
  const youClose = (d, fov, y = 0.95) => { const a = 0.35 - 0.1, f = [Math.sin(a), Math.cos(a)];
    return { from: [Y[0] + f[0] * d, Y[1] + 1.5, Y[2] + f[1] * d], to: [Y[0], Y[1] + y, Y[2]], fov }; };
  const shots = [
    /* hook: under the arc of flying planks, pulling back */
    [0, [[0, { from: [25, 3.6, 21], to: [-3.0, 3.6, 3.5], fov: 46 }], [c.portrait, { from: [28, 4.0, 24], to: [-3.0, 3.6, 3.0], fov: 46 }]]],
    /* hook: Hobbes, same framing as the portrait; his head follows a plank; pull back to both ships */
    [c.hobChar, [[c.hobChar, hobClose(2.4, 32)], [c.planks0 - 0.2, hobClose(2.9, 34)], [c.story, { from: [31, 4.4, 23], to: [1.0, 3.9, 3.0], fov: 46 }]]],
    /* story: Plutarch and his scroll */
    [c.story, [[c.story, { from: [-14.3, 2.45, 1.7], to: [-15.6, 2.2, -1.2], fov: 34 }], [c.dolly, { from: [-13.9, 2.5, 2.4], to: [-15.3, 2.1, -1.2], fov: 36 }]]],
    /* story: along the lit side of the hull while the planks are swapped */
    [c.dolly, [[c.dolly, { from: [-4.3, 1.55, 12.6], to: [-3.9, 0.95, 5.9], fov: 40 }], [c.dolly + 3.9, { from: [-3.6, 1.7, 12.0], to: [-3.9, 0.95, 5.9], fov: 40 }],
      [c.gut - 0.2, { from: [-15.0, 4.8, 23.0], to: [1.5, 1.0, 3.8], fov: 44 }]]],
    /* gut: the whole hull, every plank new */
    [c.gut, [[c.gut, { from: [24, 5.2, 21], to: [1.0, 1.4, 3.0], fov: 42 }], [c.twist, { from: [22.5, 4.8, 20], to: [1.0, 1.4, 3.0], fov: 41 }]]],
    /* twist: the rewind (the old planks come back) */
    [c.twist, [[c.twist, { from: [21, 5.0, 20.5], to: [-1.0, 1.4, 3.0], fov: 41 }], [c.hobbesT + 0.55, { from: [20, 4.6, 19.5], to: [-1.0, 1.4, 3.0], fov: 40 }]]],
    /* twist: Hobbes raises a finger */
    [c.hobbesT + 0.55, [[c.hobbesT + 0.55, hobClose(2.8, 33)], [c.mech0, hobClose(2.4, 32)]]],
    /* twist: each old plank pops, flies over the quay and clicks into the same slot of the shed hull */
    [c.mech0, [[c.mech0, { from: [24, 12.5, 21], to: [1.0, 1.8, -3.0], fov: 48 }], [c.comes + 0.3, { from: [25, 13.5, 22], to: [0.5, 1.8, -3.0], fov: 48 }],
      [c.rebuilds + 0.2, { from: [26, 15, 24], to: [0.0, 1.8, -3.5], fov: 48 }], [c.wide2, { from: [27, 16, 25], to: [0.0, 1.8, -3.5], fov: 48 }]]],
    /* twist: two ships */
    [c.wide2, [[c.wide2, { from: [27, 16, 25], to: [0.0, 1.8, -3.5], fov: 48 }], [c.absurdShot, { from: [25.5, 15, 23.5], to: [0.0, 1.8, -3.5], fov: 48 }]]],
    /* twist: absurd */
    [c.absurdShot, [[c.absurdShot, hobClose(2.6, 33)], [c.ise, hobClose(2.3, 32)]]],
    /* ise: over the cedars to the two plots, the new hall beside the old */
    [c.ise, [[c.ise, { from: [I[0] + 26, 30, I[2] + 74], to: [I[0] - 2, 4.5, I[2]], fov: 40 }], [c.rebuilt - 0.2, { from: [I[0] + 34, 13, I[2] + 46], to: [I[0] - 1, 4.5, I[2]], fov: 40 }],
      [c.answer, { from: [I[0] + 46, 11, I[2] + 52], to: [I[0] + 2, 4.5, I[2]], fov: 40 }]]],
    /* answer: Hobbes points to the shed */
    [c.answer, [[c.answer, { from: [16.2, 2.4, 3.6], to: [12.0, 2.2, -4.0], fov: 50 }], [c.woodShot, { from: [16.5, 2.6, 4.2], to: [11.4, 2.4, -4.5], fov: 50 }]]],
    /* answer: the old wood in the shed */
    [c.woodShot, [[c.woodShot, { from: [12.5, 4.4, -1.2], to: [1.0, 3.3, -10], fov: 44 }], [c.harbShot, { from: [10.5, 4.8, -0.8], to: [0.0, 3.3, -10], fov: 44 }]]],
    /* answer: the harbour ship */
    [c.harbShot, [[c.harbShot, { from: [15.5, 3.4, 15.5], to: [0.0, 1.2, 3.7], fov: 40 }], [c.you, { from: [13.5, 3.2, 14.0], to: [0.0, 1.2, 3.7], fov: 40 }]]],
    /* you: Hobbes, a hand on his chest */
    [c.you, [[c.you, hobClose(2.6, 33)], [c.youShot, hobClose(2.3, 32)]]],
    /* you: the figure of cells */
    [c.youShot, [[c.youShot, youClose(2.6, 40)], [c.youWide, youClose(2.3, 38)]]],
    /* you: beside the harbour ship */
    [c.youWide, [[c.youWide, { from: [-7.2, 2.5, 6.8], to: [-11.4, 1.6, -0.6], fov: 42 }], [c.youEnd, { from: [-7.8, 2.4, 6.2], to: [-11.8, 1.6, -0.7], fov: 40 }]]],
    /* you: the number */
    [c.youEnd, [[c.youEnd, youClose(3.0, 40, 1.15)], [c.secShot, youClose(2.5, 38, 1.15)]]],
    /* you: almost 4 million a second, mostly blood: close on the chest, the flow quickens */
    [c.secShot, [[c.secShot, youClose(1.9, 36, 1.25)], [c.dayShot, youClose(1.6, 36, 1.25)]]],
    /* you: 30 trillion in about 100 days: the whole body turns over */
    [c.dayShot, [[c.dayShot, youClose(2.6, 40, 1.1)], [c.twinShot, youClose(3.1, 40, 1.05)]]],
    /* you: someone rebuilds you from the cells you lost; this runs straight back into the opening */
    [c.twinShot, [[c.twinShot, { from: [-8.2, 2.3, 2.1], to: [-13.1, 1.15, -1.0], fov: 44 }], [c.end, { from: [-7.6, 2.8, 2.5], to: [-13.1, 1.25, -1.0], fov: 46 }]]],
  ];
  return (_SHC = { shots });
}
function shCamAt(t) {
  const S = shShots().shots;
  let keys = S[0][1];
  for (const [t0, kk] of S) if (t >= t0) keys = kk;
  const k = camPath(t, keys, { ease: E.ioSine });
  return shCam(k);
}
