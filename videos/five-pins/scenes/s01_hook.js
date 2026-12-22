'use strict';
/* HOOK: "Right now, five tiny pins are keeping your front door locked. And every one of them is already cut in two."
   In the held second after it, each cut is marked, and every mark is at a different height: seen, not said. */
(window.SCENE_DEFS = window.SCENE_DEFS || []).push(function () {
  const c = { five: at('hook', 'five'), every: at('hook', 'every'), pins: at('hook', 'pins'), locked: at('hook', 'locked'), cut: at('hook', 'cut'), two: at('hook', 'two'), end: at('cuts', 'springs') };
  const shot = useCG('s1_hook'), markAt = (i) => c.two + 0.25 + i * 0.13;
  sfx(0.0, 'rush', 0.9, { dur: 1.5 });
  sfx(0.05, 'clack', 0.6, { of: 'wood', pitch: 0.8 }); sfx(0.1, 'scrape', 0.4, { of: 'wood', dur: 0.8, pitch: 0.5 });      // the door comes apart around the lock
  for (let i = 0; i < 5; i++) sfx(lerp(c.five, c.pins + 0.12, i / 4), 'click', 0.55, { pitch: 0.84 + i * 0.08, x: 0.25 + i * 0.12 });
  sfx(c.pins + 0.35, 'air', 0.7, { dur: 1.1 });
  sfx(c.locked + 0.02, 'jam', 1.0, { pitch: 1.05 });                      // someone tries the door
  sfx(c.every - 0.1, 'rush', 0.5, { dur: 1.1 });
  sfx(c.cut - 0.62, 'suck', 0.6, { dur: 0.6 });
  sfx(c.cut, 'clack', 1.0, { pitch: 1.25 }); sfx(c.cut + 0.03, 'ting', 0.55, { of: 'steel', pitch: 0.9 });
  for (let i = 0; i < 5; i++) sfx(markAt(i), 'tap', 0.55, { of: 'glass', pitch: [0.9, 1.15, 0.84, 1.22, 1.0][i], x: 0.25 + 0.12 * i });
  addScene('hook', (ctx, t) => {
    const v = cg(ctx, shot, t), gone = tw(t, c.end - 0.25, c.end - 0.1);
    withAlpha(ctx, 1 - gone, () => { for (let i = 0; i < 5; i++) { const [x, y] = v.at('cut' + i); cutMark(ctx, x, y - 26, prog(t, markAt(i), markAt(i) + 0.3), COL.accent, 84); } });
  });
});
