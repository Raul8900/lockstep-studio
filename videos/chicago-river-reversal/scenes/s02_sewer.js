'use strict';
/* SEWER — "For decades, the river carried the city's sewage into Lake Michigan. And two miles out,
   the city drank from the same lake."
   Follow the brown water out of the mouth into the lake, then rise and pull out to the crib, two
   miles offshore, with its tunnel back to the city. */
(window.SCENE_DEFS = window.SCENE_DEFS || []).push(function () {
  const c = { start: beatOf('sewer').t0 - 0.5, sewage: at('sewer', 'sewage'), lake: at('sewer', 'michigan'), two: at('sewer', 'two'),
    miles: at('sewer', 'miles'), drank: at('sewer', 'drank'), end: beatOf('typhoid').t0 - 0.5 };
  const world = chicagoWorld();
  sfx(c.start, 'whoosh', 0.4);
  sfx(c.two - 0.2, 'slide', 0.4);
  addScene('sewer', function (ctx, t) {
    const v = view3d(ctx, world, t, camPath(t, [
      [c.start, { from: [-1.9, 0.9, 1.3], to: [0.4, 0.0, 0.0], fov: 44 }],
      [c.lake, { from: [-0.6, 1.3, 1.5], to: [1.1, 0.0, -0.1], fov: 42 }],
      [c.drank, { from: [0.2, 3.2, 3.4], to: [1.15, 0.0, -0.35], fov: 40 }],
      [c.end, { from: [0.25, 3.35, 3.55], to: [1.15, 0.0, -0.35], fov: 39 }],
    ]));
    if (!v) return;
    const k = tw(t, c.two - 0.3, c.miles + 0.3, E.lin);
    if (k > 0) {                                         // the distance, shore to crib, in yellow dashes
      const a = v.project([PUMP[0], 0.02, PUMP[2] - 0.12]), b = v.project([CRIB[0], 0.02, CRIB[2] - 0.12]);
      const bx = lerp(a[0], b[0], k), by = lerp(a[1], b[1], k);
      ctx.save(); ctx.strokeStyle = COL.accent; ctx.lineWidth = 7; ctx.setLineDash([22, 14]); ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(bx, by); ctx.stroke(); ctx.restore();
      const mx = (a[0] + b[0]) / 2, my = Math.min(a[1], b[1]) - 70;
      text(ctx, '2 MILES', mx, my, { size: 76, weight: 900, family: F.disp, color: COL.accent, align: 'center', alpha: tw(t, c.miles - 0.2, c.miles + 0.3), stroke: 'rgba(0,0,0,0.6)', strokeW: 10 });
    }
    const cp = v.project([CRIB[0], 0.25, CRIB[2]]);
    pointer(ctx, cp[0], cp[1], cp[0] - 60, 470, 'DRINKING-WATER INTAKE', { p: tw(t, c.drank - 0.2, c.drank + 0.5, E.lin), size: 40 });
  });
});
