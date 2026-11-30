'use strict';
/* REAL — "This is the real one, painted gold."
   The 2019 photograph of the real damper (Wpcpey, CC BY 4.0): the camera starts on the cylinders at
   the bottom and pans slowly up the gold ball to its cables; held with the voice silent. */
(window.SCENE_DEFS = window.SCENE_DEFS || []).push(function () {
  const k = { start: beatOf('real').t0 - 0.5, real: at('real', 'real'), gold: at('real', 'gold'), end: beatOf('sway').t0 - 0.5 };
  const pic = useImage('damper-real');
  sfx(k.start + 0.02, 'flip', 0.4);
  sfx(k.gold, 'chime', 0.35);
  addScene('real', function (ctx, t) {
    photoPath(ctx, pic, t, [
      [k.start, { z: 1.45, x: 0.5, y: 0.78 }],
      [k.gold, { z: 1.25, x: 0.5, y: 0.55 }],
      [k.end + 0.3, { z: 1.12, x: 0.5, y: 0.40 }],
    ]);
    nameTag(ctx, 'The real damper', 'Taipei 101 · Photo: Wpcpey, CC BY 4.0', 80, 360, { p: tw(t, k.real - 0.2, k.real + 0.4, E.lin) });
  }, { type: 'flash' });
});
