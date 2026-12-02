'use strict';
/* TRICK — "The trick: a steel wagon spring on top, the rope tied to its middle. The rope's pull bent it
   into an arch, keeping its ends clear. Each post had a row of iron teeth. Cut the rope, and the
   spring snaps flat. Its ends shoot out, and catch a tooth. Losing the rope sets the brake."
   Slowed right down, close. The spring lying flat with the rope slack ("WAGON SPRING", the knot);
   the rope pulls tight and bends it into an arch, lifting the platform ("PULL"); close on the end,
   clear of the teeth ("CLEAR"); down the toothed bar, the teeth lighting in turn; back out: the rope
   is cut in frame, the spring snaps flat; close again, slower still: the end shoots out over a
   tooth and the platform settles onto it; pulled back: "NO ROPE = BRAKE ON". */
(window.SCENE_DEFS = window.SCENE_DEFS || []).push(function () {
  const world = otWorld();
  const M = otMotion(), c = M.c;
  sfx(c.trick + 0.02, 'whoosh', 0.4);
  sfx(c.wagon, 'pop', 0.3);
  sfx(c.tied, 'tick', 0.3);
  sfx(c.exPull, 'slide', 0.35);
  sfx(c.exBend0 + 0.2, 'riser', 0.25, { dur: 0.7 });
  sfx(c.keeping, 'whoosh', 0.25);
  for (let i = 0; i < 6; i++) sfx(c.each + 0.2 + i * 0.25, 'tick', 0.22, { pitch: 0.9 + i * 0.05 });
  sfx(c.exCut, 'slice', 0.6, { pitch: 0.9 });
  sfx(c.exFlat0 + 0.05, 'flip', 0.55);
  sfx(c.macro, 'whoosh', 0.3);
  sfx(c.mFlat0 + 0.1, 'slide', 0.4, { pitch: 0.6 });
  sfx(c.mDrop1, 'lock', 0.85, { pitch: 0.65 });
  sfx(c.mDrop1 + 0.02, 'impact', 0.45, { pitch: 0.55 });
  sfx(c.sum, 'whoosh', 0.3);
  sfx(c.brake, 'chime', 0.3);
  addScene('trick', function (ctx, t) {
    const v = view3d(ctx, world, t, otCam);
    if (!v) return;
    const P = (n) => v.project(otPoint(n, t));
    /* the spring, then the knot at its middle */
    const pS = tw(t, c.wagon - 0.2, c.wagon + 0.3, E.lin) * (1 - tw(t, c.tied - 0.3, c.tied, E.lin));
    if (pS > 0) { const a = P('spring'); pointer(ctx, a[0], a[1], 640, 540, 'WAGON SPRING', { p: pS, t, color: 'accent' }); }
    const pK = tw(t, c.tied - 0.1, c.tied + 0.3, E.lin) * (1 - tw(t, c.exPull - 0.35, c.exPull - 0.1, E.lin));
    if (pK > 0) { const a = P('knot'); circleIt(ctx, a[0], a[1], 70, 70, { p: pK, color: 'accent' }); pointer(ctx, a[0] + 50, a[1] - 40, 700, 470, 'ROPE TIED HERE', { p: pK, t, color: 'accent' }); }
    /* the pull */
    const pP = tw(t, c.pull - 0.15, c.pull + 0.3, E.lin) * (1 - tw(t, c.keeping - 0.45, c.keeping - 0.25, E.lin));
    if (pP > 0) {
      const a = P('knot'), b = v.project([0, OT.Y0 + 5.2, 0]);
      arrowTo(ctx, a[0] + 70, a[1] - 30, a[0] + 70, Math.max(260, b[1]), { p: pP, color: COL.subject, lw: 14, bend: 0 });
      text(ctx, 'PULL', a[0] + 110, Math.max(330, b[1] + 60), { size: 64, weight: 900, family: F.disp, color: COL.subject, align: 'left', alpha: pP });
    }
    /* the end, clear of the teeth */
    const pC = tw(t, c.clear - 0.3, c.clear + 0.2, E.lin) * (1 - tw(t, c.each - 0.35, c.each - 0.2, E.lin));
    if (pC > 0) {
      const a = P('dogR'), b = v.project([OT.POST_X - OT.TOOTH, otPoint('dogR', t)[1], 0.11]);
      withAlpha(ctx, pC, () => { polyline(ctx, [[a[0] + 14, a[1] + 70], [b[0] - 8, a[1] + 70]], COL.good, 9, E.out3(pC)); for (const x of [a[0] + 14, b[0] - 8]) polyline(ctx, [[x, a[1] + 45], [x, a[1] + 95]], COL.good, 8, 1); });
      stamp(ctx, 'CLEAR', CX, 430, { p: pC, color: 'good', size: 110, angle: -0.06 });
    }
    /* teeth */
    const pT = tw(t, c.teeth - 0.15, c.teeth + 0.25, E.lin) * (1 - tw(t, c.cutX - 0.6, c.cutX - 0.35, E.lin));
    if (pT > 0) stamp(ctx, 'IRON TEETH', CX, 430, { p: pT, color: 'accent', size: 100, angle: -0.06 });
    /* cut */
    const pX = tw(t, c.exCut - 0.05, c.exCut + 0.1, E.lin) * (1 - tw(t, c.exCut + 0.5, c.exCut + 0.8, E.lin));
    if (pX > 0) { const a = v.project(otPoint('exCut', t)); withAlpha(ctx, pX, () => { polyline(ctx, [[a[0] - 90, a[1] - 30], [a[0] + 90, a[1] + 30]], '#FFFFFF', 10, E.out3(clamp(pX * 2))); }); }
    if (t > c.exFlat0 && t < c.macro) stamp(ctx, 'SNAP', CX, 430, { p: tw(t, c.exFlat0 + 0.2, c.exFlat0 + 0.6, E.lin) * (1 - tw(t, c.macro - 0.3, c.macro, E.lin)), color: 'alert', size: 120, angle: -0.08 });
    /* the catch */
    const pL = tw(t, c.mDrop1 - 0.05, c.mDrop1 + 0.3, E.lin) * (1 - tw(t, c.sum - 0.3, c.sum, E.lin));
    if (pL > 0) { const a = P('dogR'); circleIt(ctx, a[0], a[1] + 20, 110, 80, { p: pL, color: 'accent' }); stamp(ctx, 'LOCKED', CX, 430, { p: pL, color: 'accent', size: 110, angle: -0.06 }); }
    const pB = tw(t, c.brake - 0.2, c.brake + 0.3, E.lin);
    if (pB > 0) stamp(ctx, 'NO ROPE = BRAKE ON', CX, 430, { p: pB, color: 'accent', size: 78, angle: -0.05 });
  }, { type: 'cut' });
});
