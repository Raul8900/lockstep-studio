'use strict';
/* CONVERTER — "At a red light, the engine just flings oil at a second fan. At idle, that push is too
   weak to beat your brake." The torque converter cut open: the engine's fan turning at idle, the oil
   flung round into the second fan, which strains but cannot turn; then down the shaft to the wheel,
   the red caliper clamped on its disc. Held. */
(window.SCENE_DEFS = window.SCENE_DEFS || []).push(function () {
  const c = { start: beatOf('converter').t0 - 0.5, red: at('converter', 'red'), engine: at('converter', 'engine'), flings: at('converter', 'flings'),
    second: at('converter', 'second'), fan: at('converter', 'fan'), idle: at('converter', 'idle'), weak: at('converter', 'weak'),
    brake: at('converter', 'brake'), end: beatOf('payoff').t0 - 0.5 };
  const world = gbWorld();
  sfx(c.start, 'whoosh', 0.5);
  sfx(c.red - 0.1, 'deny', 0.3);
  sfx(c.flings, 'splash', 0.4);
  sfx(c.second, 'blip', 0.35);
  sfx(c.idle - 0.3, 'whoosh', 0.45);
  for (let k = 0; k < 4; k++) sfx(c.weak + k * 0.48, 'thump', 0.42 - 0.05 * k);
  sfx(c.brake - 0.06, 'stamp', 0.5);
  addScene('converter', function (ctx, t) {
    shots(ctx, t, [
      { at: c.start, draw: (ctx, t) => {
        const v = view3d(ctx, world, t, camPath(t, [
          [c.start, gbCam([6.5, 2.1, 0], 14, 72, 16, 34)],
          [c.idle, gbCam([6.55, 2.2, 0], 11.5, 86, 13, 34)],
        ], { ease: E.lin }));
        if (!v) return;
        nameTag(ctx, 'TORQUE CONVERTER', 'between the engine and the gears', 80, 330, { p: tw(t, c.red - 0.1, c.red + 0.4, E.lin) });
        gbTag(ctx, v, 'impeller', 'right', 560, "ENGINE'S FAN", 'ink', win(t, c.engine - 0.1, c.idle, 0.3, 0.2), t);
        gbTag(ctx, v, 'turbine', 'left', 1110, 'SECOND FAN', 'accent', win(t, c.second - 0.1, c.idle, 0.3, 0.2), t);
      } },
      { at: c.idle - 0.25, cut: 'flash', draw: (ctx, t) => {
        const v = view3d(ctx, world, t, camPath(t, [
          [c.idle - 0.25, gbCam([5.2, 2.1, 0], 19, 76, 14, 36)],
          [c.brake - 0.15, gbCam([-0.6, 2.1, 0], 20, 70, 15, 36)],
          [c.end, gbCam([-0.8, 2.1, 0], 19.5, 64, 14, 36)],
        ]));
        if (!v) return;
        gbTag(ctx, v, 'caliper', 'left', 430, 'BRAKE', 'alert', tw(t, c.brake - 0.1, c.brake + 0.35, E.lin), t);
      } },
    ], { end: c.end + 0.5 });
  });
});
