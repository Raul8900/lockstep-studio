'use strict';
/* components.js — the worlds of "Each Golden Gate Bridge cable is 27,572 wires", built in code, pure functions of t.

   ggWorld(o)         the bridge under construction, spring 1936, golden hour (golden-exterior): two art-deco towers
                      in international orange, the two footwalks hung in a parabola from anchorage to anchorage, the
                      tramway with its gantries, the spinning wheels with their bright wire loops, the growing cable
                      bundle, the strait, the Marin hills and the San Francisco shore. No deck yet.
   ggShoeWorld(o)     studio-dark: the far anchorage face, a steel strand shoe on its eyebars, the wheel coming down
                      the tram rope with the loop, one worker who lifts the loop off the wheel and drops it on the shoe.
   ggSectionWorld(o)  studio-dark: the cable's cut end, 27,572 wire ends going from loose to 61 hexagonal strands to
                      one round cable squeezed by a ring of hydraulic jacks.
   ggEarthWorld(o)    a procedural Earth in space with a bright wire wrapping it three times.

   Units are metres (the people are true size). In ggWorld: x runs along the bridge (−x San Francisco, +x Marin),
   y is up from the water, z across (−z the Pacific side, +z the bay). The main span is 1280 m, the towers 227 m
   tall, the cables 27.4 m apart. Every world is built once and cached by its key. */

const GG = {
  HALF: 640, SIDE: 343, END: 983, TOWER: 227, SADDLE: 228, LOW: 80, SAG: 148, CZ: 13.7,
  FLOOR: 1.3,           // the footwalk floor is this far below the cable's centre line
  TRAM: 4.6,            // the tram rope is this far above the floor
  ORANGE: '#B8402F',
};

/* the barge by the south tower (ggWorld o.barge): x, z its centre, deck height; cx, cy the cable piece's centre (its
   axis along z at cz, the cut end at cz − len/2 facing −z, radius 0.46) */
const GG_BARGE = { x: -520, z: -95, deck: 1.4, cx: -520.2, cy: 1.4 + 0.4 + 0.46, cz: -94.5, len: 5 };

/* the cable's centre line at x (the footwalk hangs FLOOR below it) */
function ggCableY(x) {
  const a = Math.abs(x);
  if (a <= GG.HALF) return GG.LOW + GG.SAG * (x / GG.HALF) ** 2;
  const u = clamp((a - GG.HALF) / GG.SIDE);
  return lerp(GG.SADDLE, 40, u) - 13 * 4 * u * (1 - u);
}
/* a point of the footwalk floor: x along the bridge, side −1 (Pacific) or 1 (bay), dz across the footwalk, dy up */
function ggFloor(x, side = -1, dz = 0, dy = 0) { return [x, ggCableY(x) - GG.FLOOR + dy, side * GG.CZ + dz]; }
/* the path's x for progress u (0: the San Francisco anchorage, 1: the Marin anchorage) */
function ggX(u) { return lerp(-GG.END, GG.END, u); }
/* a wheel's position: x from x0 to x1 between t0 and t1 (eased at the ends only, so it rolls at a steady pace) */
function ggWheelX(t, x0, x1, t0, t1) {
  const k = prog(t, t0, t1), e = 0.12;
  const s = k < e ? (k * k) / (2 * e * (1 - e)) : k > 1 - e ? 1 - ((1 - k) * (1 - k)) / (2 * e * (1 - e)) : (k - e / 2) / (1 - e);
  return lerp(x0, x1, s);
}

/* the 61 strand centres of a cable in a hexagon of hexagons (rings 0..4), in strand spacings, centre first */
function ggHex61() {
  const out = [[0, 0]];
  const dirs = [[1, 0], [0.5, Math.sqrt(3) / 2], [-0.5, Math.sqrt(3) / 2], [-1, 0], [-0.5, -Math.sqrt(3) / 2], [0.5, -Math.sqrt(3) / 2]];
  for (let ring = 1; ring <= 4; ring++) {
    let x = dirs[4][0] * ring, y = dirs[4][1] * ring;
    for (let d = 0; d < 6; d++) for (let k = 0; k < ring; k++) { out.push([x, y]); x += dirs[d][0]; y += dirs[d][1]; }
  }
  return out;
}

/* people standing on a raised floor (a footwalk): flatStage puts feet at y = 0, so draw each person through a
   camera lowered by its floor height. people: flatStage's list, each with y (its floor height) */
const GG_FIG = {};
/* a person loaded by a world (o.people), for flatStage / ggStage: null until the world is built */
function ggFig(name) { return GG_FIG[name] || null; }
async function _ggLoadPeople(names) { for (const n of names || []) if (!GG_FIG[n]) GG_FIG[n] = await flatPerson(n); }
function ggStage(ctx, v, people, o = {}) {
  if (!v || !people.length) return;
  const cp = v.camera.position, fwd = new T3.Vector3(); v.camera.getWorldDirection(fwd);
  const list = people.map((p) => Object.assign({ d: (p.at[0] - cp.x) * fwd.x + ((p.y || 0) + 1 - cp.y) * fwd.y + (p.at[1] - cp.z) * fwd.z }, p)).sort((a, b) => b.d - a.d);
  for (const p of list) {
    const y0 = p.y || 0, cam = v.camera.clone();
    cam.position.y -= y0; cam.updateMatrixWorld(true);
    const view = { camera: cam, project: (q) => v.project([q[0], q[1] + y0, q[2]]) };
    flatStage(ctx, view, [p], o);
  }
}

/* shared builders */
function _ggMesh(T, w, geo, mat, at, parent, o = {}) {
  const m = new T.Mesh(geo, mat);
  if (at) m.position.set(at[0], at[1], at[2]);
  if (o.rot) m.rotation.set(o.rot[0], o.rot[1], o.rot[2]);
  m.castShadow = o.cast !== false; m.receiveShadow = true;
  (parent || w.scene).add(m);
  return m;
}
/* an instanced cylinder of height 1 stretched from a to b with radius r (the geometry has radius 1) */
function _ggStretcher(T) {
  const A = new T.Vector3(), B = new T.Vector3(), V = new T.Vector3(), Y = new T.Vector3(0, 1, 0), Q = new T.Quaternion(), E3 = new T.Euler();
  return (inst, i, a, b, r) => {
    A.set(a[0], a[1], a[2]); B.set(b[0], b[1], b[2]); V.subVectors(B, A); const L = V.length();
    Q.setFromUnitVectors(Y, V.normalize()); E3.setFromQuaternion(Q);
    inst.set(i, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2], [r, Math.max(1e-4, L), r], [E3.x, E3.y, E3.z]);
  };
}
/* materials shared by the worlds */
const GG_GLSL = {
  /* international orange on riveted steel plate: panel seams, rivet rows, vertical art-deco fluting by face,
     soft chalking and a little grime low down. L is the object's own position (the leg's frame) */
  orange: /* glsl */`
    vec3 an = abs(N);
    float u = an.x > an.z ? L.z : L.x;                                  // across the face
    float seamY = abs(fract(P.y / 3.4) - 0.5) * 3.4;                      // horizontal plate seams every 3.4 m
    float seamU = abs(fract(u / 2.2 + 0.25) - 0.5) * 2.2;                 // vertical seams
    float rivY = smoothstep(0.07, 0.03, length(vec2(seamY - 1.6, (fract(u / 0.32) - 0.5) * 0.32)));
    float rivU = smoothstep(0.07, 0.03, length(vec2(seamU - 1.02, (fract(P.y / 0.32) - 0.5) * 0.32)));
    float riv = max(rivY, rivU) * step(an.y, 0.6);
    float seam = (1.0 - smoothstep(0.0, 0.05, abs(seamY - 1.7))) + (1.0 - smoothstep(0.0, 0.05, abs(seamU - 1.1)));
    float n = fbm4(P.xy * 0.35 + P.zy * 0.27), m = fbm4(P.xz * 2.5 + P.y * 1.3);
    base *= 0.84 + 0.22 * n;
    base = mix(base, base * vec3(1.08, 1.0, 0.95) + 0.015, smoothstep(0.6, 0.85, m) * 0.35);      // chalked paint
    base *= 1.0 - 0.18 * clamp(seam, 0.0, 1.0);
    base *= mix(0.72, 1.0, smoothstep(10.0, 40.0, P.y));                 // grime and splash near the water
    rough = 0.62 + 0.12 * n;
    h = 0.012 * riv - 0.01 * clamp(seam, 0.0, 1.0) + 0.002 * m;`,
  /* galvanized wire: a bundle of parallel bright wires (stripes round the tube) on satin metal */
  wire: /* glsl */`
    float a = atan(L.x, L.z);
    float s = 0.5 + 0.5 * sin(a * 90.0);
    float n = fbm4(vec2(a * 3.0, L.y * 0.4) + P.xz * 0.02);
    base *= 0.82 + 0.18 * s + 0.1 * n;
    rough = 0.34 + 0.12 * n; metal = 0.85;
    h = 0.004 * s;`,
};

/* ================================================================ the bridge ================================================================
   o.key        cache key ('main')
   o.wheels(t)  → [{ x, side (−1 | 1), dir (+1 toward Marin, −1 back), flags (bool), from (x where its wire starts; default the
                  anchorage behind it), spin (radians; default from x) }] — up to 4 wheels
   o.cable(t)   → 0..1, how much of the cable bundle is spun (1: the full 0.92 m bundle)
   o.sun        direction to the sun (default low in the south-west)
   o.people     names of people/flat/<name>.json to load with the world (then ggFig(name))
   o.film       film settings to merge
   Returns the world; useful points: ggFloor(x, side), ggCableY(x), towers at x = ±640, anchorages at x = ±983. */
