'use strict';
/* HOOK — May 1936, golden hour. Shot A: low over the Pacific-side footwalk near the north tower, the flag-decked wheel
   rolls toward the tower with its bright loop while three of the crew watch it go; the camera dollies after it and
   27,572 lands in the sky on its word. Shot B (on "wires"): close on the wheel against the low sun, the bright loop
   in its groove, the flags lit from behind. */
(window.SCENE_DEFS = window.SCENE_DEFS || []).push(function () {
  const M = GG_MAIN();
  const c = { n: at('hook', '27,572'), wires: at('hook', 'wires'), wheel: at('hook', 'wheel'), last: at('hook', 'last'), end: beatOf('hook').t1 + 0.5 };
  const world = ggMainWorld();
  sfx(0.05, 'swell', 0.35);
  sfx(c.n, 'impact', 0.55);
  sfx(c.wires - 0.25, 'whoosh', 0.5);

  const crew = ggHookCrew;

  /* shot A: a medium shot of the crew from just in front of them, at eye height, the wheel and its flags rolling on
     past them toward the tower behind; a slow push in */
  const camA = ggHookCamA;
  /* shot B: low on the bay side of the wheel, looking past it toward the low sun */
  const camB = (t) => {
    const k = tw(t, c.wires - 0.2, c.end, E.ioSine), x = M.hookX(t);
    const f = ggFloor(x, -1);
    return { from: [x - lerp(5.2, 4.4, k), f[1] + lerp(2.2, 2.4, k), -GG.CZ + lerp(4.4, 3.8, k)], to: [x + 0.3, f[1] + 2.9, -GG.CZ - 0.3], fov: 56 };
  };

  addScene('hook', function (ctx, t) {
    shots(ctx, t, [
      { at: 0, draw: (ctx, t) => {
        const v = view3d(ctx, world, t, camA, { motion: 'slow' });
        if (!v || !ggFig('frank')) return;
        ggStage(ctx, v, crew(t), { lookY: 1.2, light: [0.8, -0.6] });
        bigNumber(ctx, 27572, 540, 340, { p: tw(t, c.n - 0.05, c.n + 1.1, E.out3), from: 0, t, hit: c.n + 1.1, size: 210, color: COL.accent });
      } },
      { at: c.wires - 0.2, draw: (ctx, t) => {
        view3d(ctx, world, t, camB, { motion: 'slow' });
      } },
    ], { end: c.end });
  });
});
