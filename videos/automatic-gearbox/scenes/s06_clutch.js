'use strict';
/* CLUTCH — "Valves sense speed and throttle, and send oil to squeeze clutch plates. One lets go,
   another grabs. That's a shift." Along the shaft to the two clutch packs, cut open: oil runs up from
   the valve block into C1's chamber, its piston holding the plates squeezed; then C1's oil drains and
   its plates part while C2's chamber fills and its plates close. */
(window.SCENE_DEFS = window.SCENE_DEFS || []).push(function () {
  const c = { start: beatOf('clutch').t0 - 0.5, valves: at('clutch', 'valves'), oil: at('clutch', 'oil'), squeeze: at('clutch', 'squeeze'),
    plates: at('clutch', 'plates'), one: at('clutch', 'one'), lets: at('clutch', 'lets'), another: at('clutch', 'another'),
    grabs: at('clutch', 'grabs'), shift: at('clutch', 'shift'), end: beatOf('converter').t0 - 0.5 };
  const world = gbWorld();
  sfx(c.start, 'whoosh', 0.5);
  sfx(c.valves, 'blip', 0.4);
  sfx(c.oil - 0.1, 'slide', 0.45, { dur: 0.9 });
  sfx(c.squeeze + 0.05, 'thump', 0.5);
  sfx(c.lets, 'stall', 0.35);
  sfx(c.another - 0.1, 'slide', 0.4, { dur: 0.6 });
  sfx(c.grabs + 0.05, 'lock', 0.65, { pitch: 1.1 });
  sfx(c.shift, 'impact', 0.4);
  addScene('clutch', function (ctx, t) {
    const v = view3d(ctx, world, t, camPath(t, [
      [c.start, gbCam([1.0, 1.95, 0], 19, 58, 16, 34)],
      [c.squeeze, gbCam([2.6, 1.95, 0.3], 13, 76, 15, 34)],
      [c.end + 0.3, gbCam([2.9, 1.95, 0.3], 12.5, 82, 13, 34)],
    ]));
    if (!v) return;
    gbTag(ctx, v, 'valves', 'right', 1120, 'VALVES', 'ink', win(t, c.valves - 0.05, c.oil - 0.1, 0.3, 0.25), t);
    gbTag(ctx, v, 'c1oil', 'right', 1120, 'OIL', 'subject', win(t, c.oil - 0.05, c.plates - 0.1, 0.3, 0.25), t);
    gbTag(ctx, v, 'c1', 'left', 420, 'CLUTCH PLATES', 'accent', win(t, c.plates - 0.15, c.one - 0.1, 0.3, 0.25), t);
    gbTag(ctx, v, 'c1', 'left', 420, 'LETS GO', 'alert', win(t, c.lets - 0.05, c.end, 0.3, 0.3), t);
    gbTag(ctx, v, 'c2', 'right', 560, 'GRABS', 'good', win(t, c.grabs - 0.1, c.end, 0.3, 0.3), t);
  });
});
