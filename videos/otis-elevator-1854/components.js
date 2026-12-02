'use strict';
/* =====================================================================
   components.js — the one world of this video: New York's Crystal Palace in 1854, with Elisha
   Otis's safety hoist in the middle of the hall and a crowd round it; an old hoist with no brake
   off to one side; Otis's workshop (outside the hall, west); and far off a modern elevator shaft.
   Built for a film world (film3d.js). Units are metres.

   The hall follows the 1853 Library of Congress lithograph. The hoist and the demonstration follow
   the Giesen painting and the ASME / American Heritage descriptions: two tall timber posts with
   iron toothed bars facing each other, an open platform between them, a frame over it with a wagon
   spring on top, the rope tied to the spring's middle; an assistant on a landing high on the hoist
   cuts the rope with an axe; Otis rides the platform in a black frock coat and top hat, bearded.

   People are figurines built from smooth shapes (otFigure): the brief asks for Otis animated on
   screen. Every pose is a pure function of t, built from the narration's cues (otMotion); the camera
   is otCam, a set of shots with deliberate cuts between them.
   ===================================================================== */

const OT = {
  Y0: 9.0,            // the platform deck's height at the top
  DROP: 0.10,         // how far it falls before the dogs land (a few inches)
  FRAME_H: 2.3,       // the frame over the deck: the crosshead's top
  POST_X: 1.62,       // inner face of the toothed bar (teeth stand out from here toward x = 0)
  TOOTH: 0.25,        // how far a tooth stands out
  PITCH: 0.24,        // tooth spacing
  TOOTH_H: 0.16,      // a tooth's height at the bar
  SPRING_S: 1.36,     // half length of the top leaf (arc length)
  SPRING_TH: 0.95,    // the bend (end angle, rad) while the rope pulls
  DOG: 0.16,          // the brass dog beyond each spring end
  PULLEY_Y: 14.9,
  LAND_Y: 12.4,       // the assistant's landing, behind the rope
  AXR: 1.15,          // the assistant stands this far behind the rope
  OLD: [-17, 0, -9],  // the old hoist (no brake)
  OLD_Y0: 7.0,
  SHOP: [-76, 0, 0],  // Otis's workshop (outside the hall)
  SHAFT: [95, 0, 0],  // the modern shaft, outside the hall
  CAR_Y: 20,
  TIMBER: '#8A5E36', TIMBER_DK: '#5E3E22', IRON: '#3A3632', BRASS: '#E0A43A', ROPE: '#C8A66A',
  PAPER: '#D9C7A2', CREAM: '#E8DCC2', FLOOR: '#9A6E43', STEEL: '#B9BEC2',
};
OT.CUT_Y = OT.LAND_Y + 1.2;                                     // where the axe meets the rope
OT.EX_CUT = OT.Y0 + 4.0;                                        // where the rope is cut in the explanation (in frame)
OT.SPRING_Y = OT.FRAME_H + 0.24;                                 // the spring's ends rest this high above the deck
OT.DOG_Y = OT.SPRING_Y - 0.03;                                   // dog centre (flat) above the deck
OT.TOOTH_OFF = (((OT.Y0 + OT.DOG_Y - 0.035 - OT.DROP) % OT.PITCH) + OT.PITCH) % OT.PITCH;

/* ---------------- poses ---------------- */
/* a pose: lean (bow, + forward), twist (chest yaw), headPitch (+ down), headYaw, crouch (0..1),
   l / r arms [forward raise, out raise, elbow bend], hat ('head' | 'hand' | 'none'), step [x, z] */
const POSE0 = { lean: 0, twist: 0, headPitch: 0, headYaw: 0, crouch: 0, l: [0.05, 0.12, 0.15], r: [0.05, 0.12, 0.15], hat: 'head', step: [0, 0], tilt: 0 };
function pmix(a, b, k) {
  if (k <= 0) return a; if (k >= 1) return b;
  const o = {};
  for (const key of Object.keys(POSE0)) {
    const x = a[key] == null ? POSE0[key] : a[key], y = b[key] == null ? POSE0[key] : b[key];
    if (typeof x === 'string') o[key] = k < 0.5 ? x : y;
    else if (Array.isArray(x)) o[key] = x.map((v, i) => lerp(v, y[i], k));
    else o[key] = lerp(x, y, k);
  }
  return o;
}
const P = (o) => Object.assign({}, POSE0, o);
/* blend through a list of [time, pose, blendSeconds] keys */
function poseAt(t, keys) {
  let cur = keys[0][1];
  for (let i = 1; i < keys.length; i++) {
    const [t0, p, d = 0.35] = keys[i];
    if (t < t0) break;
    cur = pmix(cur, p, E.ioSine(clamp((t - t0) / d)));
  }
  return cur;
}

