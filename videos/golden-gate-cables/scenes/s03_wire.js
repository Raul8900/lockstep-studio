'use strict';
/* WIRE — how the cable is built in the air, one wire at a time.
   W1 "built the cables in the air": the camera drifts on from the crane-up over the empty span while a glowing line
      draws itself along the footwalk from shore to shore, where the cable will hang.
   W2 "a steel wire as thick as a pencil": on the anchorage stage, macro on a pencil and a short length of the wire
      lying side by side on the timber platform; WIRE and PENCIL pinned to each on their words.
   W3 "anchored in concrete on one shore": the loop of wire round the strand shoe, pinned into the concrete; the
      camera pulls back and up along the wire.
   W4 "a wheel carries a loop … other shore": one long follow move with the wheel from the San Francisco anchorage,
      up and over the south tower, across, over the north tower ("746 FT" pinned to its top) and down to Marin; its
      bright wire draws a line across the strait behind it. */
(window.SCENE_DEFS = window.SCENE_DEFS || []).push(function () {
  const M = GG_MAIN(), S = ggShoeMain();
  const c = {
    t0: beatOf('wire').t0 - 0.5, built: at('wire', 'built'), steel: at('wire', 'steel'), wire: at('wire', 'wire'), pencil: at('wire', 'pencil'),
    anchored: at('wire', 'anchored'), wheel: at('wire', 'wheel'), up: at('wire', 'up'), n746: at('wire', '746'), water: at('wire', 'water'),
    down: at('wire', 'down'), end: beatOf('wire').t1 + 0.45,
  };
  const bridge = ggMainWorld();
  sfx(c.built, 'swell', 0.35);
  sfx(c.steel - 0.25, 'whoosh', 0.4);
  sfx(c.anchored - 0.3, 'whoosh', 0.35);
  sfx(c.anchored + 0.2, 'thump', 0.4);
  sfx(c.wheel - 0.3, 'whoosh', 0.5);
  sfx(c.n746, 'pop', 0.5);
  sfx(c.down, 'whoosh', 0.4);

  /* W1: continues the problem beat's crane-up (same pose at the cut), drifting up and along the span */
  const P2 = { from: [GG_BARGE.cx - 28, 40, GG_BARGE.cz - GG_BARGE.len / 2 - 40], to: [120, 172, -10], fov: 50 };
  const cam1 = (t) => {
    const k = tw(t, c.t0, c.steel, E.ioSine);
    return { from: [P2.from[0] - 30 * k, P2.from[1] + 40 * k, P2.from[2] - 60 * k], to: [P2.to[0] + 60 * k, P2.to[1] - 10 * k, P2.to[2]], fov: 50 };
  };
  /* W2: macro on the pencil and the wire, a slow slide along them */
  const PC = GG_SHOE.pencil;
  const cam2 = (t) => {
    const k = tw(t, c.steel - 0.3, c.anchored - 0.2, E.ioSine);
    return { from: [PC[0] + lerp(-0.06, 0.02, k), PC[1] + 0.12, PC[2] + 0.3], to: [PC[0] + lerp(-0.03, 0.01, k), PC[1], PC[2]], fov: 34, focus: 0.32 };
  };
  /* W3: on the shoe with the wire round it, pulling back and rising along the wire's legs */
  const SH = GG_SHOE.shoe;
  const cam3 = (t) => {
    const k = tw(t, c.anchored - 0.3, c.wheel, E.ioSine);
    return { from: [SH[0] + lerp(0.25, 1.1, k), SH[1] + lerp(0.25, 1.1, k), lerp(1.9, 3.6, k)], to: [SH[0] + lerp(0.1, 1.0, k), SH[1] + lerp(0.0, 0.55, k), 0], fov: 42, focus: lerp(1.95, 3.7, k) };
  };
  /* W4: the long follow, a chase camera behind, above and to the Pacific side of the wheel: close as it leaves the
     anchorage, pulled far back and up over the span (the towers come toward the camera, they never whip across), close
     again as it comes down to Marin */
  const wheelP = (t) => { const x = M.runX(t); return [x, ggCableY(x) - GG.FLOOR + GG.TRAM - 2.2, -GG.CZ]; };
  const cam4 = (t) => {
    /* behind, above and to the Pacific side of the wheel, looking on along the span: the towers ahead stay in frame and
       come toward the camera one after the other; the glowing trail behind shows the path the loop took */
    const p = wheelP(t), k = tw(t, c.wheel - 0.25, c.end, E.ioSine);
    const d = lerp(200, 430, Math.sin(Math.PI * k) ** 0.7);
    return { from: [p[0] - 0.5 * d, p[1] + 0.3 * d, -GG.CZ - 0.8 * d], to: [p[0] + 0.05 * d, p[1] - 0.04 * d, -GG.CZ], fov: 50 };
  };
  /* the wheel's path drawn over the frame: the trail it has laid (bright) and the way still ahead (faint, dashed) */
  const pathY = (x) => ggCableY(x) - GG.FLOOR + GG.TRAM - 2.2;
  const trace = (ctx, v, x0, x1, style) => {
    const n = Math.max(2, Math.ceil(Math.abs(x1 - x0) / 10)), pts = [];
    for (let i = 0; i <= n; i++) { const x = lerp(x0, x1, i / n), q = v.project([x, pathY(x), -GG.CZ]); if (q[2] !== false) pts.push(q); }
    if (pts.length < 2) return;
    ctx.save(); ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.setLineDash(style.dash || []);
    ctx.globalCompositeOperation = style.add ? 'lighter' : 'source-over';
    ctx.strokeStyle = style.color; ctx.lineWidth = style.w;
    ctx.beginPath(); pts.forEach((q, i) => (i ? ctx.lineTo(q[0], q[1]) : ctx.moveTo(q[0], q[1]))); ctx.stroke();
    ctx.restore();
  };

  addScene('wire', function (ctx, t) {
    shots(ctx, t, [
      { at: c.t0, draw: (ctx, t) => { view3d(ctx, bridge, t, cam1, { motion: 'slow' }); } },
      { at: c.steel - 0.2, draw: (ctx, t) => {
        const v = view3d(ctx, S.world, t, cam2, { motion: 'slow', dof: true });
        if (!v) return;
        const out = 1 - tw(t, c.anchored - 0.45, c.anchored - 0.25);
        const wp = v.project([PC[0] + 0.1 * Math.cos(0.35), PC[1] - 0.0012, PC[2] - 0.1 * Math.sin(0.35)]);
        const pp = v.project([PC[0] - 0.02 * Math.cos(0.35) + 0.035 * Math.sin(0.35), PC[1] + 0.0037, PC[2] + 0.035 * Math.cos(0.35) + 0.02 * Math.sin(0.35)]);
        pointer(ctx, wp[0], wp[1], 780, wp[1] - 420, 'STEEL WIRE', { p: tw(t, c.wire - 0.1, c.wire + 0.4, E.out3) * out, color: COL.subject, size: 54, t });
        pointer(ctx, pp[0], pp[1], clamp(pp[0] - 60, 260, 820), pp[1] - 360, 'PENCIL', { p: tw(t, c.pencil - 0.1, c.pencil + 0.4, E.out3) * out, color: COL.accent, size: 54, t });
      } },
      { at: c.anchored - 0.3, draw: (ctx, t) => { view3d(ctx, S.world, t, cam3, { motion: 'slow', dof: true }); } },
      { at: c.wheel - 0.25, draw: (ctx, t) => {
        const v = view3d(ctx, bridge, t, cam4, { motion: 'fast' });
        if (!v) return;
        const wx = wheelP(t)[0], ta = tw(t, c.wheel - 0.1, c.wheel + 0.5, E.lin);
        trace(ctx, v, wx, GG.END, { color: rgba('#FFF4DC', 0.7 * ta), w: 4, dash: [14, 14] });
        trace(ctx, v, -GG.END, wx, { color: rgba(COL.accent, 0.22 * ta), w: 18, add: true });
        trace(ctx, v, -GG.END, wx, { color: rgba('#FFF4DC', 0.95 * ta), w: 3.5 });
        /* a soft glow on the wheel, so it reads however far off the camera is */
        const wq = v.project(wheelP(t));
        if (wq[2] !== false) {
          const g = ctx.createRadialGradient(wq[0], wq[1], 0, wq[0], wq[1], 70);
          g.addColorStop(0, 'rgba(255,240,210,0.55)'); g.addColorStop(1, 'rgba(255,240,210,0)');
          ctx.fillStyle = g; ctx.fillRect(wq[0] - 70, wq[1] - 70, 140, 140);
        }
        const top = v.project([GG.HALF, GG.TOWER + 3, -GG.CZ]);
        if (top[2] !== false && top[0] > 120 && top[0] < 1020) pointer(ctx, top[0], top[1], (top[0] < 540 ? Math.min(top[0] + 110, 690) : Math.max(top[0] - 110, 390)), top[1] + 190, '746 FT', { p: tw(t, Math.max(c.n746, c.water) - 0.1, Math.max(c.n746, c.water) + 0.5, E.out3), color: COL.accent, size: 76, t });
      } },
    ], { end: c.end });
  });
});
