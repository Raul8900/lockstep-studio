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
function _smoothHull(pts, n = 56, passes = 3) {
  const h = _hull(pts), m = h.length, d = [0];
  for (let i = 1; i <= m; i++) d.push(d[i - 1] + Math.hypot(h[i % m][0] - h[i - 1][0], h[i % m][1] - h[i - 1][1]));
  let q = [], j = 0;
  for (let k = 0; k < n; k++) {
    const t = d[m] * k / n; while (d[j + 1] < t) j++;
    const u = (t - d[j]) / Math.max(1e-9, d[j + 1] - d[j]), a = h[j], b = h[(j + 1) % m];
    q.push([a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u]);
  }
  for (let r = 0; r < passes; r++) q = q.map((p, i) => { const a = q[(i - 1 + n) % n], b = q[(i + 1) % n]; return [(a[0] + 2 * p[0] + b[0]) / 4, (a[1] + 2 * p[1] + b[1]) / 4]; });
  return q;
}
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
/* ---------- hair styles ----------
   A style is data, in head units (the head is 1 tall, y down, x to screen right as the figure faces the camera, z toward the camera):
   - blobs: ellipsoids [x, y, z, rx, ry, rz, roll, group]; each group's hull is one mass, the groups a union (a curl is
     a group of its own, so its bump stays in the outline). Blobs below the jaw (y > 0.45) hang behind the body.
   - locks: tapered ribbons, { p: [[x, y, z?], ...], w: root width, tip: width at the end (x root), dark: shade }.
     A point with no z sits on the scalp. Turned away from the camera a lock is drawn behind the head, else over it.
   - line: the hairline [x, y], left to right; the mass above it is drawn over the face, the rest behind it.
   - shine: a band of light across the crown [[x, y], ...]; width shineW.
   Every style is a starting point: a person's spec can override any of these. */
const FLAT_HAIR = {
  /* short at the sides, volume on top pushed up and to one side, tufts at the front (a young man's crop) */
  'crop': {
    blobs: [[0, 0.18, -0.2, 0.3, 0.17, 0.2, 0, 0], [0, -0.16, -0.04, 0.44, 0.41, 0.47, 0, 0], [0.03, -0.38, 0.06, 0.37, 0.2, 0.34, -0.06, 0], [-0.415, -0.1, -0.06, 0.05, 0.12, 0.3, 0, 0],
      [0.415, -0.1, -0.06, 0.05, 0.12, 0.3, 0, 0], [0, -0.0, -0.3, 0.32, 0.22, 0.17, 0, 1]],
    locks: [{ p: [[-0.3, -0.3, 0.26], [-0.18, -0.5, 0.3], [0.0, -0.6, 0.18]], w: 0.19, tip: 0.55 },
      { p: [[-0.12, -0.34, 0.36], [0.02, -0.52, 0.32], [0.2, -0.58, 0.16]], w: 0.2, tip: 0.55 },
      { p: [[0.08, -0.34, 0.37], [0.24, -0.48, 0.26], [0.38, -0.47, 0.08]], w: 0.17, tip: 0.55 },
      { p: [[0.25, -0.33, 0.3], [0.38, -0.38, 0.16], [0.45, -0.3, -0.04]], w: 0.13, tip: 0.55 },
      { p: [[-0.12, -0.42, 0.36], [-0.04, -0.33, 0.4], [0.04, -0.26, 0.41]], w: 0.17, tip: 0.6 }],
    line: [[-0.42, 0.02], [-0.4, -0.14], [-0.32, -0.27], [-0.17, -0.31], [-0.04, -0.27], [0.06, -0.25], [0.2, -0.3], [0.35, -0.22], [0.41, -0.1], [0.42, 0.02]],
    shine: [[-0.22, -0.43], [0.0, -0.5], [0.2, -0.46]], shineW: 0.05,
  },
  /* a neat side part, swept across and back, a soft wave at the front */
  'side-part': {
    blobs: [[0, -0.17, -0.04, 0.44, 0.4, 0.47, 0, 0], [0.05, -0.39, 0.1, 0.35, 0.16, 0.3, 0.04, 0], [-0.415, -0.06, -0.06, 0.05, 0.16, 0.3, 0, 0],
      [0.415, -0.06, -0.06, 0.05, 0.16, 0.3, 0, 0], [0, -0.0, -0.3, 0.32, 0.22, 0.17, 0, 1]],
    locks: [{ p: [[-0.2, -0.38, 0.32], [0.05, -0.5, 0.33], [0.3, -0.44, 0.24], [0.44, -0.28, 0.02]], w: 0.21, tip: 0.2 },
      { p: [[-0.24, -0.31, 0.34], [-0.05, -0.42, 0.38], [0.22, -0.4, 0.32]], w: 0.13, tip: 0.3 }],
    line: [[-0.42, 0.02], [-0.4, -0.15], [-0.3, -0.29], [-0.18, -0.33], [0.04, -0.33], [0.24, -0.3], [0.36, -0.2], [0.41, -0.08], [0.42, 0.02]],
    part: [[-0.21, -0.48], [-0.2, -0.32]],
    shine: [[0.02, -0.49], [0.2, -0.46], [0.33, -0.36]], shineW: 0.045,
  },
  /* curls on top, short at the sides */
  'curly-top': {
    blobs: [[0, 0.18, -0.2, 0.3, 0.17, 0.2, 0, 0], [0, -0.16, -0.04, 0.44, 0.41, 0.47, 0, 0], [-0.415, -0.06, -0.06, 0.05, 0.16, 0.3, 0, 0], [0.415, -0.06, -0.06, 0.05, 0.16, 0.3, 0, 0],
      [-0.3, -0.38, 0.12, 0.13, 0.12, 0.13, 0, 1], [-0.12, -0.47, 0.16, 0.14, 0.13, 0.14, 0, 2], [0.07, -0.49, 0.15, 0.14, 0.13, 0.14, 0, 3],
      [0.25, -0.43, 0.13, 0.14, 0.12, 0.14, 0, 4], [0.37, -0.3, 0.06, 0.11, 0.11, 0.12, 0, 5], [-0.38, -0.24, 0.06, 0.1, 0.1, 0.11, 0, 6],
      [-0.2, -0.33, 0.3, 0.12, 0.1, 0.1, 0, 7], [0.0, -0.36, 0.33, 0.12, 0.1, 0.1, 0, 8], [0.18, -0.34, 0.31, 0.12, 0.1, 0.1, 0, 9],
      [0, -0.42, -0.2, 0.3, 0.15, 0.2, 0, 10], [0, -0.0, -0.3, 0.32, 0.22, 0.17, 0, 11]],
    locks: [],
    line: [[-0.42, 0.02], [-0.4, -0.15], [-0.3, -0.25], [-0.14, -0.27], [0.04, -0.27], [0.2, -0.26], [0.34, -0.2], [0.41, -0.08], [0.42, 0.02]],
    shine: [], curls: 1,
  },
  /* long and wavy, past the shoulders, a side part; the lengths in front of the shoulders end in points */
  'long-wavy': {
    blobs: [[0, -0.15, -0.03, 0.47, 0.44, 0.49, 0, 0], [0, 0.3, -0.25, 0.46, 0.52, 0.22, 0, 1], [0, 0.85, -0.28, 0.5, 0.4, 0.2, 0, 1],
      [-0.08, -0.4, 0.16, 0.34, 0.16, 0.26, 0.2, 0]],
    locks: [{ p: [[-0.06, -0.47, 0.3], [-0.34, -0.3, 0.22], [-0.47, 0.05, 0.03], [-0.44, 0.45, 0.04], [-0.52, 0.85, 0.03], [-0.42, 1.12, 0.03]], w: 0.22, tip: 0.25 },
      { p: [[-0.06, -0.47, 0.3], [0.26, -0.38, 0.26], [0.43, -0.08, 0.05], [0.44, 0.38, 0.04], [0.52, 0.78, 0.03], [0.44, 1.06, 0.03]], w: 0.24, tip: 0.25 },
      { p: [[-0.4, 0.2, -0.12], [-0.5, 0.6, -0.16], [-0.58, 0.95, -0.18], [-0.5, 1.2, -0.18]], w: 0.18, tip: 0.2 },
      { p: [[0.4, 0.2, -0.12], [0.5, 0.6, -0.16], [0.58, 0.95, -0.18], [0.5, 1.18, -0.18]], w: 0.18, tip: 0.2 }],
    line: [[-0.36, 0.3], [-0.35, 0.05], [-0.3, -0.17], [-0.17, -0.28], [-0.05, -0.31], [0.1, -0.29], [0.25, -0.21], [0.34, -0.04], [0.36, 0.3]],
    shine: [[-0.3, -0.36], [-0.14, -0.47], [0.05, -0.5]], shineW: 0.05,
  },
  /* pulled back into a high ponytail, a swept fringe */
  'ponytail': {
    blobs: [[0, -0.15, -0.04, 0.46, 0.43, 0.48, 0, 0], [0, -0.3, -0.38, 0.13, 0.12, 0.1, 0, 1], [-0.4, -0.05, -0.02, 0.08, 0.2, 0.3, 0, 0], [0.4, -0.05, -0.02, 0.08, 0.2, 0.3, 0, 0]],
    locks: [{ p: [[0, -0.3, -0.46], [0.01, -0.28, -0.58], [0.0, -0.06, -0.62], [-0.02, 0.25, -0.58], [0.04, 0.52, -0.5]], w: 0.26, tip: 0.25 },
      { p: [[0, -0.26, -0.5], [0.3, -0.12, -0.56], [0.5, 0.15, -0.5], [0.52, 0.42, -0.42]], w: 0.2, tip: 0.25 },
      { p: [[-0.3, -0.38, 0.28], [-0.1, -0.42, 0.38], [0.14, -0.3, 0.4], [0.34, -0.12, 0.3]], w: 0.19, tip: 0.3 }],
    line: [[-0.42, 0.04], [-0.4, -0.13], [-0.32, -0.26], [-0.16, -0.32], [0.02, -0.3], [0.16, -0.24], [0.3, -0.14], [0.39, -0.04], [0.42, 0.04]],
    shine: [[-0.24, -0.4], [0.0, -0.48], [0.22, -0.43]], shineW: 0.04, tie: [0, -0.3, -0.47],
  },
  /* a chin-length bob with blunt bangs */
  'bob-bangs': {
    blobs: [[0, -0.14, -0.03, 0.47, 0.44, 0.49, 0, 0], [-0.36, 0.14, -0.02, 0.16, 0.32, 0.32, 0.06, 1], [0.36, 0.14, -0.02, 0.16, 0.32, 0.32, -0.06, 2],
      [0, 0.1, -0.24, 0.44, 0.38, 0.24, 0, 3]],
    locks: [{ p: [[-0.3, -0.36, 0.3], [-0.29, -0.2, 0.36], [-0.27, -0.12, 0.38]], w: 0.2, tip: 0.85 },
      { p: [[-0.1, -0.42, 0.36], [-0.1, -0.24, 0.42], [-0.09, -0.11, 0.44]], w: 0.22, tip: 0.85 },
      { p: [[0.1, -0.42, 0.36], [0.1, -0.24, 0.42], [0.1, -0.11, 0.44]], w: 0.22, tip: 0.85 },
      { p: [[0.3, -0.36, 0.3], [0.29, -0.2, 0.36], [0.27, -0.12, 0.38]], w: 0.2, tip: 0.85 }],
    line: [[-0.35, 0.36], [-0.34, 0.04], [-0.32, -0.12], [-0.16, -0.14], [0.0, -0.14], [0.16, -0.14], [0.32, -0.12], [0.34, 0.04], [0.35, 0.36]],
    shine: [[-0.26, -0.38], [-0.05, -0.46], [0.18, -0.43]], shineW: 0.05,
  },
  /* two bunches at the sides, a centre part, a short fringe (a girl's) */
  'pigtails': {
    blobs: [[0, -0.15, -0.04, 0.445, 0.42, 0.47, 0, 0], [-0.56, 0.12, -0.08, 0.15, 0.22, 0.14, 0.35, 1], [0.56, 0.12, -0.08, 0.15, 0.22, 0.14, -0.35, 2]],
    locks: [{ p: [[-0.5, 0.2, -0.06], [-0.62, 0.38, -0.08], [-0.58, 0.55, -0.08]], w: 0.2, tip: 0.2 },
      { p: [[0.5, 0.2, -0.06], [0.62, 0.38, -0.08], [0.58, 0.55, -0.08]], w: 0.2, tip: 0.2 },
      { p: [[-0.02, -0.46, 0.34], [-0.2, -0.36, 0.38], [-0.3, -0.18, 0.36]], w: 0.17, tip: 0.3 },
      { p: [[0.02, -0.46, 0.34], [0.2, -0.36, 0.38], [0.3, -0.18, 0.36]], w: 0.17, tip: 0.3 }],
    line: [[-0.42, 0.06], [-0.4, -0.12], [-0.3, -0.22], [-0.14, -0.3], [0.0, -0.34], [0.14, -0.3], [0.3, -0.22], [0.4, -0.12], [0.42, 0.06]],
    part: [[0, -0.52], [0, -0.38]],
    ties: [[-0.42, 0.04, -0.06], [0.42, 0.04, -0.06]],
    shine: [[-0.3, -0.36], [-0.12, -0.46]], shineW: 0.04,
  },
  /* a messy fringe falling forward, tufts at the crown (a boy's) */
  'messy': {
    blobs: [[0, 0.18, -0.2, 0.3, 0.17, 0.2, 0, 0], [0, -0.16, -0.04, 0.45, 0.42, 0.47, 0, 0], [0.0, -0.36, 0.08, 0.38, 0.2, 0.34, 0, 0], [-0.42, -0.04, -0.04, 0.07, 0.18, 0.3, 0, 0],
      [0.42, -0.04, -0.04, 0.07, 0.18, 0.3, 0, 0], [0, 0.0, -0.32, 0.33, 0.24, 0.17, 0, 1]],
    locks: [{ p: [[-0.32, -0.38, 0.26], [-0.32, -0.26, 0.36], [-0.28, -0.12, 0.38]], w: 0.18, tip: 0.5 },
      { p: [[-0.16, -0.44, 0.33], [-0.14, -0.28, 0.42], [-0.08, -0.13, 0.44]], w: 0.2, tip: 0.5 },
      { p: [[0.04, -0.46, 0.34], [0.08, -0.3, 0.42], [0.14, -0.15, 0.43]], w: 0.2, tip: 0.5 },
      { p: [[0.22, -0.42, 0.3], [0.28, -0.28, 0.36], [0.34, -0.17, 0.34]], w: 0.17, tip: 0.5 },
      { p: [[0.1, -0.5, -0.14], [0.17, -0.58, -0.2], [0.26, -0.6, -0.26]], w: 0.11, tip: 0.25 }],
    line: [[-0.42, 0.02], [-0.4, -0.12], [-0.33, -0.2], [-0.16, -0.22], [0.02, -0.22], [0.2, -0.22], [0.34, -0.2], [0.41, -0.1], [0.42, 0.02]],
    shine: [[-0.24, -0.44], [0.0, -0.52], [0.2, -0.47]], shineW: 0.045,
  },
  /* close-cropped */
  'buzz': {
    blobs: [[0, -0.15, -0.03, 0.43, 0.4, 0.45, 0, 0]],
    locks: [],
    line: [[-0.4, 0.02], [-0.36, -0.18], [-0.2, -0.3], [0, -0.33], [0.2, -0.3], [0.36, -0.18], [0.4, 0.02]],
    shine: [],
  },
};
/* beards: blobs, the beard line (its top edge across the cheeks) and a moustache */
const FLAT_BEARD = {
  /* short and trimmed, along the jaw */
  'short': {
    blobs: [[-0.3, 0.14, 0.08, 0.13, 0.15, 0.2, 0, 0], [0.3, 0.14, 0.08, 0.13, 0.15, 0.2, 0, 0], [0, 0.33, 0.2, 0.33, 0.2, 0.26, 0, 0]],
    line: [[-0.44, 0.0], [-0.33, 0.1], [-0.2, 0.18], [-0.07, 0.235], [0.07, 0.235], [0.2, 0.18], [0.33, 0.1], [0.44, 0.0]],
    stache: [[-0.08, 0.27, 0.11, 0.04, -0.3], [0.08, 0.27, 0.11, 0.04, 0.3]],
    strands: [],
  },
  /* stubble: a light tint, no moustache to speak of */
  'stubble': {
    blobs: [[-0.3, 0.14, 0.08, 0.13, 0.15, 0.2, 0, 0], [0.3, 0.14, 0.08, 0.13, 0.15, 0.2, 0, 0], [0, 0.31, 0.2, 0.3, 0.18, 0.26, 0, 0]],
    line: [[-0.44, 0.0], [-0.34, 0.12], [-0.2, 0.2], [-0.07, 0.25], [0.07, 0.25], [0.2, 0.2], [0.34, 0.12], [0.44, 0.0]],
    stache: [], strands: [], tint: 0.28,
  },
};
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
/* points along a smooth curve (Catmull-Rom) through p, n per span */
function _cmr(p, n) {
  if (p.length < 3) return p.map((q) => [q[0], q[1]]);
  const out = [];
  for (let i = 0; i < p.length - 1; i++) {
    const p0 = p[Math.max(0, i - 1)], p1 = p[i], p2 = p[i + 1], p3 = p[Math.min(p.length - 1, i + 2)];
    for (let k = 0; k < n; k++) {
      const t = k / n, t2 = t * t, t3 = t2 * t;
      const f = (a, b, c, d) => 0.5 * (2 * b + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t2 + (-a + 3 * b - 3 * c + d) * t3);
      out.push([f(p0[0], p1[0], p2[0], p3[0]), f(p0[1], p1[1], p2[1], p3[1])]);
    }
  }
  const l = p[p.length - 1]; out.push([l[0], l[1]]);
  return out;
}
/* the head: skull, jaw and chin. head: { width, jaw, chin, crown } shape it; a child's is round, its jaw small */
function _headBlobs(sp) {
  const k = sp.build === 'k', f = sp.build === 'f', hd = sp.head || {};
  const cw = hd.width || (k ? 1.03 : 1), jw = hd.jaw || (k ? 0.98 : f ? 0.93 : 1.02), ch = hd.chin || 1, cr = hd.crown || 1;
  return [[0, -0.07, 0, 0.4 * cw, 0.45 * cr, 0.42], [0, 0.13, 0.05, 0.345 * jw * cw, 0.3, 0.34], [0, 0.35, 0.15, (f || k ? 0.2 : 0.2) * cw * ch, 0.135 * ch, 0.17]];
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
  const sp = await r.json();
  /* a toon person stands on a rigged body by default (a woman's or a man's by build, from assets/bodies);
     "body3d": false keeps the code-drawn toon body */
  if (sp.design === 'toon' && sp.body3d === undefined) sp.body3d = { model: sp.build === 'f' ? 'pixiv-woman.vrm' : 'vroid-man-shirt.vrm' };
  const fig = sp.design === 'toon' && typeof ToonFigure !== 'undefined' ? new ToonFigure(sp, name) : new FlatFigure(sp, name);
  /* a rigged body under the toon head (rigbody.js): only in a 3D world, which loads the model */
  if (sp.body3d && sp.design === 'toon' && typeof rigBodyLoad === 'function' && typeof T3 !== 'undefined' && T3) await rigBodyLoad(fig);
  return fig;
}

