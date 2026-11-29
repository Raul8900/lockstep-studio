'use strict';
/* SET — "A sun gear in the middle. Planets around it. And a ring around them."
   Out of the photograph's gears and into the code-built set, face on, turning slowly as one; each
   part lights its label as it is named. */
(window.SCENE_DEFS = window.SCENE_DEFS || []).push(function () {
  const c = { start: beatOf('set').t0 - 0.5, sun: at('set', 'sun'), planets: at('set', 'planets'), ring: at('set', 'ring'),
    end: beatOf('low').t0 - 0.5 };
  const world = gbWorld();
  sfx(c.start, 'whoosh', 0.5);
  sfx(c.sun - 0.05, 'blip', 0.45, { pitch: 1.0 });
  sfx(c.planets - 0.05, 'blip', 0.45, { pitch: 1.12 });
  sfx(c.ring - 0.05, 'blip', 0.45, { pitch: 1.25 });
  addScene('set', function (ctx, t) {
    const v = view3d(ctx, world, t, camPath(t, [
      [c.start, gbCam([0, 2.1, 0], 13, 4, 4, 34)],
      [c.end + 0.3, gbCam([0, 1.95, 0], 19, 26, 11, 34)],
    ], { ease: E.out3 }));
    const p = (t0) => tw(t, t0 - 0.05, t0 + 0.45, E.lin);
    gbTag(ctx, v, 'sun', 'left', 1100, 'SUN', 'accent', p(c.sun), t);
    gbTag(ctx, v, 'planet', 'right', 380, 'PLANETS', 'subject', p(c.planets), t);
    gbTag(ctx, v, 'ring', 'left', 380, 'RING', 'ink', p(c.ring), t);
  }, { type: 'zoomIn', fx: 0.5, fy: 0.42 });
});
