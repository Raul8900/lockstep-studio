'use strict';
/* YALE: the patent itself (US 31,278, public domain) as a sheet under the lamp: its drawing of the same pins,
   with the line their cuts meet on lit in the video's green, then the date. */
(window.SCENE_DEFS = window.SCENE_DEFS || []).push(function () {
  const c = { its: at('yale', "it's"), trick: at('yale', 'trick'), linus: at('yale', 'linus'), year: at('yale', '1861'), end: at('twist', 'but') };
  const shot = useCG('s8_yale');
  sfx(c.its - 0.12, 'sheet', 1.0, { dur: 0.5 });
  sfx(c.linus - 0.1, 'air', 0.7, { dur: 1.0 });
  sfx(c.trick, 'ting', 0.6, { pitch: 1.12 });
  sfx(c.year, 'tap', 0.8, { of: 'wood' });
  addScene('yale', (ctx, t) => {
    const v = cg(ctx, shot, t), [ax, ay] = v.at('cut0'), [bx, by] = v.at('cut1');
    const g = tw(t, c.trick - 0.05, c.trick + 0.35), out = tw(t, c.linus + 0.15, c.linus + 0.4);
    if (g > 0 && out < 1) withAlpha(ctx, 1 - out, () => glowLine(ctx, ax, ay, lerp(ax, bx, g), lerp(ay, by, g), COL.good, 10));
    const [px, py] = v.at('date0'), [qx, qy] = v.at('date1'), k = prog(t, c.year - 0.05, c.year + 0.4);
    if (k > 0) {
      ctx.save(); ctx.translate((px + qx) / 2, (py + qy) / 2); ctx.rotate(Math.atan2(qy - py, qx - px));
      circleIt(ctx, 0, 0, Math.hypot(qx - px, qy - py) / 2 + 34, 62, { p: k, color: 'alert', lw: 8, seed: 3 }); ctx.restore();
    }
  }, { at: c.its - 0.12 });
});
