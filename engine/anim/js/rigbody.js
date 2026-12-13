'use strict';
/* =====================================================================
   rigbody.js — a toon figure's body as an artist-made rigged model, under its own toon head.

   Why: a body, arms and hands drawn by numbers never stopped reading as tubes, mittens and boards (eighteen
   rounds of toon.js, reviewed hands 2 / arms 2 at the end). An artist's rigged body has real anatomy: arms
   that grow out of the shoulders and bend at the elbow, hands with every finger joint, a grip that closes
   round a cup. So the body comes from a model and only the pose comes from code; the face, which read well
   drawn, stays toon.js's.

   How: every person stands on one. people/flat/<name>.json may pick the model with "body3d": { "model":
   "pixiv-woman.vrm" } (a VRM file in assets/bodies/, see its README for the licences; without it, a woman's or a
   man's by build). flatPerson loads it (rigBodyLoad); flatStage draws the figure with rigBodyDraw:
     - the model is scaled so its head sits at the toon figure's chin height, stood at the person's spot in
       the world facing their way, and seen by the world's own camera, so it turns and foreshortens truly;
     - its face and hair are hidden; skin and clothes are shaded flat in the figure's own colours (two tones,
       the light from the upper left like the toon figures) with a thin darker outline, so it reads as part
       of the same flat cast and not as a 3D model pasted under a drawing;
     - the toon head is drawn on the model's neck: its back pass (long hair) behind the body, its front over it;
     - the pose is toon.js's pose, read for a skeleton: shift and tilt move the hips over a standing leg (the feet
       stay planted: the legs are solved to them), arms { a, e, f } hang, swing and bend, and the hands that
       hold or rest are placed and solved, not swung: hand 'cup' closes the fingers round the cup's front,
       rest 'belly' lays the hand on the belly, fingers down and in; hand 'point' points the index;
     - the body's skin is left out where clothes cover it and it would poke through (the feet in shoes, the shins
       in the body's own trouser legs);
     - period clothes in the person's outfit (coat, vest, dress, neck) are cut from the body and skinned to it
       by garments.js (garmentsBuild), so they pose with it.
   ===================================================================== */
const _RB = { files: {}, scene: null, key: null, gm: null, v: null };

function _rbSetup() {
  if (_RB.scene) return;
  const T = T3;
  _RB.scene = new T.Scene();
  _RB.key = new T.DirectionalLight(0xffffff, 2.2); _RB.scene.add(_RB.key); _RB.scene.add(_RB.key.target);
  _RB.scene.add(new T.AmbientLight(0xffffff, 1.1));
  /* two tones: lit, and a shade about 0.63 of it (a flat toon figure's far side) */
  const gm = new T.DataTexture(new Uint8Array([160, 160, 160, 255, 255, 255, 255, 255]), 2, 1);
  gm.minFilter = gm.magFilter = T.NearestFilter; gm.needsUpdate = true; _RB.gm = gm;
}

/* which part of the figure a VRoid material is: its colour comes from the figure's spec; null hides it (the toon head replaces it) */
function _rbRole(name) {
  const n = String(name || '').replace(/ \(Outline\)$/, '');
  if (/Outline/.test(name || '')) return null;
  if (/Face|Eye|_FACE|_EYE|HAIR/i.test(n)) return null;
  if (/SKIN/i.test(n)) return 'skin';
  if (/Tops/i.test(n)) return 'top';
  if (/Bottoms/i.test(n)) return 'bottom';
  if (/Shoes/i.test(n)) return 'shoes';
  if (/Accessory/i.test(n)) return 'accessory';
  return 'other';
}

