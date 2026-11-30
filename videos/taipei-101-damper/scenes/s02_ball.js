'use strict';
/* BALL — "That ball weighs 660 tonnes. It hangs on steel cables near the top of the tower."
   Inside the cut: the camera comes round the gold ball (41 stacked plates) as 660 TONNES counts up,
   then tilts up its eight gold cables to the ceiling on "cables". */
(window.SCENE_DEFS = window.SCENE_DEFS || []).push(function () {
  const world = tpWorld();
  const c = tpMotion().c;
  const k = { n660: at('ball', '660'), tonnes: at('ball', 'tonnes'), hangs: at('ball', 'hangs'), cables: at('ball', 'cables'), top: at('ball', 'top'), end: beatOf('real').t0 - 0.5 };
  sfx(c.ball + 0.05, 'whoosh', 0.45);
  sfx(k.n660 - 0.03, 'impact', 0.5);
  sfx(k.cables - 0.1, 'slide', 0.35);
  addScene('ball', function (ctx, t) {
    const v = view3d(ctx, world, t, tpCam);
    if (!v) return;
    bigNumber(ctx, 660, CX, 470, { p: tw(t, k.n660 - 0.1, k.n660 + 0.9, E.lin) * (1 - tw(t, k.hangs - 0.2, k.hangs + 0.2, E.lin)), size: 230, color: 'accent', t, hit: k.tonnes, label: 'TONNES' });
    const [x, y] = v.project(tpPoint('cable', t));
    pointer(ctx, x, y, 640, 560, 'STEEL CABLES', { p: tw(t, k.cables - 0.05, k.cables + 0.6, E.lin) * (1 - tw(t, k.end - 0.4, k.end, E.lin)), t });
  });
});
