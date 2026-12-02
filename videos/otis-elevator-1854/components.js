'use strict';
/* =====================================================================
   components.js — the one world of this video: New York's Crystal Palace in 1854, with Elisha
   Otis's safety hoist in the middle of the hall, an old hoist with no brake off to one side, and
   (far off, outside the hall) a modern elevator shaft. Built for a film world (film3d.js).
   Units are metres.

   The hall follows the 1853 Library of Congress lithograph: an octagon, slender cast-iron
   columns, a lattice-iron ring beam, a dome with a ring of round rose windows at its foot, barrel
   vaulted naves in the four directions, a timber floor, warm paper-toned light.

   The hoist follows the layout in the later Giesen painting and the ASME / American Heritage
   descriptions: two tall timber guide posts with iron toothed bars facing each other, an open
   platform between them (a crate, a barrel, a top hat), a frame over the platform with a
   crosshead, and on it a wagon spring (stacked leaves, brass "dogs" at the ends), the rope rising
   from the spring's middle to a pulley at the top. While the rope pulls, the spring is bent and its
   ends clear the teeth; when the rope goes slack, the spring snaps straight and its ends land on
   the teeth. The teeth let the platform go up and catch it going down.

   Every pose is a pure function of t, built from the narration's cues (otMotion); the camera is
   otCam, a set of shots with deliberate cuts between them.
   ===================================================================== */

const OT = {
  Y0: 9.0,            // the platform deck's height at rest
  DROP: 0.10,         // how far it falls before the dogs land (a few inches)
  FRAME_H: 2.3,       // the frame over the deck: the crosshead's top
  POST_X: 1.62,       // inner face of the toothed bar (teeth stand out from here toward x = 0)
  TOOTH: 0.17,        // how far a tooth stands out
  PITCH: 0.24,        // tooth spacing
  TOOTH_H: 0.12,      // a tooth's height at the bar
  SPRING_S: 1.36,     // half length of the top leaf (arc length)
  SPRING_TH: 0.75,    // the bend (end angle, rad) while the rope pulls
  DOG: 0.14,          // the brass dog beyond each spring end
  PULLEY_Y: 14.9,
  OLD: [-17, 0, -9],  // the old hoist (no brake)
  OLD_Y0: 7.0,
  SHAFT: [95, 0, 0],  // the modern shaft, outside the hall
  CAR_Y: 20,
  TIMBER: '#8A5E36', TIMBER_DK: '#5E3E22', IRON: '#3A3632', BRASS: '#E0A43A', ROPE: '#C8A66A',
  PAPER: '#D9C7A2', CREAM: '#E8DCC2', FLOOR: '#9A6E43', STEEL: '#B9BEC2',
};
/* the height of a tooth's top face so that a dog at rest sits DROP above one */
OT.SPRING_Y = OT.FRAME_H + 0.24;                                 // the spring's ends rest this high above the deck
OT.DOG_Y = OT.SPRING_Y - 0.03;                                   // dog centre (flat) above the deck
OT.TOOTH_OFF = (((OT.Y0 + OT.DOG_Y - 0.03 - OT.DROP) % OT.PITCH) + OT.PITCH) % OT.PITCH;

/* ---------------- the motion ---------------- */
let _OTM = null;
function otMotion() {
  if (_OTM) return _OTM;
  const c = {
    otis: at('hook', 'otis'), platform: at('hook', 'platform'), high: at('hook', 'high'), crowd: at('hook', 'crowd'),
    y1854: at('hook', '1854'), then: at('hook', 'then'), rope: at('hook', 'rope'), axe: at('hook', 'axe'),
    place: beatOf('place').t0 - 0.5, hall: at('place', 'hall'), crystal: at('place', 'crystal'),
    stakes: beatOf('stakes').t0 - 0.5, hoist: at('stakes', 'hoist'), snapped: at('stakes', 'snapped'), fell: at('stakes', 'fell'), workers: at('stakes', 'workers'), trust: at('stakes', 'trust'),
    drop: beatOf('drop').t0 - 0.5, dropped: at('drop', 'dropped'), few: at('drop', 'few'), inches: at('drop', 'inches'), stopped: at('drop', 'stopped'),
    bowed: at('drop', 'bowed'), safe: at('drop', 'safe'), gentlemen: at('drop', 'gentlemen'),
    mech: beatOf('mechanism').t0 - 0.5, wagon: at('mechanism', 'wagon'), spring: at('mechanism', 'spring'), above: at('mechanism', 'above'),
    pull: at('mechanism', 'pull'), bent: at('mechanism', 'bent'), slack: at('mechanism', 'slack'), snapped2: at('mechanism', 'snapped'),
    straight: at('mechanism', 'straight'), ends: at('mechanism', 'ends'), jammed: at('mechanism', 'jammed'), teeth: at('mechanism', 'teeth'), rails: at('mechanism', 'rails'),
    pay: beatOf('payoff').t0 - 0.5, y1857: at('payoff', '1857'), broadway: at('payoff', 'broadway'), shoppers: at('payoff', 'shoppers'),
    modern: at('payoff', 'modern'), brakes: at('payoff', 'brakes'), clamp: at('payoff', 'clamp'), rails2: at('payoff', 'rails'),
    and: at('payoff', 'and'), day: at('payoff', 'day'),
    end: DATA.dur,
  };
  /* the 3D part of the payoff starts just before "Modern" */
  c.shaft = c.modern - 0.35;
  /* the loop: a cut back into the hall after "And", then a push in to the opening frame */
  c.back = c.and + 0.2;
  /* the hook runs in slow motion at the start: event time tau */
  const SLOW = 0.35, SLOW_END = 1.7;
  const tauHook = (t) => (t < SLOW_END ? t * SLOW : SLOW_END * SLOW + (t - SLOW_END));
  const S = { c };

  /* the main hoist's state at t:
     y (deck height), flat (0 bent .. 1 straight), rope { mode: 'taut' | 'cut' | 'slack', k, cutAge },
     axe (blade depth into the rope: 0 touching, 1 through; null = no axe) */
  const fall = (age) => Math.min(OT.DROP, 0.5 * 9.8 * Math.max(0, age) ** 2);
  const jolt = (age, tc) => (age > tc ? -0.012 * Math.exp(-(age - tc) * 18) * Math.sin((age - tc) * 60) : 0);
  const TC = Math.sqrt(2 * OT.DROP / 9.8);                        // time to fall the drop
  const cutState = (age) => ({
    y: OT.Y0 - fall(age) + jolt(age, TC),
    flat: E.out2(clamp(age / 0.07)),
    rope: { mode: 'cut', age },
  });
  S.main = (t) => {
    /* hook: the axe is already in the rope at frame 0; the rope parts at tau 0.10 */
    if (t < c.place) {
      const tau = tauHook(t), tc = 0.10;
      const axe = tau < tc ? lerp(0.5, 1.0, tau / tc) : 1 + (tau - tc) * 9;
      if (tau < tc) return { y: OT.Y0, flat: 0, rope: { mode: 'taut', nick: lerp(0.5, 1, tau / tc) }, axe };
      return Object.assign(cutState(tau - tc), { axe });
    }
    /* the drop beat: the rope parts (above the frame) just before "dropped" */
    const dc = c.dropped - 0.2;
    if (t >= c.drop - 0.3 && t < c.mech) {
      if (t < dc) return { y: OT.Y0, flat: 0, rope: { mode: 'taut' }, axe: null };
      return Object.assign(cutState(t - dc), { axe: null });
    }
    /* the mechanism, slowed down so it can be followed: the rope goes slack on "slack", the
       spring straightens through "snapped straight", the platform settles until the dogs land
       on "jammed" */
    if (t >= c.mech && t < c.pay) {
      const slack = tw(t, c.slack - 0.35, c.slack + 0.25, E.io2);
      const flat = tw(t, c.snapped2 - 0.12, c.straight + 0.05, E.in2);
      const k = tw(t, c.straight + 0.05, c.jammed, E.in2);
      const after = t - c.jammed;
      const y = OT.Y0 - OT.DROP * k + (after > 0 ? -0.012 * Math.exp(-after * 14) * Math.sin(after * 55) : 0);
      return { y, flat, rope: { mode: slack > 0 ? 'slack' : 'taut', k: slack }, axe: null };
    }
    /* the payoff: caught, until the loop resets the hoist for the opening frame; the axe swings
       in over the last second */
    if (t >= c.pay && t < c.back) return Object.assign(cutState(10), { axe: null });
    if (t >= c.back) {
      const axe = lerp(-6, 0.3, E.in2(tw(t, c.end - 0.75, c.end, E.lin)));
      return { y: OT.Y0, flat: 0, rope: { mode: 'taut' }, axe: t > c.end - 0.75 ? axe : null };
    }
    return { y: OT.Y0, flat: 0, rope: { mode: 'taut' }, axe: null };
  };

  /* the old hoist (stakes): its rope snaps on "snapped", the platform falls the whole way */
  S.old = (t) => {
    const age = t - (c.snapped - 0.05);
    if (age < 0) return { y: OT.OLD_Y0, tilt: 0, broken: false, age };
    const d = 0.5 * 9.8 * age * age, tf = Math.sqrt(2 * (OT.OLD_Y0 - 0.06) / 9.8);
    if (age < tf) return { y: OT.OLD_Y0 - d, tilt: 0, broken: false, age };
    const a2 = age - tf;
    return { y: 0.06, tilt: 0.13 * (1 - Math.exp(-a2 * 12)), broken: true, age, crash: a2 };
  };
  S.crashT = () => c.snapped - 0.05 + Math.sqrt(2 * (OT.OLD_Y0 - 0.06) / 9.8);

  /* the modern car: its safeties clamp the rails on "clamp" */
  S.clamp = (t) => tw(t, c.clamp - 0.25, c.clamp + 0.05, E.in2);
  S.carDrop = (t) => 0.06 * tw(t, c.clamp - 0.3, c.clamp + 0.02, E.in2);
  /* the hat bows on "bowed" */
  S.bow = (t) => Math.sin(Math.PI * tw(t, c.bowed - 0.1, c.bowed + 0.9, E.ioSine)) * 0.55;
  return (_OTM = S);
}

