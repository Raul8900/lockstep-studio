'use strict';
/* TURN: "And suddenly, nothing is in the way." The cylinder turns; nobody talks over it and nothing is drawn on it. */
(window.SCENE_DEFS = window.SCENE_DEFS || []).push(function () {
  const go = at('turn', 'nothing') + 0.12, done = at('turn', 'way', 1, 't1') + 0.75;
  const shot = useCG('s6_turn');
  sfx(go - 0.3, 'air', 0.6, { dur: 1.6 });
  sfx(go + 0.1, 'scrape', 0.7, { of: 'steel', dur: done - go - 0.15, pitch: 0.6 });
  sfx(done - 0.03, 'clunk', 1.0); sfx(done, 'boom', 0.4, { dur: 1.6 });
  addScene('turn', (ctx, t) => { cg(ctx, shot, t); }, { at: at('turn', 'and') - 0.3 });
});
