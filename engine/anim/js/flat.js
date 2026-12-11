'use strict';
/* =====================================================================
   flat.js — flat 2D characters drawn in code.

   People drawn the way explainer channels and apps draw theirs (Kurzgesagt, Duolingo, Blender Studio's
   "illusion of simplicity"): flat colour, one shade tone, no outlines, no skin texture, a big friendly head,
   eyes with one highlight, and a mouth that is drawn, not modelled, so it can say any word. They stand in
   the 3D world as cut-outs (flatStage), or on any picture.

     const otis = await flatPerson('otis');                 // project/people/flat/otis.json
     otis.draw(ctx, { at: [540, 1500], ref: [0, 0], s: 600, t, turn: 0.3, pose, speech });

   Space: figure metres, origin between the feet, y down (the canvas's own). s = pixels per metre; `at` is
   where the figure point `ref` lands on screen. turn: -1 (profile facing screen left) .. 0 (facing the
   camera) .. 1 (profile facing screen right); the head turns further by pose.head.turn.

   How it is built, so a new person is data, not code:
   - The head is a turn rig: an ellipsoid skull, jaw and chin (their convex hull is the face's outline), and
     every feature (eyes, brows, nose, mouth, ears, cheeks) anchored on that surface in 3D and turned with the
     head's yaw: the far eye narrows and slides off the edge, the nose pokes out past the cheek in profile.
   - Hair and beards are ellipsoid blobs, projected the same way: the union of the hull of each group is
     the mass. All of it is drawn behind the head; the part above the hairline (a curve on the scalp) is
     drawn again in front, so a fringe, a side part or a receding temple is one list of points.
   - Shading is one crescent: every shape is filled in its shade tone and then again in its own colour,
     moved toward the light, inside itself. No gradients, no outlines.
   - Talking: speech (the narration's word timings, or flatSay for a line of its own) gives a viseme for
     every letter (the Preston Blair mouth set: rest, MBP, A, E, I, O, U, FV, L, etc), eased from one to
     the next. Blinks come by themselves, every 2.5 to 5 s, never on a still's time if the scene asks.
   - Poses are angles in degrees: arms { a: from straight down, outward; e: elbow bend, forearm toward
     the body and up; w: wrist }, the hips shift and tilt, the shoulders tilt back, the head turns, rolls
     and nods. Arms are named by the side of the screen they are on when the figure faces the camera
     ('l' is the figure's right arm).
   - Props are drawn in the hand: hand: 'cup' (a paper coffee cup), 'hat' (a top hat by its brim),
     'open' (a talking hand, palm up), 'relax', 'fist', 'point', 'pocket'.
   ===================================================================== */

const FLATK = {
  mouth: '#5a2431', tongue: '#d8767c', teeth: '#fbf6ef', white: '#f7f3ee', ink: '#251a1c',
  shadeTint: '#2d2340', blush: '#ee8a80',
};
const _fsh = (c, k = 0.24) => mixToHex(c, FLATK.shadeTint, k);
const _flt = (c, k = 0.18) => mixToHex(c, '#ffffff', k);
const _TAU = Math.PI * 2;
const _rad = (d) => (d || 0) * Math.PI / 180;

/* ---------- paths ---------- */
function _ell(ctx, x, y, rx, ry, rot = 0) {                 // anticlockwise on screen, as every closed shape here
  rx = Math.max(rx, 1e-5); ry = Math.max(ry, 1e-5);
  ctx.moveTo(x + rx * Math.cos(rot), y + rx * Math.sin(rot));
  ctx.ellipse(x, y, rx, ry, rot, 0, -_TAU, true);
}
function _cap(ctx, ax, ay, bx, by, ra, rb) {               // a tapered capsule from a (radius ra) to b (rb)
  const th = Math.atan2(by - ay, bx - ax), nx = -Math.sin(th), ny = Math.cos(th);
  ctx.moveTo(ax + nx * ra, ay + ny * ra);
  ctx.lineTo(bx + nx * rb, by + ny * rb);
  ctx.arc(bx, by, rb, th + Math.PI / 2, th - Math.PI / 2, true);
  ctx.lineTo(ax - nx * ra, ay - ny * ra);
  ctx.arc(ax, ay, ra, th - Math.PI / 2, th - 1.5 * Math.PI, true);
  ctx.closePath();
}
/* a smooth curve through points (Catmull-Rom); a point [x, y, 1] is a corner */
function _spl(ctx, p, closed = true, move = true) {
  const n = p.length;
  if (move) ctx.moveTo(p[0][0], p[0][1]);
  const N = closed ? n : n - 1;
  for (let i = 0; i < N; i++) {
    const p1 = p[i], p2 = p[(i + 1) % n];
    const p0 = closed ? p[(i - 1 + n) % n] : p[Math.max(0, i - 1)], p3 = closed ? p[(i + 2) % n] : p[Math.min(n - 1, i + 2)];
    const a = p1[2] ? p1 : p0, b = p2[2] ? p2 : p3;
    ctx.bezierCurveTo(p1[0] + (p2[0] - a[0]) / 6, p1[1] + (p2[1] - a[1]) / 6, p2[0] - (b[0] - p1[0]) / 6, p2[1] - (b[1] - p1[1]) / 6, p2[0], p2[1]);
  }
  if (closed) ctx.closePath();
}
function _signedArea(p) { let a = 0; for (let i = 0; i < p.length; i++) { const q = p[(i + 1) % p.length]; a += p[i][0] * q[1] - q[0] * p[i][1]; } return a; }
/* as _spl, always wound anticlockwise on screen, so shapes can be filled together as one union */
function _splCCW(ctx, p) { _spl(ctx, _signedArea(p) > 0 ? p.slice().reverse() : p, true); }
function _hull(pts) {
  const p = pts.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const cr = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const lo = [], up = [];
  for (const q of p) { while (lo.length >= 2 && cr(lo[lo.length - 2], lo[lo.length - 1], q) <= 0) lo.pop(); lo.push(q); }
  for (let i = p.length - 1; i >= 0; i--) { const q = p[i]; while (up.length >= 2 && cr(up[up.length - 2], up[up.length - 1], q) <= 0) up.pop(); up.push(q); }
  return lo.slice(0, -1).concat(up.slice(0, -1));
}
function _poly(ctx, p) {                                    // a closed polygon, anticlockwise on screen
  const q = _signedArea(p) > 0 ? p.slice().reverse() : p;
  ctx.moveTo(q[0][0], q[0][1]); for (let i = 1; i < q.length; i++) ctx.lineTo(q[i][0], q[i][1]); ctx.closePath();
}
/* fill a shape in its shade tone, then in its colour moved toward the light, inside itself */
function _cel(ctx, path, base, L, shade) {
  ctx.beginPath(); path(); ctx.fillStyle = shade || _fsh(base); ctx.fill();
  ctx.save(); ctx.clip();
  ctx.translate(L[0], L[1]); ctx.beginPath(); path(); ctx.fillStyle = base; ctx.fill();
  ctx.restore();
}
function _fill(ctx, path, c, a = 1) { ctx.beginPath(); path(); ctx.globalAlpha *= a; ctx.fillStyle = c; ctx.fill(); ctx.globalAlpha /= a; }

/* ---------- the head's turn rig (head units: the head is 1 tall, y down, z toward the camera) ---------- */
function _rot(p, yaw, pitch) {
  const c = Math.cos(yaw), s = Math.sin(yaw);
  const x = p[0] * c + p[2] * s, z = -p[0] * s + p[2] * c;
  const cp = Math.cos(pitch), sp = Math.sin(pitch);
  return [x, p[1] * cp + z * sp, -p[1] * sp + z * cp];
}
/* an ellipsoid blob [x, y, z, rx, ry, rz, roll?] seen through yaw/pitch: the ellipse it projects to */
function _blob(b, yaw, pitch) {
  const c = _rot(b, yaw, pitch), cy = Math.cos(yaw), sy = Math.sin(yaw);
  return { x: c[0], y: c[1], z: c[2], rx: Math.hypot(b[3] * cy, b[5] * sy), ry: b[4], rot: b[6] || 0 };
}
function _blobPts(e, n = 36) {
  const out = [], c = Math.cos(e.rot), s = Math.sin(e.rot);
  for (let i = 0; i < n; i++) {
    const a = (i / n) * _TAU, x = Math.cos(a) * e.rx, y = Math.sin(a) * e.ry;
    out.push([e.x + x * c - y * s, e.y + x * s + y * c]);
  }
  return out;
}
/* groups of blobs: each group's hull, the groups together a union */
function _massPath(ctx, blobs, yaw, pitch) {
  const groups = {};
  for (const b of blobs) { const g = b[7] == null ? 0 : b[7]; (groups[g] = groups[g] || []).push(..._blobPts(_blob(b, yaw, pitch))); }
  for (const g in groups) _poly(ctx, _hull(groups[g]));
}

