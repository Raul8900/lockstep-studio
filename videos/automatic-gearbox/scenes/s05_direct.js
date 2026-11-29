'use strict';
/* DIRECT — "Lock any two parts together, and it all spins as one. One turn in, one out."
   The band lets go; behind the gearset, clutch C1 locks the sun's shaft to the carrier's drum (green);
   the set turns as one block. The counters again: one turn each. */
(window.SCENE_DEFS = window.SCENE_DEFS || []).push(function () {
  const c = { start: beatOf('direct').t0 - 0.5, lock: at('direct', 'lock'), two: at('direct', 'two'), together: at('direct', 'together'),
    spins: at('direct', 'spins'), one: at('direct', 'one', 2), end: beatOf('clutch').t0 - 0.5 };
  const world = gbWorld(), M = gbMotion(), t0 = M.c.dSpin;
  sfx(c.lock - 0.06, 'lock', 0.7, { pitch: 1.2 });
  sfx(c.lock + 0.1, 'flip', 0.35);
  sfx(c.spins - 0.2, 'whoosh', 0.45);
  sfx(t0 + 1 / 0.3, 'chime', 0.45, { pitch: 1.0 });
  addScene('direct', function (ctx, t) {
    const v = view3d(ctx, world, t, camPath(t, [
      [c.start, gbCam([0, 1.85, 0], 19.5, 22, 15, 34)],
      [c.end + 0.3, gbCam([1.0, 1.95, 0], 19, 58, 16, 34)],
    ]));
    if (!v) return;
    gbTag(ctx, v, 'c1', 'right', 1110, 'LOCKED', 'good', win(t, c.together - 0.2, c.end, 0.3, 0.3), t);
    const gp = tw(t, c.one - 0.5, c.one - 0.05, E.lin);
    if (gp > 0) {
      const tin = M.turnsIn(t, t0), tout = M.turnsOut(t, t0);
      ringGauge(ctx, 330, 430, 115, tin >= 1 ? 1 : tin % 1, { p: gp, color: 'accent', label: 'IN', size: 84, show: () => String(Math.min(1, Math.floor(tin + 1e-6))), ticks: 24 });
      ringGauge(ctx, 750, 430, 115, tout >= 1 ? 1 : tout % 1, { p: gp, color: 'data', label: 'OUT', size: 84, show: () => String(Math.min(1, Math.floor(tout + 1e-6))), ticks: 24 });
    }
  });
});
