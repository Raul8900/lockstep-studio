'use strict';
/* FIELD: the cloud hits, the field crushes and rings like a struck bell (held); then its electricity races down the wires. */
(window.SCENE_DEFS = window.SCENE_DEFS || []).push(function () {
  const f = (x, n, e) => at('field', x, n, e);
  const c = { hit: f('hit'), shook: f('shook'), shoved: f('shoved'), wire: f('electricity') - 0.10, longest: f('longest'), tele: f('telegraph'), out: f('telegraph', 1, 't1') + 0.12 };
  const strike = useCG('s08_strike'), wire = useCG('s09_wire');
  sfx(c.hit + 0.06, 'boom', 1.0, { dur: 3.0 }); sfx(c.hit + 0.08, 'rumble', 1.0, { dur: c.wire - c.hit }); sfx(c.hit + 0.1, 'ting', 0.5, { of: 'brass', pitch: 0.16 });
  sfx(c.shook, 'rumble', 0.9, { dur: 1.6, pitch: 1.5 }); sfx(c.shook + 0.02, 'drop', 0.5); sfx(c.shook + 0.7, 'rumble', 0.6, { dur: 1.2, pitch: 1.8 });
  sfx(c.shoved, 'suck', 0.5, { dur: c.wire - c.shoved });
  sfx(c.wire, 'air', 0.5, { dur: 3.0 }); sfx(c.wire + 0.1, 'hum', 0.9, { dur: c.out - c.wire });
  [c.wire + 0.2, c.longest - 0.05, c.tele - 0.08].forEach((t, i) => { sfx(t, 'arc', 0.45 + 0.1 * i, { dur: 0.3, pitch: 1.2 }); sfx(t, 'rush', 0.75, { dur: 1.1, pitch: 1.3 }); });
  addScene('field', (ctx, t) => { cg(ctx, t < c.wire ? strike : wire, t); }, { at: c.hit - 0.12 });
});
