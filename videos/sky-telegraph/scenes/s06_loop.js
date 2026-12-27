'use strict';
/* LOOP: the Sun, loading up; the warning on a phone; the man from behind his smoke, and his face, totally fine; he leans in again: the last frame is the first. */
(window.SCENE_DEFS = window.SCENE_DEFS || []).push(function () {
  const s = (x, n, e) => at('loop', x, n, e);
  const c = { sun: s('there') - 0.10, warn: s("we'd") - 0.10, maybe: s('maybe') - 0.02, man: s('and') - 0.10, face: s('totally') - 0.08, fine: s('fine'), which: s('which'), end: s('because', 1, 't1') + 0.05 };
  const sun = useCG('s22_next'), warn = useCG('s22b_warning'), smoke = useCG('s23b_smoke'), man = useCG('s23_fine');
  sfx(c.sun, 'rumble', 0.9, { dur: 2.0 }); sfx(c.sun, 'swell', 0.7, { dur: 2.0 }); sfx(c.sun, 'boom', 0.5, { dur: 1.6 });
  for (let i = 0; i < 3; i++) { sfx(c.maybe + i * 0.16, 'ting', 0.6, { of: 'glass', pitch: 1.5 + 0.18 * (i % 2), x: 0.55 }); sfx(c.maybe + i * 0.3, 'hum', 0.6, { dur: 0.16, pitch: 2.0 }); }
  sfx(c.man, 'air', 0.4, { dur: 2.0 }); sfx(c.man + 0.05, 'sizzle', 0.45, { dur: 1.2, pitch: 1.2 }); sfx(c.man, 'sizzle', 0.6, { dur: 1.3, pitch: 0.7 }); sfx(c.face, 'whoosh', 0.35); sfx(c.fine, 'tap', 0.4, { of: 'wood', pitch: 1.2 });
  sfx(c.which + 0.1, 'riser', 0.6, { dur: c.end - c.which - 0.1 }); sfx(c.end - 0.07, 'arc', 0.8, { dur: 0.07, pitch: 1.1 });
  addScene('loop', (ctx, t) => { cg(ctx, t < c.warn ? sun : t < c.man ? warn : t < c.face ? smoke : man, t);
    const k = tw(t, c.end - 0.11, c.end - 0.02, E.lin);                                 // the arc whites out the picture, and the first frame is what comes out of it
    if (k > 0) withAlpha(ctx, 0.88 * k, () => { ctx.fillStyle = COL.ink; ctx.fillRect(0, 0, W, H); }); }, { at: c.sun });
});