/* ---------------- the motion ---------------- */
let _OTM = null;
function otMotion() {
  if (_OTM) return _OTM;
  const c = {
    elisha: at('hook', 'elisha'), rode: at('hook', 'rode'), crowd: at('hook', 'crowd'), ordered: at('hook', 'ordered'), cut0: at('hook', 'cut'),
    who: beatOf('who').t0, showman: at('who', 'showman'), mechanic: at('who', 'mechanic'), hoist0: at('who', 'hoist'), fall0: at('who', 'fall'),
    almost: at('who', 'almost'), bought: at('who', 'bought'),
    stakes: beatOf('stakes').t0, hoist: at('stakes', 'hoist'), snapped: at('stakes', 'snapped'), fell: at('stakes', 'fell'),
    demo: beatOf('demo').t0, crystal: at('demo', 'crystal'), went: at('demo', 'went'), up: at('demo', 'up'), gave: at('demo', 'gave'), signal: at('demo', 'signal'),
    dropped: at('demo', 'dropped'), few: at('demo', 'few'), inches: at('demo', 'inches'), stopped: at('demo', 'stopped'),
    bowed: at('demo', 'bowed'), safe: at('demo', 'safe'), gentlemen: at('demo', 'gentlemen'),
    trick: beatOf('trick').t0, steel: at('trick', 'steel'), wagon: at('trick', 'wagon'), spring: at('trick', 'spring'), tied: at('trick', 'tied'), middle: at('trick', 'middle'),
    pull: at('trick', 'pull'), bent: at('trick', 'bent'), arch: at('trick', 'arch'), keeping: at('trick', 'keeping'), clear: at('trick', 'clear'),
    each: at('trick', 'each'), post: at('trick', 'post'), row: at('trick', 'row'), teeth: at('trick', 'teeth'),
    cutX: at('trick', 'cut'), snaps: at('trick', 'snaps'), flat: at('trick', 'flat'), its: at('trick', 'its', 3), shoot: at('trick', 'shoot'), catch_: at('trick', 'catch'), tooth: at('trick', 'tooth'),
    losing: at('trick', 'losing'), brake: at('trick', 'brake'),
    pay: beatOf('payoff').t0, y1857: at('payoff', '1857'), broadway: at('payoff', 'broadway'), shoppers: at('payoff', 'shoppers'),
    today: at('payoff', "today's"), grab: at('payoff', 'grab'), rails: at('payoff', 'rails'), falls: at('payoff', 'falls'), fast: at('payoff', 'fast'),
    it: at('payoff', 'it'), started: at('payoff', 'started'), stunt: at('payoff', 'stunt'),
    end: DATA.dur,
  };
  /* the sections (scene boundaries) */
  c.flash = 1.55;                          // the opening slow-motion cut ends; the story starts
  c.signal0 = c.ordered - 0.15;            // Otis signals in the hook
  c.axe0 = c.ordered + 0.45;               // the hook cuts to the assistant
  c.shop = c.mechanic + 0.75;              // the portrait gives way to the workshop
  c.litho = c.demo - 0.3;                  // the lithograph of the hall
  c.ride = c.went - 0.45;                  // back in 3D: he rides up
  c.sig = c.gave - 0.15;                   // he gives the signal
  c.axe1 = c.signal + 0.4;                 // the assistant swings
  c.hit1 = c.dropped - 0.32;               // the axe goes through the rope
  c.part1 = c.hit1 + 0.08;                 // the rope parts
  c.bowT = c.bowed - 0.05;
  c.shaft = c.today - 0.25;                // the modern shaft
  c.back = c.it - 0.15;                    // the loop: back in the hall
  /* the explanation's timeline (the trick) */
  c.exPull = c.pull - 0.15;                // the rope tightens
  c.exBend0 = c.bent - 0.2, c.exBend1 = c.arch + 0.1;
  c.exCut = c.cutX + 0.1;                  // the rope is cut (in frame)
  c.exFlat0 = c.snaps - 0.05, c.exFlat1 = c.flat + 0.15;
  c.macro = c.its - 0.25;                  // the close-up replay
  c.mFlat0 = c.shoot - 0.15, c.mFlat1 = c.shoot + 0.55;
  c.mDrop0 = c.catch_ - 0.15, c.mDrop1 = c.catch_ + 0.25;
  c.sum = c.losing - 0.35;                 // the summary
  const S = { c };

  const TC = Math.sqrt(2 * OT.DROP / 9.8);                        // time to fall the drop (s)
  const fall = (age) => Math.min(OT.DROP, 0.5 * 9.8 * Math.max(0, age) ** 2);
  const jolt = (age) => (age > TC ? -0.014 * Math.exp(-(age - TC) * 16) * Math.sin((age - TC) * 55) : 0);
  const cutState = (age, cutY) => ({ y: OT.Y0 - fall(age) + jolt(age), flat: E.out2(clamp(age / 0.07)), rope: { mode: 'cut', age, cutY } });
  const SLOW_HOOK = 0.12, SLOW_DEMO = 0.4;
  S.TC = TC;

  /* the main hoist at t: y (deck), flat (0 bent .. 1 straight), rope { mode 'taut' | 'slack' | 'cut', k, age, cutY, nick } */
  S.main = (t) => {
    if (t < c.flash) {                               // the opening: the axe is in the rope, the rope parts
      const tau = t * SLOW_HOOK, tc = 0.03;
      if (tau < tc) return { y: OT.Y0, flat: 0, rope: { mode: 'taut', nick: lerp(0.5, 1, tau / tc) } };
      return cutState(tau - tc, OT.CUT_Y);
    }
    if (t < c.who) {                                 // the hook: he rides up, signals; the axe bites
      const y = lerp(3.0, OT.Y0, E.out3(prog(t, c.flash, c.ordered - 0.25)));
      return { y, flat: 0, rope: { mode: 'taut', nick: t > c.cut0 + 0.3 ? 0.5 : 0 } };
    }
    if (t < c.part1) {                               // the demonstration: up, the signal, the axe
      const y = lerp(4.5, OT.Y0, E.out3(prog(t, c.ride, c.gave - 0.1)));
      return { y, flat: 0, rope: { mode: 'taut', nick: t > c.hit1 ? lerp(0.5, 1, prog(t, c.hit1, c.part1)) : 0 } };
    }
    if (t < c.trick) return cutState((t - c.part1) * SLOW_DEMO, OT.CUT_Y);
    /* the trick, slowed right down */
    const bot = OT.Y0 - OT.DROP;
    if (t < c.exPull) return { y: bot, flat: 1, rope: { mode: 'slack', k: 1 } };
    if (t < c.exCut) {
      const k = 1 - tw(t, c.exPull, c.exPull + 0.45, E.io2);
      const bend = tw(t, c.exBend0, c.exBend1, E.io2);
      const lift = tw(t, c.exBend1 - 0.3, c.exBend1 + 0.35, E.io2);
      return { y: lerp(bot, OT.Y0, lift), flat: 1 - bend, rope: { mode: k > 0.001 ? 'slack' : 'taut', k } };
    }
    if (t < c.macro) {                               // cut in frame; the spring snaps flat; held up for the close-up
      const age = t - c.exCut;
      return { y: OT.Y0, flat: tw(t, c.exFlat0, c.exFlat1, E.in2), rope: { mode: 'cut', age: age * 0.5, cutY: OT.EX_CUT } };
    }
    if (t < c.sum) {                                 // the close-up replay: ends shoot out, the platform settles onto a tooth
      const flat = tw(t, c.mFlat0, c.mFlat1, E.in2);
      const k = tw(t, c.mDrop0, c.mDrop1, E.in2), after = t - c.mDrop1;
      const y = OT.Y0 - OT.DROP * k + (after > 0 ? -0.014 * Math.exp(-after * 12) * Math.sin(after * 50) : 0);
      return { y, flat, rope: { mode: 'cut', age: 2, cutY: OT.EX_CUT } };
    }
    if (t < c.back) return { y: bot, flat: 1, rope: { mode: 'cut', age: 2, cutY: OT.EX_CUT } };
    /* the loop: up at the top, the axe arriving for the opening frame */
    const nick = t > c.end - 0.12 ? 0.5 : 0;
    return { y: OT.Y0, flat: 0, rope: { mode: 'taut', nick } };
  };

  /* the assistant's swing: yaw of his chest (0 = the axe at the rope) */
  const swing = (t, t0, hit) => {      // wind up from t0, strike at hit
    if (t < t0) return 0.75;
    if (t < hit - 0.3) return lerp(0.75, 1.55, E.io2(prog(t, t0, hit - 0.3)));
    if (t < hit) return lerp(1.55, 0, E.in2(prog(t, hit - 0.3, hit)));
    return 0;
  };
  S.axe = (t) => {
    if (t < c.flash) return -0.35 * E.out2(clamp((t * SLOW_HOOK - 0.0) / 0.06));   // following through
    if (t < c.who) return swing(t, c.axe0, c.cut0 + 0.3);
    if (t < c.trick) {
      if (t < c.part1) return swing(t, c.axe1, c.hit1);
      return -0.4 * E.out2(clamp((t - c.part1) / 0.25));
    }
    return swing(t, c.end - 1.05, c.end - 0.12);
  };

  /* Otis on the platform */
  const brace = P({ crouch: 0.32, headPitch: -0.75, l: [0.5, 0.75, 0.5], r: [0.5, 0.75, 0.5], lean: -0.05 });
  const lookUp = P({ headPitch: -0.7, l: [0.15, 0.3, 0.2], r: [0.15, 0.3, 0.2] });
  const wave = (t) => P({ headPitch: 0.3, headYaw: 0.15 * Math.sin(t * 1.3), r: [0.25, 2.55 + 0.18 * Math.sin(t * 9), 0.45], l: [0.1, 0.18, 0.2] });
  const signal = P({ headPitch: -0.55, l: [2.9, 0.25, 0.1], r: [0.1, 0.2, 0.2] });
  const doff = P({ headPitch: 0.1, r: [0.6, 2.2, 2.3], hat: 'head' });
  const bow = P({ lean: 0.6, headPitch: 0.35, crouch: 0.05, r: [0.6, 0.5, 0.4], l: [0.25, 0.2, 0.6], hat: 'hand' });
  const allSafe = (t) => P({ headPitch: 0.35, headYaw: 0.35 * Math.sin((t - c.safe) * 0.9), l: [0.85, 1.0, 0.25], r: [0.2, 0.35, 0.35], hat: 'hand' });
  const calm = P({ headPitch: 0.25, l: [0.1, 0.15, 0.2], r: [0.15, 0.25, 0.3], hat: 'hand' });
  S.otis = (t) => {
    if (t < c.flash) return pmix(lookUp, brace, E.out2(prog(t, 0.45, 1.3)));
    if (t < c.who) return poseAt(t, [[0, wave(t)], [c.signal0, signal, 0.4], [c.axe0 + 0.2, lookUp, 0.5]]);
    if (t < c.trick) return poseAt(t, [[0, wave(t)], [c.sig, signal, 0.4], [c.axe1 + 0.3, lookUp, 0.4], [c.part1 + 0.05, brace, 0.18],
      [c.stopped - 0.15, P({ headPitch: 0.3, l: [0.2, 0.35, 0.2], r: [0.2, 0.35, 0.2] }), 0.6],
      [c.bowT - 0.55, doff, 0.35], [c.bowT, bow, 0.45], [c.safe - 0.15, allSafe(t), 0.5]]);
    if (t < c.back) return calm;
    return poseAt(t, [[0, wave(t)], [c.end - 1.2, lookUp, 0.5]]);
  };
  /* Otis in the workshop: a hand on his hoist, then arms folded as nobody comes */
  S.shopOtis = (t) => poseAt(t, [[0, P({ headPitch: 0.05, headYaw: 0.35, r: [0.55, 0.55, 0.35], l: [0.1, 0.15, 0.25] })],
    [c.fall0 - 0.3, P({ headPitch: -0.05, headYaw: 0.3, r: [0.55, 0.55, 0.35], l: [0.6, 0.15, 1.2], tilt: 0.04 }), 0.5],
    [c.almost + 0.1, P({ headPitch: 0.3, headYaw: -0.25, l: [0.55, 0.05, 1.95], r: [0.55, 0.05, 1.95], tilt: -0.03 }), 0.7]]);
  /* the assistant: holding the axe ready, the swing in the chest */
  S.assistant = (t) => P({ twist: S.axe(t), headPitch: 0.15, headYaw: -S.axe(t) * 0.6, l: [1.15, -0.25, 0.35], r: [1.15, -0.25, 0.35], hat: 'none' });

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
  /* the worker by the old hoist: looks up at the snap, jumps back, arms up */
  S.worker = (t) => poseAt(t, [[0, P({ headPitch: -0.35, headYaw: 0, l: [0.5, 0.1, 0.9], r: [0.5, 0.1, 0.9], hat: 'head' })],
    [c.snapped - 0.05, P({ headPitch: -0.6, lean: -0.15, l: [1.9, 0.3, 1.5], r: [1.9, 0.3, 1.5], crouch: 0.2, step: [1.1, 0.5] }), 0.35]]);

  /* the modern car: running down, over speed, the safeties grab the rails on "grab" */
  S.carY = (t) => {
    const g = c.grab - 0.05, v0 = 1.4;
    if (t < g - 0.6) return OT.CAR_Y + 3.2 - v0 * (t - c.shaft);
    const yA = OT.CAR_Y + 3.2 - v0 * (g - 0.6 - c.shaft);
    if (t < g) { const u = t - (g - 0.6); return yA - v0 * u - 2.2 * u * u; }
    const vG = v0 + 4.4 * 0.6, yG = yA - v0 * 0.6 - 2.2 * 0.36, u = Math.min(t - g, vG / 14);
    return yG - (vG * u - 7 * u * u);
  };
  S.carStopY = () => { const g = c.grab - 0.05, v0 = 1.4, yA = OT.CAR_Y + 3.2 - v0 * (g - 0.6 - c.shaft), vG = v0 + 2.64, yG = yA - v0 * 0.6 - 0.792, u = vG / 14; return yG - (vG * u - 7 * u * u); };
  S.clamp = (t) => tw(t, c.grab - 0.08, c.grab + 0.06, E.in2);
  return (_OTM = S);
}

/* ---------------- the spring ---------------- */
/* a point on a leaf of the spring at arc length u (−s..s) from its middle, in the hoist frame
   (relative to the deck): the top leaf's ends sit at SPRING_Y; theta is the end angle */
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

/* ---------------- people ---------------- */
/* a figurine, 1.8 m, feet at the origin, facing +z. o: coat (frock coat colour, or null for shirt
   sleeves), vest, trousers, shirt, skin, hair, beard (null), moustache, hat ('top' | 'cap' | null),
   tails (frock-coat skirts). Returns { g, set(pose), hatHand } */