/* builds: m (a man), f (a woman), k (a child, about 8). Units are the figure's height H.
   head: the head's height; neck; legs: the hips' height as a share of the shoulders'; hand; limb: limb thickness;
   torso: cross-sections down the body [u (0 the shoulder line, 1 the hips), half width, half depth, forward offset],
   each an ellipse, so the outline is true from the front, at three quarters and in profile (the chest, the back, the seat) */
const FLAT_BUILD = {
  m: { head: 0.185, neck: 0.03, legs: 0.565, hand: 0.069, limb: 1, hipW: 0.088,
    torso: [[0, 0.121, 0.056, 0], [0.16, 0.125, 0.08, 0.008], [0.5, 0.104, 0.062, 0.004], [0.85, 0.093, 0.06, 0], [1.15, 0.096, 0.062, -0.004]] },
  f: { head: 0.19, neck: 0.032, legs: 0.575, hand: 0.062, limb: 0.84, hipW: 0.1,
    torso: [[0, 0.1, 0.05, 0], [0.24, 0.093, 0.078, 0.014], [0.56, 0.07, 0.05, 0.002], [0.9, 0.104, 0.062, -0.006], [1.15, 0.11, 0.066, -0.012]] },
  k: { head: 0.25, neck: 0.022, legs: 0.56, hand: 0.076, limb: 1.12, hipW: 0.09,
    torso: [[0, 0.098, 0.056, 0], [0.3, 0.097, 0.064, 0.004], [0.68, 0.1, 0.067, 0.009], [1.15, 0.098, 0.062, 0]] },
};

