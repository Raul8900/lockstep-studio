'use strict';
/* =====================================================================
   garments.js — period clothes tailored onto a rigged body (rigbody.js): a frock coat or a suit jacket, a
   waistcoat, a long dress, a tie, a bow or a cravat.

   Why: the bodies in assets/bodies all wear modern clothes, and no free rigged body comes in 1850s or 1920s dress,
   so a story about Elisha Otis or a Victorian engineer had nobody to show in it. A body in clothes made for it
   reads true only if the clothes follow the body as it moves, so they are made from the body itself:

     - fitted: each garment is a shell grown round the body's own surface in its rest pose. The torso is cut in
       slices up its height, each slice's outline the convex hull of the body's points there (so a coat hangs over
       the hollows, as cloth does, and below the hips one skirt hangs round both legs, not two trouser legs), grown
       out by an ease that is the cloth's thickness and looseness; a sleeve is cut the same way round the arm's
       own axis, from the shoulder joint to the wrist;
     - skinned: every vertex of a garment takes the bone weights of the body's surface under it (the nearest few
       points of the body, weighted by distance), so it bends with the shoulder, the elbow and the spine exactly as
       the body's own skin and shirt do. A skirt below the hips hangs from the hips, a little drawn by each thigh,
       so it neither splits between the legs nor stays put when the hips shift;
     - drawn as the body is: toon-shaded in two tones with the same thin darker outline (rigbody.js), in the
       garment's own colour, so a coat reads as part of the same flat cast;
     - open where clothes open: a coat's front opens in a V from its top button to the collar, its lapels folded
       back along the opening, and (a suit) its fronts cut away below the button; through the V shows the
       waistcoat, and through the waistcoat's own V the body's shirt (outfit.top, white for the period) and the tie.

   In a person's json, under "outfit" (beside top, bottom and shoes, which colour the body's own shirt, trousers and
   shoes):
     "coat":  { "type": "frock" | "suit", "color", "lapel" (its facing's colour; a shade lighter by default), "buttons"
                (a count), "length" (where the hem falls, in body heights from the floor: frock 0.3, about the knee;
                suit 0.46, the hip), "vest": false (no waistcoat under it; there is one by default) }
     "vest":  { "color", "buttons", "buttonColor" } (a waistcoat: under a coat, or alone)
     "dress": { "color", "length" (the hem, in body heights: 0.03 is the ankle), "flare" (how far the skirt bells
                out at the hem, as a share of its length: 0.32 by default), "collar": true (a high band round the neck), "trim" (the colour of
                the collar, the cuffs and a sash at the waist), "sleeves": "long" (the default) | "short", "buttons"
                (down the bodice: 6 by default, 0 for none), "buttonColor" }
     "neck":  { "type": "tie" | "bow" | "cravat", "color" }
   ===================================================================== */
const _GM_TORSO = new Set(['hips', 'spine', 'chest', 'upperChest', 'neck', 'leftShoulder', 'rightShoulder']);
const _GM_LEGS = new Set(['leftUpperLeg', 'rightUpperLeg', 'leftLowerLeg', 'rightLowerLeg']);
const _GM_K = 6;                                                    // body points whose weights a garment vertex takes

/* the body's points in its rest pose, in the model's own (unscaled) space, each with the humanoid bone that moves it
   most and its skin weights (indices into one bone list shared by every mesh of the body) */
function _gmSample(rb) {
  const T = T3, hum = rb.vrm.humanoid;
  const raw2h = new Map();
  for (const n of Object.keys(hum.humanBones)) { const r = hum.getRawBoneNode(n); if (r) raw2h.set(r, n); }
  const human = (bone) => { let b = bone; while (b && !raw2h.has(b)) b = b.parent; return b ? raw2h.get(b) : null; };
  const bones = [], bIx = new Map();
  const bi = (b) => { if (!bIx.has(b)) { bIx.set(b, bones.length); bones.push(b); } return bIx.get(b); };
  rb.root.updateMatrixWorld(true);
  const inv = rb.root.matrixWorld.clone().invert();
  const P = [], B = [], SI = [], SW = [];
  for (const o of rb.meshes) {
    const g = o.geometry, pos = g.attributes.position, si = g.attributes.skinIndex, sw = g.attributes.skinWeight, idx = g.index;
    if (!si || !sw) continue;
    const mats = Array.isArray(o.material) ? o.material : [o.material];
    const groups = g.groups.length ? g.groups : [{ start: 0, count: idx ? idx.count : pos.count, materialIndex: 0 }];
    const used = new Uint8Array(pos.count);
    for (const gr of groups) {
      const m = mats[gr.materialIndex]; if (!m || !m.visible) continue;
      for (let i = gr.start; i < gr.start + gr.count; i++) used[idx ? idx.getX(i) : i] = 1;
    }
    const v = new T.Vector3();
    for (let i = 0; i < pos.count; i++) {
      if (!used[i]) continue;
      v.fromBufferAttribute(pos, i); o.applyBoneTransform(i, v); v.applyMatrix4(o.matrixWorld).applyMatrix4(inv);
      let top = 0, wt = -1; const ii = [], ww = [];
      for (let k = 0; k < 4; k++) { const w = sw.getComponent(i, k); if (w <= 0) continue; ii.push(bi(o.skeleton.bones[si.getComponent(i, k)])); ww.push(w); if (w > wt) { wt = w; top = o.skeleton.bones[si.getComponent(i, k)]; } }
      const h = human(top);
      if (!h || /Hand|Thumb|Index|Middle|Ring|Little|Foot|Toes|head|Eye|jaw/i.test(h)) continue;
      P.push(v.x, v.y, v.z); B.push(h); SI.push(ii); SW.push(ww);
    }
  }
  const at = (n) => rb.root.worldToLocal(hum.getNormalizedBoneNode(n).getWorldPosition(new T.Vector3()));
  return { P, B, SI, SW, bones, bi, n: B.length, at };
}

