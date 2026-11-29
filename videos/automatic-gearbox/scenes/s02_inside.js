'use strict';
/* INSIDE — "Cut it open: no sliding gears. Just gears, hidden inside gears."
   The real thing: a sectioned 1947 GM Hydra-Matic (Museum of Science and Industry, Chicago). The
   camera pans from the fluid coupling across the case to the planetary gears, a ring drawn round
   them on "hidden"; held, then a dive into the gears and into the world built in code. */
(window.SCENE_DEFS = window.SCENE_DEFS || []).push(function () {
  const c = { start: beatOf('inside').t0 - 0.5, cut: at('inside', 'cut'), no: at('inside', 'no'), just: at('inside', 'just'),
    hidden: at('inside', 'hidden'), gears: at('inside', 'gears', 3), end: beatOf('set').t0 - 0.5 };
  const hm = useImage('hydramatic-cutaway');
  sfx(c.start + 0.05, 'slide', 0.45);
  sfx(c.no - 0.15, 'whoosh', 0.4);
  sfx(c.hidden, 'pop', 0.5);
  sfx(c.end - 0.45, 'riser', 0.45, { dur: 0.5 });
  addScene('inside', function (ctx, t) {
    const pic = photoPath(ctx, hm, t, [
      [c.start, { z: 1.06, x: 0.76, y: 0.47 }],
      [c.no + 0.2, { z: 1.12, x: 0.6, y: 0.45 }],
      [c.hidden, { z: 1.3, x: 0.37, y: 0.42 }],
      [c.end + 0.3, { z: 1.5, x: 0.35, y: 0.41 }],
    ]);
    nameTag(ctx, 'GM Hydra-Matic, 1947', 'Museum of Science and Industry, Chicago', 80, 330, { p: tw(t, c.cut - 0.1, c.cut + 0.45, E.lin) });
    const [x, y] = pic.at(0.355, 0.40);
    circleIt(ctx, x, y, 250, 260, { p: tw(t, c.hidden - 0.05, c.hidden + 0.55, E.lin), color: 'accent', lw: 9 });
  }, { type: 'flash' });
});
