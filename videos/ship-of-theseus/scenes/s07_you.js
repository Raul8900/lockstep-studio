'use strict';
/* YOU — "But a person, he said, stays the same, like a river from one spring. So you're the harbour
   ship. Today, your body replaced about 330 billion cells."
   Hobbes puts a hand to his chest. A modern figure on the quay, a glass body with a river of small
   cells flowing up the legs, along the spine and down the arms; the camera pulls back so the figure
   stands by the harbour ship ("YOU" / "HARBOUR SHIP"). Closer: the old amber cells give way to pale
   new ones as the number lands, "330 BILLION, cells replaced today". Held to the end. */
(window.SCENE_DEFS = window.SCENE_DEFS || []).push(function () {
  const world = shWorld();
  const M = shMotion(), c = M.c;
  sfx(c.you + 0.02, 'whoosh', 0.25);
  sfx(c.youShot, 'swell', 0.3);
  sfx(c.youWide, 'whoosh', 0.3);
  sfx(c.youEnd, 'whoosh', 0.25);
  sfx(c.n330 - 0.5, 'count', 0.35);
  sfx(c.n330, 'chime', 0.45);
  addScene('you', function (ctx, t) {
    const v = view3d(ctx, world, t, shCamAt);
    if (!v) return;
    if (t >= c.youWide && t < c.youEnd) {
      const fade = 1 - tw(t, c.youEnd - 0.3, c.youEnd, E.lin);
      const a = v.project(shPoint('youHead')), b = v.project([-6.5, SH.HARBOUR[1] + 1.4, SH.HARBOUR[2] + 1.0]);
      pointer(ctx, a[0], a[1] - 20, Math.min(a[0] + 230, 900), 420, 'YOU', { p: tw(t, c.youre - 0.1, c.youre + 0.4, E.lin) * fade, t, color: 'subject' });
      pointer(ctx, b[0], b[1], Math.max(b[0] - 150, 200), 1080, 'HARBOUR SHIP', { p: tw(t, c.harbourY - 0.1, c.harbourY + 0.4, E.lin) * fade, t, color: 'data' });
    }
    if (t >= c.youEnd) bigNumber(ctx, 330, CX, 400, { p: tw(t, c.n330 - 0.45, c.n330 + 0.35, E.lin), size: 190, color: 'accent', suffix: ' BILLION', label: 'CELLS REPLACED TODAY', t, hit: c.n330 });
  }, { type: 'cut' });
});
