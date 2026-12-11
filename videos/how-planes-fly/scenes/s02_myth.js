'use strict';
/* MYTH — "It says air over the curved top has farther to go, so it hurries to meet the air below at
   the back."  The textbook answer, chalked on a classroom board: two dots part at the nose and meet
   at the tail together. */
(window.SCENE_DEFS = window.SCENE_DEFS || []).push(function () {
  const c = hpCues(), world = chalkWorld(), end = beatOf('race').t0;
  const cam = { from: [0, -0.3, 5.0], to: [0, -0.48, 0], fov: 40 }, cam2 = { from: [0.05, -0.32, 4.6], to: [0.05, -0.48, 0], fov: 40 };
  sfx(c.myth0, 'whoosh', 0.4);
  sfx(c.curved, 'tick', 0.35);
  sfx(c.meet + 0.2, 'chime', 0.45);
  addScene('myth', function (ctx, t) {
    view3d(ctx, world, t, camPath(t, [[c.myth0, cam], [end, cam2]], { ease: E.lin }));
    nameTag(ctx, 'The textbook answer', '"equal transit time"', 80, 430, { p: win(t, c.myth0 + 0.1, end, 0.5, 0.3) });
  });
});