class FlatFigure {
  constructor(spec, name) {
    this.sp = spec; this.name = name;
    this.H = spec.height || 1.72;
    this.B = Object.assign({}, FLAT_BUILD[spec.build] || FLAT_BUILD.m, spec.body || {});
    if (spec.headScale) this.B.head = spec.headScale;
    this.seed = [...name].reduce((a, c) => a + c.charCodeAt(0), 0);
    this.hb = _headBlobs(spec);
    this.hair = typeof spec.hair.style === 'string' ? Object.assign({}, FLAT_HAIR[spec.hair.style], spec.hair) : spec.hair;
    this.beard = spec.beard ? Object.assign({}, FLAT_BEARD[spec.beard.style], spec.beard) : null;
    this.track = null;
  }
  /* the narration's words this person says (or flatSay's): the mouth follows them */
  say(words) { this.track = flatSpeech(words); return this; }
  /* where on the figure (metres, up from the feet) a named point is, for framing a shot */
  height(name) {
    const H = this.H, hh = this.B.head * H, sYa = H - 0.89 * hh - this.B.neck * H;
    return { top: H, head: H - 0.5 * hh, eyes: H - 0.575 * hh, chin: H - 1.01 * hh, chest: sYa - 0.08 * H, hips: sYa * this.B.legs, feet: 0 }[name];
  }

  /* where the hands are (figure metres, y down) in a pose and turn: { 'hand.l': [x, y], 'hand.r': [x, y] } */
  locate(o) {
    if (!_flatScratch) { _flatScratch = document.createElement('canvas'); _flatScratch.width = _flatScratch.height = 4; }
    this.draw(_flatScratch.getContext('2d'), Object.assign({ at: [0, 0], s: 1 }, o));
    return Object.assign({}, this._pts);
  }

  /* o: { at, ref, s, t, turn, pose, light, still } */
  draw(ctx, o) {
    const sp = this.sp, t = o.t || 0;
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
    this._head(ctx, st, 'back');                                    // long hair and a ponytail hang behind the body
    this._legs(ctx, st);
    /* the far arm: beside the thigh; side on, a resting far arm is hidden by the body (only its hand would show, orphaned) */
    const fa = arms[ord[0]] || {}, farHidden = Math.abs(rig.s) > 0.8 && Math.abs(fa.a != null ? fa.a : 9) < 25 && !fa.front;
    if (!farFront && !farHidden) this._arm(ctx, st, ord[0], true);
    this._torso(ctx, st);
    if (this._dress()) this._skirt(ctx, st, sp.outfit.bottom);       // a dress's skirt over its bodice: one garment
    this._head(ctx, st, 'front');
    this._arm(ctx, st, ord[1], false);
    if (farFront) this._arm(ctx, st, ord[0], true);                 // across the body, in front of everything
    ctx.restore();
  }

  _dress() { const o = this.sp.outfit || {}; return !!(o.top && o.top.type === 'dress' && o.bottom && o.bottom.type === 'skirt'); }
  /* the skeleton in figure metres */
  _rig(pose, turn) {
    const sp = this.sp, H = this.H, B = this.B, f = sp.build === 'f', k = sp.build === 'k';
    const yb = clamp(turn + _rad(pose.turn) / (Math.PI / 2), -1, 1) * Math.PI / 2;  // body yaw
    const c = Math.cos(yb), s = Math.sin(yb), wf = Math.hypot(c, 0.62 * s);
    const hs = pose.shift || 0, lean = pose.lean || 0, sk = sp.width || 1;
    const hh = B.head * H, neckLen = B.neck * H, sYa = H - 0.89 * hh - neckLen;
    const sY = -sYa + (pose.slump || 0) * H, hipY = -sYa * B.legs;
    const sC = [hs * 0.25 + lean * H, sY], hipC = [hs, hipY];
    const T = B.torso;
    /* a cross-section at u, by straight lines between the spec's: its centre, half width on screen, and depth */
    const sec = (u) => {
      let i = 0; while (i < T.length - 2 && T[i + 1][0] < u) i++;
      const a = T[i], b = T[i + 1], v = clamp((u - a[0]) / (b[0] - a[0]), -0.5, 1.6);
      const rx = lerp(a[1], b[1], v) * sk * H, rz = lerp(a[2], b[2], v) * H, z = lerp(a[3], b[3], v) * H;
      const x = lerp(sC[0], hipC[0], u) + z * s, y = lerp(sY, hipY, u);
      return { x, y, w: Math.hypot(rx * c, rz * s), rx, rz, front: x + rz * s };
    };
    const ht = _rad(pose.tilt), stl = _rad(pose.stilt != null ? pose.stilt : -(pose.tilt || 0) * 0.6);
    const s0 = sec(0), rx0 = s0.rx;
    const tilt = { l: -Math.sin(stl) * rx0, r: Math.sin(stl) * rx0 };
    /* the arms hang from just inside the shoulder line, so no ball shows; turned, both come in to the middle */
    const sh = { l: [s0.x - (rx0 - 0.022 * H) * c, sY + tilt.l + 0.047 * H], r: [s0.x + (rx0 - 0.022 * H) * c, sY + tilt.r + 0.047 * H] };
    const hw = B.hipW * sk * H;
    const hp = { l: [hipC[0] - hw * 0.55 * c, hipY - Math.sin(ht) * hw * 0.5], r: [hipC[0] + hw * 0.55 * c, hipY + Math.sin(ht) * hw * 0.5] };
    const neckTop = [s0.x + 0.012 * H * s + (pose.head && pose.head.lean || 0) * H, sY - neckLen];
    const hy = clamp(yb / (Math.PI / 2) + _rad(pose.head && pose.head.turn) / (Math.PI / 2), -1, 1) * Math.PI / 2;
    const arm = (sYa + hipY) * 0.88;
    const Lg = (-hipY - 0.045 * H) / 2 * 1.004;
    return { yb, c, s, wf, hw, hipC, sC, sY, hipY, sh, hp, hh, neckTop, tilt, sec, headYaw: hy, near: s >= 0 ? 1 : -1, f, k, H,
      L1: arm * 0.51, L2: arm * 0.49, Lg };
  }

