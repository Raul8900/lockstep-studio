'use strict';
/* NOW: the idle battery and the sounder that does without it; everything on one power strip; Quebec goes dark, 1989; the storm of 2012 as a NASA spacecraft saw it (real); what it would have switched off: the world, the room, the toilet. */
(window.SCENE_DEFS = window.SCENE_DEFS || []).push(function () {
  const s = (x, n, e) => at('now', x, n, e);
  const c = { room: s('which') - 0.08, look: s('now') - 0.10, que: s('in', 3) - 0.10, eighty: s('1989'), black: s('went') - 0.12, real: s('in', 5) - 0.10, twelve: s('2012'), week: s('it') - 0.10, globe: s('if') - 0.10, dark: s('no') - 0.10, lights: s('lights') + 0.02, phone: s('phone') + 0.02,
    loo: s('you', 2) - 0.08, flush: s('flush'), toilet: s('toilet'), out: at('loop', 'there') - 0.10 };
  const idle = useCG('s13b_idle'), room = useCG('s20_room'), quebec = useCG('s16_quebec'), globe = useCG('s18_blackout'), dark = useCG('s20b_dark'), loo = useCG('s21_toilet');
  const red = useVideo('cme-2012', { from: 47.8, to: 52.9, focus: [0.93, 0.5] }), blue = useVideo('cme-2012', { from: 86.6, to: 88.8 });
  clicks(morse('THE CURRENT IS STEADIER', c.room + 0.02, 0.040), (t) => t < s('1859', 1, 't1') ? 0.22 : t < c.look ? 0.5 : 0); sfx(c.room, 'hum', 0.5, { dur: c.look - c.room, pitch: 1.0 });
  sfx(c.look, 'whoosh', 0.6); sfx(c.look, 'hum', 0.7, { dur: c.que - c.look, pitch: 1.0 }); sfx(c.look + 0.12, 'click', 0.5, { of: 'steel', pitch: 1.2 }); sfx(s('plugged'), 'ting', 0.3, { of: 'glass', pitch: 1.3, x: 0.6 });
  sfx(c.que, 'drop', 0.5); sfx(c.que, 'hum', 0.8, { dur: c.black - c.que, pitch: 0.55 }); sfx(c.que, 'air', 0.45, { dur: 2.0 });
  for (let i = 0; i < 6; i++) sfx(c.black + 0.02 + i * 0.17, 'clunk', 0.8 - 0.07 * i, { pitch: 0.9 - 0.07 * i, x: [0.5, 0.25, 0.75, 0.4, 0.65, 0.5][i] });
  sfx(c.black, 'stall', 0.5); sfx(c.black + 0.05, 'drop', 0.7);
  sfx(c.real - 0.05, 'whoosh', 0.5); sfx(c.real + 0.3, 'rumble', 0.7, { dur: 2.6 }); sfx(c.week, 'rush', 0.7, { dur: 1.4 }); sfx(s('week'), 'beat', 0.6);
  sfx(c.globe - 0.25, 'suck', 0.5, { dur: 0.25 }); sfx(c.globe + 0.25, 'boom', 0.8, { dur: 1.6 });
  for (let i = 0; i < 5; i++) sfx(c.globe + 0.32 + i * 0.13, 'clunk', 0.5 - 0.05 * i, { pitch: 0.8 - 0.06 * i, x: 0.3 + 0.4 * hash(i) });
  sfx(c.dark, 'hum', 0.6, { dur: c.lights - c.dark, pitch: 1.0 }); sfx(c.lights, 'clunk', 1.0, { pitch: 0.8 }); sfx(c.lights + 0.04, 'stall', 0.6); sfx(c.lights + 0.22, 'click', 0.5, { of: 'steel', pitch: 0.9, x: 0.35 }); sfx(c.phone, 'click', 0.7, { of: 'steel', pitch: 0.7, x: 0.65 }); sfx(c.phone, 'drop', 0.5);
  hush(c.loo + 0.1, c.out - 0.15, { out: 0.35 });
  [[c.flush, 0.9], [c.toilet - 0.04, 0.9], [c.toilet + 0.32, 0.8]].forEach(([t, g], i) => { sfx(t, 'clunk', 0.55 * g, { pitch: 1.5 - 0.05 * i, x: 0.4 }); sfx(t + 0.12, 'click', 0.5 * g, { of: 'steel', pitch: 0.8, x: 0.4 }); });
  addScene('now', (ctx, t) => {
    if (t < c.que) cg(ctx, t < c.look ? idle : room, t);
    else if (t < c.real) cg(ctx, quebec, t);
    else if (t < c.week) film(ctx, red, t - c.real, { dur: c.week - c.real, focus: [0.93, 0.44], amount: 0.35 });
    else if (t < c.globe) film(ctx, blue, t - c.week, { dur: c.globe - c.week, focus: [0.5, 0.56] });
    else cg(ctx, t < c.dark ? globe : t < c.loo ? dark : loo, t);
    if (t >= c.que && t < c.real) nameTag(ctx, 'Quebec', '13 March 1989', 70, 320, { p: prog(t, c.eighty - 0.1, c.eighty + 0.45), size: 54 });
    else if (t >= c.real && t < c.week) nameTag(ctx, '23 July 2012', 'the real eruption, filmed by NASA', 70, 320, { p: prog(t, c.twelve - 0.1, c.twelve + 0.45), size: 54 });
    else if (t >= c.week && t < c.globe) nameTag(ctx, 'The same eruption', 'the Sun covered, so its cloud shows', 70, 320, { p: prog(t, c.week, c.week + 0.4), size: 54 });
    else if (t >= c.loo) nameTag(ctx, 'No power, no pumps', '', 70, 320, { p: prog(t, c.flush - 0.2, c.flush + 0.35), size: 54 });
  }, { at: c.room });
});
