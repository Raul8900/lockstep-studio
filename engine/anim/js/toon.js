/* =====================================================================
   toon.js: the flat cast, drawn as clean vector shapes (design "toon" in a people/flat/<name>.json).
   Same interface as flat.js's figures (flatPerson, flatStage, flatPoint, say, height, locate), so a
   scene does not change. What makes it read well, after nine rounds of the older blob figures:
   - a stylised adult: the head about a fifth of the height, a body built from a few simple shapes;
   - a face kept simple: dark oval eyes with one highlight, short thick brows, a small nose that
     only shows as a shade (and breaks the outline when turned), a mouth line that opens to talk;
   - one smooth convex head (a single tapered shape, turned in 3D and outlined), never a union of blobs;
   - hair as one clean silhouette behind the head and one piece over it, cut by a hairline
     that is data per style (so a fringe, a part or long sides are a few numbers);
   - one light from the upper left: each shape a base colour with a thin shade on its far side.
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

class ToonFigure {
  constructor(spec, name) {
    this.sp = spec; this.name = name;
    this.H = spec.height || 1.72;
    this.B = Object.assign({}, TOON_BUILD[spec.build] || TOON_BUILD.m, spec.body || {});
    this.F = Object.assign({}, this.B.face, spec.face || {});
    this.hair = Object.assign({}, TOON_HAIR[spec.hair.style] || TOON_HAIR.crop, spec.hair);
    this.seed = [...name].reduce((a, c) => a + c.charCodeAt(0), 0);
    this.track = null;
  }
  say(words) { this.track = flatSpeech(words); return this; }
  /* the head: its height in metres, and where the skull's top and the chin are */
  _hm() { const H = this.H, hh = this.B.head * H, top = H * 0.985; return { hh, top, cy: top - hh / 2 }; }
  height(name) {
    const H = this.H, m = this._hm();
    return { top: H, head: m.cy, eyes: m.cy - this.F.eyeY * m.hh, chin: m.top - m.hh, chest: 0.6 * H, hips: 0.42 * H, feet: 0 }[name];
  }
  locate(o) {
    if (!_flatScratch) { _flatScratch = document.createElement('canvas'); _flatScratch.width = _flatScratch.height = 4; }
    this.draw(_flatScratch.getContext('2d'), Object.assign({ at: [0, 0], s: 1 }, o));
    return Object.assign({}, this._pts);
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

  /* ---------- drawing ---------- */
  draw(ctx, o) {
    const sp = this.sp, t = o.t || 0, pose = Object.assign({}, sp.pose || {}, o.pose || {});
    ctx.save();
    ctx.translate(o.at[0], o.at[1]); ctx.scale(o.s, o.s); ctx.translate(-(o.ref ? o.ref[0] : 0), -(o.ref ? o.ref[1] : 0));
    const H = this.H, Ld = o.light || [-0.8, -0.6], L = (k) => [Ld[0] * k * H, Ld[1] * k * H];
    const rig = this._rig(pose, o.turn || 0);
    const st = { t, pose, rig, L, o, still: o.still };
    if (rig.gait) ctx.translate(0, rig.gait.bob);                 // the body rises over the standing leg (the feet are lifted back below)
    this._pts = {};
    const arms = pose.arms || {};
    const ord = rig.near > 0 ? ['r', 'l'] : ['l', 'r'];          // turned to screen right, the figure's 'r' arm is the far one
    const far = ord[0], nearA = ord[1], farA = arms[far] || {};
    const farHidden = Math.abs(rig.s) > 0.82 && (farA.a == null || farA.a < 30) && !farA.front && !rig.gait;   // walking, the far arm swings out past the body
    this._head(ctx, st, 'back');
    this._legs(ctx, st);
    const farBehind = !farA.front && Math.abs(rig.s) > 0.2;          // nearly face on, both arms hang in front of the body's sides
    if (farBehind && !farHidden) this._arm(ctx, st, far, true);
    this._neck(ctx, st);
    this._torso(ctx, st);
    this._head(ctx, st, 'front');
    this._arm(ctx, st, nearA, false);
    if (!farBehind && !farHidden) this._arm(ctx, st, far, Math.abs(rig.s) > 0.2);
    ctx.restore();
  }

  _limb(ctx, pts, ws, prof) {                                    // a smooth tapered limb through joints: [p0, p1, p2], widths at each; prof(k) scales the width along it (k 0..2)
    const N = 14, P = [], W = [];
    for (let i = 0; i <= N; i++) {
      const u = i / N, k = u * (pts.length - 1), j = Math.min(pts.length - 2, Math.floor(k)), v = k - j;
      /* a rounded knee or elbow: blend the two segments near the joint */
      const a = pts[j], b = pts[j + 1];
      let x = a[0] + (b[0] - a[0]) * v, y = a[1] + (b[1] - a[1]) * v;
      if (pts.length === 3) {
        const q = 0.32, m = pts[1], d = Math.abs(k - 1);
        if (d < q) { const w = 1 - d / q, A = [lerp(pts[0][0], m[0], 1 - q), lerp(pts[0][1], m[1], 1 - q)], C = [lerp(m[0], pts[2][0], q), lerp(m[1], pts[2][1], q)];
          const tt = (k - (1 - q)) / (2 * q), bx = (1 - tt) * (1 - tt) * A[0] + 2 * (1 - tt) * tt * m[0] + tt * tt * C[0], by = (1 - tt) * (1 - tt) * A[1] + 2 * (1 - tt) * tt * m[1] + tt * tt * C[1];
          x = lerp(x, bx, w); y = lerp(y, by, w); }
      }
      P.push([x, y]); W.push(lerp(ws[j], ws[j + 1], v) * (prof ? prof(k) : 1));
    }
    const lft = [], rgt = [];
    for (let i = 0; i <= N; i++) {
      const a = P[Math.max(0, i - 1)], b = P[Math.min(N, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], n = Math.hypot(dx, dy) || 1;
      const nx = -dy / n, ny = dx / n;
      lft.push([P[i][0] + nx * W[i], P[i][1] + ny * W[i]]); rgt.push([P[i][0] - nx * W[i], P[i][1] - ny * W[i]]);
    }
    const a0 = Math.atan2(P[1][1] - P[0][1], P[1][0] - P[0][0]), a1 = Math.atan2(P[N][1] - P[N - 1][1], P[N][0] - P[N - 1][0]);
    ctx.moveTo(lft[0][0], lft[0][1]);
    for (const p of lft) ctx.lineTo(p[0], p[1]);
    ctx.arc(P[N][0], P[N][1], W[N], a1 + Math.PI / 2, a1 - Math.PI / 2, true);
    for (let i = N; i >= 0; i--) ctx.lineTo(rgt[i][0], rgt[i][1]);
    ctx.arc(P[0][0], P[0][1], W[0], a0 - Math.PI / 2, a0 - 1.5 * Math.PI, true);
    ctx.closePath();
    return P;
  }

  _legs(ctx, st) {
    const { rig } = st, H = this.H, B = this.B, out = this.sp.outfit || {};
    const bot = out.bottom || { type: 'trousers', color: '#3b4a6b' }, shoe = out.shoes || { color: '#f2efe9' };
    const skirt = bot.type === 'skirt';
    const legC = skirt ? (bot.legs || this.sp.skin) : bot.color;
    const order = rig.near > 0 ? [1, -1] : [-1, 1];               // the far leg first
    for (const sg of order) {
      const hip = [rig.hs + sg * 0.045 * H * rig.c, rig.hipY + 0.035 * H - sg * Math.sin(rig.tiltR) * 0.085 * H * rig.c];   // (tilted and placed with the top's hem, so no thigh pokes out from under it)
      const ft = rig.foot(sg), ank = [ft[0], ft[1] - 0.05 * H];
      /* a lifted foot bends its knee forward, the way the body faces */
      const kn = [lerp(hip[0], ank[0], 0.5) + rig.s * (0.008 * H + ft[3] * 0.9), lerp(hip[1], ank[1], 0.52) - ft[3] * 0.25];
      const farLeg = sg !== order[1];
      const col = farLeg && Math.abs(rig.s) > 0.3 ? _fsh(legC, 0.12) : legC;
      const w = [B.thigh * H * (skirt ? 0.62 : 1), B.knee * H * (skirt ? 0.72 : 1), B.ankle * H * (skirt ? 0.85 : 1)];
      _cel(ctx, () => this._limb(ctx, [hip, kn, ank], w), col, st.L(0.006), _fsh(col, 0.2));
      if (!skirt && bot.cuff !== false) {                         // a turned-up hem
        ctx.beginPath(); _ell(ctx, ank[0], ank[1] - 0.008 * H, w[2] * 1.04, 0.007 * H); ctx.fillStyle = _fsh(col, 0.1); ctx.fill();
      }
      if (ft[1]) { ctx.save(); ctx.translate(0, ft[1]); }
      this._shoe(ctx, st, [ank[0], 0], shoe, farLeg);
      if (ft[1]) ctx.restore();
    }
    if (skirt) {
      const top = rig.hipY + 0.01 * H, len = (bot.len || 0.5) * 0.49 * H, hw = B.hipW * H * rig.wf * 1.08, flare = 1.22;
      const xc = rig.hs;
      _cel(ctx, () => { ctx.moveTo(xc - hw, top); ctx.lineTo(xc + hw, top);
        ctx.quadraticCurveTo(xc + hw * flare, top + len * 0.6, xc + hw * flare * 1.02, top + len);
        ctx.quadraticCurveTo(xc, top + len * 1.06, xc - hw * flare * 1.02, top + len);
        ctx.quadraticCurveTo(xc - hw * flare, top + len * 0.6, xc - hw, top); ctx.closePath(); }, bot.color, st.L(0.006), _fsh(bot.color, 0.2));
    }
  }

  _shoe(ctx, st, at, shoe, far) {
    const H = this.H, rig = st.rig, s = rig.s, c = Math.abs(rig.c);
    const len = lerp(0.07, 0.105, Math.abs(s)) * H, ht = 0.046 * H, fw = Math.sign(s) || 1;
    const x0 = at[0] + s * 0.026 * H;                            // the toe points the way the body faces
    const col = far ? _fsh(shoe.color, 0.1) : shoe.color, sole = shoe.sole || _fsh(shoe.color, 0.3);
    const body = () => {
      const back = x0 - fw * len * (0.35 + 0.35 * Math.abs(s)), front = x0 + fw * len * (0.65 - 0.1 * c);
      const xl = Math.min(back, front), xr = Math.max(back, front);
      if (c > 0.85) { const hw = len * 0.5;
        ctx.moveTo(x0 - hw, 0); ctx.lineTo(x0 + hw, 0); ctx.quadraticCurveTo(x0 + hw * 1.08, -ht * 0.7, x0 + hw * 0.55, -ht * 0.98);
        ctx.quadraticCurveTo(x0, -ht * 1.12, x0 - hw * 0.55, -ht * 0.98); ctx.quadraticCurveTo(x0 - hw * 1.08, -ht * 0.7, x0 - hw, 0); ctx.closePath(); return; }
      ctx.moveTo(xl, 0); ctx.lineTo(xr - 0.01 * H, 0);
      ctx.quadraticCurveTo(xr + 0.004 * H, 0, xr + 0.002 * H, -ht * 0.4);
      ctx.quadraticCurveTo(xr - 0.004 * H, -ht * 0.95, (xl + xr) / 2 + fw * 0.01 * H, -ht);
      ctx.lineTo(xl + 0.008 * H, -ht * 1.05); ctx.quadraticCurveTo(xl - 0.002 * H, -ht, xl, -ht * 0.5); ctx.closePath();
    };
    _cel(ctx, body, col, st.L(0.004), _fsh(col, 0.15));
    ctx.save(); ctx.beginPath(); body(); ctx.clip(); ctx.fillStyle = sole; ctx.fillRect(at[0] - 0.2 * H, -ht * 0.22, 0.4 * H, ht * 0.3); ctx.restore();
  }

  _neckG(rig) { const H = this.H; return { nw: (rig.f ? 0.021 : 0.025) * H, top: rig.neck[1] - 0.03 * H, bot: rig.shY + 0.02 * H, x: rig.neck[0] }; }
  _neck(ctx, st) {
    const { rig } = st, H = this.H, m = rig.m, skin = this.sp.skin;
    const { nw, top, bot, x } = this._neckG(rig);
    ctx.beginPath(); ctx.moveTo(x - nw, top); ctx.lineTo(x + nw, top); ctx.lineTo(x + nw * 1.06, bot); ctx.lineTo(x - nw * 1.06, bot); ctx.closePath();
    ctx.fillStyle = _fsh(skin, 0.13); ctx.fill();                  // the neck: one flat shade below the face, in the head's shadow (a second band reads as a seam)
  }

  /* the torso as stacked ellipses (half width w, half depth d = 0.56 w, plus the chest), turned with the body.
     Clothes hide the waist: a loose top falls nearly straight from the chest to the hem. */
  _tK(rig) {
    const H = this.H, B = this.B, f = rig.f, top = rig.shY, hip = rig.hipY + 0.045 * H, cx = rig.cx, hx = rig.hs;
    const tp = ((this.sp.outfit || {}).top || {}).type || 'tee';
    const ease = ({ jacket: 0.7, hoodie: 0.8, sweater: 0.55, shirt: 0.5, tee: 0.45 }[tp] ?? 0.5) * (f ? 0.3 : 0.85);   // a woman's top keeps most of the waist; a man's a little taper, never a box
    const wW = lerp(B.waistW, lerp(B.shW * 0.94, B.hipW, 0.62), ease), hem = tp === 'hoodie' ? 0.96 : 1;
    return [[top - 0.006 * H, cx, B.shW * 0.72, 0], [top + 0.03 * H, cx, B.shW, 0], [top + 0.1 * H, cx, B.shW * 0.94, f ? 0.022 : 0.012],
      [top + 0.2 * H, lerp(cx, hx, 0.6), wW, 0], [hip, hx, B.hipW * hem, 0]];
  }
  _tAt(rig, y) {                                                   // centre, half width and half depth (metres) at height y
    const K = this._tK(rig), H = this.H;
    let i = 0; while (i < K.length - 2 && K[i + 1][0] < y) i++;
    const a = K[i], b = K[i + 1], v = clamp((y - a[0]) / (b[0] - a[0]));
    const w = lerp(a[2], b[2], v) * H, bump = lerp(a[3], b[3], v) * H;
    return { c: lerp(a[1], b[1], v), w, d: 0.56 * w + bump };
  }
  /* a point on the torso's surface at height y and azimuth th (0 the front centre, + the figure's left = screen right).
     A point turned out of sight is moved onto the outline on the side it went behind. */
  _tS(rig, y, th) {
    const { c, w, d } = this._tAt(rig, y), C = rig.c, S = rig.s;
    const x = c + w * Math.sin(th) * C + d * Math.cos(th) * S, z = -w * Math.sin(th) * S + d * Math.cos(th) * C;
    if (z >= 0) return [x, y, z];
    const lim = Math.hypot(w * C, d * S), sgn = Math.sign(x - c) || Math.sign(S) || 1;
    return [c + sgn * lim, y, z];
  }
  _torsoPts(rig, extra = 0) {
    const H = this.H, s = rig.s, K = this._tK(rig), wf = rig.wf;
    const side = (sg) => K.map(([y, c, w, bump], i) => {
      const front = sg * s > 0 ? Math.abs(s) : 0, back = sg * s < 0 ? Math.abs(s) : 0;
      return [c + sg * (w * H * wf + extra + bump * H * front * 1.0 - (i === 2 ? 0.004 * H * back : 0)), y];
    });
    /* the hem: the side runs down to just above it, then turns in round a soft corner, so the bottom never bulges */
    const hx = rig.hs, hip = K[4][0], r = side(1), l = side(-1);
    /* the hem follows the hips: the hip over the standing leg rides up, the other drops, so a shifted stance shows in
       the top's line too (a level hem over tilted hips reads as a box stood on a leaning pair of legs) */
    const ht = (sg) => -sg * Math.sin(rig.tiltR) * 0.085 * H * rig.c;
    for (const [P, sg] of [[r, 1], [l, -1]]) P[3][1] += ht(sg) * 0.4;
    const corner = (sg, p) => { const x = p[0]; p[1] = hip - 0.014 * H + ht(sg); return [[x, p[1]], [lerp(hx, x, 0.9), hip + 0.003 * H + ht(sg) * 0.9]]; };
    const rc = corner(1, r[4]), lc = corner(-1, l[4]);
    return r.slice(0, 4).concat(rc, [[hx, hip + 0.007 * H]], lc.reverse(), l.slice(0, 4).reverse(), [[rig.cx, rig.shY - 0.012 * H]]);
  }

  _torso(ctx, st) {
    const { rig } = st, H = this.H, out = this.sp.outfit || {}, top = out.top || { type: 'tee', color: '#6a8caf' }, skin = this.sp.skin;
    const s = rig.s, cx = rig.cx, shY = rig.shY, yb = rig.yb, tp = top.type;
    const path = () => _spl(ctx, this._torsoPts(rig));
    const col = top.color;
    const NG = this._neckG(rig), nX = NG.x, nR = NG.nw * 1.05, neckC = _fsh(skin, 0.13);
    const S = (y, th) => this._tS(rig, y, th);
    /* the neckline: a ring round the neck's base (round, so a turn only changes which part faces us) */
    const ring = (th, r = nR, y0 = shY - 0.006 * H, ry = 0.02 * H) => [nX + r * Math.sin(th + yb), y0 + ry * Math.cos(th + yb), Math.cos(th + yb)];
    const poly = (pts, smooth = true) => { if (smooth) _spl(ctx, pts.map((p) => [p[0], p[1]])); else { ctx.moveTo(pts[0][0], pts[0][1]); for (const p of pts) ctx.lineTo(p[0], p[1]); ctx.closePath(); } };
    const line = (pts) => { ctx.beginPath(); _spl(ctx, pts.map((p) => [p[0], p[1]]), false); ctx.stroke(); };
    const along = (y0, y1, th0, th1, n = 10) => { const r = []; for (let i = 0; i <= n; i++) { const u = i / n; r.push(S(lerp(y0, y1, u), lerp(th0, th1, u))); } return r; };
    const neckUp = (cy) => { ctx.fillStyle = neckC; ctx.fill(); ctx.beginPath(); ctx.moveTo(nX - NG.nw, NG.top); ctx.lineTo(nX + NG.nw, NG.top); ctx.lineTo(nX + nR, cy); ctx.lineTo(nX - nR, cy); ctx.closePath(); };   // filled apart: opposite windings would cancel
    /* a band along the hem that follows its curve: the torso minus itself lifted by the band's height */
    const hemBand = (hb, c) => { ctx.save(); ctx.beginPath(); ctx.rect(cx - H, rig.hipY - 0.06 * H, 2 * H, 0.2 * H); ctx.translate(0, -hb); path(); ctx.translate(0, hb); ctx.clip('evenodd');
      ctx.fillStyle = c; ctx.fillRect(cx - H, rig.hipY - 0.06 * H, 2 * H, 0.2 * H); ctx.restore(); };

    /* behind the neck: a jacket's or shirt's collar, a hood */
    if (tp === 'hoodie') {
      ctx.beginPath(); _ell(ctx, nX - s * 0.012 * H, shY - 0.014 * H, NG.nw * 2.25, 0.034 * H); ctx.fillStyle = _fsh(col, 0.24); ctx.fill();
    } else if (tp === 'jacket' || tp === 'shirt') {
      ctx.beginPath(); _ell(ctx, nX - s * 0.008 * H, shY - 0.008 * H, NG.nw * (tp === 'jacket' ? 1.6 : 1.35), (tp === 'jacket' ? 0.024 : 0.018) * H); ctx.fillStyle = _fsh(col, 0.26); ctx.fill();
    }
    if (tp === 'jacket' || tp === 'hoodie' || tp === 'shirt') this._neck(ctx, st);   // the neck stays in front of what is behind it
    _cel(ctx, path, col, st.L(0.008), _fsh(col, 0.18));
    ctx.save(); ctx.beginPath(); path(); ctx.clip();
    const yHem = rig.hipY + 0.045 * H;
    if (tp === 'jacket') {
      const under = top.under || '#f3efe7';
      /* the open front: each edge runs from the side of the neck down past the chest to the hem, the jacket hanging a little open */
      /* buttoned once at the waist: the fronts meet there and part again below it */
      const yBt = shY + 0.2 * H;
      const edge = (sg) => [ring(sg * 1.05), S(shY + 0.06 * H, sg * 0.3), S(shY + 0.13 * H, sg * 0.13), S(yBt, sg * 0.004), S(yHem - 0.025 * H, sg * 0.17), S(yHem + 0.02 * H, sg * 0.3)];
      const eL = edge(-1), eR = edge(1);
      ctx.beginPath(); poly(eL.concat(eR.slice().reverse()).concat([ring(0, nR, shY - 0.02 * H)]), false); ctx.fillStyle = under; ctx.fill();
      ctx.save(); ctx.beginPath(); poly(eL.concat(eR.slice().reverse()), false); ctx.clip();   // the shirt's shade under the jacket
      ctx.lineWidth = 0.014 * H; ctx.strokeStyle = _fsh(under, 0.1);
      for (const e of [eL, eR]) line(e);
      ctx.restore();
      /* the shirt's round neck */
      ctx.save(); ctx.beginPath(); poly(eL.concat(eR.slice().reverse()), false); ctx.clip();      // the shirt's neckband shows only in the opening
      ctx.beginPath(); _ell(ctx, nX, shY - 0.004 * H, nR + 0.004 * H, 0.022 * H); ctx.fillStyle = _fsh(under, 0.08); ctx.fill(); ctx.restore();
      ctx.beginPath(); _ell(ctx, nX, shY - 0.006 * H, nR, 0.019 * H); neckUp(shY - 0.006 * H); ctx.fillStyle = neckC; ctx.fill();
      /* the lapels: folded back from the edge, from the collar down to where the jacket would button */
      for (const sg of [-1, 1]) {
        const lp = [ring(sg * 1.05), ring(sg * 1.45, nR * 1.25, shY - 0.012 * H), S(shY + 0.025 * H, sg * 0.66), S(shY + 0.05 * H, sg * 0.52),
          S(shY + 0.062 * H, sg * 0.6), S(shY + 0.155 * H, sg * 0.087), S(shY + 0.13 * H, sg * 0.13), S(shY + 0.06 * H, sg * 0.3)];
        const facing = Math.cos(sg * 0.4 + yb) ;
        if (facing < 0.25) continue;                                 // a lapel turned edge-on would crumple: the front edge alone shows
        ctx.beginPath(); poly(lp, false); ctx.fillStyle = sg * s > 0.25 ? _fsh(col, 0.08) : _flt(col, 0.07); ctx.fill();
        ctx.strokeStyle = _fsh(col, 0.32); ctx.lineWidth = 0.0035 * H; ctx.lineJoin = 'round'; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(lp[1][0], lp[1][1]); for (let k = 2; k <= 5; k++) ctx.lineTo(lp[k][0], lp[k][1]); ctx.stroke();
        /* the front edge below the lapel */
        line([S(shY + 0.155 * H, sg * 0.087), S(yBt, sg * 0.004), S(yHem - 0.025 * H, sg * 0.17), S(yHem + 0.02 * H, sg * 0.3)]);
        /* a pocket flap low on each front, a breast pocket on the left */
        const pk = along(rig.hipY - 0.012 * H, rig.hipY - 0.008 * H, sg * 0.42, sg * 0.88, 6).filter((p) => p[2] > 0);
        if (pk.length > 2) { ctx.lineWidth = 0.004 * H; line(pk); }
        if (sg > 0) { const bp = along(shY + 0.085 * H, shY + 0.083 * H, 0.42, 0.72, 5).filter((p) => p[2] > 0); if (bp.length > 2) { ctx.lineWidth = 0.0035 * H; line(bp); } }
      }
      /* a button where it would close, on the near front */
      { const b = S(yBt, 0); if (b[2] > 0) { ctx.beginPath(); _ell(ctx, b[0], b[1], 0.0062 * H, 0.0062 * H); ctx.fillStyle = _fsh(col, 0.35); ctx.fill(); } }
    } else if (tp === 'hoodie') {
      /* the kangaroo pocket: a panel across the front, open at its slanted sides */
      const yT = rig.hipY - 0.055 * H, yB = yHem - 0.02 * H;
      const pk = [S(yT, -0.5), ...along(yT - 0.003 * H, yT - 0.003 * H, -0.3, 0.3, 4), S(yT, 0.5), S(yT + 0.05 * H, 0.74), S(yB, 0.8), ...along(yB + 0.004 * H, yB + 0.004 * H, 0.4, -0.4, 4), S(yB, -0.8), S(yT + 0.05 * H, -0.74)];
      ctx.beginPath(); poly(pk, false); ctx.fillStyle = _fsh(col, 0.05); ctx.fill();
      ctx.strokeStyle = _fsh(col, 0.2); ctx.lineWidth = 0.004 * H; ctx.lineCap = 'round';
      line([S(yT + 0.05 * H, -0.74), S(yT, -0.5), ...along(yT - 0.003 * H, yT - 0.003 * H, -0.3, 0.3, 4), S(yT, 0.5), S(yT + 0.05 * H, 0.74)].filter((p) => p[2] > -0.01));
      hemBand(0.02 * H, _fsh(col, 0.12));
      /* the hood's front edge: two folds crossing low at the throat, round the neck */
      /* (rings round the neck, the front dipping lower than the back, so a turn keeps them on the neck) */
      const ringN = (r, y0, ryF, ryB, n = 24) => { const p = []; for (let i = 0; i < n; i++) { const th = (i / n) * _TAU, k = Math.cos(th + yb);
        p.push([nX + r * Math.sin(th + yb), y0 + (k > 0 ? ryF : ryB) * k]); } return p; };
      _cel(ctx, () => _splCCW(ctx, ringN(nR * 1.55, shY - 0.012 * H, 0.05 * H, 0.03 * H)), _fsh(col, 0.04), st.L(0.004), _fsh(col, 0.16));
      ctx.beginPath(); _splCCW(ctx, ringN(nR, shY - 0.012 * H, 0.03 * H, 0.012 * H)); neckUp(shY - 0.012 * H); ctx.fillStyle = neckC; ctx.fill();
      /* drawstrings from the hood's edge, each ending in a tip */
      ctx.strokeStyle = top.string || _flt(col, 0.55); ctx.lineWidth = 0.0045 * H; ctx.lineCap = 'round';
      for (const sg of [-1, 1]) {
        const a = S(shY + 0.032 * H, sg * 0.2), b = S(shY + 0.075 * H, sg * 0.22), e = S(shY + 0.115 * H, sg * 0.23);
        if (a[2] <= 0 || e[2] <= 0) continue;
        ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.quadraticCurveTo(b[0], b[1], e[0], e[1]); ctx.stroke();
        ctx.beginPath(); _cap(ctx, e[0], e[1], e[0] + (e[0] - b[0]) * 0.12, e[1] + 0.014 * H, 0.0042 * H, 0.0042 * H); ctx.fillStyle = _fsh(top.string || _flt(col, 0.55), 0.25); ctx.fill();
      }
    } else if (tp === 'sweater' || tp === 'tee') {
      ctx.beginPath(); _ell(ctx, nX, shY - 0.004 * H, nR + 0.012 * H, 0.024 * H); ctx.fillStyle = _fsh(col, 0.14); ctx.fill();
      ctx.beginPath(); _ell(ctx, nX, shY - 0.009 * H, nR, 0.018 * H); neckUp(shY - 0.009 * H); ctx.fillStyle = neckC; ctx.fill();
      if (tp === 'sweater') hemBand(0.022 * H, _fsh(col, 0.12));
      if (top.tuck) { ctx.fillStyle = (out.bottom || {}).color || '#333'; ctx.fillRect(cx - 0.3 * H, rig.hipY + 0.02 * H, 0.6 * H, 0.08 * H); }
    } else if (tp === 'shirt') {
      /* an open collar: a V of skin at the throat, two collar points lying on the chest, the placket and its buttons */
      const yV = shY + 0.05 * H;
      const vk = Math.max(0.25, Math.abs(rig.c));                    // side on, the V narrows to a sliver at the front
      const v = [ring(-1.2 * vk), ring(-0.6 * vk, nR, shY - 0.004 * H), S(yV, 0), ring(0.6 * vk, nR, shY - 0.004 * H), ring(1.2 * vk), [nX + NG.nw, NG.top], [nX - NG.nw, NG.top]];
      ctx.beginPath(); poly(v, false); ctx.fillStyle = neckC; ctx.fill();
      ctx.strokeStyle = _fsh(col, 0.24); ctx.lineWidth = 0.004 * H; ctx.lineCap = 'round';
      const pl = along(yV, yHem + 0.005 * H, 0, 0, 8); line(pl);
      ctx.fillStyle = _flt(col, 0.35);
      for (let k = 0; k < 4; k++) { const b = S(yV + (0.03 + k * 0.06) * H, 0.035); if (b[2] > 0.002 * H) { ctx.beginPath(); _ell(ctx, b[0], b[1], 0.0045 * H, 0.0045 * H); ctx.fill(); } }
      for (const sg of [-1, 1]) {
        if (Math.cos(sg * 0.5 + yb) < 0.35) continue;
        const cp = [ring(sg * 1.5, nR * 1.08, shY - 0.016 * H), ring(sg * 0.62, nR, shY - 0.006 * H), S(shY + 0.052 * H, sg * 0.34), S(shY + 0.016 * H, sg * 0.64)];
        _cel(ctx, () => poly(cp, false), _flt(col, 0.1), st.L(0.003), _fsh(col, 0.12));
      }
    }
    ctx.restore();
  }

  /* ---------- arms and hands ---------- */
  /* An arm is posed in body space and then turned with the body, so it hangs from the shoulder whatever the turn:
     a: how far it swings out to the side (degrees), e: the elbow's bend (the forearm turns toward the body),
     f: a swing forward (+) or back (-), fz: how far the bent forearm comes toward the camera (by default it follows
     the bend, so a hand at the chest sits in front of it). A walk swings each arm against its own side's leg, and a
     figure that is not a still breathes: the shoulders lift a little and the arms drift. */
  _armPose(st, side) {
    const { rig, pose, t } = st, sg = side === 'l' ? -1 : 1;
    const given = (pose.arms || {})[side];
    /* at rest the arm hangs close, the hand by the thigh: its angle out comes from the figure's own build (broad
       shoulders over narrow hips hang in a little), so it never stands out from the body in an A */
    const H = this.H, B = this.B, shX = B.shW * H - B.arm * H * 0.62, a0 = Math.max(-8, Math.min(5, Math.atan2(B.hipW * H + 0.016 * H - shX, 0.243 * H) * 180 / Math.PI + 2));
    const ap = Object.assign({ a: a0, e: 18 + 8 * Math.sin(this.seed * 3.1 + sg * 1.4), f: 5 }, given || {});   // the elbow a little bent: never a straight tube, and never the same on both sides (a mirrored stance reads as a mannequin)
    if (rig.gait && ap.hand !== 'pocket' && !(given && given.e > 40)) {
      /* the swing is in the body's own plane beside the hip: seen near face on it is smaller (it only foreshortens),
         side on it is full, so the back arm shows behind the body */
      const amp = rig.gait.swing * (0.25 + 0.75 * Math.abs(rig.s)), sw = -sg * amp * Math.sin(rig.gait.ph);
      ap.f = (ap.f || 0) + sw; ap.e = (ap.e || 0) + 14 + Math.max(0, sw) * 0.8;   // swung forward, the elbow bends; swung back, it straightens a little
      ap.a = Math.max(4, ap.a - Math.abs(sw) * 0.08);                 // and the arm stays close to the side (no flare)
      ap.walkFz = true;
    } else if (!st.still) {
      const ph = t * 2 * Math.PI, sd = this.seed;
      ap.a += 1.2 * Math.sin(ph / 3.8 + sd); ap.f = (ap.f || 0) + 2.5 * Math.sin(ph / 5.3 + sd * 0.7 + sg); ap.e += 2 * Math.sin(ph / 4.4 + sd + sg * 2);
    }
    return ap;
  }
  _armJoints(st, side) {
    const { rig } = st, H = this.H, B = this.B, sg = side === 'l' ? -1 : 1, ap = this._armPose(st, side);
    const q = rig.sh3(sg);
    if (!st.still && !rig.gait) q[1] -= 0.0025 * H * (0.5 + 0.5 * Math.sin(st.t * 2 * Math.PI / 3.8 + this.seed));   // a breath lifts the shoulders
    /* a small bend (a resting or swinging arm) brings the forearm forward, not across: across, the hand would tuck
       in behind the hem. A big one (a hand at the chest, a cup) turns it in across the body */
    const kIn = ap.walkFz ? 0.15 : ap.e < 0 ? 1 : lerp(0.55, 1, clamp((ap.e - 30) / 30) ** 2);   // (a forearm swung out, e < 0, as in a point, stays in the body's plane)
    /* a resting arm is never a straight tube: with a small bend the elbow sits a touch out and the forearm angles in
       toward the front of the thigh, so the bend shows face on (a bend that only came toward the camera would vanish)
       and the hand stays by the thigh, not tucked behind the hem */
    const soft = !ap.walkFz && ap.e > 0 && ap.e <= 40 ? ap.e * 0.36 * (1 - clamp((ap.e - 30) / 10)) : 0;
    const a1 = _rad(ap.a + soft), a2 = _rad(ap.a + soft - ap.e * kIn), f1 = _rad(ap.f || 0);
    const L1 = 0.125 * H, L2 = 0.118 * H;
    /* the upper arm: out to the side in the body's plane, swung forward by f */
    const E = [q[0] + sg * Math.sin(a1) * Math.cos(f1) * L1, q[1] + Math.cos(a1) * Math.cos(f1) * L1, q[2] + Math.sin(f1) * L1];
    /* the forearm keeps its look face on (its angle in the body's plane), and comes forward as the elbow bends */
    /* (on the far side the forearm comes forward less: turned away, a full forward reach would fold it onto its elbow) */
    const farSide = sg * rig.s > 0, fzK = farSide ? lerp(0.55, 0.2, Math.min(1, Math.abs(rig.s) * 1.6)) : 0.55;
    const fz = ap.fz != null ? _rad(ap.fz) : ap.walkFz || (ap.e >= 0 && ap.e <= 30) ? f1 + _rad(ap.e) * (1 - kIn) * 1.1 : _rad(Math.min(Math.max(ap.e, 0), 100) * fzK) + f1 * 1.1;
    const cf = ap.fz != null ? Math.cos(fz) : Math.cos(Math.min(Math.abs(f1), 1.2));   // a forearm brought toward the camera is foreshortened, as it would be
    let Wr = [E[0] + sg * Math.sin(a2) * L2 * cf, E[1] + Math.cos(a2) * L2 * cf, E[2] + Math.sin(fz) * L2];
    /* a hand laid on the body (rest: 'belly' or 'chest'; an open hand brought in front with a deep bend means the
       belly) is placed, not swung: the wrist goes to a point on the torso's front, and the elbow is solved back and
       out at the body's side. Angles alone can't do it: on a turned body a forearm brought toward the camera lands
       off the side, and one turned in reads as a sling across the chest */
    const rest = ap.rest || (ap.hand === 'open' && ap.front && ap.e > 60 && !ap.walkFz ? 'belly' : null);
    if (rest === 'belly' || rest === 'chest') {
      const yT = rig.shY + (rest === 'belly' ? 0.205 : 0.1) * H, tk = this._tAt(rig, yT);
      const T = [tk.c - rig.cx + sg * tk.w * (rest === 'belly' ? 0.42 : 0.3), yT, tk.d * 0.94 + 0.022 * H];
      const v = [T[0] - q[0], T[1] - q[1], T[2] - q[2]], D0 = Math.hypot(v[0], v[1], v[2]), D = Math.min(D0, (L1 + L2) * 0.985);
      const u = v.map((x) => x / D0);
      let n = [sg * 0.52, 0.48, -0.7];                                 // the elbow goes back, out and down: it rests by the side (the upper arm shows down it), not out in a wing
      const nd = n[0] * u[0] + n[1] * u[1] + n[2] * u[2]; n = n.map((x, i) => x - nd * u[i]);
      const nl = Math.hypot(n[0], n[1], n[2]); n = n.map((x) => x / nl);
      const ka = (L1 * L1 - L2 * L2 + D * D) / (2 * D), kh = Math.sqrt(Math.max(0, L1 * L1 - ka * ka));
      for (let i = 0; i < 3; i++) E[i] = q[i] + u[i] * ka + n[i] * kh;
      Wr = [q[0] + u[0] * D, q[1] + u[1] * D, q[2] + u[2] * D];
      ap.e = Math.max(ap.e, 61);                                       // the two-limb draw: the forearm over the upper arm
      /* the hand lies along the body, its fingers down and in toward the middle (about 40 degrees below level), whatever
         the forearm's angle: turned, a forearm toward the camera is steep on screen, and a hand that only carried on from
         it would hang; a level hand reads as a flat paddle laid on, not a hand resting on a belly */
      const T2 = [T[0] - sg * 0.06 * H, T[1] + 0.046 * H, T[2]];
      ap._hd = Math.atan2(T2[1] - T[1], (T2[0] - T[0]) * rig.c + (T2[2] - T[2]) * rig.s);
    }
    /* where the shoulder lands: facing us or in three-quarter, the arm's outer edge runs on from the torso's outline
       (a shoulder on the rib cage's side would sit over the chest and cover the lapel); turning side on it moves to
       the middle of the body, where a profile arm hangs. The elbow and wrist follow it, turned in 3D */
    const sh = rig.P3(q[0], q[1], q[2]);
    /* (the far arm tucks behind the chest sooner: in three-quarter only its forearm and hand show past the body) */
    const farS = sg * rig.s > 0 && !ap.front;
    const edgeX = rig.cx + sg * (B.shW * H - B.arm * H * 0.55) * rig.wf, kS = farS ? clamp((Math.abs(rig.s) - 0.2) / 0.5) : clamp((Math.abs(rig.s) - 0.55) / 0.45);
    sh[0] = lerp(edgeX, sh[0], kS * kS * (3 - 2 * kS));
    const el = [sh[0] + (E[0] - q[0]) * rig.c + (E[2] - q[2]) * rig.s, E[1]];
    const wr = [sh[0] + (Wr[0] - q[0]) * rig.c + (Wr[2] - q[2]) * rig.s, Wr[1]];
    if (ap.hand === 'pocket') { wr[0] = rig.hs + sg * B.hipW * H * rig.wf * 0.85; wr[1] = rig.hipY + 0.03 * H; el[0] = sh[0] + sg * 0.03 * H * Math.abs(rig.c); el[1] = sh[1] + 0.15 * H; }
    if (ap._hd != null) {                                              // (the hand's angle, set above, as a turn from the forearm's)
      let d = ap._hd - Math.atan2(wr[1] - el[1], wr[0] - el[0]);
      d = Math.atan2(Math.sin(d), Math.cos(d));
      ap.w = (ap.w || 0) + d * 180 / Math.PI * sg;
    }
    return { ap, sg, sh, el, wr, depth: rig.dep(Wr[0], Wr[2]) };
  }
  _arm(ctx, st, side, far) {
    const { rig } = st, H = this.H, B = this.B;
    const { ap, sg, sh, el, wr } = this._armJoints(st, side);
    const top = (this.sp.outfit || {}).top || {}, skin = this.sp.skin;
    const sleeve = top.sleeve != null ? top.sleeve : (top.type === 'tee' ? 0.45 : 1);
    const base = top.color || '#777', col = far && !ap.front && Math.abs(rig.s) > 0.25 ? _fsh(base, 0.1) : base;   // a far arm brought in front is lit like the near one
    const w = [B.arm * H * 0.52, B.fore * H * 0.5, B.fore * H * 0.4];
    /* not a tube: the upper arm swells a little below the shoulder, the forearm a little below the elbow */
    const prof = (k) => k < 1 ? 1 + 0.07 * Math.sin(Math.PI * Math.min(1, k * 1.3)) + 0.06 * Math.max(0, 1 - k / 0.34) ** 2 : 1 + 0.09 * Math.sin(Math.PI * Math.min(1, (k - 1) * 1.6)) * (2 - k);
    const L = st.L(0.005);
    this._pts['hand.' + side] = wr.slice();
    this._pts['elbow.' + side] = el.slice();
    const dir = Math.atan2(wr[1] - el[1], wr[0] - el[0]);
    const limb = (ws) => this._limb(ctx, [sh, el, wr], ws, prof);
    /* an arm in front of the body grows out of the shoulder: where it overlaps the torso near the joint, its shaded
       edge is painted over with the cloth's own colour, so the shoulder's outline runs straight on down the arm
       with no seam (the shade that stays is the arm's own edge, below the armpit) */
    const over = !(far && !ap.front), lw = 0.0032 * H;
    const torsoClip = (out = -0.003) => { ctx.beginPath(); _spl(ctx, this._torsoPts(rig, out * H)); ctx.clip(); };
    const facing = Math.abs(rig.c);
    /* the shoulder: one convex shape round the torso's shoulder corner and the arm's top, so the neckline's slope runs
       in one curve over the deltoid and down the arm (a round arm top stuck on a sloping shoulder leaves a ball and
       a notch). Side on there is no corner to bridge: the arm keeps its own outline over the body */
    const shoulder = (c, r0) => {
      if (facing < 0.45) return;
      const side = Math.sign(sh[0] - rig.cx) || sg, pts = [];
      for (const p of this._torsoPts(rig)) if (p[1] < sh[1] + 0.012 * H && (p[0] - rig.cx) * side > B.shW * H * 0.35 * rig.wf) pts.push(p);
      const m = [lerp(sh[0], el[0], 0.42), lerp(sh[1], el[1], 0.42)];
      for (let i = 0; i < 16; i++) { const a = i / 16 * 2 * Math.PI; pts.push([sh[0] + Math.cos(a) * r0, sh[1] + Math.sin(a) * r0]); pts.push([m[0] + Math.cos(a) * r0 * 0.86, m[1] + Math.sin(a) * r0 * 0.86]); }
      const hp = _hull(pts);
      _cel(ctx, () => { ctx.moveTo(hp[0][0], hp[0][1]); for (const p of hp) ctx.lineTo(p[0], p[1]); ctx.closePath(); }, c, L, _fsh(c, 0.2));
    };
    const merge = (path, c) => {
      if (!over || facing < 0.45) return;
      /* the cloth's colour fades out down the arm (a hard edge would leave a step in the arm's shaded side); it reaches
         a little past the torso's side, so the armpit's line starts below the deltoid, not at the top of the shoulder */
      ctx.save(); torsoClip(0.012);
      const g = ctx.createRadialGradient(sh[0], sh[1] - 0.01 * H, 0.045 * H, sh[0], sh[1] - 0.01 * H, 0.095 * H);
      g.addColorStop(0, c); g.addColorStop(1, _fade(c));
      ctx.beginPath(); path(); ctx.fillStyle = g; ctx.fill(); ctx.strokeStyle = g; ctx.lineWidth = lw * 1.6; ctx.stroke(); ctx.restore();
    };
    /* an arm across a top of the same cloth would vanish into it: where it lies over the torso it casts a soft shadow
       down onto it and carries a thin dark line round its edge, so a bent arm reads as an arm in front of the body */
    const shadowOn = (path) => {
      if (!over) return;
      /* (cast inward, toward the body's middle, so the arm hanging at the side is parted from the top by a dark gap) */
      ctx.save(); torsoClip(); ctx.translate(Math.sign(rig.cx - sh[0]) * 0.008 * H, 0.008 * H); ctx.beginPath(); path();
      ctx.globalAlpha *= 0.62; ctx.fillStyle = _fsh(base, 0.3); ctx.fill(); ctx.restore();
    };
    const lineOn = (path, c, k = 1.4, skip = 0) => {
      if (!over) return;
      ctx.save(); torsoClip();
      if (skip) { ctx.beginPath(); ctx.rect(sh[0] - H, sh[1] - H, 2 * H, 2 * H); ctx.arc(sh[0], sh[1], skip, 0, 2 * Math.PI); ctx.clip('evenodd'); }   // (not round the shoulder's top, where it would ring the arm over the lapel)
      ctx.beginPath(); path(); ctx.strokeStyle = _fsh(c, 0.34); ctx.lineWidth = lw * k; ctx.lineJoin = 'round'; ctx.stroke(); ctx.restore();
    };
    /* a far arm brought in front of the body (a hand at the chest, a cup) is drawn whole in front: its shoulder sits
       on the torso's far outline, so the upper arm runs down that edge and the forearm crosses the chest. (Hiding the
       upper arm behind the chest left a forearm in pieces wherever it folds back over it.) */
    const body = () => {
      if (sleeve >= 1) {
        shadowOn(() => limb(w));
        shoulder(col, w[0] * 1.05);
        let cuffPath = () => limb(w);
        if (ap.e > 60) {
          /* bent hard (a cup, a hand at the chest or the belly): the upper arm, then the forearm laid over it with its own edge,
             so the fold reads as one limb over another and not a crossing of outlines */
          const up = () => this._limb(ctx, [sh, el], [w[0], w[1]], (k) => prof(k)), fore = () => this._limb(ctx, [el, wr], [w[1], w[2]], (k) => prof(k + 1));
          _cel(ctx, up, col, L, _fsh(col, 0.2)); merge(up, col); lineOn(up, col, 1.7, w[0] * 1.6);   // the upper arm's own edge, from below the deltoid to the elbow, so a bent arm shows both its parts   // (folded tighter, as round a cup, its line would show under the forearm)
          /* the forearm, nearer the light than the chest behind it, is a touch lighter, so it reads on a top of its own cloth */
          /* (it lightens away from the elbow: lit whole, a forearm coming toward us left a pale round cap at the elbow that read
             as a pad strapped to the arm) */
          const fl = over ? mixToHex(col, '#ffffff', 0.08) : col, fc = ctx.createLinearGradient(el[0], el[1], lerp(el[0], wr[0], 0.55), lerp(el[1], wr[1], 0.55));
          fc.addColorStop(0, col); fc.addColorStop(1, fl);
          ctx.save(); ctx.beginPath(); fore(); ctx.strokeStyle = _fsh(col, 0.3); ctx.lineWidth = lw * 1.3; ctx.stroke(); ctx.restore();
          _cel(ctx, fore, fc, L, _fsh(fl, 0.2)); lineOn(fore, col);
          cuffPath = fore;
        } else {
          _cel(ctx, () => limb(w), col, L, _fsh(col, 0.2));
          lineOn(() => limb(w), col);
          merge(() => limb(w), col);
        }
        /* the cuff: a darker band across the sleeve's end, inside the sleeve (the forearm alone, where it is folded) */
        ctx.save(); ctx.beginPath(); cuffPath(); ctx.clip();
        const c0 = [lerp(el[0], wr[0], 0.86), lerp(el[1], wr[1], 0.86)], c1 = [lerp(el[0], wr[0], 0.93), lerp(el[1], wr[1], 0.93)];
        ctx.strokeStyle = _fsh(col, 0.14); ctx.lineWidth = Math.hypot(c1[0] - c0[0], c1[1] - c0[1]); ctx.lineCap = 'butt';
        const nx = -(wr[1] - el[1]), ny = wr[0] - el[0], nl = Math.hypot(nx, ny) || 1, mc = [(c0[0] + c1[0]) / 2, (c0[1] + c1[1]) / 2];
        ctx.beginPath(); ctx.moveTo(mc[0] - nx / nl * 0.05 * H, mc[1] - ny / nl * 0.05 * H); ctx.lineTo(mc[0] + nx / nl * 0.05 * H, mc[1] + ny / nl * 0.05 * H); ctx.stroke(); ctx.restore();
      } else {
        shadowOn(() => limb(w.map((x) => x * 0.92)));
        _cel(ctx, () => limb(w.map((x) => x * 0.92)), skin, L, _fsh(skin, 0.16));
        lineOn(() => limb(w.map((x) => x * 0.92)), skin);
        /* a short sleeve: the arm's own top part, cut where the sleeve ends, slightly wider than the arm */
        const sl = [lerp(sh[0], el[0], Math.min(1, sleeve * 1.6)), lerp(sh[1], el[1], Math.min(1, sleeve * 1.6))];
        const sleevePath = () => _cap(ctx, sh[0], sh[1] - 0.006 * H, sl[0], sl[1], w[0] * 1.2, w[0] * 1.14);
        shoulder(col, w[0] * 1.15);
        _cel(ctx, sleevePath, col, L, _fsh(col, 0.2));
        lineOn(sleevePath, col);
        merge(sleevePath, col);
      }
    };
    body();
    if (ap.hand === 'open' && ap.front && over && ap.e > 60) {
      /* a hand laid on the body casts a soft shadow onto it just under the fingers and the heel of the hand, so it
         reads as resting there, not hovering or reaching (with no contact the same hand reads as a handshake) */
      const hs = B.hand * H, hd = dir + _rad(ap.w || 0) * sg, ux = Math.cos(hd), uy = Math.sin(hd), cx0 = wr[0] + ux * hs * 0.5, cy0 = wr[1] + uy * hs * 0.5 + 0.006 * H;   // (straight down from the hand: the key light is above)
      ctx.save(); torsoClip(); ctx.filter = `blur(${(0.004 * H).toFixed(1)}px)`; ctx.globalAlpha *= 0.6; ctx.fillStyle = _fsh(base, 0.36);
      ctx.beginPath(); _ell(ctx, cx0 + 0.002 * H, cy0 + 0.007 * H, hs * 0.46, hs * 0.22, hd); ctx.fill(); ctx.restore();
    }
    if (ap.hand === 'cup') this._prop(ctx, st, 'cup', wr, dir, sg, 'back');      // the cup over the sleeve, under the fingers
    if (ap.hand !== 'pocket') this._hand(ctx, st, ap, wr, dir, sg, far);
  }

  _hand(ctx, st, ap, at, dir, sg, far) {
    const H = this.H, hs = this.B.hand * H, skin = far ? _fsh(this.sp.skin, 0.06) : this.sp.skin, kind = ap.hand || 'relax';
    const L = st.L(0.003), sh = _fsh(this.sp.skin, 0.16);
    ctx.save(); ctx.translate(at[0], at[1]); ctx.rotate(dir - Math.PI / 2 + _rad(ap.w || 0) * sg);
    const th = -sg;                                                // the thumb is on the body's side of the hand
    /* cartoon hands: a palm, four fingers as rounded capsules side by side (their tips make the outline bumpy, which
       reads as fingers with no lines drawn), and a thumb in a separate fill so its edge shows */
    const fingers = (spread, len, curl, from = 0) => { for (let k = from; k < 4; k++) { const u = (k - 1.5) / 1.5, ang = u * spread;
      const x0 = th * u * hs * 0.19, y0 = hs * 0.52, L = len * hs * (1 - Math.abs(u + 0.3) * 0.12);
      _cap(ctx, x0, y0, x0 + th * Math.sin(ang) * L + th * curl * hs, y0 + Math.cos(ang) * L, hs * 0.088, hs * 0.08); } };
    const thumb = (x1, y1) => _cel(ctx, () => _cap(ctx, th * hs * 0.2, hs * 0.3, th * x1 * hs, y1 * hs, hs * 0.1, hs * 0.08), skin, L, sh);
    if (kind === 'point') {
      /* a pointing hand, the classic cartoon one: a fist that is a rounded box (not a ball) narrowing to the wrist, the
         index finger straight out from its top knuckle, the three curled fingers as a stepped front of rounded
         knuckles below it with fine creases between them (one shape, not separate rimmed bumps), and a short thumb
         lying along the side from the wrist to the curled middle finger, its tip just under the index */
      const u = -th, hull = [];
      for (const [x, y, r] of [[u * 0.13, 0.06, 0.07], [-u * 0.12, 0.06, 0.07], [u * 0.17, 0.5, 0.07], [-u * 0.19, 0.46, 0.08]])
        for (let i = 0; i < 12; i++) { const a = i / 12 * 2 * Math.PI; hull.push([(x + Math.cos(a) * r) * hs, (y + Math.sin(a) * r) * hs]); }
      const hp = _hull(hull).reverse(), K = [0, 1, 2].map((k) => ({ x: u * (0.05 - 0.115 * k) * hs, r: hs * [0.078, 0.075, 0.066][k], y1: hs * [0.74, 0.72, 0.66][k] }));
      _cel(ctx, () => { ctx.moveTo(hp[0][0], hp[0][1]); for (const q of hp) ctx.lineTo(q[0], q[1]); ctx.closePath();
        for (const k of K) _cap(ctx, k.x, hs * 0.46, k.x, k.y1, k.r, k.r * 0.96);
        _cap(ctx, u * hs * 0.155, hs * 0.48, u * hs * 0.15, hs * 0.86, hs * 0.088, hs * 0.08); _cap(ctx, u * hs * 0.15, hs * 0.86, u * hs * 0.14, hs * 1.16, hs * 0.08, hs * 0.066); }, skin, L, sh);
      ctx.save(); ctx.strokeStyle = sh; ctx.lineWidth = hs * 0.016; ctx.lineCap = 'round'; ctx.globalAlpha *= 0.85;
      for (let k = 0; k < 3; k++) {                                  // the creases: under the index, then between the curled fingers
        const xa = k === 0 ? u * hs * 0.085 : (K[k - 1].x + K[k].x) / 2, y1 = k === 0 ? hs * 0.78 : K[k].y1 - hs * 0.02;
        ctx.beginPath(); ctx.moveTo(xa, hs * 0.56); ctx.lineTo(xa, y1); ctx.stroke(); }
      ctx.restore();
      _cel(ctx, () => _cap(ctx, u * hs * 0.13, hs * 0.2, u * hs * 0.0, hs * 0.62, hs * 0.08, hs * 0.064), skin, [L[0] * 1.6, L[1] * 1.6], sh);   // a solid thumb with its own shaded edge (a faint one reads as a ghost outline)
      ctx.save(); ctx.strokeStyle = sh; ctx.lineWidth = hs * 0.016; ctx.lineCap = 'round'; ctx.globalAlpha *= 0.8;   // the thumb's lower edge, so it lies on the fist
      ctx.beginPath(); ctx.moveTo(-u * hs * 0.0, hs * 0.26); ctx.quadraticCurveTo(-u * hs * 0.06, hs * 0.5, -u * hs * 0.04, hs * 0.64); ctx.stroke(); ctx.restore();
    } else if (kind === 'open') {
      /* the back of an open hand (resting on the belly, a gesture): a palm longer than wide that narrows to the
         wrist, jointed fingers that fan a little apart, each with its own edge near the tips (fused at the base, as
         a hand's webbing is), staggered lengths, and the thumb angled out from the side, short and in two parts */
      const W = hs * 0.23, J = [0, 1, 2, 3].map((j) => {
        const x0 = th * W * 0.66 * (1 - 2 * j / 3), a1 = th * (0.04 - 0.022 * j) - (j === 3 ? th * 0.03 : 0), a2 = a1 - th * 0.12;   // together (the little finger a touch apart), softly curved
        const l1 = hs * [0.25, 0.28, 0.26, 0.2][j], l2 = hs * [0.2, 0.22, 0.21, 0.17][j], rf = hs * 0.075 * [1, 1.02, 0.97, 0.85][j];
        const y0 = hs * 0.5 - hs * 0.02 * Math.abs(j - 1.3), p1 = [x0 + Math.sin(a1) * l1, y0 + Math.cos(a1) * l1], p2 = [p1[0] + Math.sin(a2) * l2, p1[1] + Math.cos(a2) * l2];
        return { x0, y0, p1, p2, rf, pm: [lerp(x0, p1[0], 0.45), lerp(y0, p1[1], 0.45)] };
      });
      const finger = (f, from) => { _cap(ctx, from[0], from[1], f.p1[0], f.p1[1], f.rf, f.rf * 0.94); _cap(ctx, f.p1[0], f.p1[1], f.p2[0], f.p2[1], f.rf * 0.94, f.rf * 0.8); };
      _cel(ctx, () => { _cap(ctx, th * W * 0.5, hs * 0.16, th * W * 1.12, hs * 0.36, hs * 0.1, hs * 0.085); _cap(ctx, th * W * 1.12, hs * 0.36, th * W * 1.32, hs * 0.56, hs * 0.085, hs * 0.068); }, skin, L, sh);   // the thumb, under the palm's edge: thick at its root, lying close along the index finger, not a peg out to the side
      _cel(ctx, () => { ctx.moveTo(-W * 0.7, hs * 0.02); ctx.bezierCurveTo(-W * 1.02, hs * 0.16, -W * 1.06, hs * 0.4, -W * 0.92, hs * 0.55);   // rounded, the wrist about 70% of the palm
        ctx.quadraticCurveTo(0, hs * 0.6, W * 0.92, hs * 0.55); ctx.bezierCurveTo(W * 1.06, hs * 0.4, W * 1.02, hs * 0.16, W * 0.7, hs * 0.02); ctx.quadraticCurveTo(0, -hs * 0.04, -W * 0.7, hs * 0.02); ctx.closePath();
        for (const f of J) finger(f, [f.x0, f.y0]); }, skin, L, sh);
      /* the fingers lie together: fine creases part them from the knuckle line to near the tips (a rim round each
         finger would split them into a fan of separate stripes) */
      ctx.save(); ctx.strokeStyle = sh; ctx.lineWidth = hs * 0.014; ctx.lineCap = 'round'; ctx.globalAlpha *= 0.85;
      for (let j = 0; j < 3; j++) { const A = J[j], B2 = J[j + 1], m = (q, r, t) => [lerp(q[0], r[0], t), lerp(q[1], r[1], t)];
        const a0 = m(A.pm, B2.pm, 0.5), a1 = m(A.p1, B2.p1, 0.5), a2 = m(A.p2, B2.p2, 0.5), e = m(a1, a2, j === 2 ? 0.45 : 0.7);
        ctx.beginPath(); ctx.moveTo(a0[0], a0[1]); ctx.quadraticCurveTo(a1[0], a1[1], e[0], e[1]); ctx.stroke(); }
      ctx.restore();
    } else if (kind === 'cup') {
      /* drawn by _prop, over the cup */
    } else if (kind === 'fist') {
      _cel(ctx, () => { _ell(ctx, 0, hs * 0.36, hs * 0.32, hs * 0.32); for (let k = 0; k < 4; k++) { const u = (k - 1.5) / 1.5; _ell(ctx, th * u * hs * 0.19, hs * 0.62, hs * 0.1, hs * 0.11); } }, skin, L, sh);
      thumb(0.0, 0.52);
    } else {
      /* relaxed: a hanging hand's palm faces the thigh, not the camera, so it turns with the body. Face on we see it
         from the thumb side: a narrow hand, its back a straight line on the outer edge, the fingers jointed and curled
         in toward the thigh (the middle finger's tip just past the index), the fleshy palm on the inner edge and the
         thumb lying down its front. Side on we see its back: full width, the fingers side by side, foreshortened as
         they curl away. The wrist is narrower than the hand, so it never reads as a slab or a paw */
      const kf = lerp(0.7, 1, Math.min(1, Math.abs(st.rig.s) * 1.15)), fs = Math.sign(st.rig.s) || th, h = hs * lerp(1, 0.87, kf);   // never edge on: a hanging hand turns its back a little forward (as most people's do), so face on the back of the hand and the fingers show, with the thumb at its side: a hand, not a paddle
      const W = h * lerp(0.2, 0.215, kf), Ww = W * lerp(0.66, 0.7, kf), yK = h * 0.52;
      const F = [0, 1, 2, 3].map((j) => {                           // j: index .. little finger
        const rf = h * 0.07 * [1, 1.03, 0.97, 0.84][j];
        const x0 = th * lerp(W * (0.4 - 0.32 * j), W * 0.68 * (1 - 2 * j / 3), (kf - 0.45) / 0.55);   // face on, a little spread (the hand is turned a touch), the index on the thumb's side
        const c1 = _rad([8, 10, 13, 16][j]), c2 = c1 + _rad(30);
        const l1 = h * [0.23, 0.25, 0.24, 0.19][j] * lerp(1, 0.55 + 0.45 * Math.cos(c1), kf), l2 = h * [0.19, 0.21, 0.2, 0.16][j] * lerp(1, 0.55 + 0.45 * Math.cos(c2), kf);
        const v1 = c1 * (1 - kf), v2 = c2 * (1 - kf), y0 = yK - h * 0.03 * Math.abs(j - 1.2) * kf;
        const p1 = [x0 + th * Math.sin(v1) * l1, y0 + Math.cos(v1) * l1], p2 = [p1[0] + th * Math.sin(v2) * l2, p1[1] + Math.cos(v2) * l2];
        return { x0, y0, p1, p2, rf };
      });
      const side = (sg2) => sg2 === th ? { w: W * lerp(1.1, 1, kf), y: h * lerp(0.76, 0.56, kf) } : { w: W * lerp(0.98, 1, kf), y: h * 0.56 };
      const palm = () => {                                           // left side down, right side up (anticlockwise on screen)
        const Lf = side(-1), R = side(1);
        ctx.moveTo(-Ww, 0); ctx.bezierCurveTo(-Lf.w * 1.02, h * 0.18, -Lf.w * 1.04, h * 0.42, -Lf.w * 0.96, Lf.y);
        ctx.quadraticCurveTo(0, h * lerp(0.74, 0.62, kf), R.w * 0.96, R.y); ctx.bezierCurveTo(R.w * 1.04, h * 0.42, R.w * 1.02, h * 0.18, Ww, 0); ctx.closePath();
        for (let j = 3; j >= 0; j--) { const f = F[j]; _cap(ctx, f.x0, f.y0, f.p1[0], f.p1[1], f.rf, f.rf * 0.93); _cap(ctx, f.p1[0], f.p1[1], f.p2[0], f.p2[1], f.rf * 0.93, f.rf * 0.8); }
      };
      const thA = [lerp(th * W * 0.42, fs * W * 0.6, kf), h * lerp(0.2, 0.15, kf)], thB = [lerp(th * W * 0.55, fs * W * 1.1, kf), h * lerp(0.66, 0.55, kf)];   // its tip meets the curled index finger: no gap, so no hook
      const thumbR = () => _cap(ctx, thA[0], thA[1], thB[0], thB[1], h * 0.074, h * 0.056);   // short: it ends near the index finger's middle joint
      if (kf > 0.6) _cel(ctx, thumbR, _fsh(skin, 0.05), L, sh);       // side on the thumb is behind the hand's leading edge
      _cel(ctx, palm, skin, L, sh);
      if (kf > 0.4) {                                                 // seen from the back, faint short lines part the fingers near their tips
        ctx.save(); ctx.strokeStyle = sh; ctx.lineWidth = h * 0.018; ctx.lineCap = 'round'; ctx.globalAlpha *= Math.min(1, (kf - 0.4) * 2.5) * 0.5;
        for (let j = 0; j < 3; j++) { const a2 = F[j], b2 = F[j + 1], m = (q, r) => [(q[0] + r[0]) / 2, (q[1] + r[1]) / 2];
          const q0 = m(a2.p1, b2.p1), q1 = m(a2.p2, b2.p2); ctx.beginPath(); ctx.moveTo(lerp(q0[0], q1[0], 0.1), lerp(q0[1], q1[1], 0.1) - h * 0.04); ctx.lineTo(q1[0], q1[1] - h * 0.035); ctx.stroke(); }
        ctx.restore();
      }
      if (kf <= 0.6) {                                                // face on the thumb lies down the hand's front, toward us
        _cel(ctx, thumbR, skin, L, sh);
        ctx.save(); ctx.strokeStyle = sh; ctx.lineWidth = h * 0.016; ctx.lineCap = 'round'; ctx.globalAlpha *= 0.55 * (1 - kf / 0.6);   // the curled index finger's middle joint
        const f = F[0]; ctx.beginPath(); ctx.moveTo(f.p1[0] - th * f.rf * 0.7, f.p1[1] - h * 0.01); ctx.quadraticCurveTo(f.p1[0], f.p1[1] + h * 0.03, f.p1[0] + th * f.rf * 0.6, f.p1[1] + h * 0.005); ctx.stroke(); ctx.restore();
      }
    }
    ctx.restore();
    if (kind === 'cup') this._prop(ctx, st, 'cup', at, dir, sg, 'front');
  }

  _prop(ctx, st, kind, at, dir, sg, layer) {
    const H = this.H, hs = this.B.hand * H, skin = this.sp.skin, pr = (this.sp.props || {}).cup || {};
    const r0 = 0.026 * H, r1 = 0.033 * H, hh = 0.09 * H, cx = at[0] - sg * r1 * 1.05, cy = at[1] + hs * 0.08;
    if (layer === 'back') {
      const paper = pr.color || '#f2ede4', band = pr.sleeve || '#9a6a45', lid = pr.lid || '#ffffff';
      const body = () => { ctx.moveTo(cx - r1, cy - hh / 2); ctx.lineTo(cx + r1, cy - hh / 2); ctx.lineTo(cx + r0, cy + hh / 2); ctx.lineTo(cx - r0, cy + hh / 2); ctx.closePath(); };
      /* the thumb goes round the back of the cup, out of sight: a tip showing past the far edge read as a nub */
      _cel(ctx, body, paper, st.L(0.004), _fsh(paper, 0.12));
      ctx.save(); ctx.beginPath(); body(); ctx.clip(); ctx.fillStyle = band; ctx.fillRect(cx - r1 * 1.2, cy - hh * 0.1, r1 * 2.4, hh * 0.38); ctx.restore();
      ctx.beginPath(); _cap(ctx, cx - r1 * 1.08, cy - hh / 2 - 0.004 * H, cx + r1 * 1.08, cy - hh / 2 - 0.004 * H, 0.006 * H, 0.006 * H); ctx.fillStyle = lid; ctx.fill();
      ctx.beginPath(); _ell(ctx, cx, cy - hh / 2 - 0.011 * H, r1 * 0.8, 0.007 * H); ctx.fillStyle = _fsh(lid, 0.06); ctx.fill();
    } else {
      /* the fingers wrap round the cup: each one runs round the cylinder from its side (where the knuckles are) toward
         the front, so on screen it is squeezed near the knuckles and widens toward the tip (x = r sin of the angle
         round), and a band round a cup seen from a little above bows down as it comes to the front. They fan a
         little from the knuckles (the little finger angles down), lie against each other with creases only toward
         the tips, and end at staggered, blunt tips, the middle reaching furthest: a hand wrapped round a cup, not a
         stack of even stripes laid across it. The part round the cup's side is in shade, which shows the turn */
      const sk = _fsh(skin, 0.16), gap = hs * 0.118, Lh = st.L(0.003), rfB = hs * 0.08, e = r1 * 0.27;
      const arcs = [0, 1, 2, 3].map((k) => {
        const end = _rad([16, 6, 12, 30][k]), wk = [1, 1.04, 0.98, 0.86][k], y0 = cy - hh * 0.02 + k * gap * 0.86, fan = (k - 1.2) * gap * 0.14, rf = rfB * wk;
        const q = (t) => { const ang = lerp(_rad(96), end, t), r = lerp(r1, r0, (y0 - (cy - hh / 2)) / hh) + rf * 0.6;
          return [cx + sg * r * Math.sin(ang), y0 + fan * t + e * Math.cos(ang) * Math.min(1, t * 2.2)]; };
        return { q, rf: (t) => rf * lerp(1, 0.9, Math.pow(t, 1.3)) };
      });
      const hand = () => { _ell(ctx, cx + sg * r1 * 1.16, cy + hs * 0.17, hs * 0.19, hs * 0.29);   // the back of the hand at the cup's side
        for (const A of arcs) for (let i = 0; i < 8; i++) { const a2 = A.q(i / 8), b2 = A.q((i + 1) / 8); _cap(ctx, a2[0], a2[1], b2[0], b2[1], A.rf(i / 8), A.rf((i + 1) / 8)); } };
      /* the thumb wraps the cup's front too, above the index finger and pointing the same way, a little shorter and
         thicker, curled down at its tip: a thumb sticking up off the knuckles reads as a thumbs-up, not a grip */
      const thq = (t) => { const ang = lerp(_rad(104), _rad(38), t), r = r1 + hs * 0.05, y0 = cy - hh * 0.02 - gap * 0.95;
        return [cx + sg * r * Math.sin(ang), y0 + e * Math.cos(ang) * Math.min(1, t * 2) + gap * 0.25 * t * t]; };
      _cel(ctx, () => { for (let i = 0; i < 6; i++) { const a2 = thq(i / 6), b2 = thq((i + 1) / 6); _cap(ctx, a2[0], a2[1], b2[0], b2[1], hs * 0.085, hs * 0.075); } }, skin, Lh, sk);
      _cel(ctx, hand, skin, Lh, sk);
      ctx.save(); ctx.beginPath(); hand(); ctx.clip();                 // the turn: shade where the fingers go round the cup's side
      const gc = _fsh(skin, 0.1), gx = ctx.createLinearGradient(cx + sg * r1 * 1.05, 0, cx + sg * r1 * 0.5, 0);
      gx.addColorStop(0, gc); gx.addColorStop(1, gc + '00');          // (fading to the same colour, clear: fading to clear black turns it grey)
      ctx.fillStyle = gx; ctx.fillRect(cx - r1 * 3, cy - hh, r1 * 6, hh * 2); ctx.restore();
      /* the creases: where each finger lies on the next, from about halfway to the tip (full length they would cut
         the fingers into stripes) */
      ctx.save(); ctx.strokeStyle = sk; ctx.lineWidth = hs * 0.016; ctx.lineCap = 'round';
      for (let k = 0; k < 3; k++) { const A = arcs[k], B2 = arcs[k + 1], t1 = k === 2 ? 0.84 : 0.94;
        ctx.beginPath(); for (let i = 0; i <= 12; i++) { const t = lerp(0.62, t1, i / 12), a2 = A.q(t), b2 = B2.q(t), p = [(a2[0] + b2[0]) / 2, (a2[1] + b2[1]) / 2 + hs * 0.006];
          if (i) ctx.lineTo(p[0], p[1]); else ctx.moveTo(p[0], p[1]); } ctx.stroke(); }
      ctx.restore();
    }
  }

  /* ---------- the head (head units: 1 tall, origin at its middle, y down, z toward the camera) ---------- */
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
    if (pass === 'back') {
      ctx.beginPath(); hullPath(); ctx.fillStyle = _fsh(hairC, 0.22); ctx.fill();
      this._locks(ctx, P, hairC, yaw, 'back');
      if (hd.tail) this._tail(ctx, P, hairC, yaw);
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
    this._dX = dX;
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
    /* the mouth */
    {
      const mw = F.mouthW * (0.45 + 0.55 * Math.abs(c)), mc = P(this._surf(0, F.mouthY, 0.005));
      const mm = _mouthAt(this.track, t);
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
    ctx.lineWidth = 0.035; ctx.beginPath(); ctx.arc(top[0] - 0.06, top[1] + 0.48, 0.38, -Math.PI * 0.74, -Math.PI * 0.6); ctx.stroke();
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
    ctx.restore();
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
