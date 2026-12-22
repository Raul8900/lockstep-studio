'use strict';
/* YALE: the patent itself (US 31,278, public domain) as a sheet under the lamp: its drawing of the same pins, then the date. */
(window.SCENE_DEFS = window.SCENE_DEFS || []).push(function () {
  const c = { its: at('yale', "it's"), linus: at('yale', 'linus'), year: at('yale', '1861'), end: at('twist', 'but') };
  const shot = useCG('s8_yale');
  sfx(c.its - 0.12, 'sheet', 1.0, { dur: 0.5 });
  sfx(c.linus - 0.1, 'air', 0.7, { dur: 1.0 });
  sfx(c.year, 'tap', 0.8, { of: 'wood' });
  addScene('yale', (ctx, t) => {
    const v = cg(ctx, shot, t), [x, y] = v.at('date'), k = prog(t, c.year - 0.05, c.year + 0.4);
    if (k > 0) circleIt(ctx, x, y, 270, 60, { p: k, color: 'alert', lw: 8, seed: 3 });
  }, { at: c.its - 0.12 });
});
