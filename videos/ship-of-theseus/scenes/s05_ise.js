'use strict';
/* ISE — "This really happens. Japan's Ise Shrine is rebuilt every 20 years, beside the old one."
   Over the cedars to two white gravel plots side by side: an old grey hall and a new pale one, both
   thatched, with crossed chigi and katsuogi on the ridge. Name tag; "20 YEARS"; "OLD" / "NEW". */
(window.SCENE_DEFS = window.SCENE_DEFS || []).push(function () {
  const world = shWorld();
  const M = shMotion(), c = M.c, I = SH.ISE;
  sfx(c.ise + 0.02, 'whoosh', 0.35);
  sfx(c.y20, 'count', 0.3);
  sfx(c.beside, 'pop', 0.3);
  addScene('ise', function (ctx, t) {
    const v = view3d(ctx, world, t, shCamAt);
    if (!v) return;
    nameTag(ctx, 'Ise Grand Shrine', 'Mie, Japan', 80, 330, { p: tw(t, c.iseW - 0.1, c.iseW + 0.5, E.lin) * (1 - tw(t, c.y20 - 0.4, c.y20 - 0.1, E.lin)) });
    bigNumber(ctx, 20, CX, 400, { p: tw(t, c.y20 - 0.15, c.y20 + 0.6, E.lin), size: 200, color: 'accent', label: 'YEARS', t, hit: c.y20 });
    const pb = tw(t, c.beside - 0.1, c.beside + 0.4, E.lin);
    if (pb > 0) {
      const a = v.project([I[0] - 14, 7.5, I[2]]), b = v.project([I[0] + 14, 7.5, I[2]]);
      pointer(ctx, a[0], a[1], Math.min(a[0] + 200, 900), 760, 'OLD', { p: pb, t, color: 'data' });
      pointer(ctx, b[0], b[1], Math.max(b[0] - 200, 180), 900, 'NEW', { p: tw(t, c.beside + 0.1, c.beside + 0.6, E.lin), t, color: 'accent' });
    }
  }, { type: 'cut' });
});