  _legs(ctx, st) {
    const { rig, pose } = st, H = this.H, sp = this.sp, out = sp.outfit || {}, B = this.B;
    const bot = out.bottom || { type: 'trousers', color: '#3b3f48' }, shoe = out.shoes || { color: '#3a2c24' };
    const legs = pose.legs || {}, lk = B.limb, rT = 0.06 * H * lk, rK = 0.042 * H * lk, rA = 0.033 * H * lk;
    const Lg = rig.Lg;
    const knee = (hip, foot, side) => {
      const dx = foot[0] - hip[0], dy = foot[1] - hip[1], d = Math.hypot(dx, dy);
      if (d >= 2 * Lg - 1e-4) return [hip[0] + dx / 2, hip[1] + dy / 2];
      const a = d / 2, h = Math.sqrt(Math.max(0, Lg * Lg - a * a));
      const mx = hip[0] + dx * a / d, my = hip[1] + dy * a / d, nx = -dy / d, ny = dx / d;
      const bend = side * (1 - Math.abs(rig.s)) * 0.35 + rig.near * Math.abs(rig.s);  // knees bend out a little, or forward in profile
      const k = Math.abs(bend) * (nx * bend >= 0 ? 1 : -1);
      return [mx + nx * h * k, my + ny * h * k];
    };
    const J = {}, stance = rig.k ? 0.06 : 0.07;
    for (const side of ['l', 'r']) {
      const sg = side === 'l' ? -1 : 1, lg = legs[side] || {};
      const lx = lg.x != null ? lg.x : sg * stance;
      const fx = rig.hipC[0] + lx * H * Math.max(0.35, rig.c) + ((lg.fwd || 0) * rig.s + lx * 0.35 * rig.s * Math.abs(rig.s)) * H;
      const farLeg = side === (rig.near > 0 ? 'r' : 'l');           // turned, the far foot stands further back: higher on screen
      const foot = [fx, -0.045 * H - (lg.lift || 0) * H - (farLeg ? 0.01 * H * Math.abs(rig.s) : 0)];
      J[side] = { hip: rig.hp[side], knee: knee(rig.hp[side], foot, sg), foot, sg, lg };
    }
    const L = st.L(0.012 * H);
    const order = rig.near > 0 ? ['r', 'l'] : ['l', 'r'];
    const ty = bot.type || 'trousers', skin = sp.skin;
    const bare = ty === 'shorts' || ty === 'skirt';
    const legC = ty === 'skirt' ? (bot.tights || skin) : skin;
    /* the seat: joins the legs under the top's hem */
    if (ty !== 'skirt') _cel(ctx, () => _cap(ctx, rig.hp.l[0], rig.hp.l[1] - 0.035 * H, rig.hp.r[0], rig.hp.r[1] - 0.035 * H, rT * 0.85, rT * 0.85), bot.color, L);
    for (const side of order) {
      const j = J[side];
      const whole = () => { _cap(ctx, j.hip[0], j.hip[1], j.knee[0], j.knee[1], rT, rK); _cap(ctx, j.knee[0], j.knee[1], j.foot[0], j.foot[1] - 0.01 * H, rK, rA); };
      if (bare) {
        _cel(ctx, () => { _cap(ctx, j.hip[0], j.hip[1], j.knee[0], j.knee[1], rT * 0.9, rK * 0.92); _cap(ctx, j.knee[0], j.knee[1], j.foot[0], j.foot[1] - 0.01 * H, rK * 0.92, rA * 0.85); }, legC, L);
        if (ty === 'shorts') {                                         // the shorts' leg: to just above the knee, a little wide
          const u = bot.len != null ? bot.len : 0.72, e = [lerp(j.hip[0], j.knee[0], u), lerp(j.hip[1], j.knee[1], u)];
          _cel(ctx, () => _cap(ctx, j.hip[0], j.hip[1], e[0], e[1], rT * 1.02, lerp(rT, rK, u) * 1.12), bot.color, L);
          ctx.beginPath(); _cap(ctx, lerp(j.hip[0], e[0], 0.92), lerp(j.hip[1], e[1], 0.92), e[0], e[1], lerp(rT, rK, u) * 1.1, lerp(rT, rK, u) * 1.12);
          ctx.fillStyle = _fsh(bot.color, 0.12); ctx.fill();
        }
      } else {
        _cel(ctx, whole, bot.color, L);
        const ank = [j.foot[0], j.foot[1] - 0.045 * H];
        if (ty === 'jeans') {                                          // a rolled hem
          ctx.beginPath(); _cap(ctx, ank[0] - rA * 1.1, ank[1] + 0.006 * H, ank[0] + rA * 1.1, ank[1] + 0.006 * H, 0.012 * H, 0.012 * H);
          ctx.fillStyle = _flt(bot.color, 0.14); ctx.fill();
        } else if (ty === 'joggers') {                                 // a ribbed cuff
          ctx.beginPath(); _cap(ctx, ank[0] - rA * 0.95, ank[1] + 0.012 * H, ank[0] + rA * 0.95, ank[1] + 0.012 * H, 0.014 * H, 0.014 * H);
          ctx.fillStyle = _fsh(bot.color, 0.14); ctx.fill();
        }
      }
      if (shoe.socks) { ctx.beginPath(); _cap(ctx, j.foot[0], j.foot[1] - 0.085 * H, j.foot[0], j.foot[1] - 0.03 * H, rA * 0.9, rA * 0.95); ctx.fillStyle = shoe.socks; ctx.fill(); }
      ctx.save(); ctx.translate(0, j.foot[1] + 0.045 * H + (j.lg.lift || 0) * H);   // the far foot's lift back up the floor
      this._shoe(ctx, st, j, side === order[0] && Math.abs(rig.s) > 0.5 ? Object.assign({}, shoe, { color: _fsh(shoe.color, 0.15) }) : shoe);
      ctx.restore();
    }
    if (ty === 'skirt' && !this._dress()) this._skirt(ctx, st, bot);
  }
  _skirt(ctx, st, bot) {
    const { rig } = st, H = this.H;
    const a = rig.sec(0.8), hip = rig.sec(1.0);
    const y1 = rig.hipY + (bot.len != null ? bot.len : 0.8) * rig.Lg;
    const fl = bot.flare || 1.45, w1 = Math.hypot(hip.rx * fl * rig.c, hip.rz * fl * 1.1 * rig.s), x1 = hip.x;
    const P = [[a.x - a.w, a.y], [hip.x - hip.w * 1.02, hip.y], [x1 - w1, y1, 1], [x1, y1 + 0.012 * H], [x1 + w1, y1, 1], [hip.x + hip.w * 1.02, hip.y], [a.x + a.w, a.y]];
    const body = () => _spl(ctx, P, true);
    _cel(ctx, body, bot.color, st.L(0.016 * H));
    ctx.save(); ctx.beginPath(); body(); ctx.clip();               // two soft folds
    ctx.strokeStyle = _fsh(bot.color, 0.14); ctx.lineWidth = 0.006 * H; ctx.lineCap = 'round';
    for (const k of [-0.45, 0.35]) { ctx.beginPath(); ctx.moveTo(hip.x + k * hip.w * 0.8, hip.y + 0.01 * H); ctx.quadraticCurveTo(x1 + k * w1 * 0.75, (hip.y + y1) / 2, x1 + k * w1 * 0.95, y1 + 0.02 * H); ctx.stroke(); }
    if (bot.band) { ctx.fillStyle = bot.band; ctx.fillRect(a.x - a.w * 2, a.y - 0.002 * H, a.w * 4, 0.022 * H); }
    ctx.restore();
  }
  _shoe(ctx, st, j, shoe) {
    const { rig } = st, H = this.H;
    const yaw = rig.yb + (j.lg.splay != null ? j.lg.splay : 0.22) * j.sg;   // toes turned out a little
    const sz = rig.k ? 1.15 : 1;
    const len = 0.13 * H * sz, w = 0.046 * H * sz, ht = 0.036 * H * sz, cy = Math.abs(Math.cos(yaw));
    const fx = Math.sin(yaw) * len, x = j.foot[0];
    const toe = [x + fx * 0.55, -ht * 0.6], heel = [x - fx * 0.3, -ht * 0.72];
    const p = () => {                                               // a rounded toe and heel; the sole is cut flat on the ground
      _ell(ctx, toe[0], toe[1] - ht * 0.04, Math.max(w * cy, ht * 0.85), ht * 0.7);
      _ell(ctx, heel[0], heel[1], Math.max(w * 0.85 * cy, ht * 0.72), ht * 0.8);
      if (Math.abs(fx) > 0.01 * H) _cap(ctx, heel[0], heel[1], toe[0], toe[1] - ht * 0.04, ht * 0.8, ht * 0.7);
      _ell(ctx, x - fx * 0.06, -ht * (1.02 + (shoe.style === 'boot' ? 0.5 : 0)), Math.max(w * 0.66 * cy, ht * 0.62), ht * (0.62 + (shoe.style === 'boot' ? 0.5 : 0)));   // the instep, up to the ankle
    };
    ctx.save(); ctx.beginPath(); ctx.rect(x - len * 2, -ht * 3, len * 4, ht * 3); ctx.clip();
    _cel(ctx, p, shoe.color, st.L(0.008 * H));
    ctx.beginPath(); p(); ctx.clip();
    ctx.fillStyle = shoe.sole || _fsh(shoe.color, 0.18); ctx.fillRect(x - len * 2, -ht * 0.22, len * 4, ht);
    const sty = shoe.style || 'trainer', fr = clamp((cy - 0.3) / 0.5);
    ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(x - len * 2, -ht * 0.22); ctx.lineTo(x + len * 2, -ht * 0.22); ctx.lineWidth = 0.004 * H; ctx.strokeStyle = _fsh(shoe.sole || shoe.color, 0.2); ctx.stroke();
    if (sty === 'trainer') {                                        // a toe cap and laces up the instep
      ctx.beginPath(); _ell(ctx, toe[0] + fx * 0.12, toe[1] + ht * 0.05, Math.max(w * cy * 0.8, ht * 0.5), ht * 0.42); ctx.fillStyle = _flt(shoe.color, 0.06); ctx.globalAlpha = 0.9; ctx.fill(); ctx.globalAlpha = 1;
      if (fr > 0) {
        ctx.strokeStyle = shoe.laces || _fsh(shoe.color, 0.25); ctx.lineWidth = 0.0045 * H; ctx.globalAlpha = fr;
        for (const k of [0.95, 1.2]) { const lw = w * cy * 0.3, lx = x - fx * 0.02 + fx * (1.2 - k) * 0.4; ctx.beginPath(); ctx.moveTo(lx - lw, -ht * k); ctx.lineTo(lx + lw, -ht * k + 0.002 * H); ctx.stroke(); }
        ctx.globalAlpha = 1;
      }
    } else if (sty === 'strap') {                                   // a bar across the instep
      ctx.beginPath(); ctx.moveTo(x - w * cy * 0.75 - fx * 0.1, -ht * 1.12); ctx.lineTo(x + w * cy * 0.75 + fx * 0.1, -ht * 1.12); ctx.lineWidth = 0.009 * H; ctx.strokeStyle = _fsh(shoe.color, 0.2); ctx.stroke();
    } else if (sty === 'loafer') {                                  // the vamp's stitched edge
      ctx.beginPath(); ctx.ellipse(toe[0] - fx * 0.05, -ht * 0.95, Math.max(w * cy * 0.55, ht * 0.4), ht * 0.32, 0, 0, Math.PI); ctx.lineWidth = 0.004 * H; ctx.strokeStyle = _fsh(shoe.color, 0.22); ctx.stroke();
    }
    if (shoe.accent) {                                              // a stripe along the side, seen as the foot turns
      ctx.beginPath(); _cap(ctx, x - fx * 0.15, -ht * 0.7, x + fx * 0.3, -ht * 0.42, ht * 0.11, ht * 0.11); ctx.fillStyle = shoe.accent; ctx.globalAlpha = Math.min(1, Math.abs(fx) / (0.04 * H)); ctx.fill(); ctx.globalAlpha = 1;
    }
    ctx.restore();
  }

