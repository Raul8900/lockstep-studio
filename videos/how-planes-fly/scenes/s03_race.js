'use strict';
/* RACE — "But the smoke on top doesn't wait. It reaches the back first."  [held]
   Back in the tunnel: one pulse of smoke, the top half amber and the bottom half blue. The top
   reaches the trailing edge while the bottom is still a good way behind, and the flow freezes there.
   A hollow ring marks where the textbook says the top smoke should be. */
(window.SCENE_DEFS = window.SCENE_DEFS || []).push(function () {
  const c = hpCues(), fl = hpFlow(), world = tunnelWorld(), end = beatOf('numbers').t0;
  const tex = (x) => { const u = clamp((x - fl.LE[0]) / (fl.TE[0] - fl.LE[0])); return u; };
  /* the point on the upper surface at chord fraction u (for the textbook's ghost) */
  const up = fl.upper.slice().reverse();
  const upperAt = (u) => { const x = lerp(fl.LE[0], fl.TE[0], u); let k = 0; while (k < up.length - 2 && up[k + 1][0] < x) k++; const a = up[k], b = up[k + 1], e = clamp((x - a[0]) / ((b[0] - a[0]) || 1e-6)); return [x, lerp(a[1], b[1], e) + 0.07]; };
  sfx(c.race0, 'whoosh', 0.45);
  sfx(c.first, 'impact', 0.7);
  sfx(c.first + 0.3, 'riser', 0.25);
  addScene('race', function (ctx, t) {
    const cam = camPath(t, [[c.race0, TUN.side], [c.first, { from: [0.35, 0.05, 11.5], to: [0.35, -0.6, 0], fov: 40 }]]);
    const v = view3d(ctx, world, t, cam);
    if (!v) return;
    const r = raceRefs(t, c.raceRelease), z = HP.HALF + 0.14;
    const kFreeze = tw(t, c.first + 0.1, c.first + 0.5);
    /* the textbook's ghost: where the top smoke would be if it arrived with the bottom smoke */
    if (r.bot && r.bot[0] > fl.LE[0] - 0.4) {
      const g = upperAt(tex(r.bot[0])), [gx, gy] = v.project([g[0], g[1], z]);
      const a = win(t, c.wait - 0.2, end, 0.4, 0.3) * 0.9;
      withAlpha(ctx, a, () => { ring(ctx, gx, gy, 20, '#FFFFFF', 4, 0.9); });
      pointer(ctx, gx, gy - 18, gx - 130, 470, 'textbook: here', { p: win(t, c.first + 0.25, end, 0.6, 0.3), color: 'ink', size: 40 });
    }
    /* at the freeze: the gap between the top smoke at the trailing edge and the bottom smoke */
    if (kFreeze > 0 && r.top && r.bot) {
      const [tx, ty] = v.project([r.top[0], r.top[1], z]), [bx, by] = v.project([r.bot[0], r.bot[1], z]);
      withAlpha(ctx, kFreeze * win(t, 0, end, 0.1, 0.3), () => {
        polyline(ctx, [[bx, by + 46], [bx, by + 70], [tx, by + 70], [tx, ty + 30]], COL.alert, 7, E.out3(kFreeze));
      });
      pointer(ctx, tx, ty, tx - 40, 1130, 'top: already here', { p: win(t, c.first + 0.05, end, 0.5, 0.3), color: 'accent', size: 40 });
    }
  });
});
