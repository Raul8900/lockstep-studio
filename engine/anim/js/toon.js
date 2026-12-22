/* =====================================================================
   toon.js: the cast's toon heads (design "toon" in a people/flat/<name>.json), drawn as clean vector shapes
   on an artist-rigged 3D body (rigbody.js draws the body and asks this file for the head: _rig, _head).
   What makes the face read well, after many rounds:
   - a stylised adult: the head about a fifth of the height;
   - a face kept simple: dark oval eyes with one highlight, short thick brows, a small nose that
     only shows as a shade (and breaks the outline when turned), a mouth line that opens to talk;
   - one smooth convex head (a single tapered shape, turned in 3D and outlined), never a union of blobs;
   - hair as one clean silhouette behind the head and one piece over it, cut by a hairline
     that is data per style (so a fringe, a part or long sides are a few numbers);
   - one light from the upper left: each shape a base colour with a thin shade on its far side.
   - hats (TOON_HAT) as a crown on a brim, sitting on the hair and drawn over it, the brim's shadow on the brow;
   - beards and moustaches as one mass each in the beard's colour (TOON_BEARD, TOON_MOUS): the beard below a cheek line
     with a gap for the lower lip, the moustache over the upper lip only, so a talking mouth still reads.
   The code-drawn toon body that used to sit under the head is gone: every person stands on a rigged body.
   Units: figure metres, x right, y down, the ground at y = 0 (so the head is near y = -H).
   ===================================================================== */

function _hull(P) {                                              // convex hull of 2D points (monotone chain), counter-clockwise
  const p = P.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]), cr = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const lo = [], up = [];
  for (const q of p) { while (lo.length > 1 && cr(lo[lo.length - 2], lo[lo.length - 1], q) <= 0) lo.pop(); lo.push(q); }
  for (let i = p.length - 1; i >= 0; i--) { const q = p[i]; while (up.length > 1 && cr(up[up.length - 2], up[up.length - 1], q) <= 0) up.pop(); up.push(q); }
  return lo.slice(0, -1).concat(up.slice(0, -1));
}
function _fade(hex) {                                            // the same colour, fully transparent (for a gradient that fades it out)
  const h = hex.replace('#', ''), n = parseInt(h.length === 3 ? h.split('').map((x) => x + x).join('') : h.slice(0, 6), 16);
  return 'rgba(' + (n >> 16 & 255) + ',' + (n >> 8 & 255) + ',' + (n & 255) + ',0)';
}

const TOON_BUILD = {
  m: { head: 0.228, shW: 0.13, waistW: 0.088, hipW: 0.094, arm: 0.046, fore: 0.04, thigh: 0.05, knee: 0.038, ankle: 0.028, hand: 0.08,
    face: { Wc: 0.4, chinW: 0.25, jawK: 2.3, Dc: 0.46, eyeY: 0.075, eyeX: 0.16, eye: [0.052, 0.07], browY: -0.065, noseY: 0.205, mouthY: 0.315, mouthW: 0.15 } },
  f: { head: 0.236, shW: 0.104, waistW: 0.068, hipW: 0.097, arm: 0.039, fore: 0.034, thigh: 0.047, knee: 0.034, ankle: 0.024, hand: 0.071,
    face: { Wc: 0.385, chinW: 0.17, jawK: 1.55, Dc: 0.45, eyeY: 0.08, eyeX: 0.155, eye: [0.05, 0.068], browY: -0.06, noseY: 0.205, mouthY: 0.305, mouthW: 0.13 } },
};

/* hair styles: a hairline (pairs [azimuth, y] from the front, 0, round to the back, PI; y in head units, down)
   for the right side, mirrored unless `left` is given; th: thickness over the skull; vol: extra height on top;
   extra: points [x, y, z] the silhouette takes in (a quiff, a bun); hang: long hair below the head
   [y, half width, half depth] (behind the shoulders); part: the side the parting is on (-1, 1, 0 none) */
const TOON_HAIR = {
  quiff: { th: 0.05, vol: 0.07, sideK: 0.35, line: [[0, -0.3], [0.35, -0.29], [0.7, -0.24], [1.1, -0.12], [1.32, 0.06], [1.5, -0.02], [1.75, 0.1], [2.4, 0.26], [Math.PI, 0.32]],
    extra: [[0.1, -0.6, 0.3], [-0.12, -0.61, 0.18], [0.24, -0.56, 0.22]], part: -1, strands: 2 },
  swept: { th: 0.06, vol: 0.035, sideK: 0.3, line: [[0, -0.2], [0.3, -0.25], [0.7, -0.22], [1.1, -0.1], [1.32, 0.05], [1.5, -0.02], [1.75, 0.08], [2.4, 0.24], [Math.PI, 0.3]],
    left: [[0, -0.19], [0.22, -0.16], [0.5, -0.16], [0.8, -0.15], [1.1, -0.08], [1.32, 0.05], [1.5, -0.02], [1.75, 0.08], [2.4, 0.24], [Math.PI, 0.3]],
    part: 1, strands: 0,
    locks: [{ p: [[0.5, -0.52], [0.15, -0.42], [-0.3, -0.22], [-0.68, -0.08]], w: 0.34, lift: 0.07, shine: true },
      { p: [[0.68, -0.47], [0.38, -0.36], [0.02, -0.22], [-0.26, -0.14]], w: 0.28, lift: 0.05, tip: 0.55 },
      { p: [[0.85, -0.4], [0.58, -0.31], [0.32, -0.24], [0.14, -0.21]], w: 0.22, lift: 0.03, tip: 0.5, shine: true },
      { p: [[0.0, -0.56], [-0.7, -0.5], [-1.25, -0.36]], w: 0.24, lift: 0.015, tip: 0.8 },
      { p: [[0.55, -0.54], [1.1, -0.46], [1.55, -0.3]], w: 0.22, lift: 0.01, tip: 0.8 }] },
  crop: { th: 0.05, vol: 0.06, sideK: 0.35, line: [[0, -0.28], [0.4, -0.27], [0.75, -0.22], [1.1, -0.1], [1.32, 0.05], [1.5, -0.02], [1.75, 0.08], [2.4, 0.24], [Math.PI, 0.3]], part: 0 },
  curly: { th: 0.08, vol: 0.12, line: [[0, -0.27], [0.4, -0.26], [0.75, -0.2], [1.1, -0.08], [1.32, 0.05], [1.5, -0.02], [1.75, 0.08], [2.4, 0.25], [Math.PI, 0.3]], part: 0, bumps: 9 },
  long: { th: 0.04, vol: 0.05, line: [[0, -0.26], [0.22, -0.24], [0.48, -0.12], [0.78, 0.08], [1.1, 0.42], [1.38, 0.95], [1.65, 1.35], [Math.PI, 1.35]],
    left: [[0, -0.26], [0.28, -0.22], [0.52, -0.12], [0.8, 0.05], [1.1, 0.42], [1.38, 0.95], [1.65, 1.35], [Math.PI, 1.35]],
    hang: [[0.3, 0.42, 0.32], [0.8, 0.42, 0.26], [1.25, 0.41, 0.22], [1.42, 0.35, 0.17]], part: 1, strands: 0,
    locks: [{ p: [[0.25, -0.5], [0.55, -0.3], [0.9, 0.0], [1.15, 0.4], [1.2, 0.85]], w: 0.3, lift: 0.05, shine: true, clear: 1.36 },
      { p: [[0.18, -0.5], [-0.25, -0.4], [-0.62, -0.24], [-0.95, 0.08], [-1.15, 0.6], [-1.2, 1.0]], w: 0.32, lift: 0.06, shine: true, clear: 1.36 },
      { p: [[1.2, 0.3], [1.25, 0.8], [1.2, 1.2]], w: 0.3, sym: true, maxYaw: 0.3, clear: 1.36 },
      { p: [[1.6, 0.6], [1.6, 1.2], [1.55, 1.58]], w: 0.38, back: true, sym: true },
      { p: [[2.1, 0.7], [2.1, 1.3], [2.05, 1.62]], w: 0.42, back: true, sym: true },
      { p: [[2.8, 0.7], [2.8, 1.3], [2.8, 1.6]], w: 0.42, back: true, sym: true }] },
  bob: { th: 0.05, vol: 0.05, line: [[0, -0.12], [0.25, -0.13], [0.5, -0.08], [0.8, 0.08], [1.1, 0.42], [1.35, 0.56], [Math.PI, 0.54]],
    hang: [[0.3, 0.45, 0.34], [0.5, 0.44, 0.3], [0.58, 0.4, 0.26]], part: 0, strands: 0, fringe: true,
    locks: [{ p: [[-0.45, -0.42], [-0.5, -0.25], [-0.57, -0.115]], w: 0.25, tip: 0.6 }, { p: [[-0.25, -0.45], [-0.29, -0.25], [-0.33, -0.1]], w: 0.25, tip: 0.6 },
      { p: [[-0.05, -0.46], [-0.08, -0.25], [-0.11, -0.105]], w: 0.25, tip: 0.6 }, { p: [[0.15, -0.46], [0.14, -0.25], [0.12, -0.11]], w: 0.25, tip: 0.6 },
      { p: [[0.35, -0.45], [0.37, -0.25], [0.38, -0.105]], w: 0.25, tip: 0.6 }, { p: [[0.55, -0.42], [0.6, -0.25], [0.63, -0.12]], w: 0.24, tip: 0.6 },
      { p: [[1.15, 0.0], [1.17, 0.3], [1.05, 0.56]], w: 0.3, tip: 0.85, sym: true, clear: 1.3 },
      { p: [[1.65, 0.1], [1.65, 0.4], [1.52, 0.62]], w: 0.32, tip: 0.85, sym: true, clear: 1.3 }] },
  ponytail: { th: 0.055, vol: 0.06, line: [[0, -0.27], [0.35, -0.26], [0.7, -0.18], [1.1, -0.04], [1.32, 0.08], [1.5, -0.02], [1.75, 0.12], [2.4, 0.3], [Math.PI, 0.36]],
    tail: true, part: 1, strands: 1 },
};

