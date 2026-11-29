'use strict';
/* MISSOURI — "Downstream, Missouri sued, claiming fifteen hundred tons of filth a day. The Supreme
   Court threw the case out."
   Pull up and away: the canal, the Des Plaines, the Illinois and the Mississippi down to St. Louis
   (schematic, not to scale); brown blocks ride the current; the case is stamped out. */
(window.SCENE_DEFS = window.SCENE_DEFS || []).push(function () {
  const c = { start: beatOf('missouri').t0 - 0.5, down: at('missouri', 'downstream'), sued: at('missouri', 'sued'), tons: at('missouri', 'fifteen'),
    court: at('missouri', 'supreme'), out: at('missouri', 'out'), end: beatOf('today').t0 - 0.5 };
  const world = chicagoWorld();
  sfx(c.start, 'whoosh', 0.55);
  sfx(c.tons, 'thump', 0.55);
  sfx(c.out, 'stamp', 0.7);
  addScene('missouri', function (ctx, t) {
    const v = view3d(ctx, world, t, camPath(t, [
      [c.start, { from: [3.5, 14, -4], to: [-12, 0, 12], fov: 44 }],
      [c.sued, { from: [14, 62, -22], to: [-50, 0, 72], fov: 44 }],
      [c.end, { from: [12, 64, -24], to: [-52, 0, 74], fov: 44 }],
    ]));
    if (!v) return;
    const sp = v.project([STL[0], 8.5, STL[2]]);
    nameTag(ctx, 'ST. LOUIS', 'Missouri', Math.min(W - 360, Math.max(80, sp[0] + 60)), Math.min(980, Math.max(640, sp[1] + 40)), { p: tw(t, c.sued - 0.2, c.sued + 0.4, E.lin) });
    bigNumber(ctx, 1500, CX, 360, { p: tw(t, c.tons - 0.2, c.tons + 0.8, E.lin), from: 0, color: 'alert', size: 170, suffix: ' TONS',
      label: 'of filth a day, Missouri claimed', t, hit: c.tons });
    stamp(ctx, 'CASE DISMISSED', CX, 920, { p: tw(t, c.out - 0.05, c.out + 0.4, E.lin), color: 'alert', size: 96, angle: -0.08 });
  });
});
