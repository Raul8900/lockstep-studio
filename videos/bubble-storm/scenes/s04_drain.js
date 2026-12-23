'use strict';
/* COLOUR + DRAIN: each colour's thickness, pinned to its band; the black film; then the pop, alone, with no music. */
(window.SCENE_DEFS = window.SCENE_DEFS || []).push(function () {
  const w = (x, n, e) => at('colour', x, n, e), d = (x, n, e) => at('drain', x, n, e);
  const c = { and: w('and'), count: w('countdown'), blue: w('blue'), gold: w('gold'), silver: w('silver'), thinner: d('thinner'), slides: d('slides'), black: d('black'), hole: d('hole'), once: d('once'),
    spreads: d('spreads', 1, 't1'), every: at('loop', 'every') };
  const shot = useCG('s4_drain'), near = useCG('s4b_black'), pop = useCG('s5_pop'), down = d('as') - 0.10, cut = c.spreads + 0.10, go = cut + 0.28;
  const tags = [['blue', '250', c.blue, 220, 520, 'Blue'], ['gold', '150', c.gold, 540, 450, 'Gold'], ['silver', '100', c.silver, 860, 520, 'Silver']];
  sfx(c.and - 0.1, 'air', 0.6, { dur: 1.4 }); sfx(c.count, 'beat', 0.6);
  tags.forEach(([, , tt], i) => sfx(tt - 0.02, 'ting', 0.6, { of: 'glass', pitch: [0.62, 0.78, 1.0][i], x: [0.7, 0.3, 0.6][i] }));
  sfx(c.thinner, 'scrape', 0.25, { of: 'glass', dur: 1.8, pitch: 0.5 }); sfx(down - 0.12, 'whoosh', 0.45); sfx(down, 'air', 0.5, { dur: 2.4 });
  sfx(c.black - 0.3, 'drop', 0.7); sfx(c.black + 0.35, 'beat', 0.5); sfx(c.hole - 0.1, 'beat', 0.45); sfx(c.once, 'riser', 0.5, { dur: c.spreads - c.once });
  hush(c.spreads - 0.15, c.every - 0.35, { out: 0.25 });
  sfx(go - 0.26, 'suck', 0.8, { dur: 0.26 }); sfx(go, 'pop', 0.8, { pitch: 1.3 }); sfx(go, 'boom', 0.45, { dur: 1.6 }); sfx(go + 0.05, 'splash', 0.5); sfx(go + 0.1, 'air', 0.7, { dur: 1.9 });
  const r = rng(11);
  for (let i = 0; i < 26; i++) sfx(go + 0.25 + 1.7 * Math.pow(i / 26, 0.8) + 0.05 * r(), 'ting', 0.10 + 0.14 * r(), { of: 'glass', pitch: 1.1 + 1.2 * r(), x: 0.1 + 0.8 * r() });
  hideCaptions(c.blue - 0.05, c.silver + 0.55);
  addScene('colour', (ctx, t) => {
    const v = cg(ctx, shot, t);
    tags.forEach(([k, num, tt, tx, ty, name]) => { const [x, y] = v.at(k); withAlpha(ctx, 1 - tw(t, c.silver + 0.75, c.silver + 1.05), () => thickness(ctx, x, y, num, prog(t, tt - 0.06, tt + 0.5), tx, ty, name)); });
  }, { at: c.and - 0.08 });
  addScene('drain', (ctx, t) => {
    const v = cg(ctx, t < down ? shot : t < cut ? near : pop, t);
    if (t < cut) { const [x, y] = v.at('black'); withAlpha(ctx, 1 - tw(t, c.hole + 0.9, c.hole + 1.2), () => thickness(ctx, x, y, 'under 30', prog(t, c.black + 0.35, c.black + 0.95), 540, 330)); }
    else smallPrint(ctx, 'slowed down about 100 times', 330, tw(t, go + 0.35, go + 0.7) * (1 - tw(t, c.every - 0.35, c.every - 0.1)));
  });
});
