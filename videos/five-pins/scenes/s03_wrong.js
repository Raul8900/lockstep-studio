'use strict';
/* WRONG: the wrong key goes in; every cut has to land on one line: one is too high, one too low. Then four sheets of paper: the size of a miss. */
(window.SCENE_DEFS = window.SCENE_DEFS || []).push(function () {
  const w = (x, n, e) => at('wrong', x, n, e);
  const c = { slide: w('slide'), every: w('every'), land: w('land'), high: w('high'), low: w('low'), miss: w('one', 2), four: w('four'), paper: w('paper'), and: w('and'), budge: w('budge') };
  const key = useCG('s3_wrong'), paper = useCG('s4_paper');
  const home = c.every - 0.12, t0 = c.slide - 0.35;                   // the key's travel in cg/s3_wrong.py: 38 mm, sine in and out
  const backAt = (mm) => t0 + (home - t0) * Math.acos(1 - 2 * (1 - mm / 38)) / Math.PI;   // when it is still mm out
  sfx(c.slide - 0.1, 'air', 0.55, { dur: 1.2 });
  sfx(backAt(26), 'scrape', 0.9, { dur: home - backAt(26) });
  [20.2, 15.87, 11.9, 7.93, 3.97].forEach((mm, k) => { for (let i = 0; i <= Math.min(k, 3); i++) sfx(backAt(mm) + i * 0.012, 'click', 0.5 - 0.08 * i, { pitch: 1.0 + 0.09 * ((k + i * 2) % 4), x: 0.3 + 0.1 * i }); });   // each pin dropping off a tooth
  sfx(home, 'clack', 0.7, { pitch: 0.85 });
  sfx(c.land, 'ting', 0.4, { of: 'steel', pitch: 0.8 });
  sfx(c.high - 0.28, 'air', 0.5, { dur: 0.6 }); sfx(c.high, 'jam', 0.6, { pitch: 1.25 });
  sfx(c.low, 'jam', 0.6, { pitch: 0.95 });
  for (let i = 0; i < 4; i++) sfx(c.four - 0.05 + i * 0.11, 'sheet', 0.9, { dur: 0.3, x: 0.75 });
  sfx(c.and + 0.1, 'air', 0.6, { dur: 0.7 });                          // back to the hand's end of the key
  sfx(c.budge, 'jam', 1.0); sfx(c.budge + 0.5, 'jam', 1.1, { pitch: 0.92 });
  addScene('wrong', (ctx, t) => shots(ctx, t, [
    { at: 0, draw: (ctx, t) => {
      const v = cg(ctx, key, t);
      const hi = v.at('cut3'), lo = v.at('cut4'), out1 = tw(t, c.low - 0.55, c.low - 0.25);
      withAlpha(ctx, 1 - out1, () => { cutMark(ctx, hi[0], hi[1], prog(t, c.high - 0.12, c.high + 0.15), COL.alert, 130); verdict(ctx, 'TOO HIGH', hi[0], hi[1] - 150, prog(t, c.high - 0.08, c.high + 0.22), COL.alert, -1); });
      cutMark(ctx, lo[0], lo[1], prog(t, c.low - 0.12, c.low + 0.15), COL.alert, 130); verdict(ctx, 'TOO LOW', lo[0], lo[1] + 150, prog(t, c.low - 0.08, c.low + 0.22), COL.alert, 1);
    } },
    { at: c.miss - 0.12, draw: (ctx, t) => {
      const v = cg(ctx, paper, t), [gx, gy] = v.at('g0'), [, hy] = v.at('g1');
      withAlpha(ctx, 1 - tw(t, c.and - 0.15, c.and + 0.08), () => {
        const k = prog(t, c.four + 0.1, c.four + 0.45);
        if (k > 0) { pointer(ctx, gx, gy, clamp(gx, 300, 620), gy + 220, '0.38 mm', { p: k, color: 'alert', size: 70, t }); bracket(ctx, gx, hy, gy, k, COL.alert); }
      });
    } },
  ], { end: at('right', 'now') }), { at: c.slide - 0.1 });
});
