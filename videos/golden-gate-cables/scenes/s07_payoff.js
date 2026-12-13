'use strict';
/* PAYOFF — on "Laid end to end" a bright wire runs off the cable on the footwalk and climbs into the evening sky, the
   camera tilting up after it; on "the wire" we are in space over the San Francisco coast with the same wire leaving
   it, and the camera pulls far back while the wire wraps the Earth: one turn, two, three ("1×", "2×", "3×"), finished
   on "three times" and a little more; held on the wrapped Earth. */
(window.SCENE_DEFS = window.SCENE_DEFS || []).push(function () {
  const c = {
    t0: beatOf('payoff').t0 - 0.5, laid: at('payoff', 'laid'), the: at('payoff', 'the'), wire: at('payoff', 'wire'), wrap: at('payoff', 'wrap'),
    earth: at('payoff', 'earth'), three: at('payoff', 'three'), times: at('payoff', 'times'), end: beatOf('loop').t0 - 0.5,
  };
  const cut = c.the - 0.05;
  /* the turns of the wire round the Earth: accelerating a little, the third turn closing on "three" */
  const TK = [[cut + 0.05, 0], [cut + 1.1, 1], [c.earth - 0.05, 2], [c.three, 3], [c.times + 0.3, GG_EARTH.TURNS]];
  const turns = (t) => {
    if (t <= TK[0][0]) return 0;
    for (let i = 1; i < TK.length; i++) if (t < TK[i][0]) {
      const k = prog(t, TK[i - 1][0], TK[i][0]), e = i === 1 ? E.in2(k) * 0.35 + k * 0.65 : i === TK.length - 1 ? E.out3(k) : k;
      return lerp(TK[i - 1][1], TK[i][1], e);
    }
    return GG_EARTH.TURNS;
  };
  const spin = (t) => 0.1 * (t - cut);
  /* where the camera ends: above the wrap's plane, a quarter turn east of San Francisco, so the bands cross the face */
  const U = GG_EARTH.U, V = GG_EARTH.V, A = GG_EARTH.A;
  const nrm = (p) => { const l = Math.hypot(...p); return p.map((x) => x / l); };
  const add = (...ps) => [0, 1, 2].map((k) => ps.reduce((s, [w, p]) => s + w * p[k], 0));
  const endDir = nrm(add([0.3, A], [0.95, V], [0.1, U]));
  const startDir = nrm(add([1, U], [-0.2, V], [0.12, A]));
  /* the sun: from the camera's upper left at the end */
  const fwd = endDir.map((x) => -x), right = nrm([fwd[1] * 0 - fwd[2] * 1, fwd[2] * 0 - fwd[0] * 0, fwd[0] * 1 - fwd[1] * 0]);
  const sun = nrm(add([1, endDir], [-0.95, right], [0.45, [0, 1, 0]]));
  const earthW = ggEarthWorld({ key: 'earth', wire: turns, spin, sun });
  const bridge = GG_LATE.world;
  sfx(c.laid - 0.1, 'riser', 0.5);
  sfx(cut, 'whoosh', 0.8);
  sfx(TK[1][0], 'tick', 0.6); sfx(TK[2][0], 'tick', 0.6); sfx(TK[3][0], 'impact', 0.8);

  /* ---- the bridge: a wire leaving the cable and climbing into the sky ---- */
  const Z = -GG.CZ, wy = (x) => ggCableY(x) - GG.FLOOR + 0.55 + 2 * 0.46 + 0.04;
  /* the path: along the cable up to the north tower's saddle, then off its top into the sky */
  const sky = (u) => {
    if (u < 0.45) { const x = lerp(232, 640, u / 0.45); return [x, wy(x), Z]; }
    const s = (u - 0.45) / 0.55; return [640 + 520 * s, wy(640) + 240 * s + 1300 * s * s, Z - 40 * s];
  };
  const headU = (t) => lerp(0.02, 1, tw(t, c.t0 + 0.15, cut + 0.05, E.in2));
  const eye = ggFloor(212, -1, -1.3, 1.65);
  const bridgeCam = (t) => {
    const k = tw(t, c.t0, cut + 0.1, E.ioSine);
    return { from: [eye[0] - 2 * k, eye[1] + 0.6 * k, eye[2] - 1.2 * k], to: [lerp(640, 820, k), lerp(205, 470, k), Z], fov: 50 };
  };
  const drawSkyWire = (ctx, v, t) => {
    const u1 = headU(t), n = 160, cp = v.camera.position, f = (H / 2) / Math.tan((50 * Math.PI) / 360);
    let prev = null;
    ctx.save(); ctx.lineCap = 'round';
    for (let i = 0; i <= n; i++) {
      const u = (u1 * i) / n, p = sky(u), q = v.project(p);
      if (!q[2]) { prev = null; continue; }
      const d = Math.hypot(p[0] - cp.x, p[1] - cp.y, p[2] - cp.z), lw = clamp((f * 0.05) / d, 1.8, 12);
      if (prev) {
        ctx.globalCompositeOperation = 'lighter';
        ctx.strokeStyle = rgba(COL.accent, 0.12); ctx.lineWidth = lw * 5; ctx.beginPath(); ctx.moveTo(prev[0], prev[1]); ctx.lineTo(q[0], q[1]); ctx.stroke();
        ctx.globalCompositeOperation = 'source-over';
        ctx.strokeStyle = rgba(COL.ink, 0.95); ctx.lineWidth = lw; ctx.beginPath(); ctx.moveTo(prev[0], prev[1]); ctx.lineTo(q[0], q[1]); ctx.stroke();
      }
      prev = q;
    }
    ctx.restore();
    if (prev) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; glow(ctx, prev[0], prev[1], 40, COL.accent, 0.6); glow(ctx, prev[0], prev[1], 13, COL.ink, 0.95); ctx.restore(); }
  };

  /* ---- space: from just over the coast to the whole Earth ---- */
  const earthCam = (t) => {
    const k = tw(t, cut, c.times + 0.2, E.ioSine);
    const dist = Math.exp(lerp(Math.log(1.42), Math.log(6.2), k));
    const dir = nrm(add([1 - k, startDir], [k, endDir]));
    const look = add([1 - k, add([0.92, U], [0.42, V])], [k, [0, 0, 0]]);
    return { from: dir.map((x) => x * dist), to: look, fov: 40 };
  };

  addScene('payoff', function (ctx, t) {
    shots(ctx, t, [
      { at: c.t0, draw: (ctx, t) => { const v = view3d(ctx, bridge, t, bridgeCam, { motion: 'slow' }); if (v) drawSkyWire(ctx, v, t); } },
      { at: cut, cut: 'flash', draw: (ctx, t) => {
        view3d(ctx, earthW, t, earthCam, { motion: 'slow' });
        const s = turns(t), n = Math.floor(s + 1e-3);
        if (n >= 1) {
          const hit = TK[Math.min(3, n)][0];
          bigNumber(ctx, n, CX, 372, { p: prog(t, TK[1][0] - 0.02, TK[1][0] + 0.8), count: false, suffix: '×', size: 170, color: 'accent', t, hit, label: n >= 3 ? 'AROUND THE EARTH' : null });
        }
      } },
    ], { end: c.end });
  });
});
