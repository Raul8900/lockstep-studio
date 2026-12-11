'use strict';
/* HOOK — "In twenty twelve, a Cambridge engineer showed smoke flowing over a wing, and broke the
   answer most of us learned in school."
   Smoke already pouring over a wing in a dark wind tunnel, close; a slow pull back to the whole
   test section. The loop's last frame is this first frame. */
(window.SCENE_DEFS = window.SCENE_DEFS || []).push(function () {
  const c = hpCues(), world = tunnelWorld(), end = beatOf('myth').t0;
  sfx(0, 'swell', 0.45);
  sfx(c.smoke - 0.2, 'whoosh', 0.35);
  sfx(c.school, 'tick', 0.5);
  addScene('hook', function (ctx, t) {
    view3d(ctx, world, t, camPath(t, [[0, TUN.close], [c.smoke + 0.3, TUN.close], [end, TUN.side]]));
    nameTag(ctx, 'Cambridge, 2012', 'smoke over a wing in a wind tunnel', 80, 470, { p: win(t, c.cambridge - 0.2, c.school + 0.2, 0.5, 0.4) });
  });
});
