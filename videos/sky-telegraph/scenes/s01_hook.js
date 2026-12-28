'use strict';
/* HOOK: the spark (already in the air on the first frame); the man it belongs to, thrown back by it; the Earth at night, without one electric light; the jars; out of the window, into the sky that did it. */
(window.SCENE_DEFS = window.SCENE_DEFS || []).push(function () {
  const h = (x, n, e) => at('hook', x, n, e);
  const c = { key: h('there') - 0.06, jars: h('his') - 0.06, sky: h('that') - 0.06, spark: h('spark') - 0.03, head: h('forehead') - 0.02, small: h('small'), out: at('sun', 'four') - 0.10, off: h('a', 2) + 0.02 };
  const man = useCG('s01_spark'), unlit = useCG('s10b_unlit'), jars = useCG('s11_jars'), sky = useCG('s01c_sky');
  sfx(0.0, 'arc', 1.0, { dur: 0.52, pitch: 1.1 }); sfx(0.72, 'arc', 0.6, { dur: 0.14, pitch: 1.25 }); sfx(1.08, 'arc', 0.4, { dur: 0.10, pitch: 1.4 }); sfx(0.0, 'air', 0.35, { dur: 3.0 });
  sfx(c.spark, 'arc', 0.8, { dur: 0.30, pitch: 1.35 }); sfx(c.head - 0.3, 'suck', 0.4, { dur: 0.3 }); sfx(c.head, 'arc', 1.0, { dur: 0.46, pitch: 1.1 }); sfx(c.head, 'impact', 0.5); sfx(c.head + 0.1, 'sizzle', 0.5, { dur: 0.7 });
  // the night side of the Earth, and every electric light on it gone at "a single"
  sfx(c.key, 'whoosh', 0.5); sfx(c.key, 'hum', 0.5, { dur: c.off - c.key, pitch: 1.0 }); sfx(c.off, 'clunk', 1.0, { pitch: 0.8 }); sfx(c.off + 0.03, 'stall', 0.7); sfx(c.off + 0.05, 'drop', 0.6); sfx(c.off + 0.15, 'swell', 0.7, { dur: 1.8 }); sfx(c.off, 'air', 0.5, { dur: 1.9 });
  sfx(c.jars, 'drop', 0.4); sfx(c.jars, 'sizzle', 0.7, { dur: c.sky - c.jars, pitch: 0.55 }); sfx(c.jars, 'hum', 0.6, { dur: c.sky - c.jars, pitch: 0.5 }); sfx(h('acid'), 'ting', 0.3, { of: 'glass', pitch: 0.8 });
  sfx(c.sky - 0.05, 'rush', 0.8, { dur: 1.8 }); sfx(c.sky, 'swell', 0.7, { dur: 3.2 }); sfx(c.small - 0.35, 'suck', 0.6, { dur: 0.35 }); sfx(c.small, 'boom', 0.7, { dur: 2.0 }); sfx(c.small, 'rumble', 0.6, { dur: 1.6 });
  addScene('hook', (ctx, t) => {
    cg(ctx, t < c.key ? man : t < c.jars ? unlit : t < c.sky ? jars : sky, t);
    if (t < c.key) withAlpha(ctx, 1 - tw(t, c.key - 0.22, c.key - 0.04), () => nameTag(ctx, 'Frederick Royce', 'telegraph operator, Washington', 70, 320, { p: prog(t, c.spark - 0.15, c.spark + 0.35), size: 54 }));
    if (t >= c.sky) nameTag(ctx, '28 August 1859', 'the first storm', 70, 320, { p: prog(t, c.small - 0.25, c.small + 0.25), size: 54 });
  });
});