function otFigure(T, w, o = {}) {
  const m = (c, r = 0.6, extra = {}) => w.mat(c, Object.assign({ roughness: r }, extra));
  const coatC = o.coat || null, vestC = o.vest || '#3B2F28', trousersC = o.trousers || '#2E2C2F';
  const mCoat = coatC ? m(coatC, 0.62) : null, mVest = m(vestC, 0.7), mTrou = m(trousersC, 0.75);
  const mShirt = m(o.shirt || '#EEE8DC', 0.8), mSkin = m(o.skin || '#EDC3A0', 0.55), mHair = m(o.hair || '#6B4A30', 0.8);
  const mShoe = m('#151314', 0.35), mDark = m('#141215', 0.5), mBeard = m(o.beard || o.hair || '#5A3D28', 0.85);
  const mHat = m(o.hatColor || '#141316', 0.45);
  const sleeve = coatC ? mCoat : mShirt;
  const g = new T.Group();
  const V = (x, y) => new T.Vector2(x, y);
  const add = (parent, geo, mat, at = [0, 0, 0], rot = null, sc = null) => {
    const mesh = new T.Mesh(geo, mat); mesh.position.set(at[0], at[1], at[2]);
    if (rot) mesh.rotation.set(rot[0], rot[1], rot[2]); if (sc) mesh.scale.set(sc[0], sc[1], sc[2]);
    mesh.castShadow = true; mesh.receiveShadow = true; parent.add(mesh); return mesh;
  };
  const HIP = 0.93;
  const hips = new T.Group(); hips.position.y = HIP; g.add(hips);
  add(hips, new T.SphereGeometry(0.155, 24, 16), mTrou, [0, -0.02, 0], null, [1, 0.6, 0.78]);
  /* legs */
  const legs = [];
  for (const sx of [1, -1]) {
    const hipJ = new T.Group(); hipJ.position.set(sx * 0.085, -0.03, 0); hips.add(hipJ);
    add(hipJ, new T.CapsuleGeometry(0.072, 0.3, 6, 16), mTrou, [0, -0.21, 0]);
    const knee = new T.Group(); knee.position.y = -0.44; hipJ.add(knee);
    add(knee, new T.CapsuleGeometry(0.062, 0.3, 6, 16), mTrou, [0, -0.2, 0]);
    const ankle = new T.Group(); ankle.position.y = -0.43; knee.add(ankle);
    add(ankle, new T.SphereGeometry(0.062, 18, 12), mShoe, [0, -0.025, 0.055], null, [0.85, 0.62, 1.9]);
    legs.push({ hipJ, knee, ankle });
  }
  /* the chest (spine at the hips) */
  const chest = new T.Group(); hips.add(chest);
  const torsoProf = [[0.0, 0.0], [0.15, 0.0], [0.152, 0.08], [0.142, 0.18], [0.165, 0.31], [0.185, 0.41], [0.175, 0.48], [0.11, 0.535], [0.0, 0.55]].map(([r, y]) => V(r, y));
  add(chest, new T.LatheGeometry(torsoProf, 32), coatC ? mCoat : mVest, [0, 0, 0], null, [1, 1, 0.7]);
  /* shirt front and tie (and waistcoat under a coat) */
  if (coatC) {
    add(chest, new T.BoxGeometry(0.15, 0.2, 0.02), mVest, [0, 0.27, 0.112], [-0.12, 0, 0]);
    for (let i = 0; i < 3; i++) add(chest, new T.SphereGeometry(0.008, 8, 6), mDark, [0, 0.21 + i * 0.05, 0.124]);
  }
  add(chest, new T.BoxGeometry(0.085, 0.13, 0.02), mShirt, [0, 0.43, 0.105], [-0.25, 0, 0]);
  add(chest, new T.SphereGeometry(0.022, 10, 8), mDark, [0.025, 0.495, 0.098], null, [1.2, 0.7, 0.6]);
  add(chest, new T.SphereGeometry(0.022, 10, 8), mDark, [-0.025, 0.495, 0.098], null, [1.2, 0.7, 0.6]);
  if (coatC) {
    /* lapels */
    for (const sx of [1, -1]) add(chest, new T.BoxGeometry(0.06, 0.24, 0.015), mCoat, [sx * 0.07, 0.38, 0.115], [-0.2, 0, sx * 0.35]);
  } else {
    /* shirt-sleeved: the shirt shows at the shoulders above the waistcoat */
    add(chest, new T.SphereGeometry(0.17, 24, 12, 0, TAU, 0, 1.1), mShirt, [0, 0.38, 0], null, [1.05, 0.85, 0.72]);
  }
  /* frock-coat skirts, open at the front */
  if (o.tails !== false && coatC) {
    const sk = add(hips, new T.CylinderGeometry(0.168, 0.235, 0.52, 28, 1, true, 0.42, TAU - 0.84), mCoat, [0, -0.22, -0.005], null, [1, 1, 0.78]);
    sk.material = mCoat.clone(); sk.material.side = T.DoubleSide;
  }
  /* head */
  const neck = new T.Group(); neck.position.y = 0.53; chest.add(neck);
  add(neck, new T.CylinderGeometry(0.045, 0.05, 0.08, 14), mSkin, [0, 0.03, 0]);
  const head = new T.Group(); head.position.y = 0.155; neck.add(head);
  add(head, new T.SphereGeometry(0.108, 32, 24), mSkin, [0, 0, 0], null, [0.9, 1.08, 1.0]);
  add(head, new T.SphereGeometry(0.02, 12, 10), mSkin, [0, -0.008, 0.106], null, [0.8, 1.0, 1.0]);                   // nose
  for (const sx of [1, -1]) {
    add(head, new T.SphereGeometry(0.014, 10, 8), mDark, [sx * 0.037, 0.018, 0.093]);                                 // eyes
    add(head, new T.BoxGeometry(0.038, 0.009, 0.012), mBeard, [sx * 0.04, 0.043, 0.098], [0, 0, sx * -0.12]);          // brows
    add(head, new T.SphereGeometry(0.022, 10, 8), mSkin, [sx * 0.098, 0.0, -0.005], null, [0.45, 0.9, 0.7]);           // ears
  }
  /* hair: a cap over the crown and full at the sides and back */
  add(head, new T.SphereGeometry(0.116, 32, 16, 0, TAU, 0, 1.15), mHair, [0, 0.018, -0.008], [-0.25, 0, 0], [0.95, 1.0, 1.04]);
  add(head, new T.SphereGeometry(0.112, 24, 16, Math.PI * 0.85, Math.PI * 1.3, 0.5, 2.0), mHair, [0, -0.005, -0.012], null, [1.0, 1.0, 1.04]);
  if (o.sideHair !== false) for (const sx of [1, -1]) add(head, new T.SphereGeometry(0.06, 14, 10), mHair, [sx * 0.088, -0.01, -0.025], null, [0.55, 0.95, 1.0]);
  if (o.beard) {
    add(head, new T.SphereGeometry(0.098, 24, 16), mBeard, [0, -0.125, 0.035], [0.2, 0, 0], [1.0, 1.0, 0.74]);
    add(head, new T.SphereGeometry(0.055, 14, 10), mBeard, [0, -0.215, 0.05], [0.3, 0, 0], [1.25, 1.1, 0.7]);
    for (const sx of [1, -1]) add(head, new T.SphereGeometry(0.045, 14, 10), mBeard, [sx * 0.08, -0.06, 0.0], null, [0.55, 1.1, 0.9]);
  }
  if (o.moustache) add(head, new T.SphereGeometry(0.03, 12, 8), mBeard, [0, -0.04, 0.1], null, [1.5, 0.45, 0.6]);
  /* hats */
  const makeTop = () => {
    const h = new T.Group();
    add(h, new T.CylinderGeometry(0.104, 0.098, 0.19, 32), mHat, [0, 0.105, 0]);
    add(h, new T.CylinderGeometry(0.1, 0.1, 0.032, 32), m('#2A1F1A', 0.6), [0, 0.03, 0]);
    add(h, new T.CylinderGeometry(0.165, 0.165, 0.012, 32), mHat, [0, 0.008, 0], null, [1.08, 1, 0.94]);
    return h;
  };
  const makeCap = () => {
    const h = new T.Group();
    add(h, new T.SphereGeometry(0.118, 24, 12, 0, TAU, 0, 1.25), mHat, [0, -0.01, -0.01], null, [1.0, 0.7, 1.08]);
    add(h, new T.CylinderGeometry(0.09, 0.09, 0.012, 20, 1, false, -0.9, 1.8), mHat, [0, 0.0, 0.07], [0.1, 0, 0], [1, 1, 0.9]);
    return h;
  };
  let hatHead = null;
  if (o.hat === 'top') { hatHead = makeTop(); hatHead.position.set(0, 0.07, -0.006); hatHead.rotation.x = -0.06; head.add(hatHead); }
  if (o.hat === 'cap') { hatHead = makeCap(); hatHead.position.set(0, 0.07, 0); head.add(hatHead); }
  /* arms */
  const arms = [];
  let hatHand = null;
  for (const sx of [1, -1]) {
    const sh = new T.Group(); sh.position.set(sx * 0.2, 0.47, 0); sh.rotation.order = 'ZXY'; chest.add(sh);
    add(sh, new T.SphereGeometry(0.068, 16, 12), sleeve, [0, 0, 0]);
    add(sh, new T.CapsuleGeometry(0.06, 0.2, 6, 14), sleeve, [0, -0.14, 0]);
    const el = new T.Group(); el.position.y = -0.29; sh.add(el);
    add(el, new T.CapsuleGeometry(0.052, 0.19, 6, 14), sleeve, [0, -0.12, 0]);
    add(el, new T.CylinderGeometry(0.05, 0.05, 0.035, 14), mShirt, [0, -0.245, 0]);
    const hand = new T.Group(); hand.position.y = -0.275; el.add(hand);
    add(hand, new T.SphereGeometry(0.045, 16, 12), mSkin, [0, -0.04, 0.005], null, [0.75, 1.15, 0.55]);
    add(hand, new T.SphereGeometry(0.018, 10, 8), mSkin, [-sx * 0.03, -0.02, 0.02], null, [0.8, 1.4, 0.8]);
    if (sx < 0 && o.hat === 'top') { hatHand = makeTop(); hatHand.position.set(0, -0.1, 0.07); hatHand.rotation.set(-1.5, 0, 0); hand.add(hatHand); hatHand.visible = false; }
    arms.push({ sh, el, hand, sx });
  }
  g.userData = { chest, hips, head, neck };
  return {
    g, chest, hips, head, arms, legs, hatHead, hatHand,
    set(p) {
      const a = Math.min(1.2, p.crouch * 1.3);
      const drop = 0.44 * (1 - Math.cos(a)) + 0.43 * (1 - Math.cos(a));
      hips.position.y = HIP - drop;
      hips.position.x = p.step[0]; hips.position.z = p.step[1];
      for (const L of legs) { L.hipJ.rotation.x = -a; L.knee.rotation.x = 2 * a; L.ankle.rotation.x = -a; }
      for (const L of legs) L.hipJ.position.z = 0;
      hips.rotation.x = 0;
      chest.rotation.set(p.lean + a * 0.35, p.twist, p.tilt || 0);
      head.rotation.set(p.headPitch, p.headYaw, 0);
      for (const A of arms) {
        const v = A.sx > 0 ? p.l : p.r;
        A.sh.rotation.set(-v[0], 0, A.sx * v[1]);
        A.el.rotation.x = -v[2];
      }
      if (hatHead) hatHead.visible = p.hat === 'head';
      if (hatHand) hatHand.visible = p.hat === 'hand';
    },
  };
}