  _torso(ctx, st) {
    const { rig } = st, H = this.H, sp = this.sp, out = sp.outfit || {};
    const top = out.top || { type: 'tee', color: '#7a8aa0' }, ty = top.type || 'tee';
    const { sY, wf, c, s, f } = rig;
    const s0 = rig.sec(0), fx = s * 0.042 * H;
    /* a hoodie's hood lies round the back of the neck */
    if (ty === 'hoodie') {
      ctx.beginPath(); _ell(ctx, s0.x - s * 0.012 * H, sY - 0.004 * H, 0.074 * H * wf, 0.042 * H); ctx.fillStyle = _fsh(top.color, 0.22); ctx.fill();
    }
    /* a jacket's or shirt's collar stands round the back of the neck: no gap of background beside it */
    if (ty === 'jacket' || ty === 'shirt') {
      ctx.beginPath(); _ell(ctx, s0.x + s * 0.006 * H, sY - 0.006 * H, 0.06 * H * wf, 0.03 * H); ctx.fillStyle = _fsh(top.color, 0.25); ctx.fill();
    }
    /* the neck, under the collar */
    const skin = sp.skin, nk = rig.neckTop, nr = (f ? 0.025 : rig.k ? 0.026 : 0.031) * H * 0.9, nkx = (Math.sin(rig.headYaw) - s) * 0.12 * rig.hh;
    ctx.beginPath(); _cap(ctx, nk[0] + nkx, nk[1] - 0.03 * H, s0.x + fx * 0.1, sY + 0.016 * H, nr, nr * 1.2); ctx.fillStyle = _fsh(skin, 0.05); ctx.fill();   // one flat tone: a lit strip reads as a seam
    ctx.beginPath(); _ell(ctx, nk[0] + nkx + fx * 0.15, nk[1] - 0.005 * H, nr * 1.05, 0.02 * H); ctx.fillStyle = _fsh(skin, 0.12); ctx.globalAlpha = 0.6; ctx.fill(); ctx.globalAlpha = 1;  // the chin's shadow on the neck, soft
    const hemU = top.hem != null ? top.hem : ({ tee: 1.07, tank: 1.05, sweater: 1.1, hoodie: 1.12, shirt: 1.09, jacket: 1.1, dress: 0.86 }[ty] || 1.07);
    const P = [], nx0 = s0.x + fx * 0.3, neckW = (f ? 0.036 : 0.042) * H * wf;
    const tl = rig.tilt.l, tr = rig.tilt.r;
    const us = [0.14, 0.32, 0.52, 0.72, 0.9].filter((u) => u < hemU - 0.04);
    P.push([nx0 - neckW, sY - 0.012 * H + tl * 0.3], [s0.x - s0.w * 0.72, sY + 0.004 * H + tl * 0.8], [s0.x - s0.w, sY + 0.042 * H + tl]);
    const legOut = (B => rig.hw * 0.55 * c + 0.062 * H * B.limb)(this.B), sw = (u, q) => Math.max(q.w, legOut * 1.04 * clamp((u - 0.6) / 0.3));
    for (const u of us) { const q = rig.sec(u); P.push([q.x - sw(u, q), q.y]); }
    const hm = rig.sec(hemU), hf = ty === 'jacket' || ty === 'hoodie' ? 1.02 : 1;
    const hw2 = Math.max(hm.w * hf, legOut * 1.04);
    P.push([hm.x - hw2, hm.y, 1], [hm.x, hm.y + 0.012 * H], [hm.x + hw2, hm.y, 1]);
    for (const u of us.slice().reverse()) { const q = rig.sec(u); P.push([q.x + sw(u, q), q.y]); }
    P.push([s0.x + s0.w, sY + 0.042 * H + tr], [s0.x + s0.w * 0.72, sY + 0.004 * H + tr * 0.8], [nx0 + neckW, sY - 0.012 * H + tr * 0.3], [nx0, sY + 0.01 * H]);
    const body = () => _spl(ctx, P, true);
    this._body = body;
    _cel(ctx, body, top.color, st.L(0.018 * H));
    const dk = (k) => _fsh(top.color, k);
    const front = (u) => rig.sec(u).front;                           // the middle of the front at u, on screen
    ctx.save(); ctx.beginPath(); body(); ctx.clip();
    const ny = sY - 0.004 * H, nx = front(0) - s * 0.02 * H;
    if (ty === 'sweater' || ty === 'hoodie') {                       // a ribbed hem
      ctx.fillStyle = dk(0.12); ctx.fillRect(hm.x - 1, hm.y - 0.03 * H, 2, 0.05 * H);
    }
    if (ty === 'hoodie') {                                          // the pocket and the drawstrings
      const a = rig.sec(0.74), b = rig.sec(hemU - 0.05), ka = 0.07 * H * c, kb = 0.085 * H * c;
      if (c > 0.2) {
        ctx.beginPath(); _poly(ctx, [[a.front - ka, a.y], [a.front + ka, a.y], [b.front + kb, b.y], [b.front - kb, b.y]]); ctx.fillStyle = dk(0.08); ctx.fill();
        ctx.lineWidth = 0.005 * H; ctx.strokeStyle = dk(0.16); ctx.stroke();
        ctx.strokeStyle = top.strings || _flt(top.color, 0.35); ctx.lineWidth = 0.006 * H; ctx.lineCap = 'round';
        for (const sg of [-1, 1]) { ctx.beginPath(); ctx.moveTo(nx + sg * 0.02 * H * c, ny + 0.012 * H); ctx.lineTo(nx + sg * 0.022 * H * c, ny + 0.1 * H); ctx.stroke(); }
      }
    }
    if (ty === 'shirt') {                                            // the placket and its buttons
      ctx.strokeStyle = dk(0.14); ctx.lineWidth = 0.005 * H;
      ctx.beginPath(); ctx.moveTo(front(0.05), sY + 0.03 * H); ctx.lineTo(front(hemU), hm.y); ctx.stroke();
      for (let i = 0; i < 4; i++) { const q = rig.sec(0.16 + i * 0.24); ctx.beginPath(); _ell(ctx, q.front - s * 0.008 * H, q.y, 0.0065 * H, 0.0065 * H); ctx.fillStyle = top.buttons || _flt(top.color, 0.45); ctx.fill(); }
    }
    if (ty === 'jacket') {                                           // open over what is under it: the front edges, the inner top between
      const inner = top.inner || '#f2efe9';
      const E = (u, k) => { const q = rig.sec(u); return [q.front + k * (0.022 + 0.022 * (1 - u)) * H * c - s * 0.012 * H, q.y]; };
      const U = [0, 0.25, 0.5, 0.75, hemU + 0.05];
      const strip = U.map((u) => E(u, -1)).concat(U.slice().reverse().map((u) => E(u, 1)));
      ctx.beginPath(); _poly(ctx, strip); ctx.fillStyle = inner; ctx.fill();
      ctx.lineWidth = 0.007 * H; ctx.strokeStyle = dk(0.2); ctx.lineJoin = 'round';
      for (const k of [-1, 1]) { ctx.beginPath(); U.forEach((u, i) => { const q = E(u, k); if (i) ctx.lineTo(q[0], q[1]); else ctx.moveTo(q[0], q[1]); }); ctx.stroke(); }
      if (top.rib) { ctx.fillStyle = top.rib; ctx.fillRect(hm.x - 1, hm.y - 0.012 * H, 2, 0.05 * H); }
      /* the tee's neckline above the opening */
      ctx.beginPath(); ctx.ellipse(nx, ny, 0.036 * H * wf, 0.02 * H, 0, 0, Math.PI); ctx.lineWidth = 0.007 * H; ctx.strokeStyle = _fsh(inner, 0.14); ctx.stroke();
    }
    if (ty === 'dress' && top.belt) { ctx.fillStyle = top.belt; ctx.fillRect(hm.x - 1, hm.y - 0.022 * H, 2, 0.022 * H); }
    ctx.restore();
    /* the neckline */
    if (ty === 'tee' || ty === 'sweater' || ty === 'hoodie' || ty === 'dress' || ty === 'tank') {
      ctx.beginPath(); ctx.ellipse(nx, ny, (ty === 'dress' ? 0.05 : 0.04) * H * wf, (ty === 'dress' ? 0.03 : 0.022) * H, 0, 0, Math.PI);
      ctx.lineWidth = (ty === 'sweater' || ty === 'hoodie' ? 0.011 : 0.007) * H; ctx.strokeStyle = dk(0.16); ctx.stroke();
    }
    if (ty === 'shirt' || top.collar) {                              // a collar: two points either side of the throat
      const cc = top.collarColor || (ty === 'shirt' ? _flt(top.color, 0.06) : top.collar);
      for (const sg of [-1, 1]) {
        const k = sg === Math.sign(s) ? 1 - Math.abs(s) * 0.85 : 1; if (k < 0.15) continue;
        const q = (v) => sg * v * wf * k;
        _cel(ctx, () => _poly(ctx, [[nx + q(0.004 * H), ny + 0.03 * H], [nx + q(0.046 * H), ny + 0.012 * H], [nx + q(0.044 * H), ny - 0.014 * H], [nx + q(0.006 * H), ny - 0.002 * H]]), cc, st.L(0.003 * H));
      }
    }
    if (ty === 'jacket') {                                           // the jacket's own collar, folded down either side
      const cc = top.collarColor || dk(0.08);
      for (const sg of [-1, 1]) {
        const k = sg === Math.sign(s) ? 1 - Math.abs(s) * 0.9 : 1; if (k < 0.15) continue;
        const q = (v) => sg * v * wf * k;
        ctx.beginPath(); _spl(ctx, [[nx + q(0.03 * H), ny - 0.02 * H, 1], [nx + q(0.075 * H), ny + 0.004 * H], [nx + q(0.06 * H), ny + 0.045 * H, 1], [nx + q(0.034 * H), ny + 0.03 * H]], true);
        ctx.fillStyle = cc; ctx.fill();
      }
    }
  }