/* beards and moustaches: a beard is a mass on the lower face, grown out from the skin by `th` (more toward the chin)
   and hanging `len` below the chin, its top edge a cheek line that runs from the sideburn (joined to the hair in
   front of the ear) down to the mouth's corners; `w` is how wide it stays below the chin (1 square, 0.4 a spade,
   0.2 a point). A gap is kept round the lips (the lower lip shows), and the moustache is drawn after the mouth, over
   the upper lip only, so a talking mouth always reads. stubble is only a shade over the same area.
   mous: the moustache's shape (null none): its outline as [x, y] on the face, the right half, from the philtrum
   over the lip and back (x in head units from the middle, y from the mouth line, negative up). */
const TOON_MOUS = {
  short: [[0, -0.062], [0.05, -0.068], [0.1, -0.05], [0.135, -0.012], [0.118, 0.006], [0.07, -0.012], [0.02, -0.014], [0, -0.006]],
  full: [[0, -0.07], [0.055, -0.078], [0.115, -0.058], [0.158, -0.012], [0.165, 0.02], [0.13, 0.012], [0.075, -0.006], [0.025, -0.01], [0, -0.004]],
  walrus: [[0, -0.075], [0.06, -0.083], [0.13, -0.06], [0.175, -0.01], [0.18, 0.04], [0.14, 0.03], [0.08, 0.004], [0.03, 0.002], [0, 0.008]],
  handlebar: [[0, -0.066], [0.06, -0.074], [0.13, -0.05], [0.2, -0.045], [0.245, -0.09], [0.265, -0.075], [0.235, -0.02], [0.15, -0.002], [0.07, -0.01], [0.02, -0.012], [0, -0.006]],
};
const TOON_BEARD = {
  stubble: { stubble: true, mous: null, top: 0.0 },
  short: { th: 0.03, len: 0.03, w: 0.75, mous: 'short', top: 0.0 },
  boxed: { th: 0.045, len: 0.08, w: 0.85, mous: 'full', top: 0.0 },
  full: { th: 0.06, len: 0.17, w: 0.55, mous: 'full', top: -0.01, clumps: 3 },
  long: { th: 0.065, len: 0.34, w: 0.42, mous: 'walrus', top: -0.01, clumps: 4 },
  goatee: { th: 0.03, len: 0.07, w: 0.5, mous: 'short', chin: true },
  moustache: { none: true, mous: 'full' },
};

/* hats: a crown (a solid of revolution: [height above the band, radius factor] pairs up from the band) on a brim
   (an ellipse round the band, `brim` wide, its sides `curl` up), sitting on the hair at the band's height `y`
   (head units, negative up) and tipped `tilt` radians forward; `peak` gives a cap a visor at the front only,
   `dent` pinches a fedora's crown, `band` is the ribbon's height. Colours from the person's hat spec. */
const TOON_HAT = {
  top: { y: -0.24, crown: [[0, 1], [0.25, 0.98], [0.48, 1.03], [0.5, 1.03]], flat: true, brim: 0.17, curl: 0.06, band: 0.11, color: '#1f1d1f', bandColor: '#121012' },
  bowler: { y: -0.24, crown: [[0, 1], [0.1, 1.0], [0.2, 0.94], [0.28, 0.8], [0.34, 0.56], [0.37, 0.25], [0.375, 0]], brim: 0.12, curl: 0.06, band: 0.06, color: '#26221f', bandColor: '#161311' },
  fedora: { y: -0.24, crown: [[0, 1], [0.16, 0.96], [0.27, 0.86], [0.31, 0.62], [0.29, 0]], dent: 0.08, brim: 0.2, curl: 0.0, droop: 0.05, band: 0.07, color: '#5a4a3c', bandColor: '#2a211b' },
  boater: { y: -0.24, crown: [[0, 1], [0.2, 1.0], [0.22, 1.0]], flat: true, brim: 0.24, curl: 0, band: 0.09, color: '#e2c98a', bandColor: '#2f3b5c' },
  hard: { y: -0.23, crown: [[0, 1.06], [0.06, 1.05], [0.14, 0.98], [0.22, 0.84], [0.29, 0.62], [0.33, 0.34], [0.345, 0]], brim: 0.09, curl: 0.03, band: 0.03, color: '#7a5a36', bandColor: '#4e3920' },
  cap: { y: -0.22, crown: [[0, 1.04], [0.08, 1.07], [0.16, 0.98], [0.22, 0.74], [0.24, 0]], fwd: 0.06, peak: 0.2, brim: 0, band: 0, color: '#6c6458' },
};

