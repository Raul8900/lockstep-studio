'use strict';
/* PAYOFF — "In 1857, a store on Broadway put one in for its shoppers. Modern elevators still carry brakes
   that clamp their guide rails. And it all goes back to the day"
   The Haughwout Building on Broadway (Tony Hisgett, CC BY 2.0), a slow tilt up the facade; then a
   modern car in its shaft, its safety wedges clamping the rails; then back in the hall, pushing in
   to the opening frame as the axe swings in: the first line finishes the sentence. */
(window.SCENE_DEFS = window.SCENE_DEFS || []).push(function () {
  const world = otWorld();
  const M = otMotion(), c = M.c;
  const pic = useImage('haughwout');
  sfx(c.pay + 0.02, 'flip', 0.4);
  sfx(c.y1857, 'chime', 0.3);
  sfx(c.shaft, 'whoosh', 0.4);
  sfx(c.clamp - 0.02, 'lock', 0.7, { pitch: 0.9 });
  sfx(c.back - 0.05, 'whoosh', 0.5);
  sfx(c.end - 0.4, 'riser', 0.3, { dur: 0.4 });
  addScene('payoff', function (ctx, t) {
    if (t < c.shaft) {
      photoPath(ctx, pic, t, [
        [c.pay, { z: 1.4, x: 0.5, y: 0.78 }],
        [c.broadway, { z: 1.25, x: 0.5, y: 0.55 }],
        [c.shaft, { z: 1.15, x: 0.5, y: 0.38 }],
      ]);
      bigNumber(ctx, 1857, CX, 470, { p: tw(t, c.y1857 - 0.2, c.y1857 + 0.4, E.lin) * (1 - tw(t, c.broadway - 0.3, c.broadway, E.lin)), count: false, sep: false, size: 220, color: 'accent', t, hit: c.y1857 });
      nameTag(ctx, 'Haughwout Building, Broadway', 'Photo: Tony Hisgett, CC BY 2.0', 80, 360, { p: tw(t, c.broadway - 0.2, c.broadway + 0.4, E.lin) });
      return;
    }
    const v = view3d(ctx, world, t, otCam);
    if (!v) return;
    const p = tw(t, c.clamp - 0.1, c.clamp + 0.4, E.lin) * (1 - tw(t, c.and - 0.3, c.and, E.lin));
    if (p > 0) {
      const a = v.project([OT.SHAFT[0] + 1.5, OT.CAR_Y - M.carDrop(t) + 0.2, 0.15]);
      pointer(ctx, a[0], a[1], 520, 560, 'CLAMPS THE RAIL', { p, t, color: 'accent' });
    }
  });
});
