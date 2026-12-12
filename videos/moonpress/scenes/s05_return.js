'use strict';
(window.SCENE_DEFS = window.SCENE_DEFS || []).push(function () {
  const l=at('return','left')-0.35,a=at('return','as')-0.14,b=at('return','back')+0.8;
  sfx(l,'tick',0.57);
  celestialTurn(a,b,true);
  reviewAt((a+b)/2,'Second turn');
  reviewAt(b+0.21,'Home');
  addScene('return',(c,t)=>celestialDraw(c,t,{turn:1-tw(t,a,b,E.ioSine),open:0,link:0,target:-1,sight:win(t,l,a+0.5,0.23,0.38)}));
});