/* ---------- mouths: the viseme set (params: open, wide, round, teeth, tongue, fv) ---------- */
const VISEME = {
  rest: { open: 0, wide: 1, round: 0, teeth: 0, tongue: 0, fv: 0 },
  mbp: { open: 0, wide: 0.92, round: 0, teeth: 0, tongue: 0, fv: 0, press: 1 },
  a: { open: 0.85, wide: 1.05, round: 0.1, teeth: 0.3, tongue: 0.45, fv: 0 },
  e: { open: 0.45, wide: 1.18, round: 0, teeth: 0.5, tongue: 0.25, fv: 0 },
  i: { open: 0.3, wide: 1.25, round: 0, teeth: 0.65, tongue: 0.1, fv: 0 },
  o: { open: 0.7, wide: 0.72, round: 0.85, teeth: 0.1, tongue: 0.25, fv: 0 },
  u: { open: 0.32, wide: 0.55, round: 1, teeth: 0, tongue: 0, fv: 0 },
  fv: { open: 0.22, wide: 1.05, round: 0, teeth: 0.9, tongue: 0, fv: 1 },
  l: { open: 0.5, wide: 1.0, round: 0, teeth: 0.35, tongue: 0.9, fv: 0, tongueUp: 1 },
  etc: { open: 0.26, wide: 1.1, round: 0, teeth: 0.75, tongue: 0.1, fv: 0 },
};
/* letters to visemes: digraphs first, then single letters */
function _visemes(word) {
  const w = String(word).toLowerCase().replace(/[^a-z]/g, '');
  const out = [];
  for (let i = 0; i < w.length; i++) {
    const two = w.slice(i, i + 2);
    if (two === 'th') { out.push('l'); i++; continue; }
    if (two === 'sh' || two === 'ch') { out.push('u'); i++; continue; }
    if (two === 'oo' || two === 'ew') { out.push('u'); i++; continue; }
    if (two === 'ee' || two === 'ea') { out.push('i'); i++; continue; }
    if (two === 'ou' || two === 'ow') { out.push('o'); i++; continue; }
    if (two === 'ph') { out.push('fv'); i++; continue; }
    const c = w[i];
    if ('mbp'.includes(c)) out.push('mbp');
    else if ('fv'.includes(c)) out.push('fv');
    else if (c === 'a') out.push('a');
    else if (c === 'e') out.push(i === w.length - 1 && w.length > 2 ? 'etc' : 'e');
    else if (c === 'i' || c === 'y') out.push(i === 0 && c === 'y' ? 'i' : 'a');
    else if (c === 'o') out.push('o');
    else if (c === 'u' || c === 'w' || c === 'q') out.push('u');
    else if ('ltdn'.includes(c)) out.push('l');
    else if (c === 'h') continue;
    else out.push('etc');
  }
  return out.filter((v, j) => j === 0 || v !== out[j - 1]);
}
/* a talking track from words [{ w, t0, t1 }]: one key per viseme, spread over the word */
function flatSpeech(words) {
  const keys = [];
  for (const wd of words || []) {
    const vs = _visemes(wd.w), d = Math.max(0.06, wd.t1 - wd.t0);
    vs.forEach((v, i) => keys.push({ t: wd.t0 + (i / vs.length) * d, v, stress: i === 0 }));
    keys.push({ t: wd.t1, v: 'rest', gap: true });
  }
  keys.sort((a, b) => a.t - b.t);
  return { keys, t0: keys.length ? keys[0].t : 1e9, t1: keys.length ? keys[keys.length - 1].t : -1e9 };
}
/* words for a line the narration does not say (a character's own line): even, natural timing from t0 */
function flatSay(text, t0, o = {}) {
  const per = o.perLetter || 0.062, gap = o.gap || 0.07, out = [];
  let t = t0;
  for (const w of String(text).split(/\s+/).filter(Boolean)) {
    const n = w.replace(/[^a-z]/gi, '').length, d = Math.max(0.14, n * per);
    out.push({ w, t0: t, t1: t + d }); t += d + gap + (/[,.!?;:]$/.test(w) ? 0.22 : 0);
  }
  return out;
}
function _mouthAt(track, t) {
  if (!track || !track.keys.length || t < track.t0 - 0.05 || t > track.t1 + 0.1) return null;
  const K = track.keys, ease = 0.055;                             // a mouth reaches each shape in about 55 ms
  let i = 0; while (i < K.length - 1 && K[i + 1].t <= t) i++;
  const a = K[i];
  const from = VISEME[i > 0 ? K[i - 1].v : 'rest'], to = VISEME[a.v];
  const m = {};
  const u = smooth(clamp((t - a.t) / ease));
  for (const key of Object.keys(VISEME.a)) m[key] = lerp(from[key] || 0, to[key] || 0, u);
  m.press = lerp(from.press || 0, to.press || 0, u); m.tongueUp = lerp(from.tongueUp || 0, to.tongueUp || 0, u);
  m.stress = a.stress && t - a.t < 0.18 ? 1 - (t - a.t) / 0.18 : 0;
  return m;
}

/* ---------- blinks ---------- */
function _hash(n) { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); }
function _blinkAt(t, seed, avoid) {
  let s = 0.6 + _hash(seed) * 1.5, k = 0;
  while (s < t + 1 && k < 400) {
    const d = 0.16;
    const blocked = avoid && avoid.some((q) => Math.abs(q - (s + d / 2)) < 0.12);
    if (!blocked && t >= s && t <= s + d) { const u = (t - s) / d; return u < 0.4 ? u / 0.4 : 1 - (u - 0.4) / 0.6; }
    s += 2.5 + _hash(seed * 7 + k) * 2.5; k++;
  }
  return 0;
}

/* ---------- hair styles: blobs [x, y, z, rx, ry, rz, roll, group] and a hairline [x, y, side(+front/-back)] ---------- */
const FLAT_HAIR = {
  /* short, a side part, a little lift at the front (an everyday man's cut) */
  'short-side': {
    blobs: [[0, -0.18, -0.03, 0.45, 0.39, 0.47, 0, 0], [0.04, -0.4, 0.14, 0.32, 0.16, 0.26, -0.08, 0], [-0.4, -0.1, -0.06, 0.06, 0.15, 0.28, 0, 0],
      [0.4, -0.1, -0.06, 0.06, 0.15, 0.28, 0, 0], [0, -0.02, -0.3, 0.3, 0.2, 0.16, 0, 1]],
    line: [[-0.41, 0.06, 1], [-0.4, -0.12, 1], [-0.3, -0.27, 1], [-0.14, -0.33, 1], [0.06, -0.33, 1], [0.24, -0.3, 1], [0.38, -0.17, 1], [0.41, 0.06, 1]],
    strands: [[[-0.16, -0.36], [0.05, -0.43], [0.3, -0.33]], [[-0.22, -0.3], [-0.02, -0.38], [0.2, -0.34]]],
  },
  /* short and full, combed back and to the side (an older man's cut) */
  'short-back': {
    blobs: [[0, -0.21, -0.05, 0.425, 0.33, 0.45, 0, 0], [-0.04, -0.36, 0.12, 0.3, 0.13, 0.25, 0.06, 0], [-0.405, -0.1, -0.08, 0.05, 0.13, 0.26, 0, 0],
      [0.405, -0.1, -0.08, 0.05, 0.13, 0.26, 0, 0], [0, -0.02, -0.3, 0.3, 0.2, 0.16, 0, 1]],
    line: [[-0.41, 0.05, 1], [-0.39, -0.14, 1], [-0.27, -0.29, 1], [-0.1, -0.34, 1], [0.1, -0.35, 1], [0.27, -0.3, 1], [0.39, -0.15, 1], [0.41, 0.05, 1]],
    strands: [[[-0.3, -0.3], [-0.05, -0.42], [0.25, -0.38]], [[-0.25, -0.24], [0.0, -0.33], [0.3, -0.28]], [[0.12, -0.42], [0.32, -0.33], [0.42, -0.18]]],
  },
  /* a jaw-length bob with a side part, framing the face */
  'bob': {
    blobs: [[0, -0.15, -0.03, 0.47, 0.43, 0.48, 0, 0], [-0.35, 0.18, -0.02, 0.17, 0.36, 0.3, 0.08, 1], [0.35, 0.18, -0.02, 0.17, 0.36, 0.3, -0.08, 2],
      [0, 0.12, -0.24, 0.42, 0.42, 0.24, 0, 3], [-0.13, -0.36, 0.18, 0.3, 0.16, 0.24, 0.25, 0]],
    line: [[-0.36, 0.42, 1], [-0.34, 0.1, 1], [-0.32, -0.12, 1], [-0.2, -0.25, 1], [0.0, -0.31, 1], [0.14, -0.33, 1], [0.27, -0.22, 1], [0.34, -0.04, 1], [0.35, 0.2, 1], [0.37, 0.42, 1]],
    strands: [[[0.12, -0.42], [-0.12, -0.32], [-0.3, -0.12]], [[0.14, -0.4], [0.32, -0.24], [0.38, 0.0]]],
  },
  /* full and swept back over the ears, a high forehead (the 1850s cut of Otis's portrait) */
  'swept-full': {
    blobs: [[0, -0.18, -0.05, 0.46, 0.4, 0.48, 0, 0], [-0.4, 0.0, -0.12, 0.15, 0.22, 0.3, 0.1, 1], [0.4, 0.0, -0.12, 0.15, 0.22, 0.3, -0.1, 2],
      [-0.05, -0.41, 0.0, 0.4, 0.17, 0.36, 0.05, 0], [0, 0.1, -0.18, 0.43, 0.3, 0.24, 0, 0]],
    line: [[-0.43, 0.13, 1], [-0.39, -0.08, 1], [-0.31, -0.24, 1], [-0.2, -0.36, 1], [-0.04, -0.39, 1], [0.12, -0.37, 1], [0.27, -0.32, 1], [0.36, -0.2, 1], [0.4, -0.04, 1], [0.43, 0.13, 1]],
    strands: [[[-0.28, -0.32], [-0.02, -0.46], [0.3, -0.36]], [[-0.36, -0.12], [-0.42, 0.05], [-0.38, 0.16]], [[0.36, -0.12], [0.42, 0.05], [0.38, 0.16]]],
  },
  /* close-cropped */
  'buzz': {
    blobs: [[0, -0.15, -0.03, 0.43, 0.4, 0.45, 0, 0]],
    line: [[-0.4, 0.02, 1], [-0.36, -0.18, 1], [-0.2, -0.3, 1], [0, -0.33, 1], [0.2, -0.3, 1], [0.36, -0.18, 1], [0.4, 0.02, 1]],
    strands: [],
  },
  /* long, past the shoulders, a centre part */
  'long': {
    blobs: [[0, -0.15, -0.03, 0.47, 0.43, 0.48, 0, 0], [-0.36, 0.35, -0.08, 0.17, 0.55, 0.3, 0.05, 1], [0.36, 0.35, -0.08, 0.17, 0.55, 0.3, -0.05, 2],
      [0, 0.4, -0.26, 0.42, 0.6, 0.22, 0, 3]],
    line: [[-0.36, 0.7, 1], [-0.34, 0.1, 1], [-0.3, -0.16, 1], [-0.14, -0.29, 1], [0.0, -0.33, 1], [0.14, -0.29, 1], [0.3, -0.16, 1], [0.34, 0.1, 1], [0.36, 0.7, 1]],
    strands: [[[0, -0.42], [-0.2, -0.3], [-0.33, -0.05]], [[0, -0.42], [0.2, -0.3], [0.33, -0.05]]],
  },
};
/* beards: blobs, the beard line (its top edge across the cheeks) and a moustache */
const FLAT_BEARD = {
  /* long and full, wide at the jaw, a rounded point on the chest, the moustache into it (Otis) */
  'full-long': {
    blobs: [[-0.3, 0.22, 0.08, 0.11, 0.12, 0.2, 0, 0], [0.3, 0.22, 0.08, 0.11, 0.12, 0.2, 0, 0], [0, 0.36, 0.2, 0.34, 0.2, 0.26, 0, 0],
      [0, 0.62, 0.2, 0.3, 0.3, 0.2, 0, 0], [0, 0.9, 0.18, 0.16, 0.12, 0.12, 0, 0]],
    line: [[-0.44, 0.08], [-0.41, 0.19], [-0.34, 0.25], [-0.22, 0.29], [-0.1, 0.3], [0.1, 0.3], [0.22, 0.29], [0.34, 0.25], [0.41, 0.19], [0.44, 0.08]],
    stache: [[-0.085, 0.262, 0.105, 0.036, -0.25], [0.085, 0.262, 0.105, 0.036, 0.25], [0, 0.25, 0.045, 0.026, 0]],
    strands: [[[-0.2, 0.35], [-0.16, 0.6], [-0.06, 0.88]], [[0.2, 0.35], [0.16, 0.6], [0.06, 0.88]], [[0, 0.42], [0.01, 0.66], [0, 0.9]]],
  },
  'short': {
    blobs: [[-0.3, 0.14, 0.08, 0.13, 0.15, 0.2, 0, 0], [0.3, 0.14, 0.08, 0.13, 0.15, 0.2, 0, 0], [0, 0.33, 0.2, 0.33, 0.2, 0.26, 0, 0]],
    line: [[-0.44, 0.0], [-0.33, 0.1], [-0.2, 0.18], [-0.07, 0.235], [0.07, 0.235], [0.2, 0.18], [0.33, 0.1], [0.44, 0.0]],
    stache: [[-0.08, 0.27, 0.11, 0.04, -0.3], [0.08, 0.27, 0.11, 0.04, 0.3]],
    strands: [],
  },
};

