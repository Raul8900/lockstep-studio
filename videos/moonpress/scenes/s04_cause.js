'use strict';
(window.SCENE_DEFS = window.SCENE_DEFS || []).push(function () {
  const a=sceneStart('cause'),b=at('cause','brightness')-0.05;
  const d=at('cause','partly'),e=at('cause','it')+0.38;
  const r=at('cause','brighter')-0.12;
  sfx(a,'slide',0.45,{dur:b-a});
  sfx(d,'slide',0.49,{dur:e-d});
  sfx(e,'stamp',0.43);
  sfx(e+0.05,'tine',0.57,{note:62,pan:-0.4,dur:1.4});
  sfx(r,'tine',0.61,{note:74,pan:0.4,dur:1.35});
  reviewAt(b+0.13,'Twin disks');
  reviewAt((d+e)/2,'Returning backgrounds');
  reviewAt(r+0.6,'Dark surround');
  addScene('cause',(c,t)=>celestialDraw(c,t,{turn:1,open:1-tw(t,d,e,E.ioSine),link:1-tw(t,a,b,E.ioSine),target:1,sight:win(t,r,sceneStart('return')-0.1,0.26,0.32)}));
});
