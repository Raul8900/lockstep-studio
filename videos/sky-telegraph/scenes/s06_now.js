'use strict';
/* NOW: Quebec goes dark, 1989; the storm of 2012 as a NASA spacecraft saw it (real); then what it could have done to us. */
(window.SCENE_DEFS = window.SCENE_DEFS || []).push(function () {
  const s = (x, n, e) => at('now', x, n, e);
  const c = { in: s('in') - 0.10, eighty: s('1989'), black: s('blacked') - 0.12, real: s('in', 2) - 0.10, twelve: s('2012'), week: s('a', 2) - 0.12, crossed: s('crossed'), hit: s('hit') - 0.10, shut: s('shut') - 0.10, wall: s('wall'), out: at('loop', 'so') - 0.12 };
  const quebec = useCG('s16_quebec'), dark = useCG('s18_blackout');
  const red = useVideo('cme-2012', { from: 47.8, to: 52.9, focus: [0.93, 0.5] }), blue = useVideo('cme-2012', { from: 86.6, to: 88.8 });
  sfx(c.in, 'drop', 0.5); sfx(c.in, 'hum', 0.8, { dur: c.black - c.in, pitch: 0.55 }); sfx(c.in, 'air', 0.45, { dur: 2.0 });
  for (let i = 0; i < 6; i++) sfx(c.black + 0.02 + i * 0.17, 'clunk', 0.75 - 0.07 * i, { pitch: 0.9 - 0.07 * i, x: [0.5, 0.25, 0.75, 0.4, 0.65, 0.5][i] });
  sfx(c.black, 'stall', 0.5); sfx(c.black + 0.05, 'drop', 0.7);
  sfx(c.real - 0.05, 'whoosh', 0.5); sfx(c.real + 0.5, 'rumble', 0.7, { dur: 3.2 }); sfx(c.crossed - 0.1, 'rush', 0.7, { dur: 1.8 }); sfx(c.week, 'beat', 0.5); sfx(c.week + 0.7, 'riser', 0.45, { dur: c.hit - c.week - 0.7 });
  sfx(c.hit, 'boom', 0.75, { dur: 2.4 });
  for (let i = 0; i < 9; i++) sfx(c.shut + 0.05 + 1.9 * Math.pow(i / 9, 0.85), 'clunk', 0.5 - 0.03 * i, { pitch: 0.8 - 0.045 * i, x: 0.3 + 0.4 * hash(i) });
  sfx(c.shut, 'drop', 0.7, { dur: 2.4 }); sfx(c.shut, 'stall', 0.35);
  addScene('now', (ctx, t) => {
    if (t < c.real) cg(ctx, quebec, t);
    else if (t < c.week) film(ctx, red, t - c.real, { dur: c.week - c.real, focus: [0.93, 0.44], amount: 0.35 });
    else if (t < c.hit) film(ctx, blue, t - c.week, { dur: c.hit - c.week, focus: [0.5, 0.56] });
    else cg(ctx, dark, t);
    if (t < c.real) nameTag(ctx, 'Quebec', '13 March 1989', 70, 372, { p: prog(t, c.eighty, c.eighty + 0.55), size: 54 });
    else if (t < c.week) nameTag(ctx, '23 July 2012', 'the real eruption, filmed by NASA', 70, 372, { p: prog(t, c.twelve, c.twelve + 0.55), size: 54 });
    else if (t < c.hit) nameTag(ctx, 'The same eruption', 'the glare blocked, to show the cloud', 70, 372, { p: prog(t, c.week - 0.3, c.week + 0.2), size: 54 });
  }, { at: c.in });
});
