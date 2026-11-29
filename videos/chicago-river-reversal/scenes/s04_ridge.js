'use strict';
/* RIDGE — "But just west of the city ran a ridge only about fifteen feet high. One side drained to
   the lake. The other, to the Mississippi."
   The ground cut open along the line the canal will take: the lake on the right, the plain, the low
   ridge (height exaggerated, and said so), the Des Plaines valley on the left. Rain falls on the
   ridge; the run-off splits: right to the lake, left toward the Mississippi. */
(window.SCENE_DEFS = window.SCENE_DEFS || []).push(function () {
  const c = { start: beatOf('ridge').t0 - 0.5, ridge: at('ridge', 'ridge'), fifteen: at('ridge', 'fifteen'), one: at('ridge', 'one'),
    lake: at('ridge', 'lake'), other: at('ridge', 'other'), miss: at('ridge', 'mississippi'), end: beatOf('cut').t0 - 0.5 };
  const world = sectionWorld();
  sfx(c.start, 'whoosh', 0.5);
  sfx(c.fifteen, 'blip', 0.5);
  sfx(c.one - 0.3, 'swell', 0.3);
  addScene('ridge', function (ctx, t) {
    const v = view3d(ctx, world, t, camPath(t, [
      [c.start, { from: [0.6, 3.4, 12.5], to: [-1.6, 0.45, 0], fov: 40 }],
      [c.fifteen, { from: [-1.4, 3.2, 11.5], to: [-3.4, 0.55, 0], fov: 40 }],
      [c.end, { from: [-1.0, 3.6, 13.5], to: [-2.6, 0.35, 0], fov: 40 }],
    ]));
    if (!v) return;
    const kb = tw(t, c.fifteen - 0.3, c.fifteen + 0.4, E.lin);
    if (kb > 0) {                                        // a height bracket: lake level to the crest
      const top = v.project(secP([-7.6, secGround(-7.6), SEC.D / 2])), base = v.project(secP([-7.6, 0, SEC.D / 2]));
      const x = top[0] + 70;
      ctx.save(); ctx.globalAlpha = kb; ctx.strokeStyle = COL.accent; ctx.lineWidth = 6;
      ctx.beginPath(); ctx.moveTo(x - 22, top[1]); ctx.lineTo(x, top[1]); ctx.lineTo(x, base[1]); ctx.lineTo(x - 22, base[1]); ctx.stroke(); ctx.restore();
      text(ctx, '≈15 FT', x + 18, (top[1] + base[1]) / 2 + 24, { size: 66, weight: 900, family: F.disp, color: COL.accent, alpha: kb, stroke: 'rgba(0,0,0,0.6)', strokeW: 10 });
    }
    text(ctx, 'heights exaggerated', W - 70, 1100, { size: 26, weight: 500, color: 'rgba(255,255,255,0.85)', align: 'right', alpha: win(t, c.ridge, c.end, 0.4, 0.3), stroke: 'rgba(0,0,0,0.5)', strokeW: 4 });
    const kl = tw(t, c.lake - 0.4, c.lake + 0.3, E.lin), km = tw(t, c.miss - 0.4, c.miss + 0.3, E.lin);
    text(ctx, 'TO THE LAKE →', W - 80, 430, { size: 58, weight: 900, family: F.disp, color: COL.subject, align: 'right', alpha: kl, stroke: 'rgba(0,0,0,0.6)', strokeW: 9 });
    text(ctx, '← TO THE MISSISSIPPI', 80, 520, { size: 58, weight: 900, family: F.disp, color: COL.subject, align: 'left', alpha: km, stroke: 'rgba(0,0,0,0.6)', strokeW: 9 });
  });
});
