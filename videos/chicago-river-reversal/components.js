'use strict';
/* components.js — the worlds of “Chicago Made Its River Run Backwards”, built in code.

   chicagoWorld()  a matte relief model of Chicago in 1900 and the country south-west of it:
                   Lake Michigan, the lakeside plain and the city's blocks, the Chicago River (main
                   stem, North and South Branches), the low ridge west of the city, the Des Plaines,
                   and — once it is dug — the 28-mile canal to Lockport, then the Illinois River and
                   the Mississippi down to St. Louis (compressed: a schematic, not to scale). The hero
                   is the river's water: chevrons that run into the lake, stop and run back.
   sectionWorld()  the same ground cut open along the canal's line, lake on the right, the ridge in
                   the middle, the Des Plaines valley on the left: the dashed lake-level line carried
                   inland, the canal dug down below it, and the water running in and downhill.

   Units: about a mile per unit across the city; heights are exaggerated (said on screen).
   Every pose is a pure function of t (the narration's clock).                                    */

const CH = {
  SKY: '#E9EFEA', LAKE: '#3E88A3', LAKE_DEEP: '#357A93', LAND: '#CDBE93', RIDGE: '#93A56E', VALLEY: '#B3B784',
  WATER: '#3F86A2', SEWAGE: '#7D6B3E', BLOCK: '#EEE8DA', ROOF: '#DCD3C0', SOIL: '#76583B', CLAY: '#C9A46E',
  ROCK: '#8D8F8C', CRIB: '#B9A688', LAND_Y: 0.12,
};

/* ---- the rivers, as polylines in plan (x east, z south) ---- */
const RIV = {
  main:  [[0.35, 0.0], [-0.6, 0.02], [-1.6, 0.0]],                                     // mouth → Wolf Point
  north: [[-1.6, 0.0], [-1.75, -1.5], [-2.0, -3.2], [-2.3, -5.0], [-2.7, -7.5]],
  south: [[-1.6, 0.0], [-1.7, 1.2], [-2.1, 2.6], [-3.0, 3.8], [-4.4, 4.6]],              // Wolf Point → Bridgeport
  mud:   [[-4.4, 4.6], [-5.6, 5.2], [-6.6, 5.6]],                                         // the old marshy head (before)
  canal: [[-4.4, 4.6], [-8.0, 6.6], [-12.0, 9.0], [-17.0, 12.6], [-22.0, 16.4]],          // Bridgeport → Lockport (28 mi)
  desp:  [[-12.6, -12], [-13.2, -4], [-13.0, 3], [-14.5, 9.5], [-18.5, 13.4], [-22.0, 16.4], [-26.0, 20.0]],
  illinois: [[-26.0, 20.0], [-34, 26], [-46, 33], [-60, 40], [-72, 52], [-80, 70], [-84, 88]],
  missi: [[-104, -40], [-98, -5], [-94, 30], [-90, 62], [-86, 86], [-84, 88], [-82, 100], [-80, 112], [-82, 130]],
};
const STL = [-80.6, 0, 107];          // the pin's ball is at y 8.5          // St. Louis
const CRIB = [2.0, 0, -0.35];         // the two-mile crib
const PUMP = [0.05, 0, -0.4];         // its shore end
const shoreX = (z) => 0.18 * Math.sin(z * 0.9) + 0.6 * Math.max(0, z - 7) ** 2;
/* the low moraine west of the city, with the gap the Chicago Portage (and then the canal) passes through */
const ridgeH = (x, z) => 0.15 * Math.exp(-(((x + 9.4) / 1.0) ** 2)) * (0.85 + 0.15 * Math.sin(z * 0.4)) * (1 - 0.92 * Math.exp(-((polyDist(x, z, RIV.canal) / 0.9) ** 2)));

/* distance from a point to a polyline, and the path helpers */
function _segDist(px, pz, a, b) {
  const dx = b[0] - a[0], dz = b[1] - a[1], L = dx * dx + dz * dz;
  const u = L ? clamp(((px - a[0]) * dx + (pz - a[1]) * dz) / L) : 0;
  return Math.hypot(px - (a[0] + u * dx), pz - (a[1] + u * dz));
}
function polyDist(px, pz, pl) { let d = 1e9; for (let i = 1; i < pl.length; i++) d = Math.min(d, _segDist(px, pz, pl[i - 1], pl[i])); return d; }
function pathOf(pl) {                                  // arc-length parametrised polyline
  const cum = [0];
  for (let i = 1; i < pl.length; i++) cum.push(cum[i - 1] + Math.hypot(pl[i][0] - pl[i - 1][0], pl[i][1] - pl[i - 1][1]));
  const L = cum[cum.length - 1];
  return { L, at(s) {
    s = clamp(s, 0, L); let i = 1; while (i < cum.length - 1 && cum[i] < s) i++;
    const u = (s - cum[i - 1]) / Math.max(1e-6, cum[i] - cum[i - 1]), a = pl[i - 1], b = pl[i];
    return { x: lerp(a[0], b[0], u), z: lerp(a[1], b[1], u), ang: Math.atan2(b[1] - a[1], b[0] - a[0]) };
  } };
}