  /* arms, hands and what they hold */
  _arm(ctx, st, side, far) {
    const { rig, pose } = st, H = this.H, sp = this.sp, out = sp.outfit || {}, B = this.B;
    const top = out.top || { type: 'tee', color: '#7a8aa0' }, skin = sp.skin, ty = top.type || 'tee';
    const ap = (pose.arms || {})[side] || {}, sg = side === 'l' ? -1 : 1;
    const a = _rad(ap.a != null ? ap.a : 9), e = _rad(ap.e != null ? ap.e : 17);
    const sh = rig.sh[side].slice();
    { const ku = ((ap.a != null ? ap.a : 9) - 40) / 60;          // a raised arm lifts its shoulder and swings from the torso's outer corner
      const kk = clamp(ku); sh[0] += sg * 0.012 * H * kk * Math.max(0.4, rig.c); sh[1] -= 0.014 * H * kk; }
    const L1 = rig.L1, L2 = rig.L2;
    const d1 = [sg * Math.sin(a), Math.cos(a)], a2 = a - e, d2 = [sg * Math.sin(a2), Math.cos(a2)];
    const el = [sh[0] + d1[0] * L1, sh[1] + d1[1] * L1], wr = [el[0] + d2[0] * L2, el[1] + d2[1] * L2];
    const lk = B.limb, rU = 0.034 * H * lk, rE = 0.027 * H * lk, rW = 0.021 * H * lk;
    const L = st.L(0.008 * H);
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
    /* sleeves: none (tank), short (tee, dress), rolled to the elbow (top.rolled), or long with a cuff */
    const sleeve = ty === 'tank' ? 0 : (ty === 'tee' || ty === 'dress') ? 1 : top.rolled ? 2 : 3;
    if (!far && this._body && Math.abs(ap.e != null ? ap.e : 17) < 50) {   // the arm's shadow on the body, toward the middle
      const dx = (rig.c > 0.45 ? -sg : -rig.near) * 0.008 * H;
      ctx.save(); ctx.beginPath(); this._body(); ctx.clip(); ctx.translate(dx, 0.004 * H);
      ctx.beginPath(); _cap(ctx, sh[0], sh[1], el[0], el[1], rU * 1.06, rE * 1.15); _cap(ctx, el[0], el[1], wr[0], wr[1], rE * 1.15, rW * 1.2);
      ctx.fillStyle = _fsh(top.color, 0.12); ctx.globalAlpha = 0.5; ctx.fill(); ctx.restore();
    }
    if (sleeve < 3) _cel(ctx, () => { _cap(ctx, sh[0], sh[1], el[0], el[1], rU * 0.92, rE); _cap(ctx, el[0], el[1], wr[0], wr[1], rE, rW); }, dim(skin), L);
    const sc = dim(top.color);
    if (sleeve === 1) _cel(ctx, () => { const m = [sh[0] + d1[0] * L1 * 0.5, sh[1] + d1[1] * L1 * 0.5]; _cap(ctx, sh[0], sh[1] - 0.002 * H, m[0], m[1], rU * 1.06, rU * 1.08); }, sc, L);
    if (sleeve === 2) {
      _cel(ctx, () => { _cap(ctx, sh[0], sh[1], el[0], el[1], rU * 1.06, rE * 1.06); }, sc, L);
      const r0 = [el[0] - d1[0] * 0.006 * H, el[1] - d1[1] * 0.006 * H], r1 = [el[0] + d2[0] * 0.022 * H, el[1] + d2[1] * 0.022 * H];
      _cel(ctx, () => _cap(ctx, r0[0], r0[1], r1[0], r1[1], rE * 1.1, rE * 1.06), dim(_flt(top.color, 0.05)), L);
    }
    if (sleeve === 3) {
      if (!far) {                                                    // a thin darker rim parts the sleeve from the body it hangs against
        const e0 = 0.0035 * H; ctx.beginPath(); _cap(ctx, sh[0], sh[1] + 0.012 * H, el[0], el[1], rU * 1.06 + e0, rE * 1.15 + e0); _cap(ctx, el[0], el[1], wr[0], wr[1], rE * 1.15 + e0, rW * 1.22 + e0);
        ctx.fillStyle = _fsh(top.color, 0.3); ctx.fill();
      }
      _cel(ctx, () => { _cap(ctx, sh[0], sh[1], el[0], el[1], rU * 1.06, rE * 1.15); _cap(ctx, el[0], el[1], wr[0], wr[1], rE * 1.15, rW * 1.22); }, sc, L);
      if ((ty === 'sweater' || ty === 'hoodie' || top.rib) && hand !== 'pocket') {   // a ribbed cuff
        const ux = Math.cos(Math.atan2(wr[1] - el[1], wr[0] - el[0])), uy = Math.sin(Math.atan2(wr[1] - el[1], wr[0] - el[0]));
        ctx.beginPath(); _cap(ctx, wr[0] - ux * 0.018 * H, wr[1] - uy * 0.018 * H, wr[0], wr[1], rW * 1.14, rW * 1.1);
        ctx.fillStyle = dim(_fsh(top.color, 0.1)); ctx.fill();
      }
    }
    if (hand !== 'pocket') this._hand(ctx, st, hand, handAt, hd, sg, dim(skin), ap);
    if (prop) this._prop(ctx, st, hand, handAt, hd, sg, 'front');
  }
  _hand(ctx, st, kind, at, dir, sg, skin, ap) {
    const H = this.H, hs = this.B.hand * H;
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
      _cel(ctx, () => {
        _ell(ctx, 0, hs * 0.42, hs * 0.37, hs * 0.4);
        _cap(ctx, th * hs * 0.05, hs * 0.56, th * hs * 0.07, hs * 0.78, hs * 0.27, hs * 0.2);   // the other fingers folded
        _cap(ctx, -th * hs * 0.17, hs * 0.55, -th * hs * 0.15, hs * 1.32, hs * 0.11, hs * 0.085); // the index, straight out
        _cap(ctx, th * hs * 0.27, hs * 0.36, th * hs * 0.02, hs * 0.6, hs * 0.115, hs * 0.095);   // the thumb laid along the folded fingers
      }, skin, L);
      ctx.beginPath(); ctx.moveTo(-th * hs * 0.05, hs * 0.62); ctx.lineTo(-th * hs * 0.04, hs * 0.86); ctx.lineWidth = hs * 0.03; ctx.lineCap = 'round'; ctx.strokeStyle = _fsh(skin, 0.2); ctx.stroke();
    } else if (kind === 'fist' || kind === 'cup' || kind === 'hat') {
      _cel(ctx, () => { _ell(ctx, 0, hs * 0.45, hs * (kind === 'cup' ? 0.3 : 0.4), hs * (kind === 'cup' ? 0.36 : 0.42)); }, skin, L);
    } else {                                                         // relaxed: a palm, four fingers side by side and a little curled, the thumb apart
      const fx = (k) => -th * (k - 1.5) * hs * 0.135;
      _cel(ctx, () => {
        _ell(ctx, 0, hs * 0.38, hs * 0.31, hs * 0.3);
        for (let k = 0; k < 4; k++) { const ln = [0.86, 0.92, 0.9, 0.8][k]; _cap(ctx, fx(k) * 0.9, hs * 0.5, fx(k) * 0.82 - th * hs * 0.05, hs * ln, hs * 0.085, hs * 0.074); }
        _cap(ctx, th * hs * 0.22, hs * 0.26, th * hs * 0.33, hs * 0.56, hs * 0.11, hs * 0.09);   // the thumb, its own lobe, about 30 degrees off
      }, skin, L);
      ctx.lineCap = 'round'; ctx.strokeStyle = _fsh(skin, 0.16); ctx.lineWidth = hs * 0.022;
      for (let k = 0; k < 3; k++) { const x0 = (fx(k) + fx(k + 1)) / 2; ctx.beginPath(); ctx.moveTo(x0 * 0.9, hs * 0.62); ctx.lineTo(x0 * 0.82 - th * hs * 0.05, hs * 0.8); ctx.stroke(); }
    }
    ctx.restore();
  }
  /* what a hand holds. 'back': the prop and the palm behind it; 'front': the fingers round it */
  _prop(ctx, st, kind, at, dir, sg, layer) {
    const H = this.H, hs = this.B.hand * H, skin = this.sp.skin, L = st.L(0.005 * H);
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
        /* the back of the hand on the cup's outer side, the fingers behind the cup with their tips just showing
           round its inner edge, the thumb across the front */
        _cel(ctx, () => {
          for (let k = 0; k < 3; k++) _ell(ctx, cx + toward * r1 * 0.98, cy - hh * 0.02 + k * hs * 0.2, hs * 0.075, hs * 0.085);
          _cap(ctx, at[0], cy - hh * 0.1, cx + toward * r1 * 0.15, cy - hh * 0.13, hs * 0.12, hs * 0.095);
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
  /* ---------- the head ----------
     pass 'back': the hair behind the head and body (the back of the cut, long lengths, a ponytail), drawn before
     the body; pass 'front': the face and the hair over it */
  _head(ctx, st, pass) {
    const { rig, pose, t, o } = st, sp = this.sp, H = this.H, hh = rig.hh;
    const hp = pose.head || {};
    const roll = _rad(hp.roll), pitch = _rad(hp.pitch);
    const yaw = rig.headYaw;
    const nk = rig.neckTop;                                          // the head pivots at the top of the neck
    ctx.save();
    ctx.translate(nk[0], nk[1]); ctx.rotate(roll); ctx.translate(0, -0.37 * hh); ctx.scale(hh, hh);
    const Lw = st.L(0.012 * H);
    const cr = Math.cos(-roll), sr = Math.sin(-roll);
    const Lh = (k) => [(Lw[0] * cr - Lw[1] * sr) / hh * k, (Lw[0] * sr + Lw[1] * cr) / hh * k];
    const skin = sp.skin, hair = this.hair, hc = sp.hair.color;
    const P = (p) => _rot(p, yaw, pitch);
    const zAt = (x, y) => _surfZ(this.hb, x, y);
    const facePts = _smoothHull(this.hb.flatMap((b) => _blobPts(_blob(b, yaw, pitch), 40)), 72, 6);   // smoothed hard: a jaw reads as one curve, never corners
    const face = () => _splCCW(ctx, facePts);
    const mass = () => _massPath(ctx, hair.blobs, yaw, pitch);

    if (pass === 'back') {
      /* the hair's mass, behind the head, a shade darker (its inside); the locks turned away from us */
      _cel(ctx, mass, _fsh(hc, 0.1), Lh(1.4), _fsh(hc, 0.3));
      this._locks(ctx, hair.locks || [], yaw, pitch, Lh, hc, zAt, false);
      this._ties(ctx, yaw, pitch, Lh, false);
      ctx.restore(); return;
    }
    /* ears: at the edge they are behind the head; turned toward the camera they are on it */
    const ear = (sg, front) => {
      if (sp.ears === false) return;
      const q = P([sg * 0.4, 0.06, -0.065]), c = Math.cos(sg * Math.PI / 2 + yaw);   // c > 0: the ear faces the camera
      if (front ? c < 0.45 : c >= 0.45) return;
      const rx = front ? 0.032 + 0.028 * c : 0.06, ry = 0.085;
      _cel(ctx, () => _ell(ctx, q[0], q[1], rx, ry), skin, Lh(0.7));
      ctx.beginPath(); _ell(ctx, q[0] - sg * (front ? 0.004 : 0.012), q[1] + 0.005, rx * 0.45, ry * 0.55); ctx.fillStyle = _fsh(skin, 0.16); ctx.fill();
    };
    if (!hair.overEars) { ear(-1, false); ear(1, false); }          // hair over the ears hides the far one too
    _cel(ctx, face, skin, Lh(0.45), _fsh(skin, 0.07));              // a thin, light shade crescent: a wide or dark one reads as a slab on the jaw

    /* the face, clipped to the head */
    ctx.save(); ctx.beginPath(); face(); ctx.clip();
    if (hair.overEars) { ear(-1, true); ear(1, true); }
    const ny0 = Math.abs(Math.sin(yaw));
    const fyaw = yaw - 0.25 * Math.sin(2 * yaw), PF = (p) => _rot(p, fyaw, pitch);
    const fs = (x, y) => { const z = zAt(x, y); return Math.cos(Math.atan2(x, Math.max(z, 1e-3)) + fyaw); };
    const anchor = (x, y, dz = 0) => PF([x, y, zAt(x, y) + dz]);
    /* cheeks, and freckles across them */
    const bl = sp.blush != null ? sp.blush : 0.35;
    for (const sg of [-1, 1]) {
      const v = fs(sg * 0.24, 0.17); if (v < 0.15) continue;
      const q = anchor(sg * 0.24, 0.17);
      ctx.beginPath(); _ell(ctx, q[0], q[1], 0.08 * v, 0.048); ctx.fillStyle = FLATK.blush; ctx.globalAlpha = 0.24 * bl; ctx.fill(); ctx.globalAlpha = 1;
      if (sp.freckles) {
        ctx.fillStyle = _fsh(skin, 0.3); ctx.globalAlpha = 0.55 * sp.freckles;
        for (const d of [[0.17, 0.13], [0.21, 0.16], [0.26, 0.135], [0.235, 0.19], [0.29, 0.17], [0.19, 0.2]]) {
          if (fs(sg * d[0], d[1]) < 0.25) continue;
          const p = anchor(sg * d[0], d[1]); ctx.beginPath(); _ell(ctx, p[0], p[1], 0.008, 0.008); ctx.fill();
        }
        ctx.globalAlpha = 1;
      }
    }
    /* expression */
    const ex = Object.assign({ smile: 0.15, brow: 0, squint: 0 }, sp.expression || {}, pose.face || {});
    const m = _mouthAt(this.track, t);
    const talking = !!m;
    let blink = o.blink != null ? o.blink : _blinkAt(t, this.seed, o.still ? [t] : null);
    if (o.still) blink = 0;
    const smile = ex.smile;
    /* eyes */
    const E = sp.eyes || {}, es = (E.size || 1) * 1.28, ey = E.y != null ? E.y : 0.055, ex0 = E.spacing || 0.165;
    const look = pose.look || [0, 0];
    const eyeAt = {};
    for (const sg of [-1, 1]) {
      const v = fs(sg * ex0, ey); if (v < 0.22) continue;          // past this the far eye hides behind the bridge of the nose
      const q = anchor(sg * ex0, ey, -0.15 * Math.sin(yaw) ** 4); eyeAt[sg] = { q, v };
      const fk = clamp((0.95 - v) / 0.45), fe = lerp(1, 0.9, fk);   // the far eye: full height, narrower, drawn in toward the nose
      if (fk > 0) { const mid = anchor(0, ey); q[0] += (mid[0] - q[0]) * 0.15 * fk; }
      const ew = 0.112 * es * Math.max(v, 0.72) * fe * lerp(1, 0.88, fk);   // smaller, but the same shape: a squeezed eye reads as a wink
      { const xs = facePts.filter((p) => Math.abs(p[1] - q[1]) < 0.08).map((p) => p[0]);   // never past the outline
        if (xs.length) { const lo = Math.min(...xs) + ew * 1.3 + 0.045, hi = Math.max(...xs) - ew * 1.3 - 0.045; if (lo < hi) q[0] = Math.min(hi, Math.max(lo, q[0])); } }
      this._eye(ctx, q[0], q[1], ew, 0.085 * es * fe, sg, { blink, squint: clamp(ex.squint + Math.max(0, smile - 0.4) * 0.45), look, yaw, lash: E.lash != null ? E.lash : (rig.f ? 1 : 0.35), iris: E.iris || '#5b4030', lid: E.lid || 0.1 });
    }
    /* brows: tapered, full at the inner end */
    const Bw = sp.brows || {}, bc = Bw.color || _fsh(hc, 0.1), bt = (Bw.thick || 1) * 0.036;
    const raise = (ex.brow || 0) + (m ? m.stress * 0.4 : 0);
    for (const sg of [-1, 1]) {
      if (fs(sg * 0.17, -0.06) < 0.3) continue;
      const by = ey - 0.115 - raise * 0.03 - (Bw.y || 0) - (es - 1.15) * 0.05;
      const p0 = [sg * 0.065, by + 0.014 - (Bw.knit || 0) * 0.01], p1 = [sg * 0.165, by - 0.02 - (Bw.arch || 0.2) * 0.03], p2 = [sg * (0.255 + (Bw.long || 0) * 0.03), by + 0.01];
      const top = [], bot = [];
      for (let i = 0; i <= 10; i++) {
        const u = i / 10, x = (1 - u) * (1 - u) * p0[0] + 2 * u * (1 - u) * p1[0] + u * u * p2[0], y = (1 - u) * (1 - u) * p0[1] + 2 * u * (1 - u) * p1[1] + u * u * p2[1];
        const w = bt * (u < 0.15 ? 0.8 + u * 1.3 : lerp(1, 0.32, (u - 0.15) / 0.85));
        top.push(anchor(x, y - w * 0.45, 0.004)); bot.push(anchor(x, y + w * 0.55, 0.004));
      }
      ctx.beginPath(); _poly(ctx, top.concat(bot.reverse()).map((q) => [q[0], q[1]])); ctx.fillStyle = bc; ctx.fill();
    }
    ctx.restore();                                                   // the clip to the head

    const pw = clamp((ny0 - 0.8) / 0.15);
    if (pw > 0) {
      const nzz = (sp.nose || {}).size || 1, o = [], inn = [];
      for (const [y, dz] of [[0.115, 0], [0.16, 0.062], [0.19, 0.05], [0.215, 0.012], [0.26, 0.014], [0.3, 0.002], [0.335, 0.01], [0.37, -0.004], [0.415, 0.012], [0.45, -0.01]]) {
        const d = (y > 0.05 && y < 0.22 ? dz * nzz : dz) * pw;     // the profile grows out of the face as it turns, never fades in
        o.push(PF([0, y, zAt(0, y) + d])); inn.unshift(PF([0, y, zAt(0, y) - 0.05]));
      }
      ctx.beginPath(); _spl(ctx, o.concat(inn).map((q) => [q[0], q[1]]), true); ctx.fillStyle = skin; ctx.fill();
    }
    if (ny0 > 0.35 && pw < 1) {
      ctx.globalAlpha = clamp((ny0 - 0.35) / 0.3) * (1 - pw); ctx.fillStyle = skin;
      for (const [y, dz, r] of [[0.27, 0.006, 0.032]]) { const q = PF([0, y, zAt(0, y) + dz]); ctx.beginPath(); _ell(ctx, q[0], q[1], r, r * 0.9); ctx.fill(); }
      ctx.globalAlpha = 1;
    }
    /* the nose: small, skin on skin, seen by its shade; in profile it stands out past the cheek */
    const ns = sp.nose || {}, nz = (ns.size || 1), ny = Math.abs(Math.sin(yaw));
    /* front on: no outline, only the small shade under the tip and on its shadow side. Turned, the bridge and
       tip stand out past the cheek, so in profile the nose is a silhouette */
    const tipY = 0.17 + (ns.y || 0), tip = [0, tipY, zAt(0, tipY) + (0.03 + 0.035 * ny * ny * ny) * nz], br = [0, 0.115, zAt(0, 0.115) + 0.006];
    const tq = PF(tip), bq = PF(br), Ls = Lh(1);
    if (ny > 0.3) {
      ctx.globalAlpha = clamp((ny - 0.3) / 0.3) * (1 - pw);
      ctx.beginPath(); _cap(ctx, bq[0], bq[1], tq[0], tq[1], 0.02 * nz, 0.036 * nz); _ell(ctx, tq[0], tq[1] + 0.004, 0.036 * nz, 0.034 * nz); ctx.fillStyle = skin; ctx.fill();
      ctx.globalAlpha = 1;
    }
    { const na = clamp((ny - 0.12) / 0.2) * (1 - pw);              /* turned: one short line down the shadow side of the nose and round its tip */
      if (na > 0) {
        const side = -Math.sign(Math.sin(yaw)) || 1, m0 = [bq[0] + (tq[0] - bq[0]) * 0.45, bq[1] + (tq[1] - bq[1]) * 0.45];
        ctx.beginPath(); ctx.moveTo(m0[0], m0[1]); ctx.quadraticCurveTo(tq[0] - side * 0.004, tq[1] + 0.006, tq[0] + side * 0.028 * nz, tq[1] + 0.026 * nz);
        ctx.lineWidth = 0.014; ctx.lineCap = 'round'; ctx.strokeStyle = _fsh(skin, 0.18); ctx.globalAlpha = na; ctx.stroke(); ctx.globalAlpha = 1;
      } }
    ctx.globalAlpha = 1 - pw; ctx.beginPath(); _ell(ctx, tq[0] - Ls[0] * 0.012 + Math.sin(yaw) * 0.006, tq[1] + 0.022 * nz, 0.03 * nz * (1 - 0.35 * ny), 0.012 * nz); ctx.fillStyle = _fsh(skin, 0.16); ctx.fill(); ctx.globalAlpha = 1;
    if (ny < 0.6) { ctx.beginPath(); _ell(ctx, tq[0] - Ls[0] * 0.02, tq[1] - 0.012, 0.01, 0.03 * nz); ctx.fillStyle = _fsh(skin, 0.08); ctx.globalAlpha = 1 - ny / 0.6; ctx.fill(); ctx.globalAlpha = 1; }

    /* the beard, then the mouth over it, then the moustache */
    const mq = anchor(0, 0.305 + (sp.mouthY || 0)), mv = Math.max(0.3, fs(0, 0.305));
    if (this.beard) this._beard(ctx, yaw, pitch, Lh, 'beard');
    const mp = m || Object.assign({}, VISEME.rest);
    const mw0 = 0.17 * (sp.mouthW || 1) * (0.35 + 0.65 * mv);
    this._mouth(ctx, mq[0] - Math.sign(mq[0]) * mw0 * 0.3 * ny ** 4, mq[1], mw0, mp, smile + (talking ? 0 : 0), ex, skin);
    if (this.beard && this.beard.stache && this.beard.stache.length) this._beard(ctx, yaw, pitch, Lh, 'stache');
    if (sp.glasses) this._glasses(ctx, eyeAt, yaw, pitch, es, zAt);

    /* the hair in front: the mass outside the face's window (under the hairline, between the ears) */
    ctx.save();
    const hlc = _faceLine(this.hb, hair.line, yaw, pitch, 0.015), hl = hlc.pts;
    if (hl.length > 1) {
      const a = hl[0], b = hl[hl.length - 1], far = 3;
      ctx.beginPath(); ctx.rect(-far, -far, 2 * far, 2 * far);
      /* where the line goes round the far side of the head, the window runs on past the edge */
      const win = hlc.cut0 ? [[-far, far], [-far, a[1] + 0.2], [a[0] - 0.1, a[1] + 0.12]] : [[a[0], far]];   // round the back the hair runs on down to the nape
      win.push(...(hl.length > 2 ? _cmr(hl, 4) : hl));
      win.push(...(hlc.cut1 ? [[b[0] + 0.1, b[1] + 0.12], [far, b[1] + 0.2], [far, far]] : [[b[0], far]]));
      ctx.moveTo(win[0][0], win[0][1]); for (const q of win) ctx.lineTo(q[0], q[1]); ctx.closePath();
      ctx.clip('evenodd');
    }
    _cel(ctx, mass, hc, Lh(1.2));
    /* inside the mass: a curl's swirl, the part, a band of light */
    ctx.save(); ctx.beginPath(); mass(); ctx.clip();
    ctx.lineCap = 'round';
    if (hair.curls) {
      ctx.strokeStyle = _fsh(hc, 0.28); ctx.lineWidth = 0.014;
      for (const b of hair.blobs) {
        if (!b[7]) continue;
        const e = _blob(b, yaw, pitch); if (e.z < 0.05) continue;
        ctx.beginPath(); ctx.arc(e.x + 0.01, e.y + 0.01, Math.min(e.rx, e.ry) * 0.55, 0.3, 2.3); ctx.stroke();
      }
    }
    if (hair.part) {
      const q = hair.part.map((p) => P([p[0], p[1], zAt(p[0], p[1]) + 0.03]));
      if (q.every((p) => p[2] > 0)) { ctx.strokeStyle = _fsh(hc, 0.35); ctx.lineWidth = 0.016; ctx.beginPath(); ctx.moveTo(q[0][0], q[0][1]); for (const p of q) ctx.lineTo(p[0], p[1]); ctx.stroke(); }
    }
    if (hair.shine && hair.shine.length > 1) {
      const q = hair.shine.map((p) => P([p[0], p[1], zAt(p[0], p[1]) + 0.04]));
      const sv = clamp(q.reduce((a, p) => a + p[2], 0) / q.length * 3);
      if (sv > 0) {
        ctx.strokeStyle = _flt(hc, 0.24); ctx.globalAlpha = 0.8 * sv; ctx.lineWidth = hair.shineW || 0.045;
        ctx.beginPath(); ctx.moveTo(q[0][0], q[0][1]);
        for (let i = 1; i < q.length - 1; i++) ctx.quadraticCurveTo(q[i][0], q[i][1], (q[i][0] + q[i + 1][0]) / 2, (q[i][1] + q[i + 1][1]) / 2);
        ctx.lineTo(q[q.length - 1][0], q[q.length - 1][1]); ctx.stroke(); ctx.globalAlpha = 1;
      }
    }
    ctx.restore();
    ctx.restore();
    /* the locks that face us, over the mass and the face's edge */
    this._locks(ctx, hair.locks || [], yaw, pitch, Lh, hc, zAt, true);
    this._ties(ctx, yaw, pitch, Lh, true);
    if (!hair.overEars) { ctx.save(); ctx.beginPath(); face(); ctx.clip(); ear(-1, true); ear(1, true); ctx.restore(); }
    ctx.restore();
  }
  /* locks: tapered ribbons through 3D points; front: draw the ones turned toward the camera, else the others */
  _locks(ctx, list, yaw, pitch, Lh, hc, zAt, front) {
    for (const lk of list) {
      const q = lk.p.map((p) => _rot([p[0], p[1], p[2] != null ? p[2] : zAt(p[0], p[1]) + 0.03], yaw, pitch));
      const zm = q.reduce((a, p) => a + p[2], 0) / q.length;
      if ((zm > -0.04) !== front) continue;
      const pts = _cmr(q, 8), n = pts.length, Lp = [], Rp = [];
      const tip = lk.tip != null ? lk.tip : 0.15;
      for (let i = 0; i < n; i++) {
        const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n - 1, i + 1)];
        let tx = b[0] - a[0], ty = b[1] - a[1]; const d = Math.hypot(tx, ty) || 1; tx /= d; ty /= d;
        const u = i / (n - 1), w = lk.w * 0.5 * lerp(1, tip, u) * (u < 0.12 ? 0.7 + u * 2.5 : 1);
        Lp.push([pts[i][0] - ty * w, pts[i][1] + tx * w]); Rp.push([pts[i][0] + ty * w, pts[i][1] - tx * w]);
      }
      const e = pts[n - 1], we = Math.hypot(Lp[n - 1][0] - e[0], Lp[n - 1][1] - e[1]), ea0 = Math.atan2(Lp[n - 1][1] - e[1], Lp[n - 1][0] - e[0]);
      const t0 = pts[n - 2], tdir = Math.atan2(e[1] - t0[1], e[0] - t0[0]), turn = Math.sin(tdir - ea0) > 0 ? 1 : -1;
      const capPts = []; for (let k = 1; k < 6; k++) { const an = ea0 + turn * Math.PI * k / 6; capPts.push([e[0] + Math.cos(an) * we, e[1] + Math.sin(an) * we]); }
      const path = () => _poly(ctx, Lp.concat(capPts, Rp.slice().reverse()));
      const col = lk.dark ? _fsh(hc, 0.12 * lk.dark) : hc;
      if (!front) { _cel(ctx, path, _fsh(col, 0.08), Lh(0.9)); continue; }
      /* in front a lock is the mass's own colour (a cel crescent on every lock reads as dark spikes);
         one soft seam on its shaded side parts it from its neighbour */
      ctx.beginPath(); path(); ctx.fillStyle = col; ctx.fill();
      const seam = Lh(1)[0] > 0 ? Lp : Rp, a0 = Math.round(n * 0.15), a1 = Math.round(n * 0.85);
      ctx.beginPath(); ctx.moveTo(seam[a0][0], seam[a0][1]); for (let i = a0 + 1; i <= a1; i++) ctx.lineTo(seam[i][0], seam[i][1]);
      ctx.lineWidth = 0.012; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.strokeStyle = _fsh(hc, 0.16); ctx.globalAlpha = 0.7; ctx.stroke(); ctx.globalAlpha = 1;
    }
  }
  /* hair ties: a ponytail's or a bunch's band */
  _ties(ctx, yaw, pitch, Lh, front) {
    const hair = this.hair, ts = hair.ties || (hair.tie ? [hair.tie] : []);
    const col = this.sp.hair.tieColor || '#e0566b';
    for (const p of ts) {
      const q = _rot(p, yaw, pitch);
      if (!front || q[2] < -0.1) continue;                        // a band seen only from the side; behind, the hair hides it
      _cel(ctx, () => _ell(ctx, q[0], q[1], 0.035, 0.05), col, Lh(0.3));
    }
  }
  /* glasses: a frame round each eye, the bridge, the arm back to the ear as the head turns */
  _glasses(ctx, eyeAt, yaw, pitch, es, zAt) {
    const g = this.sp.glasses, col = g.color || '#2a2324', lw = (g.weight || 1) * 0.018;
    const rw = 0.105 * (g.size || 1) * es / 1.15, rh = 0.082 * (g.size || 1) * es / 1.15, round = g.shape === 'round';
    ctx.lineWidth = lw; ctx.strokeStyle = col; ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    const inner = {};
    for (const sg of [-1, 1]) {
      const e = eyeAt[sg]; if (!e) continue;
      const q0 = _rot([sg * 0.165, 0.065, zAt(sg * 0.165, 0.065) + 0.03], yaw, pitch), q = [e.q[0], e.q[1] + 0.008, q0[2]];
      const w = rw * e.v;
      ctx.beginPath();
      if (round) _ell(ctx, q[0], q[1], w, rh);
      else { const r = Math.min(w, rh) * 0.45; ctx.roundRect(q[0] - w, q[1] - rh, 2 * w, 2 * rh * 0.95, r); }
      ctx.fillStyle = 'rgba(255,255,255,0.12)'; ctx.fill(); ctx.stroke();
      inner[sg] = [q[0] - sg * w * Math.cos(yaw), q[1] - rh * 0.25];
      const ny = Math.sin(yaw);
      if (sg * ny < -0.25) {                                        // the arm on the side we see, back to the ear
        const ear = _rot([sg * 0.405, -0.02, 0.0], yaw, pitch), ox = Math.sign(ear[0] - q[0]) || sg;
        ctx.beginPath(); ctx.moveTo(q[0] + ox * w, q[1] - rh * 0.55); ctx.lineTo(ear[0], ear[1]); ctx.stroke();
      }
    }
    if (inner[-1] && inner[1]) {
      ctx.beginPath(); ctx.moveTo(inner[-1][0], inner[-1][1]); ctx.quadraticCurveTo((inner[-1][0] + inner[1][0]) / 2, inner[-1][1] - 0.025, inner[1][0], inner[1][1]); ctx.stroke();
    }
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
    const ir = h * (this.sp.eyes && this.sp.eyes.iris_r || 0.52), sq = Math.min(1, w / (h * 1.1));
    const gx = clamp(k.look[0] + Math.sin(k.yaw) * 0.35, -1, 1) * w * 0.2, gy = k.look[1] * h * 0.15;
    const ix = x + gx, iy = y + gy + h * 0.04;
    ctx.beginPath(); _ell(ctx, ix, iy, ir * sq, ir); ctx.fillStyle = k.iris; ctx.fill();
    ctx.beginPath(); _ell(ctx, ix, iy, ir * 0.5 * sq, ir * 0.5); ctx.fillStyle = FLATK.ink; ctx.fill();
    ctx.beginPath(); _ell(ctx, ix - ir * 0.3 * sq, iy - ir * 0.32, ir * 0.26, ir * 0.26); ctx.fillStyle = '#ffffff'; ctx.fill();
    ctx.beginPath(); _ell(ctx, ix + ir * 0.32 * sq, iy + ir * 0.3, ir * 0.11, ir * 0.11); ctx.fill();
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
      if (!this.beard) { ctx.beginPath(); _ell(ctx, x, y + 0.042 + sm * 0.01, W * 0.2, 0.01); ctx.fillStyle = _fsh(skin, 0.1); ctx.globalAlpha = 0.6; ctx.fill(); ctx.globalAlpha = 1; }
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
let _flatCanvas = null, _flatScratch = null, _flatRim = null;

/* a figure lit as part of the scene, not a sticker laid on it: a thin rim of back light down its edge away from the key
   (the backdrop's light catching the silhouette, which parts it from a dark background and gives it depth), and its
   legs a little darker toward the floor, as the light falls off from above. Drawn inside the figure's own outline,
   after the figure, on its own canvas. o.rim false (or a person's rim false) leaves the figure flat */
function _flatLight(fc, view, p, s, o) {
  if (o.rim === false || p.rim === false) return;
  if (!_flatRim) { _flatRim = document.createElement('canvas'); _flatRim.width = W; _flatRim.height = H; }
  const rc = _flatRim.getContext('2d'), Ld = p.light || o.light || [-0.8, -0.6];
  const kx = Ld[0] < 0 ? -1 : 1, w = clamp(0.013 * s, 3, 16) * (W / 1080);
  rc.globalCompositeOperation = 'source-over'; rc.filter = 'none'; rc.clearRect(0, 0, W, H);
  rc.drawImage(fc.canvas, 0, 0);
  rc.globalCompositeOperation = 'destination-out'; rc.drawImage(fc.canvas, kx * w, -0.25 * w);   // what is left is the edge away from the key
  rc.globalCompositeOperation = 'source-in'; rc.fillStyle = o.rimColor || '#d8e6ff'; rc.fillRect(0, 0, W, H);
  fc.save(); fc.globalCompositeOperation = 'source-atop';
  /* the key and shadow sides first: warm toward the key, a cool shade over the far side (a figure lit evenly all
     across reads as a sticker), then the rim, soft, as light, not a pale stroke (a thin sharp one reads as a plastic halo) */
  const cx = view.project([p.at[0], p.fig.H * 0.6, p.at[1]])[0], hw = 0.3 * s;
  const gs = fc.createLinearGradient(cx + kx * hw, 0, cx - kx * hw, 0);
  gs.addColorStop(0, 'rgba(255,222,190,0.1)'); gs.addColorStop(0.45, 'rgba(255,222,190,0)');
  gs.addColorStop(0.6, 'rgba(12,16,34,0)'); gs.addColorStop(1, 'rgba(12,16,34,0.24)');
  fc.fillStyle = gs; fc.fillRect(0, 0, W, H);
  fc.filter = `blur(${(w * 0.35).toFixed(1)}px)`; fc.globalAlpha = o.rimAlpha != null ? o.rimAlpha : 0.65; fc.drawImage(_flatRim, 0, 0);
  fc.filter = 'none'; fc.globalAlpha = 1;
  const fig = p.fig, yW = view.project([p.at[0], fig.H * 0.5, p.at[1]])[1], yF = view.project([p.at[0], 0, p.at[1]])[1];
  if (yF > yW + 4) {
    const g = fc.createLinearGradient(0, yW, 0, yF);
    g.addColorStop(0, 'rgba(8,12,28,0)'); g.addColorStop(1, 'rgba(8,12,28,0.2)');
    fc.fillStyle = g; fc.fillRect(0, yW, W, Math.min(H, yF + 40) - yW);
  }
  fc.restore();
}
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
  if (fig.rb) return rigBodyPoint(fig, p, name);                     // a rigged body stands in 3D: its true point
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
    if (fig.rb) rigBodyDraw(fc, view, p, { s, t: p.t, turn, pose, light: p.light || o.light });
    else fig.draw(fc, { at: [sc[0], sc[1]], ref: [0, -refY], s, t: p.t, turn, pose, still: p.still, light: p.light || o.light });
    _flatLight(fc, view, p, s, o);
    ctx.save();
    if (o.filter) ctx.filter = o.filter;
    ctx.drawImage(_flatCanvas, 0, 0);
    ctx.restore();
  }
}
