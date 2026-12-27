'use strict';
/* SPARKS: the key's contacts part and the storm's current jumps the gap; the spark from an operator's forehead in Washington; the storm and the
   batteries in one wire, a compass under it; Boston's key on Friday morning. */
(window.SCENE_DEFS = window.SCENE_DEFS || []).push(function () {
  const s = (x, n, e) => at('sparks', x, n, e);
  const c = { in: at('field', 'telegraph', 1, 't1') + 0.12, tele: s('telegraph'), spit: s('spitting'), sparks: s('sparks'), man: s('one') - 0.12, jumped: s('jumped') + 0.03, head: s('forehead') - 0.02, storm: s('storm'), fight: s('storm') - 0.10,
    kept: s('kept'), fighting: s('fighting'), bat: s('batteries'), key: s('so') - 0.08, morning: s('morning'), boston: s('boston') };
  const sparks = useCG('s10_sparks'), man = useCG('s11_forehead'), fight = useCG('s11b_fight'), key = useCG('s12_boston');
  sfx(c.in, 'whoosh', 0.6); sfx(c.in, 'hum', 0.6, { dur: c.fight - c.in, pitch: 0.5 });
  // the lever closes, then breaks: the flash is at the break (the same times as cg/s10_sparks.py)
  [[c.in + 0.22, 0.14, 0.55], [c.tele + 0.12, 0.20, 0.7], [c.spit - 0.02, 0.30, 0.9], [c.sparks - 0.04, 0.42, 1.0], [c.sparks + 0.42, 0.20, 0.7]].forEach(([t, d, g], i) => {
    sfx(t - 0.06, 'click', 0.35, { of: 'brass', pitch: 0.74, x: 0.5 }); sfx(t, 'arc', g, { dur: d, pitch: 1.15 - 0.05 * i, x: 0.5 }); sfx(t + 0.05, 'sizzle', 0.5 * g, { dur: 0.6, pitch: 0.8 }); });
  sfx(c.sparks - 0.04, 'impact', 0.4);
  // a spark of two or three centimetres: sharp and small
  sfx(c.man, 'air', 0.35, { dur: c.fight - c.man });
  sfx(c.jumped, 'arc', 0.75, { dur: 0.30, pitch: 1.4 }); sfx(c.jumped + 0.46, 'arc', 0.35, { dur: 0.12, pitch: 1.5 }); sfx(c.head - 0.33, 'suck', 0.3, { dur: 0.33 });
  sfx(c.head, 'arc', 0.95, { dur: 0.40, pitch: 1.2 }); sfx(c.head + 0.52, 'arc', 0.3, { dur: 0.10, pitch: 1.5 }); sfx(c.head, 'beat', 0.5);
  // one wire's current: the battery's hum sinks to nothing, comes back the other way, sinks, and surges (cg/s11b_fight.py)
  sfx(c.fight, 'hum', 0.5, { dur: Math.max(0.15, c.kept + 0.05 - c.fight), pitch: 0.5 }); sfx(c.kept + 0.12, 'hum', 0.8, { dur: c.bat - 0.15 - c.kept - 0.12, pitch: 0.62 });
  sfx(c.fighting - 0.1, 'rush', 0.5, { dur: 0.7, x: 0.3 }); sfx(c.fighting + 0.10, 'ting', 0.22, { of: 'glass', pitch: 1.3, x: 0.4 });
  sfx(c.bat, 'hum', 1.0, { dur: c.key - c.bat, pitch: 0.75 }); sfx(c.bat, 'rush', 0.7, { dur: 1.0, x: 0.7 }); sfx(c.bat + 0.28, 'ting', 0.3, { of: 'glass', pitch: 1.0, x: 0.6 }); sfx(c.bat + 0.12, 'drop', 0.4);
  sfx(c.key, 'air', 0.45, { dur: 1.4 }); sfx(c.morning, 'swell', 0.35, { dur: 2.0 });
  clicks(morse('PO PO BN', c.boston - 0.3, 0.052), 0.28);
  addScene('sparks', (ctx, t) => {
    cg(ctx, t < c.man ? sparks : t < c.fight ? man : t < c.key ? fight : key, t);
    if (t >= c.man && t < c.fight) withAlpha(ctx, 1 - tw(t, c.fight - 0.3, c.fight - 0.05), () => nameTag(ctx, 'Washington, D.C.', '28 August 1859, the week’s first storm', 70, 372, { p: prog(t, c.man + 0.1, c.man + 0.65), size: 54 }));
    if (t >= c.key) withAlpha(ctx, 1 - tw(t, c.boston + 1.6, c.boston + 1.9), () => nameTag(ctx, 'Boston', 'Friday 2 September 1859, 8.30 a.m.', 70, 372, { p: prog(t, c.boston - 0.1, c.boston + 0.5), size: 54 }));
  }, { at: c.in });
});