/* the crowd: men in frock coats and top hats, women in full skirts and bonnets, standing round the
   hoist looking up (instanced). Returns update(t, cheer) */
function otCrowd(T, w, avoid) {
  const R = rng(1854), men = [], women = [];
  const ok = (x, z) => avoid.every(([ax, az, ar]) => Math.hypot(x - ax, z - az) > ar);
  for (let i = 0; i < 900 && men.length + women.length < 150; i++) {
    const a = R() * TAU, r = 3.4 + Math.sqrt(R()) * 9.5;
    const x = Math.cos(a) * r, z = Math.sin(a) * r;
    if (!ok(x, z)) continue;
    if ([...men, ...women].some((p) => Math.hypot(p.x - x, p.z - z) < 0.62)) continue;
    const p = { x, z, yaw: Math.atan2(-x, -z) + (R() - 0.5) * 0.5, h: 0.93 + R() * 0.12, seed: R(), cheer: R() < 0.55 };
    (R() < 0.32 ? women : men).push(p);
  }
  const white = (r = 0.7) => w.mat('#ffffff', { roughness: r });
  const coats = ['#1E1D22', '#2B2A30', '#3A3030', '#2C3340', '#3E3A33', '#4A3B2E', '#25282B'];
  const dresses = ['#5B2C34', '#2F3E5A', '#4E5A3A', '#6A5544', '#3D3346', '#7A6A55', '#5C4A3E'];
  const skins = ['#E3B48F', '#D9A27C', '#C98E68', '#EBC29E', '#B57A55'];
  const V = (x, y) => new T.Vector2(x, y);
  const coatG = new T.LatheGeometry([[0.0, 1.47], [0.11, 1.46], [0.19, 1.4], [0.18, 1.2], [0.155, 1.0], [0.2, 0.62], [0.17, 0.55], [0.0, 0.55]].map(([r, y]) => V(r, y)), 20);
  coatG.scale(1, 1, 0.72);
  const legG = new T.CapsuleGeometry(0.065, 0.45, 4, 10); legG.translate(0, 0.3, 0);
  const dressG = new T.LatheGeometry([[0.0, 1.45], [0.1, 1.44], [0.17, 1.38], [0.15, 1.18], [0.13, 1.05], [0.3, 0.6], [0.42, 0.05], [0.4, 0.0], [0.0, 0.0]].map(([r, y]) => V(r, y)), 24);
  dressG.scale(1, 1, 0.82);
  const headG = new T.SphereGeometry(0.105, 16, 12); headG.scale(0.92, 1.08, 1);
  const hairG = new T.SphereGeometry(0.112, 16, 10, 0, TAU, 0, 1.3);
  const topG = new T.CylinderGeometry(0.1, 0.096, 0.19, 18); topG.translate(0, 0.095, 0);
  const brimG = new T.CylinderGeometry(0.16, 0.16, 0.012, 18);
  const bonnetG = new T.SphereGeometry(0.135, 18, 12, 0, TAU, 0, 1.75); bonnetG.rotateX(-0.5); bonnetG.scale(1, 1, 1.12);
  const armG = new T.CapsuleGeometry(0.05, 0.5, 4, 10); armG.translate(0, 0.3, 0);
  const handG = new T.SphereGeometry(0.045, 10, 8);
  const nM = men.length, nW = women.length, nA = men.length + women.length;
  const mk = (geo, mat, n) => { const im = w.instances(geo, mat, n); im.frustumCulled = false; return im; };
  const coatI = mk(coatG, white(0.65), nM), legI = mk(legG, white(0.75), nM * 2), dressI = mk(dressG, white(0.7), nW);
  const headI = mk(headG, white(0.55), nA), hairI = mk(hairG, white(0.85), nA);
  const topI = mk(topG, w.mat('#141316', { roughness: 0.45 }), nM), brimI = mk(brimG, w.mat('#141316', { roughness: 0.45 }), nM);
  const bonnetI = mk(bonnetG, white(0.75), nW), armI = mk(armG, white(0.65), nA * 2), handI = mk(handG, white(0.55), nA * 2);
  const C = new T.Color();
  const tint = (im, i, hex, k = 1) => { C.set(hex); C.multiplyScalar(k); im.setColorAt(i, C); };
  const all = [...men.map((p) => Object.assign(p, { man: true })), ...women.map((p) => Object.assign(p, { man: false }))];
  all.forEach((p, i) => {
    const s = p.seed;
    p.coat = p.man ? coats[Math.floor(s * 97) % coats.length] : dresses[Math.floor(s * 89) % dresses.length];
    tint(headI, i, skins[Math.floor(s * 53) % skins.length]);
    tint(hairI, i, ['#3B2A1E', '#5A3E28', '#2A2220', '#7A5A3A', '#8A7560'][Math.floor(s * 31) % 5]);
    tint(handI, 2 * i, skins[Math.floor(s * 53) % skins.length]); tint(handI, 2 * i + 1, skins[Math.floor(s * 53) % skins.length]);
    tint(armI, 2 * i, p.coat); tint(armI, 2 * i + 1, p.coat);
  });
  men.forEach((p, i) => { tint(coatI, i, p.coat); tint(legI, 2 * i, '#2A2828'); tint(legI, 2 * i + 1, '#2A2828'); });
  women.forEach((p, i) => { tint(dressI, i, p.coat); tint(bonnetI, i, ['#E8DFC8', '#C9B48A', '#3A3030', '#8C6A4A'][Math.floor(p.seed * 41) % 4]); });
  for (const im of [coatI, legI, dressI, headI, hairI, bonnetI, armI, handI]) if (im.instanceColor) im.instanceColor.needsUpdate = true;
  const q = new T.Quaternion(), e = new T.Euler(), v = new T.Vector3();
  const rot = (p, x, y, z) => { v.set(x, y, z).applyAxisAngle(new T.Vector3(0, 1, 0), p.yaw); return [p.x + v.x, y, p.z + v.z]; };
  return (t, cheer, gasp) => {
    all.forEach((p, i) => {
      const sway = 0.025 * Math.sin(t * (0.7 + p.seed) + p.seed * 20) - 0.05 * gasp * (0.6 + p.seed);
      const sc = p.h, top = 1.47 * sc;
      const bob = p.cheer ? 0.035 * cheer * Math.max(0, Math.sin(t * (7 + p.seed * 3) + p.seed * 9)) : 0;
      const look = -0.32 - 0.1 * p.seed;
      if (p.man) {
        const k = men.indexOf(p);
        coatI.set(k, [p.x, bob, p.z], [sc, sc, sc], [sway, p.yaw, 0]);
        for (const sx of [1, -1]) legI.set(2 * k + (sx > 0 ? 0 : 1), rot(p, sx * 0.08 * sc, bob, 0), [sc, sc, sc], [0, p.yaw, 0]);
        const hy = top + 0.1 * sc + bob;
        const hp = rot(p, 0, hy, sway * 1.5);
        headI.set(i, hp, sc, [look, p.yaw, 0]); hairI.set(i, [hp[0], hy + 0.012, hp[2]], sc, [look - 0.25, p.yaw, 0]);
        const hatUp = p.cheer ? cheer * (0.35 + 0.25 * Math.sin(t * 5 + p.seed * 7)) : 0;
        if (p.seed > 0.3) {
          const ty = hy + 0.075 * sc + hatUp * (p.seed > 0.62 ? 1 : 0);
          const tp = p.seed > 0.62 && hatUp > 0.01 ? rot(p, 0.28 * sc, ty, 0.05) : [hp[0], ty, hp[2]];
          topI.set(k, tp, sc, [look * 0.6, p.yaw, 0]); brimI.set(k, tp, [sc * 1.05, sc, sc * 0.95], [look * 0.6, p.yaw, 0]);
        } else { topI.set(k, [0, -99, 0], 0.0001); brimI.set(k, [0, -99, 0], 0.0001); }
      } else {
        const k = women.indexOf(p);
        dressI.set(k, [p.x, bob, p.z], [sc, sc, sc], [sway * 0.5, p.yaw, 0]);
        const hy = 1.45 * sc + 0.1 * sc + bob, hp = rot(p, 0, hy, 0);
        headI.set(i, hp, sc, [look, p.yaw, 0]); hairI.set(i, [hp[0], hy + 0.01, hp[2]], sc, [look - 0.25, p.yaw, 0]);
        bonnetI.set(k, [hp[0], hy + 0.02, hp[2]], sc, [look * 0.8, p.yaw, 0]);
      }
      /* arms: at the sides, or up for the cheer */
      for (const [j, sx] of [[0, 1], [1, -1]]) {
        const up = p.cheer && (sx > 0 || p.seed > 0.5) ? E.out2(clamp(cheer * 1.3 - p.seed * 0.3)) : 0;
        const ang = lerp(Math.PI + sx * 0.1, -sx * (0.38 + 0.15 * Math.sin(t * 6 + p.seed * 11)), up);
        const sp = rot(p, sx * 0.19 * sc, (p.man ? 1.37 : 1.33) * sc + bob, 0);
        e.set(0, p.yaw, 0); q.setFromEuler(e);
        const lq = new T.Quaternion().setFromEuler(new T.Euler(0, 0, ang));
        const local = new T.Euler().setFromQuaternion(q.clone().multiply(lq));
        armI.set(2 * i + j, sp, [sc, sc, sc], [local.x, local.y, local.z]);
        const tip = new T.Vector3(0, 0.58 * sc, 0).applyQuaternion(q.clone().multiply(lq));
        handI.set(2 * i + j, [sp[0] + tip.x, sp[1] + tip.y, sp[2] + tip.z], sc);
      }
    });
    for (const im of [coatI, legI, dressI, headI, hairI, topI, brimI, bonnetI, armI, handI]) im.commit();
  };
}

