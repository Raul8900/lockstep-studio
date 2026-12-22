'use strict';
/* =====================================================================
   flat.js: the cast of toon people, and how they stand in the 3D world.

   A person is a toon head drawn in 2D (toon.js: a clean vector face that turns, talks and blinks) on an
   artist-made rigged 3D body (rigbody.js: a VRM model from assets/bodies, posed in code, toon-shaded in the
   person's own colours). Explainer channels and apps draw theirs this way (Kurzgesagt, Duolingo): flat colour,
   one shade tone, a big friendly head, eyes with one highlight, and a mouth that is drawn, not modelled, so it
   can say any word. The older code-drawn bodies are gone: every person stands on a rigged body.

     const sam = await flatPerson('sam');                   // project/people/flat/sam.json (design "toon")
     flatStage(ctx, view, [{ fig: sam, at: [0, 0], face: 0, pose, t }]);   // after view3d drew the frame

   Space: the figure's metres, origin between the feet. turn: -1 (profile facing screen left) .. 0 (facing the
   camera) .. 1 (profile facing screen right); the head turns further by pose.head.turn.

   - Talking: speech (the narration's word timings, or flatSay for a line of its own) gives a viseme for
     every letter (the Preston Blair mouth set: rest, MBP, A, E, I, O, U, FV, L, etc), eased from one to
     the next. Blinks come by themselves, every 2.5 to 5 s, never on a still's time if the scene asks.
   - Poses are angles in degrees: arms { a: from straight down, outward; e: elbow bend, forearm toward
     the body and up; w: wrist }, the hips shift and tilt, the shoulders tilt back, the head turns, rolls
     and nods. Arms are named by the side of the screen they are on when the figure faces the camera
     ('l' is the figure's right arm). rigbody.js turns these into the body's bones.
   - Hands (rigbody.js): hand 'cup' (holds a paper coffee cup), 'open' (a talking hand, palm up), 'point'
     (points the index); any other hand hangs relaxed. rest: 'belly' lays a hand on the belly.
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

/* ---------- the figure ---------- */
async function flatPerson(name) {
  const r = await fetch(`project/people/flat/${name}.json`);
  if (!r.ok) throw new Error(`flat person '${name}': people/flat/${name}.json not found`);
  const sp = await r.json();
  if (sp.design && sp.design !== 'toon') throw new Error(`flat person '${name}': design "${sp.design}" was removed; people are "toon" (a toon head on a rigged body)`);
  sp.design = 'toon';
  /* every person stands on an artist-rigged body (rigbody.js, assets/bodies): "body3d" picks the model, else a
     woman's or a man's by build */
  if (!sp.body3d || typeof sp.body3d !== 'object') sp.body3d = { model: sp.build === 'f' ? 'pixiv-woman.vrm' : 'vroid-man-shirt.vrm' };
  if (typeof T3 === 'undefined' || !T3) throw new Error(`flat person '${name}': people stand on rigged 3D bodies, which need the 3D world (load the scene's 3D kit and draw with view3d/world3d)`);
  const fig = new ToonFigure(sp, name);
  await Promise.all([rigBodyLoad(fig), rigAnimLoad()]);           // (the clips a person.act plays: rigbody.js)
  return fig;
}

/* ---------- standing in the 3D world ----------
   flatStage(ctx, view, people): draw flat people into a frame view3d just drew. view: what view3d returned
   (its camera and project()). people: [{ fig, at: [x, z], face: radians (the way they face, as world3d's
   turn), pose, t, still }]. Each stands as a cut-out facing the camera at its spot on the floor, at its
   true size for that camera, turned by the angle between where it faces and where the camera is, with a
   soft shadow on the floor; nearer people are drawn over farther ones. */
let _flatCanvas = null, _flatRim = null;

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
/* where a point of a person (e.g. 'hand.l') is in the world, for a camera { from, to }: to frame a close
   shot on a hand or a prop */
function flatPoint(fig, p, cam, name) {
  return rigBodyPoint(fig, p, name);                                   // the rigged body stands in 3D: its true point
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
    /* the turn: the angle between where they face and the way to the camera */
    const { turn, pose } = _flatPose(p, [cp.x, cp.y, cp.z]);
    fc.clearRect(0, 0, W, H);
    rigBodyDraw(fc, view, p, { s, t: p.t, turn, pose, light: p.light || o.light, still: p.still });
    _flatLight(fc, view, p, s, o);
    ctx.save();
    if (o.filter) ctx.filter = o.filter;
    ctx.drawImage(_flatCanvas, 0, 0);
    ctx.restore();
  }
}
