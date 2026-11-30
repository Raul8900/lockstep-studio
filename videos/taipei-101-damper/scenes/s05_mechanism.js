'use strict';
/* MECHANISM — "The ball hangs like a giant pendulum, tuned to the tower's sway. When the tower leans
   one way, the ball swings the other, and its weight pulls the tower back."
   A side view of the cut at the top: the tower leans (blue arrow at the crown), the ball swings the
   other way (gold arrow), then the tower is pulled back (blue arrow back). Held on the swing. */
(window.SCENE_DEFS = window.SCENE_DEFS || []).push(function () {
  const world = tpWorld();
  const M = tpMotion(), c = M.c;
  sfx(c.mech + 0.02, 'whoosh', 0.5);
  sfx(c.pend, 'pop', 0.4);
  sfx(c.leans - 0.05, 'tick', 0.45);
  sfx(c.other - 0.05, 'tick', 0.5, { pitch: 1.2 });
  sfx(c.pulls - 0.05, 'lock', 0.45);
  addScene('mechanism', function (ctx, t) {
    const v = view3d(ctx, world, t, tpCam);
    if (!v) return;
    const out = 1 - tw(t, c.oil - 0.6, c.oil - 0.2, E.lin);
    const [bx, by] = v.project(tpPoint('ball', t));
    pointer(ctx, bx, by, 640, 520, 'PENDULUM', { p: tw(t, c.pend - 0.1, c.pend + 0.5, E.lin) * (1 - tw(t, c.tuned - 0.3, c.tuned, E.lin)), t, color: 'accent' });
    if (tw(t, c.tuned - 0.1, c.tuned + 0.3, E.lin) > 0 && t < c.leans - 0.2)
      stamp(ctx, 'TUNED', CX, 640, { p: tw(t, c.tuned - 0.05, c.tuned + 0.35, E.lin) * (1 - tw(t, c.leans - 0.6, c.leans - 0.2, E.lin)), color: 'accent' });
    /* the tower leans: a blue arrow at the crown, toward the lean */
    const [cx2, cy2] = v.project(tpPoint('crown', t));
    const pl = tw(t, c.leans - 0.15, c.leans + 0.4, E.lin) * (1 - tw(t, c.weight - 0.2, c.weight + 0.1, E.lin)) * out;
    arrowTo(ctx, CX - 170, 420, CX + 170, 420, { p: pl, color: 'subject', lw: 13, bend: -0.1 });
    if (pl > 0) withAlpha(ctx, clamp(pl * 2), () => text(ctx, 'TOWER', CX, 360, { align: 'center', size: 44, weight: 900, family: F.disp, color: COL.ink }));
    /* the ball swings the other way: a gold arrow under it, pointing left */
    const pb = tw(t, c.other - 0.25, c.other + 0.35, E.lin) * out;
    arrowTo(ctx, bx + 110, by + 120, bx - 150, by + 120, { p: pb, color: 'accent', lw: 13, bend: -0.12 });
    if (pb > 0) withAlpha(ctx, clamp(pb * 2) * out, () => text(ctx, 'BALL', bx - 175, by + 135, { align: 'right', size: 44, weight: 900, family: F.disp, color: COL.ink }));
    /* its weight pulls the tower back: the blue arrow returns, pointing back */
    const pp = tw(t, c.pulls - 0.15, c.pulls + 0.4, E.lin) * out;
    arrowTo(ctx, CX + 170, 420, CX - 170, 420, { p: pp, color: 'subject', lw: 13, bend: -0.1 });
    if (pp > 0) withAlpha(ctx, clamp(pp * 2), () => text(ctx, 'PULLED BACK', CX, 360, { align: 'center', size: 44, weight: 900, family: F.disp, color: COL.ink }));
  });
});
