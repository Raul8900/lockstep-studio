'use strict';
/* MECHANISM — "The trick was a wagon spring above the platform. The rope's pull kept it bent. When the rope
   went slack, the spring snapped straight, and its ends jammed into teeth on the guide rails."
   Square on to the crosshead: the bent spring ("WAGON SPRING"), an arrow up the rope ("PULL"); the
   rope goes slack, the spring snaps flat, its brass ends land on the teeth ("TEETH"), held. */
(window.SCENE_DEFS = window.SCENE_DEFS || []).push(function () {
  const world = otWorld();
  const M = otMotion(), c = M.c;
  sfx(c.mech + 0.02, 'whoosh', 0.4);
  sfx(c.spring, 'pop', 0.3);
  sfx(c.pull, 'slide', 0.3);
  sfx(c.slack, 'slide', 0.25, { pitch: 0.7 });
  sfx(c.snapped2 - 0.05, 'flip', 0.5);
  sfx(c.jammed, 'lock', 0.75, { pitch: 0.8 });
  sfx(c.teeth, 'tick', 0.35);
  addScene('mechanism', function (ctx, t) {
    const v = view3d(ctx, world, t, otCam);
    if (!v) return;
    const pS = tw(t, c.wagon - 0.2, c.wagon + 0.3, E.lin) * (1 - tw(t, c.pull - 0.4, c.pull - 0.1, E.lin));
    if (pS > 0) { const a = v.project(otPoint('spring', t)); pointer(ctx, a[0], a[1], 700, 560, 'WAGON SPRING', { p: pS, t, color: 'accent' }); }
    const pP = tw(t, c.pull - 0.2, c.pull + 0.3, E.lin) * (1 - tw(t, c.slack - 0.4, c.slack, E.lin));
    if (pP > 0) {
      const r0 = v.project(otPoint('springMid', t)), r1 = v.project([0, OT.Y0 + OT.FRAME_H + 2.2, 0]);
      arrowTo(ctx, r0[0] + 40, r0[1] - 40, r1[0] + 40, r1[1], { p: pP, color: COL.subject, lw: 12 });
      const rp = v.project([0, OT.Y0 + OT.FRAME_H + 1.6, 0]);
      pointer(ctx, rp[0], rp[1], 720, 470, 'PULL', { p: pP, t, color: 'subject' });
    }
    const pT = tw(t, c.teeth - 0.2, c.teeth + 0.3, E.lin) * (1 - tw(t, c.pay - 0.4, c.pay, E.lin));
    if (pT > 0) { const a = v.project(otPoint('dogR', t)); pointer(ctx, a[0], a[1], 760, 1480, 'TEETH', { p: pT, t, color: 'accent' }); }
  }, { type: 'cut' });
});
