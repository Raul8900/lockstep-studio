'use strict';
/* WHO — "He wasn't a showman. He was a bed-factory mechanic, with a hoist he said couldn't fall.
   Almost nobody bought one."
   His portrait (engraving, public domain), framed, pushing in. Then his Yonkers workshop: bedsteads
   stacked against the brick, his first safety hoist lifting one; he stands by it, a hand on the post;
   on "Almost nobody" he folds his arms as the camera draws back on the empty shop. */
(window.SCENE_DEFS = window.SCENE_DEFS || []).push(function () {
  const world = otWorld();
  const M = otMotion(), c = M.c;
  const pic = useImage('otis-portrait');
  sfx(c.who + 0.02, 'flip', 0.4);
  sfx(c.shop, 'whoosh', 0.3);
  sfx(c.fall0, 'tick', 0.3);
  addScene('who', function (ctx, t) {
    if (t < c.shop) {
      photo(ctx, pic, prog(t, c.who, c.shop), { fit: 'contain', width: 640, y: 720, push: 0.1 });
      nameTag(ctx, 'Elisha Graves Otis', '1811–1861 · engraving', 80, 1420, { p: tw(t, c.who + 0.2, c.who + 0.8, E.lin) });
      stamp(ctx, 'MECHANIC', CX, 300, { p: tw(t, c.mechanic - 0.1, c.mechanic + 0.3, E.lin), color: 'accent', size: 100, angle: -0.08 });
      return;
    }
    view3d(ctx, world, t, otCam);
  }, { type: 'flash' });
});
