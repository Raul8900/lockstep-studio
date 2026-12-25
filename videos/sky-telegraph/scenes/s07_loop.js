'use strict';
/* LOOP: a clock on a sill at five past midnight, a red morning in the window; out over the sill to the first frame. */
(window.SCENE_DEFS = window.SCENE_DEFS || []).push(function () {
  const s = (x, n, e) => at('loop', x, n, e);
  const c = { in: s('so') - 0.12, looks: s('looks'), check: s('check'), clock: s('clock'), because: s('because') };
  const win_ = useCG('s19_window');
  for (let i = 0; c.in + 0.1 + i * 0.25 < c.because - 0.15; i++) sfx(c.in + 0.1 + i * 0.25, 'click', 0.5 - 0.12 * (i % 2), { of: 'steel', pitch: 1.25 + 0.15 * (i % 2), x: 0.6 });
  sfx(c.in, 'air', 0.45, { dur: 2.4 }); sfx(c.looks, 'swell', 0.55, { dur: 3.0 }); sfx(c.clock + 0.05, 'ting', 0.4, { of: 'brass', pitch: 0.9, x: 0.6 });
  sfx(c.because - 0.35, 'rush', 0.55, { dur: 1.0 }); sfx(c.because - 0.3, 'crackle', 0.45, { dur: 1.0 });
  addScene('loop', (ctx, t) => { cg(ctx, win_, t); }, { at: c.in });
});
