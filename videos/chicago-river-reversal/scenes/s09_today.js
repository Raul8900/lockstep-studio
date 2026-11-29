'use strict';
/* TODAY — "Today, it still flows the wrong way. A hundred and twenty-six years, and counting."
   The real river downtown today (2–3 s), then the 1900 model again, the chevrons running west,
   the camera settling on the hook's first framing: the loop. */
(window.SCENE_DEFS = window.SCENE_DEFS || []).push(function () {
  const c = { start: beatOf('today').t0 - 0.5, still: at('today', 'still'), wrong: at('today', 'wrong'), hundred: at('today', 'hundred'), counting: at('today', 'counting') };
  const clip = useVideo('today-timelapse', { from: 4, to: 8, fit: 'contain', grade: { contrast: 1.06, saturate: 0.85, sepia: 0.06 } });
  const world = chicagoWorld();
  sfx(c.start, 'slide', 0.4);
  sfx(c.hundred - 0.3, 'whoosh', 0.45);
  const first = hookCam(0, 0, 1);
  addScene('today', function (ctx, t) {
    shots(ctx, t, [
      { at: c.start, draw: (ctx, t, p, local) => {
        film(ctx, clip, local, { dur: 3, push: 0.05, y: 790, width: 1010 });
        sourceLine(ctx, 'The Chicago River today · time-lapse, Michael Pilat (CC BY 3.0)', 475, 1);
      } },
      { at: c.hundred - 0.4, cut: 'dip', draw: (ctx, t) => {
        view3d(ctx, world, t, camPath(t, [[c.hundred - 0.4, { from: [-2.2, 2.2, 2.6], to: [0.4, 0, -0.1], fov: 42 }], [DATA.dur, first]]));
        withAlpha(ctx, 1 - tw(t, DATA.dur - 0.8, DATA.dur - 0.2), () => bigNumber(ctx, 126, CX, 470, { p: tw(t, c.hundred - 0.2, c.hundred + 1.0, E.lin), from: 0, suffix: ' YEARS', color: 'accent', size: 170,
          label: 'and counting' }));
      } },
    ], { end: DATA.dur });
  });
});