/* ---- the story's clock: which way the river runs, how far the canal is dug ---- */
let _CC = null;
function chiCues() {
  if (_CC) return _CC;
  const c = {
    backwards: at('hook', 'backwards'), sewer: beatOf('sewer').t0 - 0.5, sewage: at('sewer', "city's"), miles: at('sewer', 'miles'),
    typhoid: at('typhoid', 'typhoid'), ridge: beatOf('ridge').t0 - 0.5, rain: at('ridge', 'one'), other: at('ridge', 'other'),
    cut: beatOf('cut').t0 - 0.5, dug: at('cut', 'dug'), below: at('cut', 'below'), high: at('cut', 'high'), downhill: at('cut', 'downhill'),
    dam: beatOf('dam').t0 - 0.5, turned: at('dam', 'turned'), missouri: beatOf('missouri').t0 - 0.5, sued: at('missouri', 'sued'),
    tons: at('missouri', 'fifteen'), court: at('missouri', 'supreme'), out: at('missouri', 'out'), today: beatOf('today').t0 - 0.5,
    years: at('today', 'hundred'),
  };
  /* +1: the river runs east into the lake; −1: out of the lake, west down the canal */
  const dir = (t) => {
    if (t < c.sewer) return 1 - 2 * tw(t, c.backwards - 0.2, c.backwards + 1.0);
    if (t < c.dam) return 1;
    return 1 - 2 * tw(t, c.turned - 0.3, c.turned + 1.0);
  };
  /* its integral, tabulated once from the cues (deterministic): how far the chevrons have moved */
  const step = 1 / 60, n = Math.ceil((DATA.dur + 2) / step), tab = new Float32Array(n + 1);
  for (let i = 1; i <= n; i++) tab[i] = tab[i - 1] + dir((i - 0.5) * step) * step;
  const phase = (t) => { const f = clamp(t / step, 0, n - 1), i = Math.floor(f); return lerp(tab[i], tab[i + 1], f - i); };
  _CC = { c, dir, phase,
    canalDug: (t) => (t >= c.dam ? 1 : 0),             // in the plan view the canal exists from the dam beat on
    sewage: (t) => (t >= c.sewer && t < c.ridge ? tw(t, c.sewer, c.sewage + 0.4) : 0) };
  return _CC;
}

/* a flat ribbon of width wd along a plan polyline at height y */
function ribbonGeo(T, pl, wd, y, n = 240) {
  const P = pathOf(pl), pos = [], idx = [];
  for (let i = 0; i <= n; i++) {
    const s = P.L * i / n, a = P.at(s), nx = -Math.sin(a.ang), nz = Math.cos(a.ang);
    pos.push(a.x + nx * wd / 2, y, a.z + nz * wd / 2, a.x - nx * wd / 2, y, a.z - nz * wd / 2);
    if (i) { const k = i * 2; idx.push(k - 2, k, k - 1, k - 1, k, k + 1); }
  }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
  g.userData.path = P; return g;
}
/* a chevron lying flat, pointing along +x */
function chevronGeo(T, s) {
  const sh = new T.Shape();
  sh.moveTo(-0.5 * s, -0.55 * s); sh.lineTo(0.2 * s, 0); sh.lineTo(-0.5 * s, 0.55 * s); sh.lineTo(-0.2 * s, 0.55 * s); sh.lineTo(0.5 * s, 0); sh.lineTo(-0.2 * s, -0.55 * s);
  const g = new T.ShapeGeometry(sh); g.rotateX(-Math.PI / 2); return g;
}

