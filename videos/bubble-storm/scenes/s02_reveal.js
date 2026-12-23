'use strict';
/* REVEAL: "But you could hold the whole thing in one hand." The edge comes in, the planet trembles. "It's a soap bubble." */
(window.SCENE_DEFS = window.SCENE_DEFS || []).push(function () {
  const c = { but: at('reveal', 'but'), hand: at('reveal', 'hand', 1, 't1'), bubble: at('reveal', 'bubble') };
  const plan = useCG('s1_planet'), shot = useCG('s2_reveal'), cut = c.but + 0.12;
  sfx(cut - 0.05, 'whoosh', 0.8); sfx(cut + 0.05, 'rush', 0.6, { dur: 1.7 });
  hush(c.hand - 0.1, c.bubble - 0.1, { out: 0.35 });
  sfx(c.hand - 0.24, 'ting', 0.45, { of: 'glass', pitch: 0.62 }); sfx(c.hand + 0.05, 'ting', 0.3, { of: 'glass', pitch: 0.85 }); sfx(c.hand + 0.36, 'ting', 0.18, { of: 'glass', pitch: 0.7 });
  sfx(c.bubble - 0.1, 'swell', 0.6, { dur: 2.2 });
  addScene('reveal', (ctx, t) => { cg(ctx, t < cut ? plan : shot, t); if (t >= cut) withAlpha(ctx, 1 - tw(t, cut, cut + 0.22), () => cg(ctx, plan, t)); });
});