async function rigBodyLoad(fig) {
  _rbSetup();
  const T = T3, b = fig.sp.body3d, sp = fig.sp, of = sp.outfit || {};
  const url = /\//.test(b.model) ? b.model : `assets/bodies/${b.model}`;
  if (!_RB.files[url]) _RB.files[url] = fetch(url).then((r) => { if (!r.ok) throw new Error(`body3d ${url}: not found (assets/bodies/)`); return r.arrayBuffer(); });
  const buf = await _RB.files[url];
  const L = new T.GLTFLoader(); L.register((p) => new T.VRMLoaderPlugin(p));
  const g = await L.parseAsync(buf.slice(0), '');
  const vrm = g.userData.vrm;
  if (!vrm || !vrm.humanoid) throw new Error(`body3d ${url}: not a VRM with a humanoid rig`);
  const v0 = !!(vrm.meta && vrm.meta.metaVersion === '0');
  T.VRMUtils.rotateVRM0(vrm);
  const col = Object.assign({ skin: sp.skin || '#f2d0bd', top: (of.top || {}).color || '#888888', bottom: (of.bottom || {}).color || '#555555',
    shoes: (of.shoes || {}).color || '#eeeeee', accessory: '#777777', other: '#888888' }, b.colors || {});
  const mats = [];
  vrm.scene.traverse((o) => {
    o.frustumCulled = false;
    if (!o.isMesh) return;
    const list = Array.isArray(o.material) ? o.material : [o.material];
    const nm = list.map((m) => {
      const role = b.colors && b.colors[m.name] ? m.name : _rbRole(m.name);
      if (!role || (role === 'accessory' && !b.accessories)) { const h = new T.MeshBasicMaterial(); h.visible = false; return h; }
      const t = new T.MeshToonMaterial({ color: new T.Color(col[role]), gradientMap: _RB.gm }); t.name = m.name; t.userData.role = role; return t;
    });
    o.material = Array.isArray(o.material) ? nm : nm[0];
    if (o.isSkinnedMesh && nm.some((m) => m.visible)) mats.push(o);
  });
  /* skin hidden under clothes: the body's own skin pokes through where it is posed (a dark shoe or trouser leg shows it as
     pale patches and streaks). On a body that wears shoes the skin moved only by the feet and toes is not drawn, below
     the shoe's opening (so a bare ankle still runs into the shoe, with no gap), and on
     a body whose own bottom garment has legs down the shins (trousers; not shorts or a skirt, whatever the spec calls
     them), nor is the shin's skin as far down as those legs reach */
  const each = (fn) => { for (const o of mats) {
    const g = o.geometry, list = Array.isArray(o.material) ? o.material : [o.material];
    if (!g.index || !g.attributes.skinIndex) continue;
    const groups = g.groups.length ? g.groups : [{ start: 0, count: g.index.count, materialIndex: 0 }];
    for (const gr of groups) { const m = list[gr.materialIndex]; if (m && m.visible) fn(o, g, gr, m.userData.role); }
  } };
  const bones = (names) => new Set(names.map((n) => vrm.humanoid.getRawBoneNode(n)).filter(Boolean));
  const footB = bones(['leftFoot', 'rightFoot', 'leftToes', 'rightToes']), shinB = bones(['leftLowerLeg', 'rightLowerLeg', 'leftFoot', 'rightFoot', 'leftToes', 'rightToes']);
  const wOn = (o, i, set) => { const si = o.geometry.attributes.skinIndex, sw = o.geometry.attributes.skinWeight; let w = 0; for (let k = 0; k < 4; k++) if (set.has(o.skeleton.bones[si.getComponent(i, k)])) w += sw.getComponent(i, k); return w; };
  let shod = false, shoeTop = -Infinity, legLow = Infinity, legN = 0;                   // (legLow: how far down the bottom garment's legs reach, in the model's rest pose)
  each((o, g, gr, role) => {
    if (role === 'shoes') { shod = true; for (let i = gr.start; i < gr.start + gr.count; i++) shoeTop = Math.max(shoeTop, g.attributes.position.getY(g.index.getX(i))); }
    if (role !== 'bottom') return;
    for (let i = gr.start; i < gr.start + gr.count; i++) { const v = g.index.getX(i); if (wOn(o, v, shinB) > 0.5) { legN++; legLow = Math.min(legLow, g.attributes.position.getY(v)); } }
  });
  const legged = legN > 60;
  if (shod || legged) each((o, g, gr, role) => {
    if (role !== 'skin') return;
    const idx = g.index, pos = g.attributes.position;
    const hidden = (i) => (shod && wOn(o, i, footB) > 0.25 && pos.getY(i) < shoeTop - 0.035) || (legged && wOn(o, i, shinB) > 0.5 && pos.getY(i) > legLow + 0.005);
    let n = 0;
    for (let i = gr.start; i < gr.start + gr.count; i += 3) {
      const a = idx.getX(i), b = idx.getX(i + 1), c = idx.getX(i + 2);
      if (hidden(a) && hidden(b) && hidden(c)) { idx.setX(i + 1, a); idx.setX(i + 2, a); n++; }   // (a degenerate triangle: the groups' ranges stay as they are)
    }
    if (n) idx.needsUpdate = true;
  });
  /* the outline: the same skinned surface drawn back-faced, pushed out a little along its normals, a darker tone of its colour */
  for (const o of mats) {
    const ol = (Array.isArray(o.material) ? o.material : [o.material]).map((m) => {
      if (!m.visible) return m;
      const e = new T.MeshBasicMaterial({ color: new T.Color(m.color).multiplyScalar(0.55), side: T.BackSide });
      e.onBeforeCompile = (sh) => { sh.vertexShader = sh.vertexShader.replace('#include <skinning_vertex>', '#include <skinning_vertex>\n transformed += normalize(objectNormal) * 0.0045;'); };
      return e;
    });
    const m2 = new T.SkinnedMesh(o.geometry, Array.isArray(o.material) ? ol : ol[0]);
    m2.bind(o.skeleton, o.bindMatrix); m2.frustumCulled = false; o.parent.add(m2);
  }
  const root = new T.Group(); root.add(vrm.scene); root.visible = false; _RB.scene.add(root);
  const hb = (n) => vrm.humanoid.getNormalizedBoneNode(n);
  vrm.update(0); root.updateMatrixWorld(true);
  const wp = (n) => hb(n).getWorldPosition(new T.Vector3());
  /* scale: the model's head joint at the toon figure's chin, so the toon head sits on its neck at the figure's height */
  const chin = fig.height('chin'), s = chin * (b.fit || 1.0) / wp('head').y;
  root.scale.setScalar(s);
  const rest = {};
  for (const n of Object.keys(vrm.humanoid.humanBones)) { const x = hb(n); if (x) rest[n] = x.position.clone(); }
  /* period clothes, cut from the body in this rest pose (garments.js) */
  fig.rb = { vrm, v0, meshes: mats, root, scale: s, rest, hb };
  garmentsBuild(fig);
  /* a cup (props.cup), held in the hand: paper cup, sleeve, lid */
  let cup = null;
  const pc = (sp.props || {}).cup;
  if (pc) {
    cup = new T.Group();
    const cm = new T.MeshToonMaterial({ color: new T.Color(pc.color || '#f2ede4'), gradientMap: _RB.gm, side: T.DoubleSide });
    const sm = new T.MeshToonMaterial({ color: new T.Color(pc.sleeve || '#9a6a45'), gradientMap: _RB.gm, side: T.DoubleSide });
    const r0 = 0.04 / s;                                            // (sized in metres; the cup is a child of the scaled root)
    cup.add(new T.Mesh(new T.CylinderGeometry(r0, r0 * 0.82, r0 * 2.75, 32, 1, true), cm));
    const sl = new T.Mesh(new T.CylinderGeometry(r0 * 1.0, r0 * 0.9, r0 * 1.1, 32, 1, true), sm); sl.position.y = -r0 * 0.2; cup.add(sl);
    const lid = new T.Mesh(new T.CylinderGeometry(r0 * 1.05, r0 * 1.05, r0 * 0.3, 32), cm); lid.position.y = r0 * 1.5; cup.add(lid);
    const ln = new T.MeshBasicMaterial({ color: new T.Color(pc.color || '#f2ede4').multiplyScalar(0.55), side: T.BackSide });
    for (const m of cup.children.slice()) { const e = new T.Mesh(m.geometry, ln); e.position.copy(m.position); e.scale.setScalar(1.04); cup.add(e); }
    cup.visible = false; root.add(cup);
  }
  fig.rb = { vrm, v0, meshes: mats, root, scale: s, rest, hb, cup, cache: {}, cupR: 0.04 / s };
  /* each foot's resting turn in model space: a VRM 0.x body's comes with the loader's half turn, so the feet are posed from it, not from none */
  fig.rb.footQ = { left: _rbQ(fig.rb, hb('leftFoot')), right: _rbQ(fig.rb, hb('rightFoot')) };
  return fig;
}