let _GGW = {};
function ggWorld(o = {}) {
  const key = o.key || 'main';
  if (_GGW[key]) return _GGW[key];
  const wheelsAt = o.wheels || (() => []), cableAt = o.cable || (() => 1);
  _GGW[key] = world3d(async (T, w) => {
    const sun = o.sun || [-0.36, 0.085, -0.93];
    const rig = await w.lightRig('golden-exterior', {
      sun, reach: 2400, area: 900, key: 6.5, rim: 1.1, env: 0.5, fill: 0.12,
      atmosphere: Object.assign({ clouds: 0.4, cloudHeight: 2200, cloudScale: 1400, zenith: [0.008, 0.045, 0.22], horizon: [0.95, 0.72, 0.46], sunColor: [12, 5.8, 2.2],
        haze: { density: 0.00014, falloff: 0.0035, tint: [1.0, 0.8, 0.56], sunScatter: 0.07 } }, o.atmosphere || {}),
    });
    rig.key.color.set('#ffb26a');
    /* o.golden: a golden-hour sky painted over the physical one (which still lights the world and colours the haze):
       gold at the horizon under the sun warming to peach, then a clear soft blue high up, the low sun with its glow,
       and streaks of cloud lit gold and rose from below */
    if (o.golden) {
      const sd = new T.Vector3(...sun).normalize();
      const gm = new T.ShaderMaterial({
        uniforms: { uSun: { value: sd } }, side: T.BackSide, depthWrite: false, depthTest: false,
        vertexShader: 'varying vec3 vDir; void main(){ vDir = normalize((modelMatrix * vec4(position, 0.0)).xyz); vec4 p = projectionMatrix * modelViewMatrix * vec4(position, 1.0); gl_Position = p.xyww; }',
        fragmentShader: `precision highp float; varying vec3 vDir; uniform vec3 uSun; ${GLSL.noise}
          void main(){ vec3 d = normalize(vDir); float e = max(d.y, 0.0), mu = dot(d, uSun);
            float az = dot(normalize(d.xz + 1e-5), normalize(uSun.xz + 1e-5)), s = pow(clamp(az * 0.5 + 0.5, 0.0, 1.0), 2.2);
            vec3 hor = mix(vec3(0.62, 0.48, 0.46), vec3(1.7, 0.98, 0.42), s);           // gold under the sun, rose-peach away from it
            vec3 mid = mix(vec3(0.34, 0.36, 0.48), vec3(1.05, 0.78, 0.5), s);
            vec3 top = vec3(0.16, 0.27, 0.52);
            vec3 c = mix(hor, mid, smoothstep(0.0, 0.16, e));
            c = mix(c, top, smoothstep(0.1, 0.6, e));
            c += vec3(1.6, 0.85, 0.35) * (0.55 * pow(max(mu, 0.0), 10.0) + 1.6 * pow(max(mu, 0.0), 90.0));   // the sun's glow
            c += vec3(30.0, 22.0, 12.0) * smoothstep(0.9997, 0.99985, mu);                                    // the disc
            /* clouds: long streaks on a deck 2 km up, lit gold under the sun and rose away from it */
            if (d.y > 0.004) {
              vec2 p = d.xz / d.y * 0.9; p = vec2(p.x * 0.55 + p.y * 0.2, p.y * 1.6 - p.x * 0.3);
              float n = fbm(p * 1.1 + 3.0) * 0.7 + fbm(p * 3.7 + 9.0) * 0.3;
              float cov = smoothstep(0.5, 0.72, n) * smoothstep(0.004, 0.06, d.y) * (1.0 - smoothstep(0.35, 0.8, e) * 0.6);
              vec3 lit = mix(vec3(0.95, 0.6, 0.55), vec3(2.2, 1.3, 0.6), s) * (0.75 + 0.6 * pow(max(mu, 0.0), 6.0));
              vec3 shade = mix(vec3(0.36, 0.3, 0.38), vec3(0.75, 0.48, 0.36), s);
              vec3 cc = mix(lit, shade, smoothstep(0.62, 0.85, n));
              c = mix(c, cc, cov * 0.85);
            }
            gl_FragColor = vec4(c * ${(o.goldenGain || 1).toFixed(3)}, 1.0); }`,
      });
      const dome = new T.Mesh(new T.SphereGeometry(1, 64, 32), gm);
      dome.scale.setScalar(1000); dome.renderOrder = -999; dome.frustumCulled = false;
      dome.onBeforeRender = (r, s, cam) => { dome.position.copy(cam.position); dome.updateMatrixWorld(); };
      w.scene.add(dome);
    }
    await _ggLoadPeople(o.people);
    rig.key.shadow.camera.far = 6000; rig.key.shadow.bias = -0.0006; rig.key.shadow.normalBias = 0.6;
    const SH = rig.key.shadow.camera; SH.left = -1150; SH.right = 1150; SH.top = 1150; SH.bottom = -1150; SH.updateProjectionMatrix();
    rig.key.target.position.set(0, 80, 0); rig.key.target.updateMatrixWorld();

    /* ---------- materials ---------- */
    const orange = w.surface({ color: GG.ORANGE, roughness: 0.65, glsl: { albedo: GG_GLSL.orange } });
    const concrete = w.surface({ color: '#a8a296', roughness: 0.9, glsl: { albedo: /* glsl */`
      float n = fbm4(P.xz * 0.15 + P.y * 0.2), f = vnoise(P.xy * 3.0 + P.zy * 2.0);
      float lift = abs(fract(P.y / 1.5) - 0.5);                               // the pour lines of the formwork
      base *= 0.8 + 0.25 * n + 0.05 * f; base *= mix(0.92, 1.0, smoothstep(0.0, 0.04, lift));
      base *= mix(0.8, 1.0, smoothstep(0.0, 12.0, P.y));
      h = 0.02 * f - 0.01 * (1.0 - smoothstep(0.0, 0.04, lift));` } });
    const rope = w.surface({ color: '#2a2622', roughness: 0.8 });
    const timber = w.surface({ color: '#6b5238', roughness: 0.85, glsl: { albedo: /* glsl */`base *= 0.8 + 0.3 * fbm4(L.xz * vec2(1.0, 9.0) + P.x);` } });
    const walkMat = w.surface({ color: '#4a4036', roughness: 0.85, glsl: { albedo: /* glsl */`
      // the footwalk's floor (segment-local L: x along the walk): timber cross slats on dark wire mesh, wear down the middle
      float slat = step(0.62, fract(L.x * 1.1 + 0.5));
      float mesh = 0.5 + 0.5 * sin(L.x * 60.0) * sin(L.z * 60.0);
      vec3 wood = vec3(0.36, 0.27, 0.18) * (0.75 + 0.4 * fbm4(vec2(L.x * 12.0, L.z * 0.8) + P.x * 0.3));
      vec3 net = vec3(0.12, 0.11, 0.1) * (0.8 + 0.3 * mesh);
      base = mix(net, wood, slat);
      base *= 1.0 + 0.25 * (1.0 - smoothstep(0.2, 0.9, abs(L.z))) * slat;
      rough = 0.88;` } });
    const wireMat = w.surface({ color: '#c9ced2', roughness: 0.38, metalness: 0.85, glsl: { albedo: GG_GLSL.wire } });
    const steelDark = w.surface({ color: '#3a3c3e', roughness: 0.55, metalness: 0.5, glsl: { albedo: /* glsl */`base *= 0.8 + 0.3 * fbm4(P.xy * 3.0 + P.zx * 2.0);` } });
    const wheelMat = w.surface({ color: '#6d7174', roughness: 0.5, metalness: 0.6, glsl: { albedo: /* glsl */`base *= 0.8 + 0.3 * fbm4(L.xy * 9.0);` } });
    const wheelRim = w.surface({ color: '#5d6266', roughness: 0.4, metalness: 0.8 });
    const bright = w.surface({ color: '#e9eef2', roughness: 0.22, metalness: 0.9, emissive: '#fff1d8', emissiveIntensity: o.wireGlow == null ? 2.4 : o.wireGlow });

    /* ---------- the water: deep, wind-rippled, sheen toward the sun, current lines ---------- */
    const water = w.surface({ color: '#0d2a35', roughness: 0.16, glsl: { albedo: /* glsl */`
      float sw = fbm4(P.xz * 0.004 + vec2(uT * 0.01, 0.0)), ch = fbm4(P.xz * 0.03 + vec2(0.0, uT * 0.05));
      float cur = smoothstep(0.55, 0.75, fbm4(vec2(P.x * 0.0012, P.z * 0.004) + 3.0));
      base = mix(vec3(0.006, 0.03, 0.05), vec3(0.012, 0.055, 0.07), sw);
      rough = 0.1 + 0.12 * ch - 0.05 * cur;
      h = 0.35 * fbm4(P.xz * 0.06 + vec2(uT * 0.08, uT * 0.03)) + 0.12 * fbm4(P.xz * 0.35 - uT * 0.1);` } });
    { const g = new T.PlaneGeometry(60000, 60000); g.rotateX(-Math.PI / 2); _ggMesh(T, w, g, water, [0, 0, 0], null, { cast: false }); }

    /* ---------- the land: Marin's steep grass headlands to the north, San Francisco's lower shore to the south ---------- */
    const hsh = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };
    const vn = (x, y) => { const ix = Math.floor(x), iy = Math.floor(y), fx = x - ix, fy = y - iy, ux = fx * fx * (3 - 2 * fx), uy = fy * fy * (3 - 2 * fy);
      return (hsh(ix, iy) * (1 - ux) + hsh(ix + 1, iy) * ux) * (1 - uy) + (hsh(ix, iy + 1) * (1 - ux) + hsh(ix + 1, iy + 1) * ux) * uy; };
    const fbmJS = (x, y, n = 5) => { let s = 0, a = 0.5; for (let i = 0; i < n; i++) { s += a * vn(x, y); x = x * 1.93 + 3.1; y = y * 1.93 + 1.7; a *= 0.5; } return s; };
    const ss = (a, b, x) => { const k = clamp((x - a) / (b - a)); return k * k * (3 - 2 * k); };
    const north = (x, z) => x - (700 + 140 * Math.sin(z / 650 + 0.4) + 60 * Math.sin(z / 210));     // > 0 on Marin
    const south = (x, z) => -(x + 900 + 110 * Math.sin(z / 520 + 1.3) + 40 * Math.sin(z / 170));    // > 0 in San Francisco
    const landH = (x, z) => {
      const cut = 1 - 0.75 * Math.exp(-((z / 260) ** 2)) * Math.exp(-(((Math.abs(x) - 1050) / 420) ** 2));   // a lower saddle where the approaches land
      return landH0(x, z) * (landH0(x, z) > 0 ? cut : 1);
    };
    const landH0 = (x, z) => {
      const n = north(x, z), s = south(x, z);
      if (n > -60) {
        const ridge = 60 + 330 * ss(0, 900, n) * (0.55 + 0.6 * fbmJS(x * 0.0012, z * 0.0012)) + 90 * (fbmJS(x * 0.004, z * 0.004) - 0.5);
        return -8 + (ridge + 8) * ss(-60, 70, n);                                                  // cliffs straight out of the water
      }
      if (s > -60) {
        const hill = 28 + 70 * ss(0, 1600, s) * (0.4 + 0.9 * fbmJS(x * 0.0015 + 9, z * 0.0015)) + 25 * (fbmJS(x * 0.006, z * 0.006) - 0.5);
        return -8 + (hill + 8) * ss(-60, 50, s);
      }
      return -8;
    };
    const landMat = w.surface({ color: '#7a6a3c', roughness: 0.95, glsl: { albedo: /* glsl */`
      float n = fbm4(P.xz * 0.004), m = fbm4(P.xz * 0.03 + 5.0), f = vnoise(P.xz * 0.2);
      vec3 grass = mix(vec3(0.13, 0.15, 0.06), vec3(0.27, 0.24, 0.1), smoothstep(0.3, 0.75, n));          // spring grass, green going gold
      vec3 scrub = vec3(0.04, 0.06, 0.03) * (0.8 + 0.4 * f);                                               // dark coastal scrub in the folds
      float sc = smoothstep(0.52, 0.7, m + 0.25 * (1.0 - N.y));
      base = mix(grass, scrub, sc) * (0.85 + 0.25 * f) * 0.7;
      float steep = 1.0 - smoothstep(0.55, 0.85, N.y);
      base = mix(base, vec3(0.36, 0.3, 0.25) * (0.8 + 0.3 * fbm4(P.xy * 0.05 + P.zy * 0.05)), steep * 0.8);   // rock on the cliffs
      base = mix(base, vec3(0.55, 0.5, 0.42), (1.0 - smoothstep(-6.0, 4.0, P.y)) * 0.6);                    // wet sand and rock at the waterline
      rough = 0.95; h = 0.6 * f + 2.0 * steep * ridged(P.xy * 0.02 + P.zy * 0.02);` } });
    for (const [cx, sx, sz, res] of [[3200, 5200, 12000, 300], [-3200, 4600, 12000, 260]]) {
      const g = new T.PlaneGeometry(sx, sz, res, Math.round(res * 2.2)); g.rotateX(-Math.PI / 2);
      const p = g.attributes.position;
      for (let i = 0; i < p.count; i++) p.setY(i, landH(p.getX(i) + cx, p.getZ(i)));
      g.computeVertexNormals();
      _ggMesh(T, w, g, landMat, [cx, 0, 0]);
    }
    /* San Francisco in the haze: blocks of pale houses on the southern hills, the Presidio's dark woods nearer */
    { const R = rng(17), NB = 2600, houseMat = w.surface({ color: '#d9cdb8', roughness: 0.85, glsl: { albedo: /* glsl */`base *= 0.75 + 0.35 * hash12(floor(P.xz * 0.08)); base = mix(base, vec3(0.42, 0.3, 0.26), step(0.8, hash12(floor(P.xz * 0.08) + 3.0)) * 0.6);` } });
      const houses = w.instances(new T.BoxGeometry(1, 1, 1), houseMat, NB); let k = 0, guard = 0;
      while (k < NB && guard++ < 60000) {
        const x = -1400 - R() * 4200, z = -900 + R() * 5200;
        if (south(x, z) < 220 || (x > -2000 && z < 900)) continue;
        const y = landH(x, z), s = 9 + R() * 14;
        houses.set(k++, [x, y + s * 0.3, z], [s, s * (0.6 + R() * 0.9), s * (0.8 + R() * 0.6)], [0, Math.floor(R() * 2) * 0.05, 0]);
      }
      houses.commit(); houses.castShadow = false;
      const treeMat = w.surface({ color: '#1d2a1a', roughness: 0.95, glsl: { albedo: /* glsl */`base *= 0.7 + 0.5 * vnoise(P.xz * 0.3 + P.y);` } });
      const trees = w.instances(new T.IcosahedronGeometry(1, 1), treeMat, 1800); k = 0; guard = 0;
      while (k < 1800 && guard++ < 60000) {
        const x = -900 - R() * 1500, z = -600 + R() * 2200, s = south(x, z);
        if (s < 40 || fbmJS(x * 0.004, z * 0.004 + 7) < 0.48) continue;
        const r = 7 + R() * 9; trees.set(k++, [x, landH(x, z) + r * 0.7, z], [r, r * 1.3, r], [0, R() * 6, 0]);
      }
      trees.commit(); }

    /* ---------- the towers ---------- */
    /* a leg's section: a rectangle with notched (stepped) corners, the art-deco profile; hx along the bridge, hz across */
    const legGeo = (hx, hz, h) => {
      const c = 0.16 * Math.min(hx, hz) * 2, s = new T.Shape();
      const pts = [[-hx + c, -hz], [hx - c, -hz], [hx - c, -hz + c], [hx, -hz + c], [hx, hz - c], [hx - c, hz - c], [hx - c, hz], [-hx + c, hz], [-hx + c, hz - c], [-hx, hz - c], [-hx, -hz + c], [-hx + c, -hz + c]];
      pts.forEach(([a, b], i) => (i ? s.lineTo(a, b) : s.moveTo(a, b)));
      s.closePath();
      const g = new T.ExtrudeGeometry(s, { depth: h, bevelEnabled: true, bevelThickness: 0.15, bevelSize: 0.15, bevelSegments: 2 });
      g.rotateX(-Math.PI / 2);                 // extrude along +y; the shape's y becomes −z
      return g;
    };
    /* a strut between the legs, with recessed vertical panels on its faces (its own small boxes) */
    const towerParts = [];
    const STEPS = [[13, 70, 8.3, 5.0], [70, 108, 7.6, 4.6], [108, 145, 6.9, 4.2], [145, 182, 6.2, 3.85], [182, 214, 5.5, 3.5], [214, 227, 5.0, 3.25]];
    const STRUTS = [[66, 9], [106, 7], [143, 7], [180, 7], [214, 13]];
    for (const sx of [-1, 1]) {
      const X = sx * GG.HALF, tg = new T.Group(); tg.position.set(X, 0, 0); w.scene.add(tg); towerParts.push(tg);
      /* the pier and, round the south tower, its oval concrete fender */
      _ggMesh(T, w, new T.CylinderGeometry(1, 1, 16, 48), concrete, [0, 5, 0], tg).scale.set(22, 1, 30);
      if (sx < 0) {
        const fg = new T.LatheGeometry([[0, 0], [1, 0]].map(([a, b]) => new T.Vector2(a, b)));
        const ring = new T.Mesh(new T.TorusGeometry(1, 0.06, 12, 96), concrete); ring.rotation.x = Math.PI / 2; ring.scale.set(62, 92, 80); ring.position.y = 1; tg.add(ring); ring.castShadow = ring.receiveShadow = true;
        fg.dispose();
      }
      for (const lz of [-1, 1]) {
        for (const [y0, y1, hx, hz] of STEPS) {
          const m = _ggMesh(T, w, legGeo(hx, hz, y1 - y0), orange, [0, y0, lz * GG.CZ], tg);
          m.userData.leg = true;
          /* a setback ledge: a thin flashing cap where the leg steps in */
          _ggMesh(T, w, new T.BoxGeometry(hx * 2 + 0.6, 0.5, hz * 2 + 0.6), orange, [0, y1 - 0.25, lz * GG.CZ], tg);
        }
        /* the saddle housing on top, where the cable crosses */
        _ggMesh(T, w, new T.BoxGeometry(9, 3.2, 5.2), steelDark, [0, 228.6, lz * GG.CZ], tg);
        _ggMesh(T, w, new T.CylinderGeometry(2.6, 2.6, 5.4, 32, 1, false, 0, Math.PI), steelDark, [0, 229.6, lz * GG.CZ], tg, { rot: [Math.PI / 2, 0, Math.PI / 2] });
      }
      /* portal struts, each with a stepped (art-deco) underside at both ends and vertical recesses on its faces */
      for (const [y, hgt] of STRUTS) {
        const st = STEPS.find((s) => y >= s[0] && y < s[1]) || STEPS[STEPS.length - 1], gap = GG.CZ - st[3];
        const depth = st[2] * 1.3;
        _ggMesh(T, w, new T.BoxGeometry(depth, hgt, gap * 2 + 1), orange, [0, y, 0], tg);
        for (let k = 1; k <= 3; k++) for (const zz of [-1, 1])       // the stepped corners under the strut
          _ggMesh(T, w, new T.BoxGeometry(depth * 0.96, 1.4, 1.6 * (4 - k)), orange, [0, y - hgt / 2 - 0.7 - (k - 1) * 1.4, zz * (gap - 0.8 * (4 - k))], tg);
        for (let k = -4; k <= 4; k++) for (const fx of [-1, 1])     // recessed vertical panels: dark slots on both faces
          _ggMesh(T, w, new T.BoxGeometry(0.3, hgt * 0.7, 1.1), steelDark, [fx * (depth / 2 + 0.02), y, k * (gap * 2 / 9)], tg, { cast: false });
      }
      /* X-bracing between the legs below the (future) deck */
      for (const [ya, yb] of [[16, 60]]) for (const d of [-1, 1]) {
        const len = Math.hypot(yb - ya, 2 * (GG.CZ - 8)), ang = Math.atan2(2 * (GG.CZ - 8), yb - ya);
        _ggMesh(T, w, new T.BoxGeometry(5.5, len, 2.4), orange, [0, (ya + yb) / 2, 0], tg, { rot: [d * ang, 0, 0] });
      }
    }

    /* ---------- the anchorages: great concrete blocks on each shore, the cables entering their sloped faces ---------- */
    for (const sx of [-1, 1]) {
      const X = sx * (GG.END + 30), y0 = landH(X, 0);
      const a = _ggMesh(T, w, new T.BoxGeometry(80, 60, 62), concrete, [X, y0 - 5, 0]);
      const top = _ggMesh(T, w, new T.BoxGeometry(50, 10, 56), concrete, [X + sx * 12, y0 + 30, 0]);
      _ggMesh(T, w, new T.BoxGeometry(30, 8, 50), concrete, [X + sx * 20, y0 + 38, 0]);
      for (const zz of [-1, 1]) _ggMesh(T, w, new T.BoxGeometry(14, 10, 8), concrete, [sx * (GG.END - 6), ggCableY(sx * GG.END) - 4, zz * GG.CZ]);
      void a; void top;
    }

    /* ---------- the footwalks: floor segments, hand ropes, gantries with the tram rope, cross-bridges ---------- */
    const DX = 4, NSEG = Math.round((2 * GG.END) / DX);
    const floor = w.instances(new T.BoxGeometry(1, 0.14, 3.3), walkMat, NSEG * 2);
    const Eul = new T.Euler();
    for (let i = 0; i < NSEG; i++) {
      const xa = -GG.END + i * DX, xb = xa + DX, ya = ggCableY(xa), yb = ggCableY(xb), ang = Math.atan2(yb - ya, DX);
      for (const [k, side] of [[0, -1], [1, 1]]) floor.set(i * 2 + k, [(xa + xb) / 2, (ya + yb) / 2 - GG.FLOOR - 0.07, side * GG.CZ], [Math.hypot(DX, yb - ya) * 1.01, 1, 1], [0, 0, ang]);
    }
    floor.commit(); void Eul;
    const pathPts = (side, dz, dy, n = 220) => { const out = []; for (let i = 0; i <= n; i++) { const x = -GG.END + (2 * GG.END * i) / n; out.push(ggFloor(x, side, dz, dy)); } return out; };
    for (const side of [-1, 1]) for (const dz of [-1.72, 1.72]) for (const dy of [1.1, 0.55])
      w.line(pathPts(side, dz, dy), { color: '#2a2622', radius: dy > 1 ? 0.045 : 0.03, glow: false, segments: 900, tension: 0 }).material = rope;
    /* the tram rope over each footwalk */
    for (const side of [-1, 1]) w.line(pathPts(side, 0, GG.TRAM), { color: '#1e1d1c', radius: 0.05, glow: false, segments: 900, tension: 0 }).material = steelDark;
    /* gantry frames every 40 m and stanchions every 8 m */
    const NG = Math.floor((2 * GG.END) / 40) + 1, post = w.instances(new T.BoxGeometry(1, 1, 1), timber, NG * 2 * 3);
    let gi = 0;
    for (const side of [-1, 1]) for (let i = 0; i < NG; i++) {
      const x = -GG.END + 20 + i * 40; if (Math.abs(Math.abs(x) - GG.HALF) < 12) { gi += 3; continue; }
      const f = ggFloor(x, side);
      for (const dz of [-1.8, 1.8]) post.set(gi++, [x, f[1] + (GG.TRAM + 0.3) / 2, f[2] + dz], [0.22, GG.TRAM + 0.3, 0.22]);
      post.set(gi++, [x, f[1] + GG.TRAM + 0.35, f[2]], [0.26, 0.26, 4.0]);
    }
    post.commit();
    const NS = Math.floor((2 * GG.END) / 8), stan = w.instances(new T.BoxGeometry(0.06, 1.15, 0.06), steelDark, NS * 4);
    gi = 0;
    for (const side of [-1, 1]) for (let i = 0; i < NS; i++) { const x = -GG.END + 4 + i * 8; for (const dz of [-1.72, 1.72]) { const f = ggFloor(x, side, dz); stan.set(gi++, [f[0], f[1] + 0.57, f[2]], 1); } }
    stan.commit();
    /* cross-bridges between the two footwalks */
    for (const x of [-500, -250, 0, 250, 500]) {
      const y = ggCableY(x) - GG.FLOOR - 0.07;
      _ggMesh(T, w, new T.BoxGeometry(2.4, 0.14, 2 * GG.CZ - 3.3), walkMat, [x, y, 0]);
      for (const dx of [-1.15, 1.15]) w.line([[x + dx, y + 1.1, -GG.CZ + 1.7], [x + dx, y + 0.9, 0], [x + dx, y + 1.1, GG.CZ - 1.7]], { radius: 0.035, glow: false, tension: 0.5 }).material = rope;
    }

    /* ---------- the cable over each footwalk: 61 strands in a hexagon (the spinning order: centre out), 8 m segments ---------- */
    const DXB = 8, NB = Math.round((2 * GG.END) / DXB), HEX = ggHex61(), RS = 0.046, SP = 0.104;
    const bundle = w.instances(new T.CylinderGeometry(1, 1, 1, 10, 1, true), wireMat, NB * 61 * 2);
    const stretch = _ggStretcher(T);

    /* ---------- the spinning wheels ---------- */
    const NW = 4, wheels = [];
    const loopMat = w.surface({ color: '#eef2f4', roughness: 0.3, metalness: 0.6, emissive: '#fff1d8', emissiveIntensity: o.wireGlow == null ? 2.4 : o.wireGlow });
    const flagMat = w.surface({ color: '#ffffff', roughness: 0.8, side: T.DoubleSide, glsl: { albedo: /* glsl */`
      // the flag (UV over the cloth): thirteen stripes and a blue canton
      float st = step(0.5, fract(UV.y * 6.5));
      base = mix(vec3(0.62, 0.05, 0.06), vec3(0.92, 0.9, 0.86), st);
      if (UV.x < 0.42 && UV.y > 0.46) base = vec3(0.06, 0.1, 0.32) + 0.5 * step(0.8, hash12(floor(UV * vec2(18.0, 14.0))));
      base *= 0.9 + 0.15 * sin(UV.x * 9.0);` } });
    for (let i = 0; i < NW; i++) {
      const g = new T.Group(); w.scene.add(g); g.visible = false;
      const wh = new T.Group(); wh.position.y = -2.15; g.add(wh);
      const R = 0.85;
      /* the wheel: a grooved rim (a deep groove between two flanges), six spokes, a hub */
      _ggMesh(T, w, new T.TorusGeometry(R, 0.08, 12, 64), wheelMat, [0, 0, 0], wh);
      for (const fz of [-0.11, 0.11]) _ggMesh(T, w, new T.TorusGeometry(R + 0.05, 0.04, 10, 64), wheelRim, [0, 0, fz], wh);
      for (let k = 0; k < 6; k++) _ggMesh(T, w, new T.BoxGeometry(0.08, R * 2 - 0.1, 0.07), wheelMat, [0, 0, 0], wh, { rot: [0, 0, (k * Math.PI) / 6] });
      _ggMesh(T, w, new T.CylinderGeometry(0.16, 0.16, 0.36, 24), wheelRim, [0, 0, 0], wh, { rot: [Math.PI / 2, 0, 0] });
      /* the loop of wire in the groove: round the half that faces the way the wheel travels. The wheel carries the bight
         as a pulley carries a rope: both legs run back to where it started, so the wire bears on the front half and
         leaves the groove at its top and its bottom (turned per frame to the wheel's direction) */
      const loop = _ggMesh(T, w, new T.TorusGeometry(R + 0.11, 0.07, 10, 48, Math.PI), loopMat, [0, -2.15, 0], g, { rot: [0, 0, -Math.PI / 2], cast: false });
      /* the carriage: a frame hung from two sheaves riding the tram rope */
      for (const dx of [-0.45, 0.45]) {
        _ggMesh(T, w, new T.CylinderGeometry(0.2, 0.2, 0.16, 24), steelDark, [dx, 0.05, 0], g, { rot: [Math.PI / 2, 0, 0] });
        _ggMesh(T, w, new T.BoxGeometry(0.1, 2.25, 0.08), steelDark, [dx * 0.55, -1.05, 0.2], g, { rot: [0, 0, -dx * 0.25] });
        _ggMesh(T, w, new T.BoxGeometry(0.1, 2.25, 0.08), steelDark, [dx * 0.55, -1.05, -0.2], g, { rot: [0, 0, -dx * 0.25] });
      }
      _ggMesh(T, w, new T.BoxGeometry(1.4, 0.16, 0.5), steelDark, [0, -0.2, 0], g);
      _ggMesh(T, w, new T.CylinderGeometry(0.035, 0.035, 0.6, 8), steelDark, [0, -2.15, 0], g, { rot: [Math.PI / 2, 0, 0] });
      /* flags on two short poles */
      const flags = new T.Group(); g.add(flags);
      for (const [dx, dz] of [[-0.55, 0.28], [0.55, -0.28]]) {
        _ggMesh(T, w, new T.CylinderGeometry(0.02, 0.02, 1.3, 8), timber, [dx, 0.45, dz], flags);
        const fg = new T.PlaneGeometry(0.75, 0.45, 8, 2);
        { const p = fg.attributes.position; for (let j = 0; j < p.count; j++) { const x = p.getX(j) + 0.375; p.setZ(j, 0.07 * Math.sin(x * 7.0) * x); } fg.computeVertexNormals(); }
        _ggMesh(T, w, fg, flagMat, [dx - 0.375 * Math.sign(dx) - 0.0, 0.88, dz], flags, { rot: [0, dx < 0 ? 0 : Math.PI, 0] });
      }
      wheels.push({ g, wh, loop, flags });
    }
    /* o.barge: a barge by the south tower carrying a short length of the finished cable, its cut end (27,572 bright
       wire ends, drawn at about twice their true size so they read) facing −z; GG_BARGE holds its points */
    if (o.barge) {
      const B = GG_BARGE, deckY = B.deck;
      _ggMesh(T, w, new T.BoxGeometry(16, 2.6, 11), steelDark, [B.x, deckY - 1.3, B.z]);
      _ggMesh(T, w, new T.BoxGeometry(15.4, 0.12, 10.4), timber, [B.x, deckY + 0.06, B.z]);
      for (const dz of [-5.3, 5.3]) _ggMesh(T, w, new T.BoxGeometry(16, 0.35, 0.18), timber, [B.x, deckY + 0.17, B.z + dz]);
      for (const dz of [-1.4, 1.4]) _ggMesh(T, w, new T.BoxGeometry(1.4, 0.28, 0.4), timber, [B.cx, deckY + 0.26, B.cz + dz]);   // cribbing
      const endMat = w.surface({ color: '#c9ced2', roughness: 0.35, metalness: 0.85, glsl: { albedo: /* glsl */`
        vec2 p = L.xy / 0.0105; vec2 r = vec2(1.0, 1.7320508), hh = r * 0.5;
        vec2 a = mod(p, r) - hh, b = mod(p - hh, r) - hh, g = dot(a, a) < dot(b, b) ? a : b;
        float d = length(g), id = hash12(floor((p - g) * 2.0 + 0.5));
        float disc = smoothstep(0.5, 0.36, d), rim = smoothstep(0.455, 0.47, length(L.xy));
        vec3 steel = vec3(0.86, 0.88, 0.9) * (0.78 + 0.3 * id) * (0.9 + 0.2 * (1.0 - d * 1.6));
        base = mix(vec3(0.03, 0.03, 0.035), steel, disc);
        base = mix(base, vec3(0.2, 0.21, 0.22), rim);
        rough = mix(0.8, 0.22 + 0.1 * id, disc); metal = 0.9 * disc;
        emit = steel * 0.22 * disc * (1.0 - rim);` } });
      const cab = new T.Group(); cab.position.set(B.cx, B.cy, B.cz); w.scene.add(cab);
      _ggMesh(T, w, new T.CylinderGeometry(0.46, 0.46, B.len, 72, 1, true), wireMat, [0, 0, 0], cab, { rot: [Math.PI / 2, 0, 0] });
      _ggMesh(T, w, new T.CircleGeometry(0.46, 96), endMat, [0, 0, -B.len / 2], cab, { rot: [0, Math.PI, 0] });
      _ggMesh(T, w, new T.CircleGeometry(0.46, 48), endMat, [0, 0, B.len / 2], cab);
      /* a bollard and a coil of rope for the deck */
      _ggMesh(T, w, new T.CylinderGeometry(0.18, 0.22, 0.6, 20), steelDark, [B.x + 6.5, deckY + 0.3, B.z - 4.4]);
      _ggMesh(T, w, new T.TorusGeometry(0.4, 0.09, 10, 32), rope, [B.x - 5.5, deckY + 0.09, B.z - 3.6], null, { rot: [Math.PI / 2, 0, 0] });
    }
    /* o.guide(t) → 0..1: a glowing line where the cable will hang, drawn along the Pacific footwalk from shore to shore */
    let guide = null;
    if (o.guide) {
      const pts = []; for (let i = 0; i <= 160; i++) { const x = -GG.END + (2 * GG.END * i) / 160; pts.push([x, ggCableY(x) - GG.FLOOR + 1.0, -GG.CZ]); }
      guide = w.line(pts, { color: 'accent', radius: 0.5, glow: true, segments: 700, tension: 0 });
      guide.draw(0);
    }
    /* the running wires: from where a wheel started to the wheel, lying on the bundle and lifting to the groove near the wheel */
    const NRW = 260, run = w.instances(new T.CylinderGeometry(1, 1, 1, 6, 1, true), bright, NRW * NW * 2);
    run.castShadow = false;

    const rc = 0.46;
    let lastK = -1;
    return (t) => {
      /* the strands: the bundle's centre sits rc above a line 0.55 m over the floor; strands appear as they are spun */
      const kc = clamp(cableAt(t)), nOn = kc * 61;
      if (kc !== lastK) {
        lastK = kc;
        let bi = 0;
        for (let s = 0; s < 61; s++) {
          const on = clamp(nOn - s), r = RS * Math.sqrt(on), [hx, hy] = HEX[s];
          for (let i = 0; i < NB; i++) {
            const xa = -GG.END + i * DXB, xb = xa + DXB;
            for (const side of [-1, 1]) {
              if (on <= 0) { bundle.set(bi++, [0, -1000, 0], 0.0001); continue; }
              const za = side * GG.CZ + hx * SP, ya = (xx) => ggCableY(xx) - GG.FLOOR + 0.55 + rc + hy * SP;
              stretch(bundle, bi++, [xa, ya(xa), za], [xb, ya(xb), za], r);
            }
          }
        }
        bundle.commit();
      }
      if (guide) guide.draw(clamp(o.guide(t)));
      const list = wheelsAt(t) || [];
      const runR = typeof o.runR === 'function' ? o.runR(t) : o.runR || 0.045;
      let ri = 0;
      for (let i = 0; i < NW; i++) {
        const W0 = wheels[i], q = list[i];
        W0.g.visible = !!q;
        if (!q) continue;
        const side = q.side || -1, dir = q.dir || 1, x = q.x;
        const y = ggCableY(x) - GG.FLOOR + GG.TRAM, slope = Math.atan((ggCableY(x + 0.5) - ggCableY(x - 0.5)) / 1);
        W0.g.position.set(x, y, side * GG.CZ); W0.g.rotation.set(0, 0, slope * 0.6);
        /* the wheel rolls along the dead wire, which lies still under it: it turns by the distance over the wire's
           radius in the groove (0.96 m), forward like a wheel on a road, whichever way it travels */
        W0.wh.rotation.z = q.spin != null ? q.spin : -x / 0.96;
        W0.loop.rotation.z = dir > 0 ? -Math.PI / 2 : Math.PI / 2;
        W0.flags.visible = !!q.flags;
        /* the two wires of the loop, from the start back along the footwalk to the groove: the dead wire to the
           groove's bottom, the live wire to its top, where the bight leaves the wheel */
        const from = q.from != null ? q.from : -dir * GG.END, wy = (xx) => ggCableY(xx) - GG.FLOOR + 0.55 + 2 * rc + 0.04;
        const ga = slope * 0.6, gc = Math.cos(ga), gs = Math.sin(ga);
        const att = (ly) => [x - gs * ly, y + gc * ly];                    // a point of the wheel's plane (local y) in the world
        for (const [dz, ly] of [[-0.04, -2.15 - 0.96], [0.04, -2.15 + 0.96]]) {
          const [ax, ay] = att(ly);
          const yAt = (xx) => { const d = Math.abs(ax - xx); return wy(xx) + (d < 30 ? (1 - smooth(d / 30)) * (ay - wy(xx)) : 0); };
          for (let k = 0; k < NRW; k++) {
            const xa = lerp(from, ax, k / NRW), xb = lerp(from, ax, (k + 1) / NRW);
            stretch(run, ri++, [xa, yAt(xa), side * GG.CZ + dz], [xb, yAt(xb), side * GG.CZ + dz], runR);
          }
        }
      }
      for (; ri < NRW * NW * 2; ri++) run.set(ri, [0, -1000, 0], 0.0001);
      run.commit();
    };
  }, { film: Object.assign({ samples: 12, aperture: 0, focus: 120, near: 0.3, far: 30000, saturation: 1.16, contrast: 1.12, bloom: 0.1, vignette: 0.3 }, o.film || {}) });
  return _GGW[key];
}

