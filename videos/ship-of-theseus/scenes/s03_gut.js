'use strict';
/* GUT — "Until not one original plank was left. It never left, so it's still the same ship."
   The last old planks go; the whole hull is pale and new, still moored at the same quay ("0").
   Stamp "SAME SHIP" on "same". */
(window.SCENE_DEFS = window.SCENE_DEFS || []).push(function () {
  const world = shWorld();
  const M = shMotion(), c = M.c;
  sfx(c.gut + 0.02, 'whoosh', 0.25);
  sfx(c.same, 'stamp', 0.5);
  addScene('gut', function (ctx, t) {
    view3d(ctx, world, t, shCamAt);
    oldCounter(ctx, t, M, c);
    stamp(ctx, 'SAME SHIP', CX, 430, { p: tw(t, c.same - 0.1, c.same + 0.3, E.lin), color: 'good', size: 110, angle: -0.07 });
  }, { type: 'cut' });
});
