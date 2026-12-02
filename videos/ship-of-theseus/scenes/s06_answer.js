'use strict';
/* ANSWER — "Hobbes's answer depends on what you call a ship. If a ship is its wood, the rebuilt one is
   Theseus's. The harbour ship is, in his words, numerically another ship."
   Hobbes turns and points to the shed. Close on the rebuilt hull of old dark wood: "SHIP = ITS WOOD";
   it glows warm, "THESEUS'S SHIP". Then the pale harbour ship: "ANOTHER SHIP". */
(window.SCENE_DEFS = window.SCENE_DEFS || []).push(function () {
  const world = shWorld();
  const M = shMotion(), c = M.c;
  sfx(c.answer + 0.02, 'whoosh', 0.3);
  sfx(c.depends - 0.2, 'slide', 0.25);
  sfx(c.woodShot, 'whoosh', 0.3);
  sfx(c.wood, 'stamp', 0.45);
  sfx(c.rebuiltA, 'swell', 0.3);
  sfx(c.harbShot, 'whoosh', 0.3);
  sfx(c.another, 'stamp', 0.5);
  addScene('answer', function (ctx, t) {
    const v = view3d(ctx, world, t, shCamAt);
    if (!v) return;
    if (t >= c.woodShot && t < c.harbShot) {
      const fade = 1 - tw(t, c.harbShot - 0.3, c.harbShot, E.lin);
      stamp(ctx, 'SHIP = ITS WOOD', CX, 420, { p: tw(t, c.wood - 0.1, c.wood + 0.3, E.lin) * fade, color: 'accent', size: 86, angle: -0.05 });
      const a = v.project(shPoint('shedSide'));
      pointer(ctx, a[0], a[1], 700, 1080, "THESEUS'S SHIP", { p: tw(t, c.rebuiltA - 0.1, c.rebuiltA + 0.5, E.lin) * fade, t, color: 'accent' });
    }
    if (t >= c.harbShot) stamp(ctx, 'ANOTHER SHIP', CX, 430, { p: tw(t, c.another - 0.1, c.another + 0.3, E.lin), color: 'data', size: 100, angle: -0.06 });
  }, { type: 'cut' });
});
