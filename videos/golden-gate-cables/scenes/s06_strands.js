'use strict';
/* STRANDS — the cable's cut end on a dark stage. The loose wires gather into 61 hexagonal strands on "bundled …
   strands"; on "hydraulic jacks" a ring of six jacks closes in round the bundle, their curved shoes land on its
   corners on "squeezed" and press the strands into one round cable by "round"; held round, then the shoes back off a
   little so the finished cable shows clear. "61" stands above the bundle on its word. */
(window.SCENE_DEFS = window.SCENE_DEFS || []).push(function () {
  const c = {
    t0: beatOf('strands').t0 - 0.5, bundled: at('strands', 'bundled'), strands: at('strands', 'strands'), jacks: at('strands', 'jacks'),
    squeezed: at('strands', 'squeezed'), n61: at('strands', '61'), one: at('strands', 'one'), round: at('strands', 'round'), end: beatOf('strands').t1 + 0.85,
  };
  const world = ggSectionWorld({
    key: 'section',
    progress: (t) => ggSectionProgress(t, c),
    jacks: (t) => ggSectionJacks(t, c),
  });
  sfx(c.bundled - 0.2, 'slide', 0.4);
  sfx(c.jacks - 0.6, 'whoosh', 0.5);
  sfx(c.squeezed + 0.2, 'thump', 0.6);
  sfx(c.n61, 'pop', 0.5);
  sfx(c.round + 0.1, 'lock', 0.6);
  const Y = GG_SEC.Y;
  /* one continuous, eased move: close on the loose wires, easing back as the ring of jacks arrives (so the whole
     bundle and the shoes are in frame for the squeeze), then a slow push in on the round cable */
  const cam = (t) => {
    const out = tw(t, c.t0, c.jacks + 0.4, E.ioSine), back = tw(t, c.squeezed, c.end, E.ioSine);
    const d = lerp(lerp(4.0, 4.75, out), 4.2, back);
    const x = lerp(lerp(0.3, 0.22, out), 0.16, back), y = lerp(0.3, 0.26, out);
    return { from: [x * d / 4, Y + y * d / 4, d], to: [0, Y - 0.17, -0.25], fov: 36, focus: d };
  };
  addScene('strands', function (ctx, t) {
    const v = view3d(ctx, world, t, cam, { motion: 'slow', dof: true });
    if (!v) return;
    /* "61": a big number standing above the bundle, from its word until the squeeze closes */
    const p = win(t, c.n61 - 0.05, c.round - 0.2, 0.0, 0.35);
    if (p > 0) {
      const [px, py] = v.project([0, Y + GG_SEC.RC + 0.36, 0]);
      bigNumber(ctx, 61, px, Math.max(345, py), { p: prog(t, c.n61 - 0.05, c.n61 + 0.6) * p, count: false, size: 170, color: 'accent', t, hit: c.n61 });
    }
  });
});
