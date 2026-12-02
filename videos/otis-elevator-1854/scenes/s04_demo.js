'use strict';
/* DEMO — "So at New York's Crystal Palace, he went up, and gave the signal. It dropped a few inches,
   and stopped. He bowed. "All safe, gentlemen. All safe.""
   The 1853 lithograph of the hall (Library of Congress), then the hall in 3D: from among the crowd
   the platform rides up; Otis raises his arm; the assistant swings; long lens from the crowd as the
   rope parts and the platform drops and stops dead; beside the bar, the dog sitting on its tooth,
   "A FEW INCHES"; Otis takes off his hat and bows; over his shoulder, the crowd cheering. */
(window.SCENE_DEFS = window.SCENE_DEFS || []).push(function () {
  const world = otWorld();
  const M = otMotion(), c = M.c;
  const pic = useImage('crystal-palace');
  const tc = c.part1 + M.TC / 0.4;
  sfx(c.demo + 0.02, 'flip', 0.4);
  sfx(c.ride, 'whoosh', 0.3);
  sfx(c.signal, 'pop', 0.25);
  sfx(c.axe1 + 0.1, 'whoosh', 0.3, { pitch: 0.7 });
  sfx(c.hit1, 'slice', 0.6, { pitch: 0.8 });
  sfx(c.part1, 'rip', 0.5, { pitch: 0.8 });
  sfx(tc, 'lock', 0.8, { pitch: 0.7 });
  sfx(tc + 0.02, 'impact', 0.45, { pitch: 0.6 });
  sfx(c.few - 0.1, 'tick', 0.35);
  sfx(c.safe, 'chime', 0.3);
  addScene('demo', function (ctx, t) {
    if (t < c.ride) {
      photoPath(ctx, pic, t, [
        [c.demo, { z: 1.55, x: 0.5, y: 0.3 }],
        [c.ride, { z: 1.3, x: 0.5, y: 0.58 }],
      ]);
      nameTag(ctx, 'New York Crystal Palace', 'Lithograph, 1853 · Library of Congress', 80, 360, { p: tw(t, c.crystal - 0.2, c.crystal + 0.4, E.lin) });
      return;
    }
    const v = view3d(ctx, world, t, otCam);
    if (!v) return;
    /* a few inches: the dog's height before and after, beside the bar */
    const pm = tw(t, c.few - 0.1, c.few + 0.35, E.lin), fade = 1 - tw(t, c.stopped + 0.2, c.stopped + 0.45, E.lin);
    if (pm > 0 && fade > 0) {
      const tip = otPoint('dogR', t), x = tip[0] - 0.02;
      const a = v.project([x, OT.Y0 + OT.DOG_Y - 0.035, 0.14]), b = v.project([x, OT.Y0 + OT.DOG_Y - 0.035 - OT.DROP, 0.14]);
      withAlpha(ctx, fade, () => {
        polyline(ctx, [[a[0] - 60, a[1]], [b[0] - 60, b[1]]], COL.accent, 10, E.out3(pm));
        for (const p of [a, b]) polyline(ctx, [[p[0] - 95, p[1]], [p[0] - 25, p[1]]], COL.accent, 8, pm);
      });
      stamp(ctx, 'A FEW INCHES', CX, 470, { p: tw(t, c.few, c.few + 0.5, E.lin) * fade, color: 'accent', size: 110 });
    }
    if (t > c.gentlemen - 0.1) text(ctx, '“All safe, gentlemen.”', CX, 420, { size: 70, weight: 800, family: F.disp, color: COL.ink, align: 'center', alpha: tw(t, c.gentlemen - 0.1, c.gentlemen + 0.3, E.lin) });
  }, { type: 'flash' });
});