class ToonFigure {
  constructor(spec, name) {
    this.sp = spec; this.name = name;
    this.H = spec.height || 1.72;
    this.B = Object.assign({}, TOON_BUILD[spec.build] || TOON_BUILD.m, spec.body || {});
    this.F = Object.assign({}, this.B.face, spec.face || {});
    this.hair = Object.assign({}, TOON_HAIR[spec.hair.style] || TOON_HAIR.crop, spec.hair);
    if (spec.beard) {
      const bd = typeof spec.beard === 'string' ? { style: spec.beard } : spec.beard;
      if (!TOON_BEARD[bd.style]) throw new Error(`toon person '${name}': beard style "${bd.style}" is not one of ${Object.keys(TOON_BEARD).join(', ')}`);
      this.beard = Object.assign({}, TOON_BEARD[bd.style], bd);
      if (this.beard.mous && !TOON_MOUS[this.beard.mous]) throw new Error(`toon person '${name}': moustache "${this.beard.mous}" is not one of ${Object.keys(TOON_MOUS).join(', ')}`);
    } else this.beard = null;
    if (spec.hat) {
      const ht = typeof spec.hat === 'string' ? { style: spec.hat } : spec.hat;
      if (!TOON_HAT[ht.style]) throw new Error(`toon person '${name}': hat style "${ht.style}" is not one of ${Object.keys(TOON_HAT).join(', ')}`);
      this.hat = Object.assign({}, TOON_HAT[ht.style], ht);
    } else this.hat = null;
    this.seed = [...name].reduce((a, c) => a + c.charCodeAt(0), 0);
    this.track = null;
    this._pts = {};
  }
  say(words) { this.track = flatSpeech(words); return this; }
  /* the head: its height in metres, and where the skull's top and the chin are */
  _hm() { const H = this.H, hh = this.B.head * H, top = H * 0.985; return { hh, top, cy: top - hh / 2 }; }
  height(name) {
    const H = this.H, m = this._hm();
    return { top: H, head: m.cy, eyes: m.cy - this.F.eyeY * m.hh, chin: m.top - m.hh, chest: 0.6 * H, hips: 0.42 * H, feet: 0 }[name];
  }
  /* ---------- the skeleton ---------- */
  _rig(pose, turn) {
    const H = this.H, B = this.B, f = this.sp.build === 'f';
    const yb = clamp(turn + _rad(pose.turn) / (Math.PI / 2), -1, 1) * Math.PI / 2;
    const c = Math.cos(yb), s = Math.sin(yb), wf = Math.hypot(c, 0.56 * s);
    const hs = (pose.shift || 0) * 1.35 * H, m = this._hm();          // (the shift reads at a glance: a timid one only looks like a slant)
    const shY = -(0.985 - this.B.head - (f ? 0.018 : 0.024)) * H, hipY = -0.42 * H, crotch = -0.385 * H;
    const tiltR = _rad(pose.tilt);                               // the hips tilt down to the side they shift to; the shoulders tilt back
    const cx = hs * 0.35;                                         // the chest sits over the feet more than the hips do
    /* body space: X to the figure's side (sg = +1 is screen right when facing us), Y down, Z toward the camera when
       facing us. A point in it lands on screen at x = cx + X c + Z s; its depth (toward the camera) is -X s + Z c */
    const P3 = (X, Y, Z) => [cx + X * c + Z * s, Y];
    const dep = (X, Z) => -X * s + Z * c;
    /* the shoulder joint sits just inside the torso's side, a little behind its middle, so turned side on the near
       arm hangs from the middle of the body (not from its back edge) and the far one goes behind the chest */
    const sh3 = (sg) => [sg * (B.shW * H - B.arm * H * 0.62), shY + 0.032 * H - sg * Math.sin(-tiltR * 0.5) * B.shW * H, 0.1 * 0.56 * B.shW * H];
    const shJ = (sg) => { const q = sh3(sg); return P3(q[0], q[1], q[2]); };
    const hy = clamp(yb + _rad(pose.head && pose.head.turn), -0.82, 0.82);   // the head cheats to the camera: never past a deep three-quarter, so the face always reads
    const legs = pose.legs || {};
    /* a walk (pose.walk: the cycle's phase, a number that grows by 1 a stride pair; or { phase, stride, swing }): each
       foot steps forward and back along the way the body faces, the swinging foot lifts, the body rises over the
       standing leg, and each arm swings against its own side's leg */
    const W = pose.walk == null ? null : (typeof pose.walk === 'number' ? { phase: pose.walk } : pose.walk);
    const gait = W ? { ph: 2 * Math.PI * (W.phase || 0), stride: (W.stride != null ? W.stride : 0.12) * H, swing: W.swing != null ? W.swing : 40 } : null;
    if (gait) gait.bob = -0.012 * H * Math.cos(gait.ph) ** 2 + 0.006 * H;
    const step = (sg) => {                                        // the foot's travel forward (Z) and its lift, for leg sg
      if (!gait) return [0, 0];
      const k = sg > 0 ? 1 : -1, z = k * gait.stride * Math.sin(gait.ph), v = k * Math.cos(gait.ph);
      return [z, 0.045 * H * Math.max(0, v) ** 1.5];
    };
    const foot = (sg) => {
      const L = legs[sg < 0 ? 'l' : 'r'] || {};
      const x0 = (L.x != null ? L.x : sg * 0.045) * H;            // the spec's foot offsets are in H, screen side, facing the camera
      const fx = x0 * Math.abs(c) + (gait ? 0 : (sg * s > 0 ? 1 : -1) * Math.abs(s) * Math.abs(x0) * 0.8);   // turned, a step reads along the floor (a walk makes its own steps)
      const [z, lift] = step(sg);
      return [hs * 0.2 + fx + z * s, -lift - (gait ? gait.bob : 0), z, lift];   // the bob is undone, so a standing foot stays on the floor
    };
    return { yb, c, s, wf, f, H, hs, shY, hipY, crotch, cx, shJ, sh3, P3, dep, gait, headYaw: hy, near: s >= 0 ? 1 : -1, foot, tiltR,
      neck: [cx + s * 0.012 * H, -(m.top - m.hh) + 0.012 * H], m };
  }

  _w(y) {                                                         // the head's half width at height y
    const F = this.F, yE = 0.02;
    if (y <= yE) return F.Wc * Math.sqrt(Math.max(0, 1 - ((y - yE) / (0.5 + yE)) ** 2));
    const t = (y - yE) / (0.5 - yE);
    let w = F.Wc - (F.Wc - F.chinW) * Math.pow(t, F.jawK);
    if (t > 0.72) w *= Math.sqrt(Math.max(0, 1 - ((t - 0.72) / 0.28) ** 2));
    return w;
  }
  _d(y) {
    const F = this.F, yE = 0.02;
    if (y <= yE) return F.Dc * Math.sqrt(Math.max(0, 1 - ((y - yE) / (0.5 + yE)) ** 2));
    const t = (y - yE) / (0.5 - yE);
    let d = lerp(F.Dc, 0.27, Math.pow(t, 1.2));
    if (t > 0.72) d *= Math.sqrt(Math.max(0, 1 - ((t - 0.72) / 0.28) ** 2));
    return d;
  }
  _zc(y) { return y <= 0.02 ? -0.03 : lerp(-0.03, 0.1, (y - 0.02) / 0.48); }
  _surf(x, y, dz = 0) { const w = this._w(y), d = this._d(y); return [x, y, this._zc(y) + d * Math.sqrt(Math.max(0, 1 - (x / Math.max(w, 1e-4)) ** 2)) + dz]; }
  _az(a, y, k = 1) { const w = this._w(y), d = this._d(y); return [w * Math.sin(a) * k, y, this._zc(y) + d * Math.cos(a) * k]; }

  _headPts(yaw, pitch, scale = 1, filter) {
    const out = [];
    for (let i = 0; i <= 40; i++) {
      const y = -0.5 + i / 40;
      for (let j = 0; j < 28; j++) {
        const a = (j / 28) * _TAU;
        if (filter && !filter(a, y)) continue;
        out.push(_rot(this._az(a, y, scale), yaw, pitch));
      }
    }
    return out;
  }

  _hairline(a) {                                                  // the hairline's height at azimuth a (0 front, + the figure's left = screen right)
    const hd = this.hair, tab = a < 0 && hd.left ? hd.left : hd.line;
    let u = Math.abs(a); if (u > Math.PI) u = _TAU - u;
    let i = 0; while (i < tab.length - 2 && tab[i + 1][0] < u) i++;
    const p = tab[i], q = tab[i + 1], v = clamp((u - p[0]) / (q[0] - p[0]));
    return lerp(p[1], q[1], v);
  }