/* ---------------- the spring ---------------- */
/* a point on a leaf of the spring at arc length u (−s..s) from its middle, in the hoist frame
   (relative to the deck): the top leaf's middle sits yM above the deck; theta is the end angle */
function otSpringGeom(flat) {
  const th = OT.SPRING_TH * (1 - flat) + 1e-4, s = OT.SPRING_S, R = s / th;
  const yEnd = OT.SPRING_Y;
  const yM = yEnd + R * (1 - Math.cos(th));
  const pt = (u, off = 0) => {
    const ph = th * u / s, n = [Math.sin(ph), Math.cos(ph)];
    return [R * Math.sin(ph) - n[0] * off, yM - R * (1 - Math.cos(ph)) - n[1] * off, ph];
  };
  /* the dogs: beyond each end along the tangent */
  const dog = (side) => {
    const [x, y, ph] = pt(side * s, 0.03);
    const tx = Math.cos(ph), ty = -Math.sin(Math.abs(ph));
    return { at: [x + side * tx * OT.DOG * 0.5, y + ty * OT.DOG * 0.5], ang: -ph, tip: x + side * tx * OT.DOG };
  };
  return { th, R, yM, pt, dog };
}

/* ---------------- the camera ---------------- */
let _OTC = null;
function otShots() {
  if (_OTC) return _OTC;
  const M = otMotion(), c = M.c, Y = OT.Y0, O = OT.OLD, Sx = OT.SHAFT[0], Cy = OT.CAR_Y;
  const K0 = { from: [2.2, Y + 2.9, 8.4], to: [0, Y + 2.7, 0], fov: 40 };
  const WIDE = { from: [14.4, 15, 34.7], to: [0, 8.5, 0], fov: 42 };
  _OTC = {
    K0,
    shots: [
      /* hook: frame 0 is the cut; the camera holds through the catch, then cranes up and back to
         show how high the platform is, the hall round it */
      [0, [
        [0, K0],
        [1.6, { from: [2.35, Y + 2.85, 8.8], to: [0, Y + 2.6, 0], fov: 40 }],
        [c.high + 0.2, { from: [7, Y + 3.5, 17], to: [0, Y + 0.5, 0], fov: 42 }],
        [c.crowd + 0.6, { from: [12, 12.5, 27], to: [0, 6.5, 0], fov: 44 }],
        [c.place, { from: [14.4, 16, 34.7], to: [0, 7.5, 0], fov: 44 }],
      ]],
      /* stakes: the old hoist, side on, wide; a slow push in on the wreck */
      [c.stakes, [
        [c.stakes, { from: [O[0] + 9, 4.8, O[2] + 17], to: [O[0], 4.6, O[2]], fov: 44 }],
        [c.workers - 0.2, { from: [O[0] + 8, 4.0, O[2] + 15], to: [O[0], 3.4, O[2]], fov: 44 }],
        [c.drop, { from: [O[0] + 4.5, 2.2, O[2] + 8.0], to: [O[0], 0.8, O[2]], fov: 40 }],
      ]],
      /* drop: low from the floor looking up at the platform as it drops and stops; then in beside
         the right-hand bar for the few inches; then the hat for the bow */
      [c.drop, [
        [c.drop, { from: [5.5, 1.5, 15], to: [0, Y + 1.0, 0], fov: 32 }],
        [c.dropped + 0.5, { from: [5.0, 1.8, 14], to: [0, Y + 1.1, 0], fov: 31 }],
        [c.few - 0.35, { from: [1.3, Y + 1.7, 9.8], to: [0.35, Y + 1.35, 0], fov: 36 }],
        [c.stopped + 0.6, { from: [1.25, Y + 1.65, 9.2], to: [0.35, Y + 1.3, 0], fov: 36 }],
        [c.bowed - 0.6, { from: [1.6, Y + 1.5, 4.2], to: [-0.25, Y + 0.95, 0.3], fov: 34 }],
        [c.mech, { from: [1.2, Y + 1.4, 3.8], to: [-0.25, Y + 0.95, 0.3], fov: 34 }],
      ]],
      /* mechanism: square on to the frame, the spring and both toothed bars; a slow push in, then
         a turn to three-quarters after the catch */
      [c.mech, [
        [c.mech, { from: [0, Y + 2.85, 9.6], to: [0, Y + 2.6, 0], fov: 40 }],
        [c.jammed + 0.2, { from: [0, Y + 2.75, 8.4], to: [0, Y + 2.5, 0], fov: 40 }],
        [c.pay, { from: [3.2, Y + 3.2, 6.0], to: [0.3, Y + 2.5, 0], fov: 38 }],
      ]],
      /* payoff, 3D part: the modern car's safety gear in its shaft */
      [c.shaft, [
        [c.shaft, { from: [Sx + 3.6, Cy + 2.2, 8.0], to: [Sx + 0.2, Cy + 1.3, 0], fov: 42 }],
        [c.clamp - 0.4, { from: [Sx + 2.6, Cy + 0.5, 2.2], to: [Sx + 1.45, Cy + 0.15, 0], fov: 36 }],
        [c.and, { from: [Sx + 2.5, Cy + 0.5, 2.0], to: [Sx + 1.45, Cy + 0.15, 0], fov: 36 }],
      ]],
      /* the loop: back in the hall, wide, pushing in to the opening frame */
      [c.back, [
        [c.back, WIDE],
        [c.end - 0.15, K0],
      ]],
    ],
  };
  return _OTC;
}
function otCam(t) {
  const S = otShots().shots;
  let keys = S[0][1];
  for (const [t0, k] of S) if (t >= t0) keys = k;
  const k = camPath(t, keys, { ease: E.ioSine });
  /* focus on what the camera looks at; close shots get a shallow depth of field so the hall goes soft */
  const d = Math.hypot(k.from[0] - k.to[0], k.from[1] - k.to[1], k.from[2] - k.to[2]);
  return Object.assign({}, k, { focus: d, aperture: 0.025 * clamp((13 - d) / 6) });
}