/* a curve on the face (points [x, y] left to right), seen through yaw: only the part that faces the camera,
   and whether each end was cut off at the far edge */
function _faceLine(hb, pts, yaw, pitch, lift) {
  const out = []; let cut0 = false, cut1 = false;
  pts.forEach((p, i) => {
    const z = _surfZ(hb, p[0], p[1]);
    if (Math.cos(Math.atan2(p[0], Math.max(z, 0.02)) + yaw) < 0.04) { if (!out.length) cut0 = true; else cut1 = true; return; }
    if (cut1) return;
    out.push(_rot([p[0], p[1], z + lift], yaw, pitch));
    void i;
  });
  return { pts: out, cut0, cut1 };
}

/* the head: skull, jaw and chin; face sizes by build */
function _headBlobs(sp) {
  const f = sp.build === 'f', jw = (sp.head && sp.head.jaw) || (f ? 0.86 : 1), cw = (sp.head && sp.head.width) || 1;
  return [[0, -0.07, 0, 0.4 * cw, 0.45, 0.42], [0, 0.13, 0.05, 0.345 * jw * cw, 0.3, 0.34], [0, 0.35, 0.15, (f ? 0.15 : 0.175) * cw, 0.14, 0.17]];
}
function _surfZ(hb, x, y) {
  let z = 0;
  for (const b of hb) { const u = 1 - ((x - b[0]) / b[3]) ** 2 - ((y - b[1]) / b[4]) ** 2; if (u > 0) z = Math.max(z, b[2] + b[5] * Math.sqrt(u)); }
  return z;
}

/* ---------- the figure ---------- */
async function flatPerson(name) {
  const r = await fetch(`project/people/flat/${name}.json`);
  if (!r.ok) throw new Error(`flat person '${name}': people/flat/${name}.json not found`);
  return new FlatFigure(await r.json(), name);
}

class FlatFigure {
  constructor(spec, name) {
    this.sp = spec; this.name = name;
    this.H = spec.height || 1.72;
    this.seed = [...name].reduce((a, c) => a + c.charCodeAt(0), 0);
    this.hb = _headBlobs(spec);
    this.hair = typeof spec.hair.style === 'string' ? Object.assign({}, FLAT_HAIR[spec.hair.style], spec.hair) : spec.hair;
    this.beard = spec.beard ? Object.assign({}, FLAT_BEARD[spec.beard.style], spec.beard) : null;
    this.track = null;
  }
  /* the narration's words this person says (or flatSay's): the mouth follows them */
  say(words) { this.track = flatSpeech(words); return this; }
  /* where on the figure (metres, origin at the feet) a named point is, for framing a shot */
  height(name) {
    const H = this.H, hh = (this.sp.headScale || 0.165) * H;
    return { top: H, head: H - hh * 0.55, eyes: H - hh * 0.5, chin: H - hh, chest: 0.72 * H, hips: 0.47 * H, feet: 0 }[name];
  }

  /* where the hands are (figure metres, y down) in a pose and turn: { 'hand.l': [x, y], 'hand.r': [x, y] } */
  locate(o) {
    if (!_flatScratch) { _flatScratch = document.createElement('canvas'); _flatScratch.width = _flatScratch.height = 4; }
    this.draw(_flatScratch.getContext('2d'), Object.assign({ at: [0, 0], s: 1 }, o));
    return Object.assign({}, this._pts);
  }

  /* o: { at, ref, s, t, turn, pose, light, still } */
  draw(ctx, o) {
    const sp = this.sp, H = this.H, t = o.t || 0;
    const pose = o.pose || sp.pose || {};
    ctx.save();
    ctx.translate(o.at[0], o.at[1]); ctx.scale(o.s, o.s); ctx.translate(-(o.ref ? o.ref[0] : 0), -(o.ref ? o.ref[1] : 0));
    const Ld = o.light || [-0.8, -0.6];                              // the key light's side: up and to the left
    const L = (k) => [Ld[0] * k, Ld[1] * k];                         // the lit copy moves toward the light
    const rig = this._rig(pose, o.turn || 0);
    const st = { t, pose, L, rig, o };
    /* turned to screen right (near > 0) the figure shows its right side, the 'l' arm: the far side is drawn
       first. A far arm with front: true (a hand reaching across the body) is drawn in front all the same */
    const ord = rig.near > 0 ? ['r', 'l'] : ['l', 'r'];
    const arms = pose.arms || {}, farFront = !!(arms[ord[0]] && arms[ord[0]].front);
    this._pts = {};
    if (!farFront) this._arm(ctx, st, ord[0], true);
    this._legs(ctx, st);
    this._torso(ctx, st);
    this._head(ctx, st);
    this._arm(ctx, st, ord[1], false);
    if (farFront) this._arm(ctx, st, ord[0], true);                 // across the body, in front of everything
    ctx.restore();
  }

  /* the skeleton in figure metres */
  _rig(pose, turn) {
    const sp = this.sp, H = this.H, f = sp.build === 'f';
    const yb = clamp(turn + _rad(pose.turn) / (Math.PI / 2), -1, 1) * Math.PI / 2;  // body yaw
    const c = Math.cos(yb), s = Math.sin(yb), wf = Math.hypot(c, 0.62 * s);
    const hs = pose.shift || 0, lean = pose.lean || 0;
    const hipY = -0.47 * H, sY = -0.795 * H + (pose.slump || 0) * H;
    const sw = (sp.shoulders || (f ? 0.1 : 0.114)) * H, hw = (sp.hips || (f ? 0.098 : 0.088)) * H;
    const hipC = [hs, hipY], sC = [hs * 0.25 + lean * H, sY];
    const ht = _rad(pose.tilt), stl = _rad(pose.stilt != null ? pose.stilt : -(pose.tilt || 0) * 0.6);
    const so = sw * (c + (wf - c) * 0.5);                             // turned, the shoulders ride out with the torso's widening outline
    const sh = { l: [sC[0] - so, sY - Math.sin(stl) * sw], r: [sC[0] + so, sY + Math.sin(stl) * sw] };
    const hp = { l: [hipC[0] - hw * 0.55 * c, hipY - Math.sin(ht) * hw * 0.5], r: [hipC[0] + hw * 0.55 * c, hipY + Math.sin(ht) * hw * 0.5] };
    const hh = (sp.headScale || 0.165) * H;
    const neckTop = [sC[0] + (pose.head && pose.head.lean || 0) * H, sY - 0.027 * H];
    const hy = clamp(yb / (Math.PI / 2) + _rad(pose.head && pose.head.turn) / (Math.PI / 2), -1, 1) * Math.PI / 2;
    return { yb, c, s, wf, sw, hw, hipC, sC, sh, hp, hh, neckTop, headYaw: hy, near: s >= 0 ? 1 : -1, f, H };
  }

