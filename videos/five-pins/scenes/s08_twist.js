'use strict';
/* TWIST: "But the lock never saw your key. It only felt five pins line up. Whatever lines them up opens it."
   The key burns away and leaves its outline, the pins stay, the cylinder turns by itself. The music leaves with the key. */
(window.SCENE_DEFS = window.SCENE_DEFS || []).push(function () {
  const w = (x, n, e) => at('twist', x, n, e);
  const c = { but: w('but'), never: w('never'), key: w('key', 1, 't1'), felt: w('felt'), pins: w('pins'), lines: w('lines'), opens: w('opens') };
  const shot = useCG('s7_twist'), go = c.lines - 0.05, done = c.opens + 0.5;
  sfx(c.but - 0.3, 'drop', 0.55, { dur: 1.5 });
  const from = c.never - 0.05, to = c.key + 0.3;                     // it burns away along its length (GONE in cg/s7_twist.py)
  sfx(from, 'air', 0.5, { dur: to - from });
  for (let i = 0; i < 14; i++) sfx(lerp(from, to, i / 13), 'ting', 0.16 + 0.06 * hash(i * 3.1), { of: 'glass', pitch: 0.55 + 0.35 * hash(i * 7.7), x: 0.15 + 0.7 * i / 13 });
  for (let i = 0; i < 5; i++) sfx(lerp(c.felt, c.pins + 0.15, i / 4), 'click', 0.6, { pitch: 0.8 * Math.pow(2, [0, 2, 4, 7, 9][i] / 12), x: 0.2 + 0.15 * i });
  sfx(go - 0.5, 'air', 0.5, { dur: 0.5 }); sfx(go - 0.08, 'clack', 0.6, { of: 'brass', pitch: 0.8 });       // the cylinder closes
  sfx(go + 0.05, 'scrape', 0.7, { of: 'steel', dur: Math.max(0.4, done - go - 0.1), pitch: 0.6 });
  sfx(done - 0.03, 'clunk', 1.0); sfx(done, 'boom', 0.6, { dur: 2.0 });
  hush(c.but - 0.2, done, { out: 0.4, db: -26 });
  hideCaptions(c.but - 0.3, c.but - 0.03);                         // the year does not follow us off the page
  addScene('twist', (ctx, t) => { cg(ctx, shot, t); }, { at: c.but - 0.3 });
});
