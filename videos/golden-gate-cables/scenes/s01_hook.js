'use strict';
/* HOOK — May 1936, golden hour. Shot A: low over the Pacific-side footwalk near the north tower, the flag-decked wheel
   rolls toward the tower with its bright loop while three of the crew watch it go; the camera dollies after it and
   27,572 lands in the sky on its word. Shot B (on "wires"): close on the wheel against the low sun, the bright loop
   in its groove, the flags lit from behind. */
(window.SCENE_DEFS = window.SCENE_DEFS || []).push(function () {
  const M = GG_MAIN();
  const c = { n: at('hook', '27,572'), wires: at('hook', 'wires'), end: beatOf('hook').t1 + 0.5 };
  const world = ggMainWorld();
  sfx(0.05, 'swell', 0.35);
  sfx(c.n, 'impact', 0.55);
  sfx(c.wires - 0.25, 'whoosh', 0.5);

  /* the crew: on the footwalk a few metres behind the wheel, watching it roll on toward the tower */
  const CREW = [['frank', 535.0, -1.15, -1.75, -0.6], ['walt', 533.2, -1.25, -2.0, -2.2], ['gus', 531.4, -1.05, -1.2, -0.8]];
  const POSES = {
    frank: { shift: 0.015, tilt: 2, head: { pitch: -14 }, arms: { l: { a: 6, e: 22 }, r: { a: 120, e: 10, hand: 'point' } }, legs: { l: { x: -0.05 }, r: { x: 0.07 } } },
    walt: { shift: 0.02, tilt: 3, head: { pitch: -4 }, face: { smile: 0.5 }, arms: { l: { a: 6, e: 18 }, r: { a: 10, e: 30 } }, legs: { l: { x: -0.06 }, r: { x: 0.08 } } },
    gus: { shift: -0.02, tilt: -3, head: { pitch: -10 }, arms: { l: { a: 4, e: 24 }, r: { a: 5, e: 12 } }, legs: { l: { x: -0.08 }, r: { x: 0.05 } } },
  };
  const crew = (t) => CREW.map(([n, x, dz, face, look]) => {
    const f = ggFloor(x, -1, dz);
    return { fig: ggFig(n), at: [f[0], f[2]], y: f[1], face, look, pose: POSES[n], t, still: true };
  });

  /* shot A: just behind the crew, a little above the footwalk, looking north along it to the wheel and the tower */
  const camA = (t) => {
    const k = tw(t, 0, c.wires, E.ioSine), x = lerp(522.5, 525.5, k);
    const f = ggFloor(x, -1);
    return { from: [x, f[1] + lerp(2.6, 2.3, k), -GG.CZ - 2.9], to: [x + 30, f[1] + lerp(15, 16.5, k), -GG.CZ + 0.2], fov: 62 };
  };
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
        bigNumber(ctx, 27572, 540, 560, { p: tw(t, c.n - 0.05, c.n + 1.1, E.out3), from: 0, t, hit: c.n + 1.1, size: 210, color: COL.accent });
      } },
      { at: c.wires - 0.2, draw: (ctx, t) => {
        view3d(ctx, world, t, camB, { motion: 'slow' });
      } },
    ], { end: c.end });
  });
});
