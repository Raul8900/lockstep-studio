'use strict';
/* PLACE — "This was the hall: New York's Crystal Palace."
   The 1853 lithograph (Library of Congress, public domain), panned from the dome's ring of windows
   down to the hall floor, held. */
(window.SCENE_DEFS = window.SCENE_DEFS || []).push(function () {
  const M = otMotion(), c = M.c;
  const k = { start: c.place, end: c.stakes };
  const pic = useImage('crystal-palace');
  sfx(k.start + 0.02, 'flip', 0.4);
  sfx(c.crystal, 'chime', 0.3);
  addScene('place', function (ctx, t) {
    photoPath(ctx, pic, t, [
      [k.start, { z: 1.7, x: 0.5, y: 0.24 }],
      [c.crystal, { z: 1.35, x: 0.5, y: 0.55 }],
      [k.end + 0.3, { z: 1.32, x: 0.5, y: 0.62 }],
    ]);
    nameTag(ctx, 'New York Crystal Palace', 'Lithograph, 1853 · Library of Congress', 80, 360, { p: tw(t, c.hall - 0.2, c.hall + 0.4, E.lin) });
  }, { type: 'flash' });
});
