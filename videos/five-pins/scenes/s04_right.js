'use strict';
/* RIGHT: the right key, counted home pin by pin. The numbers land on the pins, so the captions step aside for the count.
   The music leaves before the line goes green, and comes back with it. */
(window.SCENE_DEFS = window.SCENE_DEFS || []).push(function () {
  const w = (x, n, e) => at('right', x, n, e);
  const c = { now: w('now'), each: w('each'), n: [w('one', 2), w('two'), w('three'), w('four'), w('five')], end: w('five', 1, 't1'), one: w('one', 3), line: w('line') };
  const shot = useCG('s5_right');
  const home = c.each - 0.1, t0 = c.now + 0.1;                       // the key's travel in cg/s5_right.py: 42 mm, sine in and out
  const backAt = (mm) => t0 + (home - t0) * Math.acos(1 - 2 * (1 - mm / 42)) / Math.PI;
  sfx(c.now - 0.1, 'air', 0.6, { dur: 1.0 }); sfx(c.now + 0.2, 'ting', 0.35, { of: 'brass', pitch: 1.5 });   // the light runs over it
  sfx(backAt(26), 'scrape', 0.85, { of: 'brass', dur: home - backAt(26) });
  [20.2, 15.87, 11.9, 7.93, 3.97].forEach((mm, k) => { for (let i = 0; i <= Math.min(k, 3); i++) sfx(backAt(mm) + i * 0.012, 'click', 0.5 - 0.08 * i, { pitch: 1.1 + 0.08 * ((k * 3 + i) % 5), x: 0.3 + 0.1 * i }); });
  sfx(home, 'clack', 0.6);
  c.n.forEach((tt, i) => { sfx(tt, 'click', 1.0, { pitch: 0.8 * Math.pow(2, [0, 2, 4, 7, 9][i] / 12), x: 0.2 + 0.15 * i }); });
  sfx(c.line - 0.5, 'suck', 0.8, { dur: 0.7 });
  sfx(c.line + 0.22, 'boom', 0.55, { dur: 1.8 }); sfx(c.line + 0.22, 'ting', 0.9, { pitch: 0.75 }); sfx(c.line + 0.26, 'ting', 0.6, { pitch: 1.12 });
  hush(c.end, c.line + 0.2, { out: 0.5 });
  hideCaptions(c.n[0], c.end);
  addScene('right', (ctx, t) => {
    const v = cg(ctx, shot, t), out = tw(t, c.end + 0.25, c.end + 0.6);
    withAlpha(ctx, 1 - out, () => c.n.forEach((tt, i) => { const [x, y] = v.at('line' + i); withAlpha(ctx, clamp((x - 40) / 40), () => countDigit(ctx, i + 1, Math.min(x, 936), y - 210, t, tt)); }));
  }, { at: c.now - 0.12 });
});
