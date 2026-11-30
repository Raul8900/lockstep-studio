'use strict';
/* OIL — "Below it, pistons push oil through tiny holes, turning that motion into heat."
   Down under the ball: the pistons pump as it swings (PISTON). On "push oil" a cut-open drawing of
   one piston slides in over the top of the picture: its head moves with the ball's swing and forces
   oil through three small holes; the oil warms from amber to glowing red and heat rises off the
   tube (OIL → HEAT on "heat"). */
(window.SCENE_DEFS = window.SCENE_DEFS || []).push(function () {
  const world = tpWorld();
  const M = tpMotion(), c = M.c;
  sfx(c.oil + 0.02, 'whoosh', 0.45);
  sfx(c.pistons, 'pop', 0.4);
  sfx(c.push - 0.15, 'slide', 0.35);
  sfx(c.holes - 0.05, 'tick', 0.4);
  sfx(c.heat - 0.3, 'riser', 0.35, { dur: 0.4 });
  sfx(c.heat, 'impact', 0.35, { pitch: 1.3 });

  /* the cut-open piston, drawn: a tube, oil, a head with three holes, a rod out to the ball */
  const X0 = 190, X1 = 820, YC = 560, HH = 78;          // tube inside: x X0..X1, y YC ± HH
  const HOLES = [-44, 0, 44];
  const headX = (t) => (X0 + X1) / 2 + 150 * clamp(M.d(t) / 3, -1, 1);
  const drawPiston = (ctx, t, p) => {
    const heat = M.heat(t);
    const hx = headX(t), v = (headX(t + 0.03) - headX(t - 0.03)) / 0.06;      // px a second
    const oil = mixToHex(TP.OIL, COL.alert, heat * 0.8);
    ctx.save();
    ctx.globalAlpha *= p;
    ctx.translate(0, (1 - E.out3(p)) * -60);
    /* the panel */
    ctx.save(); ctx.globalAlpha *= 0.9; ctx.fillStyle = COL.bg0;
    ctx.beginPath(); ctx.roundRect(110, 350, 860, 400, 36); ctx.fill(); ctx.restore();
    /* the oil, glowing as it heats */
    ctx.save();
    ctx.shadowColor = COL.alert; ctx.shadowBlur = 60 * heat;
    ctx.fillStyle = oil; ctx.fillRect(X0, YC - HH, X1 - X0, 2 * HH);
    ctx.restore();
    /* the tube walls (cut open: two thick lines and an end cap) */
    ctx.fillStyle = COL.ink;
    ctx.fillRect(X0 - 18, YC - HH - 16, X1 - X0 + 18, 16); ctx.fillRect(X0 - 18, YC + HH, X1 - X0 + 18, 16);
    ctx.fillRect(X0 - 18, YC - HH - 16, 18, 2 * HH + 32);
    ctx.fillRect(X1, YC - HH - 16, 12, 44); ctx.fillRect(X1, YC + HH - 28, 12, 44);
    /* the rod, out of the open end toward the ball */
    ctx.fillStyle = mixToHex(COL.ink, COL.bg0, 0.25);
    ctx.fillRect(hx, YC - 11, 950 - hx, 22);
    /* jets: oil squeezed through the holes, streaming out behind the moving head */
    const k = clamp(Math.abs(v) / 260), dir = v >= 0 ? -1 : 1, a0 = ctx.globalAlpha;
    if (k > 0.05) {
      ctx.fillStyle = mixToHex(oil, COL.ink, 0.55);
      for (const hy of HOLES) for (let i = 0; i < 9; i++) {
        const u = ((i / 9 + t * 2.3 + hy * 0.013) % 1 + 1) % 1;
        const x = hx + dir * (22 + u * 150 * k), y = YC + hy + 9 * Math.sin(u * 9 + hy) * u;
        const r = (7 - 5 * u) * (0.5 + 0.5 * k);
        ctx.globalAlpha = a0 * (1 - u) * k; ctx.beginPath(); ctx.arc(x, y, Math.max(0.5, r), 0, TAU); ctx.fill();
      }
      ctx.globalAlpha = a0;
    }
    /* the head, with its holes cut through */
    ctx.fillStyle = COL.ink;
    ctx.fillRect(hx - 18, YC - HH, 36, 2 * HH);
    ctx.fillStyle = oil;
    for (const hy of HOLES) ctx.fillRect(hx - 18, YC + hy - 7, 36, 14);
    /* heat rising off the tube */
    if (heat > 0.02) {
      ctx.strokeStyle = COL.alert; ctx.lineWidth = 6; ctx.lineCap = 'round';
      for (let j = 0; j < 4; j++) {
        const x = X0 + 90 + j * 150, u = ((t * 0.9 + j * 0.27) % 1);
        ctx.globalAlpha = a0 * heat * Math.sin(Math.PI * u);
        ctx.beginPath();
        for (let s = 0; s <= 12; s++) { const yy = YC - HH - 40 - s * 5 - u * 40; ctx.lineTo(x + 10 * Math.sin(s * 0.9 + t * 6 + j), yy); }
        ctx.stroke();
      }
      ctx.globalAlpha = a0;
    }
    /* labels */
    text(ctx, 'OIL', X0 + 24, YC + HH + 76, { size: 40, weight: 900, family: F.disp, color: TP.OIL });
    text(ctx, 'TINY HOLES', clamp(hx, 330, 750), YC + HH + 76, { size: 40, weight: 900, family: F.disp, color: COL.ink, align: 'center', alpha: tw(t, c.holes - 0.15, c.holes + 0.25, E.lin) * (1 - tw(t, c.heat - 0.4, c.heat - 0.1, E.lin)) });
    text(ctx, 'OIL → HEAT', CX, 440, { size: 60, weight: 900, family: F.disp, color: COL.alert, align: 'center', alpha: tw(t, c.heat - 0.15, c.heat + 0.3, E.lin) });
    ctx.restore();
  };

  addScene('oil', function (ctx, t) {
    const v = view3d(ctx, world, t, tpCam);
    if (!v) return;
    const [px, py] = v.project(tpPoint('piston', t));
    const panel = tw(t, c.push - 0.15, c.push + 0.25, E.lin) * (1 - tw(t, c.pay - 0.55, c.pay - 0.15, E.lin));
    pointer(ctx, px, py, 560, 900, 'PISTON', { p: tw(t, c.pistons - 0.1, c.pistons + 0.5, E.lin) * (1 - tw(t, c.heat + 0.3, c.heat + 0.6, E.lin)), t, color: 'subject' });
    if (panel > 0) drawPiston(ctx, t, panel);
  });
});
