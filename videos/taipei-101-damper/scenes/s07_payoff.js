'use strict';
/* PAYOFF — "It cuts the tower's sway by up to 40 percent. And its biggest test came when"
   Far out again: the tower rocking, and a red ghost of the same tower without the damper rocking
   wider. 40% lands on "40" and holds. Then the camera sweeps back to the opening frame, the ball
   swinging inside the cut, and the first line completes the sentence. */
(window.SCENE_DEFS = window.SCENE_DEFS || []).push(function () {
  const world = tpWorld();
  const M = tpMotion(), c = M.c;
  sfx(c.pay + 0.02, 'whoosh', 0.5);
  sfx(c.forty - 0.5, 'riser', 0.4, { dur: 0.5 });
  sfx(c.forty - 0.02, 'impact', 0.65);
  sfx(c.and - 0.2, 'whoosh', 0.45);
  sfx(M.strikes[2], 'impact', 0.45, { pitch: 0.55 });
  addScene('payoff', function (ctx, t) {
    const v = view3d(ctx, world, t, tpCam);
    if (!v) return;
    const out = 1 - tw(t, c.and - 0.3, c.and + 0.2, E.lin);
    bigNumber(ctx, 40, CX, 470, { p: tw(t, c.forty - 0.6, c.forty + 0.4, E.lin) * out, suffix: '%', size: 240, color: 'accent', t, hit: c.forty, label: 'LESS SWAY' });
    const g = M.ghostOn(t) * out;
    if (g > 0.05) {
      const [gx] = v.project([TP.GHOST_X, 120, 0]);
      const [rx] = v.project([0, 120, 0]);
      withAlpha(ctx, g, () => {
        for (const [x, wd] of [[clamp(gx, 190, 890), 290], [clamp(rx, 190, 890), 220]]) {
          ctx.save(); ctx.globalAlpha *= 0.85; ctx.fillStyle = COL.bg0;
          ctx.beginPath(); ctx.roundRect(x - wd / 2, 812, wd, 64, 16); ctx.fill(); ctx.restore();
        }
        text(ctx, 'NO DAMPER', clamp(gx, 190, 890), 860, { size: 42, weight: 900, family: F.disp, color: COL.alert, align: 'center' });
        text(ctx, 'WITH IT', clamp(rx, 190, 890), 860, { size: 42, weight: 900, family: F.disp, color: COL.accent, align: 'center' });
      });
    }
  });
});