/* ---------- posing ---------- */
const _rbD = Math.PI / 180;
/* a bone's local rotation, written as for a VRM 1.0 body. A VRM 0.x body's normalized bones keep the axes of a model facing -Z
   (the loader only turns its scene round), so the same turn there is mirrored on X and Z */
function _rbR(rb, node, x, y, z) { if (rb.v0) node.rotation.set(-x, y, -z); else node.rotation.set(x, y, z); }
/* model space: the VRM faces +Z, its own left is +X. toon.js's arm 'l' is the figure's right (screen left facing us) */
const _rbSide = (k) => (k === 'l' ? 'right' : 'left');

function _rbReset(rb) {
  const { vrm, hb, rest } = rb;
  for (const n of Object.keys(vrm.humanoid.humanBones)) { const x = hb(n); if (x) { x.rotation.set(0, 0, 0); if (rest[n]) x.position.copy(rest[n]); } }
}
function _rbUpd(rb) { rb.vrm.humanoid.update(); rb.root.updateMatrixWorld(true); }
/* a bone's position in the model's own (unscaled) space */
function _rbP(rb, n) { const v = rb.hb(n).getWorldPosition(new T3.Vector3()); return rb.root.worldToLocal(v); }
/* the bone's quaternion in model space */
function _rbQ(rb, node) {
  const q = node.getWorldQuaternion(new T3.Quaternion()), r = rb.root.getWorldQuaternion(new T3.Quaternion());
  return r.invert().multiply(q);
}
/* aim bone `a` (whose child is `b`) along model-space direction d, by the least rotation from where it points now */
function _rbAim(rb, a, b, d) {
  const T = T3, A = rb.hb(a), B = rb.hb(b);
  _rbUpd(rb);
  const pa = _rbP(rb, a), pb = _rbP(rb, b), cur = pb.sub(pa).normalize();
  const dq = new T.Quaternion().setFromUnitVectors(cur, d.clone().normalize());
  const qa = _rbQ(rb, A), qp = _rbQ(rb, A.parent);
  const nq = dq.multiply(qa);                                       // the new model-space rotation
  A.quaternion.copy(qp.invert().multiply(nq));
}
/* two-bone IK: put the end of chain (a, b, c) at model-space target t, the middle joint bent toward pole */
function _rbIK(rb, a, b, c, t, pole) {
  const T = T3;
  const L1 = rb.rest[b].length(), L2 = rb.rest[c].length();
  _rbUpd(rb);
  const S = _rbP(rb, a), v = t.clone().sub(S), D0 = v.length(), D = Math.min(D0, (L1 + L2) * 0.995);
  const u = v.clone().normalize();
  const n = pole.clone().sub(u.clone().multiplyScalar(pole.dot(u))).normalize();
  const ka = (L1 * L1 - L2 * L2 + D * D) / (2 * D), kh = Math.sqrt(Math.max(0, L1 * L1 - ka * ka));
  const E = S.clone().add(u.clone().multiplyScalar(ka)).add(n.multiplyScalar(kh));
  const W = S.clone().add(u.clone().multiplyScalar(D));
  _rbAim(rb, a, b, E.clone().sub(S));
  _rbAim(rb, b, c, W.clone().sub(E));
}
function _rbCurl(rb, side, a, thumb = 20, only) {
  const s = side === 'left' ? 1 : -1;
  for (const f of ['Index', 'Middle', 'Ring', 'Little']) {
    const k = only && only[f] != null ? only[f] : a;
    for (const [j, m] of [['Proximal', 1], ['Intermediate', 1.1], ['Distal', 0.8]]) { const x = rb.hb(side + f + j); if (x) _rbR(rb, x, 0, 0, -s * k * m * _rbD); }
  }
  const tp = rb.hb(side + 'ThumbProximal'), td = rb.hb(side + 'ThumbDistal');
  if (tp) _rbR(rb, tp, 0, -s * thumb * _rbD, 0); if (td) _rbR(rb, td, 0, -s * thumb * 0.8 * _rbD, 0);
}

