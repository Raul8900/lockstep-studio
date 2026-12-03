'use strict';
/* DAYLIGHT — reference still 4 (ref-daylight.jpg): a stone lighthouse and its keeper's cottage on a grass
   headland above the sea, late afternoon, on the golden-exterior preset. What it shows: an exterior in
   daylight that is still graded, not flat. A low warm sun from the right rakes across lime-washed stone,
   so every surface has a lit side, a cool sky-lit side and a long shadow; haze turns the far sea and the
   horizon pale; the frame is built from a leading line (the dry-stone wall and the path) to the tower,
   with grass close to the lens for depth. Every material is matt or satin: lime-washed masonry, slate,
   grass, dry stone, verdigris copper. Only the lantern glass and the sea are glossy, because they are. */
(window.SCENE_DEFS = window.SCENE_DEFS || []).push(function () {
  const CAM = { from: [-30, 7.2, 46], to: [-1, 11.5, 0], fov: 40 };
  /* the coast, shared by the terrain (JS) and the sea's foam (GLSL): positive on land */
  const coastJS = (x, z) => Math.min(z + 24 + 4 * Math.sin(x * 0.07) + 2 * Math.sin(x * 0.19 + 1), 34 - x + 3 * Math.sin(z * 0.08) + 1.5 * Math.sin(z * 0.23));
  const coastGL = /* glsl */`float coast(vec2 p){ return min(p.y + 24.0 + 4.0 * sin(p.x * 0.07) + 2.0 * sin(p.x * 0.19 + 1.0), 34.0 - p.x + 3.0 * sin(p.y * 0.08) + 1.5 * sin(p.y * 0.23)); }`;
  const SEA = -27;
  const world = world3d(async (T, w) => {
    const rig = await w.lightRig('golden-exterior', {
      sun: [0.86, 0.11, 0.17], reach: 220, area: 75, key: 8, env: 0.34,
      atmosphere: { clouds: 0.3, cloudHeight: 1600, zenith: [0.018, 0.085, 0.42], horizon: [0.8, 0.66, 0.5], haze: { density: 0.0003, falloff: 0.02, tint: [1.0, 0.8, 0.6], sunScatter: 0.03 } },
    });
    /* a low sun (about six degrees up) from the right: gold on the lit faces, long shadows across the grass,
       and the sky-lit sides cool by contrast */
    rig.key.color.set('#ff9a45'); rig.key.intensity = 20;
    rig.key.shadow.camera.far = 520; rig.key.shadow.bias = -0.0015; rig.key.shadow.normalBias = 0.25; rig.key.shadow.mapSize.set(4096, 4096);   // a grazing sun: more bias, or the grass stripes
    /* ---- value noise in JS for the land's shape ---- */
    const hsh = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };
    const vn = (x, y) => { const ix = Math.floor(x), iy = Math.floor(y), fx = x - ix, fy = y - iy, ux = fx * fx * (3 - 2 * fx), uy = fy * fy * (3 - 2 * fy);
      return (hsh(ix, iy) * (1 - ux) + hsh(ix + 1, iy) * ux) * (1 - uy) + (hsh(ix, iy + 1) * (1 - ux) + hsh(ix + 1, iy + 1) * ux) * uy; };
    const fbmJS = (x, y) => { let s = 0, a = 0.5; for (let i = 0; i < 5; i++) { s += a * vn(x, y); x = x * 1.9 + 3.1; y = y * 1.9 + 1.7; a *= 0.5; } return s; };
    const sstep = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
    const landH = (x, z) => {
      const flat = sstep(9, 20, Math.min(Math.hypot(x, z), Math.hypot(x + 10, z + 2)));          // level ground round the buildings
      const roll = (fbmJS(x * 0.03, z * 0.03) - 0.5) * 3.2 + 0.08 * Math.max(0, z - 12);          // the headland rises toward us: we stand on a bank
      const top = roll * flat;
      const s = coastJS(x, z);
      const face = SEA + 1 + (fbmJS(x * 0.15, z * 0.15) - 0.5) * 3;                                 // a broken cliff face down to the sea
      return face + (top - face) * sstep(-3.5, 1.0, s + (fbmJS(x * 0.4, z * 0.4) - 0.5) * 3);    // a sharp lip, then the drop
    };
    /* ---- the land: grass on top, rock where it is steep, a worn path to the door ---- */
    const land = new T.PlaneGeometry(520, 520, 420, 420); land.rotateX(-Math.PI / 2);
    { const p = land.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, landH(p.getX(i), p.getZ(i))); land.computeVertexNormals(); }
    const landMat = w.surface({ color: '#5d6b2c', roughness: 0.95, glsl: { albedo: /* glsl */`
      float n = fbm4(P.xz * 0.08), m = fbm4(P.xz * 0.9 + 7.0), f = vnoise(P.xz * 2.2);
      vec3 grass = mix(vec3(0.13, 0.19, 0.06), vec3(0.3, 0.31, 0.12), smoothstep(0.3, 0.75, n));
      grass = mix(grass, vec3(0.42, 0.37, 0.18), smoothstep(0.62, 0.8, m) * 0.5);                 // dry, sun-bleached patches
      grass *= (0.85 + 0.3 * f) * 0.72;
      float steep = 1.0 - smoothstep(0.55, 0.82, N.y);
      vec3 rock = mix(vec3(0.30, 0.27, 0.23), vec3(0.46, 0.42, 0.36), fbm4(P.xy * 0.4 + P.zy * 0.3));
      rock *= 0.75 + 0.35 * ridged(P.xy * 0.25 + P.zy * 0.25);
      float pz = clamp((44.0 - P.z) / 40.0, 0.0, 1.0), px = mix(-15.5, -7.5, pz);                  // the path from the foreground to the cottage door
      float path = (1.0 - smoothstep(0.55, 1.1 + 0.35 * vnoise(P.xz * 1.3), abs(P.x - px))) * step(2.5, P.z) * step(P.z, 46.0);
      base = mix(grass, rock, steep);
      base = mix(base, vec3(0.42, 0.36, 0.27) * (0.85 + 0.3 * f), path * 0.85);
      rough = mix(0.95, 0.85, steep);
      h = 0.008 * f * (1.0 - path) + steep * 0.35 * ridged(P.xy * 0.3 + P.zy * 0.3);` } });
    const ground = new T.Mesh(land, landMat); ground.receiveShadow = true; ground.castShadow = true; w.add(ground);
    /* ---- the sea: deep blue-green, wind ripples, foam where it breaks on the rocks ---- */
    const seaMat = w.surface({ color: '#0d2a33', roughness: 0.12, glsl: { pars: coastGL, albedo: /* glsl */`
      float s = coast(P.xz);
      float wv = fbm4(P.xz * 0.06 + vec2(uT * 0.05, 0.0)) + 0.5 * fbm4(P.xz * 0.35 - vec2(0.0, uT * 0.1));
      base = mix(vec3(0.02, 0.07, 0.085), vec3(0.04, 0.13, 0.13), smoothstep(-60.0, -8.0, s));
      float foam = smoothstep(-12.0, -3.0, s) * smoothstep(0.45, 0.75, fbm4(P.xz * 0.5 + uT * 0.2) + 0.3 * smoothstep(-6.0, -2.0, s));
      base = mix(base, vec3(0.78, 0.8, 0.78), foam);
      rough = mix(0.1, 0.8, foam);
      h = 0.25 * wv;` } });
    const sea = new T.Mesh(new T.PlaneGeometry(9000, 9000), seaMat); sea.rotation.x = -Math.PI / 2; sea.position.y = SEA; sea.receiveShadow = true; w.add(sea);
    /* boulders at the cliff foot and a few on the headland */
    const boulderMat = w.surface({ color: '#6f685e', roughness: 0.9, glsl: { albedo: /* glsl */`
      base *= 0.7 + 0.45 * fbm4(P.xz * 0.7 + P.y * 0.5); h = 0.06 * ridged(P.xz * 1.5 + P.y);
      base = mix(base, vec3(0.62, 0.6, 0.42), smoothstep(0.62, 0.8, fbm4(P.xz * 2.0 + 4.0)) * step(0.4, N.y) * 0.7);` } });
    const lumpy = (geo, amt, seed) => { const p = geo.attributes.position; for (let i = 0; i < p.count; i++) { const k = 1 + (hsh(p.getX(i) * 9 + seed, p.getY(i) * 7 + p.getZ(i) * 3) - 0.5) * amt; p.setXYZ(i, p.getX(i) * k, p.getY(i) * k, p.getZ(i) * k); } geo.computeVertexNormals(); return geo; };
    { const Rg = rng(41), geo = lumpy(new T.IcosahedronGeometry(1, 2), 0.35, 0);
      const NB = 70, bould = w.instances(geo, boulderMat, NB); let k = 0, guard = 0;
      while (k < NB && guard++ < 40000) {
        const x = (Rg() - 0.5) * 260, z = -70 + (Rg() - 0.5) * 150, s = coastJS(x, z);
        if (k < 55 ? !(s < -4 && s > -16) : !(s > 6 && Math.hypot(x, z) > 16 && Math.hypot(x + 10, z + 2) > 14)) continue;
        const r = k < 55 ? 1.5 + Rg() * 4 : 0.4 + Rg() * 0.8, y = k < 55 ? SEA + r * 0.25 : landH(x, z) + r * 0.2;
        bould.set(k++, [x, y, z], [r * (1 + Rg() * 0.5), r * (0.55 + Rg() * 0.3), r], [Rg() * 0.3, Rg() * 6, Rg() * 0.3]);
      }
      bould.commit(); }
    /* ---- the lighthouse ---- */
    const lime = (tone) => w.surface({ color: tone, roughness: 0.88, glsl: { albedo: /* glsl */`
      float course = fract(P.y / 0.46), joint = smoothstep(0.0, 0.035, course) * smoothstep(1.0, 0.965, course);
      float n = fbm4(P.xz * 1.7 + P.y * 1.3);
      base *= 0.86 + 0.18 * n;
      base *= mix(0.95, 1.0, joint);
      base *= mix(0.78, 1.0, smoothstep(0.0, 2.2, P.y));                       // splash and lichen near the ground
      base = mix(base, base * vec3(0.8, 0.78, 0.7), smoothstep(0.55, 0.9, fbm4(vec2(atan(P.z, P.x) * 9.0, P.y * 0.15))) * smoothstep(19.0, 13.0, P.y) * 0.6);   // rain streaks under the gallery
      h = -0.004 * (1.0 - joint) + 0.004 * n;` } });
    const towerMat = lime('#ece6da');
    const LG = (pts, seg = 96) => new T.LatheGeometry(pts.map(([r, y]) => new T.Vector2(r, y)), seg);
    const lh = [];
    const mk = (geo, mat, at, parent) => { const m = new T.Mesh(geo, mat); if (at) m.position.set(...at); m.castShadow = m.receiveShadow = true; (parent || w).add(m); if (!parent) lh.push(m); return m; };
    mk(LG([[0, 0], [3.7, 0], [3.7, 1.0], [3.45, 1.15], [3.05, 1.25], [2.95, 6], [2.75, 12], [2.5, 17.6], [2.62, 18.3], [3.05, 18.9], [3.1, 19.2], [0, 19.2]]), towerMat);
    const stoneMat = w.surface({ color: '#9a948a', roughness: 0.9, glsl: { albedo: /* glsl */`base *= 0.8 + 0.3 * fbm4(P.xz * 2.0 + P.y * 2.0); h = 0.01 * fbm4(P.xz * 6.0);` } });
    const blackMat = w.surface({ color: '#1b1d1f', roughness: 0.55 });          // painted iron: satin
    const copperMat = w.surface({ color: '#5a8574', roughness: 0.62, glsl: { albedo: /* glsl */`
      base *= 0.85 + 0.25 * fbm4(P.xz * 4.0 + P.y * 3.0); base = mix(base, vec3(0.32, 0.24, 0.16), smoothstep(0.65, 0.85, fbm4(P.xz * 7.0)) * 0.5);` } });
    mk(LG([[0, 19.2], [3.35, 19.2], [3.35, 19.45], [0, 19.45]]), stoneMat);                 // the gallery deck
    mk(LG([[0, 19.45], [1.95, 19.45], [1.95, 20.5], [2.02, 20.55], [0, 20.55]]), blackMat); // the lantern's base wall
    const glassMat = w.surface({ color: '#22323a', roughness: 0.05 });          // glass reflects: it is the one glossy part
    mk(new T.CylinderGeometry(1.88, 1.88, 2.4, 48, 1, true), glassMat, [0, 21.75, 0]);
    mk(new T.CylinderGeometry(0.75, 0.75, 1.5, 24), w.surface({ color: '#b9a36a', roughness: 0.35, metalness: 0.6 }), [0, 21.6, 0]);   // the lens's brass frame inside
    for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; mk(new T.BoxGeometry(0.09, 2.45, 0.09), blackMat, [Math.cos(a) * 1.9, 21.75, Math.sin(a) * 1.9]); }
    mk(new T.TorusGeometry(1.9, 0.05, 8, 64), blackMat, [0, 21.75, 0]).rotation.x = Math.PI / 2;
    mk(LG([[0, 22.95], [2.15, 22.95], [2.2, 23.15], [2.05, 23.3], [1.75, 23.9], [1.2, 24.55], [0.55, 24.95], [0.22, 25.1], [0, 25.12]], 72), copperMat);
    mk(new T.SphereGeometry(0.34, 24, 16), copperMat, [0, 25.42, 0]);
    mk(new T.CylinderGeometry(0.025, 0.06, 1.6, 8), blackMat, [0, 26.4, 0]);
    /* the gallery railing: stanchions and two rails */
    for (let i = 0; i < 40; i++) { const a = (i / 40) * Math.PI * 2; mk(new T.CylinderGeometry(0.03, 0.03, 1.05, 6), blackMat, [Math.cos(a) * 3.22, 19.97, Math.sin(a) * 3.22]); }
    for (const y of [20.0, 20.48]) mk(new T.TorusGeometry(3.22, 0.035, 6, 96), blackMat, [0, y, 0]).rotation.x = Math.PI / 2;
    /* windows up the stair, set into the curved wall */
    const winMat = w.surface({ color: '#14181b', roughness: 0.3 });
    const doorMat = w.surface({ color: '#2f4a3c', roughness: 0.6, glsl: { albedo: /* glsl */`base *= 0.85 + 0.2 * fbm4(L.xy * 9.0); float pl = smoothstep(0.0, 0.02, abs(fract(L.x * 4.0) - 0.5) - 0.46); base *= 1.0 - 0.25 * pl;` } });
    const towerR = (y) => 2.95 - (y - 6) * 0.033;
    for (const [y, a] of [[5.6, -0.8], [9.4, -0.35], [12.6, -0.8], [16.2, -0.3]]) {
      const r = towerR(y), g = new T.Group(); g.position.set(Math.sin(a) * r, y, Math.cos(a) * r); g.rotation.y = a; w.add(g);
      mk(new T.BoxGeometry(0.85, 1.25, 0.2), stoneMat, null, g);
      mk(new T.BoxGeometry(0.55, 0.95, 0.2), winMat, [0, 0, 0.03], g);
      mk(new T.BoxGeometry(0.95, 0.1, 0.3), stoneMat, [0, -0.66, 0.05], g);
    }
    { const a = -0.42, r = 2.98, g = new T.Group(); g.position.set(Math.sin(a) * r, 1.25, Math.cos(a) * r); g.rotation.y = a; w.add(g);
      mk(new T.BoxGeometry(1.5, 2.6, 0.3), stoneMat, [0, 1.25, 0], g);
      mk(new T.BoxGeometry(1.0, 2.1, 0.3), doorMat, [0, 1.05, 0.04], g);
      mk(new T.BoxGeometry(1.7, 0.18, 0.5), stoneMat, [0, 2.6, 0.08], g);
      mk(new T.BoxGeometry(1.6, 0.25, 0.9), stoneMat, [0, -0.05, 0.35], g); }
    /* ---- the keeper's cottage: lime-washed walls, slate roof, chimneys ---- */
    const cot = new T.Group(); cot.position.set(-10.5, 0, -2.5); w.add(cot);
    const prof = new T.Shape([new T.Vector2(-3.3, 0), new T.Vector2(3.3, 0), new T.Vector2(3.3, 3.6), new T.Vector2(0, 6.0), new T.Vector2(-3.3, 3.6)]);
    const body = new T.ExtrudeGeometry(prof, { depth: 11, bevelEnabled: false }); body.rotateY(Math.PI / 2); body.translate(-5.5, 0, 0);
    const cotMat = lime('#e8e1d3');
    mk(body, cotMat, null, cot);
    const slate = w.surface({ color: '#3b3f45', roughness: 0.82, glsl: { albedo: /* glsl */`
      float row = fract(L.z * 3.4), col = fract(L.x * 2.6 + floor(L.z * 3.4) * 0.5);
      float edge = smoothstep(0.0, 0.08, row) * smoothstep(0.0, 0.04, col) * smoothstep(1.0, 0.96, col);
      base *= (0.82 + 0.3 * hash12(floor(vec2(L.x * 2.6 + floor(L.z * 3.4) * 0.5, L.z * 3.4)))) * mix(0.7, 1.0, edge);
      base = mix(base, vec3(0.5, 0.48, 0.36), smoothstep(0.7, 0.9, fbm4(L.xz * 0.9)) * 0.25);    // a little lichen
      h = 0.012 * row;` } });
    const pitch = Math.atan2(2.4, 3.3), slopeL = Math.hypot(2.4, 3.3) + 0.45;
    for (const s of [1, -1]) {
      const roof = mk(new T.BoxGeometry(11.7, 0.16, slopeL), slate, [0, 4.85, s * 1.53], cot); roof.rotation.x = s * pitch;
    }
    mk(new T.CylinderGeometry(0.14, 0.14, 11.8, 12), stoneMat, [0, 6.06, 0], cot).rotation.z = Math.PI / 2;
    const potMat = w.surface({ color: '#8a4a32', roughness: 0.85 });
    for (const x of [-5.1, 5.1]) {
      mk(new T.BoxGeometry(0.9, 2.4, 1.0), cotMat, [x, 6.3, 0], cot);
      mk(new T.BoxGeometry(1.05, 0.14, 1.15), stoneMat, [x, 7.55, 0], cot);
      for (const dz of [-0.22, 0.22]) mk(new T.CylinderGeometry(0.13, 0.15, 0.45, 12), potMat, [x, 7.83, dz], cot);
    }
    /* front windows (sash, white frames) and a door, facing the camera */
    const frameMat = w.surface({ color: '#e9e6df', roughness: 0.6 });
    for (const [x, y, wd, ht, door] of [[-3.4, 1.9, 1.05, 1.45], [0.2, 1.9, 1.05, 1.45], [3.3, 1.15, 1.0, 2.2, true]]) {
      const g = new T.Group(); g.position.set(x, y, 3.3); cot.add(g);
      mk(new T.BoxGeometry(wd + 0.18, ht + 0.18, 0.1), door ? stoneMat : frameMat, null, g);
      mk(new T.BoxGeometry(wd, ht, 0.12), door ? doorMat : winMat, [0, 0, 0.02], g);
      if (!door) {
        mk(new T.BoxGeometry(wd, 0.06, 0.15), frameMat, null, g);
        mk(new T.BoxGeometry(0.05, ht, 0.15), frameMat, null, g);
        mk(new T.BoxGeometry(wd + 0.4, 0.1, 0.3), stoneMat, [0, -ht / 2 - 0.12, 0.08], g);
      }
    }
    /* ---- the dry-stone wall: a leading line from the foreground to the cottage ---- */
    const wallMat = w.surface({ color: '#857e72', roughness: 0.92, glsl: { albedo: /* glsl */`
      base *= 0.65 + 0.5 * fbm4(P.xz * 1.6 + P.y * 1.1);
      base = mix(base, vec3(0.66, 0.64, 0.46), smoothstep(0.6, 0.82, fbm4(P.xz * 3.0 + P.y * 2.0 + 9.0)) * step(0.3, N.y) * 0.6);  // lichen on the tops
      h = 0.03 * ridged(P.xz * 3.0 + P.y * 2.0);` } });
    { const Rg = rng(9), geo = lumpy(new T.IcosahedronGeometry(1, 3), 0.22, 5);
      const curve = new T.CatmullRomCurve3([new T.Vector3(-27, 0, 38.5), new T.Vector3(-18.5, 0, 24), new T.Vector3(-12.5, 0, 12)]);
      const len = curve.getLength(), NW = 2600;
      let gateD = 0; { let best = 1e9; for (let i = 0; i <= 400; i++) { const q = curve.getPointAt(i / 400), px = -15.5 + (44 - q.z) * 0.2; if (Math.abs(q.x - px) < best) { best = Math.abs(q.x - px); gateD = (i / 400) * len; } } }
      const hasGate = gateD > 1.5 && gateD < len - 1.5; if (!hasGate) gateD = -99;              // the path may pass the wall's end instead
      for (const e of (hasGate ? [-1, 1] : [])) { const q = curve.getPointAt((gateD + e * 0.95) / len); mk(new T.BoxGeometry(0.55, 1.6, 0.55), stoneMat, [q.x, landH(q.x, q.z) + 0.75, q.z]).rotation.y = 0.6; }
      { const q = curve.getPointAt(1); mk(new T.BoxGeometry(0.7, 1.55, 0.7), stoneMat, [q.x, landH(q.x, q.z) + 0.72, q.z]).rotation.y = 0.55; }   // the wall ends at a pier
      const wall = w.instances(geo, wallMat, NW); let k = 0;
      for (let course = 0; course < 5 && k < NW; course++) {
        for (let d = (course % 2) * 0.3; d < len && k < NW; d += (course === 4 ? 0.2 : 0.6) + Rg() * 0.15) {
          if (Math.abs(d - gateD) < 0.8) continue;          // the gate where the path goes through
          const p = curve.getPointAt(d / len), tg = curve.getTangentAt(d / len), ang = Math.atan2(tg.x, tg.z);
          const y0 = landH(p.x, p.z), wdt = 0.5 - course * 0.06;
          for (const side of course === 4 ? [0] : [-1, 1]) {
            if (k >= NW) break;
            const off = side * wdt * 0.55, x = p.x + Math.cos(ang) * off, z = p.z - Math.sin(ang) * off;
            const s = course === 4 ? [0.1 + Rg() * 0.04, 0.24 + Rg() * 0.06, 0.26] : [0.34 + Rg() * 0.12, 0.15 + Rg() * 0.04, 0.24 + Rg() * 0.06];
            wall.set(k++, [x, y0 + 0.15 + course * 0.28 + (course === 4 ? 0.08 : 0), z], s, [Rg() * 0.12, ang + (Rg() - 0.5) * 0.3, course === 4 ? (Rg() - 0.5) * 0.4 : Rg() * 0.12]);
          }
        }
      }
      wall.commit(); }
    /* ---- grass close to the lens: blades that lean in the wind, so the foreground has depth ---- */
    const bladeMat = w.surface({ color: '#6b6b2a', roughness: 0.9, side: T.DoubleSide, glsl: { albedo: /* glsl */`
      float v = hash12(floor(P.xz * 4.0)); base = mix(vec3(0.12, 0.17, 0.05), vec3(0.32, 0.31, 0.13), v * v) * (0.36 + 0.42 * clamp(L.y / 0.4, 0.0, 1.0));   // a stop under the lit stone, so the tower stays the brightest thing` } });
    { const Rg = rng(3), blade = new T.ConeGeometry(0.018, 0.42, 3, 1); blade.translate(0, 0.21, 0);
      /* tufts in the part of the field the camera sees from 7 to 30 m, thickest along the wall's foot */
      const NG = 9000, grass = w.instances(blade, bladeMat, NG); let k = 0;
      const tufts = []; for (let i = 0; i < 240; i++) { const a = (134 + Rg() * 28) * Math.PI / 180, d = 7 + Math.pow(Rg(), 0.7) * 23; tufts.push([CAM.from[0] + d * Math.sin(a), CAM.from[2] + d * Math.cos(a), 0.25 + Rg() * 0.5]); }
      while (k < NG) {
        const t = tufts[Math.floor(Rg() * tufts.length)], r = Math.sqrt(Rg()) * t[2], b = Rg() * 6.28, x = t[0] + r * Math.cos(b), z = t[1] + r * Math.sin(b);
        const ht = 0.9 + Rg() * 1.3, lean = 0.1 + Rg() * 0.35 + r * 0.6, dir = b + (Rg() - 0.5) * 0.8;
        grass.set(k++, [x, landH(x, z) - 0.03, z], [1.3, ht, 1.3], [lean * Math.cos(dir), Rg() * 6.28, lean * Math.sin(dir)]);
      }
      grass.commit(); grass.castShadow = false; }
    /* a far headland across the bay, pale in the haze, and gulls for scale */
    { const fg = new T.PlaneGeometry(2600, 600, 260, 40); fg.rotateX(-Math.PI / 2);
      const p = fg.attributes.position;
      for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), ridge = Math.max(0, 1 - Math.abs(z) / 300);
        const ends = sstep(-1300, -700, x) * sstep(1300, 500, x);
        p.setY(i, SEA - 8 + Math.sqrt(ridge) * ends * (55 + 50 * fbmJS(x * 0.003, 3) + 18 * fbmJS(x * 0.02, z * 0.02))); }
      fg.computeVertexNormals();
      const far = new T.Mesh(fg, landMat); far.position.set(1400, 0, -2300); far.rotation.y = -0.5; w.add(far); }
    { const gull = w.surface({ color: '#2a2a2c', roughness: 0.8, side: T.DoubleSide });
      for (const [x, y, z, s, r] of [[18, 31, -20, 1.0, 0.2], [27, 34, -36, 0.9, -0.3], [9, 36, -48, 0.8, 0.1]]) {
        const g = new T.Group(); g.position.set(x, y, z); g.rotation.set(0, 0.6, r); g.scale.setScalar(s); w.add(g);
        for (const sx of [1, -1]) { const wg = new T.Mesh(new T.BoxGeometry(0.75, 0.03, 0.2), gull); wg.position.set(sx * 0.36, 0.1, 0); wg.rotation.z = sx * 0.32; g.add(wg); }
        const bd = new T.Mesh(new T.SphereGeometry(0.1, 8, 6), gull); bd.scale.set(1, 0.8, 2.6); g.add(bd);
      } }
    w.contact(lh, { size: [12, 12], darkness: 1.4, opacity: 0.6, static: true });
    w.contact([cot], { size: [16, 11], darkness: 1.3, opacity: 0.55, static: true });
    return () => {};
  }, { film: { samples: 16, aperture: 0.012, focus: 56, near: 0.1, far: 9000, saturation: 1.12, contrast: 1.1 } });

  addScene('daylight', function (ctx, t) {
    view3d(ctx, world, t, () => CAM, { motion: 'still' });
  });
});
