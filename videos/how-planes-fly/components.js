'use strict';
/* components.js — the worlds of “The textbook answer for how planes fly is wrong”, built in code.

   hpFlow()       the physics: ideal (potential) flow round a cambered Joukowski aerofoil at 5° with the
                  Kutta condition. Gives the wing's outline, the speed and pressure anywhere, and the
                  path of every smoke particle released upstream, so the race between the top and
                  bottom smoke is the solver's result, not an animation choice.
   tunnelWorld()  a dark wind-tunnel test section: the wing between glass walls, a smoke rake, pulses of
                  smoke carried by the flow, streamlines, the pressure field glowing on the back wall,
                  force arrows. Its state at any t is set from the narration's cues.
   chalkWorld()   a classroom chalkboard on which the textbook ("equal transit") answer is drawn.
   planeWorld()   a stage with a Cessna 172 (measured length, span, height) and an airspeed dial.
   a380World()    an A380 from above on an apron (measured span and length), a 1 m tile, weights.

   Units: metres. In the tunnel the wing's chord is 3.2 (the solver's 4.0 × S). Flow runs along +x,
   y is up, z is the span (towards the camera).                                                    */

const HP = { S: 0.8, ALPHA: 5 * Math.PI / 180, MU: [-0.1, 0.06], HALF: 1.2, RAKE_X: -4.0, RATE: 2.4, PULSE: 1.0,
  NSEED: 360, Y0: -3.1, Y1: 3.1, TAU_MAX: 15, DT_REC: 0.02 };

/* ---------------- complex numbers ---------------- */
const cx = {
  add: (a, b) => [a[0] + b[0], a[1] + b[1]], sub: (a, b) => [a[0] - b[0], a[1] - b[1]],
  mul: (a, b) => [a[0] * b[0] - a[1] * b[1], a[0] * b[1] + a[1] * b[0]],
  div: (a, b) => { const d = b[0] * b[0] + b[1] * b[1]; return [(a[0] * b[0] + a[1] * b[1]) / d, (a[1] * b[0] - a[0] * b[1]) / d]; },
  sc: (a, k) => [a[0] * k, a[1] * k], conj: (a) => [a[0], -a[1]], abs: (a) => Math.hypot(a[0], a[1]),
  exp: (th) => [Math.cos(th), Math.sin(th)],
  sqrt: (a) => { const r = Math.sqrt(Math.hypot(a[0], a[1])), th = Math.atan2(a[1], a[0]) / 2; return [r * Math.cos(th), r * Math.sin(th)]; },
};

/* ---------------- the flow ---------------- */
let _HPF = null;
function hpFlow() {
  if (_HPF) return _HPF;
  const mu = HP.MU, R = cx.abs(cx.sub([1, 0], mu)), al = HP.ALPHA, ea = cx.exp(-al), eb = cx.exp(al);
  const s1 = cx.sub([1, 0], mu);
  /* Kutta: the circulation that puts the rear stagnation point on the trailing edge (ζ = 1) */
  const base = cx.sub(ea, cx.div(cx.sc(eb, R * R), cx.mul(s1, s1)));
  const gam = cx.mul(cx.mul(base, [0, 2 * Math.PI]), s1)[0];
  const Zf = (q) => cx.add(q, cx.div([1, 0], q));                                  // Joukowski map ζ → z
  const dWdzeta = (q) => { const d = cx.sub(q, mu); return cx.add(cx.sub(ea, cx.div(cx.sc(eb, R * R), cx.mul(d, d))), cx.div([0, gam / (2 * Math.PI)], d)); };
  const dzdzeta = (q) => cx.sub([1, 0], cx.div([1, 0], cx.mul(q, q)));
  const rotW = cx.exp(-al), rotZ = cx.exp(al);
  /* z-plane ↔ world (x, y): rotate so the free stream is horizontal, scale to the tunnel */
  const toWorld = (z) => { const w = cx.mul(z, rotW); return [w[0] * HP.S, w[1] * HP.S]; };
  const toZ = (x, y) => cx.mul([x / HP.S, y / HP.S], rotZ);
  const outside = (q) => cx.abs(cx.sub(q, mu)) > R * (1 + 1e-9);
  const inv = (z) => {
    const r = cx.sqrt(cx.sub(cx.mul(z, z), [4, 0])), a = cx.sc(cx.add(z, r), 0.5), b = cx.sc(cx.sub(z, r), 0.5);
    const ia = outside(a), ib = outside(b);
    if (ia && ib) return cx.abs(a) > cx.abs(b) ? a : b;
    return ia ? a : ib ? b : null;
  };
  /* velocity (world axes, free stream = 1) at a world point; null inside the wing */
  const velAt = (x, y) => {
    const q = inv(toZ(x, y)); if (!q) return null;
    const dz = dzdzeta(q); if (cx.abs(dz) < 1e-6) return [0, 0];
    const v = cx.mul(cx.conj(cx.div(dWdzeta(q), dz)), rotW);
    return v;
  };
  const cpAt = (x, y) => { const v = velAt(x, y); return v ? 1 - (v[0] * v[0] + v[1] * v[1]) : null; };
  /* the outline: the circle mapped, in world coordinates, from the trailing edge round the top */
  const NO = 360, outline = [];
  const thTE = Math.atan2(s1[1], s1[0]);                                              // the circle's point that maps to the trailing edge
  for (let i = 0; i <= NO; i++) outline.push(toWorld(Zf(cx.add(mu, cx.sc(cx.exp(thTE + (i / NO) * TAU), R)))));
  let ile = 0; outline.forEach((p, i) => { if (p[0] < outline[ile][0]) ile = i; });
  const upper = outline.slice(0, ile + 1), lower = outline.slice(ile);                  // TE → LE over the top; LE → TE underneath
  const arc = (pts) => { let L = 0; for (let i = 1; i < pts.length; i++) L += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); return L; };
  const TE = outline[0], LE = outline[ile];
  /* surface pressure, a little off the surface (outward normal), for the force arrows */
  const surfCp = (pts, k) => { const a = pts[Math.max(0, k - 1)], b = pts[Math.min(pts.length - 1, k + 1)], tx = b[0] - a[0], ty = b[1] - a[1], L = Math.hypot(tx, ty) || 1;
    return { p: pts[k], n: [ty / L, -tx / L] }; };
  /* particle paths: RK4 in the circle plane, where the map has no inverse to take */
  const velZeta = (q) => { const dz = dzdzeta(q); return cx.div(cx.conj(cx.div(dWdzeta(q), dz)), dz); };
  function path(x0, y0, tmax, rec, dt) {
    let q = inv(toZ(x0, y0)); const n = Math.floor(tmax / rec) + 1, out = new Float32Array(n * 2);
    let t = 0, k = 0, next = 0;
    while (k < n) {
      if (t >= next - 1e-9) { const w = toWorld(Zf(q)); out[k * 2] = w[0]; out[k * 2 + 1] = w[1]; k++; next += rec; }
      const k1 = velZeta(q), k2 = velZeta(cx.add(q, cx.sc(k1, dt / 2))), k3 = velZeta(cx.add(q, cx.sc(k2, dt / 2))), k4 = velZeta(cx.add(q, cx.sc(k3, dt)));
      q = cx.add(q, cx.sc(cx.add(cx.add(k1, cx.sc(k2, 2)), cx.add(cx.sc(k3, 2), k4)), dt / 6));
      if (!outside(q)) q = cx.add(mu, cx.sc(cx.sub(q, mu), (R * 1.0005) / cx.abs(cx.sub(q, mu))));   // never step into the wing
      t += dt;
    }
    return out;
  }
  const N = Math.floor(HP.TAU_MAX / HP.DT_REC) + 1;
  const seeds = [], paths = [], top = [], tTE = [], minTE = [];
  for (let i = 0; i < HP.NSEED; i++) {
    const y = lerp(HP.Y0, HP.Y1, i / (HP.NSEED - 1));
    const p = path(HP.RAKE_X, y, HP.TAU_MAX, HP.DT_REC, 0.004);
    seeds.push(y); paths.push(p);
    /* over or under: its height where it passes the middle of the chord */
    let over = false, arr = null, md = 1e9;
    for (let k = 1; k < N; k++) {
      const x = p[k * 2], yy = p[k * 2 + 1];
      if (p[(k - 1) * 2] < 0 && x >= 0) over = yy > 0;
      if (arr == null && x >= TE[0]) arr = k * HP.DT_REC;
      md = Math.min(md, Math.hypot(x - TE[0], yy - TE[1]));
    }
    top.push(over); tTE.push(arr == null ? 1e9 : arr); minTE.push(md);
  }
  /* reference particles: the top and bottom ones that pass closest to the trailing edge (the smoke
     hugging each surface); the race is told by these two */
  let iTop = -1, iBot = -1;
  for (let i = 0; i < HP.NSEED; i++) {
    if (tTE[i] > HP.TAU_MAX) continue;
    if (top[i] && (iTop < 0 || minTE[i] < minTE[iTop])) iTop = i;
    if (!top[i] && (iBot < 0 || minTE[i] < minTE[iBot])) iBot = i;
  }
  /* streamlines for the turning beat: seeds spread wider near the wing */
  const streams = [];
  for (let i = 0; i < 27; i++) {
    const u = (i / 26) * 2 - 1, y = -0.35 + Math.sign(u) * 2.9 * Math.abs(u) ** 1.35;
    const p = path(-4.6, y, 9.5, 0.05, 0.004), pts = [];
    for (let k = 0; k < p.length / 2; k++) { const x = p[k * 2]; if (x > 4.6) break; pts.push([x, p[k * 2 + 1]]); }
    streams.push(pts);
  }
  /* position and velocity of particle i, flow-time tau after its release */
  const at = (i, tau) => {
    if (tau < 0 || tau >= HP.TAU_MAX - HP.DT_REC) return null;
    const p = paths[i], f = tau / HP.DT_REC, k = Math.floor(f), e = f - k;
    const x = lerp(p[k * 2], p[k * 2 + 2], e), y = lerp(p[k * 2 + 1], p[k * 2 + 3], e);
    return [x, y, (p[k * 2 + 2] - p[k * 2]) / HP.DT_REC, (p[k * 2 + 3] - p[k * 2 + 1]) / HP.DT_REC];
  };
  _HPF = { R, gam, outline, upper, lower, TE, LE, upperLen: arc(upper), lowerLen: arc(lower), velAt, cpAt, surfCp,
    seeds, paths, top, tTE, iTop, iBot, streams, at, N };
  return _HPF;
}