/* a search over a few rotations of one bone, keeping the one the score likes best (lowest) */
function _rbSearch(rb, bone, ranges, score) {
  let best = null;
  const [rx, ry, rz] = ranges, B = rb.hb(bone);
  for (let x = rx[0]; x <= rx[1]; x += rx[2]) for (let y = ry[0]; y <= ry[1]; y += ry[2]) for (let z = rz[0]; z <= rz[1]; z += rz[2]) {
    _rbR(rb, B, x * _rbD, y * _rbD, z * _rbD); _rbUpd(rb);
    const e = score(); if (!best || e < best[0]) best = [e, x, y, z];
  }
  _rbR(rb, B, best[1] * _rbD, best[2] * _rbD, best[3] * _rbD); _rbUpd(rb);
  return best;
}

/* the legs: feet planted where the pose puts them, hips shifted and tilted over the standing leg */
function _rbLegs(rb, pose, H) {
  const T = T3, legs = pose.legs || {}, sh = pose.shift || 0, tilt = pose.tilt || 0;
  const hips = rb.hb('hips'), r0 = rb.rest.hips;
  const lf0 = _rbP(rb, 'leftFoot'), rf0 = _rbP(rb, 'rightFoot');
  /* toon x is the foot's side facing us, in H: 'l' (screen left) is the figure's right, which is -X here too; z steps it forward */
  const foot = (k, def, f0) => { const L = legs[k] || {}; return new T.Vector3((L.x != null ? L.x : def) * H / rb.scale, f0.y, f0.z + (L.z || 0) * H / rb.scale); };
  const tR = foot('l', -0.045, rf0), tL = foot('r', 0.045, lf0);
  /* the hips: over the standing leg (shift > 0 is to screen right facing us: the figure's left, +X), a touch lower so the free knee bends */
  hips.position.set(r0.x + (rb.v0 ? -1 : 1) * sh * 1.35 * H * 0.6 / rb.scale, r0.y - Math.abs(sh) * 0.25 * H / rb.scale - 0.006 * H / rb.scale, r0.z);
  _rbR(rb, hips, 0, 0, -tilt * 0.6 * _rbD);
  const sp = rb.hb('spine'), ch = rb.hb('chest');
  if (sp) _rbR(rb, sp, 0, 0, tilt * 0.35 * _rbD); if (ch) _rbR(rb, ch, 0, 0, tilt * 0.35 * _rbD);
  const fwd = new T.Vector3(0, 0, 1);
  _rbIK(rb, 'rightUpperLeg', 'rightLowerLeg', 'rightFoot', tR, fwd);
  _rbIK(rb, 'leftUpperLeg', 'leftLowerLeg', 'leftFoot', tL, fwd);
  /* feet flat on the floor, toes a little out (splay) */
  for (const [k, side] of [['l', 'right'], ['r', 'left']]) {
    const F = rb.hb(side + 'Foot'); _rbUpd(rb);
    const sg = side === 'left' ? 1 : -1, yaw = sg * ((legs[k] || {}).splay || 0.15) * 30 * _rbD;
    const want = new T.Quaternion().setFromEuler(new T.Euler(0, yaw, 0)).multiply(rb.footQ[side]);
    F.quaternion.copy(_rbQ(rb, F.parent).invert().multiply(want));
  }
}

