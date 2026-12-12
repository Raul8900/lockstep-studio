'use strict';
// Five Feet at a Time. A hand-built coastal print with three moving planes.
// Screen y grows downward. The tower's ground contact is (0,0) in its own space.
function makeCape() {
  const {sin, cos, abs, PI, pow} = Math;
  const I = STYLE.inks;
  const K = I.outline, dark = I.castShadow, milk = I.ivory, gold = I.brass;
  const red = I.vermilion, teal = I.tile, iron = I.iron, steel = I.steel;
  const c = (t,a,b) => smooth(prog(t,a,b));
  const tint = (a,b,r) => mixToHex(a,b,clamp(r));
  function rect(g, color, x,y,w,h) { g.fillStyle=color; g.fillRect(x,y,w,h); }
  function shape(g,color,...points) {
    g.beginPath(); g.moveTo(points[0], points[1]);
    for (let i=2;i<points.length;i+=2) g.lineTo(points[i],points[i+1]);
    g.closePath(); g.fillStyle=color; g.fill();
  }
  function ink(g,color,width,...points) {
    g.beginPath(); g.moveTo(points[0],points[1]);
    for(let i=2;i<points.length;i+=2) g.lineTo(points[i],points[i+1]);
    g.strokeStyle=color; g.lineWidth=width; g.stroke();
  }
  function oval(g,color,x,y,rx,ry=rx,rotation=0) {
    g.fillStyle=color; g.beginPath(); g.ellipse(x,y,rx,ry,rotation,0,TAU); g.fill();
  }
  function shade(g,x0,y0,x1,y1,...stops) {
    const grad=g.createLinearGradient(x0,y0,x1,y1);
    stops.forEach((s,i)=>grad.addColorStop(i/(stops.length-1),s)); return grad;
  }
  function glow(g,color,x,y,r,opacity) {
    const grad=g.createRadialGradient(x,y,0,x,y,r);
    grad.addColorStop(0,rgba(color,opacity)); grad.addColorStop(1,rgba(color,0));
    rect(g,grad,x-r,y-r,r*2,r*2);
  }

  // Print tooth stays in the same place on the page. A repeating cell is much
  // cheaper than re-drawing thousands of stipples for each frame.
  let paper;
  function print(g) {
    if (!paper) {
      const plate=makeCanvas(400,400), b=plate.getContext('2d'), dice=rng(876);
      for(let i=0;i<25500;i++) {
        const col=dice()<.55?rgba(I.paperTooth,.10):rgba(I.paperFleck,.15);
        rect(b,col,400*dice(),400*dice(),.8+1.95*dice(),.6+1.2*dice());
      }
      for(let i=0;i<800;i++) {
        const x=400*dice(), y=400*dice();
        ink(b,rgba(I.paperFiber,.13),.8,x,y,x+9*dice(),y-3*dice());
      }
      paper=g.createPattern(plate,'repeat');
    }
    g.save(); g.globalAlpha*=.67; rect(g,paper,0,0,W,H); g.restore();
  }

  function clouds(g,t,x,y,size,col) {
    g.save(); g.translate(x+t*7*size,y); g.scale(size,size);
    g.beginPath(); g.moveTo(-376,0); g.lineTo(-269,-14);
    g.bezierCurveTo(-250,-47,-209,-65,-176,-55);
    g.bezierCurveTo(-158,-135,-82,-137,-42,-112);
    g.bezierCurveTo(-19,-177,50,-154,99,-75);
    g.bezierCurveTo(145,-90,185,-51,216,-29); g.lineTo(388,-15);
    g.lineTo(196,-3); g.closePath(); g.fillStyle=col; g.fill();
    shape(g,col,-460,8,8,10,-281,18); shape(g,col,215,4,441,-2,287,11);
    g.restore();
  }

  function sky(g,t,h,dusk=0,sunX=780,sunY=560) {
    const top=tint(I.noonSky,I.duskSky,dusk);
    const mid=tint(I.noonHaze,I.duskHaze,dusk);
    const low=tint(I.noonHorizon,I.duskHorizon,dusk);
    rect(g,shade(g,0,0,0,h,top,mid,low),0,0,W,h+20);
    if(dusk>.1) {
      const stars=rng(118);
      for(let i=0;i<88;i++) {
        const x=stars()*W, y=stars()*h*.64;
        oval(g,rgba(milk,dusk*.75),x,y,stars()*1.9+.5);
      }
    }
    const sun=158-43*dusk;
    glow(g,I.halo,sunX,sunY,sun*2.8,.25);
    oval(g,tint(I.noonSun,I.duskSun,dusk),sunX,sunY,sun);
    const cloud=tint(I.noonCloud,I.duskCloud,dusk);
    clouds(g,t,65,280,1.04,rgba(cloud,.78));
    clouds(g,t,990,h*.57,.70,rgba(cloud,.85));
    clouds(g,t,150,h*.70,.59,rgba(cloud,.68));
    clouds(g,t,-150,h*.90,.67,rgba(cloud,.85));
    clouds(g,t,580,h*.93,.46,rgba(cloud,.50));
    for(let i=0;i<13;i++) {
      const x=(267*i+12*t)%1610-260, y=120+((i*1.392)%1)*h*.80;
      shape(g,rgba(cloud,.59),x,y,x+48+15*i,y-3,x+93,y+3);
    }
  }

  function gulf(g,t,h,dusk=0,sunX=780) {
    const deep=tint(I.noonOcean,I.duskOcean,dusk);
    const shallow=tint(I.noonShoal,I.duskShoal,dusk);
    rect(g,shade(g,0,h,0,h+640,deep,shallow,I.deepOcean),0,h,W,H-h);
    rect(g,rgba(milk,.6),0,h,W,2);
    const r=rng(2233);
    for(let i=0;i<455;i++) {
      const d=r(), wind=r()*TAU, p=pow(d,1.6);
      const x=r()*(W+140)-75+(2+14*d)*sin(t*.9+wind);
      const y=h+p*740+sin(t*2.3+wind)*(1+d*8);
      const w=5+(18+p*118)*r(), a=.5+.5*sin(t*3.1+wind*44);
      let col=rgba(r()<.46?milk:K,.09+.29*a);
      if (abs(x-sunX)<(23+158*d)*r()+18) col=rgba(I.sunTrack,.32+.62*a);
      shape(g,col,x-w/2,y,x+w*.4,y-2,x+w/2,y,x,y+1+3*d);
    }
  }

  // Uneven interlocking bands of wet sand, foam and green water.
  function breaker(g,t,y0,slope,depth,seed,top=true) {
    function edge(x,offset) {
      const a=x*.014+seed;
      const bend=sin(.252*a+t*.62)*26+sin(.85*a-t*.73)*12+7*sin(1.76*a+t)+3*sin(8*a-t*1.7);
      return y0+x*slope+depth*(bend+offset);
    }
    const dir=top?1:-1;
    const water=top?shade(g,0,0,0,Math.max(25,y0-65),I.offshore,I.nearshore,I.tide)
                   :shade(g,0,y0+145,0,H,I.swell,I.trough,I.openWater);
    for(const [off,col] of [[24,rgba(I.foamShadow,.20)],[4,milk],[-11,I.seafoam],[-23,I.wash],[-47,I.retreat],[-91,water]]) {
      const limit=top?-120:H+120;
      g.beginPath(); g.moveTo(-90,limit);
      for(let x=-90;x<=1180;x+=6) {
        const l=off*dir+abs(off)*.25*sin(x*.047+t+off)+3*sin(x*.3-t+off);
        g.lineTo(x,edge(x,l));
      }
      g.lineTo(1180,limit); g.closePath(); g.fillStyle=col; g.fill();
    }
    const r=rng(seed);
    for(let i=0;i<491;i++) {
      const x=r()*W+sin(t+i)*13, d=90+980*r();
      const y=edge(x,-dir*90)+(top?-d:d);
      const span=5+(d%50)*r();
      if(y>0&&y<H) shape(g,rgba(i%4===0?K:milk,.15+.29*r()),x,y,x+span,y+span*slope*.53-3,x+span*.64,y+span*slope*.45+1);
    }
    for(let i=0;i<365;i++) {
      const x=r()*1160-40+16*sin(t*1.27+i);
      const z=pow(r(),2)*127;
      const y=edge(x,-dir*(3+z))+4*cos(i+t*2);
      const size=(.4+r())*(1.6+depth*2);
      oval(g,rgba(milk,.35+.6*r()),x,y,size*(1+r()*2),size*.6,Math.atan(slope)+sin(i+t)*.2);
    }
  }

  // A gull's outer primaries lag the elbow on each downstroke.
  function bird(g,x,y,s,t,far=false) {
    g.save(); g.translate(x,y); g.scale(s,s); g.rotate(-.08+.07*sin(t*1.6));
    const a=sin(t*4.35), b=sin(t*4.35-.72);
    const f=far?K:milk, sh=far?K:steel;
    shape(g,sh,-8,1,-29,-18+12*a,-62,-19+29*b,-38,-25+20*b,-20,-26+18*a,10,-5);
    shape(g,f,-31,0,-9,-5,13,-7,22,-13,32,-11,36,-5,26,2,-5,7,-21,4,-37,10);
    shape(g,far?K:gold,32,-10,49,-5,32,-5);
    shape(g,f,-16,2,1,-8,18,-29+22*a,53,-31+40*b,19,-17+20*a,7,1);
    shape(g,K,16,-28+21*a,58,-31+40*b,31,-20+28*b);
    oval(g,K,29,-9,1.7);
    g.restore();
  }


  // Architectural coordinates follow the taper and stripe pitch in the archive photo.
  function beacon(g,x,y,s,dusk=0) {
    g.save(); g.translate(x,y); g.scale(s,s);
    const chalk=tint(I.noonChalk,I.duskChalk,dusk), shadow=tint(I.noonWallShade,I.duskWallShade,dusk);
    const mid=tint(I.noonWall,I.duskWall,dusk);
    const black=tint(I.noonBand,I.duskBand,dusk);
    // Perspective projection of a pair of helical paint bands on a truncated cone.
    function r(v) { return 107+(v+142)*.062; }
    g.save(); g.beginPath(); g.moveTo(-r(-140),-140); g.lineTo(-r(-978),-978);
    g.lineTo(r(-978),-978); g.lineTo(r(-140),-140); g.closePath(); g.clip();
    rect(g,shade(g,-108,0,108,0,shadow,shadow,mid,chalk,chalk),-111,-990,222,884);
    for(let i=-1;i<5;i++) {
      const y0=-165-i*282;
      g.beginPath();
      for(let j=0;j<=96;j++) {
        const a=PI*(j/96-.5), v=y0-a*76;
        g.lineTo(sin(a)*r(v),v);
      }
      for(let j=96;j>=0;j--) {
        const a=PI*(j/96-.5), v=y0-141-a*76;
        g.lineTo(sin(a)*r(v),v);
      }
      g.closePath(); g.fillStyle=shade(g,-115,0,115,0,dark,black,black,I.bandSide,I.bandEdge); g.fill();
    }
    shape(g,rgba(I.wallShadow,.24),-100,-1040,-25,-995,-43,-148,-152,-123);
    shape(g,rgba(milk,.16),66,-1030,91,-984,126,-138,80,-135);
    const dots=rng(311);
    for(let i=0;i<152;i++) {
      const v=-149-i*5.5, w=r(v);
      rect(g,rgba(I.mortarShadow,.085),-110,v,220,.8);
      for(let u=-w+(i%2)*6;u<w;u+=13) {
        if(dots()<.4) rect(g,rgba(I.mortarLight,.1),u,v+.8,10,3.7);
      }
    }
    for (const y1 of [-830,-640,-440,-265]) {
      const u=-r(y1)*.50;
      rect(g,shadow,u-8,y1-22,16,41);
      rect(g,dark,u-6,y1-19,10,36); rect(g,mid,u-6,y1-6,10,2);
      rect(g,chalk,u-8,y1+15,17,3);
    }
    g.restore();
    ink(g,black,1.5,-r(-142),-142,-r(-976),-976);
    // Red masonry and pale granite corner chains on an octagonal plinth.
    const faces=[-132,-96,-7,91,132];
    for(let i=0;i<4;i++) {
      const x1=faces[i], w=faces[i+1]-x1;
      rect(g,tint([I.brickShadow,I.brickSide,I.brick,I.brickLight][i],black,.41*dusk),x1,-137,w,110);
      for(let j=0;j<21;j++) {
        const row=-132+j*5;
        rect(g,rgba(black,.22),x1,row,w,.7);
        for(let k=x1+(j%2)*6;k<x1+w;k+=12) rect(g,rgba(black,.22),k,row,.8,5);
      }
      rect(g,rgba(black,.28),x1,-135,w,7);
    }
    for(let j=0;j<5;j++) {
      const x0=faces[j], a=j===0||j===4?.53:1;
      for(let k=0;k<11;k++) {
        const w=a*(k%2===1?20:12);
        rect(g,j<2?shadow:mid,x0-w/2,-137+k*10,w,9.7);
        rect(g,j<2?iron:shadow,x0-w/2,-137+k*10,w*.31,9.7);
      }
    }
    for(let i=0;i<3;i++) {
      const w=135+i*5;
      rect(g,i===0?mid:shadow,-w,-30+i*10,w*2,10);
      rect(g,i===0?iron:K,-w,-24+i*10,w*2,4);
      rect(g,rgba(chalk,.54),6,-30+i*10,w-6,4);
    }
    rect(g,shadow,-134,-149,268,13);
    rect(g,chalk,-12,-149,146,5); rect(g,iron,-134,-141,268,5);
    rect(g,black,-106,-159,212,10); rect(g,mid,-111,-158,222,7);
    // Iron corbels, watch room, lantern optics and handrails.
    shape(g,black,-56,-962,-78,-1011,78,-1011,56,-962);
    rect(g,black,-72,-1068,144,58); rect(g,iron,36,-1065,16,54);
    for(let j=-4;j<5;j++) {
      const x2=sin(j*.35)*82;
      shape(g,iron,x2*.67,-966,x2-3,-1011,x2+5,-1011,x2*.76,-966);
    }
    function gallery(y1,rx,ht) {
      rect(g,dark,-rx-3,y1,rx*2+6,10);
      rect(g,steel,-rx-3,y1,rx*2+6,2);
      for(let j=-9;j<=9;j++) {
        const x2=sin(j*PI/18)*rx;
        rect(g,dark,x2-1.4,y1-ht,2.8,ht);
      }
      rect(g,dark,-rx-2,y1-ht,rx*2+4,3);
      rect(g,iron,-rx,y1-ht*.52,rx*2,1.7);
    }
    gallery(-1012,89,35);
    rect(g,dark,-52,-1141,104,73);
    rect(g,shade(g,-45,0,45,0,iron,I.lanternGlass,steel,chalk),-44,-1132,88,57);
    for(let y1=-1129;y1<-1076;y1+=5) rect(g,rgba(milk,.50),-40,y1,80,2);
    for(let x1=-40;x1<=40;x1+=20) rect(g,black,x1-2,-1134,4,61);
    gallery(-1077,60,24);
    shape(g,black,-57,-1141,-51,-1153,-16,-1175,14,-1175,51,-1154,58,-1141);
    shape(g,iron,9,-1174,15,-1174,51,-1154,56,-1142,28,-1148);
    rect(g,dark,-58,-1146,116,7); rect(g,black,-3,-1207,6,37); oval(g,black,0,-1181,8);
    rect(g,gold,1,-1206,1.5,25);
    g.restore();
  }

  function grass(g,t,x,y,size,tone,seed) {
    const r=rng(seed);
    g.save(); g.translate(x,y); g.scale(size,size);
    oval(g,tone,-1,10,93,18);
    for(let i=0;i<47;i++) {
      const a=r()-.46, u=220*a, v=-27-108*r(), dx=65+100*a+13*sin(1.8*t+a*4+i*.22);
      g.beginPath(); g.moveTo(u-4,16); g.quadraticCurveTo(u-2,v*.62,u+dx,v);
      g.quadraticCurveTo(u+8,v*.59,u+4,12); g.fillStyle=tone; g.fill();
      if(i%8===0) {
        ink(g,tone,1.8,u,0,u+dx,-162+i*2);
        for(let j=0;j<6;j++) oval(g,tone,u+dx+j*4,-162+i*2-j*5,3.8,9,.3+j%2*.65);
      }
    }
    g.restore();
  }

  function shore(g,t,base,night=0) {
    const dune=tint(I.noonSand,I.duskSand,night);
    const low=tint(I.noonSlope,I.duskSlope,night);
    rect(g,shade(g,0,base,0,base+480,dune,low),0,base,W,H-base+10);
    const r=rng(32); base=Math.max(base,560);
    for(let i=0;i<417;i++){
      const x=W*r(), y=base+700*r(), k=r();
      shape(g,rgba(k>.4?K:milk,r()*.29),x,y,x+50*r(),y-3,x+4,y+3);
    }
  }

  // Timber and steel beams seen at the scale of the full tower.
  function truck(g,x,y,z) {
    // A work vehicle for scale. It stays parked as the building goes by.
    g.save(); g.translate(x,y); g.scale(z,z);
    oval(g,rgba(K,.6),0,0,53,4);
    rect(g,dark,-44,-11,91,7);
    rect(g,red,9,-20,36,12); rect(g,I.truckBody,-49,-29,55,19);
    shape(g,red,4,-10,4,-27,23,-27,31,-18,36,-10);
    shape(g,K,10,-20,10,-25,22,-25,27,-20);
    rect(g,gold,40,-15,6,3); rect(g,steel,-49,-14,55,4);
    for(const x0 of [-32,-15,27]) { oval(g,dark,x0,-6,7); oval(g,steel,x0,-6,3); }
    g.restore();
  }
  function road(g,y,x,w,offset) {
    rect(g,iron,-25,y,W+60,12); rect(g,K,-25,y+10,W+60,6);
    for(let i=-8;i<=10;i++) {
      const a=i*106+offset%106;
      shape(g,I.sleeper,a,y+16,a+37,y+16,a+10,y+45,a-30,y+45);
      rect(g,K,a-31,y+44,41,8);
    }
    for(let k=-3;k<=3;k++) {
      oval(g,K,x+k*w/8,y-11,12);
      oval(g,steel,x+k*w/8,y-11,6);
    }
    rect(g,I.platform,x-w/2,y-34,w,14);
    rect(g,gold,x-w/2,y-34,w,3);
    rect(g,K,x-w/2,y-21,w,5);
    for(let a=0;a<21;a++) rect(g,K,x-w/2+6+a*(w-14)/20,y-29,4,5);
  }

  function roll(g,x,y,r,a) {
    oval(g,dark,x,y,r); oval(g,steel,x,y,r-4); oval(g,iron,x,y,r-9);
    g.save(); g.translate(x,y); g.rotate(a);
    for(let i=0;i<6;i++) {
      shape(g,dark,-5,-r*.27,-9,-r*.74,9,-r*.74,5,-r*.27);
      oval(g,I.bearing,0,-r*.83,2.4); g.rotate(PI/3);
    }
    rect(g,gold,-4,-r+3,8,15);
    g.restore();
    oval(g,dark,x,y,r*.34); oval(g,steel,x,y,r*.29); oval(g,iron,x,y,r*.18);
  }

  function girder(g,x,y,w,h,col) {
    rect(g,dark,x-5,y-4,w+10,h+8); rect(g,col,x,y,w,h);
    rect(g,rgba(milk,.45),x,y,w,5); rect(g,rgba(dark,.45),x,y+h-16,w,15);
    for(let t=0;t<w-25;t+=56) {
      oval(g,rgba(dark,.6),x+20+t,y+h/2+2,5);
      oval(g,steel,x+20+t,y+h/2,4.4);
    }
  }


  function ground(g,y) {
    rect(g,shade(g,0,y,0,H,I.topsoil,I.subsoil,K,dark),0,y,W,H-y);
    const r=rng(83);
    for(let i=0;i<210;i++) {
      const u=W*r(), v=y+950*r(), w=35*r();
      shape(g,rgba(i%4===0?milk:dark,.18),u,v,u+w,v-8,u+w+13,v,u+3,v+6);
    }
    rect(g,I.surface,0,y,W,15);
    rect(g,I.sandLight,0,y-6,W,8);
  }

  const lift0=at('lift','lifted')-.18, lift1=at('lift','feet',1,'t1')-.2;
  const rail0=at('lift','room')-.39, wheel0=at('lift','tracks')-.10;
  function lift(g,t) {
    const amount=c(t,lift0,lift1), rails=c(t,rail0,wheel0), wheels=c(t,wheel0,at('lift','rollers',1,'t1'));
    sky(g,t,970,0,79,515);
    gulf(g,t,960);
    // Follow a corner of the plinth down to the lift as the date is heard.
    const travel=1-c(t,sceneStart('lift')-.22,lift0);
    const base=1108-164*amount;
    g.save();
    g.translate(534,1108+275*travel);
    g.scale(1+.38*travel,1+.38*travel);
    g.translate(-534,-1108);
    ground(g,1164);
    beacon(g,534,base,2.75);
    // Thin line between plinth and hydraulic shoring makes the gap readable.
    girder(g,76,base,918,41,iron);
    for(const x of [166,894]) {
      rect(g,dark,x-53,base+41,106,1125-base);
      rect(g,shade(g,x-39,0,x+39,0,iron,milk,steel,iron),x-39,base+46,78,1120-base);
      rect(g,I.liftFoot,x-61,1120,122,44); rect(g,red,x-43,1120,60,44);
      girder(g,x-72,base+40,144,19,I.liftBeam);
    }
    if (amount>.09) {
      const xx=534, y1=base+60;
      g.save(); g.globalAlpha=amount*(1-rails);
      ink(g,milk,7,xx,y1,xx,1145); ink(g,milk,5,xx-28,y1,xx+28,y1);
      ink(g,milk,5,xx-28,1145,xx+28,1145);
      shape(g,milk,xx,y1,xx+9,y1+17,xx-9,y1+17);
      shape(g,milk,xx,1145,xx+9,1128,xx-9,1128); g.restore();
    }
    girder(g,-1190+1145*rails,1129,1160,32,I.liftRail);
    if (wheels>0) {
      const ox=892*(1-wheels);
      for(const off of [-130,130]) {
        const x=537+off+ox;
        for(const edge of [-1,1]) roll(g,x+edge*49,1085,41,ox/41);
        girder(g,x-116,989,232,54,I.liftTruck);
      }
    }
    g.restore();
    print(g);
  }

  const push0=at('step','pushes')-.08, push1=at('step','feet',1,'t1')-.05;
  const back0=at('step','while')-.05, back1=at('step','up',1,'t1')-.03;
  const step2=at('again','push')-.03, reset2=at('again','catch')-.02;
  const step3=at('again','up',1,'t1')+.24;
  const real=sceneStart('real'), first=sceneStart('walk'), again=sceneStart('again');
  function stroke(t) {
    return {
      load:c(t,push0,push1)+c(t,step2,reset2-.08)+c(t,step3,step3+.57),
      anchor:c(t,back0,back1)+c(t,reset2,step3-.1)+c(t,step3+.63,step3+1.20)
    };
  }

  function jack(g,t) {
    const {load,anchor}=stroke(t);
    const ram=100+254*anchor, carriage=452+254*load, contact=1058;
    sky(g,t,870,0,168,495); gulf(g,t,877); ground(g,1155);
    // Track stays absolutely fixed under the clamp and the rolling assembly.
    for(let j=0;j<8;j++) {
      const x=156*j-50;
      rect(g,dark,x,1124,87,32); rect(g,I.trackTie,x+3,1125,73,23);
    }
    girder(g,-15,contact+5,W+90,60,I.trackSteel);
    for(let i=0;i<80;i++) rect(g,milk,i*25.4-5,1060,3,i%10===0?39:12);
    // The same shadow moves with the tower. The wheels turn by distance/radius.
    beacon(g,carriage+623,606,4.12);
    girder(g,carriage-9,609,1493,111,iron);
    for (const x of [carriage+55,carriage+615]) {
      girder(g,x,727,358,47,I.upperGirder);
      for(const h of [91,259]) roll(g,x+h,970,89,load*254/89);
      girder(g,x+5,776,350,109,I.carriage);
      rect(g,K,x+145,790,60,78);
      rect(g,milk,x+165,796,19,64);
    }
    rect(g,K,carriage-12,693,79,236);
    rect(g,iron,carriage-6,730,56,180);
    rect(g,gold,carriage-7,735,8,167);
    // Restraint in red. Gilded cylinder, polished telescoping rod.
    const open=c(t,back0-.18,back0)*(1-c(t,back1,back1+.15));
    const z=ram+9, h=851;
    rect(g,dark,ram-51,873,118,151-21*open);
    rect(g,I.anchor,ram-38,860,73,158-21*open);
    const width=carriage-z;
    rect(g,K,z,h-30,width+20,60);
    rect(g,shade(g,0,h-23,0,h+23,steel,milk,I.pistonLight,iron),z,h-23,width+13,46);
    rect(g,dark,z-10,h-63,260,126);
    rect(g,shade(g,0,h-52,0,h+53,I.cylinderTop,I.cylinderLight,I.cylinderMid,I.cylinderBottom),z-3,h-52,244,104);
    rect(g,milk,z+8,h-42,218,6);
    for(const k of [8,221]) {
      rect(g,K,z+k,h-64,23,128); rect(g,steel,z+k+2,h-57,10,113);
    }
    for(let i=0;i<3;i++) {
      const x=ram+64+i*43;
      ink(g,K,10,x,833,x+19,851,x,869);
    }
    for(const [x,r] of [[carriage+10,38],[ram,44]]) {
      oval(g,dark,x,h,r); oval(g,steel,x,h,r-7); oval(g,iron,x,h,r-14);
      oval(g,milk,x-4,h-6,6);
    }
    const ay=994-21*open;
    rect(g,dark,ram-70,ay-6,147,80);
    rect(g,red,ram-63,ay,133,60); rect(g,I.shoeEdge,ram-63,ay,133,9);
    rect(g,I.shoeShade,ram-63,ay+47,133,14);
    for(let k=-1;k<=1;k++) oval(g,K,ram+k*41,ay+28,8);
    // The endpoints stay pinned to the rail during the return stroke.
    if(t>push0) {
      const dx=carriage+10, y=1202;
      g.save(); g.globalAlpha=c(t,push0,push0+.26);
      ink(g,gold,5,462,y,dx,y);
      for(const px of [462,dx]) {
        ink(g,gold,4,px,y-21,px,y+21);
        oval(g,milk,px,y,6);
        shape(g,gold,px-11,1156,px+11,1156,px,1172);
      }
      g.restore();
    }
    if (t<push0) {
      const pulse=sin(PI*prog(t,at('step','hydraulic')-.32,push0));
      glow(g,gold,ram+150,h,278,.32*pulse);
    }
    if (t>back0-.57 && t<back1+.4) {
      const q=c(t,back0-.57,back0)*(1-c(t,back1,back1+.35));
      glow(g,I.shoeGlow,ram,ay+32,126,.46*q);
      ink(g,rgba(milk,q),4,ram-65,ay+61,ram-65,ay,ram+69,ay,ram+69,ay+61);
    }
    print(g);
  }

  function cottage(g,x,y,q,night) {
    g.save(); g.translate(x,y); g.scale(q,q);
    shape(g,dark,-205,0,183,-6,313,18,-159,39);
    rect(g,I.chimney,-108,-226,31,114); rect(g,K,-114,-231,42,9);
    rect(g,I.chimneyShade,77,-217,27,96); rect(g,K,74,-223,34,10);
    rect(g,I.houseWall,-157,-151,247,146); rect(g,I.sideWall,90,-151,76,150);
    shape(g,I.gable,90,-150,130,-202,166,-150);
    for(let j=0;j<18;j++) rect(g,rgba(dark,.2),-155,-148+8*j,318,1.7);
    shape(g,K,-174,-149,-116,-205,132,-205,85,-149);
    for(let i=0;i<13;i++) ink(g,iron,2,-163+19*i,-150,-111+19*i,-202);
    ink(g,milk,4,-171,-147,87,-147,129,-204,178,-145);
    rect(g,dark,-163,-10,340,16);
    for(const wx of [-125,-42,42,124]) {
      for(const wy of [-133,-60]) {
        const lit=wx<110 && (wy>-70 || wx<0);
        const len=wx===-42&&wy===-60?51:33;
        rect(g,dark,wx-6,wy-4,33,len+8);
        rect(g,lit?I.windowLight:iron,wx,wy,21,len);
        rect(g,K,wx+9,wy,2.8,len); rect(g,K,wx,wy+13,21,2);
        if(lit) glow(g,gold,wx+11,wy+17,60,.42*night);
      }
    }
    rect(g,K,-170,-82,276,12); rect(g,I.porchRoof,-170,-90,276,10);
    for (let i=0;i<5;i++) rect(g,I.pillars,-161+i*65,-70,6,64);
    rect(g,iron,-71,-8,82,9); rect(g,I.steps,-79,1,98,6);
    glow(g,I.porchLight,-28,1,64,.23*night);
    g.restore();
  }


  function walk(g,t) {
    const u=t-first;
    const move=c(u,.25,1.06)+c(u,1.55,2.3)+c(u,2.83,3.66);
    const tx=364+112*move;
    sky(g,u,966,0,833,489); gulf(g,u,966);
    shape(g,I.farHill,0,1040,340,1004,524,1048,825,943,1180,920,1190,1096,0,1103);
    shape(g,I.nearHill,295,1090,768,1034,840,984,1122,945,1140,1100);
    shore(g,u,1068);
    road(g,1215,tx,315,0);
    shape(g,rgba(K,.45),tx-126,1164,tx+120,1164,tx-83,1190,tx-480,1226);
    beacon(g,tx,1181,.818);
    for(let i=0;i<3;i++) {
      bird(g,780+70*i+85*u,699-76*i+25*sin(u),.75-.16*i,u+3*i,true);
    }
    grass(g,u,1047,1240,1.4,iron,64);
    breaker(g,u,1115+68*cos(2.2*u),.27,1.38,202,false);
    truck(g,893,1115,.95);
    grass(g,u,135,H+19,2.38,K,89); grass(g,u,975,H+80,2.38,K,899);
    bird(g,142+350*u,531-108*u+57*cos(u*2),2.43,u*.95);
    print(g);
  }

  function beach(g,t) {
    const u=t-sceneStart('beach'), tide=c(t,at('beach','cape'),sceneStart('lift')-.36);
    shore(g,u,0);
    // A bending trail disappears under the advancing surf. The viewer gets
    // something fixed to compare against the receding strip of dry sand.
    for(let i=0;i<32;i++) {
      const v=1128-i*24, x=786-86*cos(i*.19)+14*(i%2);
      oval(g,I.footprint,x,v,5.7,12.3,.29*sin(i*.19)+.04);
      oval(g,I.footprintEdge,x+1,v+5,5.6,4.8);
    }
    const y=487+552*tide+27*sin(2*u);
    breaker(g,u,y,-.145,1.35,447);
    glow(g,milk,140,y*.49,405,.095);
    for(let j=0;j<2;j++) {
      const r=rng(731+j);
      for(let i=0;i<173;i++) {
        const x=r()*W, yy=y-230-j*206-x*.125+25*sin(x*.011+u+i*.004)+7*r();
        oval(g,rgba(milk,.25+.57*r()),x,yy,1+19*r(),.5+4*r(),-.22);
      }
    }
    // A long painted shadow establishes the tower's fixed position on the dune.
    const tx=574, ty=1190;
    shape(g,I.towerShadow,tx-69,ty,tx+74,ty,tx-516,1646,tx-562,1612);
    shape(g,I.lanternShadow,tx-535,1588,tx-504,1620,tx-607,1713,tx-654,1685);
    oval(g,iron,tx,ty,100,17);
    beacon(g,tx,ty,.542);
    for(let i=0;i<7;i++) grass(g,u,i*204-56,1660+39*sin(i),.95+i*.086,iron,31+i);
    shape(g,iron,0,1570,382,1610,733,1603,W,1535,W,H,0,H);
    for(let i=0;i<5;i++) grass(g,u,i*311,1759+72*sin(i),1.4+i*.16,K,79+i);
    shape(g,K,0,1714,475,1730,1080,1696,W,H,0,H);
    bird(g,108+200*u,307+81*u,1.2,u,true);
    bird(g,28+174*u,226+87*u,.77,u+.8,true);
    print(g);
  }

  function repeat(g,t) {
    const u=t-again, {load,anchor}=stroke(t);
    const zoom=c(t,reset2+.05,real-.08);
    const scale=lerp(1.89,.807,zoom);
    const x=617+69*(load-1)-213*zoom;
    const y=1145-9*zoom;
    sky(g,u,815-zoom*212,0,880,327); gulf(g,u,813-zoom*212);
    shore(g,u,1000-112*zoom);
    truck(g,230-37*zoom,996-30*zoom,.87);
    truck(g,920,1010-62*zoom,.73);
    shape(g,rgba(K,.54),x-92,y,x+130,y,x-166,y+13,x-490,y+2);
    road(g,y+34,x,334*scale+11,-15);
    beacon(g,x,y,scale);
    // Clamp travels to meet the tower after each stroke. The view widens
    // during the return to let the full building enter before the match cut.
    const dx=x-169*scale;
    const ax=dx-139-69*(load-anchor);
    rect(g,K,ax,y+5,dx-ax+45,23); rect(g,gold,ax,y+10,104,14);
    rect(g,steel,ax+99,y+10,dx-ax-85,9); rect(g,red,ax-18,y+2,44,39);
    for(let j=0;j<7;j++) grass(g,u,j*199,1696+45*cos(j),1.21,iron,j+868);
    shape(g,iron,0,1646,456,1638,W,1585,W,H,0,H);
    for(let i=0;i<6;i++) grass(g,u,i*245,1836+86*sin(i),1.72,K,i+890);
    shape(g,K,0,1763,641,1697,W,1775,W,H,0,H);
    print(g);
  }

  // A dated archival photograph, kept separate from the reconstruction.
  const shot=useImage('crossing',{grade:false});
  function archive(g,t) {
    const u=prog(t,real,sceneStart('home'));
    rect(g,dark,0,0,W,H);
    g.save(); g.translate(0,61);
    g.beginPath(); g.rect(0,0,W,1498); g.clip();
    g.save();
    const crop=.78;
    g.translate(540*(1-crop),0); g.scale(crop,crop);
    photo(g,shot,u,{from:{x:.499,y:.50,z:1.01},to:{x:.506,y:.537,z:1.09}});
    // The picture fills a 9:16 surface. The reserved matte above and below
    // means the full height of the tower remains in frame.
    g.restore(); g.restore();
    rect(g,I.photoMat,0,1558,W,H-1558);
    rect(g,I.photoMat,0,0,W,61);
    for(let i=0;i<14;i++){
      const x=-6+84*i;
      rect(g,I.perforation,x,18,38,23);
      rect(g,I.perforation,x,1581,38,23);
    }
    text(g,'NPS',100,323,
      {family:F.mono,weight:700,size:40,ls:2,color:milk,stroke:rgba(dark,.88),strokeW:7});
    text(g,'JUN 24 1999',100,372,
      {family:F.mono,weight:700,size:38,ls:1,color:milk,stroke:rgba(dark,.88),strokeW:7});
  }

  function home(g,t) {
    const u=t-sceneStart('home'), pull=c(t,at('home','there'),at('home','house',1,'t1')+.38);
    const night=.34+.66*c(t,sceneStart('home'),DATA.dur-.25);
    sky(g,u,1032,night,748,677+172*night);
    gulf(g,u,1032,night,748);
    const r=rng(955);
    for(let layer=0;layer<2;layer++){
      const col=layer?iron:I.farGrass;
      for(let i=0;i<106;i++) {
        const a=r()*W, b=1100+layer*43+54*sin(a*.004)+21*r();
        oval(g,tint(col,K,night*.6),a,b,22+r()*50,22+r()*27);
      }
    }
    shore(g,u,1140,night);
    // A lateral pullback reveals the house in warm window light.
    const q=1.25-.57*pull, tx=564-303*pull;
    oval(g,rgba(dark,.78),tx,1164,261*q,24);
    beacon(g,tx,1155,q,night);
    const x=1458-738*pull;
    shape(g,I.pathShade,x-83,1194,x+27,1194,694,1390,933,1658,788,H,155,H,578,1671,371,1410);
    shape(g,I.pathLight,x-68,1200,x-50,1200,595,1380,815,1658,677,1858,581,1858,747,1669,499,1392);
    cottage(g,x,1197,1.43-.27*pull,night);
    for(let i=0;i<7;i++){
      const x2=13+i*169;
      if(i===3||i===4)continue;
      grass(g,u,x2,1548+68*sin(i),1.76-i*.07,iron,i+803);
      grass(g,u,x2-15,1562,1.43+.27*sin(i),K,i+183);
    }
    shape(g,K,0,1431,194,1462,367,1530,535,1664,251,H,0,H);
    shape(g,K,811,1548,928,1475,W,1431,W,H,680,H);
    shape(g,dark,W,1472,867,1517,759,1820,648,H,W,H);
    grass(g,u,106,1836,2.53,dark,13); grass(g,u,1003,1741,2.1,dark,15);
    shape(g,dark,0,1760,365,1832,129,H,0,H);
    shape(g,dark,W,1631,864,1660,716,H,W,H);
    for(let j=0;j<4;j++) bird(g,132+j*82+125*u,470+j*52-43*u+.24*81*sin(2*u),.65-.061*j,u+j,true);
    print(g);
  }

  reviewAt(at('walk','lighthouse'),'Walk'); reviewAt(at('beach','beach')+.42,'Erosion');
  reviewAt(lift1,'Gap'); reviewAt(at('lift','rollers',1,'t1')+.2,'Rollers');
  reviewAt(push0,'Clamped'); reviewAt(push1,'Extended'); reviewAt(back1,'Reset');
  reviewAt(reset2,'Second step'); reviewAt(real-.13,'Wide');
  reviewAt(at('real','mid-stride')+.93,'Archive'); reviewAt(at('home','waiting')+.62,'Home');
  sfx(first,'surf',1.00,{dur:4.82,pan:-.16});
  sfx(sceneStart('beach')-.2,'surf',1.22,{dur:5.5,pan:.18});
  sfx(at('beach','eating')-.3,'surf',.74,{dur:3.76});
  sfx(lift0,'motor',.76,{dur:lift1-lift0,pitch:.92,pan:0});
  sfx(lift1,'stamp',.67);
  sfx(rail0,'slide',.49,{dur:wheel0-rail0}); sfx(wheel0,'lock',.43);
  sfx(at('lift','rollers',1,'t1'),'stamp',.72);
  const strokes=[[push0,push1,back0,back1],[step2,reset2-.08,reset2,step3-.1],
                 [step3,step3+.57,step3+.63,step3+1.20]];
  for(const [a,b,d,e] of strokes){
    sfx(a,'motor',.75,{dur:b-a,pitch:1.23,pan:.04});
    sfx(b,'stamp',.73); sfx(d,'motor',.48,{dur:e-d,pitch:1.77,pan:-.15}); sfx(e,'lock',.65);
  }
  sfx(real,'flip',.43);
  const breath=at('real','mid-stride',1,'t1')+.07;
  sfx(breath-.08,'surf',.66,{dur:4.86,pan:.15});
  sfx(sceneStart('home')-.36,'surf',.61,{dur:7.76,pan:-.12});
  const tone=(t,n,vol,d=3)=>sfx(t,'tine',vol,{note:n,dur:d,pan:0});
  tone(at('walk','walk'),50,.46); tone(at('walk','ocean'),57,.42);
  tone(at('lift','nineteen'),50,.38); tone(at('lift','six'),62,.36);
  tone(breath,50,.52); tone(at('real','days'),57,.50);
  tone(at('home','there'),54,.48); tone(at('home','away'),61,.37);
  tone(at('home','house'),57,.45); tone(at('home','waiting')+.29,62,.54,1.82);
  return {walk,beach,lift,step:jack,again:repeat,real:archive,home};
}

let capeShots;
function coast(id) {
  (window.SCENE_DEFS=window.SCENE_DEFS||[]).push(function() {
    if(!capeShots) capeShots=makeCape();
    addScene(id,capeShots[id]);
  });
}