/* ---------------- the clock of the flow ----------------
   The smoke moves on a flow clock F(t), which runs at HP.RATE per second, slows for the replay and
   stops dead for the freeze in the race beat. Tabulated once from the cues.                        */
let _HPC = null;
function hpCues() {
  if (_HPC) return _HPC;
  const c = {
    cambridge: at('hook', 'cambridge'), smoke: at('hook', 'smoke'), school: at('hook', 'school'),
    myth0: beatOf('myth').t0, curved: at('myth', 'curved'), farther: at('myth', 'farther'), hurries: at('myth', 'hurries'), meet: at('myth', 'meet'), back: at('myth', 'back'),
    race0: beatOf('race').t0, but: at('race', 'but'), wait: at('race', "doesn't"), reaches: at('race', 'reaches'), first: at('race', 'first'), firstEnd: at('race', 'first', 1, 't1'),
    num0: beatOf('numbers').t0, cessna: at('numbers', "cessna's"), barely: at('numbers', 'barely'), rule: at('numbers', 'rule'), seven: at('numbers', 'seven'), stay: at('numbers', 'stay'),
    turn0: beatOf('turning').t0, holds: at('turning', 'holds'), tilted: at('turning', 'tilted'), curved2: at('turning', 'curved'), bends: at('turning', 'bends'), downward: at('turning', 'downward'),
    pr0: beatOf('pressure').t0, follows: at('pressure', 'follows'), curve: at('pressure', 'curve'), drops: at('pressure', 'drops'), less: at('pressure', 'less'), above: at('pressure', 'above'), more: at('pressure', 'more'), below: at('pressure', 'below'),
    fa0: beatOf('faster').t0, pulls: at('faster', 'pulls'), faster: at('faster', 'faster'), wins: at('faster', 'wins'), race2: at('faster', 'race'),
    push0: beatOf('push').t0, pushAir: at('push', 'push'), down: at('push', 'down'), pushes: at('push', 'pushes'), up: at('push', 'up'),
    a380: at('push', 'a'), takeoff: at('push', 'takeoff'), six: at('push', 'six'), kilograms: at('push', 'kilograms'), every: at('push', 'every'), metre: at('push', 'metre'),
    loop0: beatOf('loop').t0, someone: at('loop', 'someone'), catch: at('loop', 'catch'), remember: at('loop', 'remember'),
    end: DATA.dur,
  };
  /* the flow's rate: normal; to a stop just after "first", held until the numbers beat; slowed to
     0.7 for the replay in the faster beat */
  const freezeEnd = c.num0;                                              // frozen until the cut to the Cessna
  const rate = (t) => {
    let r = HP.RATE;
    if (t > c.first - 0.05 && t < freezeEnd + 0.6) r *= 1 - tw(t, c.first - 0.05, c.first + 0.35) * (1 - tw(t, freezeEnd, freezeEnd + 0.6));
    if (t > c.fa0 - 0.5 && t < c.push0 + 0.5) r *= lerp(1, 0.7, win(t, c.fa0 - 0.5, c.push0, 0.4, 0.4));
    return r;
  };
  const step = 1 / 240, n = Math.ceil((c.end + 2) / step) + 1, Ft = new Float64Array(n);
  for (let i = 1; i < n; i++) Ft[i] = Ft[i - 1] + rate((i - 0.5) * step) * step;
  const F = (t) => { const f = clamp(t / step, 0, n - 1.001), k = Math.floor(f); return lerp(Ft[k], Ft[k + 1], f - k); };
  c.F = F;
  const fl = hpFlow();
  /* the race pulse: released so the smoke hugging the top surface reaches the trailing edge on "first" */
  c.raceRelease = F(c.first) - fl.tTE[fl.iTop];
  /* its replay in the faster beat: the top smoke reaches the trailing edge on "wins" */
  c.replayRelease = F(c.wins) - fl.tTE[fl.iTop];
  /* the trains of pulses: the hook's starts at 0; the loop's phase is chosen so the last frame
     shows exactly the first frame's pulses */
  c.trainPhase = 0;
  c.loopPhase = F(c.end) - F(0);
  _HPC = c;
  return c;
}