/* where the clothed front of the body is (model-space z) at height y, x from the middle: a ray from in front, cast at the
   pose before the arms move, so a hand laid on the belly rests on the clothes, however bulky (a hoodie) or thin (a T-shirt) */
function _rbFront(rb, x, y) {
  const T = T3;
  if (!rb.snap) {
    /* a still copy of the shown surface as posed now (skinned, in model space): rays against it are cheap */
    const pos = [], v = new T.Vector3();
    for (const o of rb.meshes) {
      const g = o.geometry, idx = g.index, mats = Array.isArray(o.material) ? o.material : null;
      const groups = mats && g.groups.length ? g.groups : [{ start: 0, count: idx ? idx.count : g.attributes.position.count, materialIndex: 0 }];
      const at = (i) => { o.getVertexPosition(i, v); v.applyMatrix4(o.matrixWorld); rb.root.worldToLocal(v); return [v.x, v.y, v.z]; };
      for (const gr of groups) {
        const m = mats ? mats[gr.materialIndex] : o.material;
        if (!m || !m.visible) continue;
        for (let j = gr.start; j < gr.start + gr.count; j++) pos.push(...at(idx ? idx.getX(j) : j));
      }
    }
    const geo = new T.BufferGeometry(); geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
    rb.snap = new T.Mesh(geo, new T.MeshBasicMaterial({ side: T.DoubleSide })); rb.snap.updateMatrixWorld(true);
  }
  const hit = new T.Raycaster(new T.Vector3(x, y, 5), new T.Vector3(0, 0, -1)).intersectObject(rb.snap, false)[0];
  return hit ? hit.point.z : null;
}

