'use strict';
/* FASTER — "That low pressure also pulls the top air faster. That's why it wins the race."
   The race again, slower: the low pressure ahead of the top smoke draws it along, and it reaches
   the trailing edge first, on "wins". */
(window.SCENE_DEFS = window.SCENE_DEFS || []).push(function () {
  const c = hpCues(), world = tunnelWorld(), end = beatOf('push').t0, z = HP.HALF + 0.14;
  sfx(c.pulls, 'whoosh', 0.4);
  sfx(c.wins, 'chime', 0.55);
  addScene('faster', function (ctx, t) {
    const v = view3d(ctx, world, t, camPath(t, [[c.fa0, TUN.side], [end, { from: [0.4, 0.05, 11.5], to: [0.4, -0.6, 0], fov: 40 }]], { ease: E.lin }));
    if (!v) return;
    const r = raceRefs(t, c.replayRelease);
    if (r.top) {
      const [tx, ty] = v.project([r.top[0], r.top[1], z]);
      pointer(ctx, tx, ty, tx - 60, 470, 'pulled along', { p: win(t, c.pulls, c.wins - 0.2, 0.5, 0.3), color: 'accent', size: 42, t });
      pointer(ctx, tx, ty, tx - 60, 470, 'first, again', { p: win(t, c.wins, end + 0.5, 0.5, 0.3), color: 'accent', size: 42, t });
    }
  });
});
