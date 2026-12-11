'use strict';
/* NUMBERS — "And a Cessna's wing is barely longer on top. By that rule, it would need seven hundred
   kilometres an hour just to stay up."
   A Cessna 172 on a dark stage; along its wing to the tip, where the section shows; its top and
   bottom unroll into two bars that are nearly the same. Then the airspeed dial: the needle sweeps
   past the red line to 700. */
(window.SCENE_DEFS = window.SCENE_DEFS || []).push(function () {
  const c = hpCues(), world = planeWorld(), sec = cessnaSection(), end = beatOf('turning').t0;
  const ZT = 5.52;
  sfx(c.num0 - 0.2, 'whoosh', 0.25);
  sfx(c.barely, 'tick', 0.45);
  sfx(c.rule - 0.25, 'whoosh', 0.4);
  sfx(c.seven, 'riser', 0.5);
  sfx(c.stay - 0.1, 'impact', 0.6);
  /* a surface as drawn on the section (screen points and running length) */
  const trace = (v, pts) => {
    const P = pts.map((p) => v.project([p[0], p[1], ZT]));
    let L = 0; const acc = [0]; for (let i = 1; i < P.length; i++) { L += Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]); acc.push(L); }
    return { P, acc, L };
  };
  /* …then straightened into a bar at height y from x0, at scale s */
  const unroll = (ctx, tr, col, y, k, x0, s) => {
    polyline(ctx, tr.P.map((p, i) => [lerp(p[0], x0 + tr.acc[i] * s, k), lerp(p[1], y, k)]), col, 10, 1);
    return tr.L * s;
  };
  addScene('numbers', function (ctx, t) {
    shots(ctx, t, [
      { at: c.num0, draw: (ctx, t) => {
        const v = view3d(ctx, world, t, camPath(t, [[c.num0, { from: [-13.5, 7.5, 20.5], to: [3.6, 0.9, 0.8], fov: 40 }],
          [c.barely - 0.3, { from: [2.6, 2.4, 10.8], to: [2.9, 2.05, 5.5], fov: 34 }]]));
        if (!v) return;
        nameTag(ctx, 'Cessna 172', 'the most-built plane ever', 80, 430, { p: win(t, c.cessna - 0.2, c.barely - 0.2, 0.4, 0.3) });
        const k = tw(t, c.barely + 0.1, c.barely + 0.9), a = win(t, c.barely - 0.1, c.rule, 0.3, 0.25);
        if (a > 0) withAlpha(ctx, a, () => {
          fillRR(ctx, 70, 880, 940, 270, 26, `rgba(10,12,16,${(0.8 * k).toFixed(3)})`);
          const tu = trace(v, sec.upper), tl = trace(v, sec.lower), s = lerp(1, 600 / Math.max(tu.L, tl.L), k);
          const Lu = unroll(ctx, tu, COL.accent, 1020, k, 110, s), Ll = unroll(ctx, tl, COL.data, 1090, k, 110, s);
          const lab = clamp((k - 0.7) / 0.3);
          text(ctx, 'top', 110 + Lu + 22, 1034, { size: 40, weight: 800, family: F.disp, color: COL.accent, alpha: lab });
          text(ctx, 'bottom', 110 + Ll + 22, 1104, { size: 40, weight: 800, family: F.disp, color: COL.data, alpha: lab });
          text(ctx, 'only about 1.5% longer on top', CX, 950, { size: 46, weight: 800, family: F.disp, color: COL.ink, align: 'center', alpha: lab });
        });
      } },
      { at: c.rule - 0.15, cut: 'flash', draw: (ctx, t) => {
        const v = view3d(ctx, world, t, camPath(t, [[c.rule, { from: [40, 1.52, 10.5], to: [40, 1.52, 0], fov: 40 }], [end, { from: [40, 1.54, 10.0], to: [40, 1.54, 0], fov: 40 }]], { ease: E.lin }));
        if (!v) return;
        { const a = dialAngle(302), q = v.project([DIAL.at[0] + Math.cos(a) * DIAL.r * 0.9, DIAL.at[1] - Math.sin(a) * DIAL.r * 0.9, DIAL.at[2] + 0.12]);
          pointer(ctx, q[0], q[1], q[0] + 70, 560, 'red line: 302 km/h', { p: win(t, c.seven + 0.2, end + 0.5, 0.5, 0.3), color: 'alert', size: 38 }); }
        bigNumber(ctx, 700, CX, 400, { p: tw(t, c.seven - 0.1, c.stay, E.lin), suffix: ' km/h', size: 170, t, hit: c.stay, color: 'alert' });
      } },
    ], { end });
  });
});