/* an arm: hanging, swung and bent (FK), or placed (cup, belly) and solved */
function _rbArm(rb, k, ap, H) {
  const T = T3, side = _rbSide(k), s = side === 'left' ? 1 : -1;
  const U = rb.hb(side + 'UpperArm'), Lo = rb.hb(side + 'LowerArm'), Hd = rb.hb(side + 'Hand');
  const hand = ap.hand, rest = ap.rest || (hand === 'open' && ap.front && ap.e > 60 ? 'belly' : null);
  if (hand === 'cup' && rb.cup) return _rbCup(rb, side, ap, H);
  if (rest === 'belly' || rest === 'chest') {
    /* the wrist on the front of the belly (or chest), the elbow back and out at the side */
    _rbUpd(rb);
    const sh = _rbP(rb, side + 'UpperArm'), hp = _rbP(rb, 'hips'), ch = _rbP(rb, 'chest');
    const y = rest === 'belly' ? lerp(hp.y, ch.y, 0.55) : lerp(ch.y, sh.y, 0.5);
    /* the clothes' front there (ray-cast), or, if the ray missed, about where a slim body's is */
    const f0 = _rbFront(rb, sh.x * 0.25, y), fz = f0 != null ? f0 : ch.z + 0.1;
    /* the forearm has to come round the front of the clothes, not through them: of a few elbow directions (back at the
       side first, then further out) and hand depths, keep the first whose forearm stays outside the body's front */
    const R = 0.035, sink = () => {
      _rbUpd(rb); const E = _rbP(rb, side + 'LowerArm'), W = _rbP(rb, side + 'Hand'); let pen = 0;
      for (const u of [0.25, 0.5, 0.75]) {
        const q = E.clone().lerp(W, u), f = _rbFront(rb, q.x, q.y);
        if (f != null) pen = Math.max(pen, f + R - q.z);
      }
      return pen;
    };
    let best = null;
    for (const [d, pole] of [[0.03, [0.6, -0.4, -0.7]], [0.03, [0.9, -0.4, -0.35]], [0.045, [1, -0.3, 0]], [0.045, [1, -0.3, 0.3]], [0.065, [1, -0.2, 0.4]]]) {
      _rbIK(rb, side + 'UpperArm', side + 'LowerArm', side + 'Hand', new T.Vector3(sh.x * 0.25, y, fz + d), new T.Vector3(s * pole[0], pole[1], pole[2]));
      const pen = sink();
      if (!best || pen < best[0] - 1e-4) best = [pen, d, pole];
      if (pen < 0.005) break;
    }
    _rbIK(rb, side + 'UpperArm', side + 'LowerArm', side + 'Hand', new T.Vector3(sh.x * 0.25, y, fz + best[1]), new T.Vector3(s * best[2][0], best[2][1], best[2][2]));
    /* the hand lies along the body, fingers down and in, palm on it */
    _rbCurl(rb, side, 14, 12);
    _rbSearch(rb, side + 'Hand', [[-60, 60, 15], [-60, 60, 15], [-60, 60, 15]], () => {
      const m0 = _rbP(rb, side + 'MiddleProximal'), m2 = _rbP(rb, side + 'MiddleDistal'), h = _rbP(rb, side + 'Hand');
      const dir = m2.clone().sub(m0).normalize(), want = new T.Vector3(-s * 0.6, -0.8, 0).normalize();
      const depth = Math.abs(m2.z - (fz + 0.005)) + Math.abs(h.z - (fz + 0.02));
      return (1 - dir.dot(want)) + depth * 8;
    });
    return;
  }
  /* hanging: the model's arm needs a little more out than a flat figure's (a: degrees from the body) to clear the hips */
  const a = (ap.a || 0) + 12, e = ap.e || 0, f = ap.f || 0;
  _rbR(rb, U, 0, -s * f * _rbD, -s * (90 - a) * _rbD);
  if (e >= 0) _rbR(rb, Lo, 0, -s * e * _rbD, 0);
  else { _rbR(rb, U, 0, 0, -s * (90 - a) * _rbD); _rbR(rb, Lo, 0, 0, s * -e * _rbD); }   // a forearm swung out (a point) stays in the arm's plane
  _rbR(rb, Hd, 0, 0, 0);
  if (hand === 'point') { _rbCurl(rb, side, 75, 35, { Index: 4 }); _rbR(rb, Hd, 0, 0, s * 8 * _rbD); }
  else if (hand === 'open') _rbCurl(rb, side, 8, 12);
  else _rbCurl(rb, side, 24, 18);
}

/* a cup in the hand: the forearm across the front, the knuckles' line upright, the fingers wrapped round the cup's
   front (the side away from the body), the thumb round the near side; the cup's axis along the knuckles' line */
