'use strict';
(window.SCENE_DEFS = window.SCENE_DEFS || []).push(function () {
  const a=at('proof','strip')-0.23,b=at('proof','moons')+0.22;
  const d=at('proof','slide'),e=at('proof','away')+0.60;
  sfx(a,'slide',0.53,{dur:b-a,pan:-0.25});
  sfx(b-0.40,'tine',0.47,{note:66,pan:-0.26,dur:1.02});
  sfx(b-0.18,'tine',0.51,{note:69,pan:0.25,dur:1.33});
  sfx(d,'slide',0.59,{dur:e-d});
  sfx(e,'lock',0.43);
  for (const pan of [-0.46,0.46]) sfx(e+0.04,'tine',0.46,{note:69,pan,dur:2.6});
  reviewAt((a+b)/2,'Ink crossing');
  reviewAt(b+0.16,'No seam');
  reviewAt((d+e)/2,'Opening the shutters');
  reviewAt(at('proof','gray'),'One shade');
  const focus=at('proof','one')-0.12,scan=at('proof','gray')+0.15,stop=at('proof','across')+0.46;
  for(const [i,pan] of [-0.45,0,0.45].entries()){
    const tap=[focus,(scan+stop)/2,stop][i];
    sfx(tap,'tine',0.45,{note:69,pan,dur:0.84});
  }
  reviewAt((scan+stop)/2,'Follow the gray');
  addScene('proof',(c,t)=>celestialDraw(c,t,{turn:1,open:tw(t,d,e,E.ioSine),link:tw(t,a,b,E.ioSine),target:2*tw(t,scan,stop,E.ioSine)-1,sight:win(t,focus,stop+0.64,.24,.29)}));
});