/* how strongly each element of the tunnel shows at time t (0..1) */
function tunnelState(t) {
  const c = hpCues();
  return {
    train: Math.max(1 - tw(t, c.but + 0.1, c.but + 0.7), tw(t, c.loop0 - 0.8, c.loop0 + 0.2)) * (t < c.turn0 || t > c.push0 ? 1 : 0),
    trainPhase: t > c.push0 ? c.loopPhase : c.trainPhase,
    race: win(t, c.race0 - 0.6, c.num0 - 0.3, 0.3, 0.3),
    replay: win(t, c.fa0 - 0.6, c.push0 - 0.2, 0.3, 0.4),
    streams: tw(t, c.holds - 0.3, c.tilted, E.lin) * (1 - 0.65 * tw(t, c.follows, c.drops)) * (1 - tw(t, c.fa0 - 0.4, c.fa0 + 0.2)) +
             0.55 * win(t, c.push0 - 0.4, c.a380 - 0.2, 0.3, 0.3),
    field: tw(t, c.drops - 0.6, c.drops + 0.6) * (1 - tw(t, c.push0 - 0.2, c.push0 + 0.4)) * (t < c.a380 ? 1 : 0),
    arrows: tw(t, c.less - 0.2, c.more + 0.2, E.lin) * (1 - tw(t, c.below + 0.1, c.below + 0.9)),
    lift: tw(t, c.below + 0.1, c.below + 0.9) * (1 - tw(t, c.fa0 - 0.5, c.fa0)) + tw(t, c.pushes - 0.2, c.up + 0.3) * (t < c.a380 ? 1 : 0),
    downwash: tw(t, c.bends - 0.1, c.downward + 0.5) * (1 - tw(t, c.follows - 0.3, c.follows + 0.3)),
    thrown: tw(t, c.pushAir - 0.1, c.down + 0.4) * (t < c.a380 ? 1 : 0),
  };
}

