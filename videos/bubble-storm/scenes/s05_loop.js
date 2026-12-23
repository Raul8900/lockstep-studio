'use strict';
/* LOOP: "Every bubble you ever popped had its own weather. So next time you blow one, remember:" Hundreds of them on the wind;
   one comes to meet us and melts into the planet of the first frame. */
(window.SCENE_DEFS = window.SCENE_DEFS || []).push(function () {
  const c = { every: at('loop', 'every'), weather: at('loop', 'weather'), next: at('loop', 'next'), end: at('loop', 'remember', 1, 't1') };
  const pop = useCG('s5_pop'), shot = useCG('s6_field'), first = useCG('s1_planet'), cut = c.every + 0.35;
  sfx(cut - 0.3, 'swell', 0.8, { dur: 3.6 }); sfx(cut, 'air', 0.6, { dur: 2.2 }); sfx(c.next, 'rush', 0.55, { dur: 2.0 });
  const r = rng(4);
  for (let i = 0; i < 9; i++) sfx(cut + 0.3 + i * 0.42 + 0.2 * r(), 'ting', 0.12 + 0.1 * r(), { of: 'glass', pitch: 0.7 + 0.9 * r(), x: 0.1 + 0.8 * r() });
  addScene('loop', (ctx, t) => {
    cg(ctx, t < cut ? pop : shot, t);
    if (t >= cut) withAlpha(ctx, 1 - tw(t, cut, cut + 0.4), () => cg(ctx, pop, t));
    withAlpha(ctx, tw(t, c.end - 0.45, c.end + 0.02), () => cg(ctx, first, 0));
  });
});