let _CW = null;
function chicagoWorld() {
  if (_CW) return _CW;
  const K = chiCues(), c = K.c;
  _CW = world3d(async (T, w) => {
    w.background(CH.SKY); w.fog(CH.SKY, 40, 260);
    w.room(0.45);
    const sun = w.sun({ dir: [12, 14, 18], intensity: 2.0, area: 34 });
    sun.shadow.camera.far = 120;
    w.ambient('#ffffff', 0.32);

    /* the ground: one displaced plane, coloured per vertex (the rivers lie on it like a map) */
    const SZ = 210, SEG = 420, CXW = -45, CZW = 38;
    const g = new T.PlaneGeometry(SZ, SZ, SEG, SEG); g.rotateX(-Math.PI / 2); g.translate(CXW, 0, CZW);
    const P = g.attributes.position, cols = [], cl = new T.Color(), cA = new T.Color(CH.LAND), cR = new T.Color(CH.RIDGE), cV = new T.Color(CH.VALLEY), cB = new T.Color(CH.LAKE_DEEP);
    for (let i = 0; i < P.count; i++) {
      const x = P.getX(i), z = P.getZ(i);
      let y = CH.LAND_Y + ridgeH(x, z);
      const lake = x > shoreX(z) && z < 40;
      if (lake) y = -0.35 - 0.02 * Math.min(30, x - shoreX(z));
      P.setY(i, y);
      const rk = clamp(Math.exp(-(((x + 9.4) / 1.3) ** 2)) * 1.3), vk = clamp(Math.exp(-((polyDist(x, z, RIV.desp) / 3) ** 2)));
      cl.copy(cA).lerp(cR, rk).lerp(cV, 0.6 * vk * (1 - rk)); if (lake) cl.copy(cB);
      cl.offsetHSL(0, 0, 0.025 * (hash2(Math.round(x * 3), Math.round(z * 3)) - 0.5));
      cols.push(cl.r, cl.g, cl.b);
    }
    g.setAttribute('color', new T.Float32BufferAttribute(cols, 3)); g.computeVertexNormals();
    const ground = w.add(new T.Mesh(g, new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.96, metalness: 0 })));
    ground.receiveShadow = true;

    /* the lake: a matte sheet at lake level */
    const lakeM = w.mat(CH.LAKE, { roughness: 0.62 });
    const lake = w.add(new T.Mesh(new T.PlaneGeometry(90, 120), lakeM)); lake.rotation.x = -Math.PI / 2; lake.position.set(42, 0, -20); lake.receiveShadow = true;   // only under the lake

    /* the rivers' water: ribbons whose colour turns brown with sewage */
    const riverM = w.mat(CH.WATER, { roughness: 0.55 }), farM = w.mat(CH.WATER, { roughness: 0.6 });
    for (const [pl, wd] of [[RIV.main, 0.2], [RIV.north, 0.16], [RIV.south, 0.18]]) { const m = w.add(new T.Mesh(ribbonGeo(T, pl, wd, CH.LAND_Y + 0.006), riverM)); m.receiveShadow = true; }
    const mud = w.add(new T.Mesh(ribbonGeo(T, RIV.mud, 0.08, CH.LAND_Y + 0.005), farM));
    for (const [pl, wd] of [[RIV.desp, 0.5], [RIV.illinois, 1.5], [RIV.missi, 2.8]]) w.add(new T.Mesh(ribbonGeo(T, pl, wd, CH.LAND_Y + 0.005), farM));
    /* the canal: a straight cut with stone-faced banks (Willow Springs, 1904), shown once it exists */
    const canal = w.group();
    const canalBank = new T.Mesh(ribbonGeo(T, RIV.canal, 0.42, CH.LAND_Y + 0.004), w.mat('#C9C0A6', { roughness: 0.95 })); canal.add(canalBank);
    const canalWater = new T.Mesh(ribbonGeo(T, RIV.canal, 0.26, CH.LAND_Y + 0.012), riverM); canal.add(canalWater);
    for (const sd of [-1, 1]) {                                   // spoil heaps along both banks
      const sp = new T.Mesh(ribbonGeo(T, RIV.canal.map(([x, z], i, a) => { const j = Math.min(i + 1, a.length - 1), k = Math.max(i - 1, 0), ang = Math.atan2(a[j][1] - a[k][1], a[j][0] - a[k][0]); return [x - Math.sin(ang) * sd * 0.34, z + Math.cos(ang) * sd * 0.34]; }), 0.16, CH.LAND_Y + 0.03), w.mat('#BDAE8C', { roughness: 1 }));
      canal.add(sp);
    }

    /* the city in 1900: off-white blocks on the grid, taller toward the Loop */
    const blocks = [], rb = rng(19);
    for (let gx = -6.2; gx < 0; gx += 0.26) for (let gz = -6.5; gz < 6.5; gz += 0.26) {
      const x = gx + 0.13, z = gz + 0.13;
      if (x > shoreX(z) - 0.12) continue;
      const dr = Math.min(polyDist(x, z, RIV.main), polyDist(x, z, RIV.north), polyDist(x, z, RIV.south));
      if (dr < 0.24) continue;
      const far = Math.hypot(x + 0.7, (z - 0.6) * 0.8), loop = Math.exp(-((far / 1.2) ** 2)), edge = clamp(1 - (Math.hypot(x / 6.4, z / 6.6)) ** 6);
      if (rb() > 0.35 + 0.65 * edge) continue;
      blocks.push([x, z, (0.012 + 0.022 * rb() + 0.075 * loop * rb()) * (0.5 + 0.5 * edge), 0.16 + 0.04 * rb()]);
    }
    const city = w.instances(new T.BoxGeometry(1, 1, 1), w.mat(CH.BLOCK, { roughness: 0.85 }), blocks.length);
    blocks.forEach(([x, z, h, s], i) => city.set(i, [x, CH.LAND_Y + h / 2, z], [s, h, s]));
    city.commit();

    /* the two-mile crib (stereograph, 1870s): a timber-and-stone polygon with a tower */
    const crib = w.group({ at: [CRIB[0], 0, CRIB[2]] });
    /* as in the stereograph: a wide, low polygonal base; a slim tapering tower; a gallery and a lantern */
    const cb = w.cyl(0.13, 0.048, CH.CRIB, { parent: crib, at: [0, 0.024, 0] }); cb.geometry = new T.CylinderGeometry(0.122, 0.132, 0.048, 8);
    const tower = w.cyl(0.02, 0.13, '#8F7C63', { parent: crib, at: [0, 0.113, 0] }); tower.geometry = new T.CylinderGeometry(0.017, 0.023, 0.13, 6);
    w.cyl(0.027, 0.008, '#7A6750', { parent: crib, at: [0, 0.181, 0] });
    w.cyl(0.013, 0.02, '#C9BCA4', { parent: crib, at: [0, 0.195, 0] });
    w.cone(0.017, 0.016, '#7A6750', { parent: crib, at: [0, 0.213, 0] });
    const tunnel = w.line([[CRIB[0], -0.05, CRIB[2]], [1.0, -0.06, -0.38], [PUMP[0], -0.05, PUMP[2]]], { color: 'subject', radius: 0.012, glow: 1.2 });

    /* the hero: chevrons riding the river; a second set rides the canal */
    const PATH = pathOf([...RIV.south].reverse().concat(RIV.main.slice(1)).concat([[1.1, 0.0]]));   // Bridgeport → mouth → lake
    const CANAL = pathOf(RIV.canal.concat(RIV.desp.slice(-1), RIV.illinois.slice(1)));
    const NCH = 46, NCC = 70;
    const chevM = new T.MeshBasicMaterial({ color: new T.Color('#F6F1E4'), transparent: true, opacity: 0.92, depthWrite: false });
    const chev = w.instances(chevronGeo(T, 0.11), chevM, NCH); chev.frustumCulled = false; chev.castShadow = false;
    const chevC = w.instances(chevronGeo(T, 0.16), chevM, NCC); chevC.frustumCulled = false; chevC.castShadow = false;

    /* sewage in the lake: a brown plume of soft discs drifting toward the crib */
    const NP = 140, plumeM = new T.MeshBasicMaterial({ color: new T.Color(CH.SEWAGE), transparent: true, opacity: 0.3, depthWrite: false });
    const plume = w.instances(new T.CircleGeometry(1, 20).rotateX(-Math.PI / 2), plumeM, NP); plume.frustumCulled = false; plume.castShadow = false;

    /* typhoid: about 2,000 small markers over the city's blocks */
    const NT = 2000, rt = rng(7), tpos = [];
    for (let i = 0; i < NT; i++) { const b = blocks[Math.floor(rt() * blocks.length)]; tpos.push([b[0] + (rt() - 0.5) * 0.16, CH.LAND_Y + b[2], b[1] + (rt() - 0.5) * 0.16, rt()]); }
    const ty = w.instances(new T.CylinderGeometry(0.026, 0.026, 1, 6), w.glow('alert', 0.9), NT); ty.frustumCulled = false; ty.castShadow = false;

    /* rain on the ridge, and the run-off either side */
    const NR = 420, rainM = new T.MeshBasicMaterial({ color: new T.Color('#E9F3F6'), transparent: true, opacity: 0.75, depthWrite: false });
    const rain = w.instances(new T.BoxGeometry(0.012, 0.22, 0.012), rainM, NR); rain.frustumCulled = false; rain.castShadow = false;
    const NRO = 36, runM = new T.MeshBasicMaterial({ color: new T.Color(COL.subject), transparent: true, opacity: 0.95, depthWrite: false });
    const run = w.instances(chevronGeo(T, 0.22), runM, NRO * 2); run.frustumCulled = false; run.castShadow = false;

    /* Missouri's 1,500 tons a day: brown blocks riding the current south */
    const NB = 26, tons = w.instances(new T.BoxGeometry(0.9, 0.6, 0.9), w.mat(CH.SEWAGE, { roughness: 0.8 }), NB); tons.frustumCulled = false;
    /* St. Louis: a pin */
    const pin = w.group({ at: STL });
    w.cyl(0.25, 8, 'alert', { parent: pin, at: [0, 4, 0] }); w.ball(1.8, 'alert', { parent: pin, at: [0, 8.5, 0] });

    const ridgeY = (x, z) => CH.LAND_Y + ridgeH(x, z);
    const fog = w.scene.fog;
    return (t) => {
      const wide = t >= c.missouri && t < c.today ? tw(t, c.missouri, c.sued) : 0;
      fog.near = lerp(40, 400, wide); fog.far = lerp(260, 1400, wide);
      const dug = K.canalDug(t), sew = K.sewage(t), ph = K.phase(t);
      canal.visible = dug > 0; mud.visible = dug === 0;
      riverM.color.set(CH.WATER).lerp(new T.Color(CH.SEWAGE), 0.75 * sew);
      /* chevrons on the river: spacing PATH.L / NCH, moving with the flow */
      const sp = PATH.L / NCH, spd = 0.42;
      for (let i = 0; i < NCH; i++) {
        let s = (i * sp + ph * spd) % PATH.L; if (s < 0) s += PATH.L;
        const a = PATH.at(s), dirNow = K.dir(t), fade = clamp(Math.min(s, PATH.L - s) / 0.5);
        const vis = fade * clamp(Math.abs(dirNow) * 1.6 + 0.15);
        chev.set(i, [a.x, CH.LAND_Y + 0.012, a.z], vis * 1.0, [0, -a.ang + (dirNow < 0 ? Math.PI : 0), 0]);
      }
      chev.commit();
      /* chevrons down the canal once the river runs west */
      const spc = CANAL.L / NCC, out = clamp(-K.dir(t));
      for (let i = 0; i < NCC; i++) {
        let s = (i * spc - ph * 0.9) % CANAL.L; if (s < 0) s += CANAL.L;
        const a = CANAL.at(s);
        chevC.set(i, dug && out > 0.05 ? [a.x, CH.LAND_Y + 0.03, a.z] : [0, -50, 0], out * (s < 22 ? 1 : 2.2), [0, -a.ang, 0]);
      }
      chevC.commit();
      /* the plume: discs released at the mouth, drifting east and north toward the crib */
      for (let i = 0; i < NP; i++) {
        const life = ((t - c.sewer) * 0.16 + i / NP) % 1, born = sew > 0.02;
        const x = 0.3 + life * 2.1 + (hash(i) - 0.5) * 0.5 * life, z = 0.05 - life * 0.42 + (hash(i + 99) - 0.5) * 0.9 * life;
        plume.set(i, born ? [x, 0.006 + i * 0.00005, z] : [0, -50, 0], (0.09 + 0.32 * life) * sew * clamp((t - c.sewer) * 0.25 + 1.2 - (i / NP) * 1.2));
      }
      plume.commit();
      /* typhoid markers rise one after another across the beat */
      const tk = t >= c.typhoid - 0.6 && t < c.ridge ? tw(t, c.typhoid - 0.4, c.typhoid + 1.8, E.lin) : 0;
      for (let i = 0; i < NT; i++) {
        const [x, y, z, r] = tpos[i], k = clamp((tk - r * 0.85) / 0.15);
        ty.set(i, k > 0 ? [x, y + 0.07 * k, z] : [0, -50, 0], [1, 0.14 * E.outBack(k) + 0.0001, 1]);
      }
      ty.commit();
      /* rain over the ridge, then the run-off chevrons heading east and west */
      const rk = t >= c.ridge && t < c.cut ? win(t, c.ridge + 0.6, c.cut - 0.3, 0.6, 0.4) : 0;
      for (let i = 0; i < NR; i++) {
        const x = -9.4 + (hash(i) - 0.5) * 4.2, z = 1.8 + (hash(i + 7) - 0.5) * 7, fall = ((t * 1.6 + hash(i + 3)) % 1);
        rain.set(i, rk > 0.01 && hash(i + 11) < rk ? [x, ridgeY(x, z) + 2.4 * (1 - fall) + 0.1, z] : [0, -50, 0], 1);
      }
      rain.commit();
      const ro = t >= c.ridge && t < c.cut ? tw(t, c.rain - 0.3, c.rain + 0.8) : 0;
      for (let side = 0; side < 2; side++) for (let i = 0; i < NRO; i++) {
        const lane = (i % 6) - 2.5, u = ((t * 0.35 + Math.floor(i / 6) / 6) % 1), sg = side ? -1 : 1;
        const x = -9.4 + sg * (0.25 + 2.8 * u), z = 1.8 + lane * 1.0, k = ro * (side ? tw(t, c.other - 0.2, c.other + 0.6) : 1);
        run.set(side * NRO + i, k > 0.02 ? [x, ridgeY(x, z) + 0.03, z] : [0, -50, 0], k * (1 - 0.6 * Math.abs(u - 0.5)), [0, sg > 0 ? 0 : Math.PI, 0]);
      }
      run.commit();
      /* the blocks of sewage riding south in the Missouri beat */
      const mk = t >= c.missouri && t < c.today ? tw(t, c.tons - 0.5, c.tons + 0.6) : 0, ROUTE = pathOf(RIV.canal.concat(RIV.desp.slice(-1), RIV.illinois.slice(1), [[-82, 100], [STL[0], STL[2]]]));
      for (let i = 0; i < NB; i++) {
        const s = ((i / NB) + (t - c.missouri) * 0.07) % 1, a = ROUTE.at(s * ROUTE.L);
        tons.set(i, mk > 0.02 ? [a.x, 0.3, a.z] : [0, -50, 0], mk * (0.8 + 1.6 * s), [0, -a.ang, 0]);
      }
      tons.commit();
      pin.visible = t >= c.missouri && t < c.today;
      pin.scale.setScalar(pin.visible ? pop3(t, c.sued - 0.2) * 1.0 + 0.0001 : 0.0001);
      tunnel.visible = t >= c.sewer && t < c.ridge;
      tunnel.draw(tw(t, c.miles - 0.6, c.miles + 0.6, E.lin));
    };
  });
  return _CW;
}

