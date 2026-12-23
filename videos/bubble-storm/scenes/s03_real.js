'use strict';
/* REAL: close on a storm on the film; then the real thing, Hurricane Florence filmed from the space station and stood
   upright (there is no up in orbit); on "same pattern" the two eyes lie on each other. */
(window.SCENE_DEFS = window.SCENE_DEFS || []).push(function () {
  const w = (x, n, e) => at('real', x, n, e);
  const c = { and: w('and'), real: w('real'), faster: w('faster'), stronger: w('stronger'), then: w('then'), hundred: w('hundred'), same: w('same'), end: at('colour', 'and') };
  const shot = useCG('s3_vortex'), match = useCG('s3b_match'), storm = useVideo('florence', { from: 163.5, to: 172.5, turn: 90 }), cut = c.then - 0.06;
  sfx(c.and - 0.1, 'air', 0.6, { dur: 1.6 }); sfx(c.faster - 0.2, 'rush', 0.45, { dur: 2.0 }); sfx(c.stronger, 'air', 0.6, { dur: 1.2 });
  sfx(cut - 0.6, 'suck', 0.7, { dur: 0.6 }); sfx(cut, 'boom', 0.7, { dur: 2.0 }); sfx(cut + 0.1, 'rush', 0.5, { dur: 3.0 });
  sfx(c.same - 0.05, 'swell', 0.7, { dur: 2.0 }); sfx(c.same, 'ting', 0.4, { of: 'glass', pitch: 0.6 });
  addScene('real', (ctx, t) => {
    if (t < cut) { cg(ctx, shot, t); return; }
    const m = tw(t, c.same - 0.35, c.same + 0.60);
    ctx.save(); ctx.translate(CX, 960); ctx.scale(1.02, 1.02); ctx.translate(-CX, -960);      // past the dark line down the film's own edge
    ctx.filter = 'contrast(1.2) brightness(1.04)';
    film(ctx, storm, t - cut, { dur: c.end - cut }); ctx.restore();
    if (m > 0) withAlpha(ctx, m, () => cg(ctx, match, t));
    withAlpha(ctx, 1 - tw(t, c.same - 0.5, c.same - 0.2), () => nameTag(ctx, 'Hurricane Florence', 'from the space station, 2018 · NASA', 70, 330, { p: prog(t, cut + 0.35, cut + 0.95), size: 50 }));
  }, { at: c.and - 0.06 });
});
