'use strict';
/* DIG — "Giant machines and dynamite took eight years to carve it." (held 1.8 s)
   The real dig, from a souvenir book printed in 1900: the steam dredges at work, then a
   1,000-pound dynamite blast in the rock cut. Prints over the dimmed model. */
(window.SCENE_DEFS = window.SCENE_DEFS || []).push(function () {
  const c = { start: beatOf('dig').t0 - 0.5, giant: at('dig', 'giant'), dyn: at('dig', 'dynamite'), took: at('dig', 'took'), eight: at('dig', 'eight'), end: beatOf('dam').t0 - 0.5 };
  const dredge = useImage('steam-dredge', { grade: { contrast: 1.12, saturate: 0.6, sepia: 0.32 } });
  const blast = useImage('dynamite-blast', { grade: { contrast: 1.15, saturate: 0.6, sepia: 0.32 } });
  sfx(c.start, 'slide', 0.4);
  sfx(c.took - 0.1, 'impact', 0.75);
  sfx(c.eight, 'stamp', 0.5);
  const cam = { from: [-10.5, 6, 14], to: [-9, 0, 6], fov: 40 };
  addScene('dig', function (ctx, t) {
    shots(ctx, t, [
      { at: c.start, draw: (ctx, t, p) => {
        dimWorld(ctx, t, cam, 0.6);
        printPan(ctx, dredge, p, { h: 640, y: 800, from: 0.3, to: 0.7 });
        sourceLine(ctx, 'Steam dredges cutting the canal · photogravure, 1900', 445, tw(t, c.start + 0.2, c.start + 0.7));
      } },
      { at: c.took - 0.15, cut: 'flash', draw: (ctx, t, p) => {
        dimWorld(ctx, t, cam, 0.6);
        photo(ctx, blast, p, { fit: 'contain', backdrop: false, width: 940, y: 800, push: 0.06, shake: shake(t, c.took, 10, 0.5) });
        sourceLine(ctx, '“1000 lb. dynamite blast” · photogravure, 1900', 475, 1);
        stamp(ctx, '8 YEARS', CX, 335, { p: tw(t, c.eight - 0.05, c.eight + 0.45, E.lin), color: 'accent', size: 110, angle: -0.05 });
      } },
    ], { end: c.end });
  });
});