  _head(ctx, st, pass) {
    const { rig, pose, t } = st, H = this.H, m = rig.m, F = this.F, sp = this.sp, hd = this.hair;
    const hp = pose.head || {}, yaw = rig.headYaw, pitch = _rad(hp.pitch || 0) + 0.04, c = Math.cos(yaw), sn = Math.sin(yaw);
    const skin = sp.skin, hairC = hd.color || '#3a2a22';
    const P = (p) => _rot(p, yaw, pitch);
    ctx.save();
    const nx = rig.neck[0], ny = rig.neck[1];
    ctx.translate(nx, ny); ctx.rotate(_rad(hp.roll || 0) + _rad(pose.tilt || 0) * -0.25); ctx.translate(-nx, ny * 0 - ny);
    ctx.translate(nx + sn * 0.01 * H, -m.cy); ctx.scale(m.hh, m.hh);
    if (!this._pts.head) { this._pts.head = [nx, -m.cy]; this._pts.eyes = [nx, -m.cy + F.eyeY * m.hh]; }
    /* the hair's outer silhouette: the skull grown by the hair's thickness, above the hairline, and any long lengths */
    const th = hd.th, vol = hd.vol;
    const capF = (a, y) => y < this._hairline(a) + 0.02 || y < 0.12;
    const hairPts = [];
    for (let i = 0; i <= 40; i++) {
      const y = -0.5 + i / 40;
      for (let j = 0; j < 28; j++) {
        const a = (j / 28) * _TAU; if (!capF(a, y)) continue;
        const p = this._az(a, y, 1 + this._thAt(y));
        p[1] -= vol * Math.max(0, -y - 0.05) * 2 + th * Math.max(0, -y) * 0.8;
        hairPts.push(P(p));
      }
    }
    for (const e of hd.extra || []) hairPts.push(P(e));
    for (const h of hd.hang || []) for (let j = 0; j < 20; j++) { const a = (j / 20) * _TAU; hairPts.push(P([Math.sin(a) * h[1], h[0], -0.04 + Math.cos(a) * h[2]])); }
    const hull = _smoothHull(hairPts.map((p) => [p[0], p[1]]), 96, 4);
    const hullPath = () => _spl(ctx, hull);
    const L = [-0.022, -0.016];
    if (this.hat) { ctx.save(); this._hatClip(ctx, P); }             // (restored before the hat itself is drawn)
    if (pass === 'back') {
      ctx.beginPath(); hullPath(); ctx.fillStyle = _fsh(hairC, 0.22); ctx.fill();
      this._locks(ctx, P, hairC, yaw, 'back');
      if (hd.tail) this._tail(ctx, P, hairC, yaw);
      if (this.hat) ctx.restore();
      ctx.restore(); return;
    }
    /* ears: behind the face, or over it when the head is turned to show one */
    const ear = (sgE) => {
      const a = sgE * 1.52, q = P(this._az(a, 0.13, 1.0)), f = Math.cos(a + yaw);
      return { q, f, draw: () => {
        const rx = 0.075 * Math.max(0.45, Math.abs(Math.sin(a + yaw))), ry = 0.11;
        _cel(ctx, () => _ell(ctx, q[0], q[1], rx, ry), skin, [-0.01, -0.008], _fsh(skin, 0.18));
        ctx.beginPath(); _ell(ctx, q[0] + Math.sign(q[0]) * -0.008, q[1] + 0.005, rx * 0.45, ry * 0.55); ctx.fillStyle = _fsh(skin, 0.14); ctx.fill(); } };
    };
    const ears = [ear(-1), ear(1)];
    const earHid = this._hairline(1.52) > 0.24;                    // long hair or a bob falls over the ears
    if (!earHid) for (const e of ears) if (e.f < 0.25 && e.f > -0.75) e.draw();
    /* the face */
    const face = _smoothHull(this._headPts(yaw, pitch).map((p) => [p[0], p[1]]), 90, 4);
    const facePath = () => _spl(ctx, face);
    /* the nose, in front of the face when the head is turned: it breaks the outline */
    const zN = this._surf(0, F.noseY)[2];
    const nose = [[0, F.noseY - 0.1, zN - 0.02], [0, F.noseY + 0.005, zN + 0.075], [0, F.noseY + 0.04, zN + 0.01], [0, F.noseY + 0.04, zN - 0.06]].map(P);
    _cel(ctx, facePath, skin, L, _fsh(skin, 0.14));
    if (Math.abs(sn) > 0.25) { ctx.beginPath(); _splCCW(ctx, nose.map((p) => [p[0], p[1]])); ctx.fillStyle = skin; ctx.fill(); }
    if (!earHid) for (const e of ears) if (e.f >= 0.25) e.draw();
    const vis = (x) => Math.cos(Math.asin(clamp(x / F.Wc, -1, 1)) + yaw);
    /* a turned eye is pulled in toward the face's middle, so it never sits on the outline (a stylised three-quarter) */
    const dX = (sg) => { const th = Math.asin(clamp(sg * F.eyeX / F.Wc, -1, 1)), a = th + yaw;
      if (Math.abs(a) <= 0.95) return 0; return F.Wc * Math.sin(Math.sign(a) * 0.95 - yaw) * 0.97 - sg * F.eyeX; };
    this._dX = dX; this._yaw = yaw;
    /* cheeks */
    for (const sg of [-1, 1]) {
      const v = vis(sg * 0.24); if (v < 0.15) continue;
      const q = P(this._surf(sg * 0.24, 0.2));
      ctx.save(); ctx.globalAlpha = 0.22 * clamp((v - 0.15) / 0.3); ctx.beginPath(); _ell(ctx, q[0], q[1], 0.065 * Math.max(0.5, v), 0.04); ctx.fillStyle = FLATK.blush; ctx.fill(); ctx.restore();
    }
    /* eyes and brows */
    const fx = pose.face || {}, smile = fx.smile != null ? fx.smile : (sp.expression && sp.expression.smile != null ? sp.expression.smile : 0.45);
    const blink = st.still ? 0 : _blinkAt(t, this.seed);
    const eyeC = '#1d1719', irisC = mixToHex((sp.eyes && sp.eyes.iris) || '#6b4630', '#1d1719', 0.25);
    for (const sg of [-1, 1]) {
      const ex = sg * F.eyeX + dX(sg), v = vis(ex); if (v < 0.12) continue;
      const q = P(this._surf(ex, F.eyeY)), k = Math.pow(clamp(v), 0.6);
      const rx = F.eye[0] * k, ry = F.eye[1] * (1 - blink * 0.92);
      if (ry < F.eye[1] * 0.2) {
        ctx.strokeStyle = eyeC; ctx.lineWidth = 0.018; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(q[0] - rx, q[1]); ctx.quadraticCurveTo(q[0], q[1] + 0.018, q[0] + rx, q[1]); ctx.stroke();
      } else {
        ctx.beginPath(); _ell(ctx, q[0], q[1], rx, ry); ctx.fillStyle = irisC; ctx.fill();
        ctx.beginPath(); _ell(ctx, q[0] + sn * rx * 0.12, q[1] + ry * 0.06, rx * 0.62, ry * 0.64); ctx.fillStyle = eyeC; ctx.fill();
        ctx.beginPath(); _ell(ctx, q[0] + rx * 0.32, q[1] - ry * 0.38, rx * 0.36, rx * 0.36); ctx.fillStyle = '#ffffff'; ctx.fill();
        ctx.beginPath(); _ell(ctx, q[0] - rx * 0.3, q[1] + ry * 0.32, rx * 0.14, rx * 0.14); ctx.fillStyle = 'rgba(255,255,255,0.8)'; ctx.fill();
        if (sp.build === 'f') {                                    // a lash flick at the outer corner
          const out = sg * (sn * sg > 0.3 ? 0.6 : 1);
          ctx.strokeStyle = eyeC; ctx.lineWidth = 0.014; ctx.lineCap = 'round';
          ctx.beginPath(); ctx.moveTo(q[0] + out * rx * 0.55, q[1] - ry * 0.8); ctx.quadraticCurveTo(q[0] + out * rx * 1.15, q[1] - ry * 0.8, q[0] + out * rx * 1.45, q[1] - ry * 1.12); ctx.stroke();
        }
      }
      /* the brow: a short thick stroke, its outer end a little lower */
      const bc = (sp.brows && sp.brows.color) || _fsh(hairC, 0.15), lift = (fx.brow || 0) * 0.03;
      const bw = Math.max(0.55, Math.pow(clamp(v), 0.5)), bx = sg * F.eyeX + dX(sg);
      const b0 = P(this._surf(bx - sg * 0.07 * bw, F.browY - lift + 0.005, 0.01)), b1 = P(this._surf(bx, F.browY - lift - 0.018, 0.01)), b2 = P(this._surf(bx + sg * 0.075 * bw, F.browY - lift + 0.01, 0.01));
      ctx.strokeStyle = bc; ctx.lineCap = 'round'; ctx.lineWidth = (sp.build === 'f' ? 0.028 : 0.038) * (sp.brows && sp.brows.thick || 1);
      ctx.beginPath(); ctx.moveTo(b0[0], b0[1]); ctx.quadraticCurveTo(b1[0] * 2 - (b0[0] + b2[0]) / 2, b1[1] * 2 - (b0[1] + b2[1]) / 2, b2[0], b2[1]); ctx.stroke();
    }
    /* the nose: a soft shade under its tip on the side away from the light */
    {
      const tip = nose[1], base = nose[2], side = Math.abs(sn) > 0.25 ? 0 : 1;
      ctx.save(); ctx.globalAlpha = 0.9;
      ctx.beginPath(); _ell(ctx, base[0] + 0.012 + sn * 0.01, base[1] - 0.006, 0.034 * (0.6 + 0.4 * Math.abs(c)), 0.02); ctx.fillStyle = _fsh(skin, 0.16); ctx.fill();
      if (Math.abs(sn) > 0.15 && Math.abs(sn) < 0.85) {          // three quarters: the nose's shadow side as one short line
        ctx.strokeStyle = _fsh(skin, 0.18); ctx.lineWidth = 0.012; ctx.lineCap = 'round';
        const br = nose[0]; ctx.beginPath(); ctx.moveTo(lerp(br[0], tip[0], 0.45), lerp(br[1], tip[1], 0.45)); ctx.quadraticCurveTo(tip[0], tip[1], base[0] - sn * 0.03, base[1] + 0.002); ctx.stroke();
      }
      ctx.restore();
    }
    const bc = this.beard && (this.beard.color || _fsh(hairC, 0.06));
    if (this.beard && !this.beard.none) this._beard(ctx, P, yaw, c, facePath, bc, skin);
    /* the mouth */
    {
      const mw = F.mouthW * (0.45 + 0.55 * Math.abs(c)), mc = P(this._surf(0, F.mouthY, 0.005));
      /* pose.face.open (0..1): a held open mouth (a grin, a shout, a laugh) when no line is being spoken */
      const mm = (fx.open > 0.08 && !(_mouthAt(this.track, t) || {}).open) ? { open: fx.open, wide: 1, round: 0, teeth: 1 } : _mouthAt(this.track, t);
      const lipC = mixToHex(sp.lips || '#c46a62', '#3a1a1c', 0.35);
      if (!mm || mm.open < 0.08) {
        const sm = smile * 0.035;
        ctx.strokeStyle = lipC; ctx.lineWidth = 0.02; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(mc[0] - mw / 2, mc[1] - sm); ctx.quadraticCurveTo(mc[0], mc[1] + sm * 1.4, mc[0] + mw / 2, mc[1] - sm); ctx.stroke();
      } else {
        const w = mw * (0.55 + 0.45 * mm.wide) * (1 - 0.35 * mm.round), op = 0.03 + mm.open * 0.075, sm = smile * 0.02;
        const shape = () => { ctx.moveTo(mc[0] - w / 2, mc[1] - sm); ctx.quadraticCurveTo(mc[0], mc[1] - op * 0.25, mc[0] + w / 2, mc[1] - sm);
          ctx.quadraticCurveTo(mc[0] + w * 0.35, mc[1] + op, mc[0], mc[1] + op); ctx.quadraticCurveTo(mc[0] - w * 0.35, mc[1] + op, mc[0] - w / 2, mc[1] - sm); ctx.closePath(); };
        ctx.beginPath(); shape(); ctx.fillStyle = FLATK.mouth; ctx.fill();
        ctx.save(); ctx.beginPath(); shape(); ctx.clip();
        if (mm.teeth > 0.2) { ctx.fillStyle = FLATK.teeth; ctx.fillRect(mc[0] - w, mc[1] - op, w * 2, op * 0.55); }
        ctx.beginPath(); _ell(ctx, mc[0], mc[1] + op * 1.05, w * 0.3, op * 0.5); ctx.fillStyle = FLATK.tongue; ctx.fill();
        ctx.restore();
      }
    }
    if (this.beard && this.beard.mous) this._moustache(ctx, P, c, bc);
    /* the hair over the head: the hull's part above the visible hairline, with its shadow on the forehead */
    const chain = [], chainCap = [];                              // chainCap: the same hairline kept above the cheek all the way to the edge
    const a0 = -Math.PI / 2 - yaw, a1 = Math.PI / 2 - yaw;
    for (let i = 0; i <= 64; i++) {
      const a = a0 + (a1 - a0) * i / 64;
      let aa = ((a + Math.PI) % _TAU + _TAU) % _TAU - Math.PI;
      let y = this._hairline(aa);
      if (Math.sign(aa) === Math.sign(yaw) && y > 0) y = lerp(y, Math.min(y, 0.02), clamp((Math.abs(yaw) - 0.15) / 0.35));   // the rest falls behind the face
      if (y > -0.1) {                                              // hair turned toward us frames the face, never covers it: over the face the
        const f = Math.abs(aa + yaw), cap = -0.1 + 0.16 * Math.pow(Math.min(1, f / 1.15), 2);   // hairline curves down gently toward the side,
        const u = clamp((f - 1.28) / 0.29), sm = u * u * (3 - 2 * u);                          // then falls smoothly behind the cheek near the edge
        const wF = clamp((1.75 - Math.abs(aa)) / 0.3);              // only the face's side of the ear: behind it the hair keeps its line down to the nape
        const yc = lerp(y, Math.min(y, cap), wF);
        chainCap.push(P(yc < 0.5 ? this._az(aa, yc, 1.0) : [Math.sin(aa) * 0.46, yc, -0.04 + Math.cos(aa) * 0.38]));
        y = lerp(y, lerp(Math.min(y, cap), y, sm), wF);
      } else chainCap.push(P(y < 0.5 ? this._az(aa, y, 1.0) : [Math.sin(aa) * 0.46, y, -0.04 + Math.cos(aa) * 0.38]));
      const p = y < 0.5 ? this._az(aa, y, 1.0) : [Math.sin(aa) * 0.46, y, -0.04 + Math.cos(aa) * 0.38];
      chain.push(P(p));
    }
    for (const ch of [chain, chainCap]) {
      for (let r = 0; r < 16; r++) for (let i = 1; i < ch.length - 1; i++) {   // even out the hairline's curve, rounding the corner where it turns down the cheek
        const a = ch[i - 1], b = ch[i + 1]; ch[i] = [(a[0] + 2 * ch[i][0] + b[0]) / 4, (a[1] + 2 * ch[i][1] + b[1]) / 4, ch[i][2]]; }
      if (hd.fringe) {                                            // a straight fringe: the hairline across the brow is a level line
        for (const p of ch) if (Math.abs(p[0]) < F.Wc * 0.95 && p[1] < 0.02) p[1] = Math.min(p[1], F.browY - 0.075);
      }
    }
    const regionOf = (ch) => () => {
      ctx.moveTo(ch[0][0], ch[0][1]);
      _spl(ctx, ch.map((p) => [p[0], p[1]]), false, false);
      const last = ch[ch.length - 1], o = last[0] > ch[0][0] ? 0.3 : -0.3;
      ctx.lineTo(last[0] + o, last[1]); ctx.lineTo(last[0] + o, -3);
      ctx.lineTo(ch[0][0] - o, -3); ctx.lineTo(ch[0][0] - o, ch[0][1]);
      ctx.closePath();
    };
    const region = regionOf(chain), regionCap = regionOf(chainCap);
    /* long hair and bobs: over the face the hair reaches only the capped hairline; below it the hair hangs beside
       the face, behind the cheek's outline, so the cheek keeps its curve and the two meet at the face's edge */
    const band = () => { if (earHid) { ctx.beginPath(); regionCap(); ctx.clip(); } };
    const besideFace = () => { ctx.beginPath(); ctx.rect(-5, -5, 10, 10); facePath(); ctx.clip('evenodd'); };
    ctx.save(); ctx.beginPath(); facePath(); ctx.clip(); band();
    ctx.translate(0.004, 0.014); ctx.beginPath(); region(); ctx.globalAlpha = 0.25; ctx.fillStyle = _fsh(skin, 0.3); ctx.fill();
    ctx.restore();
    ctx.save(); ctx.beginPath(); hullPath(); ctx.clip();
    for (const cut of (earHid ? [band, besideFace] : [band])) { ctx.save(); cut(); _cel(ctx, region, hairC, [-0.01, -0.01], _fsh(hairC, 0.16)); ctx.restore(); }
    /* a band of light across the crown and a couple of strands */
    band(); ctx.beginPath(); region(); ctx.clip();
    const top = P([0, -0.5 - th - vol * 0.9, 0.05]);
    ctx.strokeStyle = _flt(hairC, 0.22); ctx.globalAlpha = 0.55; ctx.lineWidth = 0.05; ctx.lineCap = 'round';
    if (!this.hat) { ctx.lineWidth = 0.035; ctx.beginPath(); ctx.arc(top[0] - 0.06, top[1] + 0.48, 0.38, -Math.PI * 0.74, -Math.PI * 0.6); ctx.stroke(); }   // (under a hat the crown is hidden)
    ctx.globalAlpha = 1;
    if (hd.strands) {
      ctx.strokeStyle = _fsh(hairC, 0.28); ctx.lineWidth = 0.014;
      const ps = (hd.part || 0) * 0.14;
      for (let k = 0; k < hd.strands; k++) {
        const r0 = P(this._az(ps * 2, -0.45, 1 + th)), r1 = P(this._az(ps * 2 + (k + 1) * 0.35 * -(hd.part || 1), -0.3 + k * 0.04, 1 + th * 0.6));
        ctx.beginPath(); ctx.moveTo(r0[0], r0[1]); ctx.quadraticCurveTo(lerp(r0[0], r1[0], 0.5) + 0.04, lerp(r0[1], r1[1], 0.5) - 0.04, r1[0], r1[1]); ctx.stroke();
      }
    }
    ctx.restore();
    if (hd.bumps) {                                               // curls: round bumps along the fringe's edge and over the crown's outline
      const bumps = [];
      for (let i = 4; i < chain.length - 4; i += 5) if (chain[i][1] < 0.02) bumps.push([chain[i][0], chain[i][1] - 0.01, 0.055]);
      const topH = hull.filter((p) => p[1] < -0.25);
      for (let i = 0; i < topH.length; i += 6) bumps.push([topH[i][0] * 0.94, topH[i][1] * 0.94 + 0.01, 0.065]);
      _cel(ctx, () => { for (const b of bumps) _ell(ctx, b[0], b[1], b[2], b[2]); }, hairC, [-0.008, -0.008], _fsh(hairC, 0.16));
    }
    this._locks(ctx, P, hairC, yaw, 'front', () => { ctx.beginPath(); ctx.rect(-5, -5, 10, 10); facePath(); ctx.clip('evenodd'); },
      () => { ctx.translate(0, 0.03); ctx.beginPath(); (earHid ? regionCap : region)(); ctx.translate(0, -0.03); ctx.clip(); },
      () => { ctx.beginPath(); hullPath(); ctx.clip(); });
    if (sp.glasses) this._glasses(ctx, P, vis, yaw);
    if (this.hat) { ctx.restore(); this._hat(ctx, P, facePath, skin); }
    ctx.restore();
  }