/* a 2D convex hull (monotone chain), counter-clockwise */
function _gmHull(pts) {
  const p = pts.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  if (p.length < 3) return p;
  const cr = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const lo = [], up = [];
  for (const q of p) { while (lo.length >= 2 && cr(lo[lo.length - 2], lo[lo.length - 1], q) <= 0) lo.pop(); lo.push(q); }
  for (let i = p.length - 1; i >= 0; i--) { const q = p[i]; while (up.length >= 2 && cr(up[up.length - 2], up[up.length - 1], q) <= 0) up.pop(); up.push(q); }
  return lo.slice(0, -1).concat(up.slice(0, -1));
}
/* the distance from c along direction (dx, dy) to the hull's edge */
function _gmRay(hull, c, dx, dy) {
  let best = 0;
  for (let i = 0; i < hull.length; i++) {
    const a = hull[i], b = hull[(i + 1) % hull.length];
    const ex = b[0] - a[0], ey = b[1] - a[1], den = dx * ey - dy * ex;
    if (Math.abs(den) < 1e-9) continue;
    const t = ((a[0] - c[0]) * ey - (a[1] - c[1]) * ex) / den, u = ((a[0] - c[0]) * dy - (a[1] - c[1]) * dx) / den;
    if (t > 0 && u >= -1e-6 && u <= 1 + 1e-6) best = Math.max(best, t);
  }
  return best;
}

/* radii round a set of slices: slices[j] = [[u, v], ...] (2D points); returns per slice a centre and K radii (angle 0 at +v,
   counter-clockwise toward +u), filled where a slice was empty and smoothed along both ways */
function _gmFit(slices, K, cfix) {
  const n = slices.length, R = [], C = [];
  for (let j = 0; j < n; j++) {
    const s = slices[j];
    if (s.length < 6) { R.push(null); C.push(null); continue; }
    const h = _gmHull(s);
    let u0 = 1e9, u1 = -1e9, v0 = 1e9, v1 = -1e9; for (const q of h) { u0 = Math.min(u0, q[0]); u1 = Math.max(u1, q[0]); v0 = Math.min(v0, q[1]); v1 = Math.max(v1, q[1]); }
    const c = [cfix != null ? cfix : (u0 + u1) / 2, (v0 + v1) / 2];
    const r = []; for (let k = 0; k < K; k++) { const a = (k / K) * Math.PI * 2; r.push(_gmRay(h, c, Math.sin(a), Math.cos(a)) || 0.01); }
    R.push(r); C.push(c);
  }
  /* empty slices: from the nearest filled ones */
  const ok = R.map((r) => !!r); if (!ok.some(Boolean)) return null;
  for (let j = 0; j < n; j++) if (!ok[j]) {
    let a = j - 1; while (a >= 0 && !ok[a]) a--; let b = j + 1; while (b < n && !ok[b]) b++;
    if (a < 0) { R[j] = R[b].slice(); C[j] = C[b].slice(); } else if (b >= n) { R[j] = R[a].slice(); C[j] = C[a].slice(); }
    else { const t = (j - a) / (b - a); R[j] = R[a].map((x, k) => x + (R[b][k] - x) * t); C[j] = [C[a][0] + (C[b][0] - C[a][0]) * t, C[a][1] + (C[b][1] - C[a][1]) * t]; }
  }
  for (let pass = 0; pass < 3; pass++) {                           // smooth round each slice, then up the slices
    for (const r of R) { const o = r.slice(); for (let k = 0; k < K; k++) r[k] = (o[(k + K - 1) % K] + 2 * o[k] + o[(k + 1) % K]) / 4; }
    const o = R.map((r) => r.slice()), oc = C.map((c) => c.slice());
    for (let j = 1; j < n - 1; j++) { for (let k = 0; k < K; k++) R[j][k] = (o[j - 1][k] + 2 * o[j][k] + o[j + 1][k]) / 4; C[j][1] = (oc[j - 1][1] + 2 * oc[j][1] + oc[j + 1][1]) / 4; }
  }
  return { R, C };
}
const _gmLerpR = (r, a) => {                                        // a radius at any angle, between the K fitted ones
  const K = r.length, x = (((a / (Math.PI * 2)) * K) % K + K) % K, i = Math.floor(x), t = x - i;
  return r[i] * (1 - t) + r[(i + 1) % K] * t;
};