/* ---------------- geometry helpers ---------------- */
function otTooth(T) {
  /* a saw tooth in the x-y plane: flat top at y = 0, standing out TOOTH from the bar (x = 0 at the
     bar, toward −x), its underside sloping back down to the bar */
  const s = new T.Shape();
  s.moveTo(0, 0); s.lineTo(-OT.TOOTH, 0); s.lineTo(-OT.TOOTH, -0.025); s.lineTo(0, -OT.TOOTH_H); s.lineTo(0, 0);
  const g = new T.ExtrudeGeometry(s, { depth: 0.16, bevelEnabled: false });
  g.translate(0, 0, -0.08);
  return g;
}
function otAxeHead(T) {
  /* an axe head in the x-y plane, the edge along x = 0 (facing +x), the eye at the back */
  const s = new T.Shape();
  s.moveTo(0, -0.17); s.quadraticCurveTo(0.03, 0, 0, 0.17); s.quadraticCurveTo(-0.12, 0.10, -0.2, 0.05);
  s.lineTo(-0.3, 0.05); s.lineTo(-0.3, -0.05); s.lineTo(-0.2, -0.05); s.quadraticCurveTo(-0.12, -0.10, 0, -0.17);
  const g = new T.ExtrudeGeometry(s, { depth: 0.035, bevelEnabled: true, bevelThickness: 0.012, bevelSize: 0.008, bevelSegments: 2 });
  g.translate(0, 0, -0.0175);
  return g;
}