/* the bridge world of the first four beats (hook, problem, wire, shoe), one world whose state is a function of t:
   the flagged last wheel near the north tower in the hook (cable full), the barge with the cable's cut end and the
   empty span in problem, the guide line and one wheel carrying the first loop from shore to shore in wire, the wheel
   at mid-span in shoe. The sun stands low in the west-north-west, so a camera looking north along the Pacific
   footwalk has the golden sky and the glow on its left. GG_MAIN(): the cue times, shared by the four scenes. */
function GG_MAIN() {
  if (GG_MAIN.c) return GG_MAIN.c;
  const c = {
    hookEnd: beatOf('problem').t0 - 0.5,
    guide0: at('wire', 'built'), guide1: at('wire', 'air', 1, 't1'),
    run0: at('wire', 'a', 3) - 0.25, run1: at('wire', 'shore', 2, 't1') + 0.25,
    halfway0: at('shoe', 'getting') - 0.6,
  };
  /* the hook's wheel: rolling toward the north tower at about the real pace (2.5 m/s, a little faster for the eye) */
  c.hookX = (t) => ggWheelX(t, 531, 548, 0, c.hookEnd + 0.8);
  /* the first loop's trip: shore to shore in one long move (time compressed) */
  c.runX = (t) => ggWheelX(t, -GG.END, GG.END, c.run0, c.run1);
  c.halfX = (t) => ggWheelX(t, -40, -12, c.halfway0, beatOf('shoe').t1 + 0.6);
  GG_MAIN.c = c;
  return c;
}
function ggMainWorld() {
  const c = GG_MAIN();
  return ggWorld({
    key: 'gg-main', barge: true, golden: true, people: ['walt', 'gus', 'frank'],
    sun: [0.72, 0.13, -0.68],
    atmosphere: { zenith: [0.1, 0.15, 0.3], horizon: [1.45, 0.88, 0.46], sunColor: [13, 6.8, 2.7], clouds: 0.55, cloudScale: 1000 },
    wheels: (t) => {
      if (t < c.hookEnd + 0.6) return [{ x: c.hookX(t), side: -1, dir: 1, flags: true }];
      if (t > c.run0 - 0.6 && t < c.run1 + 1.5) return [{ x: c.runX(t), side: -1, dir: 1, from: -GG.END }];
      if (t > c.halfway0 - 0.6) return [{ x: c.halfX(t), side: -1, dir: 1, from: -GG.END }];
      return [];
    },
    cable: (t) => (t < c.hookEnd + 0.6 ? 1 : 0),
    runR: (t) => (t > c.run0 - 0.6 && t < c.run1 + 1.5 ? 0.32 : 0.045),           // the first loop's trip is seen from far off: its wire is drawn thick
    guide: (t) => (t < c.run1 ? tw(t, c.guide0, c.guide1, E.ioSine) * (1 - tw(t, c.run0 - 0.4, c.run0 + 0.4)) : 0),
  });
}

