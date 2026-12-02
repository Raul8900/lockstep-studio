'use strict';
/* DROP — "But his platform dropped only a few inches, and stopped. He bowed. "All safe, gentlemen, all safe.""
   From the floor, looking up: the rope parts high above, the platform drops and stops dead. Beside
   the right-hand bar, a brass measure of the drop and "A FEW INCHES". On "bowed" the top hat tips. */
(window.SCENE_DEFS = window.SCENE_DEFS || []).push(function () {
  const world = otWorld();
  const M = otMotion(), c = M.c;
  const dc = c.dropped - 0.2, tc = dc + Math.sqrt(2 * OT.DROP / 9.8);
  sfx(c.drop + 0.02, 'whoosh', 0.35);
  sfx(dc, 'rip', 0.4);
  sfx(tc, 'lock', 0.7, { pitch: 0.75 });
  sfx(tc + 0.02, 'impact', 0.4, { pitch: 0.7 });
  sfx(c.few - 0.05, 'tick', 0.35);
  sfx(c.safe, 'chime', 0.25);
  addScene('drop', function (ctx, t) {
    const v = view3d(ctx, world, t, otCam);
    if (!v) return;
    /* the measure: the dog's height before and after, on the bar */
    const pm = tw(t, c.few - 0.35, c.few + 0.15, E.lin), fade = 1 - tw(t, c.bowed - 0.7, c.bowed - 0.3, E.lin);
    if (pm > 0 && fade > 0) {
      const x = OT.POST_X - 0.12;
      const a = v.project([x, OT.Y0, 1.1]), b = v.project([x, OT.Y0 - OT.DROP, 1.1]);
      withAlpha(ctx, fade, () => {
        polyline(ctx, [[a[0], a[1]], [lerp(a[0], b[0], E.out3(pm)), lerp(a[1], b[1], E.out3(pm))]], COL.accent, 10, 1);
        for (const p of [a, b]) polyline(ctx, [[p[0] - 30, p[1]], [p[0] + 30, p[1]]], COL.accent, 8, pm);
      });
      stamp(ctx, 'A FEW INCHES', CX, 470, { p: tw(t, c.few - 0.1, c.few + 0.5, E.lin) * fade, color: 'accent', size: 120 });
    }
  }, { type: 'cut' });
});
