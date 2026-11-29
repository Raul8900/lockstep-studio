'use strict';
/* LOW — "Hold the ring still, and the planets crawl around inside it. Three turns in, one turn out.
   First gear." The red band snaps shut on the ring's drum; the sun spins up; the planets crawl round
   inside the still ring, dragging the carrier at a third of the sun's speed. Two counters: the sun's
   turns (IN) and the carrier's (OUT), straight from the motion — 3 and 1 land in the held moment. */
(window.SCENE_DEFS = window.SCENE_DEFS || []).push(function () {
  const c = { start: beatOf('low').t0 - 0.5, hold: at('low', 'hold'), still: at('low', 'still'), crawl: at('low', 'crawl'),
    three: at('low', 'three'), out: at('low', 'out'), first: at('low', 'first'), end: beatOf('direct').t0 - 0.5 };
  const world = gbWorld(), M = gbMotion(), t0 = M.c.spin;
  sfx(c.hold - 0.06, 'lock', 0.7, { pitch: 0.8 });
  sfx(c.still, 'thump', 0.45);
  sfx(c.crawl - 0.3, 'whoosh', 0.35);
  for (let k = 1; k <= 3; k++) sfx(t0 + k * 2.0, 'tick', 0.5 + 0.1 * k, { pitch: 1 + 0.1 * k });
  sfx(t0 + 6.0, 'chime', 0.45, { pitch: 1.2 });
  addScene('low', function (ctx, t) {
    const v = view3d(ctx, world, t, camPath(t, [
      [c.start, gbCam([0, 1.95, 0], 19, 26, 11, 34)],
      [c.crawl, gbCam([0, 1.85, 0], 19, 34, 19, 34)],
      [c.end + 0.3, gbCam([0, 1.85, 0], 19.5, 22, 15, 34)],
    ]));
    if (!v) return;
    gbTag(ctx, v, 'band', 'right', 1110, 'HELD', 'alert', win(t, c.hold, c.three - 0.4, 0.3, 0.3), t);
    const gp = tw(t, c.three - 0.5, c.three, E.lin);
    if (gp > 0) {
      const tin = M.turnsIn(t, t0), tout = M.turnsOut(t, t0);
      ringGauge(ctx, 330, 430, 115, Math.min(tin, 3) % 1 || (tin >= 3 ? 1 : 0), { p: gp, color: 'accent', label: 'IN', size: 84, show: () => String(Math.min(3, Math.floor(tin + 1e-6))), ticks: 24 });
      ringGauge(ctx, 750, 430, 115, Math.min(tout, 1) % 1 || (tout >= 1 ? 1 : 0), { p: gp, color: 'data', label: 'OUT', size: 84, show: () => String(Math.min(1, Math.floor(tout + 1e-6))), ticks: 24 });
    }
  });
});
