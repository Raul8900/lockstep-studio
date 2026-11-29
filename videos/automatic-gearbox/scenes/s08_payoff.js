'use strict';
/* PAYOFF — "Ford and GM's ten-speed uses just four of these sets. Ten gears, from four."
   The wheel rolls away; three more sets slide into line behind the first; a gear counter ticks 1 → 10,
   each gear a different pattern of held (red) and locked (green) parts; 10 lands on "ten", the four
   sets are numbered on "four". It keeps turning to the end. */
(window.SCENE_DEFS = window.SCENE_DEFS || []).push(function () {
  const c = { start: beatOf('payoff').t0 - 0.5, ford: at('payoff', 'ford'), tens: at('payoff', 'ten-speed'), four: at('payoff', 'four'),
    sets: at('payoff', 'sets'), ten: at('payoff', 'ten'), four2: at('payoff', 'four', 2), end: DATA.dur };
  const world = gbWorld(), M = gbMotion();
  sfx(c.start + 0.1, 'whoosh', 0.5);
  for (let j = 1; j <= 3; j++) sfx(c.ford + 0.5 + 0.22 * (j - 1), 'pop', 0.45, { pitch: 1 + 0.08 * j });
  M.ticks.forEach((tk, k) => { if (k < 9) sfx(tk, 'tick', 0.35 + 0.03 * k, { pitch: 1 + 0.05 * k }); });
  sfx(c.ten - 0.5, 'riser', 0.4, { dur: 0.5 });
  sfx(c.ten - 0.02, 'impact', 0.7);
  sfx(c.four2 - 0.05, 'chime', 0.5, { pitch: 1.0 });
  sfx(c.end - 1.2, 'swell', 0.35, { dur: 1.2 });
  addScene('payoff', function (ctx, t) {
    const v = view3d(ctx, world, t, camPath(t, [
      [c.start, gbCam([-0.8, 2.1, 0], 19.5, 64, 14, 36)],
      [c.four, gbCam([-2.4, 2.2, 0], 28, 38, 17, 36)],
      [c.end, gbCam([-2.6, 2.2, 0], 29, 30, 15, 36)],
    ]));
    if (!v) return;
    const g = M.patAt(t);
    if (g >= 0) {
      const k = g + 1, hit = M.ticks[g];
      withCam(ctx, { fx: CX, fy: 420, zoom: punch(t, hit, k === 10 ? 0.22 : 0.07, 0.4) }, () => {
        bigNumber(ctx, k, CX, 420, { p: tw(t, M.ticks[0] - 0.05, M.ticks[0] + 0.35, E.lin), count: false, size: k === 10 ? 250 : 210, color: k === 10 ? 'accent' : 'ink', label: k === 1 ? 'GEAR' : 'GEARS' });
      });
    }
    for (let j = 0; j < 4; j++) {
      const [x, y] = v.project([-1.6 * j - 0.55 * [1, 0.86, 0.94, 0.8][j], GB.Y, 0]);
      const p = tw(t, c.four - 0.05 + 0.12 * j, c.four + 0.3 + 0.12 * j, E.lin);
      if (p > 0) withCam(ctx, { fx: x, fy: y, zoom: 0.4 + 0.6 * E.outBack(p) }, () => {
        withAlpha(ctx, p, () => { dot(ctx, x, y, 34, rgba(COL.accent, 0.95)); text(ctx, String(j + 1), x, y + 14, { size: 40, weight: 900, family: F.disp, color: '#111111', align: 'center' }); });
      });
    }
  });
});