/* a mesh under construction: positions, triangles, and a body-weight rule for each vertex */
class _GmPart {
  constructor(name, color, opts = {}) { this.name = name; this.color = color; this.o = opts; this.p = []; this.t = []; this.rule = []; }
  v(x, y, z, rule) { this.p.push(x, y, z); this.rule.push(rule || null); return this.p.length / 3 - 1; }
  tri(a, b, c) { this.t.push(a, b, c); }
  quad(a, b, c, d) { this.t.push(a, b, c, a, c, d); }
  /* a grid of rows x cols vertices (row-major from `first`), closed round (cols wrap) or not */
  /* faced outward (for the outline) when rows run up and columns run round counter-clockwise seen from outside; flip otherwise */
  grid(first, rows, cols, wrap, flip) {
    for (let j = 0; j < rows - 1; j++) for (let i = 0; i < (wrap ? cols : cols - 1); i++) {
      const i2 = (i + 1) % cols, a = first + j * cols + i, b = first + j * cols + i2, c = first + (j + 1) * cols + i2, d = first + (j + 1) * cols + i;
      if (flip) this.quad(a, d, c, b); else this.quad(a, b, c, d);
    }
  }
}

/* the weights of a point: the nearest body points among those `ok` lets in, by inverse distance; the four strongest bones */
function _gmWeights(S, x, y, z, ok) {
  const best = [];
  for (let i = 0; i < S.n; i++) {
    if (ok && !ok(S.B[i])) continue;
    const dx = S.P[3 * i] - x, dy = S.P[3 * i + 1] - y, dz = S.P[3 * i + 2] - z, d = dx * dx + dy * dy + dz * dz;
    if (best.length < _GM_K) { best.push([d, i]); best.sort((a, b) => a[0] - b[0]); }
    else if (d < best[_GM_K - 1][0]) { best[_GM_K - 1] = [d, i]; best.sort((a, b) => a[0] - b[0]); }
  }
  const acc = new Map();
  for (const [d, i] of best) { const w0 = 1 / (Math.sqrt(d) + 0.004); S.SI[i].forEach((b, k) => acc.set(b, (acc.get(b) || 0) + w0 * S.SW[i][k])); }
  return acc;
}
function _gmTop4(acc) {
  const e = [...acc.entries()].sort((a, b) => b[1] - a[1]).slice(0, 4), s = e.reduce((a, q) => a + q[1], 0) || 1;
  while (e.length < 4) e.push([0, 0]);
  return [e.map((q) => q[0]), e.map((q) => q[1] / s)];
}

/* the torso's slices: body points (bone in `bones`) within `band` of each height, as (x, z) */
function _gmSlices(S, ys, band, bones, yNeck) {
  const sl = ys.map(() => []);
  for (let i = 0; i < S.n; i++) {
    if (!bones.has(S.B[i])) continue;
    const y = S.P[3 * i + 1];
    for (let j = 0; j < ys.length; j++) {
      if (Math.abs(y - ys[j]) >= band) continue;
      if (yNeck != null && ys[j] > yNeck && S.B[i] !== 'neck') continue;   // above the neck's root a collar is fitted to the neck alone, not the shoulders' slope
      sl[j].push([S.P[3 * i], S.P[3 * i + 2]]);
    }
  }
  return sl;
}

/* a torso shell: from height y0 (its hem) to y1 (its collar), open at the front where open(y) > 0 (the half-angle of the
   opening), grown out by ease(y), flared below the hips by flare(y); bones: the body points it is fitted round */