  /* ---------- hats: drawn over the hair, the brim's shadow on the forehead ---------- */
  _hatGeo(P) {                                                   // the hat's frame: its band's ellipse on the hair, tipped forward
    const h = this.hat, yb = h.y, tl = h.tilt || 0, ct = Math.cos(tl), st = Math.sin(tl), k0 = (1 + this.hair.th * 1.2) * 1.04 * (h.scale || 1);
    const rx = this._w(yb) * k0, rz = this._d(yb) * k0, zc = this._zc(yb) + (h.fwd || 0);
    const X = ([x, y, z]) => { const yy = y - yb, zz = z - zc; return P([x, yb + yy * ct - zz * st, zc + yy * st + zz * ct]); };
    const ring = (dy, k, n = 48, curl = 0, droop = 0, a0 = 0, a1 = _TAU) => {
      const out = [];
      for (let i = 0; i <= n; i++) {
        const a = a0 + (a1 - a0) * i / n, sa = Math.sin(a), ca = Math.cos(a);
        out.push(X([rx * k * sa, yb - dy - curl * sa * sa + droop * Math.max(0, ca) ** 2, zc + rz * k * ca]));
      }
      return out;
    };
    return { h, yb, zc, X, ring };
  }
  _hatClip(ctx, P) {                                              // hair and skull above the brim are under the hat: clip them away
    const { h, ring } = this._hatGeo(P);
    const base = h.peak ? ring(0, 1.0, 48).concat(ring(0, 1 + h.peak, 24, 0, 0, -1.0, 1.0)) : ring(0, 1 + (h.brim || 0), 48);
    const col = _hull(base.map((p) => [p[0], p[1]]).concat(base.map((p) => [p[0], p[1] - 4])));
    ctx.beginPath(); ctx.rect(-6, -6, 12, 12); _splCCW(ctx, col); ctx.clip('evenodd');
  }
  _hat(ctx, P, facePath, skin) {
    const { h, yb, zc, X, ring } = this._hatGeo(P);
    const fill = (pts, col, shade, L = [-0.012, -0.012]) => _cel(ctx, () => _splCCW(ctx, pts.map((p) => [p[0], p[1]])), col, L, shade);
    const col = h.color, dark = _fsh(col, 0.25);
    /* the brim's shadow on the forehead */
    if (h.brim || h.peak) {
      ctx.save(); ctx.beginPath(); facePath(); ctx.clip();
      const sh = h.peak ? ring(0, 1 + h.peak, 32, 0, 0, -0.9, 0.9).concat([X([0, yb, zc])]) : ring(0, 1 + h.brim, 48);
      ctx.translate(0, 0.07); ctx.globalAlpha = 0.28; ctx.beginPath(); _splCCW(ctx, _hull(sh.map((p) => [p[0], p[1]]))); ctx.fillStyle = _fsh(skin, 0.45); ctx.fill();
      ctx.restore();
    }
    /* the brim: its underside, then its top, a little above */
    if (h.brim) {
      const under = ring(-0.012, 1 + h.brim, 72, h.curl, h.droop || 0), top = ring(0.0, 1 + h.brim, 72, h.curl, h.droop || 0);
      fill(_smoothHull(under.map((p) => [p[0], p[1]]), 96, 2), _fsh(col, 0.3), _fsh(col, 0.38));
      fill(_smoothHull(top.map((p) => [p[0], p[1]]), 96, 2), col, dark);
    }
    /* the crown: rings up its profile; its outline is their hull */
    const cr = h.crown, rings = [];
    for (let i = 0; i < cr.length; i++) {
      const [dy, k] = cr[i];
      const r = ring(dy, Math.max(k, 0.001), 48);
      if (h.dent && i === cr.length - 2) for (const q of r) q[1] += h.dent * 0.3;   // (a fedora's pinch shows as a dip in its top)
      rings.push(r);
    }
    const all = [].concat(...rings);
    const hullC = _smoothHull(all.map((p) => [p[0], p[1]]), 96, 2);
    fill(hullC, col, dark, [-0.02, -0.006]);
    /* the top, where it faces up to the camera: a lighter ellipse */
    if (h.flat) {
      const tp = rings[rings.length - 1]; let f = 0, b = 0;
      for (let i = 1; i < tp.length; i++) { if (tp[i][2] > tp[f][2]) f = i; if (tp[i][2] < tp[b][2]) b = i; }
      /* seen from above, its near edge sits lower than its far edge */
      if (tp[f][1] - tp[b][1] > 0.01) { ctx.beginPath(); _splCCW(ctx, tp.map((p) => [p[0], p[1]])); ctx.fillStyle = _flt(col, 0.1); ctx.fill(); }
    }
    /* the band: the crown's strip between its foot and the band's height, over the half that faces the camera */
    if (h.band) {
      const probe = ring(0, 1, 72); let im = 0; for (let i = 1; i < probe.length; i++) if (probe[i][2] > probe[im][2]) im = i;
      const ac = (im / 72) * _TAU, kb = cr[0][1] * 1.01;
      const lo = ring(0.004, kb, 48, 0, 0, ac - Math.PI / 2, ac + Math.PI / 2), hi = ring(h.band, kb, 48, 0, 0, ac - Math.PI / 2, ac + Math.PI / 2);
      ctx.save(); ctx.beginPath(); _splCCW(ctx, hullC); ctx.clip();
      const strip = lo.concat(hi.slice().reverse());
      ctx.beginPath(); ctx.moveTo(strip[0][0], strip[0][1]); for (const q of strip) ctx.lineTo(q[0], q[1]); ctx.closePath(); ctx.fillStyle = h.bandColor || _fsh(col, 0.4); ctx.fill();
      ctx.restore();
    }
    /* a cap's peak, over the brow */
    if (h.peak) {
      const pk = ring(-0.01, 1 + h.peak, 32, 0, 0.02, -1.0, 1.0).concat(ring(0, 0.98, 32, 0, 0, 1.0, -1.0));
      fill(pk.map((p) => [p[0], p[1]]), _fsh(col, 0.08), _fsh(col, 0.3));
    }
  }