/* ---------------- the camera ---------------- */
let _OTC = null;
function otShots() {
  if (_OTC) return _OTC;
  const M = otMotion(), c = M.c, Y = OT.Y0, Ly = OT.LAND_Y, CUT = OT.CUT_Y, O = OT.OLD, Sx = OT.SHOP[0];
  const K0 = { from: [2.3, CUT + 1.5, 4.3], to: [0, Y + 3.0, -0.35], fov: 50 };
  const sq = (y, d, fov, yt = y) => ({ from: [0, Y + y, d], to: [0, Y + yt, 0], fov });
  const macro = { from: [1.3, Y + 2.4, 4.2], to: [1.42, Y + 2.36, 0], fov: 22 };
  _OTC = {
    K0,
    shots: [
      /* the opening: looking down past the axe in the rope to Otis, the crowd far below */
      [0, [[0, K0], [c.flash, { from: [2.15, CUT + 1.4, 4.0], to: [0, Y + 2.9, -0.3], fov: 49 }]]],
      /* from the crowd: the platform rides up above their heads */
      [c.flash, [[c.flash, { from: [3.3, 1.65, 12.2], to: [0, 5.0, 0], fov: 44 }], [c.crowd + 0.3, { from: [4.3, 2.4, 15.2], to: [0, Y + 0.7, 0], fov: 40 }],
        [c.signal0, { from: [4.4, 2.5, 15.4], to: [0, Y + 0.9, 0], fov: 39 }]]],
      /* Otis signals */
      [c.signal0 - 0.2, [[c.signal0 - 0.2, { from: [-1.1, Y + 0.85, 4.5], to: [0.1, Y + 1.5, 0], fov: 36 }], [c.axe0, { from: [-1.2, Y + 0.9, 4.15], to: [0.1, Y + 1.55, 0], fov: 36 }]]],
      /* the assistant raises the axe and swings */
      [c.axe0, [[c.axe0, { from: [-1.7, Ly + 1.95, 2.6], to: [0.35, Ly + 1.2, -0.35], fov: 46 }], [c.who, { from: [-1.5, Ly + 1.9, 2.35], to: [0.35, Ly + 1.2, -0.35], fov: 46 }]]],
      /* the workshop: Otis with his hoist; nobody comes */
      [c.shop, [[c.shop, { from: [Sx + 3.7, 1.55, 4.7], to: [Sx + 0.5, 1.45, 0], fov: 40 }], [c.almost, { from: [Sx + 3.0, 1.5, 3.75], to: [Sx + 0.85, 1.5, 0], fov: 40 }],
        [c.stakes, { from: [Sx + 4.6, 2.7, 6.9], to: [Sx + 0.3, 1.3, -0.5], fov: 44 }]]],
      /* stakes: the old hoist, side on; the worker below it */
      [c.stakes, [[c.stakes, { from: [O[0] + 8, 3.6, O[2] + 14.5], to: [O[0] + 0.6, 4.4, O[2]], fov: 44 }],
        [c.fell, { from: [O[0] + 7.2, 3.0, O[2] + 13], to: [O[0] + 0.6, 2.4, O[2]], fov: 44 }],
        [c.litho, { from: [O[0] + 5.4, 2.0, O[2] + 9.5], to: [O[0] + 0.5, 1.0, O[2]], fov: 42 }]]],
      /* the demonstration: up from among the crowd */
      [c.ride, [[c.ride, { from: [2.7, 1.7, 9.9], to: [0, Y - 1.6, 0], fov: 42 }], [c.sig, { from: [3.1, 1.85, 10.6], to: [0, Y + 0.9, 0], fov: 40 }]]],
      [c.sig - 0.05, [[c.sig - 0.05, { from: [1.7, Y + 0.55, 4.7], to: [0, Y + 1.6, 0], fov: 38 }], [c.axe1, { from: [1.55, Y + 0.6, 4.4], to: [0, Y + 1.65, 0], fov: 38 }]]],
      [c.axe1, [[c.axe1, { from: [-1.7, Ly + 1.95, 2.6], to: [0.35, Ly + 1.2, -0.35], fov: 46 }], [c.part1, { from: [-1.5, Ly + 1.9, 2.35], to: [0.35, Ly + 1.2, -0.35], fov: 46 }]]],
      /* the drop, from the crowd, long lens */
      [c.part1, [[c.part1, { from: [4.3, 1.9, 12.6], to: [0, Y + 1.35, 0], fov: 25 }], [c.few - 0.15, { from: [4.1, 1.9, 12.1], to: [0, Y + 1.35, 0], fov: 25 }]]],
      /* a few inches: beside the right-hand bar, the dog on its tooth */
      [c.few - 0.15, [[c.few - 0.15, { from: [1.1, Y + 2.55, 3.1], to: [1.38, Y + 2.35, 0], fov: 30 }], [c.stopped + 0.45, { from: [1.12, Y + 2.5, 2.85], to: [1.38, Y + 2.33, 0], fov: 30 }]]],
      /* the bow */
      [c.stopped + 0.45, [[c.stopped + 0.45, { from: [0.95, Y + 0.85, 4.35], to: [0, Y + 1.3, 0], fov: 34 }], [c.gentlemen - 0.1, { from: [0.65, Y + 0.85, 4.0], to: [0, Y + 1.25, 0], fov: 34 }]]],
      /* "All safe": over his shoulder, down at the cheering crowd */
      [c.gentlemen - 0.1, [[c.gentlemen - 0.1, { from: [-0.55, Y + 2.15, -1.0], to: [1.6, 0.6, 9.5], fov: 46 }], [c.trick, { from: [-0.6, Y + 2.25, -1.15], to: [1.5, 0.5, 9.5], fov: 45 }]]],
      /* the trick: the spring on top, the rope tied to its middle */
      [c.trick, [[c.trick, { from: [2.4, Y + 4.6, 5.6], to: [0, Y + 2.4, 0], fov: 40 }], [c.tied, { from: [1.7, Y + 4.2, 4.4], to: [0, Y + 2.5, 0], fov: 38 }], [c.middle + 0.35, { from: [0.9, Y + 3.7, 2.9], to: [0, Y + 2.7, 0], fov: 36 }],
        [c.exPull - 0.25, { from: [0.85, Y + 3.65, 2.8], to: [0, Y + 2.7, 0], fov: 36 }]]],
      /* the pull bends it */
      [c.exPull - 0.25, [[c.exPull - 0.25, { from: [0.9, Y + 3.9, 7.0], to: [0, Y + 2.6, 0], fov: 40 }], [c.keeping - 0.25, { from: [0.8, Y + 3.8, 6.5], to: [0, Y + 2.6, 0], fov: 40 }]]],
      /* the ends clear of the teeth */
      [c.keeping - 0.25, [[c.keeping - 0.25, { from: [0.95, Y + 2.75, 3.4], to: [1.3, Y + 2.55, 0], fov: 32 }], [c.each - 0.2, { from: [1.0, Y + 2.72, 3.15], to: [1.3, Y + 2.52, 0], fov: 32 }]]],
      /* a row of teeth on each post */
      [c.each - 0.2, [[c.each - 0.2, { from: [0, Y + 3.4, 8.6], to: [0, Y + 2.4, 0], fov: 44 }], [c.teeth, { from: [0, Y + 2.6, 8.6], to: [0, Y + 1.6, 0], fov: 44 }],
        [c.cutX - 0.35, { from: [1.8, Y + 4.6, 5.8], to: [0, Y + 2.8, 0], fov: 42 }]]],
      /* cut the rope: the spring snaps flat */
      [c.cutX - 0.3, [[c.cutX - 0.3, { from: [1.8, Y + 4.6, 5.8], to: [0, Y + 2.8, 0], fov: 42 }], [c.macro, { from: [1.7, Y + 4.4, 5.4], to: [0, Y + 2.7, 0], fov: 42 }]]],
      /* close up, slowed: the end shoots out and lands on a tooth */
      [c.macro, [[c.macro, macro], [c.mDrop1 + 0.7, { from: [1.3, Y + 2.36, 3.9], to: [1.42, Y + 2.32, 0], fov: 22 }]]],
      /* the summary */
      [c.sum, [[c.sum, { from: [3.3, Y + 2.3, 6.7], to: [0.2, Y + 1.9, 0], fov: 40 }], [c.pay, { from: [3.7, Y + 2.5, 7.5], to: [0.2, Y + 1.9, 0], fov: 41 }]]],
      /* the loop: back in the hall, rising to the opening frame */
      [c.back, [[c.back, { from: [6.2, Y + 2.8, 14], to: [0, Y + 1.5, 0], fov: 44 }], [c.end - 0.9, { from: [2.4, CUT + 1.0, 5.4], to: [0, Y + 1.8, 0.05], fov: 49 }], [c.end, K0]]],
    ],
  };
  return _OTC;
}
function otCam(t) {
  const M = otMotion(), c = M.c;
  let k;
  if (t >= c.shaft && t < c.back) {
    /* the modern car: the camera rides beside it, then settles on the safety gear as it grabs */
    const Sx = OT.SHAFT[0], y = M.carY(t), g = tw(t, c.grab - 0.5, c.grab + 0.3, E.io2);
    k = { from: [Sx + lerp(4.2, 2.55, g), y + lerp(2.4, 0.85, g), lerp(8.6, 2.9, g)], to: [Sx + lerp(0.2, 1.45, g), y + lerp(1.4, 0.25, g), 0], fov: lerp(44, 32, g) };
  } else {
    const S = otShots().shots;
    let keys = S[0][1];
    for (const [t0, kk] of S) if (t >= t0) keys = kk;
    k = camPath(t, keys, { ease: E.ioSine });
  }
  const d = Math.hypot(k.from[0] - k.to[0], k.from[1] - k.to[1], k.from[2] - k.to[2]);
  return Object.assign({}, k, { focus: d, aperture: 0.03 * clamp((13 - d) / 6) });
}