/* ---------------- the tunnel ---------------- */
let _TW = null;
function tunnelWorld() {
  if (_TW) return _TW;
  hpCues();
  _TW = world3d(async (T, w) => {
    const fl = hpFlow(), c = hpCues();
    const rig = await w.lightRig('studio-dark', { floor: false, key: 2.6, rim: 6, keyDir: [-5, 6, 7], rimDir: [6, 5, -6], glow: [0.2, 0.25, -1], glowSize: 0.45 });
    w.fog('#05070a', 18, 60);
    /* the wing: the solver's outline extruded across the test section */
    const shape = new T.Shape(fl.outline.map((p) => new T.Vector2(p[0], p[1])));
    const wg = new T.ExtrudeGeometry(shape, { depth: HP.HALF * 2, bevelEnabled: true, bevelThickness: 0.015, bevelSize: 0.008, bevelSegments: 3, curveSegments: 4 });
    wg.translate(0, 0, -HP.HALF); wg.computeVertexNormals();
    const wing = w.add(new T.Mesh(wg, w.mat('#c7ccd2', { roughness: 0.55, metalness: 0.05 })));
    wing.castShadow = wing.receiveShadow = true;
    /* the test section: floor and ceiling plates, glass side walls shown by their frames, the back wall */
    const metal = w.mat('#121519', { roughness: 0.7, metalness: 0.3 });
    for (const y of [-3.35, 3.35]) {
      const pl = w.add(new T.Mesh(new T.BoxGeometry(14, 0.12, HP.HALF * 2 + 0.3), metal)); pl.position.set(0, y, 0); pl.receiveShadow = true;
    }
    for (const z of [-HP.HALF - 0.08, HP.HALF + 0.08]) for (const y of [-3.27, 3.27]) {
      const b = w.add(new T.Mesh(new T.BoxGeometry(14, 0.06, 0.06), w.mat('#3a434e', { roughness: 0.4, metalness: 0.6 }))); b.position.set(0, y, z);
    }
    for (const x of [-6.2, 6.2]) for (const z of [-HP.HALF - 0.08, HP.HALF + 0.08]) {
      const b = w.add(new T.Mesh(new T.BoxGeometry(0.08, 6.6, 0.08), w.mat('#3a434e', { roughness: 0.4, metalness: 0.6 }))); b.position.set(x, 0, z);
    }
    /* the back wall: dark, with a faint measuring grid */
    const gc = document.createElement('canvas'); gc.width = 2048; gc.height = 1024;
    { const g = gc.getContext('2d'); g.fillStyle = '#0b0f14'; g.fillRect(0, 0, 2048, 1024);
      for (let i = 0; i <= 28; i++) { g.strokeStyle = i % 4 ? 'rgba(120,150,190,0.07)' : 'rgba(120,150,190,0.16)'; g.lineWidth = i % 4 ? 2 : 3; const x = (i / 28) * 2048; g.beginPath(); g.moveTo(x, 0); g.lineTo(x, 1024); g.stroke(); }
      for (let j = 0; j <= 14; j++) { g.strokeStyle = j % 4 === 3 ? 'rgba(120,150,190,0.16)' : 'rgba(120,150,190,0.07)'; g.lineWidth = 2; const y = (j / 14) * 1024; g.beginPath(); g.moveTo(0, y); g.lineTo(2048, y); g.stroke(); } }
    const gt = new T.CanvasTexture(gc); gt.colorSpace = T.SRGBColorSpace; gt.anisotropy = 8;
    const back = w.add(new T.Mesh(new T.PlaneGeometry(14, 7), new T.MeshStandardMaterial({ map: gt, roughness: 0.9, metalness: 0 })));
    back.position.set(0, 0, -HP.HALF - 0.12); back.receiveShadow = false;
    /* the pressure field: a glowing sheet just in front of the back wall, coloured by Cp */
    const FX = 150, FY = 100, fg = new T.PlaneGeometry(12, 6.6, FX, FY), fcol = new Float32Array((FX + 1) * (FY + 1) * 3);
    const lo = new T.Color(COL.subject), hi = new T.Color(COL.alert), pos = fg.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const cp = fl.cpAt(pos.getX(i), pos.getY(i));
      let r = 0, g = 0, b = 0;
      if (cp != null) {
        /* a quiet band round the free-stream pressure, so only what the wing does lights up */
        if (cp < 0) { const k = clamp((-cp - 0.06) / 1.3) ** 0.9; r = lo.r * k; g = lo.g * k; b = lo.b * k; }
        else { const k = clamp((cp - 0.08) / 1.0) ** 1.0; r = hi.r * k; g = hi.g * k; b = hi.b * k; }
      }
      fcol[i * 3] = r; fcol[i * 3 + 1] = g; fcol[i * 3 + 2] = b;
    }
    fg.setAttribute('color', new T.BufferAttribute(fcol, 3));
    const fmat = new T.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0, blending: T.AdditiveBlending, depthWrite: false, fog: false });
    const field = w.add(new T.Mesh(fg, fmat)); field.position.z = -HP.HALF - 0.1;
    /* the same field as a thin veil at mid-span is hidden by the wing; the back wall shows it */
    /* the smoke rake: a vertical tube with nozzles, upstream */
    w.cyl(0.035, 6.4, '#5b6572', { at: [HP.RAKE_X - 0.08, 0, 0], mat: { roughness: 0.4, metalness: 0.7 } });
    const noz = w.instances(new T.CylinderGeometry(0.012, 0.012, 0.09, 8), w.mat('#8a949f', { roughness: 0.35, metalness: 0.8 }), 32);
    for (let i = 0; i < 32; i++) noz.set(i, [HP.RAKE_X - 0.03, lerp(HP.Y0, HP.Y1, i / 31), 0], 1, [0, 0, Math.PI / 2]);
    noz.commit();
    /* streamlines: thin glowing threads, drawn on from upstream */
    const sMat = new T.MeshBasicMaterial({ color: new T.Color('#dfe8f2'), transparent: true, opacity: 0, depthWrite: false, fog: false });
    const sLines = fl.streams.map((pts) => {
      const curve = new T.CatmullRomCurve3(pts.filter((_, k) => k % 2 === 0).map((p) => new T.Vector3(p[0], p[1], HP.HALF + 0.1)));
      const geo = new T.TubeGeometry(curve, 240, 0.011, 6, false), m = new T.Mesh(geo, sMat); m.renderOrder = 2; w.add(m);
      const per = geo.index.count / 240; m.draw = (k) => geo.setDrawRange(0, Math.round(240 * clamp(k)) * per);
      return m;
    });
    /* the smoke: one instanced sphere per particle (stretched along its velocity) and a soft halo */
    const MAXP = HP.NSEED * 9;
    const core = w.instances(new T.SphereGeometry(1, 10, 8), new T.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 1, fog: false }), MAXP);
    const halo = w.instances(new T.SphereGeometry(1, 10, 8), new T.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.16, blending: T.AdditiveBlending, depthWrite: false, fog: false }), MAXP);
    core.castShadow = core.receiveShadow = halo.castShadow = halo.receiveShadow = false;
    const cTop = new T.Color(COL.accent), cBot = new T.Color(COL.data), cWhite = new T.Color('#f2eee6'), tmp = new T.Color();
    /* force arrows on the near face of the wing: pull above (out of the surface), push below (into it) */
    const zA = HP.HALF + 0.06, arrows = [];
    const addArrows = (pts, sign, stations) => {
      for (const u of stations) {
        const k = Math.round(u * (pts.length - 1)), s = fl.surfCp(pts, k);
        const cp = fl.cpAt(s.p[0] + s.n[0] * 0.05 * (pts === fl.upper ? 1 : 1), s.p[1] + s.n[1] * 0.05);
        if (cp == null) continue;
        if (Math.abs(cp) < 0.06) continue;
        const len = Math.min(1.1, 0.22 + Math.abs(cp) * 0.6);
        const suction = cp < 0;
        /* suction pulls the surface outwards; pressure pushes it inwards */
        const a = suction ? [s.p[0], s.p[1], zA] : [s.p[0] + s.n[0] * len, s.p[1] + s.n[1] * len, zA];
        const b = suction ? [s.p[0] + s.n[0] * len, s.p[1] + s.n[1] * len, zA] : [s.p[0] + s.n[0] * 0.02, s.p[1] + s.n[1] * 0.02, zA];
        const ar = w.arrow(a, b, { color: suction ? 'subject' : 'alert', radius: 0.03, glow: 0.7, grown: 0 });
        arrows.push({ ar, a, b, lag: arrows.length });
      }
    };
    /* outward normal from surfCp points out of the wing for the upper list (TE→LE, counter-clockwise) */
    addArrows(fl.upper, 1, [0.12, 0.22, 0.32, 0.42, 0.52, 0.62, 0.72, 0.8, 0.86, 0.9, 0.94]);
    addArrows(fl.lower, 1, [0.06, 0.12, 0.2, 0.3, 0.45, 0.6, 0.75]);
    const lift = w.arrow([0.1, 0.05, zA + 0.05], [0.1, 2.35, zA + 0.05], { color: 'accent', radius: 0.07, glow: 0.55, grown: 0 });
    /* downwash: arrows leaving the trailing edge along the flow */
    const dw = [];
    for (const y of [-0.55, -0.15, 0.3]) {
      const x0 = fl.TE[0] + 0.25, v = fl.velAt(x0, fl.TE[1] + y) || [1, -0.1], L = 0.9, n = Math.hypot(v[0], v[1]);
      dw.push(w.arrow([x0, fl.TE[1] + y, HP.HALF + 0.12], [x0 + (v[0] / n) * L, fl.TE[1] + y + (v[1] / n) * L - 0.08, HP.HALF + 0.12], { color: 'data', radius: 0.03, glow: 0.7, grown: 0 }));
    }
    /* air thrown down behind the wing, and the wing pushed up: one broad arrow each */
    const thrown = w.arrow([fl.TE[0] + 0.3, -0.45, HP.HALF + 0.12], [fl.TE[0] + 1.1, -2.2, HP.HALF + 0.12], { color: 'data', radius: 0.09, glow: 0.55, grown: 0 });

    const set = (mesh, i, x, y, z, vx, vy, r, stretch) => {
      const sp = Math.hypot(vx, vy), L = r * (1 + stretch * sp);
      mesh.set(i, [x, y, z], [L, r, r], [0, 0, Math.atan2(vy, vx)]);
    };
    return (t) => {
      const s = tunnelState(t), F = c.F(t);
      field.material.opacity = 0.75 * s.field;
      sMat.opacity = 0.55 * clamp(s.streams);
      const draw = tw(t, c.holds - 0.2, c.downward + 0.2, E.lin);
      sLines.forEach((m, i) => { m.visible = s.streams > 0.01; m.draw(t > c.push0 ? 1 : clamp(draw * 1.25 - (i % 3) * 0.08)); });
      arrows.forEach((o) => o.ar.grow(clamp(s.arrows * 1.6 - (o.lag % 9) * 0.06) * (1 - s.lift * 0.85)));
      lift.grow(E.out3(clamp(s.lift)));
      dw.forEach((a, i) => a.grow(clamp(s.downwash * 1.4 - i * 0.15)));
      thrown.grow(E.out3(clamp(s.thrown)));
      /* the smoke */
      let n = 0;
      const emit = (release, alpha, coloured, stretch) => {
        const tau = F - release;
        if (tau < 0 || tau > HP.TAU_MAX - 0.05 || alpha <= 0.01) return;
        const fadeIn = clamp(tau / 0.25), fadeOut = clamp((HP.TAU_MAX - 0.05 - tau) / 1.2);
        for (let i = 0; i < HP.NSEED && n < MAXP; i++) {
          const p = fl.at(i, tau); if (!p) continue;
          if (p[0] > 6.0) continue;
          const a = alpha * fadeIn * fadeOut;
          const r = 0.013 + 0.004 * hash(i * 7.1);
          const z = HP.HALF + 0.14 + (hash(i * 3.7) - 0.5) * 0.12;         // a sheet of smoke just in front of the wing's end face, as seen through the tunnel glass
          set(core, n, p[0], p[1], z, p[2], p[3], r, stretch);
          set(halo, n, p[0], p[1], z, p[2], p[3], r * 2.4, stretch * 0.6);
          if (coloured) tmp.copy(fl.top[i] ? cTop : cBot).lerp(cWhite, 1 - coloured); else tmp.copy(cWhite);
          tmp.multiplyScalar(a);
          core.setColorAt(n, tmp); halo.setColorAt(n, tmp);
          n++;
        }
      };
      if (s.train > 0.01) {
        const ph = s.trainPhase, k0 = Math.floor((F - ph - HP.TAU_MAX) / HP.PULSE), k1 = Math.floor((F - ph) / HP.PULSE);
        for (let k = k0; k <= k1; k++) emit(ph + k * HP.PULSE, 0.9 * s.train, 0.35, 0.18);
      }
      if (s.race > 0.01) emit(c.raceRelease, s.race, 1, 0.22);
      if (s.replay > 0.01) emit(c.replayRelease, s.replay, 1, 0.55);
      for (let i = n; i < MAXP; i++) { core.set(i, [0, -500, 0], 0.0001); halo.set(i, [0, -500, 0], 0.0001); }
      core.count = Math.max(1, n); halo.count = Math.max(1, n);
      core.commit(); halo.commit();
      if (core.instanceColor) core.instanceColor.needsUpdate = true;
      if (halo.instanceColor) halo.instanceColor.needsUpdate = true;
    };
  });
  return _TW;
}