/* ---------- the cutaway along the canal ---------- */
/* ground profile along the canal's line, x from −12 (Des Plaines) to 0 (the lake shore) */
const SEC = { X0: -12.5, X1: 4.5, D: 3.0, CW: 0.8, SX: 0.55, SY: 2.6 };
const secP = (p) => [p[0] * SEC.SX, p[1] * SEC.SY, p[2]];   // a point of the section → the scaled world
const secGround = (x) => (x > 0 ? -0.55 : 0.14 + 0.46 * Math.exp(-(((x + 7.6) / 1.4) ** 2)) - 1.05 * clamp((-x - 9.4) / 2.6) ** 1.6);
const secBed = (x) => lerp(-0.32, -1.02, clamp((-x - 0.2) / 12.3));          // the canal bed: below the lake from end to end
const secWater = (x) => lerp(-0.04, -0.82, clamp((-x - 0.2) / 12.3)) ;       // the water surface, running downhill to the west

let _SW = null;
function sectionWorld() {
  if (_SW) return _SW;
  const K = chiCues(), c = K.c;
  _SW = world3d(async (T, w) => {
    w.background(CH.SKY); w.fog(CH.SKY, 30, 90);
    w.room(0.5);
    w.sun({ dir: [7, 9, 10], intensity: 2.0, area: 14 });
    w.ambient('#ffffff', 0.35);
    const N = 240, BOT = -2.2, ZF = SEC.D / 2, ZC = -SEC.CW / 2, ZB = -SEC.D / 2;
    const xAt = (i) => lerp(SEC.X0, SEC.X1, i / N);
    /* a vertical strip on the cut face (z = ZF): bottom row lo(x), top row hi(x); updated every frame */
    const faceStrip = (color) => {
      const g = new T.PlaneGeometry(1, 1, N, 1), m = new T.Mesh(g, w.mat(color, { roughness: 0.95, side: T.DoubleSide }));
      m.receiveShadow = true; w.add(m); return m;
    };
    const setStrip = (m, lo, hi, z) => {
      const P = m.geometry.attributes.position;
      for (let i = 0; i < P.count; i++) { const k = i % (N + 1), top = i < N + 1, x = xAt(k), l = lo(x), h = Math.max(l, hi(x)); P.setXYZ(i, x, top ? h : l, z); }
      P.needsUpdate = true; m.geometry.computeVertexNormals(); m.geometry.computeBoundingSphere();
    };
    /* a horizontal strip from z0 to z1 at height fy(x) */
    const topStrip = (color, z0, z1) => {
      const g = new T.PlaneGeometry(SEC.X1 - SEC.X0, z1 - z0, N, 1); g.rotateX(-Math.PI / 2); g.translate((SEC.X0 + SEC.X1) / 2, 0, (z0 + z1) / 2);
      const m = new T.Mesh(g, w.mat(color, { roughness: 0.95, side: T.DoubleSide })); m.receiveShadow = true; m.castShadow = true; w.add(m); return m;
    };
    const setTop = (m, fy) => { const P = m.geometry.attributes.position; for (let i = 0; i < P.count; i++) P.setY(i, fy(P.getX(i))); P.needsUpdate = true; m.geometry.computeVertexNormals(); };
    const land = (x) => (x > 0 ? -0.55 : secGround(x));
    const rockTop = (x) => Math.min(secGround(x) - 0.22, -0.42 + 0.12 * Math.exp(-(((x + 7.8) / 2) ** 2)));
    const clayTop = (x) => secGround(x) - 0.08;
    /* the far bank and its cut face behind the canal: static, at the natural ground */
    const farTop = topStrip(CH.RIDGE, ZB, ZC); setTop(farTop, land);
    const farWall = faceStrip('#B09C7E');
    /* the near cut face, in layers, its top following the canal floor once it is dug */
    const fRock = faceStrip(CH.ROCK), fClay = faceStrip(CH.CLAY), fSoil = faceStrip(CH.SOIL), fGrass = faceStrip(CH.RIDGE);
    const floor = topStrip('#B8AA8C', ZC, ZF);
    /* the lake: a block of water on the right, at lake level */
    const lakeM = w.mat(CH.LAKE, { roughness: 0.55, transparent: true, opacity: 0.94 });
    const lakeBox = w.box([SEC.X1 - 0.02, 0.55, SEC.D], CH.LAKE, { at: [SEC.X1 / 2 + 0.01, -0.275, 0] }); lakeBox.material = lakeM;
    /* canal water: its surface (from the face back to the far wall) and its cut face */
    const wM = w.mat(CH.WATER, { roughness: 0.5, transparent: true, opacity: 0.92, side: T.DoubleSide });
    const wTop = topStrip(CH.WATER, ZC, ZF); wTop.material = wM;
    const wFace = faceStrip(CH.WATER); wFace.material = wM;
    /* the dashed lake-level line across the cut face; chevrons on the canal water */
    const dashes = w.instances(new T.BoxGeometry(0.26, 0.022, 0.03), new T.MeshBasicMaterial({ color: new T.Color(COL.accent) }), 70); dashes.frustumCulled = false; dashes.castShadow = false;
    const NC = 44, chev = w.instances(chevronGeo(T, 0.34), new T.MeshBasicMaterial({ color: new T.Color('#F6F1E4'), transparent: true, opacity: 0.92, depthWrite: false }), NC); chev.frustumCulled = false; chev.castShadow = false;
    /* the ridge beat: rain on the hump, and run-off chevrons heading either way down its slopes */
    const NR = 260, rain = w.instances(new T.BoxGeometry(0.03, 0.16, 0.03), new T.MeshBasicMaterial({ color: new T.Color('#6F9FB4'), transparent: true, opacity: 0.8, depthWrite: false }), NR); rain.frustumCulled = false; rain.castShadow = false;
    const NRO = 28, run = w.instances(chevronGeo(T, 0.3), new T.MeshBasicMaterial({ color: new T.Color(COL.subject), depthWrite: false }), NRO * 2); run.frustumCulled = false; run.castShadow = false;
    const CREST = -7.6;
    w.scene.scale.set(SEC.SX, SEC.SY, 1);                     // shortened and stretched upward: a schematic
    return (t) => {
      const rk = t >= c.ridge && t < c.cut ? win(t, c.ridge + 0.3, c.cut, 0.5, 0.3) : 0;
      for (let i = 0; i < NR; i++) {
        const x = CREST + (hash(i) - 0.5) * 6.5, z = (hash(i + 5) - 0.5) * SEC.D * 0.9, f = (t * 0.9 + hash(i + 9)) % 1;
        rain.set(i, rk > 0.02 && hash(i + 13) < rk ? [x, secGround(x) + 0.05 + 1.1 * (1 - f), z] : [0, -50, 0], 1);
      }
      rain.commit();
      const r1 = t >= c.ridge && t < c.cut ? tw(t, c.rain - 0.3, c.rain + 0.6) : 0, r2 = t >= c.ridge && t < c.cut ? tw(t, c.other - 0.3, c.other + 0.6) : 0;
      for (let sd = 0; sd < 2; sd++) for (let i = 0; i < NRO; i++) {
        const lane = (i % 4) / 3 - 0.5, u = ((t * 0.28 + Math.floor(i / 4) / 7) % 1), sg = sd ? -1 : 1, k = sd ? r2 : r1;
        const x = CREST + sg * (0.2 + 4.2 * u), z = lane * SEC.D * 0.7;
        run.set(sd * NRO + i, k > 0.02 ? [x, secGround(x) + 0.03, z] : [0, -50, 0], k * (1 - 0.5 * u), [0, sg > 0 ? 0 : Math.PI, 0]);
      }
      run.commit();
      const dig = tw(t, c.cut + 0.3, c.dug + 0.3);                  // the canal is cut on "cut through it … dug"
      const flood = tw(t, c.high - 0.3, c.downhill + 1.3, E.lin);    // the lake water runs in and downhill
      const front = lerp(0.05, SEC.X0, flood);
      const fy = (x) => (x > 0 ? -0.55 : lerp(secGround(x), secBed(x), dig));
      const ws = (x) => (x <= 0.02 && x >= front ? Math.max(secWater(x), fy(x) + 0.015) : fy(x));
      setStrip(farWall, fy, land, ZC);
      setStrip(fRock, () => BOT, (x) => Math.min(rockTop(x), fy(x)), ZF);
      setStrip(fClay, rockTop, (x) => Math.min(clayTop(x), fy(x)), ZF + 0.001);
      setStrip(fSoil, clayTop, (x) => Math.min(secGround(x) - 0.02, fy(x)), ZF + 0.002);
      setStrip(fGrass, (x) => secGround(x) - 0.02, (x) => Math.min(secGround(x), fy(x)), ZF + 0.003);
      setTop(floor, fy);
      setTop(wTop, ws); wTop.visible = flood > 0.001;
      setStrip(wFace, fy, ws, ZF + 0.006); wFace.visible = wTop.visible;
      const dk = tw(t, c.below - 0.6, c.below + 0.8, E.lin);
      for (let i = 0; i < 70; i++) { const x = SEC.X1 - 0.3 - i * 0.25; dashes.set(i, x > SEC.X0 && i / 70 < dk * 1.1 ? [x, 0, ZF + 0.04] : [0, -50, 0], 1); }
      dashes.commit();
      for (let i = 0; i < NC; i++) {
        const x = 0.2 - (((i / NC) * 12.8 + Math.max(0, t - c.high) * 1.1) % 12.8);
        chev.set(i, flood > 0 && x >= front && x < 0 ? [x, ws(x) + 0.02, (ZC + ZF) / 2] : [0, -50, 0], 1, [0, Math.PI, 0]);
      }
      chev.commit();
    };
  });
  return _SW;
}

