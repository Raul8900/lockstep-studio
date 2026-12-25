'use strict';
/* SUN: the astronomer's own drawing (real, 1859); its two beads take fire and become the Sun; the cloud crosses to the Earth, hours counting. */
(window.SCENE_DEFS = window.SCENE_DEFS || []).push(function () {
  const s = (x, n, e) => at('sun', x, n, e);
  const c = { plate: at('hook', 'them', 1, 't1') + 0.10, astro: s('astronomer'), beads: s('beads'), burst: s('burst') - 0.10, fired: s('fired'), earth: s('earth') - 0.05, eighteen: s('eighteen'), hit: at('field', 'hit') - 0.12 };
  const plate = useCG('s05_plate'), sun = useCG('s06_sun'), cloud = useCG('s07_cloud');
  sfx(c.plate - 0.05, 'sheet', 0.8); sfx(c.plate, 'air', 0.5, { dur: 1.8 });
  sfx(c.beads - 0.05, 'ting', 0.5, { of: 'glass', pitch: 0.7, x: 0.35 }); sfx(c.beads + 0.35, 'ting', 0.5, { of: 'glass', pitch: 0.95, x: 0.7 });
  sfx(c.burst - 0.7, 'suck', 0.85, { dur: 0.7 }); sfx(c.burst, 'boom', 0.75, { dur: 2.2 }); sfx(c.burst + 0.05, 'rumble', 0.7, { dur: 3.6 });
  sfx(c.fired - 0.12, 'rush', 0.8, { dur: 2.2 }); sfx(c.fired, 'impact', 0.6);
  sfx(c.earth - 0.15, 'whoosh', 0.7); sfx(c.earth, 'rush', 0.6, { dur: 2.6 }); sfx(c.eighteen, 'riser', 0.6, { dur: c.hit - c.eighteen });
  const end = c.eighteen + 0.35, hour = (t) => 18 * tw(t, c.earth, end, E.lin);
  for (let i = 1; i <= 18; i++) sfx(c.earth + (end - c.earth) * (i - 0.5) / 18, 'click', 0.22 + 0.012 * i, { of: 'steel', pitch: 1.4 + 0.02 * i });
  addScene('sun', (ctx, t) => {
    cg(ctx, t < c.burst ? plate : t < c.earth ? sun : cloud, t);
    if (t < c.burst) withAlpha(ctx, 1 - tw(t, c.burst - 0.55, c.burst - 0.2), () => nameTag(ctx, 'Richard Carrington', 'his own drawing, 1 September 1859', 70, 372, { p: prog(t, c.astro - 0.1, c.astro + 0.5), size: 54 }));
    if (t >= c.earth) hoursSince(ctx, hour(t), 450, tw(t, c.earth, c.earth + 0.2) * (1 - tw(t, c.hit - 0.35, c.hit - 0.1)));
  }, { at: c.plate });
});
