'use strict';
/* LOOP — "So when someone says the air has to catch up, remember that"  … and back to the first
   frame: smoke pouring over the wing in the tunnel. The camera ends where the hook begins. */
(window.SCENE_DEFS = window.SCENE_DEFS || []).push(function () {
  const c = hpCues(), world = tunnelWorld();
  sfx(c.loop0, 'whoosh', 0.4);
  sfx(c.catch, 'tick', 0.4);
  addScene('loop', function (ctx, t) {
    view3d(ctx, world, t, camPath(t, [[c.loop0, TUN.wide], [c.end, TUN.close]]));
    const k = win(t, c.someone, c.end - 0.3, 0.4, 0.4);
    if (k > 0) withAlpha(ctx, k, () => {
      text(ctx, '"the air has to catch up"', CX, 470, { size: 54, weight: 800, family: F.disp, color: COL.ink, align: 'center', stroke: 'rgba(0,0,0,0.7)', strokeW: 10 });
      const s = tw(t, c.catch + 0.2, c.catch + 0.6);
      if (s > 0) line(ctx, CX - 330, 452, CX - 330 + 660 * s, 452, COL.alert, 9, 1);
    });
  });
});
