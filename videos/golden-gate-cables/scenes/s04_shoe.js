'use strict';
/* SHOE — Shot 1, the far anchorage on a dark stage, square-on to the strand shoe: the wheel rolls down the tram rope
   with the bright loop; the worker reaches up, lifts the bight off the wheel, carries it over and drops it round the
   shoe's groove (on "shoe"); the wheel climbs back up the rope, empty, and the frame holds a second after "next one".
   Shot 2 (on "getting"): back on the bridge, the wheel at mid-span trailing its loop; a ring gauge sweeps round to
   "6½ min" for the half-way trip. */
(window.SCENE_DEFS = window.SCENE_DEFS || []).push(function () {
  const M = GG_MAIN(), S = ggShoeMain();
  const c = Object.assign({}, S.c, { t0: beatOf('shoe').t0 - 0.5, hooked: at('shoe', 'shoe'), getting: at('shoe', 'getting'), six: at('shoe', 'six'),
    minutes: at('shoe', 'minutes', 1, 't1'), end: beatOf('shoe').t1 + 0.52 });
  const bridge = ggMainWorld();
  const Wk = GG_SHOE.worker;
  sfx(c.arrive + 0.1, 'slide', 0.35);
  sfx(c.lift + 0.1, 'zip', 0.3);
  sfx(c.hooked, 'lock', 0.7);
  sfx(c.back + 0.1, 'whoosh', 0.35);
  sfx(c.getting - 0.2, 'whoosh', 0.45);
  sfx(c.minutes - 0.1, 'chime', 0.5);

  /* shot 1: square-on to the shoe, a slow push in while he works, held still-ish as the wheel goes */
  const cam1 = (t) => {
    const k = tw(t, c.t0, c.hooked + 0.4, E.ioSine), h = tw(t, c.hooked + 0.4, c.getting, E.ioSine);
    return { from: [lerp(0.05, -0.12, k) - 0.06 * h, lerp(2.1, 1.95, k), lerp(5.3, 4.6, k) - 0.15 * h], to: [lerp(-0.12, -0.2, k), lerp(1.72, 1.68, k), 0], fov: 44, focus: lerp(5.0, 4.3, k) };
  };
  /* shot 2: alongside the wheel at mid-span, on the Pacific side, drifting with it */
  const cam2 = (t) => {
    const x = M.halfX(t), f = ggFloor(x, -1), k = tw(t, c.getting - 0.2, c.end, E.ioSine);
    return { from: [x - lerp(7.5, 6.0, k), f[1] + lerp(3.2, 2.6, k), -GG.CZ - lerp(7.5, 6.5, k)], to: [x + 3, f[1] + 2.2, -GG.CZ + 0.5], fov: 52 };
  };

  addScene('shoe', function (ctx, t) {
    shots(ctx, t, [
      { at: c.t0, draw: (ctx, t) => {
        const v = view3d(ctx, S.world, t, cam1, { motion: 'slow', dof: true });
        const fig = ggFig(Wk.name);
        if (!v || !fig) return;
        const ph = ggShoePhase(t, c);
        flatStage(ctx, v, [{ fig, at: Wk.at, face: ggShoeFace(ph), look: ggShoeFace(ph) * 0.7, pose: ggShoePose(ph), t, still: false, act: { clip: 'Idle_Loop', time: t + 1.1, arms: 'pose', pin: 1 } }], { lookY: 1.3, light: [0.8, -0.6] });
        ggShoeLoopOverlay(ctx, v);
      } },
      { at: c.getting - 0.2, draw: (ctx, t) => {
        view3d(ctx, bridge, t, cam2, { motion: 'slow' });
        const k = tw(t, c.getting, c.minutes + 0.15, E.io3);
        ringGauge(ctx, 540, 600, 175, k, { color: COL.accent, label: 'HALFWAY', show: (q) => (q >= 0.999 ? '6½ min' : (6.5 * q).toFixed(1) + ' min'), p: tw(t, c.getting - 0.1, c.getting + 0.4, E.out3) });
      } },
    ], { end: c.end });
  });
});
