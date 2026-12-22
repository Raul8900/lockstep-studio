'use strict';
/* LOOP: "So lock up, walk away, and try not to think about it, because" -> the first frame again. */
(window.SCENE_DEFS = window.SCENE_DEFS || []).push(function () {
  const c = { so: at('loop', 'so'), lock: at('loop', 'lock'), walk: at('loop', 'walk'), think: at('loop', 'think'), end: at('loop', 'because', 1, 't1') };
  const shot = useCG('s9_loop');
  sfx(c.so - 0.08, 'scrape', 0.6, { of: 'steel', dur: Math.max(0.25, c.lock - c.so), pitch: 0.6 });
  sfx(c.lock - 0.06, 'clunk', 0.6);
  for (let i = 0; i < 5; i++) sfx(c.lock + 0.24 + i * 0.05, 'click', 0.6, { pitch: 1.1 - i * 0.06, x: 0.3 + i * 0.1 });
  sfx(c.walk, 'air', 0.6, { dur: 1.2 });
  sfx(c.walk + 0.5, 'scrape', 0.35, { of: 'wood', dur: c.think - c.walk - 0.3, pitch: 0.5 });      // the door closes on it
  sfx(c.think + 0.22, 'clunk', 0.8, { of: 'wood' }); sfx(c.think + 0.24, 'clack', 0.4, { of: 'brass' });
  sfx(c.end - 0.75, 'suck', 0.7, { dur: 0.95 });
  addScene('loop', (ctx, t) => { cg(ctx, shot, t); }, { at: c.so - 0.1 });
});
