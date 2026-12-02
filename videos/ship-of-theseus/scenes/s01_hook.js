'use strict';
/* HOOK — "In 1655, Thomas Hobbes asked what happens if you rebuild the Ship of Theseus from its old
   planks."
   Under the arc of flying planks: dark old planks leave the moored galley, glow, sail over the quay
   and click into a hull in the shed ("1655"). His real portrait (Wright, c. 1669–70) on his name,
   pushing in, with a name tag; a cut into the character in the same framing, his head following a
   plank; the camera pulls back to show both ships. */
(window.SCENE_DEFS = window.SCENE_DEFS || []).push(function () {
  const world = shWorld();
  const M = shMotion(), c = M.c;
  const pic = useImage('hobbes-portrait');
  sfx(0.05, 'whoosh', 0.35);
  for (const tt of [0.55, 1.25]) sfx(tt, 'lock', 0.3, { pitch: 1.1 });
  sfx(c.portrait, 'flip', 0.45);
  sfx(c.hobChar, 'whoosh', 0.3);
  sfx(c.planks0 - 0.1, 'lock', 0.3);
  addScene('hook', function (ctx, t) {
    if (t >= c.portrait && t < c.hobChar) {
      photo(ctx, pic, prog(t, c.portrait, c.hobChar), { fit: 'contain', width: 680, y: 830, push: 0.09 });
      nameTag(ctx, 'Thomas Hobbes', '1588–1679 · painted by J. M. Wright', 80, 320, { p: tw(t, c.portrait + 0.25, c.portrait + 0.85, E.lin) });
      return;
    }
    view3d(ctx, world, t, shCamAt);
    const pY = tw(t, 0.15, 0.55, E.lin) * (1 - tw(t, c.portrait - 0.35, c.portrait - 0.05, E.lin));
    if (pY > 0) bigNumber(ctx, 1655, CX, 420, { p: pY, sep: false, count: false, size: 190, color: 'accent', t, hit: at('hook', '1655') });
  }, { type: 'cut' });
});
