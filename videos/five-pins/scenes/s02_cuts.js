'use strict';
/* CUTS: "Springs shove the top pieces down, into the part that turns, and jam it." */
(window.SCENE_DEFS = window.SCENE_DEFS || []).push(function () {
  const w = (x, n, e) => at('cuts', x, n, e);
  const c = { springs: w('springs'), top: w('top'), down: w('down'), part: w('part'), turns: w('turns'), jam: w('jam') };
  const shot = useCG('s2_cuts');
  sfx(c.springs - 0.05, 'spring', 0.35, { pitch: 1.2 });
  sfx(c.springs, 'scrape', 0.5, { of: 'steel', dur: Math.max(0.3, c.top - c.springs) });
  for (let i = 0; i < 5; i++) { sfx(c.down + i * 0.055 - 0.02, 'clack', 0.9, { pitch: 0.8 + 0.05 * i, x: 0.3 + 0.1 * i }); sfx(c.down + i * 0.055, 'spring', 0.3, { pitch: 0.9 + 0.07 * i, x: 0.3 + 0.1 * i }); }
  sfx(c.turns, 'jam', 0.6, { pitch: 1.15 }); sfx(c.jam, 'jam', 1.0); sfx(c.jam + 0.55, 'jam', 1.1, { pitch: 0.92 });
  addScene('cuts', (ctx, t) => { cg(ctx, shot, t); }, { at: c.springs - 0.12 });
});
