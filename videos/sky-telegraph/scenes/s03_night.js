'use strict';
/* NIGHT: a camp lit like morning; breakfast; the watch says midnight; the sky that did it (held, no words); the storm hits the field, the wires fill; and he only got the small one. */
(window.SCENE_DEFS = window.SCENE_DEFS || []).push(function () {
  const s = (x, n, e) => at('night', x, n, e);
  const c = { dawn: s('that') - 0.10, food: s('and') - 0.04, making: s('making'), it: s("it's") - 0.10, mid: s('midnight'), camp: s('midnight', 1, 't1') + 0.14, strike: s("storm's") - 0.30, wire: s('telegraph') - 0.22, fill: s('filling'), elec: s('electricity'), him: s('our') - 0.14, guy: s('guy') - 0.02, out: at('talk', 'next') - 0.10 };
  const dawn = useCG('s02a_dawn'), food = useCG('s02_breakfast'), watch = useCG('s03_watch'), crown = useCG('s01e_crown'), strike = useCG('s08_strike'), wire = useCG('s09_wire'), him = useCG('s01d_again');
  sfx(c.dawn, 'swell', 0.8, { dur: 3.0 }); sfx(c.dawn, 'air', 0.5, { dur: 2.6 }); sfx(c.dawn, 'crackle', 0.45, { dur: c.food - c.dawn });
  sfx(c.food, 'crackle', 1.0, { dur: c.it - c.food, pitch: 0.9 }); sfx(c.food + 0.02, 'sizzle', 0.9, { dur: c.it - c.food }); sfx(c.making + 0.2, 'ting', 0.35, { of: 'iron', pitch: 0.5, x: 0.75 });
  for (let i = 0; c.it + 0.05 + i * 0.2 < c.camp - 0.05; i++) sfx(c.it + 0.05 + i * 0.2, 'click', 0.5 - 0.1 * (i % 2), { of: 'steel', pitch: 1.9 + 0.12 * (i % 2) });
  sfx(c.mid - 0.02, 'beat', 0.7); sfx(c.camp - 0.4, 'suck', 0.6, { dur: 0.4 });
  sfx(c.camp, 'swell', 1.0, { dur: 3.4 }); sfx(c.camp + 0.02, 'rush', 0.7, { dur: 2.0 }); sfx(c.camp, 'rumble', 0.45, { dur: 2.2, pitch: 1.4 });
  sfx(c.strike + 0.38, 'boom', 1.0, { dur: 2.6 }); sfx(c.strike + 0.40, 'rumble', 0.9, { dur: c.wire - c.strike }); sfx(c.strike + 0.42, 'ting', 0.5, { of: 'brass', pitch: 0.16 });
  sfx(c.wire, 'hum', 0.9, { dur: c.him - c.wire }); sfx(c.fill - 0.2, 'swell', 0.6, { dur: 1.2, pitch: 1.1 }); sfx(c.fill - 0.1, 'rush', 0.55, { dur: 1.1, pitch: 1.3 }); sfx(c.elec, 'swell', 0.7, { dur: 1.2, pitch: 0.85 }); sfx(c.elec, 'rush', 0.6, { dur: 1.0, pitch: 1.0 });
  sfx(c.him + 0.10, 'arc', 0.8, { dur: 0.34, pitch: 1.3 }); sfx(c.guy - 0.25, 'suck', 0.4, { dur: 0.25 }); sfx(c.guy, 'arc', 1.0, { dur: 0.50, pitch: 1.1 }); sfx(c.guy, 'impact', 0.45);
  addScene('night', (ctx, t) => {
    cg(ctx, t < c.food ? dawn : t < c.it ? food : t < c.camp ? watch : t < c.strike ? crown : t < c.wire ? strike : t < c.him ? wire : him, t);
    if (t >= c.him) nameTag(ctx, 'Four days earlier', '', 70, 320, { p: prog(t, c.him + 0.02, c.him + 0.4), size: 54 });
    if (t < c.it) withAlpha(ctx, 1 - tw(t, c.it - 0.3, c.it - 0.1), () => nameTag(ctx, 'The Rocky Mountains', '2 September 1859', 70, 320, { p: prog(t, c.dawn + 0.25, c.dawn + 0.8), size: 54 }));
  }, { at: c.dawn });
});
