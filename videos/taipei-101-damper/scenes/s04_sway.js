'use strict';
/* SWAY — "Strong wind shoves a skyscraper sideways. It springs back, overshoots, and keeps rocking."
   Far out, the whole tower in the storm, side on. A gust (lightning, the rain slanting) shoves it
   over; it springs back past upright and keeps rocking (the sway is exaggerated so it reads). */
(window.SCENE_DEFS = window.SCENE_DEFS || []).push(function () {
  const world = tpWorld();
  const M = tpMotion(), c = M.c;
  sfx(c.sway + 0.02, 'whoosh', 0.5);
  sfx(c.shoves - 0.25, 'swell', 0.45, { dur: 0.6 });
  sfx(M.strikes[1], 'impact', 0.55, { pitch: 0.5 });
  sfx(c.springs, 'whoosh', 0.3, { pitch: 0.8 });
  sfx(c.over, 'whoosh', 0.25, { pitch: 0.7 });
  addScene('sway', function (ctx, t) {
    const v = view3d(ctx, world, t, tpCam);
    if (!v) return;
    /* the wind: an arrow from the left at the tower's upper half */
    const [tx, ty] = v.project(tpPoint('mid', t));
    const p = tw(t, c.shoves - 0.35, c.shoves + 0.35, E.lin) * (1 - tw(t, c.springs, c.springs + 0.4, E.lin));
    arrowTo(ctx, 110, ty - 260, tx - 120, ty - 200, { p, color: 'ink', lw: 12, bend: 0.12 });
    if (p > 0) withAlpha(ctx, clamp(p * 2), () => text(ctx, 'WIND', 120, ty - 300, { size: 46, weight: 900, family: F.disp, color: '#FFFFFF' }));
  });
});