/* ============================================================ the strand shoe (studio-dark) ============================================================
   The far anchorage in close-up, in metres, floor at y = 0. The anchorage's concrete face is the plane x = GG_SHOE.wall
   (facing +x); the cable rises from the shoes toward +x at GG_SHOE.up. The hero shoe stands square to a camera on +z:
   a cast D-shaped block whose round end faces the concrete, a deep groove between two flanges, pinned between two
   eyebars that run back into the concrete. Two more shoes stand behind it (−z), one row higher behind those.
   The tram rope comes down from the upper right to a sheave on the anchorage; the wheel rolls down it to its stop
   (GG_SHOE.wheelX), the worker (GG_SHOE.worker) takes the bight of the loop off the wheel in both hands, carries it
   to the shoe and drops it round the groove, and the wheel climbs back up the rope, empty.

   ggShoePhase(t, c) → { arrive, reach, lift, drop, back } each 0..1, from cue times c (seconds):
       c.arrive  the wheel rolls down the rope into its stop (arrive … arrive + 0.9)
       c.reach   his arms go up to the wheel (reach … reach + 0.6)
       c.lift    the bight comes off the wheel into his hands, held at his chest (lift … lift + 0.7)
       c.drop    he carries it over and drops it on the shoe (drop … drop + 0.8); it then stays
       c.back    the wheel climbs back up the rope (back … back + 2.6); his arms come down
       c.anchored (optional) before this time the loop already lies on the shoe and the wheel is away (the wire beat)
   ggShoePose(ph) → the worker's pose; ggShoeFace(ph) → where he faces
   ggShoeWorld(o): o.key, o.phase(t) (default: nothing happens), o.film.
   ggShoeLoopOverlay(ctx, view): the part of the loop in front of the worker, drawn again over him (call after flatStage). */
const GG_SHOE = {
  shoe: [-0.42, 0.98, 0], R: 0.3, wall: -1.3, up: 0.48,                // pin position, groove radius, wall plane, the cable's rise (rad)
  rope0: [12, 7.0, 0.15], rope1: [-1.05, 2.55, 0.15], drop: 1.15,       // tram rope from its far end to the sheave; the wheel hangs drop below it
  wheelX: 0.2, wheelR: 0.46,
  /* in front of both: the wheel stops up to his right (screen), close enough that both hands reach the bight without
     straightening the arms; he then sidesteps to the shoe on his left so his hands reach its groove (spots in metres,
     feet facing in radians; ggShoeSpot) */
  worker: { name: 'frank', at: [0.12, 0.25], feet: 0.25, atShoe: [-0.06, 0.2], feetShoe: -0.8 },   // side-on to the shoe there, so his body never hides it
  pencil: [1.55, 0.1237, 1.25],                                            // the pencil and the loose wire on the platform (wire beat)
};
/* where the wheel's centre hangs when the carriage stands at x (on the rope) */
function ggShoeWheelC(x) {
  const ang = Math.atan2(GG_SHOE.rope0[1] - GG_SHOE.rope1[1], GG_SHOE.rope0[0] - GG_SHOE.rope1[0]);
  return [x + GG_SHOE.drop * Math.sin(ang), ggShoeRopeY(x) - GG_SHOE.drop * Math.cos(ang), GG_SHOE.rope0[2]];
}
/* which way the worker faces (world angle, 0 = toward the camera, + toward +x): up at the wheel (in front of him, to his
   left), square to us as he holds the bight at his chest, toward the shoe (to his right on screen) as he lays it on,
   then back toward us as the wheel goes */
/* where he stands at phase ph, and where each foot is planted (pose.plant): a sidestep from the wheel to the shoe as he
   carries the bight over, the foot on the shoe's side first, his hips following between the two steps */
function ggShoeSpot(ph) {
  const Wk = GG_SHOE.worker, k = ph.drop, seg = (a, b) => smooth(clamp((k - a) / (b - a)));
  const P = (e) => [lerp(Wk.at[0], Wk.atShoe[0], e), lerp(Wk.at[1], Wk.atShoe[1], e)];
  const foot = (a, b) => { const e = seg(a, b), r = clamp((k - a) / (b - a)); return { at: P(e), face: lerp(Wk.feet, Wk.feetShoe, e), lift: 0.06 * Math.sin(Math.PI * r) }; };
  return { at: P(seg(0.12, 0.88)), plant: { right: foot(0, 0.55), left: foot(0.42, 1) } };
}
function ggShoeFace(ph) {
  const back = ph.free || 0;
  return lerp(lerp(lerp(lerp(0.2, 0.55, ph.reach), 0.05, ph.lift), -0.95, ph.drop), -0.5, back);
}
/* his hands, world points: two grips on the bight's lower curve round the wheel's groove, at his chest, on the shoe's
   top as the loop drops round its groove. The bight follows his hands from the lift (ggShoeWorld). */
function ggShoeHands(ph) {
  const C = ggShoeWheelC(GG_SHOE.wheelX), r = GG_SHOE.wheelR + 0.05;
  const ang = Math.atan2(GG_SHOE.rope0[1] - GG_SHOE.rope1[1], GG_SHOE.rope0[0] - GG_SHOE.rope1[0]);
  const on = (a) => [C[0] + r * (Math.cos(a) * Math.cos(ang) - Math.sin(a) * Math.sin(ang)), C[1] + r * (Math.cos(a) * Math.sin(ang) + Math.sin(a) * Math.cos(ang)), C[2] + 0.1];
  const g = { l: on(Math.PI + 0.75), r: on(Math.PI + 1.15) };                // the bight's lower left, where it hangs off the wheel, within his reach
  const W = ggShoeSpot(ph).at, f = ggShoeFace(ph);
  const mid = [W[0] + 0.34 * Math.sin(f) + 0.16 * (1 - ph.drop), 1.12, W[1] + 0.34 * Math.cos(f)];   // held to his right of centre, so the bight comes down beside his face, not across it
  const chest = { l: [mid[0] - 0.15, mid[1] + 0.02, mid[2]], r: [mid[0] + 0.15, mid[1] - 0.02, mid[2]] };
  const S = GG_SHOE.shoe, shoe = { l: [S[0] - 0.1, S[1] + 0.35, S[2] + 0.1], r: [S[0] + 0.12, S[1] + 0.34, S[2] + 0.12] };   // both on the groove's top, at the front flange, within his reach from beside the shoe
  const L3 = (a, b, k) => [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)];
  const w = ph.reach * (1 - (ph.free || 0));
  const pt = (k) => L3(L3(g[k], chest[k], ph.lift), shoe[k], ph.drop);
  return { l: { to: pt('l'), w }, r: { to: pt('r'), w } };
}
/* the worker as the stage draws him at t: an idle clip for weight and breath, his arms from ggShoePose, his wrists taken
   to the bight by IK (ggShoeHands), so his hands really carry the loop */