function _gmTorso(S, part, o) {
  const T = T3, rows = o.rows || 44, K = 72, ys = [];
  for (let j = 0; j < rows; j++) ys.push(o.y0 + (o.y1 - o.y0) * j / (rows - 1));
  const band = Math.max(0.018, Math.abs(o.y1 - o.y0) / rows * 0.9);
  const fit = _gmFit(_gmSlices(S, ys, band, o.bones, o.yNeck), K, 0);
  if (!fit) throw new Error(`garment ${part.name}: no body points to fit it round`);
  if (o.yCrotch != null && o.yHip != null) {
    /* a skirt hangs from the hips: below them it never goes back in (a thin slice of thigh tops, sparse in the body's
       mesh, would otherwise pinch the cloth in at the crotch) */
    for (let j = rows - 2; j >= 0; j--) {
      if (ys[j] >= o.yHip) continue;
      const r = fit.R[j], ra = fit.R[j + 1];
      for (let k = 0; k < K; k++) r[k] = Math.max(r[k], ra[k]);
      fit.C[j] = [fit.C[j + 1][0], fit.C[j][1]];
    }
  }
  const cols = o.cols || 72, first = part.p.length / 3, open = o.open || (() => 0), closed = !o.open;
  const yHip = o.yHip, yCrotch = o.yCrotch;
  const edges = [];
  for (let j = 0; j < rows; j++) {
    const y = ys[j], r = fit.R[j], c = fit.C[j], al = closed ? 0 : Math.max(0.001, open(y));
    const ease = o.ease(y), fl = o.flare ? o.flare(y) : 0;
    const row = [];
    for (let i = 0; i < cols; i++) {
      /* closed: the ring's seam at the back; open: from one edge of the opening round the back to the other */
      const u = closed ? i / cols : i / (cols - 1), a = closed ? Math.PI + u * Math.PI * 2 : al + u * (Math.PI * 2 - 2 * al);
      const rr = _gmLerpR(r, a) + ease + fl;
      const x = c[0] + Math.sin(a) * rr, z = c[1] + Math.cos(a) * rr;
      const below = yCrotch != null && y < yCrotch;
      row.push(part.v(x, y, z, below ? { skirt: true, y, x, yHip, yCrotch } : { bones: o.wbones }));
    }
    if (!closed) edges.push([row[0], row[cols - 1]]);
  }
  part.grid(first, rows, cols, closed);
  return { fit, ys, edges, first, cols, rows, closed };
}

/* a sleeve: round the arm's own axis from just inside the shoulder joint to the wrist */
function _gmSleeve(S, part, side, o) {
  const T = T3, A = S.at(side + 'UpperArm'), E = S.at(side + 'LowerArm'), Wr = S.at(side + 'Hand');
  const L = A.distanceTo(Wr), d = Wr.clone().sub(A).normalize();
  const e1 = new T.Vector3(0, 1, 0).sub(d.clone().multiplyScalar(d.y)).normalize(), e2 = new T.Vector3().crossVectors(d, e1).normalize();
  const s0 = o.s0 != null ? o.s0 : -0.06, s1 = o.s1 != null ? o.s1 : 1.0, rows = 30, K = 48;
  const ss = []; for (let j = 0; j < rows; j++) ss.push(s0 + (s1 - s0) * j / (rows - 1));
  const sl = ss.map(() => []), band = 0.03 / L;
  const arm = new Set([side + 'UpperArm', side + 'LowerArm', side + 'Shoulder']);
  const q = new T.Vector3();
  for (let i = 0; i < S.n; i++) {
    if (!arm.has(S.B[i])) continue;
    q.set(S.P[3 * i], S.P[3 * i + 1], S.P[3 * i + 2]).sub(A);
    const s = q.dot(d) / L; if (s < s0 - band || s > s1 + band) continue;
    if (S.B[i] === side + 'Shoulder' && s < 0.02) continue;      // the shoulder's own top is the torso's, not the sleeve's
    for (let j = 0; j < rows; j++) if (Math.abs(s - ss[j]) < band) sl[j].push([q.dot(e2), q.dot(e1)]);
  }
  const fit = _gmFit(sl, K);
  if (!fit) throw new Error(`garment ${part.name}: no arm to fit a sleeve round`);
  const cols = 40, first = part.p.length / 3;
  for (let j = 0; j < rows; j++) {
    const s = ss[j], r = fit.R[j], c = fit.C[j], ease = o.ease * (0.55 + 0.45 * Math.min(1, Math.max(0, s / 0.3))) + (o.cuff || 0) * Math.max(0, (s - 0.85) / 0.15);   // (closer over the shoulder, so it slopes, not padded)
    for (let i = 0; i < cols; i++) {
      const a = (i / cols) * Math.PI * 2, rr = _gmLerpR(r, a) + ease;
      const u = c[0] + Math.sin(a) * rr, v = c[1] + Math.cos(a) * rr;
      const p = A.clone().addScaledVector(d, s * L).addScaledVector(e2, u).addScaledVector(e1, v);
      part.v(p.x, p.y, p.z, { bones: (b) => arm.has(b) || b === 'upperChest' || b === 'chest' });
    }
  }
  part.grid(first, rows, cols, true);
  return { A, d, L, e1, e2, fit, s0, s1, first, cols, rows };
}

