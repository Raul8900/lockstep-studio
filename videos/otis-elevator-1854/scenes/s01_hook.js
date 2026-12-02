'use strict';
/* HOOK — "Elisha Otis stood on a platform high above a crowd in 1854, then had its rope cut with an axe."
   Frame 0: the axe blade already half through the rope above the crosshead; in slow motion the rope
   parts, the spring snaps flat, the platform drops a few inches and catches on the teeth. Then the
   camera cranes up and back to show how high the platform stands in the hall. */
(window.SCENE_DEFS = window.SCENE_DEFS || []).push(function () {
  const world = otWorld();
  const M = otMotion(), c = M.c;
  /* tau (event time) 0.10 is the cut: t = 0.10 / 0.35 */
  const tCut = 0.10 / 0.35, tCatch = tCut + Math.sqrt(2 * OT.DROP / 9.8) / 0.35;
  sfx(0, 'slice', 0.55, { pitch: 0.7 });
  sfx(tCut, 'rip', 0.5, { pitch: 0.8 });
  sfx(tCatch, 'lock', 0.7, { pitch: 0.7 });
  sfx(tCatch + 0.02, 'impact', 0.45, { pitch: 0.6 });
  sfx(1.7, 'whoosh', 0.35);
  addScene('hook', function (ctx, t) {
    const v = view3d(ctx, world, t, otCam);
    if (!v) return;
    nameTag(ctx, 'Elisha Otis', 'New York, 1854', 80, 380, { p: tw(t, c.otis - 0.1, c.otis + 0.5, E.lin) * (1 - tw(t, c.then - 0.3, c.then + 0.1, E.lin)) });
  });
});
