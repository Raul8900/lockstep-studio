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

const TOON_BUILD = {
  m: { head: 0.228, shW: 0.13, waistW: 0.088, hipW: 0.094, arm: 0.046, fore: 0.04, thigh: 0.05, knee: 0.038, ankle: 0.028, hand: 0.072,
    face: { Wc: 0.4, chinW: 0.25, jawK: 2.3, Dc: 0.46, eyeY: 0.075, eyeX: 0.16, eye: [0.052, 0.07], browY: -0.065, noseY: 0.205, mouthY: 0.315, mouthW: 0.15 } },
  f: { head: 0.236, shW: 0.104, waistW: 0.068, hipW: 0.097, arm: 0.039, fore: 0.034, thigh: 0.047, knee: 0.034, ankle: 0.024, hand: 0.064,
    face: { Wc: 0.385, chinW: 0.17, jawK: 1.55, Dc: 0.45, eyeY: 0.08, eyeX: 0.155, eye: [0.05, 0.068], browY: -0.06, noseY: 0.205, mouthY: 0.305, mouthW: 0.13 } },
};

/* hair styles: a hairline (pairs [azimuth, y] from the front, 0, round to the back, PI; y in head units, down)
   for the right side, mirrored unless `left` is given; th: thickness over the skull; vol: extra height on top;
   extra: points [x, y, z] the silhouette takes in (a quiff, a bun); hang: long hair below the head
   [y, half width, half depth] (behind the shoulders); part: the side the parting is on (-1, 1, 0 none) */
