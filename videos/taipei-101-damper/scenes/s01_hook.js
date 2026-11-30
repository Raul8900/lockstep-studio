'use strict';
/* HOOK — "Typhoon Soudelor hit Taiwan in 2015, and a steel ball inside Taipei 101 swung a full metre."
   Taipei 101 in a typhoon at dusk, rain streaking; the facade round floors 87–92 is cut away and the
   gold ball is already swinging inside. Lightning on "Soudelor"; the camera pushes in to the ball,
   which reaches the end of its swing on "metre": a 1 m measure spans it. */
(window.SCENE_DEFS = window.SCENE_DEFS || []).push(function () {
  const world = tpWorld();
  const M = tpMotion(), c = M.c;
  const k = { y2015: at('hook', '2015'), ball: at('hook', 'ball'), inside: at('hook', 'inside'), t101: at('hook', '101'), swung: at('hook', 'swung'), end: beatOf('ball').t0 - 0.5 };
  sfx(0, 'boot', 0.35);
  sfx(M.strikes[0], 'impact', 0.6, { pitch: 0.55 });
  sfx(k.ball - 0.6, 'whoosh', 0.4);
  sfx(c.metre - 0.05, 'impact', 0.45, { pitch: 1.2 });
  addScene('hook', function (ctx, t) {
    const v = view3d(ctx, world, t, tpCam);
    if (!v) return;
    /* the measure: from the ball's centre at rest to its centre at the end of the swing */
    const pm = tw(t, c.metre - 0.35, c.metre + 0.25, E.lin), fade = 1 - tw(t, k.end - 0.5, k.end, E.lin);
    if (pm > 0 && fade > 0) {
      const th = M.theta(t), yb = TP.BALL[1] + TP.BALL_R + 1.4;
      const a = v.project(tpTowerPoint([0, yb, 2.9], th)), b = v.project(tpTowerPoint([M.d(t), yb, 2.9], th));
      withAlpha(ctx, fade, () => {
        polyline(ctx, [[a[0], a[1]], [lerp(a[0], b[0], E.out3(pm)), lerp(a[1], b[1], E.out3(pm))]], COL.accent, 14, 1);
        for (const p of [a, b]) polyline(ctx, [[p[0], p[1] - 34], [p[0], p[1] + 34]], COL.accent, 10, pm);
      });
      bigNumber(ctx, 1, CX, 400, { p: tw(t, c.metre - 0.1, c.metre + 0.6, E.lin) * fade, count: false, suffix: ' m', size: 210, color: 'accent', t, hit: c.metre, label: 'A FULL METRE' });
    }
    nameTag(ctx, 'Typhoon Soudelor', 'Taiwan, August 2015', 80, 380, { p: tw(t, M.strikes[0] + 0.1, M.strikes[0] + 0.7, E.lin) * (1 - tw(t, k.inside, k.t101, E.lin)) });
  });
});
