'use strict';
/* HOOK — "In 1854, Elisha Otis rode a platform above a crowd, and ordered its only rope cut."
   Frame 0: looking down past the assistant's axe, already in the rope, to Otis on the platform and
   the crowd far below; in slow motion the rope parts, the spring snaps, Otis braces as the platform
   starts to drop — and we cut away before we see whether it stops. Then from the crowd: the
   platform rides up with Otis waving; he signals; the assistant winds up and swings. */
(window.SCENE_DEFS = window.SCENE_DEFS || []).push(function () {
  const world = otWorld();
  const M = otMotion(), c = M.c;
  sfx(0, 'slice', 0.55, { pitch: 0.6 });
  sfx(0.25, 'rip', 0.55, { pitch: 0.7 });
  sfx(0.7, 'flip', 0.35, { pitch: 0.6 });
  sfx(c.flash - 0.25, 'riser', 0.35, { dur: 0.3 });
  sfx(c.flash, 'whoosh', 0.45);
  sfx(c.signal0 + 0.1, 'pop', 0.25);
  sfx(c.axe0 + 0.1, 'whoosh', 0.3, { pitch: 0.7 });
  sfx(c.cut0 + 0.3, 'slice', 0.6, { pitch: 0.8 });
  addScene('hook', function (ctx, t) {
    const v = view3d(ctx, world, t, otCam);
    if (!v) return;
    bigNumber(ctx, 1854, CX, 430, { p: tw(t, 0.1, 0.4, E.lin) * (1 - tw(t, c.flash - 0.25, c.flash, E.lin)), count: false, sep: false, size: 200, color: 'accent', t, hit: 0.46 });
    nameTag(ctx, 'Elisha Otis', 'New York, 1854', 80, 380, { p: tw(t, c.elisha - 0.1, c.elisha + 0.5, E.lin) * (1 - tw(t, c.signal0 - 0.5, c.signal0 - 0.2, E.lin)) });
    if (t > c.axe0 + 0.2) {
      const a = v.project(otPoint('axe', t));
      pointer(ctx, a[0], a[1], 620, 520, 'THE ONLY ROPE', { p: tw(t, c.axe0 + 0.3, c.axe0 + 0.7, E.lin), t, color: 'alert' });
    }
  }, { type: 'cut' });
});