function ggShoeWorker(fig, t, ph) {
  const sp = ggShoeSpot(ph), pose = Object.assign(ggShoePose(ph), { reach: ph.anchored ? null : ggShoeHands(ph), plant: sp.plant });
  return { fig, at: sp.at, face: ggShoeFace(ph), look: ggShoeFace(ph) - 0.15 * ph.drop * (1 - (ph.free || 0)), pose, t, still: false,
    act: { clip: 'Idle_Loop', time: t + 1.1, arms: 'pose', pin: 1 } };
}
function ggShoeRopeY(x) { const a = GG_SHOE.rope0, b = GG_SHOE.rope1; return lerp(b[1], a[1], (x - b[0]) / (a[0] - b[0])); }
function ggShoePhase(t, c) {
  if (c.anchored != null && t < c.anchored) return { arrive: 1, reach: 1, lift: 1, drop: 1, back: 1, free: 1, anchored: 1 };
  return {
    arrive: tw(t, c.arrive, c.arrive + 0.9, E.ioSine), reach: tw(t, c.reach, c.reach + 0.6, E.ioSine), lift: tw(t, c.lift, c.lift + 0.6, E.ioSine),
    drop: tw(t, c.drop, c.drop + 0.75, E.ioSine), back: tw(t, c.back, c.back + 2.6, E.ioSine),
    free: c.free != null ? tw(t, c.free, c.free + 0.55, E.ioSine) : tw(t, c.back, c.back + 0.4, E.ioSine),
  };
}
function ggShoePose(ph) {
  /* rest → reach up to the wheel → hold the bight at the chest → lower it onto the shoe (to his right) → let go, arms down */
  const k = (a, b, c, d, e) => lerp(lerp(lerp(lerp(a, b, ph.reach), c, ph.lift), d, ph.drop), e, ph.free || 0);
  const armL = { a: k(8, 120, 80, 70, 10), f: k(10, 70, 85, 80, 10), e: k(18, 30, 60, 40, 22), hand: ph.reach > 0.7 && ph.drop < 0.6 ? 'fist' : ph.drop >= 0.6 && (ph.free || 0) < 0.5 ? 'open' : undefined };
  const armR = { a: k(5, 125, 80, 70, 6), f: k(8, 70, 82, 78, 8), e: k(14, 30, 60, 40, 16), hand: ph.reach > 0.7 && ph.drop < 0.6 ? 'fist' : ph.drop >= 0.6 && (ph.free || 0) < 0.5 ? 'open' : undefined };
  return { shift: 0.012, tilt: 2, head: { pitch: k(-4, -22, -2, 12, -2) }, face: { smile: 0.3 }, arms: { l: armL, r: armR }, legs: { l: { x: -0.07 }, r: { x: 0.08, z: 0.04 } } };
}
function ggShoeLoopOverlay(ctx, v, ph) {
  const pts = GG_SHOE.loop; if (!v || !pts) return;
  const cp = v.camera.position, fwd = new T3.Vector3(); v.camera.getWorldDirection(fwd);
  const Wk = { at: ph ? ggShoeSpot(ph).at : GG_SHOE.worker.at }, dW = (Wk.at[0] - cp.x) * fwd.x + (1.2 - cp.y) * fwd.y + (Wk.at[1] - cp.z) * fwd.z;
  const tanF = Math.tan((v.camera.fov * Math.PI) / 360);
  ctx.save(); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  for (let i = 0; i < pts.length - 1; i++) {
    const a = pts[i], b = pts[i + 1];
    const d = (a[0] - cp.x) * fwd.x + (a[1] - cp.y) * fwd.y + (a[2] - cp.z) * fwd.z;
    /* only the stretch near him and in front of his body (the hands' grip): elsewhere the 3D wire is already seen */
    if (d > dW - 0.02 || Math.abs((a[0] + b[0]) / 2 - Wk.at[0]) > 0.6 || (a[1] + b[1]) / 2 < 0.6 || Math.max(a[1], b[1]) > 1.32) continue;   // never over his head or face
    const pa = v.project(a), pb = v.project(b), px = (0.034 * H) / (2 * d * tanF);
    ctx.strokeStyle = 'rgba(255,230,180,0.25)'; ctx.lineWidth = px * 2.4; ctx.beginPath(); ctx.moveTo(pa[0], pa[1]); ctx.lineTo(pb[0], pb[1]); ctx.stroke();
    ctx.strokeStyle = '#fff6e6'; ctx.lineWidth = Math.max(2, px); ctx.beginPath(); ctx.moveTo(pa[0], pa[1]); ctx.lineTo(pb[0], pb[1]); ctx.stroke();
  }
  ctx.restore();
}
let _GGS = {};
function ggShoeWorld(o = {}) {
  const key = o.key || 'shoe';
  if (_GGS[key]) return _GGS[key];
  const phaseAt = o.phase || (() => ({ arrive: 1, reach: 0, lift: 0, drop: 0, back: 0 }));
  _GGS[key] = world3d(async (T, w) => {
    const rig = await w.lightRig('studio-dark', {
      key: 3.8, rim: 9, fill: 0.1, keyDir: [3, 6, 6], rimDir: [-3, 4.5, -6], area: 4, glow: [0.3, 0.35, -1], glowSize: 0.45, glowColor: '#34404f',
      floor: '#0e1012', floorRoughness: 0.8, fogNear: 6, fogFar: 16, pool: { at: [0, 0, 0.3], radius: 2.4, height: 6, intensity: 45 },
    });
    rig.key.color.set('#ffd8ae'); rig.rim.color.set('#cfe0ff');
    await _ggLoadPeople([GG_SHOE.worker.name]);
    const fig = ggFig(GG_SHOE.worker.name);
    const concrete = w.surface({ color: '#7a756c', roughness: 0.92, glsl: { albedo: /* glsl */`
      float n = fbm4(P.zy * 1.3 + P.x), f = vnoise(P.zy * 14.0 + P.x * 3.0), b = fbm4(P.zy * 6.0);
      float lift = abs(fract(P.y / 0.6) - 0.5), board = abs(fract(P.z / 0.2) - 0.5);
      base *= 0.72 + 0.32 * n + 0.08 * f;
      base *= mix(0.86, 1.0, smoothstep(0.0, 0.03, lift)) * mix(0.95, 1.0, smoothstep(0.0, 0.05, board));     // pour lines and the board marks of the forms
      base = mix(base, base * vec3(0.7, 0.62, 0.52), smoothstep(0.55, 0.8, b) * smoothstep(2.0, 0.0, P.y) * 0.6); // rust and damp near the floor
      h = 0.004 * f - 0.003 * (1.0 - smoothstep(0.0, 0.03, lift));` } });
    /* the hero shoe in a warm grey cast steel, lighter than its neighbours so it reads as the one that matters */
    const castSteel = w.surface({ color: '#7d8084', roughness: 0.46, metalness: 0.7, glsl: { albedo: /* glsl */`
      float n = fbm4(L.xy * 18.0 + L.z * 11.0), p = voronoi(L.xy * 60.0 + L.z * 40.0).x;
      base *= 0.85 + 0.22 * n; rough = 0.42 + 0.16 * n; h = 0.0006 * p + 0.0004 * n;            // sand-cast skin` } });
    const oldSteel = w.surface({ color: '#4c4f52', roughness: 0.5, metalness: 0.6, glsl: { albedo: /* glsl */`base *= 0.8 + 0.25 * fbm4(L.xy * 18.0 + L.z * 11.0);` } });
    const eyeSteel = w.surface({ color: '#3a3d40', roughness: 0.48, metalness: 0.65, glsl: { albedo: /* glsl */`base *= 0.8 + 0.3 * fbm4(L.xz * 20.0 + L.y * 4.0); h = 0.0005 * vnoise(L.xz * 90.0);` } });
    const galv = w.surface({ color: '#c9cdd0', roughness: 0.32, metalness: 0.85, glsl: { albedo: /* glsl */`
      float a = atan(L.x, L.z) * 40.0, s = 0.5 + 0.5 * sin(a);
      base *= 0.85 + 0.15 * s + 0.08 * fbm4(L.xy * 30.0); rough = 0.3 + 0.1 * s;` } });
    const liveWire = w.surface({ color: '#f2f5f7', roughness: 0.2, metalness: 0.85, emissive: '#ffe9c4', emissiveIntensity: 1.6 });
    const timber = w.surface({ color: '#4a3726', roughness: 0.85, glsl: { albedo: /* glsl */`float g = fbm4(vec2(P.x * 1.2, P.z * 40.0)); base *= 0.7 + 0.45 * g; float seam = smoothstep(0.0, 0.02, abs(fract(P.z / 0.24) - 0.5) - 0.47); base *= 1.0 - 0.6 * seam; h = 0.001 * g;` } });
    const paint = w.surface({ color: '#2f3a42', roughness: 0.6, metalness: 0.3, glsl: { albedo: /* glsl */`base *= 0.8 + 0.3 * fbm4(L.xy * 12.0); base = mix(base, vec3(0.55, 0.56, 0.56), smoothstep(0.72, 0.9, fbm4(L.xy * 30.0 + 2.0)) * 0.6);` } });
    const parts = [];
    const add = (geo, mat, at, rot, parent) => { const m = _ggMesh(T, w, geo, mat, at, parent, { rot }); if (!parent) parts.push(m); return m; };
    /* the anchorage: a great block of concrete, its face stepped back above the shoes */
    const W0 = GG_SHOE.wall;
    add(new T.BoxGeometry(6, 2.5, 9), concrete, [W0 - 3, 1.25, -2]);
    add(new T.BoxGeometry(6, 4.4, 9), concrete, [W0 - 3.5, 4.7, -2]);
    add(new T.BoxGeometry(0.9, 0.3, 9), concrete, [W0 - 0.4, 2.65, -2]);
    /* the timber platform the crew work from */
    add(new T.BoxGeometry(4.6, 0.12, 4.0), timber, [0.7, 0.06, 0.2]);
    /* the shoes */
    const dShape = (r, ext) => { const s = new T.Shape(); s.moveTo(ext, r); s.lineTo(0, r); s.absarc(0, 0, r, Math.PI / 2, Math.PI * 1.5, false); s.lineTo(ext, -r); s.lineTo(ext, r); return s; };
    const shoeGeo = (r, ext, th) => { const g = new T.ExtrudeGeometry(dShape(r, ext), { depth: th, bevelEnabled: true, bevelThickness: 0.01, bevelSize: 0.01, bevelSegments: 2, curveSegments: 40 }); g.translate(0, 0, -th / 2); return g; };
    const up = GG_SHOE.up, R = GG_SHOE.R;
    const makeShoe = (P, hero, strandK) => {
      const g = new T.Group(); g.position.set(P[0], P[1], P[2]); g.rotation.z = up; w.scene.add(g);
      const m = hero ? castSteel : oldSteel;
      add(shoeGeo(R - 0.035, 0.26, 0.13), m, [0, 0, 0], null, g);                                   // the groove's floor
      for (const fz of [-0.085, 0.085]) add(shoeGeo(R + 0.05, 0.26, 0.04), m, [0, 0, fz], null, g);   // the flanges
      add(new T.CylinderGeometry(0.06, 0.06, 0.46, 24), eyeSteel, [0.1, 0, 0], [Math.PI / 2, 0, 0], g);       // the pin
      for (const fz of [-0.23, 0.23]) add(new T.CylinderGeometry(0.08, 0.08, 0.05, 6), eyeSteel, [0.1, 0, fz], [Math.PI / 2, 0, 0], g);  // the nuts
      for (const fz of [-0.17, 0.17]) {                                                           // the eyebars, back into the wall
        const len = (P[0] + 0.1 - W0) / Math.cos(up) + 0.5;
        add(new T.BoxGeometry(len, 0.1, 0.04), eyeSteel, [0.1 - len / 2, 0, fz], null, g);
        add(new T.CylinderGeometry(0.11, 0.11, 0.045, 32), eyeSteel, [0.1, 0, fz], [Math.PI / 2, 0, 0], g);
      }
      /* the wires already laid: a bundle in the groove and its two legs running off up the cable */
      if (strandK > 0) {
        const tr = 0.008 + 0.02 * strandK, rr = R - 0.035 + tr;
        add(new T.TorusGeometry(rr, tr, 12, 48, Math.PI), galv, [0, 0, 0], [0, 0, Math.PI / 2], g);
        const L = hero ? 8 : 1.6;
        for (const sy of [-1, 1]) add(new T.CylinderGeometry(tr, tr, L, 12, 1, true), galv, [L / 2, sy * rr, 0], [0, 0, Math.PI / 2], g);
      }
      return g;
    };
    makeShoe(GG_SHOE.shoe, true, 0.25);
    for (const [dz, dy, k] of [[-0.95, 0, 0.9], [-1.9, 0, 1]])
      makeShoe([GG_SHOE.shoe[0] - dy * 0.1, GG_SHOE.shoe[1] + dy, dz], false, k);
    /* the tram rope and its sheave block on the anchorage */
    const r0 = GG_SHOE.rope0, r1 = GG_SHOE.rope1;
    w.line([r0, r1], { radius: 0.022, glow: false, tension: 0 }).material = eyeSteel;
    add(new T.CylinderGeometry(0.22, 0.22, 0.12, 32), paint, [r1[0] - 0.1, r1[1] - 0.05, r1[2]], [Math.PI / 2, 0, 0]);
    add(new T.BoxGeometry(0.16, 1.4, 0.16), timber, [r1[0] - 0.25, r1[1] - 0.3, r1[2] - 0.2]);
    /* the pencil and a short loose length of the wire, side by side on the platform (for "as thick as a pencil") */
    { const P = GG_SHOE.pencil, pg = new T.Group(); pg.position.set(P[0], P[1], P[2]); pg.rotation.y = 0.35; w.scene.add(pg);
      const yellow = w.surface({ color: '#e3a92b', roughness: 0.55 }), wood = w.surface({ color: '#d9b48a', roughness: 0.8 }), lead = w.surface({ color: '#2a2a2c', roughness: 0.5 });
      const brass = w.surface({ color: '#b89a52', roughness: 0.4, metalness: 0.8 }), rub = w.surface({ color: '#d77a7a', roughness: 0.8 });
      const rp = 0.0037;                                                       // a pencil 7.4 mm across, 19 cm long; the wire beside it 4.9 mm
      add(new T.CylinderGeometry(rp, rp, 0.15, 6), yellow, [0, 0, 0.035], [0, 0, Math.PI / 2], pg);
      add(new T.CylinderGeometry(rp, 0.0012, 0.022, 12), wood, [-0.086, 0, 0.035], [0, 0, Math.PI / 2], pg);
      add(new T.CylinderGeometry(0.0012, 0.0003, 0.006, 8), lead, [-0.1, 0, 0.035], [0, 0, Math.PI / 2], pg);
      add(new T.CylinderGeometry(rp * 1.04, rp * 1.04, 0.012, 16), brass, [0.081, 0, 0.035], [0, 0, Math.PI / 2], pg);
      add(new T.CylinderGeometry(rp, rp, 0.012, 16), rub, [0.093, 0, 0.035], [0, 0, Math.PI / 2], pg);
      const wr = 0.00245;
      add(new T.CylinderGeometry(wr, wr, 0.5, 16), galv, [0.02, wr - rp, 0], [0, 0, Math.PI / 2], pg);
      add(new T.CircleGeometry(wr, 16), galv, [-0.23, wr - rp, 0], [0, -Math.PI / 2, 0], pg);
    }
    /* the wheel on its carriage */
    const car = new T.Group(); w.scene.add(car);
    const wheel = new T.Group(); wheel.position.y = -GG_SHOE.drop; car.add(wheel);
    const WR = GG_SHOE.wheelR;
    add(new T.TorusGeometry(WR - 0.02, 0.045, 14, 72), paint, [0, 0, 0], null, wheel);
    for (const fz of [-0.06, 0.06]) add(new T.TorusGeometry(WR + 0.02, 0.022, 10, 72), eyeSteel, [0, 0, fz], null, wheel);
    for (let k = 0; k < 6; k++) add(new T.BoxGeometry(0.05, WR * 2 - 0.08, 0.045), paint, [0, 0, 0], [0, 0, (k * Math.PI) / 6], wheel);
    add(new T.CylinderGeometry(0.1, 0.1, 0.22, 24), eyeSteel, [0, 0, 0], [Math.PI / 2, 0, 0], wheel);
    for (const dx of [-0.32, 0.32]) {
      add(new T.CylinderGeometry(0.13, 0.13, 0.1, 24), eyeSteel, [dx, 0.04, 0], [Math.PI / 2, 0, 0], car);
      for (const fz of [-0.13, 0.13]) add(new T.BoxGeometry(0.06, GG_SHOE.drop + 0.05, 0.04), paint, [dx * 0.45, -GG_SHOE.drop / 2, fz], [0, 0, -dx * 0.5], car);
    }
    add(new T.BoxGeometry(0.9, 0.1, 0.34), paint, [0, -0.06, 0], null, car);
    add(new T.CylinderGeometry(0.025, 0.025, 0.36, 8), eyeSteel, [0, -GG_SHOE.drop, 0], [Math.PI / 2, 0, 0], car);
    w.contact(parts, { size: [8, 8], at: [0, 0], height: 1.4, darkness: 1.3, blur: 2.5, opacity: 0.7 });
    /* the loop: two wires from far up the cable to a bight; rebuilt each frame (a few hundred vertices) */
    let loopMesh = null;
    const V3 = (a) => new T.Vector3(a[0], a[1], a[2]);
    const Wk = GG_SHOE.worker, S = V3(GG_SHOE.shoe);
    const ropeAng = Math.atan2(GG_SHOE.rope0[1] - GG_SHOE.rope1[1], GG_SHOE.rope0[0] - GG_SHOE.rope1[0]);
    const farRope = V3([GG_SHOE.rope0[0] - 1, ggShoeRopeY(GG_SHOE.rope0[0] - 1) - GG_SHOE.drop, GG_SHOE.rope0[2]]);
    const farCable = new T.Vector3(S.x + 12 * Math.cos(up), S.y + 12 * Math.sin(up), 0);
    return (t) => {
      const ph = phaseAt(t);
      /* the wheel: down the rope to its stop, then back up it */
      const top = GG_SHOE.rope0[0] - 1.2;
      const wx = ph.back > 0 ? lerp(GG_SHOE.wheelX, top, ph.back) : lerp(top - 3.5, GG_SHOE.wheelX, ph.arrive);
      car.position.set(wx, ggShoeRopeY(wx), GG_SHOE.rope0[2]); car.rotation.z = ropeAng;
      wheel.rotation.z = -wx / WR;
      car.updateMatrixWorld(true);
      const wc = new T.Vector3(); wheel.getWorldPosition(wc);
      /* the bight: round the wheel's groove, in his hands, round the shoe's groove */
      let C = wc.clone().add(new T.Vector3(0, 0, 0.06)), r = WR + 0.05, ang = ropeAng + Math.PI;   // in front of the rim, so it reads as hung on the wheel        // ang: the way the bight's legs leave it (toward where it came from)
      if (!ph.anchored && fig && (ph.lift > 0 || ph.drop > 0)) {
        const p = ggShoeWorker(fig, t, ph);                         // the same body the stage draws (clip, pose arms, feet on the floor), so the bight sits in his hands
        const hl = V3(flatPoint(fig, p, null, 'hand.l')), hr = V3(flatPoint(fig, p, null, 'hand.r'));
        const Hm = hl.clone().add(hr).multiplyScalar(0.5).add(new T.Vector3(0, -0.03, 0.04));
        C.lerp(Hm, ph.lift); r = lerp(r, 0.15, ph.lift);
      }
      C.lerp(S, ph.drop); r = lerp(r, R + 0.07, ph.drop);           // seated on the flanges' rim, so the wire reads square-on
      /* the legs run back up the rope while the loop is on the wheel or in his hands, up the cable once it is on the shoe */
      ang = lerp(ropeAng, up, ph.drop);
      const F = farRope.clone().lerp(farCable, ph.drop);
      if (ph.back > 0 && ph.drop >= 1) F.copy(farCable);
      const dirF = new T.Vector3(Math.cos(ang), Math.sin(ang), 0), nrm = new T.Vector3(-Math.sin(ang), Math.cos(ang), 0);
      const pts = [F.clone().addScaledVector(nrm, 0.04), C.clone().addScaledVector(nrm, r).addScaledVector(dirF, 0.9)];
      for (let i = 0; i <= 18; i++) { const a = Math.PI / 2 + (Math.PI * i) / 18; pts.push(C.clone().addScaledVector(dirF, Math.cos(a) * r).addScaledVector(nrm, Math.sin(a) * r)); }
      pts.push(C.clone().addScaledVector(nrm, -r).addScaledVector(dirF, 0.9), F.clone().addScaledVector(nrm, -0.04));
      if (loopMesh) { w.scene.remove(loopMesh); loopMesh.geometry.dispose(); }
      const curve = new T.CatmullRomCurve3(pts, false, 'centripetal');
      GG_SHOE.loop = curve.getPoints(160).map((q) => [q.x, q.y, q.z]);
      loopMesh = new T.Mesh(new T.TubeGeometry(curve, 200, 0.018, 8, false), liveWire);
      loopMesh.castShadow = true; w.scene.add(loopMesh);
    };
  }, { film: Object.assign({ samples: 12, aperture: 0.02, focus: 4.4, near: 0.02, far: 80, saturation: 1.06, contrast: 1.08 }, o.film || {}) });
  return _GGS[key];
}