/* a ring of `n` points round the end of a sleeve (for a shirt cuff showing past a coat's sleeve) */
function _gmCuff(S, part, sv, from, to, ease) {
  const first = part.p.length / 3, cols = 40, rows = 3;
  for (let j = 0; j < rows; j++) {
    const s = from + (to - from) * j / (rows - 1), jj = Math.min(sv.rows - 1, Math.round(((s - sv.s0) / (sv.s1 - sv.s0)) * (sv.rows - 1)));
    const r = sv.fit.R[Math.max(0, jj)], c = sv.fit.C[Math.max(0, jj)];
    for (let i = 0; i < cols; i++) {
      const a = (i / cols) * Math.PI * 2, rr = _gmLerpR(r, a) + ease;
      const p = sv.A.clone().addScaledVector(sv.d, s * sv.L).addScaledVector(sv.e2, c[0] + Math.sin(a) * rr).addScaledVector(sv.e1, c[1] + Math.cos(a) * rr);
      part.v(p.x, p.y, p.z, { bones: null });
    }
  }
  part.grid(first, rows, cols, true);
}

/* the body's front at height y, near the middle (x within w): its largest z */
function _gmFront(S, y, w = 0.04, band = 0.02) {
  let z = -1e9;
  for (let i = 0; i < S.n; i++) { if (!_GM_TORSO.has(S.B[i])) continue; if (Math.abs(S.P[3 * i + 1] - y) < band && Math.abs(S.P[3 * i]) < w) z = Math.max(z, S.P[3 * i + 2]); }
  return z > -1e8 ? z : null;
}

/* a flat strip lying on a shell's front, from (y0, half width w0) to (y1, w1), `lift` off the shell; for ties */
function _gmStrip(part, pts, rule) {
  const first = part.p.length / 3;
  for (const [x, y, z] of pts) part.v(x, y, z, rule);
  return first;
}

/* lapels: along each edge of a coat's opening, a facing folded back over the coat, widest at the chest; built on the
   coat's own fit so they lie on it */
function _gmLapels(part, sh, o) {
  const { fit, ys } = sh, rows = ys.length;
  for (const sg of [1, -1]) {
    const first = part.p.length / 3, nC = 5;
    let used = 0;
    for (let j = 0; j < rows; j++) {
      const y = ys[j], al = o.open(y); if (!(y >= o.yBtn - 0.005 && al > 0.002)) continue;
      const v = (y - o.yBtn) / (o.yTop - o.yBtn), wd = o.width * Math.sin(Math.PI * Math.min(1, Math.max(0, v * 0.9 + 0.08))) ** 0.7;
      const r = fit.R[j], c = fit.C[j];
      for (let i = 0; i < nC; i++) {
        const a = sg * (al + (wd / Math.max(0.05, _gmLerpR(r, al))) * (i / (nC - 1)) * 1.0);
        const rr = _gmLerpR(r, a) + o.ease(y) + 0.006 + 0.004 * (1 - i / (nC - 1));
        part.v(c[0] + Math.sin(a) * rr, y, c[1] + Math.cos(a) * rr, { bones: o.wbones });
      }
      used++;
    }
    for (let j = 0; j < used - 1; j++) for (let i = 0; i < nC - 1; i++) {
      const a = first + j * nC + i, b = a + 1, c = a + nC + 1, d = a + nC;
      if (sg > 0) part.quad(a, b, c, d); else part.quad(a, d, c, b);
    }
  }
}

/* buttons: small flattened domes on the shell's front, down the middle (or on one front edge) */
function _gmButtons(part, sh, ys, ease, xOff) {
  for (const y of ys) {
    const j = Math.max(0, Math.min(sh.rows - 1, Math.round((y - sh.ys[0]) / (sh.ys[sh.rows - 1] - sh.ys[0]) * (sh.rows - 1))));
    const r = sh.fit.R[j], c = sh.fit.C[j], a = xOff || 0, rr = _gmLerpR(r, a) + ease(y) + 0.004;
    const cx = c[0] + Math.sin(a) * rr, cz = c[1] + Math.cos(a) * rr, br = 0.008, first = part.p.length / 3, n = 10;
    const ctr = part.v(cx, y, cz + br * 0.6, { bones: null });
    for (let i = 0; i < n; i++) { const t = (i / n) * Math.PI * 2; part.v(cx + Math.cos(t) * br, y + Math.sin(t) * br, cz, { bones: null }); }
    for (let i = 0; i < n; i++) part.tri(ctr, first + 1 + i, first + 1 + ((i + 1) % n));
  }
}