function _rbCup(rb, side, ap, H) {
  const T = T3, s = side === 'left' ? 1 : -1;
  _rbUpd(rb);
  const sh = _rbP(rb, side + 'UpperArm'), ch = _rbP(rb, 'chest'), nk = _rbP(rb, 'neck');
  const t = new T.Vector3(sh.x * 0.35, lerp(ch.y, nk.y, 0.15), ch.z + 0.2);
  _rbIK(rb, side + 'UpperArm', side + 'LowerArm', side + 'Hand', t, new T.Vector3(s * 0.5, -1, -0.2));
  _rbCurl(rb, side, 40, 28);
  _rbSearch(rb, side + 'Hand', [[-180, 165, 15], [-60, 60, 15], [-60, 60, 15]], () => {
    const ax = _rbP(rb, side + 'IndexProximal').sub(_rbP(rb, side + 'LittleProximal')).normalize();
    const m0 = _rbP(rb, side + 'MiddleProximal'), m1 = _rbP(rb, side + 'MiddleIntermediate'), m2 = _rbP(rb, side + 'MiddleDistal');
    const u = m1.clone().sub(m0).normalize(), v = m2.clone().sub(m1); v.sub(u.clone().multiplyScalar(v.dot(u))).normalize();
    return (1 - ax.y) + Math.max(0, v.z + 0.7);
  });
  const P = (n) => _rbP(rb, side + n);
  const ax = P('IndexProximal').sub(P('LittleProximal')).normalize(); if (ax.y < 0) ax.negate();
  const m = P('MiddleProximal'), mi = P('MiddleIntermediate'), md = P('MiddleDistal');
  const u = mi.clone().sub(m).normalize(), v = md.clone().sub(mi); v.sub(u.clone().multiplyScalar(v.dot(u))).normalize();
  const c = m.clone().add(mi).multiplyScalar(0.5).add(v.multiplyScalar(rb.cupR * 1.25)).add(ax.clone().multiplyScalar(-0.3 * rb.cupR));
  /* the thumb round the near side, about level with the index */
  const tip = () => rb.hb(side + 'ThumbDistal').getWorldPosition(new T.Vector3());
  let bt = null;
  for (let x = -60; x <= 60; x += 15) for (let y = -60; y <= 60; y += 15) for (let z = -60; z <= 60; z += 15) for (const b of [10, 30, 50]) {
    _rbR(rb, rb.hb(side + 'ThumbMetacarpal'), x * _rbD, y * _rbD, z * _rbD);
    _rbR(rb, rb.hb(side + 'ThumbProximal'), 0, -s * b * _rbD, 0); _rbR(rb, rb.hb(side + 'ThumbDistal'), 0, -s * b * 0.8 * _rbD, 0);
    _rbUpd(rb);
    const tp = rb.root.worldToLocal(tip()), rel = tp.clone().sub(c), h = rel.dot(ax), rad = rel.sub(ax.clone().multiplyScalar(h)).length();
    const e = Math.abs(rad - rb.cupR * 1.3) * 20 + Math.abs(h - 0.75 * rb.cupR) * 10 + Math.max(0, c.z - tp.z) * 10;
    if (!bt || e < bt[0]) bt = [e, x, y, z, b];
  }
  _rbR(rb, rb.hb(side + 'ThumbMetacarpal'), bt[1] * _rbD, bt[2] * _rbD, bt[3] * _rbD);
  _rbR(rb, rb.hb(side + 'ThumbProximal'), 0, -s * bt[4] * _rbD, 0); _rbR(rb, rb.hb(side + 'ThumbDistal'), 0, -s * bt[4] * 0.8 * _rbD, 0);
  _rbUpd(rb);
  rb.cup.position.copy(c); rb.cup.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), ax); rb.cup.visible = true;
}

/* pose the body (cached: a still pose is solved once). Solved with the root at the origin, facing +Z */
function _rbPose(fig, pose) {
  const rb = fig.rb, key = JSON.stringify([pose.shift, pose.tilt, pose.arms, pose.legs]);
  const rot = rb.cache[key];
  const nodes = Object.keys(rb.vrm.humanoid.humanBones).map((n) => rb.hb(n)).filter(Boolean);
  if (rot) { nodes.forEach((x, i) => { x.quaternion.copy(rot.q[i]); x.position.copy(rot.p[i]); }); if (rb.cup) { rb.cup.visible = rot.cup.v; rb.cup.position.copy(rot.cup.p); rb.cup.quaternion.copy(rot.cup.q); } return; }
  const pos0 = rb.root.position.clone(), q0 = rb.root.quaternion.clone();
  rb.root.position.set(0, 0, 0); rb.root.quaternion.identity();
  _rbReset(rb); if (rb.cup) rb.cup.visible = false;
  const H = fig.H;
  _rbLegs(rb, pose, H);
  _rbUpd(rb); rb.snap = null;   // the body's front, for hands laid on it, is read at this pose: arms still out of the way
  const arms = pose.arms || {};
  for (const k of ['l', 'r']) _rbArm(rb, k, Object.assign({ a: 0, e: 0 }, arms[k] || {}), H);
  _rbUpd(rb);
  rb.cache[key] = { q: nodes.map((x) => x.quaternion.clone()), p: nodes.map((x) => x.position.clone()),
    cup: rb.cup ? { v: rb.cup.visible, p: rb.cup.position.clone(), q: rb.cup.quaternion.clone() } : { v: false } };
  rb.root.position.copy(pos0); rb.root.quaternion.copy(q0);
}

