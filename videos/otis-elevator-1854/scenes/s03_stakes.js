'use strict';
/* STAKES — "Back then, when a hoist rope snapped, the platform simply fell. Workers didn't trust them."
   An old hoist with no brake, side on: its rope snaps on "snapped", the platform falls the whole way
   and smashes in dust and splinters. A slow push in on the wreck on "Workers". */
(window.SCENE_DEFS = window.SCENE_DEFS || []).push(function () {
  const world = otWorld();
  const M = otMotion(), c = M.c;
  sfx(c.stakes + 0.02, 'whoosh', 0.4);
  sfx(c.snapped - 0.05, 'rip', 0.55, { pitch: 1.1 });
  sfx(M.crashT(), 'impact', 0.8, { pitch: 0.55 });
  sfx(M.crashT() + 0.03, 'thump', 0.5);
  addScene('stakes', function (ctx, t) {
    const v = view3d(ctx, world, t, otCam);
    if (!v) return;
    const p = tw(t, c.hoist - 0.3, c.hoist + 0.3, E.lin) * (1 - tw(t, c.fell - 0.1, c.fell + 0.3, E.lin));
    if (p > 0) {
      const a = v.project([OT.OLD[0] + 1.0, OT.OLD_Y0 + 1.6, OT.OLD[2]]);
      pointer(ctx, a[0], a[1], 640, 430, 'NO BRAKE', { p, t, color: 'alert' });
    }
  });
});