/* make the parts into skinned meshes on the body's skeleton, toon-shaded with the body's outline */
function _gmBuild(rb, S, parts) {
  const T = T3;
  const hipsI = S.bi(rb.vrm.humanoid.getRawBoneNode('hips'));
  const legI = { l: S.bi(rb.vrm.humanoid.getRawBoneNode('leftUpperLeg')), r: S.bi(rb.vrm.humanoid.getRawBoneNode('rightUpperLeg')) };
  const skel = new T.Skeleton(S.bones.slice());                    // (its inverses from the bones' rest pose now, which the garments were cut in)
  for (const part of parts) {
    if (!part.t.length) continue;
    const n = part.p.length / 3, si = new Uint16Array(n * 4), sw = new Float32Array(n * 4);
    for (let i = 0; i < n; i++) {
      const x = part.p[3 * i], y = part.p[3 * i + 1], z = part.p[3 * i + 2], rule = part.rule[i] || {};
      let acc;
      if (rule.skirt) {
        /* below the hips: hangs from the hips, drawn a little by the thigh on its side, more toward the hem */
        const k = Math.min(0.45, 0.6 * (rule.yCrotch - y));          // (from nothing at the top, so the cloth has no step there)
        acc = new Map([[hipsI, 1 - k], [x >= 0 ? legI.l : legI.r, k]]);
      } else {
        const ok = typeof rule.bones === 'function' ? rule.bones : rule.bones instanceof Set ? (b) => rule.bones.has(b) : null;
        acc = _gmWeights(S, x, y, z, ok);
      }
      const [ii, ww] = _gmTop4(acc);
      for (let k = 0; k < 4; k++) { si[4 * i + k] = ii[k]; sw[4 * i + k] = ww[k]; }
    }
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(part.p, 3));
    g.setAttribute('skinIndex', new T.Uint16BufferAttribute(si, 4));
    g.setAttribute('skinWeight', new T.Float32BufferAttribute(sw, 4));
    g.setIndex(part.t); g.computeVertexNormals();
    const m = new T.MeshToonMaterial({ color: new T.Color(part.color), gradientMap: _RB.gm, side: T.DoubleSide });
    const mesh = new T.SkinnedMesh(g, m); mesh.frustumCulled = false; mesh.name = 'garment:' + part.name;
    rb.root.add(mesh); rb.root.updateMatrixWorld(true); mesh.bind(skel, mesh.matrixWorld);
    if (part.o.outline !== false) {
      const e = new T.MeshBasicMaterial({ color: new T.Color(part.color).multiplyScalar(0.55), side: T.BackSide });
      e.onBeforeCompile = (sh) => { sh.vertexShader = sh.vertexShader.replace('#include <skinning_vertex>', '#include <skinning_vertex>\n transformed += normalize(objectNormal) * ' + (part.o.outlineW || 0.0045).toFixed(4) + ';'); };
      const ol = new T.SkinnedMesh(g, e); ol.frustumCulled = false; rb.root.add(ol); ol.bind(skel, mesh.matrixWorld);
    }
  }
}

