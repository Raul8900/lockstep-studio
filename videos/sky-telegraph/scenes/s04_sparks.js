'use strict';
/* SPARKS: the sounder spits fire; the spark from the forehead of an operator in Washington; Boston's key next morning. */
(window.SCENE_DEFS = window.SCENE_DEFS || []).push(function () {
  const s = (x, n, e) => at('sparks', x, n, e);
  const c = { in: at('field', 'telegraph', 1, 't1') + 0.12, machines: s('machines'), spat: s('spat'), fire: s('fire'), man: s('spark') - 0.22, leapt: s('leapt'), head: s('forehead'), key: s('storm') - 0.10, morning: s('morning'), boston: s('boston') };
  const sparks = useCG('s10_sparks'), man = useCG('s11_forehead'), key = useCG('s12_boston');
  sfx(c.in, 'whoosh', 0.6); sfx(c.in, 'hum', 0.6, { dur: c.key - c.in, pitch: 0.5 });
  [[c.machines - 0.05, 0.20, 0.7], [c.spat - 0.02, 0.30, 0.85], [c.fire - 0.04, 0.55, 1.0], [c.fire + 0.34, 0.40, 0.8]].forEach(([t, d, g], i) => { sfx(t, 'arc', g, { dur: d, pitch: 1.1 - 0.05 * i, x: 0.35 + 0.1 * i }); sfx(t + 0.05, 'sizzle', 0.5 * g, { dur: 0.7, pitch: 0.8 }); });
  sfx(c.fire - 0.04, 'impact', 0.5);
  sfx(c.leapt - 0.02, 'arc', 0.8, { dur: 0.2, pitch: 1.2 }); sfx(c.head - 0.35, 'suck', 0.4, { dur: 0.33 });
  sfx(c.head - 0.02, 'arc', 1.0, { dur: 0.4, pitch: 0.9 }); sfx(c.head - 0.02, 'boom', 0.45, { dur: 1.4 }); sfx(c.head + 0.42, 'arc', 0.45, { dur: 0.12, pitch: 1.3 });
  sfx(c.key, 'air', 0.45, { dur: 1.4 }); sfx(c.morning, 'swell', 0.35, { dur: 2.0 });
  clicks(morse('PO PO BN', c.boston - 0.3, 0.052), 0.28);
  addScene('sparks', (ctx, t) => {
    cg(ctx, t < c.man ? sparks : t < c.key ? man : key, t);
    if (t >= c.man && t < c.key) withAlpha(ctx, 1 - tw(t, c.key - 0.3, c.key - 0.05), () => nameTag(ctx, 'Washington, D.C.', '28 August 1859, the week’s first storm', 70, 372, { p: prog(t, c.man + 0.1, c.man + 0.65), size: 54 }));
    if (t >= c.key) withAlpha(ctx, 1 - tw(t, c.boston + 1.6, c.boston + 1.9), () => nameTag(ctx, 'Boston', '2 September 1859', 70, 372, { p: prog(t, c.boston - 0.1, c.boston + 0.5), size: 54 }));
  }, { at: c.in });
});
