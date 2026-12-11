'use strict';
/* PUSH — "Push air down, and the air pushes the wing up. On an A three-eighty at takeoff, that's six
   hundred and eighty kilograms on every square metre."
   In the tunnel: a broad blue arrow of air thrown down behind the wing, the amber lift arrow up.
   Then an A380 from above; down to one square metre of its wing, where weights stack to 680 kg. */
(window.SCENE_DEFS = window.SCENE_DEFS || []).push(function () {
  const c = hpCues(), world = tunnelWorld(), big = a380World(), end = beatOf('loop').t0, z = HP.HALF + 0.12;
  const tile = [A3.tile[0], 6.4, A3.tile[2]];
  sfx(c.down, 'whoosh', 0.45);
  sfx(c.up, 'impact', 0.55);
  sfx(c.a380 - 0.15, 'whoosh', 0.5);
  sfx(c.every, 'tick', 0.4);
  for (let i = 0; i < 8; i++) sfx(lerp(c.six - 0.2, c.kilograms + 0.25, i / 7), 'tick', 0.3);
  addScene('push', function (ctx, t) {
    shots(ctx, t, [
      { at: c.push0, draw: (ctx, t) => {
        const v = view3d(ctx, world, t, camPath(t, [[c.push0, TUN.wide], [c.a380, TUN.three]], { ease: E.lin }));
        if (!v) return;
        const [dx, dy] = v.project([2.1, -1.4, z]), [ux, uy] = v.project([0.1, 2.45, z]);
        hpLabel(ctx, 'air pushed down', dx - 40, dy, { color: 'data', size: 50, align: 'right', alpha: tw(t, c.down - 0.1, c.down + 0.3) });
        hpLabel(ctx, 'wing pushed up', ux, uy - 60, { color: 'accent', size: 50, alpha: tw(t, c.up - 0.1, c.up + 0.3) });
      } },
      { at: c.a380 - 0.1, cut: 'flash', draw: (ctx, t) => {
        view3d(ctx, big, t, camPath(t, [[c.a380, { from: [0, 205, 46], to: [0, 6, -4], fov: 40 }],
          [c.six - 0.2, { from: [tile[0] - 3.5, tile[1] + 11.5, tile[2] + 9.5], to: [tile[0], tile[1] + 0.4, tile[2] - 0.6], fov: 40 }],
          [end, { from: [tile[0] - 3.0, tile[1] + 10.2, tile[2] + 8.6], to: [tile[0], tile[1] + 0.6, tile[2] - 0.6], fov: 40 }]]));
        nameTag(ctx, 'Airbus A380', '575 tonnes at takeoff', 80, 430, { p: win(t, c.a380, c.six - 0.3, 0.4, 0.3) });
        bigNumber(ctx, 680, CX, 470, { p: tw(t, c.six - 0.1, c.kilograms + 0.3, E.lin), suffix: ' kg', size: 180, label: 'on every square metre', t, hit: c.kilograms + 0.3 });
      } },
    ], { end });
  });
});