/* the anchorage stage of the wire and shoe beats: one world whose loop already lies on the shoe through the wire beat
   (the wire anchored in concrete) and is hooked again in the shoe beat. → { c: cue times, world } */
function ggShoeMain() {
  if (ggShoeMain.r) return ggShoeMain.r;
  const t0 = beatOf('shoe').t0 - 0.5;
  const c = { anchored: t0 - 0.06,   // the loop already lies on the shoe until just before the shot opens, so its first frame is the start, not the end
    arrive: t0, reach: at('shoe', 'worker') - 0.4, lift: at('shoe', 'hooks') - 0.02, drop: at('shoe', 'onto') + 0.05, free: at('shoe', 'shoe') + 0.25, back: at('shoe', 'heads') };
  ggShoeMain.r = { c, world: ggShoeWorld({ key: 'shoe-main', phase: (t) => ggShoePhase(t, c) }) };
  return ggShoeMain.r;
}

/* ============================================================ the cable's cross-section (studio-dark) ============================================================
   The cable's cut end faces +z at z = 0, its axis along z at height GG_SEC.Y; the wires run back 2.2 m into the dark.
   27,572 wires (5 mm) in 61 strands of 452. progress p: 0 = loose wires, 0.5 = 61 hexagonal strands (bundled, a little
   gap between strands), 1 = one round cable 0.92 m across. Round it, a ring of six hydraulic jacks, one at each corner
   of the strands' hexagon, each ram ending in a curved shoe that fits the finished cable. o.jacks(t) → { arrive 0..1
   (the ring closes in from outside the frame), extend 0..1 (the rams push the shoes onto the bundle's corners), release
   (metres the shoes back off at the end) }; from p = 0.5 the shoes ride the corners in to the round cable.
   ggSectionWorld(o): o.key, o.progress(t), o.jacks(t), o.film.
   ggSectionProgress(t, c) and ggSectionJacks(t, c) build both from cues c = { bundled, strands, jacks, squeezed, round, end }
   (seconds): wires gather into strands from just before "bundled" to just after "strands" (~1.4 s); the ring arrives on
   "jacks", the shoes touch on "squeezed", the squeeze runs to "round" (~2.5 s), held round, the shoes back off before end. */