/* the race's reference particles at time t, in world (x, y): for the bracket and the ghost dots */
function raceRefs(t, release) {
  const fl = hpFlow(), c = hpCues(), tau = c.F(t) - release;
  return { top: fl.at(fl.iTop, tau), bot: fl.at(fl.iBot, tau), tau };
}

/* the tunnel's standard framings */
const TUN = {
  wide:  { from: [-0.2, 0.4, 16.0], to: [0.1, -0.85, 0], fov: 40 },
  side:  { from: [0.0, 0.2, 13.5], to: [0.05, -0.65, 0], fov: 40 },
  close: { from: [0.1, 0.35, 12.0], to: [0.1, -0.45, 0], fov: 40 },
  three: { from: [4.4, 1.8, 14.0], to: [0.3, -0.7, 0], fov: 40 },
};

/* ---------------- the chalkboard ---------------- */
let _CW = null;
function chalkWorld() {
  if (_CW) return _CW;
  hpCues();
  _CW = world3d(async (T, w) => {
    const fl = hpFlow(), c = hpCues();
    /* the handwriting face, from the bundled fonts */
    try {
      await Promise.all([600, 700].map((wt) => new FontFace('Caveat', `url(assets/fonts/caveat/caveat-latin-${wt}-normal.woff2)`, { weight: String(wt) }).load().then((x) => document.fonts.add(x))));
    } catch (e) { /* falls back to the UI face */ }
    await w.lightRig('studio-dark', { floor: false, key: 2.4, rim: 3.2, keyDir: [-3, 5, 8], glow: [0, 0.3, -1] });
    w.ambient('#c9d4e0', 0.35);
    /* the classroom wall and the board */
    const wall = w.box([16, 10, 0.2], '#5f6a66', { at: [0, 0.6, -0.25], mat: { roughness: 0.95 } });
    wall.receiveShadow = true;
    const BW = 4.4, BH = 2.7, cv = document.createElement('canvas'); cv.width = 2200; cv.height = 1350;
    const tex = new T.CanvasTexture(cv); tex.colorSpace = T.SRGBColorSpace; tex.anisotropy = 8;
    const board = w.add(new T.Mesh(new T.BoxGeometry(BW, BH, 0.05), [w.mat('#22302a'), w.mat('#22302a'), w.mat('#22302a'), w.mat('#22302a'), new T.MeshStandardMaterial({ map: tex, roughness: 0.92 }), w.mat('#22302a')]));
    board.receiveShadow = true;
    const wood = '#6b4a2e';
    w.box([BW + 0.24, 0.12, 0.09], wood, { at: [0, BH / 2 + 0.06, 0.02] });
    w.box([BW + 0.24, 0.12, 0.09], wood, { at: [0, -BH / 2 - 0.06, 0.02] });
    w.box([0.12, BH + 0.24, 0.09], wood, { at: [-BW / 2 - 0.06, 0, 0.02] });
    w.box([0.12, BH + 0.24, 0.09], wood, { at: [BW / 2 + 0.06, 0, 0.02] });
    w.box([BW + 0.1, 0.05, 0.16], wood, { at: [0, -BH / 2 - 0.13, 0.1] });                        // the ledge
    w.cyl(0.012, 0.11, '#f3f1ea', { at: [-1.2, -BH / 2 - 0.095, 0.12], rot: [0, 0, Math.PI / 2] });  // chalk
    w.cyl(0.012, 0.07, '#f3f1ea', { at: [-1.02, -BH / 2 - 0.095, 0.14], rot: [0, 0.4, Math.PI / 2] });
    w.box([0.26, 0.05, 0.09], '#3b3f45', { at: [1.3, -BH / 2 - 0.08, 0.12] });                       // a duster
    /* drawing helpers in board pixels; the aerofoil sits in the middle third */
    const g = cv.getContext('2d'), ox = 1100, oy = 700, sc = 330;
    const P = (x, y) => [ox + x * sc, oy - y * sc];
    const chalk = (pts, k, width, col, seed) => {
      if (k <= 0 || pts.length < 2) return;
      const n = Math.max(2, Math.round(pts.length * clamp(k)));
      for (let pass = 0; pass < 3; pass++) {
        g.strokeStyle = col; g.globalAlpha = [0.55, 0.35, 0.25][pass]; g.lineWidth = width * [1, 0.7, 1.4][pass]; g.lineCap = 'round'; g.lineJoin = 'round';
        g.beginPath();
        for (let i = 0; i < n; i++) {
          const j = (hash2(seed + pass * 31, i) - 0.5) * 2.2;
          const [x, y] = pts[i]; if (i === 0) g.moveTo(x + j, y + j); else g.lineTo(x + j, y - j);
        }
        g.stroke();
      }
      g.globalAlpha = 1;
    };
    const say = (str, x, y, size, k, col = '#f1eee4', rot = 0) => {
      if (k <= 0) return;
      g.save(); g.translate(x, y); g.rotate(rot); g.font = `600 ${size}px Caveat, ${F.ui}`; g.fillStyle = col; g.textAlign = 'center';
      const wdt = g.measureText(str).width; g.beginPath(); g.rect(-wdt / 2 - 10, -size, (wdt + 20) * clamp(k), size * 1.4); g.clip();
      g.globalAlpha = 0.9; g.fillText(str, 0, 0); g.restore();
    };
    const map = (p) => P(p[0] / HP.S * 0.4, p[1] / HP.S * 0.4);
    const upper = fl.upper.slice().reverse().map(map), lower = fl.lower.map(map);                    // both LE → TE
    const LE = map(fl.LE), TE = map(fl.TE);
    const lead = []; for (let i = 0; i <= 20; i++) lead.push([lerp(LE[0] - 170, LE[0] - 18, i / 20), LE[1]]);
    const trail = []; for (let i = 0; i <= 20; i++) trail.push([lerp(TE[0] + 18, TE[0] + 170, i / 20), TE[1]]);
    const offset = (pts, d) => pts.map((p, i) => { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)], tx = b[0] - a[0], ty = b[1] - a[1], L = Math.hypot(tx, ty) || 1; return [p[0] + (ty / L) * d, p[1] - (tx / L) * d]; });
    const upPath = offset(upper, 34), loPath = offset(lower, -34);
    const at = (pts, u) => { const f = clamp(u) * (pts.length - 1), k = Math.min(pts.length - 2, Math.floor(f)); return [lerp(pts[k][0], pts[k + 1][0], f - k), lerp(pts[k][1], pts[k + 1][1], f - k)]; };
    const dot = (p, r, col) => { g.fillStyle = col; g.globalAlpha = 0.95; g.beginPath(); g.arc(p[0], p[1], r, 0, TAU); g.fill(); g.globalAlpha = 1; };
    return (t) => {
      g.fillStyle = '#1f2c27'; g.fillRect(0, 0, cv.width, cv.height);
      /* old chalk dust */
      for (let i = 0; i < 26; i++) { g.fillStyle = 'rgba(220,230,225,0.018)'; g.beginPath(); g.ellipse(hash(i) * 2200, hash(i + 50) * 1350, 160 + 200 * hash(i + 9), 60 + 60 * hash(i + 3), hash(i + 7) * 3, 0, TAU); g.fill(); }
      const t0 = c.myth0;
      chalk(upper, tw(t, t0, t0 + 1.2, E.lin), 10, '#f3f1ea', 1);
      chalk(lower, tw(t, t0 + 0.3, t0 + 1.3, E.lin), 10, '#f3f1ea', 2);
      chalk(lead, tw(t, t0 + 0.6, t0 + 1.4, E.lin), 4, '#f3f1ea', 3);
      /* "the curved top has farther to go": the top path drawn, longer */
      chalk(upPath, tw(t, c.curved - 0.2, c.farther + 0.5, E.lin), 8, COL.accent, 4);
      say('longer path', (LE[0] + TE[0]) / 2, Math.min(...upPath.map((p) => p[1])) - 44, 84, tw(t, c.farther - 0.1, c.farther + 0.6, E.lin), COL.accent);
      chalk(loPath, tw(t, c.curved, c.farther + 0.7, E.lin), 8, COL.data, 5);
      /* two dots split at the nose and meet at the tail together */
      const u = tw(t, c.hurries - 0.4, c.meet + 0.3, E.io2), pre = tw(t, c.curved - 0.6, c.hurries - 0.4, E.lin);
      if (u <= 0) dot(at(lead, pre), 24, '#f3f1ea');
      else { dot(at(upPath, u), 24, COL.accent); dot(at(loPath, u), 24, COL.data); }
      say('faster', (LE[0] + TE[0]) / 2 - 140, Math.min(...upPath.map((p) => p[1])) - 150, 72, tw(t, c.hurries - 0.1, c.hurries + 0.5, E.lin), COL.accent, -0.06);
      chalk(trail, tw(t, c.meet, c.back + 0.4, E.lin), 4, '#f3f1ea', 6);
      /* the tick where they meet */
      const tk = tw(t, c.meet + 0.15, c.meet + 0.55, E.lin);
      if (tk > 0) chalk([[TE[0] + 40, TE[1] - 90], [TE[0] + 70, TE[1] - 55], [TE[0] + 140, TE[1] - 170]], tk, 9, COL.good, 7);
      say('so: lift!', (LE[0] + TE[0]) / 2 + 60, Math.min(...upPath.map((p) => p[1])) - 250, 72, tw(t, c.back - 0.2, c.back + 0.5, E.lin), '#f1eee4', 0.04);
      tex.needsUpdate = true;
    };
  });
  return _CW;
}