  _legs(ctx, st) {
    const { rig, pose } = st, H = this.H, sp = this.sp, out = sp.outfit || {};
    const bot = out.bottom || { type: 'trousers', color: '#3b3f48' }, shoe = out.shoes || { color: '#3a2c24' };
    const legs = pose.legs || {}, rT = 0.062 * H, rK = 0.044 * H, rA = 0.034 * H;
    const knee = (hip, foot, side) => {
      const L1 = 0.215 * H, L2 = 0.215 * H, dx = foot[0] - hip[0], dy = foot[1] - hip[1], d = Math.hypot(dx, dy);
      if (d >= L1 + L2 - 1e-4) return [hip[0] + dx * L1 / d, hip[1] + dy * L1 / d];
      const a = (L1 * L1 + d * d - L2 * L2) / (2 * d), h = Math.sqrt(Math.max(0, L1 * L1 - a * a));
      const mx = hip[0] + dx * a / d, my = hip[1] + dy * a / d, nx = -dy / d, ny = dx / d;
      const bend = side * (1 - Math.abs(rig.s)) * 0.35 + rig.near * Math.abs(rig.s);  // knees bend out a little, or forward in profile
      const k = Math.abs(bend) * (nx * bend >= 0 ? 1 : -1);
      return [mx + nx * h * k, my + ny * h * k];
    };
    const J = {};
    for (const side of ['l', 'r']) {
      const sg = side === 'l' ? -1 : 1, lg = legs[side] || {};
      const fx = (lg.x != null ? lg.x : sg * 0.075) * H * Math.max(0.35, rig.c) + (lg.fwd || 0) * H * rig.s * rig.near;
      const foot = [fx, -0.045 * H - (lg.lift || 0) * H];
      J[side] = { hip: rig.hp[side], knee: knee(rig.hp[side], foot, sg), foot, sg, lg };
    }
    const L = st.L(0.012 * H);
    const order = rig.near > 0 ? ['r', 'l'] : ['l', 'r'];
    /* the seat: joins the legs under the top's hem */
    const seat = () => _cap(ctx, rig.hp.l[0], rig.hp.l[1] - 0.035 * H, rig.hp.r[0], rig.hp.r[1] - 0.035 * H, 0.05 * H, 0.05 * H);
    _cel(ctx, seat, bot.color, L);
    for (const side of order) {
      const j = J[side];
      const leg = () => { _cap(ctx, j.hip[0], j.hip[1], j.knee[0], j.knee[1], rT, rK); _cap(ctx, j.knee[0], j.knee[1], j.foot[0], j.foot[1] - 0.01 * H, rK, rA); };
      _cel(ctx, leg, bot.color, L);
      if (bot.type === 'jeans') {                                    // a rolled hem and a seam
        ctx.beginPath(); _cap(ctx, j.foot[0] - 0.036 * H, j.foot[1] - 0.04 * H, j.foot[0] + 0.036 * H, j.foot[1] - 0.04 * H, 0.012 * H, 0.012 * H);
        ctx.fillStyle = _flt(bot.color, 0.14); ctx.fill();
      }
      this._shoe(ctx, st, j, shoe);
    }
  }
  _shoe(ctx, st, j, shoe) {
    const { rig } = st, H = this.H;
    const yaw = rig.yb + (j.lg.splay != null ? j.lg.splay : 0.22) * j.sg;   // toes turned out a little
    const len = 0.13 * H, w = 0.046 * H, ht = 0.034 * H, cy = Math.abs(Math.cos(yaw));
    const fx = Math.sin(yaw) * len, x = j.foot[0];
    const toe = [x + fx * 0.55, -ht * 0.62], heel = [x - fx * 0.3, -ht * 0.72];
    const p = () => {
      _ell(ctx, toe[0], toe[1], Math.max(w * cy, ht * 0.85), ht * 0.64);
      _ell(ctx, heel[0], heel[1], Math.max(w * 0.85 * cy, ht * 0.72), ht * 0.74);
      if (Math.abs(fx) > 0.01 * H) _cap(ctx, heel[0], heel[1], toe[0], toe[1], ht * 0.72, ht * 0.62);
    };
    _cel(ctx, p, shoe.color, st.L(0.008 * H));
    if (shoe.sole) {
      ctx.save(); ctx.beginPath(); p(); ctx.clip();
      ctx.fillStyle = shoe.sole; ctx.fillRect(x - len, -ht * 0.22, len * 2, ht);
      ctx.restore();
    }
  }

  _torso(ctx, st) {
    const { rig, pose } = st, H = this.H, sp = this.sp, out = sp.outfit || {};
    const top = out.top || { type: 'tee', color: '#7a8aa0' };
    const { sC, hipC, wf, sw, hw, f } = rig, yS = sC[1];
    const cx = sC[0], fx = rig.s * sw * 0.42;                        // the front of the chest, turned
    const wc = sw * 0.93 * wf, ww = (f ? 0.088 : 0.098) * H * wf, hemW = (f ? 0.104 : 0.1) * H * wf;
    const coat = top.type === 'coat', hemY = coat ? -0.29 * H : hipC[1] + (top.type === 'sweater' ? 0.045 : 0.035) * H;
    const sx = (y) => lerp(sC[0], hipC[0], clamp((y - yS) / (hipC[1] - yS)));
    /* the neck, under the collar */
    const skin = sp.skin;
    const nk = rig.neckTop, nr = (f ? 0.026 : 0.031) * H;
    _cel(ctx, () => _cap(ctx, nk[0] + fx * 0.15, nk[1] - 0.03 * H, sC[0] + fx * 0.1, yS + 0.01 * H, nr, nr * 1.08), skin, st.L(0.006 * H));
    ctx.beginPath(); _ell(ctx, nk[0] + fx * 0.18, nk[1] - 0.005 * H, nr * 1.05, 0.022 * H); ctx.fillStyle = _fsh(skin, 0.2); ctx.fill();  // the chin's shadow on the neck
    const P = [];
    const yW = -0.55 * H, yA = yS + 0.09 * H;
    const flare = coat ? 1.32 : 1;
    P.push([cx - 0.04 * H * wf + fx * 0.3, yS - 0.012 * H], [cx - wc * 0.74, yS + 0.006 * H], [cx - wc * 1.0, yS + 0.042 * H], [sx(yA) - wc * 0.93, yA],
      [sx(yW) - ww, yW], [sx(hemY) - hemW * flare, hemY, 1], [sx(hemY) + hemW * flare, hemY, 1], [sx(yW) + ww, yW], [sx(yA) + wc * 0.93, yA],
      [cx + wc * 1.0, yS + 0.042 * H], [cx + wc * 0.74, yS + 0.006 * H], [cx + 0.04 * H * wf + fx * 0.3, yS - 0.012 * H], [cx + fx * 0.32, yS + 0.012 * H]);
    if (f && !coat) { P.splice(4, 0, [sx(yA + 0.05 * H) - wc * 0.9, yA + 0.05 * H]); P.splice(P.length - 4, 0, [sx(yA + 0.05 * H) + wc * 0.9, yA + 0.05 * H]); }
    const body = () => _spl(ctx, P, true);
    _cel(ctx, body, top.color, st.L(0.018 * H));
    const hemC = _fsh(top.color, 0.16);
    if (top.type === 'sweater') {                                   // ribbed hem and collar
      ctx.save(); ctx.beginPath(); body(); ctx.clip();
      ctx.fillStyle = hemC; ctx.fillRect(-1, hemY - 0.028 * H, 2, 0.06 * H);
      ctx.restore();
    }
    /* the neckline */
    const ny = yS - 0.006 * H, nx = cx + fx * 0.32;
    if (top.type === 'tee' || top.type === 'sweater') {
      ctx.beginPath(); ctx.ellipse(nx, ny, 0.046 * H * wf, 0.024 * H, 0, 0, Math.PI); ctx.lineWidth = (top.type === 'sweater' ? 0.012 : 0.008) * H; ctx.strokeStyle = hemC; ctx.stroke();
    }
    if (top.collar) {                                               // a shirt collar over a sweater (two points)
      const cc = top.collar;
      for (const sg of [-1, 1]) {
        ctx.beginPath(); _poly(ctx, [[nx + sg * 0.003 * H, ny + 0.028 * H], [nx + sg * 0.042 * H * wf, ny + 0.004 * H], [nx + sg * 0.036 * H * wf, ny - 0.016 * H], [nx + sg * 0.004 * H, ny - 0.004 * H]]);
        ctx.fillStyle = cc; ctx.fill();
      }
    }
    if (coat) this._coatFront(ctx, st, { cx, fx, yS, hemY, wf, nx, ny, body });
    void pose; void hw;
  }
  _coatFront(ctx, st, g) {
    const H = this.H, top = this.sp.outfit.top, shirt = top.shirt || '#f1ede6';
    const { nx, ny, yS, wf, hemY } = g, vY = yS + 0.15 * H, sg2 = (v) => v * wf;
    /* the shirt front in the coat's V, a soft cravat at the throat */
    ctx.beginPath(); _poly(ctx, [[nx - sg2(0.055 * H), ny - 0.004 * H], [nx + sg2(0.055 * H), ny - 0.004 * H], [nx + sg2(0.006 * H), vY]]);
    ctx.fillStyle = shirt; ctx.fill();
    const lap = _flt(top.color, 0.1);
    const rs = st.rig.s;
    for (const sg of [-1, 1]) {                                     // the lapels: wide, rolled, a notch at the collar; the far one narrows as he turns
      const k = sg === Math.sign(rs) ? 1 - Math.abs(rs) * 0.9 : 1, q = (v) => sg * sg2(v) * k;
      if (k < 0.15) continue;
      ctx.beginPath(); _spl(ctx, [[nx + q(0.05 * H), ny - 0.014 * H, 1], [nx + q(0.085 * H), ny + 0.02 * H, 1], [nx + q(0.072 * H), ny + 0.045 * H, 1],
        [nx + q(0.04 * H), vY - 0.04 * H], [nx + q(0.004 * H), vY + 0.006 * H, 1], [nx + q(0.03 * H), ny + 0.04 * H]], true);
      ctx.fillStyle = lap; ctx.fill();
    }
    const cr = top.cravat || shirt;
    ctx.beginPath(); _ell(ctx, nx - sg2(0.018 * H), ny + 0.006 * H, sg2(0.02 * H), 0.012 * H, -0.2); _ell(ctx, nx + sg2(0.018 * H), ny + 0.006 * H, sg2(0.02 * H), 0.012 * H, 0.2);
    _ell(ctx, nx, ny + 0.006 * H, 0.009 * H, 0.009 * H); ctx.fillStyle = cr; ctx.fill();
    ctx.beginPath(); _ell(ctx, nx, ny + 0.007 * H, 0.006 * H, 0.006 * H); ctx.fillStyle = _fsh(cr, 0.15); ctx.fill();
    /* the coat's front edge down to the hem, two buttons */
    const dk = _fsh(top.color, 0.35);
    ctx.save(); ctx.beginPath(); g.body(); ctx.clip();
    ctx.beginPath(); ctx.moveTo(nx + sg2(0.004 * H), vY); ctx.quadraticCurveTo(nx + sg2(0.01 * H), (vY + hemY) / 2, nx + sg2(0.03 * H), hemY + 0.01 * H);
    ctx.lineWidth = 0.006 * H; ctx.strokeStyle = dk; ctx.stroke();
    ctx.restore();
    for (const k of [0, 1]) { ctx.beginPath(); _ell(ctx, nx - sg2(0.016 * H), vY + (0.035 + k * 0.07) * H, 0.007 * H, 0.007 * H); ctx.fillStyle = dk; ctx.fill(); }
  }

