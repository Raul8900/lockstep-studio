'use strict';
(window.SCENE_DEFS = window.SCENE_DEFS || []).push(function () {
  const a=at('turn','turn'), b=at('turn','did')-0.64;
  celestialTurn(a,b,false);
  reviewAt((a+b)/2,'Stationary moons');
  reviewAt(b+0.2,'Reversed skies');
  addScene('turn',(c,t)=>celestialDraw(c,t,{turn:tw(t,a,b,E.ioSine),open:0,link:0}));
});
