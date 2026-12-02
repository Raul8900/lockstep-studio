'use strict';
/* PAYOFF — "In 1857, a Broadway store put one in for its shoppers. Today's elevators still grab their
   rails if a car falls too fast. It all started with one stunt."
   The Haughwout Building on Broadway (Tony Hisgett, CC BY 2.0), tilting up the facade; a modern car
   running down its shaft, over speed, its safety wedges grabbing the rails in sparks; then back in
   the hall, rising to the opening frame as the axe arrives at the rope: the first line comes next. */
(window.SCENE_DEFS = window.SCENE_DEFS || []).push(function () {
  const world = otWorld();
  const M = otMotion(), c = M.c;
  const pic = useImage('haughwout');
  sfx(c.pay + 0.02, 'flip', 0.4);
  sfx(c.y1857, 'chime', 0.3);
  sfx(c.shaft, 'whoosh', 0.4);
  sfx(c.grab - 0.05, 'lock', 0.75, { pitch: 0.9 });
  sfx(c.grab - 0.03, 'slide', 0.4, { pitch: 1.4 });
  sfx(c.back - 0.05, 'whoosh', 0.5);
  sfx(c.end - 0.45, 'riser', 0.3, { dur: 0.45 });
  addScene('payoff', function (ctx, t) {
    if (t < c.shaft) {
      photoPath(ctx, pic, t, [
        [c.pay, { z: 1.4, x: 0.5, y: 0.78 }],
        [c.broadway, { z: 1.25, x: 0.5, y: 0.55 }],
        [c.shaft, { z: 1.15, x: 0.5, y: 0.38 }],
      ]);
      bigNumber(ctx, 1857, CX, 470, { p: tw(t, c.y1857 - 0.2, c.y1857 + 0.4, E.lin) * (1 - tw(t, c.broadway - 0.3, c.broadway, E.lin)), count: false, sep: false, size: 220, color: 'accent', t, hit: c.y1857 });
      nameTag(ctx, 'Haughwout Building, Broadway', 'Photo: Tony Hisgett, CC BY 2.0', 80, 1430, { p: tw(t, c.broadway - 0.2, c.broadway + 0.4, E.lin) });
      return;
    }
    const v = view3d(ctx, world, t, otCam);
    if (!v) return;
    const p = tw(t, c.grab - 0.05, c.grab + 0.35, E.lin) * (1 - tw(t, c.back - 0.4, c.back - 0.1, E.lin));
    if (p > 0) {
      const a = v.project([OT.SHAFT[0] + 1.5, M.carY(t) + 0.2, 0.15]);
      pointer(ctx, a[0], a[1], 500, 560, 'GRABS THE RAIL', { p, t, color: 'accent' });
    }
  }, { type: 'cut' });
});
