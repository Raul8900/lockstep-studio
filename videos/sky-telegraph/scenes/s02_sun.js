'use strict';
/* SUN: the spots; the astronomer's own drawing of them (real, 1859); its two lights take fire and become the Sun; the cloud comes at us, the hours running out. */
(window.SCENE_DEFS = window.SCENE_DEFS || []).push(function () {
  const s = (x, n, e) => at('sun', x, n, e);
  const c = { spots: s('four') - 0.10, plate: s('astronomer') - 0.22, astro: s('astronomer'), two: s('two'), burst: s('burst') - 0.10, fired: s('thrown') - 0.15, earth: s('billion') - 0.10, straight: s('straight'), out: at('night', 'that') - 0.10 };
  const spots = useCG('s04b_spots'), plate = useCG('s05_plate'), sun = useCG('s06_sun'), cloud = useCG('s07_cloud');
  sfx(c.spots, 'rumble', 0.7, { dur: 1.3 }); sfx(c.spots, 'whoosh', 0.4);
  sfx(c.plate - 0.05, 'sheet', 0.8); sfx(c.plate + 0.3, 'scrape', 0.3, { of: 'wood', dur: 0.5, pitch: 1.8 }); sfx(c.plate, 'air', 0.4, { dur: 1.8 });
  sfx(c.two - 0.05, 'ting', 0.5, { of: 'glass', pitch: 0.7, x: 0.35 }); sfx(c.two + 0.22, 'ting', 0.5, { of: 'glass', pitch: 0.95, x: 0.7 });
  sfx(c.burst - 0.7, 'suck', 0.9, { dur: 0.7 }); sfx(c.burst, 'boom', 0.9, { dur: 2.2 }); sfx(c.burst + 0.05, 'rumble', 0.8, { dur: 2.6 });
  sfx(c.fired - 0.1, 'rush', 0.8, { dur: 1.6 }); sfx(c.fired, 'impact', 0.6);
  sfx(c.earth - 0.15, 'whoosh', 0.7); sfx(c.earth, 'rush', 0.6, { dur: 2.2 }); sfx(c.straight - 0.3, 'riser', 0.75, { dur: c.out - c.straight + 0.3 });
  const left = (t) => 18 * (1 - tw(t, c.earth + 0.15, c.out - 0.08, E.lin));
  for (let i = 1; i <= 17; i++) sfx(c.earth + 0.15 + (c.out - 0.23 - c.earth) * (i - 0.5) / 18, 'click', 0.24 + 0.014 * i, { of: 'steel', pitch: 1.4 + 0.03 * i });
  addScene('sun', (ctx, t) => {
    cg(ctx, t < c.plate ? spots : t < c.burst ? plate : t < c.earth ? sun : cloud, t);
    if (t >= c.plate && t < c.burst) withAlpha(ctx, 1 - tw(t, c.burst - 0.45, c.burst - 0.15), () => nameTag(ctx, 'Richard Carrington', 'his real drawing, 1 September 1859', 70, 320, { p: prog(t, c.astro - 0.12, c.astro + 0.4), size: 54 }));
    if (t >= c.earth) hoursLeft(ctx, left(t), 512, tw(t, c.earth, c.earth + 0.15));
  }, { at: c.spots });
});
