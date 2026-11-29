'use strict';
/* TYPHOID — "In one year, typhoid killed nearly two thousand people here."
   Back over the city: about 2,000 small red markers rise across the blocks (1891: 1,997 deaths). */
(window.SCENE_DEFS = window.SCENE_DEFS || []).push(function () {
  const c = { start: beatOf('typhoid').t0 - 0.5, ty: at('typhoid', 'typhoid'), two: at('typhoid', 'two'), end: beatOf('ridge').t0 - 0.5 };
  const world = chicagoWorld();
  sfx(c.start, 'whoosh', 0.35);
  sfx(c.two, 'thump', 0.6);
  addScene('typhoid', function (ctx, t) {
    view3d(ctx, world, t, camPath(t, [
      [c.start, { from: [-1.0, 3.6, 5.4], to: [-2.2, 0.0, 0.6], fov: 40 }],
      [c.end, { from: [-1.4, 2.7, 4.2], to: [-2.3, 0.0, 0.4], fov: 40 }],
    ], { ease: E.lin }));
    bigNumber(ctx, 2000, CX, 470, { p: tw(t, c.two - 0.2, c.two + 0.8, E.lin), prefix: '≈', from: 0, color: 'alert', size: 200,
      label: 'typhoid deaths in a single year', t, hit: c.two });
  });
});
