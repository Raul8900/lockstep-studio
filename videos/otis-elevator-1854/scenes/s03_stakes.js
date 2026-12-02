'use strict';
/* STAKES — "Back then, if a hoist rope snapped, the platform just fell."
   An ordinary hoist with no brake, a worker beside it loading sacks; its rope snaps on "snapped",
   the worker jumps back, the platform falls the whole way and smashes in dust and splinters. */
(window.SCENE_DEFS = window.SCENE_DEFS || []).push(function () {
  const world = otWorld();
  const M = otMotion(), c = M.c;
  sfx(c.stakes + 0.02, 'whoosh', 0.4);
  sfx(c.snapped - 0.05, 'rip', 0.55, { pitch: 1.1 });
  sfx(M.crashT(), 'impact', 0.85, { pitch: 0.55 });
  sfx(M.crashT() + 0.03, 'thump', 0.5);
  addScene('stakes', function (ctx, t) {
    const v = view3d(ctx, world, t, otCam);
    if (!v) return;
    const p = tw(t, c.hoist - 0.3, c.hoist + 0.3, E.lin) * (1 - tw(t, c.snapped - 0.1, c.snapped + 0.1, E.lin));
    if (p > 0) {
      const a = v.project([OT.OLD[0] + 1.0, OT.OLD_Y0 + 1.6, OT.OLD[2]]);
      pointer(ctx, a[0], a[1], 640, 430, 'NO BRAKE', { p, t, color: 'alert' });
    }
  }, { type: 'cut' });
});
