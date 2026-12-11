'use strict';
/* PRESSURE — "Air only follows that curve if the pressure on top drops. Less pressure above, more
   below." [held]  The pressure field glows up on the tunnel's back wall (blue where it is low, warm
   where it is high); arrows pull on the top and push on the bottom, then merge into one lift arrow. */
(window.SCENE_DEFS = window.SCENE_DEFS || []).push(function () {
  const c = hpCues(), world = tunnelWorld(), end = beatOf('faster').t0, z = HP.HALF + 0.1;
  sfx(c.drops, 'swell', 0.5);
  sfx(c.less, 'tick', 0.45);
  sfx(c.more, 'tick', 0.45);
  sfx(c.below + 0.3, 'riser', 0.35);
  sfx(c.below + 0.9, 'impact', 0.55);
  addScene('pressure', function (ctx, t) {
    const v = view3d(ctx, world, t, camPath(t, [[c.pr0, { from: [0.2, 0.3, 15.0], to: [0.3, -0.8, 0], fov: 40 }], [end, TUN.side]], { ease: E.lin }));
    if (!v) return;
    const [ax, ay] = v.project([-0.9, 1.5, z]), [bx, by] = v.project([-0.4, -1.45, z]);
    hpLabel(ctx, 'less pressure', ax, ay, { color: 'subject', size: 54, alpha: win(t, c.less - 0.1, end + 0.3, 0.3, 0.3) });
    hpLabel(ctx, 'more pressure', bx, by, { color: 'alert', size: 54, alpha: win(t, c.more - 0.1, end + 0.3, 0.3, 0.3) });
    const [lx, ly] = v.project([0.1, 2.4, z]);
    hpLabel(ctx, 'LIFT', lx + 50, ly + 40, { color: 'accent', size: 66, align: 'left', alpha: tw(t, c.below + 0.6, c.below + 1.0) });
  });
});