  /* arms, hands and what they hold */
  _arm(ctx, st, side, far) {
    const { rig, pose } = st, H = this.H, sp = this.sp, out = sp.outfit || {};
    const top = out.top || { type: 'tee', color: '#7a8aa0' }, skin = sp.skin;
    const ap = (pose.arms || {})[side] || {}, sg = side === 'l' ? -1 : 1;
    const a = _rad(ap.a != null ? ap.a : 6), e = _rad(ap.e != null ? ap.e : 12);
    const sh = [rig.sh[side][0] - sg * 0.026 * H * rig.c * rig.c, rig.sh[side][1] + 0.042 * H];   // inside the shoulder line facing us, so no ball shows
    const L1 = 0.146 * H, L2 = 0.14 * H;
    const d1 = [sg * Math.sin(a), Math.cos(a)], a2 = a - e, d2 = [sg * Math.sin(a2), Math.cos(a2)];
    const el = [sh[0] + d1[0] * L1, sh[1] + d1[1] * L1], wr = [el[0] + d2[0] * L2, el[1] + d2[1] * L2];
    const rU = (rig.f ? 0.03 : 0.035) * H, rE = (rig.f ? 0.024 : 0.028) * H, rW = (rig.f ? 0.019 : 0.022) * H;
    const L = st.L(0.008 * H);
    const sleeveLong = top.type !== 'tee';
    const hand = ap.hand || 'relax';
    const tone = far ? 0.08 : 0;                                   // the far arm a touch darker, behind the body
    const dim = (c) => (tone ? _fsh(c, tone) : c);
    if (hand === 'pocket') {                                       // a hand in the pocket: the forearm ends at the hip
      wr[0] = rig.hp[side][0] + sg * 0.03 * H; wr[1] = rig.hipC[1] + 0.035 * H;
      el[0] = (sh[0] + wr[0]) / 2 + sg * 0.05 * H; el[1] = (sh[1] + wr[1]) / 2;
    }
    const hd = Math.atan2(wr[1] - el[1], wr[0] - el[0]) + _rad(ap.w) * sg;
    const handAt = [wr[0] + Math.cos(hd) * 0.012 * H, wr[1] + Math.sin(hd) * 0.012 * H];
    const prop = hand === 'cup' || hand === 'hat';
    this._pts['hand.' + side] = [handAt[0] + Math.cos(hd) * 0.03 * H, handAt[1] + Math.sin(hd) * 0.03 * H];   // the hand's middle, figure metres
    /* a prop and the palm behind it go first, the fingers round it last */
    if (prop) this._prop(ctx, st, hand, handAt, hd, sg, 'back');
    if (!sleeveLong) _cel(ctx, () => { _cap(ctx, sh[0], sh[1], el[0], el[1], rU * 0.92, rE); _cap(ctx, el[0], el[1], wr[0], wr[1], rE, rW); }, dim(skin), L);
    const sleeveEnd = sleeveLong ? wr : [sh[0] + d1[0] * L1 * 0.5, sh[1] + d1[1] * L1 * 0.5];
    const sc = dim(top.color);
    _cel(ctx, () => {
      if (sleeveLong) { _cap(ctx, sh[0], sh[1], el[0], el[1], rU * 1.06, rE * 1.15); _cap(ctx, el[0], el[1], sleeveEnd[0], sleeveEnd[1], rE * 1.15, rW * 1.22); }
      else _cap(ctx, sh[0], sh[1] - 0.002 * H, sleeveEnd[0], sleeveEnd[1], rU * 1.04, rU * 1.06);
    }, sc, L);
    if (sleeveLong && top.type === 'coat' && top.cuff !== false && hand !== 'pocket') {   // the shirt cuff: a thin band past the coat sleeve
      const ux = Math.cos(hd), uy = Math.sin(hd);
      ctx.beginPath(); _cap(ctx, wr[0] - ux * 0.004 * H, wr[1] - uy * 0.004 * H, wr[0] + ux * 0.008 * H, wr[1] + uy * 0.008 * H, rW * 0.98, rW * 0.94);
      ctx.fillStyle = dim(top.shirt || '#f1ede6'); ctx.fill();
    }
    if (hand !== 'pocket') this._hand(ctx, st, hand, handAt, hd, sg, dim(skin), ap);
    if (prop) this._prop(ctx, st, hand, handAt, hd, sg, 'front');
  }
  _hand(ctx, st, kind, at, dir, sg, skin, ap) {
    const H = this.H, hs = (this.sp.build === 'f' ? 0.056 : 0.062) * H;
    const L = st.L(0.005 * H);
    ctx.save(); ctx.translate(at[0], at[1]); ctx.rotate(dir - Math.PI / 2);   // local +y runs out along the hand
    const th = (ap.thumb != null ? ap.thumb : 1) * sg;               // the thumb toward the body when the arm hangs
    if (kind === 'open') {
      const fan = _rad(ap.fan != null ? ap.fan : 70);
      _cel(ctx, () => {
        _ell(ctx, 0, hs * 0.4, hs * 0.4, hs * 0.42);
        for (let i = 0; i < 4; i++) {
          const k = (i - 1.5) / 1.5, an = k * fan * 0.25, len = hs * (0.52 - Math.abs(k) * 0.08) * (i === 3 ? 0.82 : 1);
          const bx = -th * k * hs * 0.24, by = hs * 0.72;
          _cap(ctx, bx, by, bx + Math.sin(-an * th) * len - th * k * hs * 0.05, by + Math.cos(an) * len, hs * 0.1, hs * 0.085);
        }
        _cap(ctx, th * hs * 0.28, hs * 0.32, th * hs * 0.62, hs * 0.56, hs * 0.12, hs * 0.1);
      }, skin, L);
      ctx.beginPath(); _ell(ctx, 0, hs * 0.48, hs * 0.22, hs * 0.2); ctx.fillStyle = _flt(skin, 0.08); ctx.fill();   // the lighter palm
    } else if (kind === 'point') {
      _cel(ctx, () => { _ell(ctx, 0, hs * 0.42, hs * 0.38, hs * 0.4); _cap(ctx, -th * hs * 0.12, hs * 0.6, -th * hs * 0.1, hs * 1.25, hs * 0.1, hs * 0.085); _cap(ctx, th * hs * 0.26, hs * 0.3, th * hs * 0.34, hs * 0.66, hs * 0.12, hs * 0.1); }, skin, L);
    } else if (kind === 'fist' || kind === 'cup' || kind === 'hat') {
      _cel(ctx, () => { _ell(ctx, 0, hs * 0.45, hs * 0.4, hs * 0.42); }, skin, L);
    } else {                                                         // relaxed: a mitten, the fingers together, the thumb along
      _cel(ctx, () => {
        _ell(ctx, 0, hs * 0.42, hs * 0.37, hs * 0.42);
        _cap(ctx, 0, hs * 0.62, -th * hs * 0.04, hs * 0.92, hs * 0.31, hs * 0.22);
        _cap(ctx, th * hs * 0.27, hs * 0.3, th * hs * 0.36, hs * 0.7, hs * 0.11, hs * 0.095);
      }, skin, L);
      ctx.beginPath(); ctx.moveTo(-th * hs * 0.05, hs * 0.72); ctx.quadraticCurveTo(-th * hs * 0.02, hs * 0.85, -th * hs * 0.06, hs * 1.0);
      ctx.lineWidth = hs * 0.035; ctx.lineCap = 'round'; ctx.strokeStyle = _fsh(skin, 0.22); ctx.stroke();
    }
    ctx.restore();
  }
  /* what a hand holds. 'back': the prop and the palm behind it; 'front': the fingers round it */
  _prop(ctx, st, kind, at, dir, sg, layer) {
    const H = this.H, hs = (this.sp.build === 'f' ? 0.056 : 0.062) * H, skin = this.sp.skin, L = st.L(0.005 * H);
    const pr = (this.sp.props || {})[kind] || {};
    if (kind === 'cup') {
      const r0 = 0.04 * H * 0.6, r1 = 0.052 * H * 0.6, hh = 0.15 * H * 0.6;   // a 12 oz paper cup, a little big for the screen
      const toward = -sg;                                          // the cup sits on the body's side of the hand
      const cx = at[0] + toward * r1 * 0.55, cy = at[1] - hh * 0.05;
      if (layer === 'back') {
        const paper = pr.color || '#ece6dc', sleeve = pr.sleeve || '#9a6a45', lid = pr.lid || '#f4f1ec';
        const body = () => _poly(ctx, [[cx - r1, cy - hh / 2], [cx + r1, cy - hh / 2], [cx + r0, cy + hh / 2], [cx - r0, cy + hh / 2]]);
        _cel(ctx, body, paper, L);
        ctx.save(); ctx.beginPath(); body(); ctx.clip();
        ctx.fillStyle = sleeve; ctx.fillRect(cx - r1 * 1.2, cy - hh * 0.12, r1 * 2.4, hh * 0.42);
        ctx.fillStyle = _fsh(sleeve, 0.2); ctx.fillRect(cx + r1 * 0.45, cy - hh * 0.12, r1, hh * 0.42);
        ctx.restore();
        ctx.beginPath(); _cap(ctx, cx - r1 * 1.08, cy - hh / 2 - 0.004 * H, cx + r1 * 1.08, cy - hh / 2 - 0.004 * H, 0.0075 * H, 0.0075 * H); ctx.fillStyle = lid; ctx.fill();
        ctx.beginPath(); _ell(ctx, cx - r1 * 0.05, cy - hh / 2 - 0.013 * H, r1 * 0.82, 0.009 * H); ctx.fillStyle = _fsh(lid, 0.08); ctx.fill();
      } else {
        /* the fingers round the sleeve, the thumb up the near side */
        _cel(ctx, () => {
          for (let i = 0; i < 4; i++) {
            const y = cy - hh * 0.06 + i * hs * 0.2, x0 = at[0] - toward * hs * 0.1, x1 = cx + toward * r1 * (0.35 - i * 0.07);
            _cap(ctx, x0, y, x1, y + hs * 0.02, hs * 0.11, hs * 0.095);
          }
        }, skin, L);
      }
      return;
    }
    if (kind === 'hat') {
      /* a stovepipe top hat held by its brim, crown up (pr.tip tilts it); the fist sits at the brim's edge */
      const felt = pr.color || '#25262c', band = pr.band || '#141418';
      const toward = Math.sin(dir) < 0 ? -sg : sg;                  // hanging, the hat is outside the hand; raised, it is over the head's side
      const bw = 0.068 * H, ch = 0.105 * H, cwB = 0.081 * H, cwT = 0.087 * H;
      const hc = [at[0] + Math.cos(dir) * hs * 0.45, at[1] + Math.sin(dir) * hs * 0.45];
      ctx.save(); ctx.translate(hc[0], hc[1]); ctx.rotate(_rad(pr.tip || 0) * toward);
      if (layer === 'back') {
        ctx.translate(toward * bw * 0.78, 0);
        _cel(ctx, () => _poly(ctx, [[-cwB / 2, 0], [cwB / 2, 0], [cwT / 2, -ch], [-cwT / 2, -ch]]), felt, L);
        ctx.beginPath(); _ell(ctx, 0, -ch, cwT / 2, 0.011 * H); ctx.fillStyle = _flt(felt, 0.08); ctx.fill();
        ctx.beginPath(); _poly(ctx, [[-cwB / 2, -0.004 * H], [cwB / 2, -0.004 * H], [cwB / 2 * 1.01, -0.026 * H], [-cwB / 2 * 1.01, -0.026 * H]]); ctx.fillStyle = band; ctx.fill();
        _cel(ctx, () => { _ell(ctx, 0, 0.002 * H, bw, 0.016 * H); }, _flt(felt, 0.04), L);
      } else {
        /* the fingers over the brim, the thumb under it */
        _cel(ctx, () => {
          _cap(ctx, -toward * hs * 0.12, -hs * 0.16, toward * hs * 0.34, -hs * 0.05, hs * 0.13, hs * 0.11);
          _cap(ctx, -toward * hs * 0.1, hs * 0.02, toward * hs * 0.3, hs * 0.1, hs * 0.12, hs * 0.1);
        }, skin, L);
      }
      ctx.restore();
    }
  }

