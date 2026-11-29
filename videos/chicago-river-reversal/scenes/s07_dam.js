'use strict';
/* DAM — "That January morning, they broke the last dam. The river turned around." (held 1.4 s)
   The real photograph: "Turning in of the water, Jan. 2nd, 1900" — the crowd at the cut, the
   water pouring in. Then the hook's own shot: the chevrons stop and run west. */
(window.SCENE_DEFS = window.SCENE_DEFS || []).push(function () {
  const c = { start: beatOf('dam').t0 - 0.5, broke: at('dam', 'broke'), dam: at('dam', 'dam'), river: at('dam', 'river'), turned: at('dam', 'turned'), end: beatOf('missouri').t0 - 0.5 };
  const pic = useImage('turning-in-1900', { grade: { contrast: 1.12, saturate: 0.6, sepia: 0.32 } });
  const world = chicagoWorld();
  sfx(c.start, 'slide', 0.4);
  sfx(c.broke, 'splash', 0.6);
  sfx(c.turned - 0.2, 'whoosh', 0.55);
  const cam = { from: [-6.5, 4, 9], to: [-5, 0, 4.5], fov: 40 };
  addScene('dam', function (ctx, t) {
    shots(ctx, t, [
      { at: c.start, draw: (ctx, t, p) => {
        dimWorld(ctx, t, cam, 0.6);
        const box = photo(ctx, pic, p, { fit: 'contain', backdrop: false, width: 790, y: 745, push: 0.08 });
        sourceLine(ctx, '“Turning in of the water, Jan. 2nd, 1900” · photogravure, 1900', 325, 1);
        if (box) circleIt(ctx, ...box.at(0.38, 0.9), 230, 70, { p: tw(t, c.dam - 0.2, c.dam + 0.5, E.lin), color: 'accent' });
      } },
      { at: c.river - 0.25, cut: 'dip', draw: (ctx, t) => {
        view3d(ctx, world, t, hookCam(t, c.river - 0.25, c.end + 0.5));
      } },
    ], { end: c.end });
  });
});