/* ---------------- the world ---------------- */
let _OTW = null, _OTH = null;
function otWorld() {
  if (_OTW) return _OTW;
  const M = otMotion(), c = M.c;
  const h = {};
  _OTW = world3d(async (T, w) => {
    const sky = await w.atmosphere({
      sun: [0.25, 0.9, 0.35], sunColor: [3.0, 2.6, 2.0], zenith: [0.38, 0.36, 0.32], horizon: [0.52, 0.46, 0.38], ground: [0.22, 0.17, 0.12],
      sunSize: 0.02, clouds: 0, stars: 0, haze: { density: 0.006, falloff: 0.02, tint: [0.95, 0.86, 0.70], sunScatter: 0.0 }, env: 0.9,
    });
    h.sky = sky;
    w.sun({ dir: [8, 30, 14], intensity: 2.0, color: '#fff1d8', shadow: false });
    w.sun({ dir: [-14, 8, -6], intensity: 0.55, color: '#d8c4a4', shadow: false });
    w.sun({ dir: [4, 6, 30], intensity: 0.5, color: '#ffe8c8', shadow: false });
    const tmp = new T.Vector3(), up = new T.Vector3(0, 1, 0), q = new T.Quaternion(), eu = new T.Euler();
    const between = (a, b) => {                       // [pos, length, euler] for a unit-height cylinder from a to b
      tmp.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]); const L = tmp.length();
      q.setFromUnitVectors(up, tmp.normalize()); eu.setFromQuaternion(q);
      return [[(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2], L, [eu.x, eu.y, eu.z]];
    };

    /* ======== the hall ======== */
    const floorMat = w.surface({ color: OT.FLOOR, roughness: 0.75, glsl: { albedo: /* glsl */`
      float plank = floor(P.z / 0.28);
      float seam = smoothstep(0.0, 0.03, fract(P.z / 0.28)) * (1.0 - smoothstep(0.97, 1.0, fract(P.z / 0.28)));
      float endj = step(0.985, fract(P.x / 3.6 + hash11(plank) ));
      base *= (0.82 + 0.3 * hash11(plank * 1.7)) * (0.9 + 0.1 * fbm4(vec2(P.x * 0.6, P.z * 8.0)));
      base *= mix(0.55, 1.0, seam) * (1.0 - 0.4 * endj);` } });
    const floor = new T.Mesh(new T.CircleGeometry(120, 64), floorMat); floor.rotation.x = -Math.PI / 2; w.add(floor);

    const iron = w.surface({ color: '#6A5E50', roughness: 0.65, metalness: 0.15 });
    const ironLight = w.surface({ color: '#8C7B63', roughness: 0.6, metalness: 0.15 });
    const paper = w.surface({ color: OT.PAPER, roughness: 0.85, side: T.DoubleSide });
    const cream = w.surface({ color: OT.CREAM, roughness: 0.8, side: T.DoubleSide });
    const RAD = 44, HC = 20;
    /* the outer octagon wall: cream piers, tall bright windows */
    const wallMat = w.surface({ color: OT.CREAM, roughness: 0.8, side: T.DoubleSide, glsl: { albedo: /* glsl */`
      float a = atan(P.z, P.x);
      float u = fract(a / 6.2831 * 56.0);
      float win = step(0.18, u) * step(u, 0.82) * step(1.4, P.y) * step(P.y, 6.2) + step(0.18, u) * step(u, 0.82) * step(8.6, P.y) * step(P.y, 17.0);
      float bar = step(0.93, fract(P.y / 2.2)) + step(0.9, fract(u * 2.0));
      base = mix(base, vec3(0.98, 0.94, 0.84), win * (1.0 - bar));
      emit = vec3(1.0, 0.93, 0.78) * win * (1.0 - bar) * 0.75;` } });
    const wall = new T.Mesh(new T.CylinderGeometry(RAD, RAD, 22, 8, 1, true), wallMat); wall.position.y = 11; wall.rotation.y = Math.PI / 8; w.add(wall);
    /* the gallery: a ring floor at 7 m round the hall's edge, with an iron railing */
    const gal = new T.Mesh(new T.RingGeometry(RAD - 9, RAD, 64, 1), cream); gal.rotation.x = -Math.PI / 2; gal.position.y = 7; w.add(gal);
    const galEdge = new T.Mesh(new T.CylinderGeometry(RAD - 9, RAD - 9, 0.6, 64, 1, true), w.surface({ color: '#7A6448', roughness: 0.7, side: T.DoubleSide })); galEdge.position.y = 6.75; w.add(galEdge);
    const railMat = w.surface({ color: OT.IRON, roughness: 0.6, side: T.DoubleSide, glsl: { albedo: /* glsl */`
      float a = atan(P.z, P.x) * 35.0 * 6.0; if (fract(a / 6.2831) > 0.2 && P.y > 7.15 && P.y < 7.95) discard;` } });
    const rail = new T.Mesh(new T.CylinderGeometry(RAD - 9.05, RAD - 9.05, 1.0, 96, 1, true), railMat); rail.position.y = 7.5; w.add(rail);
    /* columns: an inner ring under the dome and an outer ring under the gallery */
    const colG = new T.CylinderGeometry(0.22, 0.26, 1, 16);
    const capG = new T.CylinderGeometry(0.45, 0.26, 0.5, 16);
    const cols = w.instances(colG, iron, 64), caps = w.instances(capG, iron, 64);
    { let k = 0;
      for (let i = 0; i < 16; i++) { const a = i / 16 * TAU + TAU / 32; cols.set(k, [Math.cos(a) * HC, 10, Math.sin(a) * HC], [1, 20, 1]); caps.set(k++, [Math.cos(a) * HC, 19.8, Math.sin(a) * HC], 1); }
      for (let i = 0; i < 32; i++) { const a = (i + 0.5) / 32 * TAU; cols.set(k, [Math.cos(a) * (RAD - 9), 3.5, Math.sin(a) * (RAD - 9)], [1, 7, 1]); caps.set(k++, [Math.cos(a) * (RAD - 9), 6.6, Math.sin(a) * (RAD - 9)], 1); }
      cols.commit(); caps.commit(); }
    /* the lattice ring beam on the inner columns, with arches between them */
    const lattice = w.surface({ color: '#6E5A42', roughness: 0.6, metalness: 0.15, side: T.DoubleSide, glsl: { albedo: /* glsl */`
      float a = atan(P.z, P.x) * 20.0;
      vec2 g = vec2(a * 0.9 + P.y * 1.6, a * 0.9 - P.y * 1.6);
      float x = min(abs(fract(g.x) - 0.5), abs(fract(g.y) - 0.5));
      float rim = step(P.y, 20.25) + step(21.95, P.y);
      if (x > 0.12 && rim < 0.5) discard;` } });
    const ring = new T.Mesh(new T.CylinderGeometry(HC + 0.05, HC + 0.05, 2.4, 128, 1, true), lattice); ring.position.y = 21; w.add(ring);
    for (let i = 0; i < 16; i++) {
      const a0 = i / 16 * TAU + TAU / 32, a1 = a0 + TAU / 16;
      const p0 = [Math.cos(a0) * HC, Math.sin(a0) * HC], p1 = [Math.cos(a1) * HC, Math.sin(a1) * HC];
      const mid = [(p0[0] + p1[0]) / 2, (p0[1] + p1[1]) / 2], span = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]);
      const arch = new T.Mesh(new T.TorusGeometry(span / 2, 0.12, 6, 24, Math.PI), iron);
      arch.position.set(mid[0], 17.6, mid[1]); arch.rotation.y = -Math.atan2(p1[1] - p0[1], p1[0] - p0[0]); arch.scale.set(1, 0.5, 1); w.add(arch);
    }
    /* the dome: paper-toned, with ribs and a ring of round rose windows at its foot, a lantern on top */
    const domeMat = w.surface({ color: OT.PAPER, roughness: 0.85, side: T.BackSide, glsl: { albedo: /* glsl */`
      vec3 d = normalize(P - vec3(0.0, 22.0, 0.0));
      float lon = atan(d.z, d.x) / 6.2831 * 24.0, lat = asin(clamp(d.y, -1.0, 1.0));
      float rib = 1.0 - smoothstep(0.0, 0.05, abs(fract(lon) - 0.5) - 0.44);
      vec2 g = vec2(lon * 2.0 + lat * 9.0, lon * 2.0 - lat * 9.0);
      float lat2 = min(abs(fract(g.x) - 0.5), abs(fract(g.y) - 0.5));
      base *= 0.92 - 0.18 * smoothstep(0.42, 0.5, 0.5 - lat2) ;
      base = mix(base, vec3(0.32, 0.27, 0.22), rib * 0.8);
      /* the rose windows: a ring of round windows at the dome's foot */
      float wl = fract(lon) - 0.5; float wy = (lat - 0.17) / 0.12;
      float rr = length(vec2(wl * 2.2, wy));
      float pane = smoothstep(0.62, 0.58, rr);
      float tracery = step(0.9, fract(atan(wy, wl) / 6.2831 * 8.0)) + step(abs(rr - 0.3), 0.04);
      float lan = smoothstep(0.92, 0.95, d.y);
      base = mix(base, vec3(1.0, 0.97, 0.9), clamp(pane * (1.0 - tracery) + lan, 0.0, 1.0));
      emit = vec3(1.0, 0.95, 0.85) * (pane * (1.0 - tracery) * 1.6 + lan * 2.0);` } });
    const dome = new T.Mesh(new T.SphereGeometry(HC + 1, 96, 48, 0, TAU, 0, Math.PI / 2), domeMat); dome.position.y = 22; w.add(dome);
    /* the four naves: barrel vaults from the dome ring out to the wall */
    const vaultMat = w.surface({ color: OT.PAPER, roughness: 0.85, side: T.DoubleSide, glsl: { albedo: /* glsl */`
      float ribs = step(0.93, fract(L.y / 2.2));
      float skylight = smoothstep(0.92, 0.97, N.y > 0.0 ? 0.0 : 1.0);
      base = mix(base, vec3(0.34, 0.28, 0.22), ribs * 0.85);` } });
    for (let k = 0; k < 4; k++) {
      const v = new T.Mesh(new T.CylinderGeometry(9, 9, RAD - HC + 2, 48, 1, true, 0, Math.PI), vaultMat);
      v.rotation.z = Math.PI / 2; v.rotation.y = k * Math.PI / 2;
      const a = k * Math.PI / 2, r = (RAD + HC) / 2;
      v.position.set(Math.cos(a) * r, 19.5, -Math.sin(a) * r); v.rotateX(-Math.PI / 2); w.add(v);
    }
    /* the ceiling between the naves (flat, high) */
    const ceil = new T.Mesh(new T.RingGeometry(HC, RAD, 8, 1), paper); ceil.rotation.x = Math.PI / 2; ceil.rotation.z = Math.PI / 8; ceil.position.y = 22; w.add(ceil);
    /* floor dressing: pedestals with urns, a few display cases (no figures) */
    const pedMat = w.surface({ color: '#CFC2A8', roughness: 0.7 }), caseMat = w.surface({ color: '#6B4A2C', roughness: 0.6 });
    const glassTop = new T.MeshPhysicalMaterial({ color: new T.Color('#d8e6ea'), roughness: 0.1, transparent: true, opacity: 0.35 });
    const urnG = w.lathe ? null : null;
    { const R = rng(54);
      for (let i = 0; i < 26; i++) {
        const a = R() * TAU, r = 7 + R() * 26; const x = Math.cos(a) * r, z = Math.sin(a) * r;
        if (Math.hypot(x - OT.OLD[0], z - OT.OLD[2]) < 5 || Math.hypot(x, z) < 6) continue;
        if (R() < 0.6) {
          const p = new T.Mesh(new T.BoxGeometry(1, 1.4, 1), pedMat); p.position.set(x, 0.7, z); w.add(p);
          const urn = new T.Mesh(new T.LatheGeometry([[0, 0], [0.25, 0.05], [0.42, 0.45], [0.3, 0.8], [0.22, 0.95], [0.32, 1.05], [0, 1.05]].map(([a2, b]) => new T.Vector2(a2, b)), 24), ironLight);
          urn.position.set(x, 1.4, z); w.add(urn);
        } else {
          const cs = new T.Mesh(new T.BoxGeometry(2.4, 0.9, 1.1), caseMat); cs.position.set(x, 0.45, z); cs.rotation.y = a; w.add(cs);
          const gl = new T.Mesh(new T.BoxGeometry(2.3, 0.5, 1.0), glassTop); gl.position.set(x, 1.15, z); gl.rotation.y = a; w.add(gl);
        }
      } }

    /* ======== Otis's hoist ======== */
    const timber = w.surface({ color: OT.TIMBER, roughness: 0.7, glsl: { albedo: /* glsl */`
      float grain = fbm4(vec2((L.x + L.z) * 3.0, L.y * 40.0)); base *= 0.8 + 0.35 * grain;` } });
    const timberDk = w.surface({ color: OT.TIMBER_DK, roughness: 0.7 });
    const ironM = w.surface({ color: '#45403A', roughness: 0.55, metalness: 0.35 });
    const brass = w.surface({ color: OT.BRASS, roughness: 0.38, metalness: 0.6, glsl: { albedo: `emit = base * 0.08;` } });
    const springMat = w.surface({ color: '#5A5650', roughness: 0.45, metalness: 0.5 });
    const ropeMat = w.surface({ color: OT.ROPE, roughness: 0.85, glsl: { albedo: /* glsl */`
      float tw2 = fract((L.y * 26.0) + atan(L.z, L.x) / 6.2831 * 3.0); base *= 0.75 + 0.35 * smoothstep(0.2, 0.5, tw2) * (1.0 - smoothstep(0.7, 1.0, tw2));` } });
    const hoist = new T.Group(); w.add(hoist);
    /* posts, toothed bars, the top beam and pulley */
    for (const sx of [-1, 1]) {
      const post = new T.Mesh(new T.BoxGeometry(0.3, 15.4, 0.3), timber); post.position.set(sx * (OT.POST_X + 0.21), 7.7, 0); hoist.add(post);
      const bar = new T.Mesh(new T.BoxGeometry(0.06, 14.6, 0.2), ironM); bar.position.set(sx * (OT.POST_X + 0.03), 7.6, 0); hoist.add(bar);
      for (const z of [-1.4, 1.4]) { const brace = new T.Mesh(new T.BoxGeometry(0.16, 6.2, 0.16), timberDk); brace.position.set(sx * (OT.POST_X + 0.21), 2.8, z * 0.75); brace.rotation.x = -z * 0.28; hoist.add(brace); }
      const foot = new T.Mesh(new T.BoxGeometry(0.6, 0.25, 3.4), timberDk); foot.position.set(sx * (OT.POST_X + 0.21), 0.12, 0); hoist.add(foot);
    }
    const beam = new T.Mesh(new T.BoxGeometry(2 * OT.POST_X + 1.0, 0.34, 0.36), timber); beam.position.set(0, 15.25, 0); hoist.add(beam);
    const pulley = new T.Mesh(new T.CylinderGeometry(0.34, 0.34, 0.12, 32), ironM); pulley.rotation.x = Math.PI / 2; pulley.position.set(0.34, OT.PULLEY_Y, 0); hoist.add(pulley);
    const hub = new T.Mesh(new T.CylinderGeometry(0.06, 0.06, 0.3, 12), brass); hub.rotation.x = Math.PI / 2; hub.position.copy(pulley.position); hoist.add(hub);
    /* the teeth, on both bars, facing the platform (instanced; placed once) */
    const toothG = otTooth(T);
    const NT = Math.floor(14.2 / OT.PITCH);
    const teeth = w.instances(toothG, brass, 2 * NT); teeth.castShadow = false;
    { let k = 0;
      for (let i = 0; i < NT; i++) {
        const y = OT.TOOTH_OFF + (i + 2) * OT.PITCH;
        teeth.set(k++, [OT.POST_X, y, 0], 1, [0, 0, 0]);
        teeth.set(k++, [-OT.POST_X, y, 0], 1, [0, Math.PI, 0]);
      }
      teeth.commit(); }
    /* the moving part: deck, frame, crosshead, cargo; the spring is posed every frame */
    const car = new T.Group(); hoist.add(car); h.car = car;
    const deck = new T.Mesh(new T.BoxGeometry(2 * OT.POST_X - 0.35, 0.14, 2.1), timber); deck.position.y = -0.07; car.add(deck);
    const deckEdge = new T.Mesh(new T.BoxGeometry(2 * OT.POST_X - 0.3, 0.16, 0.12), timberDk);
    for (const z of [-1.05, 1.05]) { const e = deckEdge.clone(); e.position.set(0, -0.05, z); car.add(e); }
    for (const sx of [-1, 1]) {
      const up1 = new T.Mesh(new T.BoxGeometry(0.14, OT.FRAME_H, 0.14), timberDk); up1.position.set(sx * (OT.POST_X - 0.32), OT.FRAME_H / 2, 0); car.add(up1);
      /* guide shoes round the bars */
      for (const y of [0.1, OT.FRAME_H - 0.25]) { const shoe = new T.Mesh(new T.BoxGeometry(0.12, 0.22, 0.32), ironM); shoe.position.set(sx * (OT.POST_X - 0.2), y, 0); car.add(shoe); }
    }
    const xhead = new T.Mesh(new T.BoxGeometry(2 * OT.POST_X - 0.5, 0.16, 0.24), timberDk); xhead.position.y = OT.FRAME_H - 0.04; car.add(xhead);
    /* slots the spring ends ride in */
    for (const sx of [-1, 1]) { const g2 = new T.Mesh(new T.BoxGeometry(0.1, OT.SPRING_Y - OT.FRAME_H - 0.12, 0.22), ironM); g2.position.set(sx * 1.02, (OT.SPRING_Y + OT.FRAME_H) / 2 - 0.05, 0); car.add(g2); }
    /* cargo: a crate, a barrel, and the top hat on the crate */
    const crate = new T.Mesh(new T.BoxGeometry(0.75, 0.75, 0.75), w.surface({ color: '#B08550', roughness: 0.75, glsl: { albedo: /* glsl */`
      vec3 a = abs(L); float edge = step(0.33, max(max(min(a.x, a.y), min(a.y, a.z)), min(a.x, a.z)));
      float sl = step(0.9, fract(L.y * 5.3)); base *= 1.0 - 0.35 * max(edge, sl);` } }));
    crate.position.set(-0.55, 0.375, 0.15); crate.rotation.y = 0.2; car.add(crate);
    const barrel = new T.Mesh(new T.LatheGeometry([[0.001, 0], [0.26, 0], [0.31, 0.2], [0.33, 0.45], [0.31, 0.7], [0.26, 0.9], [0.001, 0.9]].map(([a, b]) => new T.Vector2(a, b)), 32), w.surface({ color: '#8C5F35', roughness: 0.7, glsl: { albedo: /* glsl */`
      float hoop = step(0.85, fract(L.y / 0.3 + 0.1)); base = mix(base, vec3(0.16, 0.15, 0.14), hoop);` } }));
    barrel.position.set(0.6, 0, -0.35); car.add(barrel);
    const hat = new T.Group(); car.add(hat); h.hat = hat;
    const hatMat = w.surface({ color: '#151414', roughness: 0.55 });
    const crown = new T.Mesh(new T.CylinderGeometry(0.105, 0.098, 0.2, 32), hatMat); crown.position.y = 0.11; hat.add(crown);
    const brim = new T.Mesh(new T.CylinderGeometry(0.17, 0.17, 0.012, 32), hatMat); brim.position.y = 0.012; hat.add(brim);
    const band = new T.Mesh(new T.CylinderGeometry(0.1, 0.1, 0.035, 32), w.surface({ color: '#3a2a20', roughness: 0.6 })); band.position.y = 0.04; hat.add(band);
    hat.position.set(-0.5, 0.75, 0.3);

    /* the spring: leaves as chains of short segments, the brass dogs at the ends */
    const NL = 5, NS = 22;
    const leafSeg = w.instances(new T.BoxGeometry(1, 1, 1), springMat, NL * NS); leafSeg.castShadow = false; leafSeg.frustumCulled = false;
    const dogs = [new T.Mesh(new T.BoxGeometry(OT.DOG, 0.06, 0.2), brass), new T.Mesh(new T.BoxGeometry(OT.DOG, 0.06, 0.2), brass)];
    for (const d of dogs) hoist.add(d);
    const clampBand = new T.Mesh(new T.BoxGeometry(0.16, 0.22, 0.26), ironM); hoist.add(clampBand);
    const eye = new T.Mesh(new T.TorusGeometry(0.07, 0.02, 8, 20), ironM); hoist.add(eye);

    /* the rope: a chain of short cylinders along a path, and loose fibres at a cut */
    const NR = 70;
    const ropeSeg = w.instances(new T.CylinderGeometry(0.038, 0.038, 1, 10), ropeMat, NR); ropeSeg.castShadow = false; ropeSeg.frustumCulled = false;
    const NF = 24;
    const fibres = w.instances(new T.CylinderGeometry(0.006, 0.004, 1, 5), ropeMat, NF); fibres.castShadow = false; fibres.frustumCulled = false;
    /* the axe: a steel head, a hickory handle running off to the left */
    const axe = new T.Group(); hoist.add(axe); h.axe = axe;
    const axeHead = new T.Mesh(otAxeHead(T), w.surface({ color: '#8E9296', roughness: 0.35, metalness: 0.75, glsl: { albedo: /* glsl */`
      float edge = smoothstep(-0.05, 0.0, L.x); base = mix(base, vec3(0.86, 0.87, 0.88), edge);` } }));
    axe.add(axeHead); axe.scale.setScalar(1.7);
    const handle = new T.Mesh(new T.CylinderGeometry(0.03, 0.034, 1.6, 12), w.surface({ color: '#A8794A', roughness: 0.6 }));
    handle.rotation.z = Math.PI / 2 - 0.05; handle.position.set(-1.0, 0.03, 0); axe.add(handle);

    /* ======== the old hoist (no brake) ======== */
    const old = new T.Group(); old.position.set(...OT.OLD); w.add(old);
    for (const sx of [-1, 1]) {
      const post = new T.Mesh(new T.BoxGeometry(0.26, 12.6, 0.26), timber); post.position.set(sx * 1.35, 6.3, 0); old.add(post);
      const foot = new T.Mesh(new T.BoxGeometry(0.5, 0.22, 2.8), timberDk); foot.position.set(sx * 1.35, 0.11, 0); old.add(foot);
    }
    const oBeam = new T.Mesh(new T.BoxGeometry(3.2, 0.3, 0.32), timber); oBeam.position.y = 12.6; old.add(oBeam);
    const oPulley = new T.Mesh(new T.CylinderGeometry(0.28, 0.28, 0.1, 24), ironM); oPulley.rotation.x = Math.PI / 2; oPulley.position.set(0.28, 12.2, 0); old.add(oPulley);
    const oCar = new T.Group(); old.add(oCar); h.oCar = oCar;
    const oDeck = new T.Mesh(new T.BoxGeometry(2.3, 0.12, 1.8), timber); oDeck.position.y = -0.06; oCar.add(oDeck);
    const sacks = w.surface({ color: '#B9A27A', roughness: 0.95 });
    for (const [x, z, s] of [[-0.5, 0.2, 1], [0.1, -0.3, 0.9], [0.55, 0.35, 0.85]]) { const sk = new T.Mesh(new T.SphereGeometry(0.32, 16, 10), sacks); sk.scale.set(1.2 * s, 0.7 * s, 0.9 * s); sk.position.set(x, 0.2 * s, z); oCar.add(sk); }
    const oCrate = new T.Mesh(new T.BoxGeometry(0.6, 0.6, 0.6), crate.material); oCrate.position.set(-0.3, 0.55, -0.2); oCar.add(oCrate); h.oCrate = oCrate;
    const oBar = new T.Mesh(new T.BoxGeometry(0.1, 1.6, 0.1), timberDk); oBar.position.set(0, 0.8, 0); oCar.add(oBar);
    const oTop = new T.Mesh(new T.BoxGeometry(2.0, 0.1, 0.12), timberDk); oTop.position.set(0, 1.6, 0); oCar.add(oTop);
    const oRope = w.instances(new T.CylinderGeometry(0.032, 0.032, 1, 8), ropeMat, 2); oRope.castShadow = false; oRope.frustumCulled = false;
    /* splinters and dust at the crash */
    const NSPL = 26;
    const spl = w.instances(new T.BoxGeometry(1, 1, 1), timber, NSPL); spl.castShadow = false; spl.frustumCulled = false;
    const dust = w.puffs(40, { lit: [0.85, 0.75, 0.6], shade: [0.35, 0.3, 0.25], light: [0.3, 1, 0.4] });

    /* ======== the modern shaft ======== */
    const shaft = new T.Group(); shaft.position.set(...OT.SHAFT); w.add(shaft);
    const concrete = w.surface({ color: '#5E5D58', roughness: 0.9, side: T.DoubleSide, glsl: { albedo: `base *= 0.85 + 0.25 * fbm4(P.xy * 1.3 + P.zy * 0.7);` } });
    const back = new T.Mesh(new T.PlaneGeometry(4.2, 40), concrete); back.position.set(0, 20, -1.6); shaft.add(back);
    for (const sx of [-1, 1]) { const side = new T.Mesh(new T.PlaneGeometry(1.8, 40), concrete); side.rotation.y = Math.PI / 2; side.position.set(sx * 2.1, 20, -0.7); shaft.add(side); }
    const steel = w.surface({ color: OT.STEEL, roughness: 0.4, metalness: 0.7 });
    const railM = w.surface({ color: '#6F757A', roughness: 0.45, metalness: 0.6 });
    for (const sx of [-1, 1]) {
      const web = new T.Mesh(new T.BoxGeometry(0.11, 40, 0.02), railM); web.position.set(sx * 1.5, 20, 0); shaft.add(web);       // the blade the safeties grip
      const flange = new T.Mesh(new T.BoxGeometry(0.02, 40, 0.14), railM); flange.position.set(sx * 1.56, 20, 0); shaft.add(flange);
      const fix = new T.Mesh(new T.BoxGeometry(0.2, 40, 0.06), railM); fix.position.set(sx * 1.62, 20, 0); shaft.add(fix);
    }
    const mcar = new T.Group(); shaft.add(mcar); h.mcar = mcar;
    const cabin = new T.Mesh(new T.BoxGeometry(2.4, 2.5, 2.0), w.surface({ color: '#7E868C', roughness: 0.5, metalness: 0.5, glsl: { albedo: /* glsl */`
      base *= 0.92 + 0.08 * fbm4(vec2(L.y * 40.0, L.x));
      float front = step(0.99, L.z);
      float seam = step(abs(L.x), 0.012) + step(abs(abs(L.x) - 0.6), 0.015) * step(L.y, 0.95) + step(abs(L.y - 0.95), 0.015) * step(abs(L.x), 0.6);
      base = mix(base, vec3(0.12), front * clamp(seam, 0.0, 1.0));
      float lamp = front * step(abs(L.x), 0.12) * step(abs(L.y - 1.08), 0.04);
      base = mix(base, vec3(1.0, 0.75, 0.35), lamp); emit = vec3(1.0, 0.7, 0.3) * lamp * 2.0;` } }));
    cabin.position.y = 1.25 + 0.35; mcar.add(cabin);
    const sling = new T.Mesh(new T.BoxGeometry(2.9, 0.26, 0.3), w.surface({ color: '#2E3236', roughness: 0.5, metalness: 0.4 })); sling.position.y = 0.2; mcar.add(sling);
    const slingTop = sling.clone(); slingTop.position.y = 3.05; mcar.add(slingTop);
    for (const sx of [-1, 1]) { const st = new T.Mesh(new T.BoxGeometry(0.16, 3.1, 0.24), sling.material); st.position.set(sx * 1.32, 1.6, 0); mcar.add(st); }
    /* the safety gear on each side, at the bottom of the sling: a housing and two wedges that grip the rail */
    const wedges = [];
    for (const sx of [-1, 1]) {
      const hm = w.surface({ color: '#2A2C2F', roughness: 0.5, metalness: 0.4 });
      for (const y of [0.05, 0.35]) { const plate = new T.Mesh(new T.BoxGeometry(0.3, 0.05, 0.34), hm); plate.position.set(sx * 1.47, y, 0); mcar.add(plate); }
      const backP = new T.Mesh(new T.BoxGeometry(0.05, 0.35, 0.34), hm); backP.position.set(sx * 1.34, 0.2, 0); mcar.add(backP);
      for (const sz of [-1, 1]) { const wd = new T.Mesh(new T.BoxGeometry(0.16, 0.24, 0.05), brass); wd.position.set(sx * 1.5, 0.2, sz * 0.09); mcar.add(wd); wedges.push({ m: wd, sz }); }
    }
    const cableM = w.surface({ color: '#555b60', roughness: 0.5, metalness: 0.6 });
    for (let i = 0; i < 4; i++) { const cb = new T.Mesh(new T.CylinderGeometry(0.02, 0.02, 18, 6), cableM); cb.position.set(-0.3 + i * 0.2, 3.2 + 9, 0); mcar.add(cb); }
    const shaftLight = new T.PointLight(0xfff1dc, 60, 12, 2); shaftLight.position.set(0.8, OT.CAR_Y + 2, 2.6); shaft.add(shaftLight);

    return (t) => {
      /* ---- Otis's hoist ---- */
      const s = M.main(t);
      car.position.y = s.y;
      hat.rotation.x = M.bow(t);
      const G = otSpringGeom(s.flat);
      const Y = s.y;
      /* leaves */
      let k = 0;
      for (let l = 0; l < NL; l++) {
        const sl = OT.SPRING_S * (1 - 0.17 * l), off = 0.034 * l;
        for (let i = 0; i < NS; i++) {
          const u0 = -sl + (2 * sl) * i / NS, u1 = -sl + (2 * sl) * (i + 1) / NS;
          const a = G.pt(u0, off), b = G.pt(u1, off);
          const len = Math.hypot(b[0] - a[0], b[1] - a[1]) + 0.004;
          leafSeg.set(k++, [(a[0] + b[0]) / 2, Y + (a[1] + b[1]) / 2, 0], [len, 0.026, 0.16], [0, 0, Math.atan2(b[1] - a[1], b[0] - a[0])]);
        }
      }
      leafSeg.commit();
      for (const [i, side] of [[0, -1], [1, 1]]) {
        const d = G.dog(side); dogs[i].position.set(d.at[0], Y + d.at[1], 0); dogs[i].rotation.z = d.ang;
      }
      clampBand.position.set(0, Y + G.yM - 0.07, 0);
      const ropeA = [0, Y + G.yM + 0.08, 0], ropeB = [0, OT.PULLEY_Y - 0.34, 0];
      eye.position.set(0, Y + G.yM + 0.06, 0);
      /* the rope's path */
      const pts = [];
      const r = s.rope;
      const CUT_Y = OT.Y0 + OT.FRAME_H + 1.5;
      let fibreAt = null;
      if (r.mode === 'taut') {
        for (let i = 0; i <= NR; i++) pts.push([0, lerp(ropeA[1], ropeB[1], i / NR), 0]);
      } else if (r.mode === 'slack') {
        for (let i = 0; i <= NR; i++) {
          const u = i / NR, y = lerp(ropeA[1], ropeB[1], u);
          pts.push([r.k * (0.32 * Math.sin(Math.PI * u) + 0.07 * Math.sin(3 * Math.PI * u + 0.6)), y - r.k * 0.25 * Math.sin(Math.PI * u), r.k * 0.12 * Math.sin(2 * Math.PI * u)]);
        }
      } else {
        /* cut: the lower piece flops over onto the spring, the upper piece whips up out of sight */
        const age = r.age, fl = E.out2(clamp(age / 0.55));
        const lowLen = CUT_Y - ropeA[1];
        const NLow = 24;
        for (let i = 0; i <= NLow; i++) {
          const u = i / NLow, bend = fl * u * u;
          pts.push([Math.sin(bend * 1.7) * lowLen * u * 0.8, ropeA[1] + Math.cos(bend * 1.7) * lowLen * u * (1 - 0.25 * fl), 0.08 * fl * u]);
        }
        fibreAt = { low: pts[pts.length - 1], up: null };
        pts.push(null);
        const upEnd = Math.min(ropeB[1], CUT_Y + 14 * age * age + 2.5 * age);
        if (upEnd < ropeB[1] - 0.02) { for (let i = 0; i <= 20; i++) pts.push([0, lerp(upEnd, ropeB[1], i / 20), 0]); fibreAt.up = [0, upEnd, 0]; }
      }
      /* a nick in the rope where the axe is biting */
      let j = 0;
      for (let i = 0; i < pts.length - 1 && j < NR; i++) {
        const a = pts[i], b = pts[i + 1]; if (!a || !b) continue;
        const [p, L, e] = between(a, b);
        let rs = 1;
        if (r.mode === 'taut' && r.nick && Math.abs(p[1] - CUT_Y) < 0.06) rs = 1 - 0.55 * r.nick;
        ropeSeg.set(j++, p, [rs, L + 0.004, rs], e);
      }
      for (; j < NR; j++) ropeSeg.set(j, [0, -999, 0], 0.0001);
      ropeSeg.commit();
      /* fibres: splayed at the cut ends */
      for (let i = 0; i < NF; i++) {
        const half = i < NF / 2, base = half ? (fibreAt && fibreAt.low) : (fibreAt && fibreAt.up);
        const nick = r.mode === 'taut' && r.nick ? r.nick : 0;
        const at0 = base || (nick > 0.6 ? [0, CUT_Y + (half ? -0.02 : 0.02), 0] : null);
        if (!at0) { fibres.set(i, [0, -999, 0], 0.0001); continue; }
        const a = i * 2.4, sp = 0.6 + 0.4 * hash(i);
        const dir = [Math.cos(a) * sp * 0.6, half ? 0.6 : -0.6, Math.sin(a) * sp * 0.6];
        const tip = [at0[0] + dir[0] * 0.09, at0[1] + dir[1] * 0.09, at0[2] + dir[2] * 0.09];
        const [p, L, e] = between(at0, tip);
        fibres.set(i, p, [1, L, 1], e);
      }
      fibres.commit();
      /* the axe: its edge at the rope (x = 0) when depth = 0.5 */
      axe.visible = s.axe != null && s.axe < 12;
      if (axe.visible) {
        const th = s.axe > 1 ? (s.axe - 1) : 0;
        axe.position.set(-0.075 + 0.15 * Math.min(s.axe, 1) + th * 0.55, CUT_Y - th * 0.25, 0.03 + th * 0.05);
        axe.rotation.set(0, 0, -0.55 - th * 0.35);
      }

      /* ---- the old hoist ---- */
      const o = M.old(t);
      oCar.position.y = o.y; oCar.rotation.z = o.tilt; oCar.rotation.x = -o.tilt * 0.4;
      oCrate.position.set(-0.3 + (o.broken ? 0.5 * E.out2(clamp(o.crash / 0.5)) : 0), 0.55 + (o.broken ? 0.45 * Math.sin(Math.PI * clamp(o.crash / 0.45)) * Math.exp(-o.crash) : 0), -0.2);
      oCrate.rotation.z = o.broken ? -0.7 * E.out2(clamp(o.crash / 0.5)) : 0;
      const oTopY = o.y + 1.6, oPul = [OT.OLD[0] + 0.28, 11.9, OT.OLD[2]];
      if (o.age < 0) {
        const [p, L, e] = between([OT.OLD[0], oTopY, OT.OLD[2]], oPul); oRope.set(0, p, [1, L, 1], e); oRope.set(1, [0, -999, 0], 0.0001);
      } else {
        /* snapped near the pulley: the lower end falls with the car, the upper stub swings */
        const brk = 10.6;
        const lowTop = Math.min(brk, o.y + 1.6 + (brk - OT.OLD_Y0 - 1.6));
        const [p, L, e] = between([OT.OLD[0], oTopY, OT.OLD[2]], [OT.OLD[0] + 0.05, Math.max(oTopY + 0.1, lowTop), OT.OLD[2]]); oRope.set(0, p, [1, L, 1], e);
        const [p2, L2, e2] = between([OT.OLD[0] + 0.28 + 0.4 * Math.sin(o.age * 5) * Math.exp(-o.age), brk + 0.3, OT.OLD[2]], oPul); oRope.set(1, p2, [1, L2, 1], e2);
      }
      oRope.commit();
      const ct = M.crashT();
      for (let i = 0; i < NSPL; i++) {
        const a2 = t - ct;
        if (a2 < 0 || a2 > 3) { spl.set(i, [0, -999, 0], 0.0001); continue; }
        const ang = hash(i * 3.1) * TAU, v = 2 + 3 * hash(i), vy = 2 + 3 * hash(i + 7);
        const tt = Math.min(a2, 2 * vy / 9.8);
        const x = OT.OLD[0] + Math.cos(ang) * v * tt, z = OT.OLD[2] + Math.sin(ang) * v * tt, y = Math.max(0.03, 0.15 + vy * tt - 4.9 * tt * tt);
        spl.set(i, [x, y, z], [0.05, 0.03, 0.35 + 0.3 * hash(i + 2)], [ang, hash(i + 4) * 3 + a2 * 6 * (1 - tt / (2 * vy / 9.8 + 0.001)), 0]);
      }
      spl.commit();
      for (let i = 0; i < 40; i++) {
        const a2 = t - ct;
        if (a2 < 0 || a2 > 6) { dust.set(i, [0, -999, 0], 0.0001, 0); continue; }
        const ang = i * 2.39996, rr = (0.8 + 2.6 * hash(i)) * (1 - Math.exp(-a2 * 1.6));
        const y = 0.3 + (0.4 + 1.6 * hash(i + 3)) * (1 - Math.exp(-a2 * 0.9));
        const size = (0.8 + 1.4 * hash(i + 1)) * (0.5 + 0.8 * (1 - Math.exp(-a2 * 1.2)));
        const alpha = 0.55 * Math.min(1, a2 * 8) * Math.exp(-a2 * 0.45);
        dust.set(i, [OT.OLD[0] + Math.cos(ang) * rr, y, OT.OLD[2] + Math.sin(ang) * rr], size, alpha);
      }
      dust.commit();

      /* ---- the modern car ---- */
      const cl = M.clamp(t);
      mcar.position.y = OT.CAR_Y - M.carDrop(t);
      for (const wd of wedges) wd.m.position.z = wd.sz * lerp(0.09, 0.022, cl);
    };
  }, { film: { samples: 6, shutter: 0.5, aperture: 0, exposure: 1.1, saturation: 1.0, contrast: 1.03, bloom: 0.08, vignette: 0.25, grain: 0.012, near: 0.05, far: 600 } });
  _OTH = h;
  return _OTW;
}

/* a world point of the main hoist at t, for overlays */
function otPoint(name, t) {
  const s = otMotion().main(t), G = otSpringGeom(s.flat), Y = s.y;
  const d = G.dog(1);
  return {
    dogR: [d.tip, Y + d.at[1], 0.1], dogL: [-G.dog(-1).tip, Y + d.at[1], 0.1], spring: [0.6, Y + G.pt(0.6)[1], 0.08], springMid: [0, Y + G.yM, 0.08],
    rope: [0, Y + G.yM + 0.9, 0], hat: [-0.5, Y + 1.0, 0.3], deck: [0, Y, 1.0], toothR: [OT.POST_X - OT.TOOTH * 0.6, OT.Y0 + OT.DOG_Y - 0.03 - OT.DROP, 0.1],
    restDogR: [d.tip, OT.Y0 + OT.DOG_Y, 0.1],
  }[name];
}
