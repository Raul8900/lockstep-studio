'use strict';
/* STORY — "Plutarch tells how Athens kept its hero's ship for centuries. Every time a plank rotted,
   they swapped in a new one."
   Plutarch on the quay with his scroll (a stylised Greek writer; no likeness claimed), name tag; he
   turns and gestures to the ship. Then along the lit side of the hull: one dark plank after another
   pops out and crumbles away, a pale new one slides into its place. A counter of old planks left. */
(window.SCENE_DEFS = window.SCENE_DEFS || []).push(function () {
  const world = shWorld();
  const M = shMotion(), c = M.c;
  sfx(c.story + 0.02, 'whoosh', 0.3);
  sfx(c.dolly, 'whoosh', 0.3);
  /* a soft knock for some of the planks going in */
  for (let i = 0; i < M.slots.length; i += 6) { for (let tt = M.A0; tt < M.A1; tt += 0.05) { const s = M.slot(i, tt); if (s.h === 'new') { sfx(tt + 0.35, 'tick', 0.16, { pitch: 0.8 + 0.4 * hash(i) }); break; } } }
  addScene('story', function (ctx, t) {
    view3d(ctx, world, t, shCamAt);
    nameTag(ctx, 'Plutarch', 'Greek writer · c. AD 100', 80, 330, { p: tw(t, c.plutarch, c.plutarch + 0.6, E.lin) * (1 - tw(t, c.dolly - 0.3, c.dolly, E.lin)) });
    oldCounter(ctx, t, M, c);
  }, { type: 'cut' });
});
/* the count of old planks still in the harbour hull, from the first swap until none is left */
function oldCounter(ctx, t, M, c) {
  const p = tw(t, c.dolly + 0.1, c.dolly + 0.5, E.lin) * (1 - tw(t, c.never - 0.4, c.never - 0.1, E.lin));
  if (p <= 0) return;
  let n = 0;
  for (let i = 0; i < M.slots.length; i++) { const s = M.slot(i, t); if (s.o.mode === 'harbour') n++; }
  withAlpha(ctx, p, () => bigNumber(ctx, n, CX, 400, { p: 1, count: false, size: 170, color: n > 0 ? 'data' : 'good', label: 'OLD PLANKS LEFT' }));
}