  /* ---------- beards ---------- */
  _cheekLine(a) {                                                 // the top edge of a beard at azimuth a (head units, down)
    const bd = this.beard, F = this.F, u = Math.abs(a), my = F.mouthY;
    if (bd.chin) return u < 0.42 ? my + 0.045 + 0.06 * (u / 0.42) ** 2 : 2;   // a goatee: the chin only
    if (u > 1.52) return 2;
    const side = Math.max(this._hairline(Math.sign(a || 1) * Math.min(u, 1.32)), 0.04) + 0.008;   // the sideburn: meets the hair in front of the ear
    let y;
    if (u >= 1.18) y = side;
    else if (u >= 0.55) { const v = (1.18 - u) / 0.63; y = lerp(side, my - 0.045, v * v * (3 - 2 * v)); }   // the cheek line, slanting down to the mouth
    else y = my - 0.045 + 0.02 * (1 - u / 0.55);                  // round the mouth (the moustache covers it)
    return y + (bd.top || 0);
  }
  _beard(ctx, P, yaw, c, facePath, col, skin) {
    const bd = this.beard, F = this.F;
    /* the mass: points on the skin below the cheek line, grown out, and the length hanging below the chin */
    const pts = [];
    if (!bd.stubble) {
      for (let a = -1.52; a <= 1.521; a += 0.04) {
        /* (a chin beard grows on the chin's front, not back under the jaw; a full one follows the jaw up toward the
           ear and thins there, so a turned head shows a jawline, not a slab hanging from the ear) */
        const u = Math.abs(a), sd = clamp((u - 0.7) / 0.75), side = sd * sd * (3 - 2 * sd);
        const y0 = this._cheekLine(a), yMax = bd.chin ? 0.44 : 0.5 - 0.12 * side; if (y0 > yMax - 0.01) continue;
        for (let y = y0; y <= yMax; y += 0.015) {
          const g = bd.th * lerp(0.35, 1, clamp((y - 0.1) / 0.35)) * (1 - 0.5 * side);
          pts.push(P(this._az(a, y, 1 + g)));
        }
      }
      /* below the chin: a rounded mass hanging from the jaw's front, narrowing to its `w` at the end; kept shallow
         front to back, so a turned head shows it under the chin, not as a slab down the neck */
      const yJ = 0.4, w0 = this._w(yJ) * (1 + bd.th) * (bd.chin ? 0.4 : 1), z0 = this._zc(yJ) + this._d(yJ) * (bd.chin ? 0.8 : 0.45), bottom = 0.5 + bd.len;   // (a chin beard hangs from the chin's front)
      for (let k = 0; k <= 12; k++) {
        const v = k / 12, y = lerp(yJ, bottom, v);
        const hw = w0 * lerp(1, Math.max(0.05, bd.w) * 0.6, Math.pow(v, 1.4)) * (k === 12 ? 0.9 : 1);
        const hd = lerp(0.12, 0.07, v) + bd.th, zc = lerp(z0, z0 - 0.04, v);
        for (let j = 0; j <= 16; j++) { const a = -1.5 + 3.0 * j / 16; pts.push(P([Math.sin(a) * hw, y, zc + Math.cos(a) * hd])); }
      }
    }
    /* the cheek line, across the visible half of the head, smoothed like the hairline */
    const ch = [], a0 = -Math.PI / 2 - yaw, a1 = Math.PI / 2 - yaw;
    for (let i = 0; i <= 64; i++) {
      const aa = ((a0 + (a1 - a0) * i / 64 + Math.PI) % _TAU + _TAU) % _TAU - Math.PI;
      const y = Math.min(this._cheekLine(Math.sign(aa) * Math.min(Math.abs(aa), this.beard.chin ? 9 : 1.5)), 0.62);   // (the sideburn's line carries on behind it, so smoothing never pulls it down)
      ch.push(P(y < 0.5 ? this._az(aa, y, 1.0) : [Math.sin(aa) * 0.2, y, this._zc(0.5) + Math.cos(aa) * 0.1]));
    }
    for (let r = 0; r < 10; r++) for (let i = 1; i < ch.length - 1; i++) { const p = ch[i - 1], q = ch[i + 1]; ch[i] = [(p[0] + 2 * ch[i][0] + q[0]) / 4, (p[1] + 2 * ch[i][1] + q[1]) / 4]; }
    const below = () => {
      ctx.moveTo(ch[0][0], ch[0][1]); _spl(ctx, ch.map((p) => [p[0], p[1]]), false, false);
      const l = ch[ch.length - 1], o = l[0] > ch[0][0] ? 0.4 : -0.4;
      ctx.lineTo(l[0] + o, l[1]); ctx.lineTo(l[0] + o, 3); ctx.lineTo(ch[0][0] - o, 3); ctx.lineTo(ch[0][0] - o, ch[0][1]); ctx.closePath();
    };
    /* the lips' gap: the lower lip shows between the moustache and the beard */
    const mc = P(this._surf(0, F.mouthY + 0.012, 0.01)), lw = F.mouthW * (0.45 + 0.55 * Math.abs(c)) * 0.5 + 0.022;
    const lips = () => _ell(ctx, mc[0], mc[1], lw, 0.034);
    ctx.save();
    ctx.beginPath(); below(); ctx.clip();
    ctx.beginPath(); ctx.rect(-5, -5, 10, 10); lips(); ctx.clip('evenodd');
    if (bd.stubble) {                                             // stubble: a soft shade of the beard's colour on the skin only, its top edge feathered
      ctx.beginPath(); facePath(); ctx.clip();
      ctx.fillStyle = mixToHex(col, skin, 0.3);
      for (let k = 0; k < 8; k++) {                               // (eight steps down 0.08: a soft shade, no hard edge on the cheek)
        ctx.save(); ctx.translate(0, 0.01 * k); ctx.beginPath(); below(); ctx.globalAlpha = (bd.alpha || 0.22) / 8; ctx.fill(); ctx.restore();
      }
      ctx.restore(); return;
    }
    const hull = _smoothHull(pts.map((p) => [p[0], p[1]]), 90, 4), path = () => _spl(ctx, hull);
    /* a soft shadow on the skin just above the cheek line, so the beard sits on the face, not on top of it */
    _cel(ctx, path, col, [-0.03, -0.025], _fsh(col, 0.2));
    ctx.beginPath(); path(); ctx.clip();
    if (bd.clumps) {                                              // a few soft clumps at low contrast: a beard, not carved wood
      ctx.strokeStyle = _fsh(col, 0.22); ctx.lineCap = 'round'; ctx.globalAlpha = 0.55;
      const n = bd.clumps, bot = 0.5 + bd.len;
      for (let k = 0; k < n; k++) {
        const x = (k - (n - 1) / 2) * 0.11, top = P([x * 0.9, 0.42, this._zc(0.42) + this._d(0.42) + 0.03]), end = P([x * 0.75, bot - 0.05, 0.1]);
        ctx.lineWidth = 0.014; ctx.beginPath(); ctx.moveTo(top[0], top[1]); ctx.quadraticCurveTo(lerp(top[0], end[0], 0.5) + x * 0.15, lerp(top[1], end[1], 0.5), end[0], end[1]); ctx.stroke();
      }
      ctx.globalAlpha = 1;
    }
    ctx.restore();
  }
  _moustache(ctx, P, c, col) {
    const F = this.F, shape = TOON_MOUS[this.beard.mous], sx = (0.45 + 0.55 * Math.abs(c)) * (F.mouthW / 0.15);
    const half = (sg) => shape.map(([x, y]) => [sg * x * sx, F.mouthY + y]);
    const out = half(1).concat(half(-1).reverse().slice(1, -1));    // the whole outline, round from the philtrum
    const turn = this._yaw || 0;
    const pts = out.map(([x, y]) => {                               // an end turned away is kept on the face's side of its outline
      const w = this._w(y) * 0.98, th = clamp(Math.asin(clamp(x / w, -1, 1)) + turn, -1.3, 1.3) - turn;
      return P(this._surf(w * Math.sin(th), y, 0.018));
    });
    _cel(ctx, () => _splCCW(ctx, pts.map((p) => [p[0], p[1]])), col, [-0.006, -0.008], _fsh(col, 0.2));
  }

