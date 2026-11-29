'use strict';
/* HOOK — "January 2nd, 1900. That's the day Chicago made its river flow backwards."
   Frame one: low over the 1900 city, the river's chevrons running east into the lake; on
   "backwards" they stop and run the other way. No title: the date is a stamp in the sky. */
(window.SCENE_DEFS = window.SCENE_DEFS || []).push(function () {
  const c = { jan: at('hook', 'january'), back: at('hook', 'backwards'), end: beatOf('sewer').t0 - 0.5 };
  const world = chicagoWorld();
  sfx(c.jan, 'stamp', 0.55);
  sfx(c.back - 0.15, 'whoosh', 0.5);
  addScene('hook', function (ctx, t) {
    view3d(ctx, world, t, hookCam(t, 0, c.end));
    stamp(ctx, 'JAN 2, 1900', CX, 430, { p: tw(t, c.jan - 0.05, c.jan + 0.45, E.lin), color: 'accent', size: 104, angle: -0.04 });
  });
});