  /* ---------- the head ---------- */
  _head(ctx, st) {
    const { rig, pose, t, o } = st, sp = this.sp, H = this.H, hh = rig.hh;
    const hp = pose.head || {};
    const roll = _rad(hp.roll), pitch = _rad(hp.pitch);
    const yaw = rig.headYaw;
    /* the head pivots at the top of the neck */
    const nk = rig.neckTop;
    ctx.save();
    ctx.translate(nk[0], nk[1]); ctx.rotate(roll); ctx.translate(0, -0.37 * hh); ctx.scale(hh, hh);
    const Lw = st.L(0.012 * H);
    const cr = Math.cos(-roll), sr = Math.sin(-roll);
    const Lh = (k) => [(Lw[0] * cr - Lw[1] * sr) / hh * k, (Lw[0] * sr + Lw[1] * cr) / hh * k];
    const skin = sp.skin, hair = this.hair, hc = sp.hair.color;
    const P = (p) => _rot(p, yaw, pitch);
    const face = () => _poly(ctx, _hull(this.hb.flatMap((b) => _blobPts(_blob(b, yaw, pitch), 40))));

    /* the hair's mass, behind the head */
    _cel(ctx, () => _massPath(ctx, hair.blobs, yaw, pitch), _fsh(hc, 0.1), Lh(1.4), _fsh(hc, 0.32));
    /* ears: at the edge they are behind the head; turned toward the camera they are on it */
    const ear = (sg, front) => {
      if (sp.ears === false) return;
      const q = P([sg * 0.405, 0.06, -0.03]), c = Math.cos(sg * Math.PI / 2 + yaw);   // c > 0: the ear faces the camera
      if (front ? c < 0.2 : c >= 0.2) return;
      const rx = front ? 0.04 + 0.035 * c : 0.075, ry = 0.105;
      _cel(ctx, () => _ell(ctx, q[0], q[1], rx, ry), skin, Lh(0.7));
      ctx.beginPath(); _ell(ctx, q[0] - sg * (front ? 0.004 : 0.012), q[1] + 0.005, rx * 0.45, ry * 0.55); ctx.fillStyle = _fsh(skin, 0.18); ctx.fill();
    };
    if (!hair.overEars) { ear(-1, false); ear(1, false); }          // hair over the ears hides the far one too
    _cel(ctx, face, skin, Lh(0.55));                                // a thin shade crescent: a wide one reads as a slab on the jaw

    /* the face, clipped to the head */
    ctx.save(); ctx.beginPath(); face(); ctx.clip();
    if (hair.overEars) { ear(-1, true); ear(1, true); }
    const zAt = (x, y) => _surfZ(this.hb, x, y);
    const fs = (x, y) => { const z = zAt(x, y); return Math.cos(Math.atan2(x, Math.max(z, 1e-3)) + yaw); };
    const anchor = (x, y, dz = 0) => P([x, y, zAt(x, y) + dz]);
    /* cheeks */
    const bl = sp.blush != null ? sp.blush : 0.35;
    for (const sg of [-1, 1]) {
      const v = fs(sg * 0.24, 0.17); if (v < 0.15) continue;
      const q = anchor(sg * 0.24, 0.17);
      ctx.beginPath(); _ell(ctx, q[0], q[1], 0.075 * v, 0.045); ctx.fillStyle = FLATK.blush; ctx.globalAlpha = 0.22 * bl; ctx.fill(); ctx.globalAlpha = 1;
    }
    /* expression */
    const ex = Object.assign({ smile: 0.15, brow: 0, squint: 0 }, sp.expression || {}, pose.face || {});
    const m = _mouthAt(this.track, t);
    const talking = !!m;
    let blink = o.blink != null ? o.blink : _blinkAt(t, this.seed, o.still ? [t] : null);
    if (o.still) blink = 0;
    const smile = ex.smile;
    /* age lines, kept few: a smile crease from the nose to the mouth's corner, two at the eye's corner */
    const lines = sp.lines || 0;
    if (lines > 0) {
      ctx.lineCap = 'round'; ctx.strokeStyle = _fsh(skin, 0.22); ctx.lineWidth = 0.011;
      for (const sg of [-1, 1]) {
        if (fs(sg * 0.15, 0.25) < 0.25) continue;
        const a = anchor(sg * 0.11, 0.19), b = anchor(sg * (0.165 + smile * 0.02), 0.26), c = anchor(sg * (0.15 + smile * 0.03), 0.33);
        ctx.globalAlpha = 0.5 * lines * (0.6 + smile * 0.6); ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.quadraticCurveTo(b[0], b[1], c[0], c[1]); ctx.stroke();
        if (fs(sg * 0.3, 0.03) > 0.2) {
          for (const k of [0, 1]) { const p0 = anchor(sg * 0.285, 0.035 + k * 0.035), p1 = anchor(sg * 0.33, 0.02 + k * 0.05); ctx.beginPath(); ctx.moveTo(p0[0], p0[1]); ctx.lineTo(p1[0], p1[1]); ctx.stroke(); }
        }
        ctx.globalAlpha = 1;
      }
    }
    /* eyes */
    const E = sp.eyes || {}, es = (E.size || 1) * 1.1, ey = E.y != null ? E.y : 0.055, ex0 = E.spacing || 0.165;
    const look = pose.look || [0, 0];
    for (const sg of [-1, 1]) {
      const v = fs(sg * ex0, ey); if (v < 0.12) continue;
      const q = anchor(sg * ex0, ey);
      this._eye(ctx, q[0], q[1], 0.112 * es * v, 0.085 * es, sg, { blink, squint: clamp(ex.squint + Math.max(0, smile - 0.4) * 0.45), look, yaw, lash: E.lash != null ? E.lash : (rig.f ? 1 : 0.35), iris: E.iris || '#5b4030', lid: E.lid || 0.1 });
    }
    /* brows */
    const B = sp.brows || {}, bc = B.color || _fsh(hc, 0.1), bt = (B.thick || 1) * 0.032;
    const raise = (ex.brow || 0) + (m ? m.stress * 0.4 : 0);
    ctx.lineCap = 'round'; ctx.strokeStyle = bc;
    for (const sg of [-1, 1]) {
      if (fs(sg * 0.17, -0.06) < 0.1) continue;
      const by = -0.055 - raise * 0.03 - (B.y || 0);
      const p0 = anchor(sg * 0.07, by + 0.012 - (B.knit || 0) * 0.01), p1 = anchor(sg * 0.165, by - 0.016 - (B.arch || 0.2) * 0.03), p2 = anchor(sg * 0.255, by + 0.012);
      const v = fs(sg * 0.17, by);
      ctx.lineWidth = bt * (0.7 + 0.3 * v);
      ctx.beginPath(); ctx.moveTo(p0[0], p0[1]); ctx.quadraticCurveTo(p1[0], p1[1], p2[0], p2[1]); ctx.stroke();
    }
    ctx.restore();                                                   // the clip to the head

    /* the nose: skin on skin, seen by its shade; in profile it stands out past the cheek */
    const ns = sp.nose || {}, nz = (ns.size || 1);
    const tip = [0, 0.175, zAt(0, 0.175) + 0.035 * nz], br = [0, 0.07, zAt(0, 0.07) + 0.005];
    const tq = P(tip), bq = P(br), ny = Math.abs(Math.sin(yaw));
    _cel(ctx, () => { _cap(ctx, bq[0], bq[1], tq[0], tq[1], 0.028 * nz, 0.046 * nz * (0.85 + 0.15 * ny)); }, skin, Lh(0.45));
    ctx.beginPath(); _ell(ctx, tq[0] + Math.sin(yaw) * 0.01, tq[1] + 0.038 * nz, 0.03 * nz * (1 - 0.4 * ny), 0.011); ctx.fillStyle = _fsh(skin, 0.2); ctx.fill();

    /* the beard, then the mouth over it, then the moustache */
    const mq = anchor(0, 0.315), mv = Math.max(0.3, fs(0, 0.315));
    if (this.beard) this._beard(ctx, yaw, pitch, Lh, 'beard');
    const mp = m || Object.assign({}, VISEME.rest);
    this._mouth(ctx, mq[0] + Math.sin(yaw) * 0.01, mq[1], 0.17 * (sp.mouthW || 1) * (0.35 + 0.65 * mv), mp, smile + (talking ? 0 : 0), ex, skin);
    if (this.beard) this._beard(ctx, yaw, pitch, Lh, 'stache');

    /* the hair in front: the mass outside the face's window (under the hairline, between the ears) */
    ctx.save();
    const hlc = _faceLine(this.hb, hair.line, yaw, pitch, 0.015), hl = hlc.pts;
    if (hl.length > 1) {
      const a = hl[0], b = hl[hl.length - 1], far = 3;
      ctx.beginPath(); ctx.rect(-far, -far, 2 * far, 2 * far);
      /* where the line goes round the far side of the head, the window runs on past the edge */
      const win = hlc.cut0 ? [[-far, far], [-far, a[1]]] : [[a[0], far]];
      win.push(...hl);
      win.push(...(hlc.cut1 ? [[far, b[1]], [far, far]] : [[b[0], far]]));
      ctx.moveTo(win[0][0], win[0][1]); for (const q of win) ctx.lineTo(q[0], q[1]); ctx.closePath();
      ctx.clip('evenodd');
    }
    _cel(ctx, () => _massPath(ctx, hair.blobs, yaw, pitch), hc, Lh(1.2));
    /* a few strands: the part, the sweep */
    ctx.save(); ctx.beginPath(); _massPath(ctx, hair.blobs, yaw, pitch); ctx.clip();
    ctx.strokeStyle = _fsh(hc, 0.3); ctx.lineWidth = 0.014; ctx.lineCap = 'round';
    for (const s of hair.strands || []) {
      const q = s.map((p) => P([p[0], p[1], zAt(p[0], p[1]) + 0.03]));
      ctx.beginPath(); ctx.moveTo(q[0][0], q[0][1]); ctx.quadraticCurveTo(q[1][0], q[1][1], q[2][0], q[2][1]); ctx.stroke();
    }
    ctx.restore();
    ctx.restore();
    if (!hair.overEars) { ctx.save(); ctx.beginPath(); face(); ctx.clip(); ear(-1, true); ear(1, true); ctx.restore(); }
    ctx.restore();
  }
  _eye(ctx, x, y, w, h, sg, k) {
    const top = y - h * 0.55, bot = y + h * 0.48, o = sg;           // o: the outer corner's side
    const ci = [x - o * w * 0.5, y + h * 0.08], co = [x + o * w * 0.5, y - h * 0.06];   // inner and outer corners
    const upper = (u) => [x - o * w * 0.4, lerp(top, bot, u), x + o * w * 0.3, lerp(top * 1.0, bot, u) - h * 0.02];
    const shape = () => {
      const c = upper(0);
      ctx.moveTo(ci[0], ci[1]); ctx.bezierCurveTo(c[0], c[1], c[2], c[3], co[0], co[1]);
      ctx.bezierCurveTo(x + o * w * 0.35, bot, x - o * w * 0.35, bot, ci[0], ci[1]); ctx.closePath();
    };
    const lid = clamp(k.lid + k.blink * (1 - k.lid));
    if (lid > 0.9) {                                                // closed: a soft downward arc
      ctx.beginPath(); ctx.moveTo(ci[0], ci[1]); ctx.quadraticCurveTo(x, y + h * 0.4, co[0], co[1]);
      ctx.lineWidth = 0.016; ctx.strokeStyle = FLATK.ink; ctx.lineCap = 'round'; ctx.stroke(); return;
    }
    ctx.save(); ctx.beginPath(); shape(); ctx.fillStyle = FLATK.white; ctx.fill(); ctx.clip();
    const ir = h * 0.47, sq = Math.min(1, w / (h * 1.1));
    const gx = clamp(k.look[0] + Math.sin(k.yaw) * 0.35, -1, 1) * w * 0.2, gy = k.look[1] * h * 0.15;
    const ix = x + gx, iy = y + gy + h * 0.04;
    ctx.beginPath(); _ell(ctx, ix, iy, ir * sq, ir); ctx.fillStyle = k.iris; ctx.fill();
    ctx.beginPath(); _ell(ctx, ix, iy, ir * 0.5 * sq, ir * 0.5); ctx.fillStyle = FLATK.ink; ctx.fill();
    ctx.beginPath(); _ell(ctx, ix - ir * 0.3 * sq, iy - ir * 0.32, ir * 0.24, ir * 0.24); ctx.fillStyle = '#ffffff'; ctx.fill();
    /* the upper lid down over the top of the eye (its edge is the lash line); a smile pushes the lower lid up */
    const c = upper(lid);
    ctx.beginPath(); ctx.moveTo(ci[0], ci[1]); ctx.bezierCurveTo(c[0], c[1], c[2], c[3], co[0], co[1]);
    ctx.lineTo(co[0] + o * w, co[1]); ctx.lineTo(co[0] + o * w, y - h * 2); ctx.lineTo(ci[0] - o * w, y - h * 2); ctx.lineTo(ci[0] - o * w, ci[1]); ctx.closePath();
    ctx.fillStyle = this.sp.skin; ctx.fill();
    if (k.squint > 0) {
      const sy = lerp(bot, top, k.squint * 0.5);
      ctx.beginPath(); ctx.moveTo(ci[0], ci[1]); ctx.bezierCurveTo(x - o * w * 0.3, sy, x + o * w * 0.3, sy, co[0], co[1]);
      ctx.lineTo(co[0] + o * w, co[1]); ctx.lineTo(co[0] + o * w, y + h * 2); ctx.lineTo(ci[0] - o * w, y + h * 2); ctx.lineTo(ci[0] - o * w, ci[1]); ctx.closePath();
      ctx.fillStyle = this.sp.skin; ctx.fill();
    }
    ctx.restore();
    /* the lash line along the lid's edge, a small flick at the outer corner */
    ctx.beginPath(); ctx.moveTo(ci[0], ci[1]); ctx.bezierCurveTo(c[0], c[1], c[2], c[3], co[0], co[1]);
    ctx.lineWidth = 0.011 + 0.008 * k.lash; ctx.strokeStyle = FLATK.ink; ctx.lineCap = 'round'; ctx.stroke();
    if (k.lash > 0.6) {
      ctx.beginPath(); ctx.moveTo(co[0], co[1]); ctx.quadraticCurveTo(co[0] + o * w * 0.08, co[1] - h * 0.05, co[0] + o * w * 0.16, co[1] - h * 0.16); ctx.lineWidth = 0.011; ctx.stroke();
    }
  }
  _mouth(ctx, x, y, mw, m, smile, ex, skin) {
    const sp = this.sp, lips = sp.lips || _fsh(skin, 0.3);
    const W = mw * m.wide * (1 - 0.42 * m.round), oh = m.open * 0.105 * (sp.mouthOpen || 1);
    const sm = clamp(smile, -0.5, 1.2), cy = -sm * 0.028;
    const k = 0.55 + 0.4 * m.round;
    if (oh < 0.012) {
      /* closed: a lip line with the corners up in a smile, a small shade for the lower lip */
      ctx.beginPath(); ctx.moveTo(x - W / 2, y + cy); ctx.quadraticCurveTo(x, y + 0.012 + sm * 0.03 - (m.press || 0) * 0.004, x + W / 2, y + cy);
      ctx.lineWidth = 0.014 + (m.press || 0) * 0.004; ctx.lineCap = 'round'; ctx.strokeStyle = mixToHex(lips, FLATK.ink, 0.45); ctx.stroke();
      if (!this.beard) { ctx.beginPath(); _ell(ctx, x, y + 0.045 + sm * 0.01, W * 0.22, 0.012); ctx.fillStyle = _fsh(skin, 0.14); ctx.fill(); }
      return;
    }
    const ytop = y + cy * 0.4 - oh * (0.35 + 0.25 * m.round), ybot = y + oh * (1.0 + 0.15 * m.round) + sm * 0.015;
    const shape = () => {
      ctx.moveTo(x - W / 2, y + cy);
      ctx.bezierCurveTo(x - W / 2 * k, ytop, x + W / 2 * k, ytop, x + W / 2, y + cy);
      ctx.bezierCurveTo(x + W / 2 * k, ybot, x - W / 2 * k, ybot, x - W / 2, y + cy);
      ctx.closePath();
    };
    ctx.save(); ctx.beginPath(); shape(); ctx.fillStyle = FLATK.mouth; ctx.fill(); ctx.clip();
    if (m.tongue > 0.05) {
      const ty = m.tongueUp > 0.5 ? ytop + oh * 0.5 : ybot - oh * 0.2;
      ctx.beginPath(); _ell(ctx, x, ty, W * 0.32, oh * 0.45 * m.tongue + 0.006); ctx.fillStyle = FLATK.tongue; ctx.fill();
    }
    if (m.teeth > 0.02) {
      ctx.fillStyle = FLATK.teeth;
      ctx.fillRect(x - W, ytop - 0.05, W * 2, 0.05 + (oh * 0.32) * m.teeth + 0.004);
      if (m.fv > 0.3) ctx.fillRect(x - W, ytop, W * 2, (ybot - ytop) * 0.55 * m.fv);
    }
    ctx.restore();
    /* the lower lip: a soft band of lip colour under the opening */
    ctx.beginPath(); ctx.moveTo(x - W * 0.38, ybot - (ybot - y - cy) * 0.25 + 0.012);
    ctx.quadraticCurveTo(x, ybot + 0.02, x + W * 0.38, ybot - (ybot - y - cy) * 0.25 + 0.012);
    ctx.lineWidth = 0.016; ctx.lineCap = 'round'; ctx.strokeStyle = lips; ctx.globalAlpha = 0.75; ctx.stroke(); ctx.globalAlpha = 1;
  }
  _beard(ctx, yaw, pitch, Lh, part) {
    const bd = this.beard, c = bd.color || this.sp.hair.color, zAt = (x, y) => _surfZ(this.hb, x, y);
    const P = (p) => _rot(p, yaw, pitch);
    if (part === 'beard') {
      ctx.save();
      const line = _faceLine(this.hb, bd.line, yaw, pitch, 0.02).pts;
      if (line.length < 2) { ctx.restore(); return; }
      const a = line[0], b = line[line.length - 1];
      ctx.beginPath(); ctx.moveTo(a[0] - 0.6, a[1]); for (const p of line) ctx.lineTo(p[0], p[1]);
      ctx.lineTo(b[0] + 0.6, b[1]); ctx.lineTo(b[0] + 0.6, 3); ctx.lineTo(a[0] - 0.6, 3); ctx.closePath(); ctx.clip();
      const mass = () => _massPath(ctx, bd.blobs, yaw, pitch);
      _cel(ctx, mass, c, Lh(1.3));
      ctx.save(); ctx.beginPath(); mass(); ctx.clip();
      ctx.strokeStyle = _fsh(c, 0.32); ctx.lineWidth = 0.014; ctx.lineCap = 'round';
      for (const s of bd.strands || []) {
        const q = s.map((p) => P([p[0], p[1], zAt(p[0], p[1]) + 0.1]));
        ctx.beginPath(); ctx.moveTo(q[0][0], q[0][1]); ctx.quadraticCurveTo(q[1][0], q[1][1], q[2][0], q[2][1]); ctx.stroke();
      }
      ctx.restore();
      ctx.restore();
    } else {
      const v = (x) => Math.cos(Math.atan2(x, 0.4) + yaw);
      _cel(ctx, () => {
        for (const s of bd.stache) {
          if (v(s[0]) < 0.1) continue;
          const q = P([s[0], s[1], zAt(s[0], s[1]) + 0.03]);
          _ell(ctx, q[0], q[1], s[2] * Math.max(0.35, v(s[0])), s[3], s[4]);
        }
      }, _flt(c, 0.04), Lh(0.5));
    }
  }
}