  /* ---------- locks: tapered clumps of hair lying on the hair's shell, so a fringe, a sweep or the ends of long
     hair break the outline into points instead of one smooth helmet ---------- */
  _thAt(y) { const hd = this.hair; return hd.th * lerp(hd.sideK ?? 1, 1, clamp((-y - 0.08) / 0.27)); }   // short back and sides: thin low on the head, full on top
  _hairPt(a, y, k = 1) {                                          // a point on the hair's outer shell, head units
    const hd = this.hair, th = hd.th, vol = hd.vol;
    const sk = (yy) => { const p = this._az(a, Math.min(yy, 0.45), k * (1 + this._thAt(yy))); p[1] = yy - vol * Math.max(0, -yy - 0.05) * 2 - th * Math.max(0, -yy) * 0.8; return p; };
    if (y <= 0.3 || !hd.hang) return sk(y);
    const hg = hd.hang; let i = 0; while (i < hg.length - 2 && hg[i + 1][0] < y) i++;
    const A = hg[i], B = hg[Math.min(i + 1, hg.length - 1)], v = clamp((y - A[0]) / Math.max(1e-4, B[0] - A[0]));
    const hw = lerp(A[1], B[1], v) * k, hdp = lerp(A[2], B[2], v) * k;
    const q = [Math.sin(a) * hw, y, -0.04 + Math.cos(a) * hdp];
    return y < 0.45 ? sk(y).map((c, j) => lerp(c, q[j], (y - 0.3) / 0.15)) : q;
  }
  _locks(ctx, P, hairC, yaw, pass, faceClip, hairClip, hullClip) {
    const hd = this.hair; if (!hd.locks) return;
    const all = [];
    for (const L of hd.locks) { all.push(L); if (L.sym) all.push(Object.assign({}, L, { p: L.p.map(([a, y]) => [-a, y]), sym: false })); }
    const rotZ = (v) => _rot(v, yaw, 0)[2];
    for (const L of all) {
      if (L.maxYaw != null && Math.abs(yaw) > L.maxYaw) continue;
      const N = 14, pts = L.p, C = [], Wd = [];
      for (let i = 0; i <= N; i++) {
        const u = i / N, k = u * (pts.length - 1), j = Math.min(pts.length - 2, Math.floor(k)), v = k - j;
        const p0 = pts[Math.max(0, j - 1)], p1 = pts[j], p2 = pts[j + 1], p3 = pts[Math.min(pts.length - 1, j + 2)];
        const cr = (q) => 0.5 * (2 * p1[q] + (-p0[q] + p2[q]) * v + (2 * p0[q] - 5 * p1[q] + 4 * p2[q] - p3[q]) * v * v + (-p0[q] + 3 * p1[q] - 3 * p2[q] + p3[q]) * v * v * v);
        let a = cr(0); const y = cr(1), lift = (L.lift || 0) * Math.sin(Math.PI * Math.min(1, u * 1.3));
        if (y > -0.04) { const fa = a + yaw, need = L.clear || 1.08; if (Math.abs(fa) < need) a = lerp(a, (Math.sign(fa) || 1) * need - yaw, clamp((y + 0.04) / 0.12)); }   // off the face, as the hairline
        C.push(this._hairPt(a, y, (1 + lift + (L.out || 0)) * (u < 0.2 ? lerp(0.95, 1, u / 0.2) : 1)));
        const tip = L.tip == null ? 1 : L.tip;                     // 1: a sharp point, 0: a blunt end
        Wd.push(L.w * Math.pow(Math.max(0, 1 - u * tip), 0.75) * (u < 0.2 ? 0.45 + u * 2.75 : 1));
      }
      const mid = C[N >> 1], nrm = [mid[0], 0, mid[2] - this._zc(Math.min(0.45, mid[1]))], nz = rotZ(nrm) / (Math.hypot(nrm[0], nrm[2]) || 1);
      const isBack = L.back || nz < -0.1;
      if ((pass === 'back') !== isBack) continue;
      const lft = [], rgt = [];
      for (let i = 0; i <= N; i++) {
        const a = C[Math.max(0, i - 1)], b = C[Math.min(N, i + 1)], t = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
        const n = [C[i][0], 0, C[i][2] - this._zc(Math.min(0.45, C[i][1]))];
        let sd = [t[1] * n[2] - t[2] * n[1], t[2] * n[0] - t[0] * n[2], t[0] * n[1] - t[1] * n[0]];
        const sl = Math.hypot(sd[0], sd[1], sd[2]) || 1; sd = sd.map((x) => x / sl * Wd[i] / 2);
        lft.push(P([C[i][0] + sd[0], C[i][1] + sd[1], C[i][2] + sd[2]])); rgt.push(P([C[i][0] - sd[0], C[i][1] - sd[1], C[i][2] - sd[2]]));
      }
      const outline = lft.concat(rgt.reverse()).map((p) => [p[0], p[1]]);
      const behindFace = faceClip && L.p.some((q) => q[1] > 0.05) && Math.sign(L.p[L.p.length - 1][0]) === Math.sign(yaw) && Math.abs(yaw) > 0.15;
      if (behindFace && Math.abs(yaw) > (L.clear ? 0.2 : 0.35)) continue;   // the back mass covers it; clipped, it leaves notches along the jaw
      const base = pass === 'back' ? _fsh(hairC, 0.22) : (L.shade ? _fsh(hairC, L.shade) : hairC);
      /* a long lock that frames the face crosses it only above the eyes; below, it hangs behind the cheek */
      const frame = L.clear && pass === 'front' && hairClip && !behindFace;
      for (let k = 0; k < (frame ? 2 : 1); k++) {
        ctx.save();
        if (behindFace || k === 1) { faceClip(); if (k === 1) hullClip(); }   // below the hairline: beside the face, inside the hair's outline
        else if (frame) hairClip();                                    // over the face only as far down as the hairline
        _cel(ctx, () => _splCCW(ctx, outline), base, [-0.006, -0.007], _fsh(base, 0.2));
        if (L.shine && pass === 'front' && k === 0) {                // a streak of light along the lock
          const cs = C.slice(Math.round(N * 0.18), Math.round(N * 0.5)).map((q) => P(q));
          ctx.strokeStyle = _flt(hairC, 0.16); ctx.lineCap = 'round'; ctx.lineWidth = L.w * 0.09; ctx.globalAlpha = 0.45;
          ctx.beginPath(); _spl(ctx, cs.map((q) => [q[0] - 0.006, q[1] - 0.004]), false); ctx.stroke(); ctx.globalAlpha = 1;
        }
        ctx.restore();
      }
    }
  }