const GG_SEC = { Y: 1.95, RC: 0.46, DW: 0.005, DS: 0.108, SPREAD: 1.18, LEN: 2.2, NJ: 6, RB: 1.74 };
function ggSectionProgress(t, c) {
  return 0.5 * tw(t, c.bundled - 0.35, c.strands + 0.45, E.ioSine) + 0.5 * tw(t, c.squeezed + 0.15, c.round + 0.1, E.ioSine);
}
function ggSectionJacks(t, c) {
  return {
    arrive: tw(t, c.jacks - 0.75, c.jacks + 0.3, E.ioSine),
    extend: tw(t, c.jacks + 0.05, c.squeezed + 0.25, E.ioSine),
    release: c.end != null ? 0.05 * tw(t, c.end - 0.85, c.end - 0.05, E.ioSine) : 0,
  };
}
let _GGX = {};
function ggSectionWorld(o = {}) {
  const key = o.key || 'section';
  if (_GGX[key]) return _GGX[key];
  const progAt = o.progress || (() => 0.5), jacksAt = o.jacks || (() => ({ arrive: 1, extend: 1, release: 0 }));
  _GGX[key] = world3d(async (T, w) => {
    const Y = GG_SEC.Y, RC = GG_SEC.RC;
    const rig = await w.lightRig('studio-dark', {
      key: 1.6, rim: 7, fill: 0.04, keyDir: [-3, 4, 5], rimDir: [4, 3, -4], area: 3.5, glow: [0.0, 0.32, -1], glowSize: 0.3, glowColor: '#2a3646',
      floor: '#0b0d0f', floorRoughness: 0.75, fogNear: 7, fogFar: 16, pool: { at: [0, 0, -0.4], radius: 2.2, height: 7, intensity: 18 },
    });
    rig.key.color.set('#ffe9d2'); rig.rim.color.set('#cfe1ff');
    /* a soft spot on the cut end and the shoes, so the bundle is the brightest thing and the ring falls off into the dark */
    { const sp = new T.SpotLight(new T.Color('#fff1e2'), 260, 20, 0.16, 0.75, 2); sp.position.set(-1.6, Y + 2.6, 4.4); sp.target.position.set(0, Y, -0.1);
      sp.castShadow = true; sp.shadow.mapSize.set(2048, 2048); sp.shadow.bias = -0.0003; sp.shadow.radius = 4; w.scene.add(sp, sp.target); }
    /* the wire positions: strand layout (hex of hexes), round (the hexagon's outline pulled to a circle), loose */
    const hexS = ggHex61(), hexW = [];
    /* each strand's 452 wires: the hexagon of the hex lattice (hex distance first, then nearest), so strands are hexagons */
    { const pts = []; for (let i = -13; i <= 13; i++) for (let j = -13; j <= 13; j++) { const x = i + j * 0.5, y = j * Math.sqrt(3) / 2; const hx = Math.max(Math.abs(i), Math.abs(j), Math.abs(i + j)); pts.push([x, y, hx + 0.001 * Math.hypot(x, y)]); }
      pts.sort((a, b) => a[2] - b[2]); for (let k = 0; k < 452; k++) hexW.push([pts[k][0], pts[k][1]]); }
    const N = 61 * 452, DW = GG_SEC.DW, DS = GG_SEC.DS, SP = GG_SEC.SPREAD;
    const PT = new Float32Array(N * 2), PS = new Float32Array(N * 2), PR = new Float32Array(N * 2), PL = new Float32Array(N * 2);
    /* PT: strands packed tight (the cable's layout before compaction); PS: the same strands with a gap between them (as
       bundled); each strand turned so its hexagon's flats face its neighbours */
    for (let s = 0; s < 61; s++) for (let j = 0; j < 452; j++) {
      const i = s * 452 + j, a = Math.PI / 6;
      const wx = hexW[j][0] * Math.cos(a) - hexW[j][1] * Math.sin(a), wy = hexW[j][0] * Math.sin(a) + hexW[j][1] * Math.cos(a);
      PT[i * 2] = hexS[s][0] * DS + wx * DW * 1.02; PT[i * 2 + 1] = hexS[s][1] * DS + wy * DW * 1.02;
      PS[i * 2] = hexS[s][0] * DS * SP + wx * DW * 1.02; PS[i * 2 + 1] = hexS[s][1] * DS * SP + wy * DW * 1.02;
    }
    /* round: the packed strands' hexagonal outline pulled out to a circle (each wire moved along its radius by the factor
       that takes the outline at its angle to the cable's radius): the corners go in, the strands stay as compacted cells */
    { const NB = 360, rmax = new Float32Array(NB);
      for (let i = 0; i < N; i++) { const x = PT[i * 2], y = PT[i * 2 + 1], b = Math.floor(((Math.atan2(y, x) + Math.PI) / TAU) * NB) % NB; rmax[b] = Math.max(rmax[b], Math.hypot(x, y)); }
      const sm = rmax.map((m, b) => Math.max(m, 0.5 * (rmax[(b + 1) % NB] + rmax[(b + NB - 1) % NB]) - 0.004));
      for (let i = 0; i < N; i++) {
        const x = PT[i * 2], y = PT[i * 2 + 1], r = Math.hypot(x, y) || 1, b = Math.floor(((Math.atan2(y, x) + Math.PI) / TAU) * NB) % NB;
        const rr = r * (RC - DW * 0.5) / (sm[b] + DW * 0.5), k = Math.pow(r / sm[b], 1.5);
        /* only the outer rings are pulled hard; the middle keeps its shape */
        const r2 = lerp(r, rr, k);
        PR[i * 2] = (x / r) * r2; PR[i * 2 + 1] = (y / r) * r2;
      }
      for (let i = 0; i < N; i++) {
        const x = PT[i * 2], y = PT[i * 2 + 1];
        /* loose: spread out and jumbled, sagging a little under their own weight */
        const h1 = hash(i * 1.37 + 0.1), h2 = hash(i * 2.91 + 0.7), ang = h1 * TAU, jit = 0.05 * Math.sqrt(h2);
        PL[i * 2] = x * 1.3 + Math.cos(ang) * jit; PL[i * 2 + 1] = y * 1.24 + Math.sin(ang) * jit - 0.05 * (1 - (y / 0.6) ** 2);
      }
    }
    /* how far the bundled hexagon reaches along each jack's axis (the corners), so the shoes land on it */
    let rCorner = 0;
    for (let k = 0; k < GG_SEC.NJ; k++) {
      const a = (k * TAU) / GG_SEC.NJ, ux = Math.cos(a), uy = Math.sin(a); let m = 0;
      for (let i = 0; i < N; i++) { const x = PS[i * 2], y = PS[i * 2 + 1], along = x * ux + y * uy, off = Math.abs(-x * uy + y * ux); if (off < 0.06) m = Math.max(m, along); }
      rCorner += (m + DW * 0.5) / GG_SEC.NJ;
    }
    /* galvanized steel: the sawn ends bright and cool, the sides satin metal running back into the dark */
    const wireMat = w.surface({ color: '#b4babf', roughness: 0.45, metalness: 0.8, glsl: { albedo: /* glsl */`
      float cap = smoothstep(0.7, 0.9, N.z);
      float n = vnoise(P.xy * 900.0);
      vec3 side = base * (0.32 + 0.2 * vnoise(vec2(P.z * 6.0, P.x * 400.0 + P.y * 300.0)));
      vec3 face = vec3(0.7, 0.74, 0.78) * (0.78 + 0.22 * n);
      base = mix(side, face, cap);
      rough = mix(0.45, 0.34, cap); metal = mix(0.85, 0.55, cap);
      emit = face * cap * 0.012;` } });
    const geo = new T.CylinderGeometry(DW * 0.47, DW * 0.47, GG_SEC.LEN, 7, 1, false); geo.rotateX(Math.PI / 2); geo.translate(0, 0, -GG_SEC.LEN / 2);
    const wires = w.instances(geo, wireMat, N);
    wires.castShadow = false;
    { const c = new T.Color(); for (let s = 0; s < 61; s++) { const k = 0.8 + 0.2 * hash(s * 7.1); for (let j = 0; j < 452; j++) wires.setColorAt(s * 452 + j, c.setRGB(k, k, k * 1.01)); } wires.instanceColor.needsUpdate = true; }
    /* the jacks: a dark painted ring outside the frame's middle, six radial cylinders, chrome rams, curved steel shoes */
    const paint = w.surface({ color: '#1c2a37', roughness: 0.6, metalness: 0.3, glsl: { albedo: /* glsl */`base *= 0.82 + 0.25 * fbm4(L.xy * 8.0 + L.z * 5.0); base = mix(base, vec3(0.45, 0.45, 0.43), smoothstep(0.75, 0.92, fbm4(L.xy * 25.0)) * 0.45);` } });
    const chrome = w.surface({ color: '#a9aeb2', roughness: 0.3, metalness: 0.95 });
    const steel = w.surface({ color: '#5a5f63', roughness: 0.48, metalness: 0.7, glsl: { albedo: /* glsl */`base *= 0.85 + 0.2 * fbm4(L.xy * 30.0 + L.z * 11.0);` } });
    const shoeMat = w.surface({ color: '#7d8388', roughness: 0.42, metalness: 0.75, glsl: { albedo: /* glsl */`base *= 0.8 + 0.25 * fbm4(L.xy * 40.0 + L.z * 17.0); rough = 0.38 + 0.12 * vnoise(L.xz * 60.0);` } });
    const rigG = new T.Group(); rigG.position.set(0, Y, 0); w.scene.add(rigG);
    const ZJ = -0.18;
    _ggMesh(T, w, new T.TorusGeometry(GG_SEC.RB, 0.045, 16, 128), paint, [0, 0, ZJ], rigG);
    /* a pedestal under the ring, standing on a base plate on the floor */
    const ped = new T.Group(); w.scene.add(ped);
    const pedH = Y - GG_SEC.RB;
    _ggMesh(T, w, new T.BoxGeometry(0.34, pedH + 0.04, 0.4), paint, [0, pedH / 2, ZJ], ped);
    _ggMesh(T, w, new T.BoxGeometry(1.1, 0.07, 0.9), steel, [0, 0.035, ZJ], ped);
    w.contact(ped, { size: [2.2, 1.8], darkness: 1.1 });
    /* the shoe: an annular sector that fits the finished cable (inner radius RC), 52° wide, 0.3 m deep */
    const shoeGeo = (() => {
      const s = new T.Shape(), a0 = Math.PI / 2 - 0.45, a1 = Math.PI / 2 + 0.45, ri = RC + 0.002, ro = RC + 0.07;
      s.moveTo(Math.cos(a0) * ri, Math.sin(a0) * ri);
      s.absarc(0, 0, ri, a0, a1, false);
      s.lineTo(Math.cos(a1) * ro, Math.sin(a1) * ro);
      s.absarc(0, 0, ro, a1, a0, true);
      s.closePath();
      const g = new T.ExtrudeGeometry(s, { depth: 0.3, bevelEnabled: true, bevelThickness: 0.006, bevelSize: 0.006, bevelSegments: 2, curveSegments: 40 });
      g.translate(0, 0, -0.32);
      return g;
    })();
    const jacks = [];
    for (let k = 0; k < GG_SEC.NJ; k++) {
      const a = (k * TAU) / GG_SEC.NJ, g = new T.Group(); g.rotation.z = a - Math.PI / 2; rigG.add(g);
      /* in g's frame the jack points down −y toward the cable from above */
      _ggMesh(T, w, new T.CylinderGeometry(0.12, 0.12, 0.6, 40), paint, [0, 1.35, ZJ], g);
      _ggMesh(T, w, new T.CylinderGeometry(0.142, 0.142, 0.05, 40), steel, [0, 1.07, ZJ], g);
      _ggMesh(T, w, new T.CylinderGeometry(0.142, 0.142, 0.05, 40), steel, [0, 1.62, ZJ], g);
      _ggMesh(T, w, new T.BoxGeometry(0.3, 0.1, 0.34), steel, [0, GG_SEC.RB - 0.04, ZJ], g);
      /* the hydraulic line: a short dark hose off the cylinder's head */
      _ggMesh(T, w, new T.TorusGeometry(0.12, 0.018, 8, 24, Math.PI), steel, [0.12, 1.5, ZJ - 0.05], g, { rot: [0, Math.PI / 2, 0] });
      const ram = new T.Group(); g.add(ram);
      _ggMesh(T, w, new T.CylinderGeometry(0.045, 0.045, 0.6, 32), chrome, [0, RC + 0.47, ZJ], ram);
      _ggMesh(T, w, new T.BoxGeometry(0.3, 0.1, 0.32), steel, [0, RC + 0.12, ZJ], ram);
      _ggMesh(T, w, shoeGeo, shoeMat, [0, 0, 0], ram);
      jacks.push({ g, ram });
    }
    const M = new T.Matrix4(), Q = new T.Quaternion(), S = new T.Vector3(1, 1, 1), Pv = new T.Vector3();
    let lastP = -1;
    return (t) => {
      const p = clamp(progAt(t)), J = jacksAt(t) || {}, arrive = clamp(J.arrive == null ? 1 : J.arrive), extend = clamp(J.extend == null ? 1 : J.extend), release = J.release || 0;
      if (p !== lastP) {
        lastP = p;
        const a = clamp(p * 2), b = clamp(p * 2 - 1), eb = b * b * (3 - 2 * b);
        for (let i = 0; i < N; i++) {
          const s = Math.floor(i / 452), st = clamp(a * 1.25 - 0.25 * hash(s * 3.3));
          const e = st * st * (3 - 2 * st);
          let x = lerp(PL[i * 2], PS[i * 2], e), y = lerp(PL[i * 2 + 1], PS[i * 2 + 1], e);
          x = lerp(x, PR[i * 2], eb); y = lerp(y, PR[i * 2 + 1], eb);
          /* loose wires' ends are ragged: they stand at slightly different depths */
          const z = (1 - e) * -0.04 * hash(i * 5.3);
          Pv.set(x, Y + y, z); M.compose(Pv, Q, S); wires.setMatrixAt(i, M);
        }
        wires.instanceMatrix.needsUpdate = true;
      }
      /* the shoes: on the bundle's corners, riding them in to the round cable; rams back 0.18 m before they extend;
         the whole ring closes in from 1.7x its size as it arrives */
      const b = clamp(p * 2 - 1), eb = b * b * (3 - 2 * b);
      const rIn = lerp(rCorner, RC + 0.001, eb) + (1 - extend) * 0.18 + release;
      for (const Jk of jacks) Jk.ram.position.y = rIn - RC;
      const sc = lerp(1.75, 1, arrive);
      rigG.scale.set(sc, sc, 1);
      rigG.visible = arrive > 0.001;
    };
  }, { film: Object.assign({ samples: 12, aperture: 0.02, focus: 4.6, near: 0.05, far: 60, saturation: 1.05, contrast: 1.1 }, o.film || {}) });
  return _GGX[key];
}

/* ============================================================ the Earth (space) ============================================================
   ggEarthWorld(o): a procedural Earth of radius 1 in space: a warm-white sun as key, a cool rim from behind, noise
   continents (seeded so the San Francisco coast sits at GG_EARTH.SF) and oceans with a sun glint, deserts, ice caps,
   swirled clouds, night-side city lights, an atmosphere glow at the limb and a field of stars. A bright galvanized wire
   leaves the San Francisco coast and wraps the globe in a slowly descending spiral, each turn a few degrees below the
   last, so three turns read as three bands. Everything on the globe turns with it.
   o.key, o.wire(t) → turns drawn (0 .. GG_EARTH.TURNS), o.spin(t) → the Earth's turn about its axis (radians),
   o.sun ([x, y, z] toward the sun), o.film.
   ggEarthWire(s, spin) → [x, y, z] in the world of the wire after s turns (radius 1.013), for cameras and overlays;
   ggEarthAt(p, spin) → a point of the globe's own frame in the world. */
