'use strict';
/* TURNING — "What really holds it up: the wing is tilted and curved, so it bends the air downward."
   The tunnel again, the smoke gone: streamlines draw themselves over and under the wing, rising to
   meet it and leaving the trailing edge bent down. */
(window.SCENE_DEFS = window.SCENE_DEFS || []).push(function () {
  const c = hpCues(), fl = hpFlow(), world = tunnelWorld(), end = beatOf('pressure').t0, z = HP.HALF + 0.1;
  sfx(c.turn0, 'whoosh', 0.45);
  sfx(c.tilted, 'tick', 0.4);
  sfx(c.bends, 'swell', 0.4);
  addScene('turning', function (ctx, t) {
    const v = view3d(ctx, world, t, camPath(t, [[c.turn0, TUN.wide], [end, { from: [0.2, 0.3, 15.0], to: [0.3, -0.8, 0], fov: 40 }]], { ease: E.lin }));
    if (!v) return;
    /* the tilt: the chord against the oncoming air, with the angle between them */
    const kt = win(t, c.tilted - 0.15, c.bends, 0.4, 0.4);
    if (kt > 0) withAlpha(ctx, kt, () => {
      const [lx, ly] = v.project([fl.LE[0], fl.LE[1], z]), [tx, ty] = v.project([fl.TE[0], fl.TE[1], z]);
      line(ctx, lx, ly, lx + (tx - lx) * 1.15, ly, '#FFFFFF', 4, 0.6, [14, 12]);
      line(ctx, lx, ly, lx + (tx - lx) * 1.15, ly + (ty - ly) * 1.15, COL.accent, 5, 1);
      hpLabel(ctx, 'tilted', tx - 20, ty + 90, { color: 'accent', size: 48 });
    });
    const [dx, dy] = v.project([fl.TE[0] + 1.0, fl.TE[1] - 0.55, z]);
    pointer(ctx, dx - 10, dy, 620, 1110, 'air bent down', { p: win(t, c.downward - 0.2, end, 0.5, 0.3), color: 'data', size: 42 });
  });
});