/* dress the figure: called by rigBodyLoad with the body in its rest pose */
function garmentsBuild(fig) {
  const of = fig.sp.outfit || {}, rb = fig.rb;
  if (!of.coat && !of.vest && !of.dress && !of.neck) return;
  const known = { coat: ['frock', 'suit'], neck: ['tie', 'bow', 'cravat'] };
  if (of.coat && !known.coat.includes(of.coat.type || 'frock')) throw new Error(`person '${fig.name}': coat type "${of.coat.type}" is not one of ${known.coat.join(', ')}`);
  if (of.neck && !known.neck.includes(of.neck.type || 'tie')) throw new Error(`person '${fig.name}': neck type "${of.neck.type}" is not one of ${known.neck.join(', ')}`);
  if (of.dress && of.coat) throw new Error(`person '${fig.name}': a dress and a coat together; give one`);
  const S = _gmSample(rb);
  const Hm = S.at('head').y / 0.87;                                // the body's height, about (the head joint sits near 0.87 of it)
  const yNeck = S.at('neck').y, yHead = S.at('head').y, yHip = S.at('hips').y, yCrotch = S.at('leftUpperLeg').y - 0.06 * Hm / 1.8;
  const yWaist = S.at('spine').y, yChest = S.at('chest').y;
  const top = yNeck + (yHead - yNeck) * 0.35;                       // a collar's top: up the neck, under the toon chin
  const torsoB = new Set([..._GM_TORSO]), skirtB = new Set([..._GM_TORSO, ..._GM_LEGS]);
  const wTorso = (b) => _GM_TORSO.has(b) || /UpperArm/.test(b);
  const parts = [];
  const sm = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

  /* the dress: a fitted bodice and sleeves, the skirt belled from the waist to its hem */
  if (of.dress) {
    const d = of.dress, col = d.color || '#5a3a4a', hem = (d.length != null ? d.length : 0.03) * Hm, flare = d.flare != null ? d.flare : 0.32;
    const p = new _GmPart('dress', col); parts.push(p);
    const yW = yWaist + (yChest - yWaist) * 0.45;                  // the natural waist, above the hips
    /* the skirt: from the waist, close over the hips (where the hands hang) and belling out toward the hem, wider there by
       `flare` of its own length */
    const ease = (y) => 0.012 + 0.008 * sm(yW, yW - 0.25, y), fl = (y) => y >= yW ? 0 : flare * (yW - hem) * Math.pow((yW - y) / (yW - hem), 2.0);   // (slow at first: the hanging hands stay outside it)
    const sh = _gmTorso(S, p, { rows: 96, yNeck: yNeck + 0.01, y0: hem, y1: d.collar ? top : yNeck + 0.01, bones: skirtB, wbones: wTorso, yHip, yCrotch: yW, ease, flare: fl });
    const long = (d.sleeves || 'long') === 'long', trim = d.trim || null;
    const sleeves = [];
    for (const side of ['left', 'right']) sleeves.push(_gmSleeve(S, p, side, { ease: 0.012, s1: long ? 0.97 : 0.42, cuff: long ? 0.008 : 0.008 }));
    if (trim) {
      const t = new _GmPart('trim', trim, { outlineW: 0.003 }); parts.push(t);
      /* a narrow sash at the waist, over the dress (the same fit, a little proud of it), cuffs, and the collar's band */
      _gmTorso(S, t, { y0: yW - 0.022, y1: yW + 0.022, rows: 5, bones: skirtB, wbones: wTorso, ease: (y) => ease(y) + fl(y) + 0.006 });
      if (long) for (const sv of sleeves) _gmCuff(S, t, sv, 0.9, 0.975, 0.023);
      if (d.collar) _gmTorso(S, t, { yNeck: yNeck + 0.01, y0: Math.max(yNeck + 0.014, top - 0.03), y1: top + 0.004, rows: 4, bones: torsoB, wbones: wTorso, ease: () => 0.018 });
    }
    /* small buttons down the bodice, from the collar to the waist */
    const nb = d.buttons != null ? d.buttons : 6, bys = [];
    for (let k = 0; k < nb; k++) bys.push(yNeck - 0.03 - (yNeck - 0.03 - yW - 0.04) * k / Math.max(1, nb - 1));
    if (nb) { const b = new _GmPart('dress-buttons', d.buttonColor || trim || '#e9e2d4', { outlineW: 0.0015 }); parts.push(b); _gmButtons(b, sh, bys, ease, 0); }
  }

  /* the waistcoat: to just below the waist, opening in a deep V from its top button */
  const vestOn = of.vest || (of.coat && of.coat.vest !== false);
  if (vestOn) {
    const v = of.vest || {}, col = v.color || '#4a3b33', hem = yHip - 0.035 * Hm / 1.8;
    const yBtn = yChest + 0.02 * Hm / 1.8;
    const open = (y) => y > yBtn ? 0.42 * sm(yBtn, top, y) ** 0.8 + 0.02 : 0.02 + 0.32 * sm(yHip - 0.005, hem, y);
    const p = new _GmPart('vest', col); parts.push(p);
    const sh = _gmTorso(S, p, { rows: 64, yNeck: yNeck + 0.01, y0: hem, y1: yNeck - 0.01, bones: torsoB, wbones: wTorso, open, ease: () => 0.008, yHip });
    const nb = v.buttons || 5, bys = []; for (let k = 0; k < nb; k++) bys.push(yBtn - (yBtn - hem - 0.02) * k / (nb - 0.5));
    const b = new _GmPart('vest-buttons', v.buttonColor || '#c9b27a', { outlineW: 0.0015 }); parts.push(b);
    _gmButtons(b, sh, bys, () => 0.008, 0);
  }

  /* the coat */
  if (of.coat) {
    const c = of.coat, type = c.type || 'frock', col = c.color || (type === 'frock' ? '#26252c' : '#3b3f4a');
    const hem = (c.length != null ? c.length : type === 'frock' ? 0.3 : 0.46) * Hm;
    const yBtn = type === 'frock' ? yChest - 0.01 * Hm / 1.8 : yWaist + 0.02 * Hm / 1.8;
    const aTop = type === 'frock' ? 0.66 : 0.62, aHem = type === 'frock' ? 0.12 : 0.42;
    const open = (y) => y > yBtn ? 0.015 + aTop * sm(yBtn, top, y) ** 0.7 : 0.015 + aHem * sm(yBtn - 0.02, hem, y) ** 1.4;
    const ease = (y) => (type === 'frock' ? 0.02 : 0.016) + 0.006 * sm(yHip, hem, y);
    const flare = (y) => (type === 'frock' ? 0.09 : 0.012) * sm(yHip, hem, y);
    const p = new _GmPart('coat', col); parts.push(p);
    const sh = _gmTorso(S, p, { rows: 96, yNeck: yNeck + 0.01, y0: hem, y1: top - 0.01, bones: skirtB, wbones: wTorso, open, ease, flare, yHip, yCrotch });
    const sleeves = [];
    for (const side of ['left', 'right']) sleeves.push(_gmSleeve(S, p, side, { ease: 0.02, s1: 0.96, cuff: 0.01 }));
    const lp = new _GmPart('lapels', c.lapel || mixToHex(col, '#ffffff', 0.08), { outlineW: 0.003 }); parts.push(lp);   // (a facing a shade lighter, so the lapel reads)
    _gmLapels(lp, sh, { open, yBtn, yTop: top, width: type === 'frock' ? 0.075 : 0.07, ease, wbones: wTorso });
    const nb = c.buttons != null ? c.buttons : type === 'frock' ? 4 : 2, bys = [];
    for (let k = 0; k < nb; k++) bys.push(yBtn - k * 0.075 * Hm / 1.8);
    if (nb) { const b = new _GmPart('coat-buttons', c.buttonColor || '#1a1a1e', { outlineW: 0.0015 }); parts.push(b); _gmButtons(b, sh, bys, ease, 0.03); }
    /* the shirt's cuffs, just past the coat's sleeves */
    const cf = new _GmPart('cuffs', (of.top || {}).color || '#f1ede4'); parts.push(cf);
    for (const sv of sleeves) _gmCuff(S, cf, sv, 0.955, 0.99, 0.013);
  }

  /* the neck: a tie, a bow or a cravat, on the shirt's front */
  if (of.neck) {
    const n = of.neck, type = n.type || 'tie', col = n.color || '#2a2230', p = new _GmPart('neck', col, { outlineW: 0.0025 }); parts.push(p);
    const yTop = yNeck - 0.005, fr = (y) => (_gmFront(S, y) || 0.1) + 0.006;
    const rule = { bones: torsoB };
    if (type === 'tie') {
      const yEnd = yWaist + 0.01, N = 14, first = p.p.length / 3;
      for (let j = 0; j < N; j++) {
        const t = j / (N - 1), y = yTop - 0.02 + (yEnd - yTop + 0.02) * t, w = j === 0 ? 0.016 : 0.012 + 0.03 * Math.min(1, t * 1.6) * 0.5;
        const z = fr(y);
        p.v(-w, y, z, rule); p.v(w, y, z, rule);
      }
      p.grid(first, N, 2, false, true);                           // (its rows run down)
      const tip = p.v(0, yEnd - 0.025, fr(yEnd - 0.025), rule); p.tri(first + 2 * (N - 1) + 1, first + 2 * (N - 1), tip);
    } else if (type === 'bow') {
      const y = yTop - 0.025, z = fr(y) + 0.004, c = p.v(0, y, z + 0.006, rule);
      for (const sg of [1, -1]) {
        const a = p.v(sg * 0.055, y + 0.022, z, rule), b = p.v(sg * 0.05, y - 0.022, z, rule), m = p.v(sg * 0.06, y, z - 0.004, rule);
        if (sg > 0) { p.tri(c, m, a); p.tri(c, b, m); } else { p.tri(c, a, m); p.tri(c, m, b); }
      }
    } else {
      /* cravat: wound round the neck, its ends puffed out over the shirt's front */
      const first = p.p.length / 3, N = 8;
      for (let j = 0; j < N; j++) {
        const t = j / (N - 1), y = yTop + 0.01 - 0.12 * t * Hm / 1.8, w = 0.035 + 0.03 * Math.sin(Math.PI * Math.min(1, t * 1.2));
        const z = fr(y) + 0.012 * Math.sin(Math.PI * t);
        p.v(-w, y, z - 0.01, rule); p.v(0, y, z + 0.008, rule); p.v(w, y, z - 0.01, rule);
      }
      p.grid(first, N, 3, false, true);
    }
  }
  _gmBuild(rb, S, parts);
}
