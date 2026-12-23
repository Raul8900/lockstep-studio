'use strict';
/* HOOK + STORMS: "This planet has less than a minute to live. Storms are tearing around it, swallowing each other whole."
   One unbroken move: up over a lit limb, down, and low over the storms. Nothing is written on it. */
(window.SCENE_DEFS = window.SCENE_DEFS || []).push(function () {
  const c = { planet: at('hook', 'planet'), live: at('hook', 'live'), storms: at('storms', 'storms'), tearing: at('storms', 'tearing'), swallow: at('storms', 'swallowing'), whole: at('storms', 'whole') };
  const shot = useCG('s1_planet');
  sfx(0.0, 'swell', 0.8, { dur: 3.4 }); sfx(0.02, 'boom', 0.35, { dur: 2.2 });
  sfx(c.storms - 0.35, 'rush', 0.75, { dur: 2.4 }); sfx(c.tearing + 0.2, 'air', 0.6, { dur: 1.8 }); sfx(c.swallow, 'air', 0.55, { dur: 1.6 });
  sfx(c.whole + 0.1, 'suck', 0.6, { dur: 0.7 });
  addScene('hook', (ctx, t) => { cg(ctx, shot, t); });
  addScene('storms', (ctx, t) => { cg(ctx, shot, t); });
});
