'use strict';
/* HOOK — "The 1940 Oldsmobile was the first mass-produced car that could change gear by itself."
   The real car (a 1940 Oldsmobile Series 70 sedan at a car show), the camera pushing from the whole
   front three-quarter, its OLDSMOBILE banner in frame, in to the grille. 1940 lands on its word. */
(window.SCENE_DEFS = window.SCENE_DEFS || []).push(function () {
  const c = { year: at('hook', '1940'), olds: at('hook', 'oldsmobile'), first: at('hook', 'first'), itself: at('hook', 'itself'),
    end: beatOf('inside').t0 - 0.5 };
  const car = useImage('olds-1940-tan');
  sfx(0, 'boot', 0.5);
  sfx(c.year - 0.05, 'impact', 0.55);
  sfx(c.first - 0.1, 'whoosh', 0.35);
  sfx(c.itself, 'lock', 0.5, { pitch: 1.1 });
  addScene('hook', function (ctx, t) {
    photo(ctx, car, tw(t, 0, c.end + 0.4, E.lin), { from: { z: 1.04, x: 0.3, y: 0.52 }, to: { z: 1.42, x: 0.25, y: 0.6 }, ease: E.ioSine });
    bigNumber(ctx, 1940, CX, 560, { p: tw(t, c.year - 0.05, c.year + 0.5, E.lin), sep: false, count: false, size: 220, t, hit: c.year, label: 'OLDSMOBILE' });
  });
});
