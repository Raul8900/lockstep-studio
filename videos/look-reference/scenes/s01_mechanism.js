'use strict';
/* MECHANISM — reference still 1 (ref-mechanism.jpg): the Taipei 101 damper ball on the studio-dark stage.
   What it shows: an object lit like a product shot. A warm key high on the left rakes across the 41 plates
   so each seam catches a line of light; a cool rim behind on the right outlines the ball against a dark
   backdrop that glows softly just behind it; the pistons stand on a dark floor with contact shadow under
   every foot; a 3/4 view from a little below the ball's middle, on a 50 mm-ish lens, with the far pistons
   falling out of focus. One hero, nothing else in frame. */
(window.SCENE_DEFS = window.SCENE_DEFS || []).push(function () {
  const CAM = { from: [16, 17.5, 28], to: [0, 6.4, 0], fov: 27 };
  const world = world3d(async (T, w) => {
    const toBall = [0 - CAM.from[0], RF.BALL_Y + 6 - CAM.from[1], 0 - CAM.from[2]], l = Math.hypot(...toBall);   // the glow a little above the ball
    await w.lightRig('studio-dark', {
      glow: toBall.map((x) => x / l), glowSize: 0.34, glowColor: '#4a5366', key: 4.0, rim: 12, floor: '#15181d', floorRoughness: 0.5, pool: { radius: 12, height: 40, intensity: 9000 },
      keyDir: [-18, 15, 5], rimDir: [12, 16, -16], area: 16, fogNear: 34, fogFar: 90,
    });
    const d = refDamper(T, w, { swing: 0.35 });
    d.group.rotation.y = Math.PI / 8;              // no piston pointing straight at the lens
    w.contact(d.parts, { size: [16, 16], at: [0, 0], height: 1.6, darkness: 1.4, blur: 3, opacity: 0.8 });
    return () => {};
  }, { film: { samples: 16, aperture: 0.12, focus: 32.5, exposure: 1.0, near: 0.2, far: 400 } });

  addScene('mechanism', function (ctx, t) {
    view3d(ctx, world, t, () => CAM, { motion: 'still', dof: true });
  });
});
