'use strict';
/* TWIST — "Then Hobbes added a twist. Someone keeps every old plank as it comes off, and rebuilds the
   ship, in the same order. Now there are two ships. If both are the original, two ships are one.
   Hobbes called that absurd."
   The galley rewinds to all old planks. Hobbes raises a finger. The mechanism, held: each dark plank
   pops out, glows, flies on an arc over the quay and clicks into the same slot of the skeleton in
   the shed, bow first, as a pale one slides into the harbour hull; the camera cranes up as the shed
   hull fills. Wide: two ships, "NEW PLANKS" / "OLD PLANKS". Hobbes shakes his head: "ABSURD". */
(window.SCENE_DEFS = window.SCENE_DEFS || []).push(function () {
  const world = shWorld();
  const M = shMotion(), c = M.c;
  sfx(c.twist + 0.02, 'whoosh', 0.3);
  sfx(c.twist + 0.15, 'riser', 0.3, { dur: 1.2, pitch: 0.8 });
  sfx(c.hobbesT + 0.55, 'whoosh', 0.25);
  sfx(c.twistW, 'pop', 0.35);
  sfx(c.mech0, 'whoosh', 0.3);
  /* a wooden knock as each plank seats in the shed (every third, so it reads as a rhythm) */
  for (let i = 0; i < M.slots.length; i++) {
    const s0 = M.slots[i]; if ((s0.k + s0.j) % 3 || s0.s < 0) continue;
    for (let tt = M.B0; tt < M.B0 + M.SW + M.FD + 0.2; tt += 1 / 30) { const s = M.slot(i, tt); if (s.o.mode === 'shed') { sfx(tt, 'lock', 0.2, { pitch: 0.75 + 0.5 * hash(i * 1.7) }); break; } }
  }
  sfx(c.wide2, 'whoosh', 0.3);
  sfx(c.two, 'thump', 0.4);
  sfx(c.absurdShot, 'whoosh', 0.25);
  sfx(c.absurd, 'stamp', 0.55);
  addScene('twist', function (ctx, t) {
    const v = view3d(ctx, world, t, shCamAt);
    if (!v) return;
    const pr = (p) => v.project(p);
    /* two ships */
    const p2 = tw(t, c.two - 0.15, c.two + 0.35, E.lin) * (1 - tw(t, c.absurdShot - 0.3, c.absurdShot, E.lin));
    if (p2 > 0) {
      const a = pr(shPoint('harbourSide')), b = pr(shPoint('shedMid'));
      pointer(ctx, a[0], a[1], 300, Math.min(a[1] + 220, 1130), 'NEW PLANKS', { p: p2, t, color: 'data' });
      pointer(ctx, b[0], b[1], 640, 360, 'OLD PLANKS', { p: tw(t, c.two + 0.15, c.two + 0.65, E.lin) * (1 - tw(t, c.absurdShot - 0.3, c.absurdShot, E.lin)), t, color: 'accent' });
    }
    stamp(ctx, 'ABSURD', CX, 430, { p: tw(t, c.absurd - 0.1, c.absurd + 0.3, E.lin), color: 'alert', size: 120, angle: -0.08 });
  }, { type: 'cut' });
});