/* ---------- standing in the 3D world ----------
   flatStage(ctx, view, people): draw flat people into a frame view3d just drew. view: what view3d returned
   (its camera and project()). people: [{ fig, at: [x, z], face: radians (the way they face, as world3d's
   turn), pose, t, still }]. Each stands as a cut-out facing the camera at its spot on the floor, at its
   true size for that camera, turned by the angle between where it faces and where the camera is, with a
   soft shadow on the floor; nearer people are drawn over farther ones. */
let _flatCanvas = null, _flatScratch = null;
/* how far a figure at `at` ([x, z]) facing world angle `face` (radians, 0 = +z, three.js rotation.y) is turned
   for a camera at `from`: flat's turn, -1 (profile, screen left) .. 1 (profile, screen right) */
function flatTurn(face, at, from) {
  const fx = Math.sin(face || 0), fz = Math.cos(face || 0), vx = from[0] - at[0], vz = from[2] - at[1];
  return clamp(-Math.atan2(fz * vx - fx * vz, fx * vx + fz * vz) / (Math.PI / 2), -1, 1);
}
/* a person's pose with the head turned to world angle p.look (when given) for a camera at `from` */
function _flatPose(p, from) {
  let turn = flatTurn(p.face, p.at, from);
  const pose = Object.assign({}, p.pose || {});
  if (p.look != null) {
    const ht = flatTurn(p.look, p.at, from), d = ht - turn, lim = 0.4;   // a head turned further than ~35 degrees takes the body with it
    if (Math.abs(d) > lim) turn += d - Math.sign(d) * lim;
    pose.head = Object.assign({}, pose.head || {}, { turn: (ht - turn) * 90 + ((p.pose && p.pose.head && p.pose.head.turn) || 0) });
  }
  return { turn, pose };
}
/* where a point of a flat person (e.g. 'hand.l') is in the world, for a camera { from, to }: to frame a close
   shot on a hand or a prop. Figures stand as cut-outs facing the camera, so the point is on that plane */
