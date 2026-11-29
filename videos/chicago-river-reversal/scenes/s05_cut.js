'use strict';
/* CUT — "So they cut through it: a canal twenty-eight miles long, dug below the level of the lake.
   Now the lake was the high ground. And water runs downhill." (held 1.6 s)
   The ground cut open along the canal's line: the lake on the right, the dashed lake level carried
   inland, the canal dug down below it, then the lake water running in and downhill to the west. */
(window.SCENE_DEFS = window.SCENE_DEFS || []).push(function () {
  const c = { start: beatOf('cut').t0 - 0.5, cut: at('cut', 'cut'), miles: at('cut', 'twenty-eight'), dug: at('cut', 'dug'), below: at('cut', 'below'),
    lake: at('cut', 'lake'), high: at('cut', 'high'), down: at('cut', 'downhill'), end: beatOf('dig').t0 - 0.5 };
  const world = sectionWorld();
  sfx(c.start, 'whoosh', 0.45);
  sfx(c.dug - 0.2, 'rip', 0.35);
  sfx(c.high, 'swell', 0.5);
  addScene('cut', function (ctx, t) {
    const v = view3d(ctx, world, t, camPath(t, [
      [c.start, { from: [3.2, 3.0, 9.0], to: [-1.2, -0.5, 0], fov: 40 }],
      [c.below, { from: [2.4, 3.0, 9.6], to: [-2.0, -0.6, 0], fov: 40 }],
      [c.high, { from: [1.6, 3.1, 9.8], to: [-2.6, -0.8, 0], fov: 40 }],
      [c.end, { from: [-0.6, 3.4, 10.2], to: [-4.0, -1.2, 0], fov: 41 }],
    ]));
    if (!v) return;
    withAlpha(ctx, 1 - tw(t, c.below - 0.4, c.below), () => bigNumber(ctx, 28, CX, 360, { p: tw(t, c.miles - 0.2, c.miles + 0.6, E.lin), suffix: ' MILES', count: false, color: 'accent', size: 150,
      label: 'of canal, through the ridge' }));
    const lp = v.project(secP([-1.8, 0, SEC.D / 2 + 0.03]));
    pointer(ctx, lp[0], lp[1], 330, 640, 'LAKE LEVEL', { p: tw(t, c.below - 0.1, c.below + 0.5, E.lin) * (1 - tw(t, c.down + 1.0, c.down + 1.4)), color: 'accent', size: 40 });
  });
});
