'use strict';
/* YOU — "But a person, he said, stays the same, like a river from one spring. So you're the harbour
   ship. Every day, your body replaces about 330 billion cells. That's almost 4 million every second.
   Most of them are blood cells. In about 100 days, you make 30 trillion new cells, about as many as
   your whole body holds. Now imagine someone kept every cell you lost, and rebuilt you."
   Hobbes puts a hand to his chest. A modern figure on the quay, a glass body with a river of small
   cells flowing up the legs, along the spine and down the arms; the camera pulls back so the figure
   stands by the harbour ship ("YOU" / "HARBOUR SHIP"). Then the cells: old amber ones give way to pale
   new ones ("330 BILLION a day"); close on the chest the flow quickens ("3.8 MILLION a second"); most of
   the new cells turn red ("90% BLOOD CELLS"); the whole body turns over ("30 TRILLION in about 100
   days"). Last: amber cells leave the figure, arc across and settle into a second body beside it, the
   twist of the ship applied to you, and the last words run back into the opening line. */
(window.SCENE_DEFS = window.SCENE_DEFS || []).push(function () {
  const world = shWorld();
  const M = shMotion(), c = M.c;
  sfx(c.you + 0.02, 'whoosh', 0.25);
  sfx(c.youShot, 'swell', 0.3);
  sfx(c.youWide, 'whoosh', 0.3);
  sfx(c.youEnd, 'whoosh', 0.25);
  sfx(c.n330 - 0.5, 'count', 0.35);
  sfx(c.n330, 'chime', 0.45);
  sfx(c.secShot, 'whoosh', 0.25);
  sfx(c.n4, 'pop', 0.35);
  sfx(c.blood, 'pop', 0.3);
  sfx(c.dayShot, 'whoosh', 0.25);
  sfx(c.n30 - 0.4, 'count', 0.3);
  sfx(c.n30, 'chime', 0.4);
  sfx(c.twinShot, 'whoosh', 0.3);
  sfx(c.imagine, 'riser', 0.3, { dur: 2.4, pitch: 0.9 });
  addScene('you', function (ctx, t) {
    const v = view3d(ctx, world, t, shCamAt);
    if (!v) return;
    if (t >= c.youWide && t < c.youEnd) {
      const fade = 1 - tw(t, c.youEnd - 0.3, c.youEnd, E.lin);
      const a = v.project(shPoint('youHead')), b = v.project([-6.5, SH.HARBOUR[1] + 1.4, SH.HARBOUR[2] + 1.0]);
      pointer(ctx, a[0], a[1] - 20, Math.min(a[0] + 230, 900), 420, 'YOU', { p: tw(t, c.youre - 0.1, c.youre + 0.4, E.lin) * fade, t, color: 'subject' });
      pointer(ctx, b[0], b[1], Math.max(b[0] - 150, 200), 1080, 'HARBOUR SHIP', { p: tw(t, c.harbourY - 0.1, c.harbourY + 0.4, E.lin) * fade, t, color: 'data' });
    }
    if (t >= c.youEnd && t < c.secShot) bigNumber(ctx, 330, CX, 400, { p: tw(t, c.n330 - 0.45, c.n330 + 0.35, E.lin) * (1 - tw(t, c.secShot - 0.3, c.secShot, E.lin)), size: 190, color: 'accent', suffix: ' BILLION', label: 'CELLS REPLACED EVERY DAY', t, hit: c.n330 });
    if (t >= c.secShot && t < c.most) bigNumber(ctx, 3.8, CX, 400, { p: tw(t, c.n4 - 0.3, c.n4 + 0.4, E.lin) * (1 - tw(t, c.most - 0.3, c.most, E.lin)), decimals: 1, count: false, size: 180, color: 'accent', suffix: ' MILLION', label: 'EVERY SECOND', t, hit: c.n4 });
    if (t >= c.most - 0.05 && t < c.dayShot) bigNumber(ctx, 90, CX, 400, { p: tw(t, c.blood - 0.35, c.blood + 0.35, E.lin) * (1 - tw(t, c.dayShot - 0.3, c.dayShot, E.lin)), size: 200, color: 'alert', suffix: '%', label: 'ARE BLOOD CELLS', t, hit: c.blood });
    if (t >= c.dayShot && t < c.twinShot) bigNumber(ctx, 30, CX, 400, { p: tw(t, c.n30 - 0.35, c.n30 + 0.4, E.lin) * (1 - tw(t, c.twinShot - 0.3, c.twinShot, E.lin)), size: 190, color: 'good', suffix: ' TRILLION', label: 'NEW CELLS IN ABOUT 100 DAYS', t, hit: c.n30 });
  }, { type: 'cut' });
});
