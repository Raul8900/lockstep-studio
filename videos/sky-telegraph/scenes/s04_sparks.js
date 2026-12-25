'use strict';
/* SPARKS: the sounder spits fire; the spark from the forehead of an operator in Washington; the storm and the batteries at war on one wire; Boston's key next morning. */
(window.SCENE_DEFS = window.SCENE_DEFS || []).push(function () {
  const s = (x, n, e) => at('sparks', x, n, e);
  const c = { in: at('field', 'telegraph', 1, 't1') + 0.12, machines: s('machines'), spat: s('spat'), fire: s('fire'), man: s('spark') - 0.22, leapt: s('leapt'), head: s('forehead'), storm: s('storm'), fight: s('storm') - 0.10, fighting: s('fighting'), bat: s('batteries'), key: s('so') - 0.08, morning: s('morning'), boston: s('boston') };
  const sparks = useCG('s10_sparks'), man = useCG('s11_forehead'), fight = useCG('s11b_fight'), key = useCG('s12_boston');
  sfx(c.in, 'whoosh', 0.6); sfx(c.in, 'hum', 0.6, { dur: c.key - c.in, pitch: 0.5 });
  [[c.machines - 0.05, 0.20, 0.7], [c.spat - 0.02, 0.30, 0.85], [c.fire - 0.04, 0.55, 1.0], [c.fire + 0.34, 0.40, 0.8]].forEach(([t, d, g], i) => { sfx(t, 'arc', g, { dur: d, pitch: 1.1 - 0.05 * i, x: 0.35 + 0.1 * i }); sfx(t + 0.05, 'sizzle', 0.5 * g, { dur: 0.7, pitch: 0.8 }); });
  sfx(c.fire - 0.04, 'impact', 0.5);
  sfx(c.leapt - 0.02, 'arc', 0.8, { dur: 0.36, pitch: 1.2 }); sfx(c.leapt + 0.50, 'arc', 0.4, { dur: 0.16, pitch: 1.35 }); sfx(c.head - 0.35, 'suck', 0.4, { dur: 0.33 });
  sfx(c.head - 0.02, 'arc', 1.0, { dur: 0.54, pitch: 0.9 }); sfx(c.head - 0.02, 'boom', 0.45, { dur: 1.4 }); 
  sfx(c.fight, 'rush', 0.55, { dur: 1.0, x: 0.8 }); [[c.storm + 0.28, 0.14, 0.6], [c.fighting, 0.22, 0.8], [c.fighting + 0.42, 0.16, 0.7], [c.bat + 0.10, 0.62, 1.0]].forEach(([t, d, g], i) => { sfx(t, 'arc', g, { dur: d, pitch: 1.15 - 0.08 * i, x: 0.75 - 0.1 * i }); sfx(t + 0.04, 'sizzle', 0.45 * g, { dur: 0.6, pitch: 0.85, x: 0.7 - 0.1 * i }); });
  sfx(c.bat + 0.10, 'impact', 0.45); sfx(c.bat + 0.14, 'ting', 0.3, { of: 'glass', pitch: 0.8 });
  sfx(c.key, 'air', 0.45, { dur: 1.4 }); sfx(c.morning, 'swell', 0.35, { dur: 2.0 });
  clicks(morse('PO PO BN', c.boston - 0.3, 0.052), 0.28);
  addScene('sparks', (ctx, t) => {
    cg(ctx, t < c.man ? sparks : t < c.fight ? man : t < c.key ? fight : key, t);
    if (t >= c.man && t < c.fight) withAlpha(ctx, 1 - tw(t, c.fight - 0.3, c.fight - 0.05), () => nameTag(ctx, 'Washington, D.C.', '28 August 1859, the week’s first storm', 70, 372, { p: prog(t, c.man + 0.1, c.man + 0.65), size: 54 }));
    if (t >= c.key) withAlpha(ctx, 1 - tw(t, c.boston + 1.6, c.boston + 1.9), () => nameTag(ctx, 'Boston', '2 September 1859', 70, 372, { p: prog(t, c.boston - 0.1, c.boston + 0.5), size: 54 }));
  }, { at: c.in });
});
