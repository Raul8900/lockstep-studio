'use strict';
/* HOOK: the camp under a daylight-bright sky, breakfast, the watch at five past midnight, and straight up into the crown. */
(window.SCENE_DEFS = window.SCENE_DEFS || []).push(function () {
  const h = (x, n, e) => at('hook', x, n, e);
  const c = { they: h('they') - 0.10, it: h('it') - 0.10, was: h('it', 2) - 0.10, making: h('making'), midnight: h('midnight'), lights: h('lights'), out: h('them', 1, 't1') + 0.10 };
  const camp = useCG('s01_camp'), food = useCG('s02_breakfast'), watch = useCG('s03_watch'), crown = useCG('s04_crown');
  sfx(0.0, 'crackle', 0.55, { dur: c.they }); sfx(0.0, 'air', 0.5, { dur: 3.2 }); sfx(0.02, 'swell', 0.6, { dur: 3.6 });
  sfx(c.they, 'crackle', 1.0, { dur: c.it - c.they, pitch: 0.9 }); sfx(c.they + 0.02, 'sizzle', 0.8, { dur: c.it - c.they }); sfx(c.making + 0.25, 'ting', 0.35, { of: 'iron', pitch: 0.5, x: 0.75 });
  for (let i = 0; c.it + 0.05 + i * 0.2 < c.was - 0.05; i++) sfx(c.it + 0.05 + i * 0.2, 'click', 0.42 - 0.1 * (i % 2), { of: 'steel', pitch: 1.9 + 0.12 * (i % 2) });
  sfx(c.midnight - 0.05, 'beat', 0.55);
  sfx(c.was - 0.45, 'suck', 0.55, { dur: 0.45 }); sfx(c.was, 'swell', 0.9, { dur: 4.4 }); sfx(c.was + 0.02, 'rush', 0.6, { dur: 2.4 }); sfx(c.lights, 'rumble', 0.35, { dur: 3.0, pitch: 1.4 });
  addScene('hook', (ctx, t) => { cg(ctx, t < c.they ? camp : t < c.it ? food : t < c.was ? watch : crown, t); });
});
