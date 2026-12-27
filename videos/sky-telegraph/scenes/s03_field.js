'use strict';
/* FIELD: the cloud hits, the field crushes and rings like a struck bell (held); then the current swells in the wires, turns round, swells again. */
(window.SCENE_DEFS = window.SCENE_DEFS || []).push(function () {
  const f = (x, n, e) => at('field', x, n, e);
  const c = { hit: f('hit'), shook: f('shook'), shaking: f('shaking'), wire: f('pushes') - 0.10, elec: f('electricity'), year: f('1859'), tele: f('telegraph'), out: f('telegraph', 1, 't1') + 0.12 };
  const strike = useCG('s08_strike'), wire = useCG('s09_wire');
  sfx(c.hit + 0.06, 'boom', 1.0, { dur: 3.0 }); sfx(c.hit + 0.08, 'rumble', 1.0, { dur: c.wire - c.hit }); sfx(c.hit + 0.1, 'ting', 0.5, { of: 'brass', pitch: 0.16 });
  sfx(c.shook, 'rumble', 0.9, { dur: 1.6, pitch: 1.5 }); sfx(c.shook + 0.02, 'drop', 0.5); sfx(c.shook + 0.7, 'rumble', 0.6, { dur: 1.2, pitch: 1.8 });
  sfx(c.shaking, 'suck', 0.45, { dur: c.wire - c.shaking });
  sfx(c.wire, 'air', 0.5, { dur: 3.0 }); sfx(c.wire + 0.1, 'hum', 0.9, { dur: c.out - c.wire });
  [[c.elec - 0.25, 1.5], [c.year - 0.3, 1.2], [c.tele - 0.1, 1.2]].forEach(([t, d], i) => { sfx(t, 'swell', 0.55 + 0.08 * i, { dur: d, pitch: i === 1 ? 0.85 : 1.1 }); sfx(t, 'rush', 0.55, { dur: d, pitch: i === 1 ? 1.0 : 1.3 }); });      // the current swells, turns, swells
  addScene('field', (ctx, t) => { cg(ctx, t < c.wire ? strike : wire, t); }, { at: c.hit - 0.12 });
});