const TOON_HAIR = {
  quiff: { th: 0.05, vol: 0.07, line: [[0, -0.3], [0.35, -0.29], [0.7, -0.24], [1.1, -0.12], [1.32, 0.06], [1.5, -0.02], [1.75, 0.1], [2.4, 0.26], [Math.PI, 0.32]],
    extra: [[0.1, -0.6, 0.3], [-0.12, -0.61, 0.18], [0.24, -0.56, 0.22]], part: -1, strands: 2 },
  swept: { th: 0.045, vol: 0.035, line: [[0, -0.2], [0.3, -0.25], [0.7, -0.22], [1.1, -0.1], [1.32, 0.05], [1.5, -0.02], [1.75, 0.08], [2.4, 0.24], [Math.PI, 0.3]],
    left: [[0, -0.19], [0.22, -0.14], [0.5, -0.15], [0.8, -0.15], [1.1, -0.08], [1.32, 0.05], [1.5, -0.02], [1.75, 0.08], [2.4, 0.24], [Math.PI, 0.3]],
    extra: [[0.1, -0.54, 0.34]], part: 1, strands: 2 },
  crop: { th: 0.05, vol: 0.06, line: [[0, -0.28], [0.4, -0.27], [0.75, -0.22], [1.1, -0.1], [1.32, 0.05], [1.5, -0.02], [1.75, 0.08], [2.4, 0.24], [Math.PI, 0.3]], part: 0 },
  curly: { th: 0.08, vol: 0.12, line: [[0, -0.27], [0.4, -0.26], [0.75, -0.2], [1.1, -0.08], [1.32, 0.05], [1.5, -0.02], [1.75, 0.08], [2.4, 0.25], [Math.PI, 0.3]], part: 0, bumps: 9 },
  long: { th: 0.04, vol: 0.05, line: [[0, -0.26], [0.22, -0.24], [0.48, -0.12], [0.78, 0.08], [1.1, 0.42], [1.38, 0.95], [1.65, 1.35], [Math.PI, 1.35]],
    left: [[0, -0.26], [0.28, -0.19], [0.52, -0.04], [0.8, 0.12], [1.1, 0.42], [1.38, 0.95], [1.65, 1.35], [Math.PI, 1.35]],
    hang: [[0.3, 0.42, 0.32], [0.8, 0.42, 0.26], [1.25, 0.41, 0.22], [1.42, 0.35, 0.17]], part: 1, strands: 2 },
  bob: { th: 0.05, vol: 0.05, line: [[0, -0.12], [0.25, -0.13], [0.5, -0.08], [0.8, 0.08], [1.1, 0.42], [1.35, 0.56], [Math.PI, 0.54]],
    hang: [[0.3, 0.45, 0.34], [0.5, 0.44, 0.3], [0.58, 0.4, 0.26]], part: 0, strands: 0, fringe: true },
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
    const hs = (pose.shift || 0) * H, m = this._hm();
    const shY = -(0.985 - this.B.head - (f ? 0.018 : 0.024)) * H, hipY = -0.42 * H, crotch = -0.385 * H;
    const tiltR = _rad(pose.tilt);                               // the hips tilt down to the side they shift to; the shoulders tilt back
    const cx = hs * 0.35;                                         // the chest sits over the feet more than the hips do
    const shJ = (sg) => [cx + sg * (B.shW * H - B.arm * H * 0.55) * wf, shY + 0.024 * H - sg * Math.sin(-tiltR * 0.5) * B.shW * H];
    const hy = clamp(yb + _rad(pose.head && pose.head.turn), -0.82, 0.82);   // the head cheats to the camera: never past a deep three-quarter, so the face always reads
    const legs = pose.legs || {};
    const foot = (sg) => {
      const L = legs[sg < 0 ? 'l' : 'r'] || {};
      const x0 = (L.x != null ? L.x : sg * 0.045) * H;            // the spec's foot offsets are in H, screen side, facing the camera
      const fx = x0 * Math.abs(c) + (sg * s > 0 ? 1 : -1) * Math.abs(s) * Math.abs(x0) * 0.8;   // turned, a step reads along the floor
      return [hs * 0.2 + fx, 0];
    };
    return { yb, c, s, wf, f, H, hs, shY, hipY, crotch, cx, shJ, headYaw: hy, near: s >= 0 ? 1 : -1, foot, tiltR,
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
    this._pts = {};
    const arms = pose.arms || {};
    const ord = rig.near > 0 ? ['r', 'l'] : ['l', 'r'];          // turned to screen right, the figure's 'r' arm is the far one
    const far = ord[0], nearA = ord[1], farA = arms[far] || {};
    const farHidden = Math.abs(rig.s) > 0.82 && (farA.a == null || farA.a < 30) && !farA.front;
    this._head(ctx, st, 'back');
    this._legs(ctx, st);
    if (!farA.front && !farHidden) this._arm(ctx, st, far, true);
    this._neck(ctx, st);
    this._torso(ctx, st);
    this._head(ctx, st, 'front');
    this._arm(ctx, st, nearA, false);
    if (farA.front) this._arm(ctx, st, far, true);
    ctx.restore();
  }

  _limb(ctx, pts, ws) {                                          // a smooth tapered limb through joints: [p0, p1, p2], widths at each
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
      P.push([x, y]); W.push(lerp(ws[j], ws[j + 1], v));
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
      const hip = [rig.hs + sg * 0.048 * H * rig.c, rig.hipY + 0.035 * H - sg * Math.sin(rig.tiltR) * 0.05 * H];
      const ft = rig.foot(sg), ank = [ft[0], -0.05 * H];
      const kn = [lerp(hip[0], ank[0], 0.5) + rig.s * 0.008 * H, lerp(hip[1], ank[1], 0.52)];
      const farLeg = sg !== order[1];
      const col = farLeg && Math.abs(rig.s) > 0.3 ? _fsh(legC, 0.12) : legC;
      const w = [B.thigh * H * (skirt ? 0.62 : 1), B.knee * H * (skirt ? 0.72 : 1), B.ankle * H * (skirt ? 0.85 : 1)];
      _cel(ctx, () => this._limb(ctx, [hip, kn, ank], w), col, st.L(0.006), _fsh(col, 0.2));
      if (!skirt && bot.cuff !== false) {                         // a turned-up hem
        ctx.beginPath(); _ell(ctx, ank[0], ank[1] - 0.008 * H, w[2] * 1.04, 0.007 * H); ctx.fillStyle = _fsh(col, 0.1); ctx.fill();
      }
      this._shoe(ctx, st, [ank[0], 0], shoe, farLeg);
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
    ctx.fillStyle = _fsh(skin, 0.1); ctx.fill();                   // the neck: one flat shade a step below the face, in the head's shadow
    ctx.save(); ctx.clip(); ctx.beginPath(); _ell(ctx, x + rig.s * 0.006 * H, rig.neck[1] - 0.004 * H, nw * 1.4, 0.012 * H); ctx.fillStyle = _fsh(skin, 0.2); ctx.fill(); ctx.restore();
  }

  /* the torso's outline: a smooth shape through the shoulder, chest, waist and hip on each side */
  _torsoPts(rig, extra = 0) {
    const H = this.H, B = this.B, wf = rig.wf, s = rig.s, f = rig.f;
    const top = rig.shY, hip = rig.hipY + 0.045 * H, cx = rig.cx, hx = rig.hs;
    const side = (sg) => {
      const front = sg * s > 0 ? Math.abs(s) : 0, back = sg * s < 0 ? Math.abs(s) : 0;
      const chest = (f ? 0.022 : 0.012) * H * front - 0.004 * H * back;
      const w0 = B.shW * H * wf + extra, w1 = (B.shW * 0.94) * H * wf + chest + extra, w2 = B.waistW * H * wf + extra + (front ? 0.006 * H * front : 0), w3 = B.hipW * H * wf + extra;
      return [[cx + sg * w0 * 0.72, top - 0.006 * H], [cx + sg * w0, top + 0.03 * H], [cx + sg * w1, top + 0.1 * H],
        [lerp(cx, hx, 0.6) + sg * w2, top + 0.2 * H], [hx + sg * w3, hip]];
    };
    const r = side(1), l = side(-1);
    return r.concat([[hx, hip + 0.008 * H]], l.reverse(), [[cx, top - 0.012 * H]]);
  }

  _torso(ctx, st) {
    const { rig } = st, H = this.H, out = this.sp.outfit || {}, top = out.top || { type: 'tee', color: '#6a8caf' }, skin = this.sp.skin;
    const s = rig.s, cx = rig.cx, shY = rig.shY;
    const path = () => _spl(ctx, this._torsoPts(rig));
    const col = top.color;
    /* a hood lies round the back of the neck, behind it */
    if (top.type === 'hoodie') {
      ctx.beginPath(); const ng = this._neckG(rig); _ell(ctx, ng.x - s * 0.012 * H, shY - 0.006 * H, ng.nw * 1.9, 0.026 * H); ctx.fillStyle = _fsh(col, 0.22); ctx.fill();
    }
    if (top.type === 'jacket') {                                  // the jacket's collar stands behind the neck
      const ng = this._neckG(rig); ctx.beginPath(); _ell(ctx, ng.x - s * 0.008 * H, shY - 0.004 * H, ng.nw * 1.55, 0.02 * H); ctx.fillStyle = _fsh(col, 0.25); ctx.fill();
    }
    if (top.type === 'jacket' || top.type === 'hoodie') this._neck(ctx, st);   // the neck stays in front of the collar behind it
    _cel(ctx, path, col, st.L(0.008), _fsh(col, 0.18));
    ctx.save(); ctx.beginPath(); path(); ctx.clip();
    const mid = cx + s * 0.07 * H * (rig.f ? 1.1 : 1);             // the body's front centre line, turned
    const fw = Math.abs(rig.c), neckC = _fsh(skin, 0.1);
    const NG = this._neckG(rig), nX = NG.x, nR = NG.nw * 1.05;
    const neckUp = (cy) => { ctx.fillStyle = neckC; ctx.fill(); ctx.beginPath(); ctx.moveTo(nX - NG.nw, NG.top); ctx.lineTo(nX + NG.nw, NG.top); ctx.lineTo(nX + nR, cy); ctx.lineTo(nX - nR, cy); ctx.closePath(); };   // filled apart: opposite windings would cancel   // the opening joins the neck above it, no seam
    if (top.type === 'jacket') {
      /* the shirt under an open jacket, its round neck, and the jacket's two fronts */
      const under = top.under || '#f3efe7', ow = 0.032 * H * fw + 0.008 * H;
      ctx.beginPath(); ctx.moveTo(mid - ow, shY - 0.004 * H); ctx.quadraticCurveTo(mid, shY + 0.03 * H, mid + ow, shY - 0.004 * H); ctx.lineTo(mid + ow * 0.8, rig.hipY + 0.04 * H); ctx.lineTo(mid - ow * 0.8, rig.hipY + 0.04 * H); ctx.closePath();
      ctx.fillStyle = under; ctx.fill();
      ctx.beginPath(); _ell(ctx, nX, shY - 0.004 * H, nR, 0.02 * H); neckUp(shY - 0.004 * H); ctx.fillStyle = neckC; ctx.fill();
      ctx.lineWidth = 0.006 * H; ctx.strokeStyle = _fsh(under, 0.1); ctx.beginPath(); ctx.ellipse(nX, shY - 0.004 * H, nR + 0.003 * H, 0.023 * H, 0, 0.08 * Math.PI, 0.92 * Math.PI); ctx.stroke();
      ctx.strokeStyle = _fsh(col, 0.3); ctx.lineWidth = 0.005 * H; ctx.lineCap = 'round';
      for (const sg of [-1, 1]) { if (fw < 0.4 && sg * s < 0) continue;
        ctx.beginPath(); ctx.moveTo(mid + sg * ow, shY); ctx.lineTo(mid + sg * ow * 0.8, rig.hipY + 0.06 * H); ctx.stroke();
        /* the lapel: a folded triangle from the shoulder seam down to the first button */
        const lap = () => { ctx.moveTo(mid + sg * ow * 0.7, shY - 0.012 * H); ctx.lineTo(mid + sg * ow * 0.9, shY + 0.1 * H);
          ctx.lineTo(mid + sg * (ow + 0.03 * H * fw), shY + 0.06 * H); ctx.lineTo(mid + sg * (ow + 0.045 * H * fw), shY + 0.012 * H); ctx.closePath(); };
        ctx.beginPath(); lap(); ctx.fillStyle = sg * s > 0 || fw > 0.9 ? _flt(col, 0.06) : _fsh(col, 0.1); ctx.fill();
        ctx.beginPath(); ctx.moveTo(mid + sg * ow * 0.9, shY + 0.1 * H); ctx.lineTo(mid + sg * (ow + 0.03 * H * fw), shY + 0.06 * H); ctx.stroke(); }
      /* the hem band */
      ctx.fillStyle = _fsh(col, 0.2); ctx.fillRect(cx - 0.3 * H, rig.hipY + 0.032 * H, 0.6 * H, 0.016 * H);
    } else if (top.type === 'hoodie') {
      /* drawstrings, a pocket, the rib at the hem */
      ctx.strokeStyle = top.string || _flt(col, 0.55); ctx.lineWidth = 0.005 * H; ctx.lineCap = 'round';
      for (const sg of [-1, 1]) { if (fw < 0.35 && sg * s < 0) continue;
        ctx.beginPath(); ctx.moveTo(mid + sg * 0.018 * H * fw, shY + 0.008 * H); ctx.lineTo(mid + sg * 0.02 * H * fw, shY + 0.075 * H); ctx.stroke(); }
      ctx.fillStyle = _fsh(col, 0.1); const pw = 0.07 * H * (0.3 + 0.7 * fw);
      ctx.beginPath(); ctx.moveTo(mid - pw, rig.hipY - 0.03 * H); ctx.lineTo(mid + pw, rig.hipY - 0.03 * H); ctx.lineTo(mid + pw * 1.18, rig.hipY + 0.03 * H); ctx.lineTo(mid - pw * 1.18, rig.hipY + 0.03 * H); ctx.closePath(); ctx.fill();
      ctx.fillStyle = _fsh(col, 0.16); ctx.fillRect(cx - 0.3 * H, rig.hipY + 0.03 * H, 0.6 * H, 0.02 * H);
      /* the hood's front edge round the neck */
      ctx.beginPath(); _ell(ctx, nX, shY - 0.002 * H, nR + 0.014 * H, 0.025 * H); ctx.fillStyle = _fsh(col, 0.14); ctx.fill();
      ctx.beginPath(); _ell(ctx, nX, shY - 0.008 * H, nR, 0.017 * H); neckUp(shY - 0.008 * H); ctx.fillStyle = neckC; ctx.fill();
    } else if (top.type === 'sweater' || top.type === 'tee') {
      const nw = (top.type === 'tee' ? 0.038 : 0.032) * H * (0.45 + 0.55 * fw);
      ctx.beginPath(); _ell(ctx, nX, shY - 0.004 * H, nR + 0.012 * H, 0.024 * H); ctx.fillStyle = _fsh(col, 0.16); ctx.fill();
      ctx.beginPath(); _ell(ctx, nX, shY - 0.009 * H, nR, 0.018 * H); neckUp(shY - 0.009 * H); ctx.fillStyle = neckC; ctx.fill();
      if (top.type === 'sweater') { ctx.fillStyle = _fsh(col, 0.14); ctx.fillRect(cx - 0.3 * H, rig.hipY + 0.028 * H, 0.6 * H, 0.022 * H); }
      if (top.tuck) { ctx.fillStyle = (out.bottom || {}).color || '#333'; ctx.fillRect(cx - 0.3 * H, rig.hipY + 0.02 * H, 0.6 * H, 0.08 * H); }
    } else if (top.type === 'shirt') {
      const nw = 0.03 * H * (0.45 + 0.55 * fw);
      ctx.beginPath(); ctx.moveTo(mid - nw, shY - 0.012 * H); ctx.lineTo(mid + nw, shY - 0.012 * H); ctx.lineTo(mid, shY + 0.04 * H); ctx.closePath(); ctx.fillStyle = _fsh(skin, 0.1); ctx.fill();
      for (const sg of [-1, 1]) { if (fw < 0.35 && sg * s < 0) continue;     // the collar's points
        ctx.beginPath(); ctx.moveTo(mid + sg * nw * 1.25, shY - 0.016 * H); ctx.lineTo(mid + sg * nw * 0.2, shY + 0.03 * H); ctx.lineTo(mid + sg * nw * 1.5, shY + 0.022 * H); ctx.closePath(); ctx.fillStyle = _flt(col, 0.12); ctx.fill(); }
      ctx.strokeStyle = _fsh(col, 0.22); ctx.lineWidth = 0.004 * H; ctx.beginPath(); ctx.moveTo(mid, shY + 0.04 * H); ctx.lineTo(mid + s * 0.005 * H, rig.hipY + 0.05 * H); ctx.stroke();
      ctx.fillStyle = _flt(col, 0.4); for (let k = 0; k < 4; k++) { ctx.beginPath(); _ell(ctx, mid + 0.006 * H, shY + (0.07 + k * 0.065) * H, 0.004 * H, 0.004 * H); ctx.fill(); }
    }
    ctx.restore();
  }

  /* ---------- arms and hands ---------- */
  _arm(ctx, st, side, far) {
    const { rig, pose } = st, H = this.H, B = this.B, sg = side === 'l' ? -1 : 1;
    const ap = Object.assign({ a: 9, e: 8 }, (pose.arms || {})[side] || {});
    const top = (this.sp.outfit || {}).top || {}, skin = this.sp.skin;
    const sh = rig.shJ(sg);
    const a1 = _rad(ap.a), a2 = _rad(ap.a - ap.e);
    const L1 = 0.132 * H, L2 = 0.118 * H;
    /* side on, an arm swings in the body's plane: its outward reach shortens */
    const sx = (k) => sg * k * lerp(1, 0.55, Math.abs(rig.s));
    const el = [sh[0] + sx(Math.sin(a1)) * L1, sh[1] + Math.cos(a1) * L1];
    const wr = [el[0] + sx(Math.sin(a2)) * L2, el[1] + Math.cos(a2) * L2];
    if (ap.hand === 'pocket') { wr[0] = rig.hs + sg * B.hipW * H * rig.wf * 0.85; wr[1] = rig.hipY + 0.03 * H; el[0] = sh[0] + sg * 0.03 * H; el[1] = sh[1] + 0.15 * H; }
    const sleeve = top.sleeve != null ? top.sleeve : (top.type === 'tee' ? 0.45 : 1);
    const col = far && Math.abs(rig.s) > 0.25 ? _fsh(top.color || '#777', 0.1) : (top.color || '#777');
    const w = [B.arm * H * 0.5, B.fore * H * 0.5 * 1.02, B.fore * H * 0.42];
    const L = st.L(0.005);
    this._pts['hand.' + side] = wr.slice();
    this._pts['elbow.' + side] = el.slice();
    const dir = Math.atan2(wr[1] - el[1], wr[0] - el[0]);
    if (ap.hand === 'cup') this._prop(ctx, st, 'cup', wr, dir, sg, 'back');
    if (sleeve >= 1) {
      _cel(ctx, () => this._limb(ctx, [sh, el, wr], w), col, L, _fsh(col, 0.2));
      /* the cuff: a darker band across the sleeve's end, inside the sleeve */
      ctx.save(); ctx.beginPath(); this._limb(ctx, [sh, el, wr], w); ctx.clip();
      const c0 = [lerp(el[0], wr[0], 0.86), lerp(el[1], wr[1], 0.86)], c1 = [lerp(el[0], wr[0], 0.93), lerp(el[1], wr[1], 0.93)];
      ctx.strokeStyle = _fsh(col, 0.14); ctx.lineWidth = Math.hypot(c1[0] - c0[0], c1[1] - c0[1]); ctx.lineCap = 'butt';
      const nx = -(wr[1] - el[1]), ny = wr[0] - el[0], nl = Math.hypot(nx, ny) || 1, mc = [(c0[0] + c1[0]) / 2, (c0[1] + c1[1]) / 2];
      ctx.beginPath(); ctx.moveTo(mc[0] - nx / nl * 0.05 * H, mc[1] - ny / nl * 0.05 * H); ctx.lineTo(mc[0] + nx / nl * 0.05 * H, mc[1] + ny / nl * 0.05 * H); ctx.stroke(); ctx.restore();
    } else {
      _cel(ctx, () => this._limb(ctx, [sh, el, wr], w.map((x) => x * 0.92)), skin, L, _fsh(skin, 0.16));
      const sl = [lerp(sh[0], el[0], sleeve * 1.6), lerp(sh[1], el[1], sleeve * 1.6)];
      _cel(ctx, () => { _cap(ctx, sh[0], sh[1] - 0.01 * H, sl[0], sl[1], w[0] * 1.25, w[0] * 1.2); }, col, L, _fsh(col, 0.2));
    }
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
      /* the index finger straight out, the other three curled into a row of knuckles, the thumb over them */
      _cel(ctx, () => { _ell(ctx, 0, hs * 0.38, hs * 0.29, hs * 0.29);
        for (let k = 1; k < 4; k++) { const u = (k - 1.5) / 1.5; _ell(ctx, th * u * hs * 0.19, hs * 0.66, hs * 0.095, hs * 0.1); }
        _cap(ctx, -th * hs * 0.19, hs * 0.5, -th * hs * 0.2, hs * 1.14, hs * 0.092, hs * 0.08); }, skin, L, sh);
      thumb(0.02, 0.6);
    } else if (kind === 'open') {
      _cel(ctx, () => { _ell(ctx, 0, hs * 0.36, hs * 0.3, hs * 0.3); fingers(0.12, 0.5, 0); }, skin, L, sh);
      thumb(0.5, 0.56);
    } else if (kind === 'cup') {
      /* drawn by _prop, over the cup */
    } else if (kind === 'fist') {
      _cel(ctx, () => { _ell(ctx, 0, hs * 0.36, hs * 0.32, hs * 0.32); for (let k = 0; k < 4; k++) { const u = (k - 1.5) / 1.5; _ell(ctx, th * u * hs * 0.19, hs * 0.62, hs * 0.1, hs * 0.11); } }, skin, L, sh);
      thumb(0.0, 0.52);
    } else {
      /* relaxed: a mitten (the fingers together, slightly curled) and a thumb along it */
      _cel(ctx, () => { _ell(ctx, 0, hs * 0.38, hs * 0.29, hs * 0.3); fingers(0.06, 0.48, -0.04); }, skin, L, sh);
      thumb(0.3, 0.62);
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
      _cel(ctx, body, paper, st.L(0.004), _fsh(paper, 0.12));
      ctx.save(); ctx.beginPath(); body(); ctx.clip(); ctx.fillStyle = band; ctx.fillRect(cx - r1 * 1.2, cy - hh * 0.1, r1 * 2.4, hh * 0.38); ctx.restore();
      ctx.beginPath(); _cap(ctx, cx - r1 * 1.08, cy - hh / 2 - 0.004 * H, cx + r1 * 1.08, cy - hh / 2 - 0.004 * H, 0.006 * H, 0.006 * H); ctx.fillStyle = lid; ctx.fill();
      ctx.beginPath(); _ell(ctx, cx, cy - hh / 2 - 0.011 * H, r1 * 0.8, 0.007 * H); ctx.fillStyle = _fsh(lid, 0.06); ctx.fill();
    } else {
      /* the fingers wrap round the cup's front, the thumb on top */
      _cel(ctx, () => {
        for (let k = 0; k < 4; k++) _cap(ctx, cx + sg * r1 * 0.95, cy - hh * 0.06 + k * hs * 0.17, cx - sg * r1 * 0.25, cy - hh * 0.04 + k * hs * 0.17, hs * 0.085, hs * 0.08);
        _ell(ctx, cx + sg * r1 * 1.0, cy + hs * 0.18, hs * 0.2, hs * 0.32);
      }, skin, st.L(0.003), _fsh(skin, 0.16));
      ctx.strokeStyle = _fsh(skin, 0.2); ctx.lineWidth = hs * 0.025; ctx.lineCap = 'round';
      for (let k = 1; k < 4; k++) { ctx.beginPath(); ctx.moveTo(cx + sg * r1 * 0.2, cy - hh * 0.05 + (k - 0.5) * hs * 0.17); ctx.lineTo(cx - sg * r1 * 0.2, cy - hh * 0.05 + (k - 0.5) * hs * 0.17); ctx.stroke(); }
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
        const p = this._az(a, y, 1 + th);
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
    const chain = [];
    const a0 = -Math.PI / 2 - yaw, a1 = Math.PI / 2 - yaw;
    for (let i = 0; i <= 64; i++) {
      const a = a0 + (a1 - a0) * i / 64;
      let aa = ((a + Math.PI) % _TAU + _TAU) % _TAU - Math.PI;
      let y = this._hairline(aa);
      if (Math.sign(aa) === Math.sign(yaw) && y > 0) y = lerp(y, Math.min(y, 0.02), clamp((Math.abs(yaw) - 0.15) / 0.35));   // the rest falls behind the face
      const p = y < 0.5 ? this._az(aa, y, 1.0) : [Math.sin(aa) * 0.46, y, -0.04 + Math.cos(aa) * 0.38];
      chain.push(P(p));
    }
    for (let r = 0; r < 6; r++) for (let i = 1; i < chain.length - 1; i++) {   // even out the hairline's curve
      const a = chain[i - 1], b = chain[i + 1]; chain[i] = [(a[0] + 2 * chain[i][0] + b[0]) / 4, (a[1] + 2 * chain[i][1] + b[1]) / 4, chain[i][2]]; }
    if (hd.fringe) {                                              // a straight fringe: the hairline across the brow is a level line
      for (const p of chain) if (Math.abs(p[0]) < F.Wc * 0.95 && p[1] < 0.02) p[1] = Math.min(p[1], F.browY - 0.075);
    }
    const region = () => {
      ctx.moveTo(chain[0][0], chain[0][1]);
      _spl(ctx, chain.map((p) => [p[0], p[1]]), false, false);
      const last = chain[chain.length - 1];
      ctx.lineTo(last[0] + (last[0] > chain[0][0] ? 0.3 : -0.3), last[1]); ctx.lineTo(last[0] + (last[0] > chain[0][0] ? 0.3 : -0.3), -3);
      ctx.lineTo(chain[0][0] + (last[0] > chain[0][0] ? -0.3 : 0.3), -3); ctx.lineTo(chain[0][0] + (last[0] > chain[0][0] ? -0.3 : 0.3), chain[0][1]);
      ctx.closePath();
    };
    ctx.save(); ctx.beginPath(); facePath(); ctx.clip();
    ctx.translate(0.004, 0.014); ctx.beginPath(); region(); ctx.globalAlpha = 0.25; ctx.fillStyle = _fsh(skin, 0.3); ctx.fill();
    ctx.restore();
    ctx.save(); ctx.beginPath(); hullPath(); ctx.clip();
    _cel(ctx, region, hairC, [-0.01, -0.01], _fsh(hairC, 0.16));
    /* a band of light across the crown and a couple of strands */
    ctx.beginPath(); region(); ctx.clip();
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
    if (sp.glasses) this._glasses(ctx, P, vis, yaw);
    ctx.restore();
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