/* ---------- pictures ---------- */
/* a wide print bigger than the frame, panned across: the 1900 dredge panorama at its own resolution.
   o: h (print height, px), y (centre), from/to (0..1: which part of the print is centred) */
function printPan(ctx, m, p, o = {}) {
  if (!m.img) return null;
  const h = o.h || 700, wd = h * m.w / m.h, b = 12, cy = o.y || 820;
  const u = lerp(o.from == null ? 0.25 : o.from, o.to == null ? 0.75 : o.to, E.ioSine(clamp(p)));
  const x0 = CX - u * wd, y0 = cy - h / 2;
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.55)'; ctx.shadowBlur = 40; ctx.shadowOffsetY = 12;
  ctx.fillStyle = '#EFEBE2'; ctx.fillRect(x0 - b, y0 - b, wd + 2 * b, h + 2 * b);
  ctx.shadowColor = 'rgba(0,0,0,0)';
  ctx.imageSmoothingQuality = 'high'; ctx.drawImage(m.img, x0, y0, wd, h);
  ctx.restore();
  return { x: x0, y: y0, w: wd, h, at: (uu, v) => [x0 + uu * wd, y0 + v * h] };
}
/* a small source line under a print: what it is and where it comes from */
function sourceLine(ctx, str, y, p = 1) {
  if (p <= 0.01) return;
  text(ctx, str, CX, y, { size: 30, family: F.ui, weight: 500, color: 'rgba(255,255,255,0.9)', align: 'center', alpha: clamp(p), stroke: 'rgba(0,0,0,0.55)', strokeW: 5 });
}
/* the 1900 world dimmed behind a print */
function dimWorld(ctx, t, cam, k = 0.55) {
  view3d(ctx, chicagoWorld(), t, cam);
  ctx.save(); ctx.fillStyle = `rgba(20,24,28,${k})`; ctx.fillRect(0, 0, W, H); ctx.restore();
}
/* the hook's framing: low over the city, looking east down the river to the lake (the loop's last frame too) */
function hookCam(t, t0, t1) {
  return camPath(t, [[t0, { from: [-3.9, 2.3, 0.55], to: [0.25, 0.0, -0.05], fov: 40 }], [t1, { from: [-3.3, 2.0, 0.45], to: [0.45, 0.0, -0.05], fov: 39 }]], { ease: E.lin });
}