function flatPoint(fig, p, cam, name) {
  const { turn, pose } = _flatPose(p, cam.from);
  const q = fig.locate({ turn, pose, t: p.t || 0, still: true })[name] || [0, -fig.height('chest')];
  const dx = cam.to[0] - cam.from[0], dz = cam.to[2] - cam.from[2], n = Math.hypot(dx, dz) || 1;
  const rx = -dz / n, rz = dx / n;                                     // the camera's right, level
  return [p.at[0] + rx * q[0], -q[1], p.at[1] + rz * q[0]];
}

function flatStage(ctx, view, people, o = {}) {
  const cam = view.camera, T = T3;
  const cp = cam.position, fwd = new T.Vector3(); cam.getWorldDirection(fwd);
  const tanF = Math.tan((cam.fov * Math.PI / 180) / 2);
  const list = people.map((p) => {
    const ref = o.refY != null ? o.refY : 1.0;
    const pos = new T.Vector3(p.at[0], ref, p.at[1]);
    const depth = pos.clone().sub(cp).dot(fwd);
    return Object.assign({ depth, pos }, p);
  }).filter((p) => p.depth > 0.05).sort((a, b) => b.depth - a.depth);
  if (!_flatCanvas) { _flatCanvas = document.createElement('canvas'); _flatCanvas.width = W; _flatCanvas.height = H; }
  const fc = _flatCanvas.getContext('2d');
  /* shadows on the floor first, all of them, under everyone */
  for (const p of list) {
    const pts = [];
    for (let i = 0; i < 24; i++) { const a = i / 24 * _TAU; pts.push(view.project([p.at[0] + Math.cos(a) * 0.34, 0, p.at[1] + Math.sin(a) * 0.26])); }
    ctx.save(); ctx.filter = `blur(${Math.round(8 * (2.4 / Math.max(0.6, p.depth)))}px)`; ctx.globalAlpha = 0.55;
    ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]); for (const q of pts) ctx.lineTo(q[0], q[1]); ctx.closePath(); ctx.fillStyle = '#000000'; ctx.fill(); ctx.restore();
  }
  for (const p of list) {
    const fig = p.fig;
    const refY = p.refY != null ? p.refY : clamp(o.lookY != null ? o.lookY : 1.0, 0, fig.H);
    const pos = new T.Vector3(p.at[0], refY, p.at[1]);
    const depth = pos.clone().sub(cp).dot(fwd);
    const s = (H / 2) / (depth * tanF);
    const sc = view.project([p.at[0], refY, p.at[1]]);
    /* the turn: the angle between where they face and the way to the camera */
    const { turn, pose } = _flatPose(p, [cp.x, cp.y, cp.z]);
    fc.clearRect(0, 0, W, H);
    fig.draw(fc, { at: [sc[0], sc[1]], ref: [0, -refY], s, t: p.t, turn, pose, still: p.still, light: p.light || o.light });
    ctx.save();
    if (o.filter) ctx.filter = o.filter;
    ctx.drawImage(_flatCanvas, 0, 0);
    ctx.restore();
  }
}