  _tail(ctx, P, hairC, yaw) {
    const root = P([0, -0.18, -0.5]), mid = P([0, 0.25, -0.66]), end = P([0, 0.62, -0.58]);
    ctx.beginPath(); _cap(ctx, root[0], root[1], mid[0], mid[1], 0.13, 0.12); _cap(ctx, mid[0], mid[1], end[0], end[1], 0.12, 0.05);
    ctx.fillStyle = _fsh(hairC, 0.12); ctx.fill();
    ctx.beginPath(); _ell(ctx, root[0], root[1] + 0.02, 0.07, 0.035); ctx.fillStyle = (this.hair.tie || '#2f3b52'); ctx.fill();
  }

  _glasses(ctx, P, vis, yaw) {
    const F = this.F, g = this.sp.glasses, col = g.color || '#2b2422';
    ctx.strokeStyle = col; ctx.lineWidth = 0.016;
    const eyes = [];
    const dX = this._dX || (() => 0);
    for (const sg of [-1, 1]) { const x = sg * F.eyeX + dX(sg), v = vis(x); if (v < 0.12) continue; const q = P(this._surf(x, F.eyeY, 0.02));
      ctx.beginPath(); _ell(ctx, q[0], q[1], 0.085 * Math.pow(v, 0.6), 0.075); ctx.stroke(); eyes.push(q); }
    if (eyes.length === 2) { ctx.beginPath(); ctx.moveTo(eyes[0][0] + 0.085 * Math.pow(vis(-F.eyeX + dX(-1)), 0.6), eyes[0][1] - 0.01); ctx.quadraticCurveTo((eyes[0][0] + eyes[1][0]) / 2, eyes[0][1] - 0.03, eyes[1][0] - 0.085 * Math.pow(vis(F.eyeX + dX(1)), 0.6), eyes[1][1] - 0.01); ctx.stroke(); }
  }
}

if (typeof window !== 'undefined') window.ToonFigure = ToonFigure;
