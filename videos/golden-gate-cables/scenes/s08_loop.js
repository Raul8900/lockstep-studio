'use strict';
/* LOOP — back on the bridge in the golden light: low behind the flag-decked wheel on its last trip, the camera climbs
   and swings up past it to the hook's opening frame (the three crew on the footwalk, the wheel, the north tower), and
   arrives there at rest on the video's last frame, so the replay runs straight on into "On May 20, 1936 …".
   The end frame mirrors s01_hook.js camA at t = 0 and its crew: keep the two in step if the hook changes. */
(window.SCENE_DEFS = window.SCENE_DEFS || []).push(function () {
  const c = { t0: beatOf('loop').t0 - 0.5, finished: at('loop', 'finished'), early: at('loop', 'early'), end: DATA.dur };
  const world = GG_LATE.world;
  sfx(c.t0 + 0.05, 'whoosh', 0.45);
  sfx(c.end - 0.5, 'swell', 0.3);
  /* the hook's crew and poses (s01_hook.js) */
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
  /* the hook's first camera (camA at t = 0) and where this climb starts: low behind the wheel, looking up at its flags */
  const fA = ggFloor(522.5, -1), END = { from: [522.5, fA[1] + 2.6, -GG.CZ - 2.9], to: [552.5, fA[1] + 15, -GG.CZ + 0.2], fov: 62 };
  const x0 = GG_LATE.loopWheelX(c.t0), f0 = ggFloor(x0, -1);
  const START = { from: [x0 - 9.5, f0[1] + 0.9, -GG.CZ - 4.6], to: [x0 + 3, f0[1] + 4.6, -GG.CZ + 0.6], fov: 54 };
  const cam = (t) => {
    const k = tw(t, c.t0, c.end, E.ioSine), L3 = (a, b) => [0, 1, 2].map((i) => lerp(a[i], b[i], k));
    /* the climb rises a little faster than it travels, so it reads as going up and over */
    const h = E.out2(clamp(k * 1.15)), from = L3(START.from, END.from);
    from[1] = lerp(START.from[1], END.from[1], lerp(k, h, 0.5));
    return { from, to: L3(START.to, END.to), fov: lerp(START.fov, END.fov, k) };
  };
  addScene('loop', function (ctx, t) {
    const v = view3d(ctx, world, t, cam, { motion: 'slow' });
    if (!v || !ggFig('frank')) return;
    ggStage(ctx, v, crew(t), { lookY: 1.2, light: [0.8, -0.6] });
  });
});