/* ---------------- geometry helpers ---------------- */
function otTooth(T) {
  /* a saw tooth in the x-y plane: flat top at y = 0, standing out TOOTH from the bar (x = 0 at the
     bar, toward −x), its underside sloping back down to the bar */
  const s = new T.Shape();
  s.moveTo(0, 0); s.lineTo(-OT.TOOTH, 0); s.lineTo(-OT.TOOTH, -0.03); s.lineTo(0, -OT.TOOTH_H); s.lineTo(0, 0);
  const g = new T.ExtrudeGeometry(s, { depth: 0.18, bevelEnabled: true, bevelThickness: 0.006, bevelSize: 0.006, bevelSegments: 1 });
  g.translate(0, 0, -0.09);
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
        const a = R() * TAU, r = 15 + R() * 19; const x = Math.cos(a) * r, z = Math.sin(a) * r;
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
    const springMat = w.surface({ color: '#6A665E', roughness: 0.4, metalness: 0.55 });
    const ropeMat = w.surface({ color: OT.ROPE, roughness: 0.85, glsl: { albedo: /* glsl */`
      float tw2 = fract((L.y * 26.0) + atan(L.z, L.x) / 6.2831 * 3.0); base *= 0.75 + 0.35 * smoothstep(0.2, 0.5, tw2) * (1.0 - smoothstep(0.7, 1.0, tw2));` } });
    const hoist = new T.Group(); w.add(hoist);
    /* posts, toothed bars, the top beam and pulley */
    for (const sx of [-1, 1]) {
      const post = new T.Mesh(new T.BoxGeometry(0.3, 15.4, 0.3), timber); post.position.set(sx * (OT.POST_X + 0.21), 7.7, 0); hoist.add(post);
      const bar = new T.Mesh(new T.BoxGeometry(0.06, 14.6, 0.22), ironM); bar.position.set(sx * (OT.POST_X + 0.03), 7.6, 0); hoist.add(bar);
      for (const z of [-1.4, 1.4]) { const brace = new T.Mesh(new T.BoxGeometry(0.16, 6.2, 0.16), timberDk); brace.position.set(sx * (OT.POST_X + 0.21), 2.8, z * 0.75); brace.rotation.x = -z * 0.28; hoist.add(brace); }
      const foot = new T.Mesh(new T.BoxGeometry(0.6, 0.25, 3.4), timberDk); foot.position.set(sx * (OT.POST_X + 0.21), 0.12, 0); hoist.add(foot);
    }
    const beam = new T.Mesh(new T.BoxGeometry(2 * OT.POST_X + 1.0, 0.34, 0.36), timber); beam.position.set(0, 15.25, 0); hoist.add(beam);
    const pulley = new T.Mesh(new T.CylinderGeometry(0.34, 0.34, 0.12, 32), ironM); pulley.rotation.x = Math.PI / 2; pulley.position.set(0.34, OT.PULLEY_Y, 0); hoist.add(pulley);
    const hub = new T.Mesh(new T.CylinderGeometry(0.06, 0.06, 0.3, 12), brass); hub.rotation.x = Math.PI / 2; hub.position.copy(pulley.position); hoist.add(hub);
    /* the assistant's landing: planks behind the rope, high on the posts, a rail at the back */
    const land = new T.Mesh(new T.BoxGeometry(2 * OT.POST_X + 0.5, 0.1, 1.5), timber); land.position.set(0, OT.LAND_Y - 0.05, -1.25); hoist.add(land);
    for (const sx of [-1, 1]) {
      const st = new T.Mesh(new T.BoxGeometry(0.12, 1.6, 0.12), timberDk); st.position.set(sx * (OT.POST_X + 0.1), OT.LAND_Y - 0.85, -1.9); st.rotation.x = -0.6; hoist.add(st);
      const rp = new T.Mesh(new T.BoxGeometry(0.07, 1.0, 0.07), timberDk); rp.position.set(sx * OT.POST_X, OT.LAND_Y + 0.5, -1.95); hoist.add(rp);
    }
    const lrail = new T.Mesh(new T.BoxGeometry(2 * OT.POST_X + 0.2, 0.07, 0.07), timberDk); lrail.position.set(0, OT.LAND_Y + 0.98, -1.95); hoist.add(lrail);
    /* the teeth, on both bars, facing the platform (instanced; placed once) */
    const toothG = otTooth(T);
    const NT = Math.floor(14.2 / OT.PITCH);
    const toothU = { uHi: { value: 0 }, uHiY: { value: 0 } };
    const toothMat = w.surface({ color: '#5B544C', roughness: 0.45, metalness: 0.5, uniforms: toothU, glsl: { albedo: /* glsl */`
      float band = uHi * (1.0 - smoothstep(0.0, 0.35, abs(P.y - uHiY)));
      base = mix(base, vec3(0.95, 0.62, 0.18), band); emit = vec3(1.0, 0.6, 0.15) * band * 0.6;` } });
    h.toothMat = toothMat;
    const teeth = w.instances(toothG, toothMat, 2 * NT); teeth.castShadow = false;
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
      for (const y of [0.1, OT.FRAME_H - 0.25]) { const shoe = new T.Mesh(new T.BoxGeometry(0.12, 0.22, 0.32), ironM); shoe.position.set(sx * (OT.POST_X - 0.2), y, 0); car.add(shoe); }
    }
    const xhead = new T.Mesh(new T.BoxGeometry(2 * OT.POST_X - 0.5, 0.16, 0.24), timberDk); xhead.position.y = OT.FRAME_H - 0.04; car.add(xhead);
    /* the spring's end posts: the leaves' ends rest on two short blocks on the crosshead */
    for (const sx of [-1, 1]) { const blk = new T.Mesh(new T.BoxGeometry(0.12, OT.SPRING_Y - OT.FRAME_H - 0.04, 0.2), ironM); blk.position.set(sx * 0.55, (OT.SPRING_Y + OT.FRAME_H) / 2 - 0.02, 0); car.add(blk); }
    /* cargo: a crate and a barrel at the back */
    const crate = new T.Mesh(new T.BoxGeometry(0.7, 0.7, 0.7), w.surface({ color: '#B08550', roughness: 0.75, glsl: { albedo: /* glsl */`
      vec3 a = abs(L); float edge = step(0.31, max(max(min(a.x, a.y), min(a.y, a.z)), min(a.x, a.z)));
      float sl = step(0.9, fract(L.y * 5.3)); base *= 1.0 - 0.35 * max(edge, sl);` } }));
    crate.position.set(0.78, 0.35, -0.5); crate.rotation.y = 0.2; car.add(crate);
    const barrel = new T.Mesh(new T.LatheGeometry([[0.001, 0], [0.26, 0], [0.31, 0.2], [0.33, 0.45], [0.31, 0.7], [0.26, 0.9], [0.001, 0.9]].map(([a, b]) => new T.Vector2(a, b)), 32), w.surface({ color: '#8C5F35', roughness: 0.7, glsl: { albedo: /* glsl */`
      float hoop = step(0.85, fract(L.y / 0.3 + 0.1)); base = mix(base, vec3(0.16, 0.15, 0.14), hoop);` } }));
    barrel.position.set(-0.85, 0, -0.5); car.add(barrel);

    /* the spring: leaves as chains of short segments, the brass dogs at the ends */
    const NL = 5, NS = 26;
    const leafSeg = w.instances(new T.BoxGeometry(1, 1, 1), springMat, NL * NS); leafSeg.castShadow = false; leafSeg.frustumCulled = false;
    const dogs = [new T.Mesh(new T.BoxGeometry(OT.DOG, 0.07, 0.22), brass), new T.Mesh(new T.BoxGeometry(OT.DOG, 0.07, 0.22), brass)];
    for (const d of dogs) hoist.add(d);
    const clampBand = new T.Mesh(new T.BoxGeometry(0.16, 0.24, 0.26), ironM); hoist.add(clampBand);
    const eye = new T.Mesh(new T.TorusGeometry(0.07, 0.022, 8, 20), ironM); hoist.add(eye);
    const knot = new T.Mesh(new T.SphereGeometry(0.075, 16, 12), ropeMat); hoist.add(knot);

    /* the rope: a chain of short cylinders along a path, and loose fibres at a cut */
    const NR = 80;
    const ropeSeg = w.instances(new T.CylinderGeometry(0.04, 0.04, 1, 10), ropeMat, NR); ropeSeg.castShadow = false; ropeSeg.frustumCulled = false;
    const NF = 28;
    const fibres = w.instances(new T.CylinderGeometry(0.007, 0.004, 1, 5), ropeMat, NF); fibres.castShadow = false; fibres.frustumCulled = false;

    /* ======== people ======== */
    const otis = otFigure(T, w, { coat: '#1C1B21', vest: '#2A2630', trousers: '#2D2B30', hair: '#6E4C31', beard: '#6A4A33', hat: 'top', moustache: true });
    otis.g.position.set(-0.2, 0, 0.42); car.add(otis.g); h.otis = otis;
    const shopOtis = otFigure(T, w, { coat: '#1C1B21', vest: '#2A2630', trousers: '#2D2B30', hair: '#6E4C31', beard: '#6A4A33', hat: null, moustache: true });
    shopOtis.g.position.set(OT.SHOP[0] + 1.25, 0, 0.55); shopOtis.g.rotation.y = -0.35; w.add(shopOtis.g);
    const assistant = otFigure(T, w, { coat: null, vest: '#4A3A2C', trousers: '#4A4238', shirt: '#EDE6D6', hair: '#3A2A1E', hat: 'cap', hatColor: '#3A3632', moustache: true, beard: null, sideHair: false });
    assistant.g.position.set(0, OT.LAND_Y, -OT.AXR); hoist.add(assistant.g);
    /* the axe rides with his chest: at no twist its edge is at the rope */
    const axe = new T.Group(); assistant.chest.add(axe);
    { const ah = new T.Mesh(otAxeHead(T), w.surface({ color: '#8E9296', roughness: 0.35, metalness: 0.75, glsl: { albedo: /* glsl */`
        float edge = smoothstep(-0.05, 0.0, L.x); base = mix(base, vec3(0.86, 0.87, 0.88), edge);` } }));
      ah.scale.setScalar(1.5); ah.rotation.set(Math.PI / 2, Math.PI, 0);
      const headAt = OT.CUT_Y - OT.LAND_Y - 0.93;
      ah.position.set(0.0, headAt, OT.AXR + 0.02);
      axe.add(ah);
      const handle = new T.Mesh(new T.CylinderGeometry(0.026, 0.03, 0.95, 12), w.surface({ color: '#A8794A', roughness: 0.6 }));
      handle.rotation.x = Math.PI / 2; handle.position.set(0.0, headAt, OT.AXR - 0.4); axe.add(handle); }
    const worker = otFigure(T, w, { coat: null, vest: '#5A4632', trousers: '#4E463A', shirt: '#D8CDB6', hair: '#4A3524', hat: 'cap', hatColor: '#4A4036', moustache: false, sideHair: false });
    worker.g.position.set(OT.OLD[0] + 2.3, 0, OT.OLD[2] + 1.2); worker.g.rotation.y = -Math.PI / 2 - 0.35; w.add(worker.g);
    /* the crowd, kept clear of the hoist's feet, the old hoist and the camera spots */
    const crowd = otCrowd(T, w, [[0, 0, 3.4], [OT.OLD[0], OT.OLD[2], 4.2], [3.3, 12.2, 1.1], [4.3, 15.2, 1.2], [2.7, 9.9, 1.0], [3.1, 10.6, 1.0], [4.3, 12.6, 1.1], [4.1, 12.1, 1.0], [6.2, 14, 1.3]]);

    /* ======== the workshop (Yonkers: bedsteads, his first hoist) ======== */
    const shop = new T.Group(); shop.position.set(...OT.SHOP); w.add(shop);
    const brick = w.surface({ color: '#8A4E36', roughness: 0.9, side: T.BackSide, glsl: { albedo: /* glsl */`
      vec2 q = abs(N.x) > 0.5 ? vec2(L.z, L.y) : vec2(L.x, L.y);
      float row = floor(q.y / 0.075); float u = q.x / 0.22 + 0.5 * mod(row, 2.0);
      float mortar = max(step(0.88, fract(q.y / 0.075)), step(0.94, fract(u)));
      base *= 0.78 + 0.35 * hash11(floor(u) + row * 17.0);
      base = mix(base, vec3(0.62, 0.58, 0.52), mortar);
      float win = step(abs(L.x - 1.2), 1.1) * step(abs(L.y - 0.6), 1.2) * step(L.z, -4.4);
      base = mix(base, vec3(1.0, 0.95, 0.85), win); emit = vec3(1.0, 0.9, 0.72) * win * 1.4;
      float wbar = win * max(step(0.93, fract((L.x - 0.1) / 0.55)), step(0.92, fract((L.y + 0.6) / 0.6)));
      base = mix(base, vec3(0.2, 0.15, 0.1), wbar); emit *= 1.0 - wbar;` } });
    const room = new T.Mesh(new T.BoxGeometry(12, 5.2, 9), brick); room.position.y = 2.55; shop.add(room);
    const beamsM = w.surface({ color: '#5A3C24', roughness: 0.75 });
    for (let i = -2; i <= 2; i++) { const bm = new T.Mesh(new T.BoxGeometry(0.25, 0.3, 9), beamsM); bm.position.set(i * 2.4, 4.95, 0); shop.add(bm); }
    const bedWood = w.surface({ color: '#9B6B3E', roughness: 0.55, glsl: { albedo: `base *= 0.85 + 0.25 * fbm4(vec2(L.y * 30.0, L.x * 3.0));` } });
    const postProf = [[0, 0], [0.05, 0], [0.05, 0.08], [0.035, 0.12], [0.03, 0.5], [0.045, 0.56], [0.03, 0.62], [0.03, 1.1], [0.05, 1.16], [0.03, 1.22], [0.0, 1.3]].map(([a, b]) => new T.Vector2(a, b));
    const bedPostG = new T.LatheGeometry(postProf, 16);
    const bedstead = (parent, at, rot) => {
      const bg = new T.Group(); bg.position.set(...at); bg.rotation.set(...rot); parent.add(bg);
      for (const sx of [-1, 1]) { const p = new T.Mesh(bedPostG, bedWood); p.position.x = sx * 0.7; bg.add(p); }
      for (const y of [0.35, 0.72, 1.05]) { const r = new T.Mesh(new T.BoxGeometry(1.4, 0.08, 0.04), bedWood); r.position.y = y; bg.add(r); }
      for (let i = -3; i <= 3; i++) { const s = new T.Mesh(new T.CylinderGeometry(0.014, 0.014, 0.33, 8), bedWood); s.position.set(i * 0.17, 0.88, 0); bg.add(s); }
      return bg;
    };
    for (let i = 0; i < 4; i++) bedstead(shop, [-3.8 + i * 0.08, 0, -4.1 + i * 0.12], [-0.12, 0, 0]);
    for (let i = 0; i < 3; i++) bedstead(shop, [4.4 - i * 0.1, 0, -3.9 + i * 0.12], [-0.1, 0.25, 0]);
    const bench = new T.Mesh(new T.BoxGeometry(2.4, 0.1, 0.8), beamsM); bench.position.set(3.6, 0.9, 2.6); shop.add(bench);
    for (const [x, z] of [[2.5, 2.3], [4.7, 2.3], [2.5, 2.9], [4.7, 2.9]]) { const lg = new T.Mesh(new T.BoxGeometry(0.08, 0.9, 0.08), beamsM); lg.position.set(x, 0.45, z); shop.add(lg); }
    /* his first safety hoist, carrying a bedstead */
    const sh = new T.Group(); sh.position.set(-0.6, 0, -0.4); shop.add(sh);
    for (const sx of [-1, 1]) {
      const p = new T.Mesh(new T.BoxGeometry(0.2, 4.6, 0.2), timber); p.position.set(sx * 1.05, 2.3, 0); sh.add(p);
      const b = new T.Mesh(new T.BoxGeometry(0.04, 4.3, 0.14), ironM); b.position.set(sx * 0.93, 2.3, 0); sh.add(b);
    }
    const shBeam = new T.Mesh(new T.BoxGeometry(2.5, 0.22, 0.24), timber); shBeam.position.y = 4.6; sh.add(shBeam);
    const shPul = new T.Mesh(new T.CylinderGeometry(0.2, 0.2, 0.08, 24), ironM); shPul.rotation.x = Math.PI / 2; shPul.position.set(0.2, 4.4, 0); sh.add(shPul);
    const shCar = new T.Group(); shCar.position.y = 1.15; sh.add(shCar); h.shCar = shCar;
    const shDeck = new T.Mesh(new T.BoxGeometry(1.7, 0.1, 1.3), timber); shCar.add(shDeck);
    for (const sx of [-1, 1]) { const u = new T.Mesh(new T.BoxGeometry(0.09, 1.5, 0.09), timberDk); u.position.set(sx * 0.82, 0.75, 0); shCar.add(u); }
    const shX = new T.Mesh(new T.BoxGeometry(1.75, 0.1, 0.16), timberDk); shX.position.y = 1.5; shCar.add(shX);
    for (let l = 0; l < 4; l++) { const arc = new T.Mesh(new T.TorusGeometry(1.3 - l * 0.02, 0.016, 6, 40, 1.2 - l * 0.15), springMat); arc.rotation.z = Math.PI / 2 - (1.2 - l * 0.15) / 2; arc.position.y = 1.58 - 1.3 * Math.cos(0.6) - l * 0.03; arc.scale.set(1, 1, 3); shCar.add(arc); }
    const shBed = bedstead(shCar, [0, 0.06, 0], [-Math.PI / 2, 0, 0]); shBed.scale.setScalar(0.85);
    const shRope = new T.Mesh(new T.CylinderGeometry(0.03, 0.03, 1, 8), ropeMat); sh.add(shRope);
    h.shRope = shRope;
    const shopLight = new T.PointLight(0xffe2b8, 40, 14, 2); shopLight.position.set(1.5, 3.8, 2.5); shop.add(shopLight);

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
    const concrete = w.surface({ color: '#4E4B46', roughness: 0.9, side: T.DoubleSide, glsl: { albedo: `base *= 0.85 + 0.25 * fbm4(P.xy * 1.3 + P.zy * 0.7);` } });
    const back = new T.Mesh(new T.PlaneGeometry(16, 40), concrete); back.position.set(0, 20, -1.6); shaft.add(back);
    for (const sx of [-1, 1]) { const side = new T.Mesh(new T.PlaneGeometry(1.8, 40), concrete); side.rotation.y = Math.PI / 2; side.position.set(sx * 2.1, 20, -0.7); shaft.add(side); }
    const steel = w.surface({ color: OT.STEEL, roughness: 0.4, metalness: 0.7 });
    const railM = w.surface({ color: '#6F757A', roughness: 0.45, metalness: 0.6 });
    for (const sx of [-1, 1]) {
      const web = new T.Mesh(new T.BoxGeometry(0.11, 40, 0.02), railM); web.position.set(sx * 1.5, 20, 0); shaft.add(web);       // the blade the safeties grip
      const flange = new T.Mesh(new T.BoxGeometry(0.02, 40, 0.14), railM); flange.position.set(sx * 1.56, 20, 0); shaft.add(flange);
      const fix = new T.Mesh(new T.BoxGeometry(0.2, 40, 0.06), railM); fix.position.set(sx * 1.62, 20, 0); shaft.add(fix);
    }
    const mcar = new T.Group(); shaft.add(mcar); h.mcar = mcar;
    const cabin = new T.Mesh(new T.BoxGeometry(2.4, 2.5, 2.0), w.surface({ color: '#C4CACF', roughness: 0.4, metalness: 0.45, glsl: { albedo: /* glsl */`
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
    const shaftLight = new T.PointLight(0xfff1dc, 90, 14, 2); shaftLight.position.set(1.6, 1.2, 3.2); mcar.add(shaftLight);
    /* a plain studio backdrop for the explanation, so the spring and the teeth read on their own */
    const backdrop = new T.Mesh(new T.SphereGeometry(10.5, 48, 24), new T.MeshBasicMaterial({ color: '#D8CFC1', side: T.BackSide }));
    backdrop.position.set(0, OT.Y0 + 2.5, 0); backdrop.visible = false; w.add(backdrop);
    /* sparks where the safeties bite */
    const NSP = 40;
    const sparks = w.instances(new T.BoxGeometry(1, 1, 1), w.glow('#FFB347', 6), NSP); sparks.castShadow = false; sparks.frustumCulled = false;

    return (t) => {
      backdrop.visible = t >= c.trick && t < c.pay;
      /* ---- Otis's hoist ---- */
      const s = M.main(t);
      car.position.y = s.y;
      const G = otSpringGeom(s.flat);
      const Y = s.y;
      /* leaves */
      let k = 0;
      for (let l = 0; l < NL; l++) {
        const sl = OT.SPRING_S * (1 - 0.17 * l), off = 0.036 * l;
        for (let i = 0; i < NS; i++) {
          const u0 = -sl + (2 * sl) * i / NS, u1 = -sl + (2 * sl) * (i + 1) / NS;
          const a = G.pt(u0, off), b = G.pt(u1, off);
          const len = Math.hypot(b[0] - a[0], b[1] - a[1]) + 0.004;
          leafSeg.set(k++, [(a[0] + b[0]) / 2, Y + (a[1] + b[1]) / 2, 0], [len, 0.028, 0.17], [0, 0, Math.atan2(b[1] - a[1], b[0] - a[0])]);
        }
      }
      leafSeg.commit();
      for (const [i, side] of [[0, -1], [1, 1]]) {
        const d = G.dog(side); dogs[i].position.set(d.at[0], Y + d.at[1], 0); dogs[i].rotation.z = d.ang;
      }
      clampBand.position.set(0, Y + G.yM - 0.08, 0);
      const ropeA = [0, Y + G.yM + 0.1, 0], ropeB = [0, OT.PULLEY_Y - 0.34, 0];
      eye.position.set(0, Y + G.yM + 0.06, 0);
      knot.position.set(0, Y + G.yM + 0.13, 0);
      /* the rope's path */
      const pts = [];
      const r = s.rope;
      const CUTY = r.cutY || OT.CUT_Y;
      let fibreAt = null;
      if (r.mode === 'taut') {
        for (let i = 0; i <= NR; i++) pts.push([0, lerp(ropeA[1], ropeB[1], i / NR), 0]);
      } else if (r.mode === 'slack') {
        for (let i = 0; i <= NR; i++) {
          const u = i / NR, y = lerp(ropeA[1], ropeB[1], u);
          pts.push([r.k * (0.45 * Math.sin(Math.PI * u) + 0.09 * Math.sin(3 * Math.PI * u + 0.6)), y - r.k * 0.35 * Math.sin(Math.PI * u), r.k * 0.15 * Math.sin(2 * Math.PI * u)]);
        }
      } else {
        /* cut: the lower piece flops over onto the spring, the upper piece whips up out of sight */
        const age = r.age, fl = E.out2(clamp(age / 0.55));
        const lowLen = CUTY - ropeA[1];
        const NLow = 30;
        for (let i = 0; i <= NLow; i++) {
          const u = i / NLow, bend = fl * u * u;
          pts.push([Math.sin(bend * 1.7) * lowLen * u * 0.8, ropeA[1] + Math.cos(bend * 1.7) * lowLen * u * (1 - 0.25 * fl), 0.08 * fl * u]);
        }
        fibreAt = { low: pts[pts.length - 1], up: null };
        pts.push(null);
        const upEnd = Math.min(ropeB[1], CUTY + 14 * age * age + 2.5 * age);
        if (upEnd < ropeB[1] - 0.02) { for (let i = 0; i <= 20; i++) pts.push([0, lerp(upEnd, ropeB[1], i / 20), 0]); fibreAt.up = [0, upEnd, 0]; }
      }
      let j = 0;
      for (let i = 0; i < pts.length - 1 && j < NR; i++) {
        const a = pts[i], b = pts[i + 1]; if (!a || !b) continue;
        const [p, L, e] = between(a, b);
        let rs = 1;
        if (r.mode === 'taut' && r.nick && Math.abs(p[1] - CUTY) < 0.07) rs = 1 - 0.6 * r.nick;
        ropeSeg.set(j++, p, [rs, L + 0.004, rs], e);
      }
      for (; j < NR; j++) ropeSeg.set(j, [0, -999, 0], 0.0001);
      ropeSeg.commit();
      for (let i = 0; i < NF; i++) {
        const half = i < NF / 2, base = half ? (fibreAt && fibreAt.low) : (fibreAt && fibreAt.up);
        const nick = r.mode === 'taut' && r.nick ? r.nick : 0;
        const at0 = base || (nick > 0.45 ? [0, CUTY + (half ? -0.025 : 0.025), 0] : null);
        if (!at0) { fibres.set(i, [0, -999, 0], 0.0001); continue; }
        const a = i * 2.4, sp = 0.6 + 0.4 * hash(i);
        const dir = [Math.cos(a) * sp * 0.6, half ? 0.6 : -0.6, Math.sin(a) * sp * 0.6];
        const tip = [at0[0] + dir[0] * 0.1, at0[1] + dir[1] * 0.1, at0[2] + dir[2] * 0.1];
        const [p, L, e] = between(at0, tip);
        fibres.set(i, p, [1, L, 1], e);
      }
      fibres.commit();
      /* the teeth light up, running down the bars, on "teeth" */
      toothU.uHi.value = tw(t, c.each - 0.1, c.each + 0.2, E.lin) * (1 - tw(t, c.cutX - 0.4, c.cutX, E.lin));
      toothU.uHiY.value = lerp(OT.Y0 + 3.4, OT.Y0 - 0.6, prog(t, c.each - 0.1, c.teeth + 0.5));

      /* ---- people ---- */
      otis.set(M.otis(t));
      assistant.set(M.assistant(t));
      shopOtis.set(M.shopOtis(t));
      worker.set(M.worker(t));
      const cheer = tw(t, c.safe - 0.25, c.safe + 0.3, E.lin) * (1 - tw(t, c.trick + 0.5, c.trick + 1.0, E.lin)) + tw(t, c.back - 0.2, c.back + 0.4, E.lin) * 0.5;
      const gasp = tw(t, c.part1, c.part1 + 0.25, E.out2) * (1 - tw(t, c.stopped, c.stopped + 0.8, E.io2)) + tw(t, 0.5, 1.4, E.out2) * (t < c.flash ? 1 : 0);
      if (t < c.who || (t >= c.ride && t < c.shaft) || t >= c.back) crowd(t, cheer, gasp);
      /* the workshop hoist creeps up with its bedstead */
      shCar.position.y = 1.15 + 0.5 * E.ioSine(prog(t, c.shop, c.stakes));
      { const a = [0.0, shCar.position.y + 1.6, 0], b = [0.0, 4.4, 0]; const [p, L, e] = between(a, b); shRope.position.set(...p); shRope.scale.set(1, L, 1); shRope.rotation.set(...e); }

      /* ---- the old hoist ---- */
      const o = M.old(t);
      oCar.position.y = o.y; oCar.rotation.z = o.tilt; oCar.rotation.x = -o.tilt * 0.4;
      oCrate.position.set(-0.3 + (o.broken ? 0.5 * E.out2(clamp(o.crash / 0.5)) : 0), 0.55 + (o.broken ? 0.45 * Math.sin(Math.PI * clamp(o.crash / 0.45)) * Math.exp(-o.crash) : 0), -0.2);
      oCrate.rotation.z = o.broken ? -0.7 * E.out2(clamp(o.crash / 0.5)) : 0;
      const oTopY = o.y + 1.6, oPul = [OT.OLD[0] + 0.28, 11.9, OT.OLD[2]];
      if (o.age < 0) {
        const [p, L, e] = between([OT.OLD[0], oTopY, OT.OLD[2]], oPul); oRope.set(0, p, [1, L, 1], e); oRope.set(1, [0, -999, 0], 0.0001);
      } else {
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
      const cy = M.carY(t);
      mcar.position.y = cy;
      for (const wd of wedges) wd.m.position.z = wd.sz * lerp(0.09, 0.024, cl);
      const sa = t - (c.grab - 0.05);
      for (let i = 0; i < NSP; i++) {
        const life = 0.25 + 0.3 * hash(i + 5), born = (i % 10) * 0.03, age = sa - born;
        if (age < 0 || age > life || sa > 0.6) { sparks.set(i, [0, -999, 0], 0.0001); continue; }
        const sx = i % 2 ? 1 : -1, vx = sx * (0.6 + 1.2 * hash(i)), vy = 1.0 + 2.0 * hash(i + 9), vz = (hash(i + 3) - 0.5) * 2;
        const p = [OT.SHAFT[0] + sx * 1.5 + vx * age, cy + 0.2 + vy * age - 4.9 * age * age, vz * age];
        sparks.set(i, p, [0.012, 0.012, 0.06], [hash(i) * 3, hash(i + 1) * 3, 0]);
      }
      sparks.commit();
    };
  }, { film: { samples: 6, shutter: 0.5, aperture: 0, exposure: 1.1, saturation: 1.0, contrast: 1.03, bloom: 0.08, vignette: 0.25, grain: 0.012, near: 0.05, far: 600 } });
  _OTH = h;
  return _OTW;
}

/* a world point of the main hoist at t, for overlays */
function otPoint(name, t) {
  const s = otMotion().main(t), G = otSpringGeom(s.flat), Y = s.y;
  const d = G.dog(1);
  const toothY = OT.Y0 + OT.DOG_Y - 0.035 - OT.DROP;
  return {
    dogR: [d.tip, Y + d.at[1], 0.11], dogL: [-G.dog(-1).tip, Y + d.at[1], 0.11], spring: [0.7, Y + G.pt(0.7)[1], 0.09], springMid: [0, Y + G.yM, 0.09],
    knot: [0, Y + G.yM + 0.13, 0.08], rope: [0, Y + G.yM + 0.9, 0], deck: [0, Y, 1.0], toothR: [OT.POST_X - OT.TOOTH * 0.6, toothY, 0.1],
    toothTip: [OT.POST_X - OT.TOOTH, toothY, 0.1], otis: [-0.2, Y + 1.9, 0.42], exCut: [0, OT.EX_CUT, 0], axe: [0, OT.CUT_Y, 0],
  }[name];
}