/* ---------------- the Cessna 172 and the airspeed dial ---------------- */
/* a body lofted from measured stations: [x, top, bottom, half-width] (metres; nose at x = 0, y up from the ground) */
function hpLoft(T, st, seg = 28) {
  const smooth = (k, i) => { const n = st.length - 1, f = clamp(k) * n, j = Math.min(n - 1, Math.floor(f)), e = f - j, a = st[Math.max(0, j - 1)], b = st[j], c2 = st[j + 1], d = st[Math.min(n, j + 2)];
    const cr = (p0, p1, p2, p3, u) => 0.5 * (2 * p1 + (-p0 + p2) * u + (2 * p0 - 5 * p1 + 4 * p2 - p3) * u * u + (-p0 + 3 * p1 - 3 * p2 + p3) * u * u * u);
    return cr(a[i], b[i], c2[i], d[i], e); };
  const N = 90, pos = [], idx = [];
  for (let k = 0; k <= N; k++) {
    const u = k / N, x = smooth(u, 0), top = smooth(u, 1), bot = smooth(u, 2), hw = Math.max(0.001, smooth(u, 3)), cy = (top + bot) / 2, hh = Math.max(0.001, (top - bot) / 2);
    for (let j = 0; j <= seg; j++) {
      const a = (j / seg) * TAU, ca = Math.cos(a), sa = Math.sin(a), e = 2.6;
      const yy = Math.sign(ca) * Math.abs(ca) ** (2 / e), zz = Math.sign(sa) * Math.abs(sa) ** (2 / e);
      pos.push(x, cy + hh * yy, hw * zz);
    }
  }
  for (let k = 0; k < N; k++) for (let j = 0; j < seg; j++) { const a = k * (seg + 1) + j, b = a + seg + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
  return g;
}

let _PW = null;
const DIAL = { at: [40, 1.6, 0], r: 1.0, max: 800, a0: -225, a1: 45 };          // the dial: 0 … 800 km/h over 270°
function dialAngle(v) { return ((DIAL.a0 + (DIAL.a1 - DIAL.a0) * (v / DIAL.max)) * Math.PI) / 180; }
function planeWorld() {
  if (_PW) return _PW;
  hpCues();
  _PW = world3d(async (T, w) => {
    const fl = hpFlow(), c = hpCues();
    await w.lightRig('studio-dark', { floor: '#15181c', floorRoughness: 0.85, key: 3.0, rim: 6.5, keyDir: [-6, 8, 9], rimDir: [7, 5, -8], glow: [0.1, 0.2, -1], glowSize: 0.5, area: 9, pool: { at: [4, 0, 0], radius: 9, height: 30, intensity: 160 } });
    const white = w.mat('#e9ecef', { roughness: 0.5 }), stripe = w.mat(COL.accent, { roughness: 0.5 }), dark = w.mat('#20262e', { roughness: 0.35, metalness: 0.2 }), glassM = w.mat('#2b3a4a', { roughness: 0.15, metalness: 0.3 });
    const plane = w.group();
    /* fuselage: Cessna 172S, 8.28 m long, cabin roof ~1.98 m, measured from the three-view proportions */
    const st = [[0.0, 1.17, 1.05, 0.05], [0.12, 1.28, 0.92, 0.22], [0.5, 1.36, 0.78, 0.44], [1.1, 1.42, 0.72, 0.52], [1.55, 1.48, 0.7, 0.54],
      [2.25, 1.96, 0.7, 0.56], [3.2, 1.99, 0.72, 0.56], [3.9, 1.93, 0.78, 0.5], [5.0, 1.68, 0.96, 0.34], [6.4, 1.47, 1.1, 0.2], [7.7, 1.38, 1.18, 0.1], [8.15, 1.36, 1.22, 0.05]];
    const body = new T.Mesh(hpLoft(T, st), white); body.castShadow = body.receiveShadow = true; plane.add(body);
    /* a stripe along the side, and the windows */
    const stp = new T.Mesh(new T.BoxGeometry(6.6, 0.07, 1.16), stripe); stp.position.set(4.3, 1.1, 0); stp.scale.z = 1; plane.add(stp);
    for (const [x0, x1, ytop, ybot] of [[1.62, 2.2, 1.88, 1.42], [2.3, 3.0, 1.9, 1.42], [3.08, 3.75, 1.86, 1.48]]) {
      const shape = new T.Shape([new T.Vector2(x0, ybot), new T.Vector2(x1, ybot + 0.03), new T.Vector2(x1, ytop - 0.02), new T.Vector2(x0 + 0.12, ytop)]);
      for (const s of [-1, 1]) { const m = new T.Mesh(new T.ShapeGeometry(shape), glassM); m.position.z = s * 0.575; if (s < 0) m.rotation.y = Math.PI; plane.add(m); }
    }
    /* the wing: the same aerofoil family, 1.63 m chord, high on the cabin, 11.0 m span, 1.7° dihedral */
    const ch = 1.63, wsh = new T.Shape(fl.outline.map((p) => new T.Vector2(p[0] / 3.2 * ch, p[1] / 3.2 * ch)));
    const wgeo = new T.ExtrudeGeometry(wsh, { depth: 5.5, bevelEnabled: true, bevelThickness: 0.01, bevelSize: 0.01, bevelSegments: 2 });
    for (const s of [-1, 1]) {
      const m = new T.Mesh(wgeo, white); m.castShadow = true; m.position.set(2.85, 2.06, 0); m.rotation.set(-s * 0.03, 0, 0);
      m.scale.set(1, 1, s); plane.add(m);
    }
    /* struts from the lower fuselage to the wing, the fin, the stabiliser */
    for (const s of [-1, 1]) {
      const a = new T.Vector3(3.15, 0.85, s * 0.5), b = new T.Vector3(3.0, 1.98, s * 2.9), d = b.clone().sub(a);
      const m = new T.Mesh(new T.CylinderGeometry(0.035, 0.035, d.length(), 10), white); m.position.copy(a.clone().add(b).multiplyScalar(0.5));
      m.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), d.normalize()); m.castShadow = true; plane.add(m);
    }
    const fin = new T.Shape([new T.Vector2(6.6, 1.42), new T.Vector2(8.2, 1.36), new T.Vector2(8.28, 2.72), new T.Vector2(7.78, 2.72)]);
    const fg = new T.ExtrudeGeometry(fin, { depth: 0.08, bevelEnabled: true, bevelThickness: 0.02, bevelSize: 0.02, bevelSegments: 2 }); fg.translate(0, 0, -0.04);
    const fm = new T.Mesh(fg, white); fm.castShadow = true; plane.add(fm);
    const stab = new T.Mesh(new T.BoxGeometry(1.05, 0.06, 3.4), white); stab.position.set(7.65, 1.34, 0); stab.castShadow = true; plane.add(stab);
    /* landing gear, tricycle; propeller and spinner */
    for (const s of [-1, 1]) {
      const leg = new T.Mesh(new T.BoxGeometry(0.08, 0.95, 0.06), dark); leg.position.set(3.75, 0.5, s * 0.95); leg.rotation.x = s * 0.55; plane.add(leg);
      const wh = new T.Mesh(new T.CylinderGeometry(0.27, 0.27, 0.16, 24), dark); wh.rotation.x = Math.PI / 2; wh.position.set(3.75, 0.27, s * 1.24); wh.castShadow = true; plane.add(wh);
    }
    const nl = new T.Mesh(new T.CylinderGeometry(0.035, 0.035, 0.7, 8), dark); nl.position.set(0.75, 0.48, 0); plane.add(nl);
    const nw = new T.Mesh(new T.CylinderGeometry(0.2, 0.2, 0.12, 24), dark); nw.rotation.x = Math.PI / 2; nw.position.set(0.75, 0.2, 0); nw.castShadow = true; plane.add(nw);
    const spin = new T.Mesh(new T.ConeGeometry(0.17, 0.32, 24), w.mat('#c9ced4', { roughness: 0.35, metalness: 0.6 })); spin.rotation.z = Math.PI / 2; spin.position.set(-0.12, 1.11, 0); plane.add(spin);
    const prop = new T.Group(); prop.position.set(-0.05, 1.11, 0); plane.add(prop);
    for (const s of [-1, 1]) { const bl = new T.Mesh(new T.BoxGeometry(0.03, 0.95, 0.1), dark); bl.position.y = s * 0.47; prop.add(bl); }
    plane.position.set(0, 0, 0);
    w.contact(plane, { size: [10, 12], darkness: 1.3 });
    /* the dial: a round instrument standing on its own on the stage */
    const D = DIAL, dc = document.createElement('canvas'); dc.width = dc.height = 1024;
    { const g = dc.getContext('2d'), C0 = 512, R0 = 470;
      g.fillStyle = '#0d1014'; g.beginPath(); g.arc(C0, C0, 512, 0, TAU); g.fill();
      /* the Cessna's real arcs, converted to km/h: white flap range, green normal, yellow caution, red line at Vne 302 */
      const ang = (v) => dialAngle(v);
      const band = (v0, v1, col, r, wdt) => { g.strokeStyle = col; g.lineWidth = wdt; g.beginPath(); g.arc(C0, C0, r, ang(v0), ang(v1)); g.stroke(); };
      band(74, 157, '#f2f2f2', R0 - 70, 14); band(87, 238, '#3fcf6a', R0 - 48, 22); band(238, 302, '#f2c23a', R0 - 48, 22);
      g.strokeStyle = '#ff3b30'; g.lineWidth = 12; g.beginPath(); g.moveTo(C0 + Math.cos(ang(302)) * (R0 - 90), C0 + Math.sin(ang(302)) * (R0 - 90)); g.lineTo(C0 + Math.cos(ang(302)) * (R0 - 10), C0 + Math.sin(ang(302)) * (R0 - 10)); g.stroke();
      for (let v = 0; v <= D.max; v += 20) {
        const a = ang(v), big = v % 100 === 0, r1 = R0 - (big ? 70 : 40);
        g.strokeStyle = '#e8e8e8'; g.lineWidth = big ? 8 : 4; g.beginPath(); g.moveTo(C0 + Math.cos(a) * r1, C0 + Math.sin(a) * r1); g.lineTo(C0 + Math.cos(a) * R0, C0 + Math.sin(a) * R0); g.stroke();
        if (big) { g.fillStyle = '#f2f2f2'; g.font = `700 64px ${F.disp}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(String(v), C0 + Math.cos(a) * (R0 - 135), C0 + Math.sin(a) * (R0 - 135)); }
      }
      g.fillStyle = '#cfd5dc'; g.font = `600 54px ${F.ui}`; g.textAlign = 'center'; g.fillText('AIRSPEED', C0, C0 + 170); g.fillText('km/h', C0, C0 + 240);
    }
    const dt = new T.CanvasTexture(dc); dt.colorSpace = T.SRGBColorSpace; dt.anisotropy = 8;
    const dial = w.group({ at: D.at });
    const bez = new T.Mesh(new T.CylinderGeometry(D.r * 1.12, D.r * 1.16, 0.22, 64), w.mat('#2a2f36', { roughness: 0.4, metalness: 0.6 })); bez.rotation.x = Math.PI / 2; dial.add(bez);
    const faceM = new T.Mesh(new T.CircleGeometry(D.r, 96), new T.MeshStandardMaterial({ map: dt, roughness: 0.7 })); faceM.position.z = 0.112; dial.add(faceM);
    const ring = new T.Mesh(new T.TorusGeometry(D.r * 1.05, 0.06, 16, 96), w.mat('#9aa3ad', { roughness: 0.3, metalness: 0.9 })); ring.position.z = 0.12; dial.add(ring);
    const needle = new T.Group(); needle.position.z = 0.15; dial.add(needle);
    const nd = new T.Mesh(new T.BoxGeometry(D.r * 0.86, 0.045, 0.02), w.glow('#ffffff', 0.6)); nd.position.x = D.r * 0.38; needle.add(nd);
    const hub = new T.Mesh(new T.CylinderGeometry(0.08, 0.08, 0.05, 32), w.mat('#15181c')); hub.rotation.x = Math.PI / 2; hub.position.z = 0.17; dial.add(hub);
    const post = w.cyl(0.08, D.at[1] - 0.95, '#2a2f36', { at: [D.at[0], (D.at[1] - 0.95) / 2, -0.2] });
    void post;
    /* the two surfaces of the section, unrolled (drawn as overlays by the scene) */
    return (t) => {
      prop.rotation.x = t * 37;
      /* needle: rests at 0, the Cessna's cruise on "rule", then sweeps past the red line to 700 */
      const v = lerp(0, 226, tw(t, c.rule - 0.6, c.rule + 0.4)) + (700 - 226) * tw(t, c.seven - 0.2, c.stay - 0.1, E.io3);
      needle.rotation.z = -dialAngle(v) + Math.sin(t * 9) * 0.004 * tw(t, c.seven, c.stay);
    };
  });
  return _PW;
}

/* the Cessna wing section's surfaces, for the unrolling overlay: in plane-world coordinates (tip face, z = 5.5) */
function cessnaSection() {
  const fl = hpFlow(), ch = 1.63, f = (p) => [2.85 + p[0] / 3.2 * ch, 2.06 + p[1] / 3.2 * ch];
  return { upper: fl.upper.slice().reverse().map(f), lower: fl.lower.map(f), upperLen: fl.upperLen / 3.2 * ch, lowerLen: fl.lowerLen / 3.2 * ch };
}

/* ---------------- the A380 from above ---------------- */
let _AW = null;
const A3 = { tile: [-21.0, 0, 11.5], WT: 0.17 };                          // the lit square metre on the left wing (x span, z along the body)
function a380World() {
  if (_AW) return _AW;
  hpCues();
  _AW = world3d(async (T, w) => {
    const c = hpCues();
    await w.lightRig('studio-dark', { floor: '#24272b', floorRoughness: 0.85, key: 2.0, rim: 3.0, keyDir: [-30, 60, 25], rimDir: [40, 35, -40], area: 60, pool: { at: [0, 0, 0], radius: 60, height: 120, intensity: 2500 }, fogNear: 400, fogFar: 900 });
    w.ambient('#c7d3e3', 0.5);
    /* apron: concrete slabs, a yellow lead-in line */
    const slab = w.instances(new T.BoxGeometry(9.7, 0.05, 9.7), w.mat('#33373c', { roughness: 0.9 }), 400);
    let si = 0; for (let i = -10; i < 10; i++) for (let j = -10; j < 10; j++) slab.set(si++, [i * 10 + 5, 0.02, j * 10 + 5], [1, 1, 1], [0, 0, 0]);
    slab.commit(); slab.castShadow = false;
    w.box([0.4, 0.02, 160], '#d9b02c', { at: [0, 0.06, 0], mat: { roughness: 0.8 } });
    /* the A380: 72.7 m long, 79.75 m span; fuselage 7.14 m wide; wing LE sweep ~33.5°, root chord ~17.7 m */
    const ac = w.group({ at: [0, 6.0, 0] });
    const white = w.mat('#b4bbc3', { roughness: 0.7 }), grey = w.mat('#9aa3ad', { roughness: 0.5 });
    const st = [[0, 3.0, -3.0, 0.4], [2.5, 3.9, -3.3, 2.4], [7, 4.4, -3.55, 3.4], [14, 4.5, -3.6, 3.57], [50, 4.5, -3.6, 3.57], [60, 4.0, -2.8, 2.8], [68, 3.2, -1.2, 1.4], [72.7, 2.6, 0.2, 0.35]];
    const fus = new T.Mesh(hpLoft(T, st, 32), white); fus.rotation.y = -Math.PI / 2; fus.position.set(0, 0, -36); fus.castShadow = true; ac.add(fus);
    /* wings: a planform polygon (x across the span, z along the body, nose towards −z), thickened */
    const half = [[3.5, -6.5], [12, 1.0], [39.9, 17.0], [39.9, 21.0], [30, 20.0], [12, 13.5], [3.5, 11.5]];
    for (const s of [-1, 1]) {
      const sh = new T.Shape(half.map(([x, z]) => new T.Vector2(s * x, z)));
      const g = new T.ExtrudeGeometry(sh, { depth: 0.9, bevelEnabled: true, bevelThickness: 0.15, bevelSize: 0.15, bevelSegments: 2 });
      const m = new T.Mesh(g, white); m.rotation.x = Math.PI / 2; m.position.y = 0.2; m.castShadow = m.receiveShadow = true; ac.add(m);
      /* four engines: nacelles under the wing */
      for (const [x, z] of [[15.4, 2.4], [25.8, 9.6]]) { const n = new T.Mesh(new T.CylinderGeometry(1.5, 1.4, 7.5, 32), grey); n.rotation.x = Math.PI / 2; n.position.set(s * x, -1.4, z); n.castShadow = true; ac.add(n); }
      /* horizontal tail: 30.4 m span */
      const tail = new T.Shape([[1.5, 26.5], [15.2, 33.5], [15.2, 36.0], [1.5, 35.5]].map(([x, z]) => new T.Vector2(s * x, z)));
      const tg = new T.ExtrudeGeometry(tail, { depth: 0.4, bevelEnabled: true, bevelThickness: 0.08, bevelSize: 0.08, bevelSegments: 2 });
      const tm = new T.Mesh(tg, white); tm.rotation.x = Math.PI / 2; tm.position.y = 1.4; tm.castShadow = true; ac.add(tm);
    }
    const fin = w.box([0.6, 9, 9], '#eef1f4', { parent: ac, at: [0, 8.5, 31.5] }); fin.castShadow = true;
    w.contact(ac, { size: [90, 90], height: 12, darkness: 1.1, y: 0.05 });
    /* the lit square metre, and the weights that stack on it */
    const tileY = 6.0 + 0.2 + 0.18;
    const tile = w.box([1, 0.03, 1], 'accent', { at: [A3.tile[0], tileY, A3.tile[2]], glow: 1.2 });
    const edge = w.box([1.08, 0.02, 1.08], '#141414', { at: [A3.tile[0], tileY - 0.01, A3.tile[2]] });
    void edge;
    const blocks = [];
    for (let i = 0; i < 8; i++) blocks.push(w.box([0.8, A3.WT - 0.01, 0.62], '#2c3138', { at: [A3.tile[0], tileY + 0.02 + A3.WT * (i + 0.5), A3.tile[2]], mat: { roughness: 0.6, metalness: 0.5 } }));
    return (t) => {
      tile.material.emissiveIntensity = lerp(0, 1.6, tw(t, c.every - 0.4, c.metre)) + 0.4 * pulse(t, c.metre, 0.08, 0.6);
      tile.visible = t > c.takeoff;
      /* the weights drop in one by one between "six" and "kilograms" */
      blocks.forEach((b, i) => {
        const tl = lerp(c.six - 0.2, c.kilograms + 0.25, i / 7), k = tw(t, tl - 0.35, tl, E.in2);
        b.visible = t > tl - 0.35;
        b.position.y = tileY + 0.02 + A3.WT * (i + 0.5) + (1 - k) * 2.5;
      });
    };
  });
  return _AW;
}

/* a word or two pinned in the frame: coloured text on a dark plate, so it reads over any part of the
   tunnel (the glowing pressure field included). o: color (a role), size (52), alpha, align */
function hpLabel(ctx, str, x, y, o = {}) {
  const a = o.alpha == null ? 1 : clamp(o.alpha);
  if (a <= 0.003) return;
  const size = o.size || 52, wdt = measure(ctx, str, size, 900, F.disp), pad = size * 0.42, h = size * 1.45;
  const x0 = o.align === 'right' ? x - wdt - pad * 2 : o.align === 'left' ? x : x - wdt / 2 - pad;
  withAlpha(ctx, a, () => {
    fillRR(ctx, x0, y - h / 2, wdt + pad * 2, h, h * 0.24, 'rgba(10,12,16,0.78)');
    text(ctx, str, x0 + pad, y + size * 0.36, { size, weight: 900, family: F.disp, color: COL[o.color] || o.color || COL.ink });
  });
}
