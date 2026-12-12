'use strict';
(window.SCENE_DEFS = window.SCENE_DEFS || []).push(function () {
  const a=at('choose','moon'), b=at('choose','brighter'), l=at('choose','left')-0.18;
  const h=sceneStart('turn');
  sfx(a-0.08,'tine',0.65,{note:74,pan:-0.48,dur:1.7});
  sfx(b-0.05,'tine',0.63,{note:62,pan:0.48,dur:1.9});
  sfx(l,'tick',0.64);
  reviewAt(b+0.21,'Choose first');
  reviewAt(l+0.32,'Sight on the left');
  addScene('choose',(c,t)=>celestialDraw(c,t,{turn:0,open:0,link:0,target:-1,sight:win(t,l,h,0.25,0.25)}));
});