const GG_EARTH = { TURNS: 3.2, R: 1.013, DROP: 0.075 };
(function () {
  const ll = (lat, lon) => { const a = (lat * Math.PI) / 180, b = (lon * Math.PI) / 180; return [Math.cos(a) * Math.cos(b), Math.sin(a), -Math.cos(a) * Math.sin(b)]; };
  GG_EARTH.ll = ll;
  GG_EARTH.SF = ll(37.8, -122.4);
  /* the wrap: a great circle through San Francisco heading east, its axis the pole tipped to be square to SF */
  const u = GG_EARTH.SF, pole = [0, 1, 0], d = u[1];
  let a = [pole[0] - d * u[0], pole[1] - d * u[1], pole[2] - d * u[2]]; const la = Math.hypot(...a); a = a.map((x) => x / la);
  let v = [a[1] * u[2] - a[2] * u[1], a[2] * u[0] - a[0] * u[2], a[0] * u[1] - a[1] * u[0]];
  const lon = (-122.4 * Math.PI) / 180, east = [-Math.sin(lon), 0, -Math.cos(lon)];
  if (v[0] * east[0] + v[1] * east[1] + v[2] * east[2] < 0) v = v.map((x) => -x);
  GG_EARTH.U = u; GG_EARTH.V = v; GG_EARTH.A = a;
})();
function ggEarthAt(p, spin = 0) { const c = Math.cos(spin), s = Math.sin(spin); return [c * p[0] + s * p[2], p[1], -s * p[0] + c * p[2]]; }
function _ggEarthWireLocal(s, r = GG_EARTH.R) {
  const th = TAU * s, ph = -GG_EARTH.DROP * s, U = GG_EARTH.U, V = GG_EARTH.V, A = GG_EARTH.A;
  const cp = Math.cos(ph), sp = Math.sin(ph), ct = Math.cos(th), st = Math.sin(th);
  return [0, 1, 2].map((k) => r * (cp * (ct * U[k] + st * V[k]) + sp * A[k]));
}
function ggEarthWire(s, spin = 0) { return ggEarthAt(_ggEarthWireLocal(s), spin); }
let _GGE = {};
function ggEarthWorld(o = {}) {
  const key = o.key || 'earth';
  if (_GGE[key]) return _GGE[key];
  const wireAt = o.wire || (() => GG_EARTH.TURNS), spinAt = o.spin || (() => 0);
  _GGE[key] = world3d(async (T, w) => {
    const sunD = new T.Vector3(...(o.sun || [-0.55, 0.35, 0.75])).normalize();
    w.background('#000000');
    /* space: a deep blue-black field with stars of different sizes and colours and a faint band of the galaxy */
    const stars = new T.ShaderMaterial({
      side: T.BackSide, depthWrite: false, depthTest: false, fog: false,
      vertexShader: 'varying vec3 vDir; void main(){ vDir = normalize((modelMatrix * vec4(position, 0.0)).xyz); vec4 p = projectionMatrix * modelViewMatrix * vec4(position, 1.0); gl_Position = p.xyww; }',
      fragmentShader: /* glsl */`precision highp float; varying vec3 vDir;
        float h13(vec3 p){ p = fract(p * 0.1031); p += dot(p, p.zyx + 31.32); return fract((p.x + p.y) * p.z); }
        float vn3(vec3 p){ vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
          return mix(mix(mix(h13(i), h13(i + vec3(1,0,0)), f.x), mix(h13(i + vec3(0,1,0)), h13(i + vec3(1,1,0)), f.x), f.y),
                     mix(mix(h13(i + vec3(0,0,1)), h13(i + vec3(1,0,1)), f.x), mix(h13(i + vec3(0,1,1)), h13(i + vec3(1,1,1)), f.x), f.y), f.z); }
        vec3 starLayer(vec3 d, float sc, float th, float gain){
          vec3 sp = d * sc, cell = floor(sp); float hv = h13(cell);
          if (hv < th) return vec3(0.0);
          vec3 c = cell + 0.5 + (vec3(h13(cell + 1.3), h13(cell + 2.7), h13(cell + 5.1)) - 0.5) * 0.7;
          float r = length(sp - c), k = (hv - th) / (1.0 - th);
          vec3 tint = mix(vec3(1.0, 0.82, 0.62), vec3(0.72, 0.84, 1.0), h13(cell + 7.7));
          return tint * gain * (0.25 + 2.5 * k * k) * exp(-r * r * 26.0);
        }
        void main(){
          vec3 d = normalize(vDir);
          float band = exp(-pow(dot(d, normalize(vec3(0.3, 0.85, -0.42))) / 0.22, 2.0));
          float dust = vn3(d * 6.0) * 0.6 + vn3(d * 17.0) * 0.4;
          vec3 col = vec3(0.0016, 0.0022, 0.0045) + vec3(0.012, 0.012, 0.018) * band * dust;
          col += starLayer(d, 260.0, 0.985, 1.6) + starLayer(d, 520.0, 0.975, 0.7) * (0.5 + band) + starLayer(d, 90.0, 0.994, 4.0);
          gl_FragColor = vec4(col, 1.0);
        }`,
    });
    const dome = new T.Mesh(new T.SphereGeometry(1, 64, 32), stars);
    dome.scale.setScalar(500); dome.renderOrder = -1000; dome.frustumCulled = false;
    dome.onBeforeRender = (r, s, cam) => { dome.position.copy(cam.position); dome.updateMatrixWorld(); };
    w.scene.add(dome);
    /* light: the sun as a warm-white key, a cool rim from behind for the limb, a whisper of fill */
    const sp = sunD.clone().multiplyScalar(40);
    w.sun({ dir: [sp.x, sp.y, sp.z], intensity: 3.4, color: '#fff2e0', shadow: false });
    w.sun({ dir: [-sp.x * 0.6 + 10, sp.y * 0.3 + 8, -sp.z - 30], intensity: 0.5, color: '#9fc0ff', shadow: false });
    w.ambient('#4a5f86', 0.035);
    const globe = new T.Group(); w.scene.add(globe);
    /* the continents: noise, with broad lumps where the real land masses are, so the coast at San Francisco has the
       Americas behind it and the ocean before it */
    const C = [[40, -96, 0.62, 0.62], [-14, -60, 0.5, 0.5], [8, 20, 0.62, 0.55], [50, 18, 0.42, 0.4], [48, 88, 0.8, 0.62], [-25, 134, 0.4, 0.42], [72, -42, 0.3, 0.3], [62, -110, 0.5, 0.42]];
    const cont = C.map(([la, lo, wd, amp]) => { const p = GG_EARTH.ll(la, lo); return `c += ${amp.toFixed(3)} * exp(-pow(acos(clamp(dot(Ln, vec3(${p.map((x) => x.toFixed(5)).join(', ')})), -1.0, 1.0)) / ${wd.toFixed(3)}, 2.0));`; }).join('\n      ');
    const sfp = GG_EARTH.SF;
    const earthMat = w.surface({ color: '#ffffff', roughness: 0.6, uniforms: { uSun: { value: sunD.clone() }, uSpin: { value: 0 } }, glsl: { albedo: /* glsl */`
      vec3 Ln = normalize(L);
      float c = 0.0;
      ${cont}
      /* the San Francisco coast: land a little east of it, sea a little west */
      vec3 sf = vec3(${sfp.map((x) => x.toFixed(5)).join(', ')});
      float dsf = acos(clamp(dot(Ln, sf), -1.0, 1.0));
      vec3 sfE = normalize(cross(vec3(0.0, 1.0, 0.0), sf));
      c += 0.5 * exp(-pow(dsf / 0.09, 2.0)) * clamp(-dot(Ln - sf, sfE) * 25.0, -1.0, 1.0);
      float m = c + (fbm3(Ln * 2.3 + 7.0) - 0.5) * 1.0 + 0.12 * (fbm3(Ln * 9.0 + 3.0) - 0.5);
      float land = smoothstep(0.34, 0.37, m);
      float lat = abs(Ln.y);
      vec3 deep = vec3(0.002, 0.012, 0.045), shelf = vec3(0.006, 0.05, 0.095);
      vec3 ocean = mix(deep, shelf, smoothstep(0.18, 0.34, m));
      float dry = smoothstep(0.48, 0.66, fbm3(Ln * 3.2 + 2.0)) * (1.0 - smoothstep(0.3, 0.55, lat));
      vec3 lc = mix(vec3(0.04, 0.09, 0.025), vec3(0.34, 0.25, 0.13), dry);
      lc = mix(lc, vec3(0.19, 0.18, 0.15), smoothstep(0.55, 0.75, lat));
      lc *= 0.75 + 0.5 * fbm3(Ln * 16.0);
      base = mix(ocean, lc, land);
      float ice = smoothstep(0.93, 0.96, lat + 0.05 * (fbm3(Ln * 7.0) - 0.5));
      base = mix(base, vec3(0.82, 0.86, 0.9), ice);
      vec3 q = Ln * 2.6 + 0.9 * vec3(fbm3(Ln * 2.0), fbm3(Ln * 2.0 + 5.2), fbm3(Ln * 2.0 + 9.4));
      float cloud = smoothstep(0.56, 0.8, fbm3(q * 2.6) * 0.7 + fbm3(q * 7.0) * 0.3 + 0.08) * (0.55 + 0.45 * smoothstep(0.1, 0.4, abs(Ln.y - 0.05)));
      cloud *= smoothstep(0.12, 0.4, dsf);                                   // a clear evening over the Golden Gate
      base = mix(base, vec3(0.86, 0.88, 0.92), cloud);
      rough = mix(mix(0.32, 0.88, land), 0.95, max(cloud, ice));
      metal = 0.0;
      float night = smoothstep(0.02, -0.22, dot(N, uSun));
      float city = land * (1.0 - ice) * smoothstep(0.7, 0.86, vnoise3(Ln * 110.0)) * smoothstep(0.42, 0.62, fbm3(Ln * 6.0 + 1.0));
      emit = vec3(1.0, 0.6, 0.28) * city * 0.35 * night * (1.0 - cloud);` } });
    const earth = new T.Mesh(new T.SphereGeometry(1, 160, 120), earthMat); globe.add(earth);
    /* the atmosphere: a thin lit shell (blue at the limb, warm along the terminator) and a halo beyond the limb */
    const atmoU = { uSun: { value: sunD.clone() } };
    const atmo = (side, glsl) => new T.ShaderMaterial({ uniforms: atmoU, side, transparent: true, depthWrite: false, blending: T.AdditiveBlending, fog: false,
      vertexShader: 'varying vec3 vN; varying vec3 vP; void main(){ vN = normalize(mat3(modelMatrix) * normal); vec4 wp = modelMatrix * vec4(position, 1.0); vP = wp.xyz; gl_Position = projectionMatrix * viewMatrix * wp; }',
      fragmentShader: `precision highp float; uniform vec3 uSun; varying vec3 vN; varying vec3 vP;
        void main(){ vec3 V = normalize(cameraPosition - vP); vec3 Nn = normalize(vN); float mu = dot(Nn, uSun);
          float lit = smoothstep(-0.3, 0.45, mu), dusk = exp(-pow(mu / 0.18, 2.0));
          vec3 sky = vec3(0.28, 0.52, 1.0), warm = vec3(1.0, 0.5, 0.22);
          ${glsl} }` });
    const shell = new T.Mesh(new T.SphereGeometry(1.022, 128, 96), atmo(T.FrontSide, `
          float f = 1.0 - max(dot(Nn, V), 0.0);
          vec3 c = (sky * (0.012 + 1.3 * pow(f, 3.6)) * lit + warm * dusk * pow(f, 2.5) * 0.3) * 0.9;
          gl_FragColor = vec4(c, 1.0);`));
    const halo = new T.Mesh(new T.SphereGeometry(1.09, 128, 96), atmo(T.BackSide, `
          float k = clamp(-dot(Nn, V) / 0.41, 0.0, 1.0);
          vec3 c = (sky * lit + warm * dusk * 0.4) * pow(k, 4.0) * 0.9;
          gl_FragColor = vec4(c, 1.0);`));
    globe.add(shell); globe.add(halo);
    shell.renderOrder = 2; halo.renderOrder = 1;
    /* the wire: a bright galvanized thread a few kilometres above the ground, drawn as it is laid, and a spark at its head */
    const NP = 900, pts = [];
    for (let i = 0; i <= NP; i++) pts.push(_ggEarthWireLocal((GG_EARTH.TURNS * i) / NP));
    const wire = w.line(pts, { color: '#ffffff', radius: 0.0042, glow: 3.2, segments: 2400, tension: 0.5 });
    globe.add(wire);
    const head = w.ball(0.011, '#ffffff', { glow: 7 }); globe.add(head);
    return (t) => {
      const s = clamp(wireAt(t), 0, GG_EARTH.TURNS), spin = spinAt(t);
      globe.rotation.y = spin;
      earthMat.uniforms.uSpin.value = spin;
      /* the material's N is the world normal, the sun is fixed in the world: nothing else to update */
      wire.draw(s / GG_EARTH.TURNS);
      const hp = _ggEarthWireLocal(s);
      head.position.set(hp[0], hp[1], hp[2]);
      head.visible = s > 0.0005 && s < GG_EARTH.TURNS - 0.001;
    };
  }, { film: Object.assign({ samples: 12, aperture: 0, focus: 5, near: 0.01, far: 2000, saturation: 1.08, contrast: 1.08, bloom: 0.16, threshold: 1.2, vignette: 0.34 }, o.film || {}) });
  return _GGE[key];
}

/* THE HOOK'S CREW AND FIRST CAMERA, shared by hook (s01) and loop (s08): the loop ends on exactly the hook's first
   frame, so both read them from here. ggHookCrew(t) → the three people at hook time t (t < 0 for the loop's run-up);
   ggHookCamA(t) → the hook's first camera.
   The crew move as people do (motion-captured clips): chatting while the wheel rolls off, then on "last" Frank throws
   his arms up, Walt claps and Gus, who has been waving it on its way, joins in. Each lands on its own beat so the
   three never move as one. Placed so all three faces read from the camera, none hiding another. */
function ggHookCrew(t) {
  /* the three cheer the last wire in, each their own way and a beat apart, so they never move as one. Bodies play
     capture that stands in place (bvh_scan: feet still, little turning), so weight and bounce are real and no feet
     slide; the cheering arms are keyed (rigArmKeys), because capture's raised hands stop at the toon head's ears. */
  const num = at('hook', '27,572'), back = num + 2.2;
  const CREW = [['frank', 530.1, -0.95, -2.5], ['walt', 532.5, -1.5, -1.95], ['gus', 530.85, -1.2, -2.3]];   // all three on the near side of the wheel's line, so the passing wheel never meets a head
  const R = { a: 6, e: 12 };
  /* Frank: fists drawn in, then both thrown up (overshoot, settle), pumped once more, held, lowered */
  /* the fists go up in a V, out from the shoulders and a little forward, so they stay clear of the big toon head */
  const F = (a, e, f = 18) => ({ a, e, f, hand: 'fist' });
  /* Frank stands nearest the camera, so his cheer stays low and close: both fists pulled down beside his chest, elbows in ("yes!"),
     pumped twice, so his arms never cover the two behind him */
  const pump = (d, s) => [[-0.5, R], [-0.12, F(28, 96, 4)], [0.08, F(18 * s, 132, 4)], [0.28, F(42, 105, 12)],
    [0.48, F(16 * s, 134, 4)], [0.7, F(36, 112, 10)], [1.7, F(26, 124, 6)], [2.35, R]].map(([k, v]) => [num + d + k, v]);
  const fl = pump(0.0, 1.15), fr = pump(0.07, 1);
  /* Walt (blue shirt): one fist punched up a beat late, the other hand by his side */
  const wr = [[-0.2, R], [0.14, F(30, 100, 26)], [0.36, F(130, 6, 12)], [0.52, F(124, 16, 12)],      // a fist punched up and out beside his head, not over it
    [0.85, F(108, 50, 14)], [1.1, F(130, 10, 12)], [1.8, F(124, 22, 12)], [2.4, R]].map(([k, v]) => [num + k, v]);
  /* Gus: one open hand up and waving side to side (a hand-tuned wave: capture waves step and turn), the other at rest */
  const O = (a, e, f = 14) => ({ a, e, f, hand: 'open' });
  const gw = [[-0.4, R], [-0.05, O(60, 70, 24)], [0.2, O(138, 40)]];
  for (let i = 0; i < 8; i++) gw.push([0.42 + i * 0.2, i % 2 ? O(140, 40, 8) : O(150, 22, 18)]);
  gw.push([2.1, O(132, 44)], [2.6, R]);
  const gr = gw.map(([k, v]) => [num + 0.1 + k, v]);
  const AR = { frank: (t) => ({ l: rigArmKeys(fl, t), r: rigArmKeys(fr, t) }), walt: (t) => ({ l: rigArmKeys(wr, t), r: { a: 14, e: 34, hand: 'fist' } }),
    gus: (t) => ({ l: { a: 10, e: 20 }, r: rigArmKeys(gr, t) }) };
  const ACT = {
    frank: (t) => rigActMix({ clip: 'Idle_Talking_Loop', time: t + 0.4 }, { clip: 'cmu_very_happy', time: t - num + 3.25, pin: 1, arms: 'pose' }, t, num - 0.6, 0.4),
    walt: (t) => rigActMix({ clip: 'Idle_Loop', time: t + 1.3 }, { clip: 'cmu_very_happy', time: t - num + 0.9, pin: 1, arms: 'pose' }, t, num - 0.2, 0.5),   // feet planted (laughing2 steps)
    gus: (t) => t < back + 0.3 ? rigActMix({ clip: 'Idle_Loop', time: t + 2.6 }, { clip: 'cmu_happy', time: t - num + 4.6, pin: 1, arms: 'pose' }, t, num - 0.3, 0.4)   // 80_43 from 4.3 s: feet planted (141_16 steps)
      : rigActMix({ clip: 'cmu_happy', time: t - num + 4.6, pin: 1, arms: 'pose' }, { clip: 'Idle_Loop', time: t + 2.6 }, t, back + 0.3, 0.6) };
  return CREW.map(([n, x, dz, faceA]) => { const f = ggFloor(x, -1, dz);
    const arms = AR[n] ? AR[n](t) : null;
    /* the cheer is on their faces too: a grin that opens wide with the shout, each a beat apart */
    const d = { frank: 0, walt: 0.2, gus: 0.1 }[n], g = tw(t, num - 0.3 + d, num + d, E.ioSine) * (1 - tw(t, num + 1.9 + d, num + 2.4 + d, E.ioSine));
    const face = { smile: 0.45 + 0.55 * g, open: 0.75 * g * (0.85 + 0.15 * Math.sin((t - num) * 9 + d * 7)) };
    return { fig: ggFig(n), at: [f[0], f[2]], y: f[1], face: faceA, t, still: false, act: ACT[n](t), pose: Object.assign(arms ? { arms } : {}, { face, plant: true }) }; });   // feet held on the deck: the cheer clips are pinned in place, and pinned capture skates
}
function ggHookCamA(t) {
  const k = tw(t, 0, at('hook', 'wires'), E.ioSine), x = lerp(527.0, 527.7, k);
  const f = ggFloor(x, -1);
  return { from: [x, f[1] + lerp(1.75, 1.65, k), -GG.CZ - lerp(2.6, 2.4, k)], to: [x + 5, f[1] + lerp(2.4, 2.55, k), -GG.CZ - lerp(0.5, 0.4, k)], fov: 54 };
}