/* draw person p (flatStage's) with a rigged body into fc: the toon head's back, the body, the head's front */
function rigBodyDraw(fc, view, p, a) {
  const T = T3, fig = p.fig, rb = fig.rb, r = _3.renderer, cam = view.camera;
  _rbPose(fig, a.pose);
  rb.root.position.set(p.at[0], 0, p.at[1]); rb.root.rotation.set(0, p.face || 0, 0); rb.root.visible = true;
  rb.vrm.update(0); rb.root.updateMatrixWorld(true);
  /* the light from the upper left of the frame, as the toon figures are lit */
  const rt = new T.Vector3().setFromMatrixColumn(cam.matrixWorld, 0), up = new T.Vector3().setFromMatrixColumn(cam.matrixWorld, 1);
  const back = new T.Vector3().setFromMatrixColumn(cam.matrixWorld, 2);
  const Ld = a.light || [-0.8, -0.6];
  const hp = rb.hb('head').getWorldPosition(new T.Vector3());
  _RB.key.target.position.copy(hp);
  _RB.key.position.copy(hp).addScaledVector(rt, Ld[0] * 3).addScaledVector(up, -Ld[1] * 3).addScaledVector(back, 2.5);
  _RB.key.target.updateMatrixWorld();
  for (const o of _RB.scene.children) if (o.isGroup && o !== rb.root) o.visible = false;
  const tm = r.toneMapping, tg = r.getRenderTarget();
  r.setRenderTarget(null); r.toneMapping = T.NoToneMapping; r.setClearColor(0x000000, 0); r.clear();
  r.render(_RB.scene, cam);
  r.toneMapping = tm; r.setRenderTarget(tg);
  rb.root.visible = false;
  /* the head on the neck: the toon chin at the model's head joint, at the figure's true size for the camera */
  const h0 = view.project([hp.x, hp.y, hp.z]);
  const hs = (fig.sp.body3d.headScale || 1);
  const at = [h0[0], h0[1] + a.s * (fig.sp.body3d.chinDrop != null ? fig.sp.body3d.chinDrop : 0.035)];
  _rbHead(fc, fig, { at, s: a.s * hs, turn: a.turn, pose: a.pose, t: a.t, light: a.light }, 'back');
  fc.drawImage(_3.canvas, 0, 0, W, H);
  _rbHead(fc, fig, { at, s: a.s * hs, turn: a.turn, pose: a.pose, t: a.t, light: a.light }, 'front');
}
function _rbHead(ctx, fig, o, pass) {
  const pose = Object.assign({}, fig.sp.pose || {}, o.pose || {});
  const rig = fig._rig(pose, o.turn || 0), Hh = fig.H, Ld = o.light || [-0.8, -0.6];
  ctx.save();
  ctx.translate(o.at[0], o.at[1]); ctx.scale(o.s, o.s); ctx.translate(-rig.neck[0], -rig.neck[1]);
  fig._pts = fig._pts || {};
  fig._head(ctx, { t: o.t || 0, pose, rig, L: (k) => [Ld[0] * k * Hh, Ld[1] * k * Hh], o, still: true }, pass);
  ctx.restore();
}

/* where a point of a rigged figure is in the world: 'hand.l' / 'hand.r' (toon.js's sides; a held cup's middle when it
   holds one), 'head', 'chest'; for flatPoint */
function rigBodyPoint(fig, p, name) {
  const T = T3, rb = fig.rb, pose = Object.assign({}, fig.sp.pose || {}, p.pose || {});
  _rbPose(fig, pose);
  rb.root.position.set(p.at[0], 0, p.at[1]); rb.root.rotation.set(0, p.face || 0, 0); rb.vrm.update(0); rb.root.updateMatrixWorld(true);
  const m = /^hand\.(l|r)$/.exec(name);
  let v;
  if (m) {
    const side = _rbSide(m[1]), held = ((pose.arms || {})[m[1]] || {}).hand === 'cup' && rb.cup && rb.cup.visible;
    v = held ? rb.cup.getWorldPosition(new T.Vector3()) : rb.hb(side + 'MiddleProximal').getWorldPosition(new T.Vector3());
  } else v = rb.hb(name === 'head' ? 'head' : name === 'chest' ? 'chest' : 'spine').getWorldPosition(new T.Vector3());
  return [v.x, v.y, v.z];
}
