'use strict';
// A glass-backed moon dial. All apparent changes in brightness happen behind the swatches.
function celestialDraw(c,t,s) {
  c.save();
  c.translate(CX,726);
  celestialCase(c,t);
  c.save();
  c.beginPath(); c.arc(0,0,456,0,TAU); c.clip();
  c.fillStyle=COL.faint; c.fillRect(-457,-457,914,914);
  if(s.open<1) {
    c.save();
    c.rotate(s.turn*Math.PI);
    if(s.open===0) {
      // One continuous surface keeps a hairline from appearing at the joint during rotation.
      const horizon=c.createLinearGradient(-178,0,178,0);
      horizon.addColorStop(0,COL.panel); horizon.addColorStop(1,COL.ink);
      c.fillStyle=horizon; c.fillRect(-462,-462,924,924);
    }
    for(const side of [-1,1]) {
      c.save();
      c.translate(side*462*s.open,0);
      c.scale(side,1);
      if(s.open>0) {
        const sky=c.createLinearGradient(0,0,178,0);
        sky.addColorStop(0,mixToHex(COL.panel,COL.ink,.5));sky.addColorStop(1,side<0?COL.panel:COL.ink);
        c.fillStyle=sky;c.fillRect(0,-462,462,924);
      }
      celestialSky(c,side,t);
      c.restore();
    }
    c.restore();
  }
  celestialRidge(c,t);
  // Flat, opaque geometry. No opacity interpolation, glow or shadow reaches these surfaces.
  for(const x of [-216,216]) dot(c,x,0,100,COL.subject);
  if(s.link>0) {
    c.fillStyle=COL.subject;
    c.fillRect(-216,-46,432*s.link,92);
  }
  if(s.sight>0) {
    c.save();
    c.translate(s.target*216,0);
    withAlpha(c,s.sight,()=>{
      for(const direction of [-1,1]){
        c.save(); c.scale(1,direction); c.translate(0,122+30*(1-s.sight));
        c.beginPath(); c.moveTo(-17,24); c.lineTo(0,0); c.lineTo(17,24); c.lineTo(0,18); c.closePath();
        c.strokeStyle=COL.panel; c.lineWidth=6; c.stroke(); c.fillStyle=COL.accent; c.fill();
        c.restore();
      }
    });
    c.restore();
  }
  c.restore();
  celestialBezel(c,t,s.turn);
  c.restore();
}
function celestialTurn(start,end,reverse) {
  const span=end-start;
  sfx(start,'slide',0.48,{dur:span,pan:reverse?-0.15:0.15});
  for(let i=1;i<10;i++) {
    // A tooth crosses the marker at each tenth-turn interval in the cosine ramp.
    sfx(start+span*Math.acos(1-i/5)/Math.PI,'tick',0.34+(i%2)*0.12,{pitch:i%2?1:0.84});
  }
  sfx(end,'stamp',0.47);
  sfx(end+0.045,'tine',0.65,{note:reverse?74:62,pan:-0.40,dur:1.24});
  sfx(end+0.18,'tine',0.52,{note:reverse?62:74,pan:0.40,dur:1.18});
}

// Rose-gold brass, navy enamel and an engraved night sky. Build the static plates just once.
const celestialCache={};
function celestialPlate(c,key,make){
  if(!celestialCache[key]) {
    const a=celestialCache[key]=document.createElement('canvas');
    a.width=W; a.height=H;
    const p=a.getContext('2d'); p.translate(CX,726); make(p);
  }
  c.drawImage(celestialCache[key],-540,-726);
}
function celestialFill(c,path,col,stroke,width=2) {
  const shape=new Path2D(path);
  c.fillStyle=col; c.fill(shape);
  if(stroke){c.strokeStyle=stroke;c.lineWidth=width;c.stroke(shape);}
}
function celestialStar(c,x,y,r,col,k=1) {
  c.save(); c.translate(x,y); c.scale(r*k,r);
  celestialFill(c,'M0 -1 C.1 -.24 .22 -.1 1 0 C.22 .1 .1 .24 0 1 C-.1 .24 -.22 .1 -1 0 C-.22 -.1 -.1 -.24 0 -1Z',col);
  c.restore();
}
function celestialMetal(c,x0,y0,x1,y1) {
  const col=c.createLinearGradient(x0,y0,x1,y1);
  [COL.line,COL.accent,COL.ink,COL.data,COL.line,COL.accent,COL.data].forEach((v,i)=>col.addColorStop([0,.19,.29,.39,.61,.82,1][i],v));
  return col;
}
function celestialCase(c,t){
  celestialPlate(c,'case',p=>{
    const bg=p.createRadialGradient(0,-190,50,0,300,1070);
    bg.addColorStop(0,COL.dim); bg.addColorStop(.44,COL.faint); bg.addColorStop(.76,COL.bg0); bg.addColorStop(1,COL.panel);
    p.fillStyle=bg;p.fillRect(-540,-726,1080,1920);
    const rand=rng(189);
    for(let j=0;j<550;j++) {
      const x=(rand()-.5)*1080, y=rand()*1920-726;
      if((Math.abs(x)<395&&y>522&&y<735)||Math.hypot(x,y)<489) continue;
      dot(p,x,y,.72+rand()*1.82,COL.ink,0.2+rand()*.5);
    }
    for(const side of [-1,1]){
      p.save();p.scale(side,1);
      for(let i=0;i<3;i++) ring(p,564,-58,626+i*34,COL.data,1.8,.25);
      for(let i=0;i<3;i++) ring(p,690,65,700+i*34,COL.data,1.7,.23);
      for(let i=0;i<4;i++) ring(p,395,484,124+i*22,COL.accent,i===0?3:1,.33);
      line(p,512,-733,512,1194,COL.accent,1.8,.27);
      line(p,498,-733,498,1194,COL.data,3,.36);
      [["M498 -375 Q410 -439 410 -521 Q498 -550 498 -616 L498 -375Z",COL.faint],
       ["M498 347 Q405 423 405 503 Q498 529 498 594 L498 347Z",COL.bg0]].forEach(([path,col])=>celestialFill(p,path,col,rgba(COL.data,.72),2));
      for(let i=0;i<8;i++)line(p,493,-537+i*18,424+i*8,-510+i*11,COL.lineHi,2,.36);
      for(let i=0;i<8;i++)line(p,493,520-i*18,422+i*8,496-i*11,COL.lineHi,2,.36);
      for(let i=0;i<6;i++) ring(p,732,1252,446+i*18,COL.lineHi,1.7,.29);
      line(p,10,776,242,776,COL.data,1.9,.66);
      line(p,255,776,353,776,COL.data,1.9,.29);
      celestialStar(p,245,776,9,COL.accent);
      p.restore();
    }
    for(let i=0;i<15;i++) {
      const a=TAU*i/15;
      line(p,0,-552,Math.sin(a)*99,-552+Math.cos(a)*99,COL.lineHi,2,.23);
    }
    for(const [rad,col,w] of [[83,COL.line,2],[68,COL.lineHi,1.6],[43,COL.accent,3],[36,COL.line,1.8]])ring(p,0,-552,rad,col,w,.77);
    dot(p,0,-552,35,COL.bg0);
    celestialStar(p,0,-552,30,COL.accent,.78);
    for(const [x,y,r] of [[-336,-486,26],[320,-456,22],[398,456,19],[-415,512,13],[482,844,21],[-374,938,24],[-161,-630,9],[215,-565,12]]) {
      celestialStar(p,x,y,r,COL.lineHi,.76); ring(p,x,y,r*1.3,COL.data,1.4,.52);
    }
    for(let i=0;i<8;i++) ring(p,0,1196,214+i*13,COL.accent,i%3?1:2,.21);
    for(let i=-26;i<=26;i++) {
      const a=i*0.036, r=i%5?355:435;
      line(p,Math.sin(a)*311,1196-Math.cos(a)*311,Math.sin(a)*r,1196-Math.cos(a)*r,COL.data,i%5?1.5:2.9,.35);
    }
    celestialStar(p,0,776,24,COL.accent,.63);
    dot(p,0,7,503,COL.panel);
  });
}
function celestialBezel(c,t,turn) {
  celestialPlate(c,'bezel',p=>{
    const metal=celestialMetal(p,-390,-344,361,415);
    ring(p,0,0,480,COL.panel,45);
    ring(p,0,0,457,metal,6);
    ring(p,0,0,463,COL.line,2);
    ring(p,0,0,494,metal,8);
    ring(p,0,0,505,COL.data,1.8);
    for(let i=0;i<144;i++) {
      p.save();p.rotate(TAU*i/144);
      line(p,0,-488,0,i%6===0?-466:i%3===0?-472:-480,metal,i%6===0?4:2,i%6===0?1:.75);
      p.restore();
    }
    for(const dir of [-1,1]){
      p.save();p.scale(1,dir);
      celestialFill(p,'M-35 -501 L0 -520 L35 -501 L0 -459 Z',COL.line,COL.accent,3);
      celestialFill(p,'M-25 -499 L0 -514 L0 -468Z',COL.accent);
      dot(p,0,-497,8,COL.panel);dot(p,0,-497,5,COL.good);
      p.restore();
    }
    for(let i of [1,3,5,7]){
      p.save(); p.rotate(i*TAU/8);
      dot(p,0,-491,18,COL.line);
      dot(p,0,-492,15,metal);
      dot(p,0,-492,11,COL.panel);
      celestialStar(p,0,-492,10,COL.accent);
      p.restore();
    }
  });
  c.save(); c.rotate(turn*Math.PI);
  for(const side of [-1,1]){
    c.save(); c.scale(side,1);
    dot(c,478,0,20,COL.panel); ring(c,478,0,18,COL.accent,3);
    dot(c,478,0,12,side<0?COL.good:COL.alert);
    dot(c,475,-4,4,COL.ink,0.72);
    c.restore();
  }
  c.restore();
}

// Both halves of the wheel carry decoration top and bottom so the sky works upside down.
function celestialSky(c,side,t){
  const night=side<0;
  const bell=night?at('choose','moon'):at('choose','brighter');
  const rand=rng(night?744:13);
  for(const sign of [-1,1]){
    c.save(); c.scale(1,sign);
    if (night) {
      for(let i=0;i<63;i++){
        const x=rand()*433+7, y=rand()*414+18;
        if(Math.hypot(x-216,y)<171||Math.hypot(x,y)>450)continue;
        dot(c,x,y,rand()*1.95+.85,COL.ink,.46+.42*Math.sin(t*1.78+i*4.51));
      }
      for(const [x,y,r] of [[140,302,17],[285,203,9],[54,75,8],[261,299,13],[321,240,7],[83,385,20]]) {
        const amount=1+.20*Math.sin(t*2.24+x)+.28*pulse(t,bell,.11,1);
        celestialStar(c,x,y,amount*r,COL.accent,.77);
      }
      for(const [x,y] of [[188,264],[94,320]]) {
        const gr=c.createLinearGradient(x,y,x+126,y+67);
        gr.addColorStop(0,COL.good); gr.addColorStop(1,rgba(COL.good,0));
        celestialFill(c,'M'+x+' '+y+' l132 64 -131 -57Z',gr);
        dot(c,x,y+3,3.8,COL.ink);
      }
    } else {
      for(let i=0;i<21;i++) {
        const a=0.19+i*0.064;
        line(c,Math.cos(a)*395,Math.sin(a)*395,Math.cos(a)*460,Math.sin(a)*460,COL.data,i%5?2:4,.34);
      }
      c.save();c.translate(0,8*Math.sin(t*.72)+sign*4+pulse(t,bell,.1,1)*7);
      celestialFill(c,'M23 307 L268 307 Q277 316 258 324 L214 324 Q192 375 152 360 Q122 351 124 336 Q89 349 76 322 L24 318 Q15 313 23 307Z',mixToHex(COL.ink,COL.data,.35));
      celestialFill(c,'M158 215 L424 215 L424 282 Q391 276 380 265 Q328 305 301 244 Q255 267 232 227 L158 223 Q149 219 158 215Z',mixToHex(COL.ink,COL.data,.25));
      for(const [x,y,len] of [[41,293,136],[232,292,46],[220,199,118],[349,198,75],[62,280,25]])line(c,x,y,x+len,y,COL.data,3.5,.48);
      c.restore();
    }
    c.restore();
  }
}
function celestialRidge(c,t){
  celestialPlate(c,'landscape',p=>{
    p.beginPath(); p.rect(-460,159,920,320); p.clip();
    const ridges=[
      [[-460,182],[-404,185],[-341,210],[-288,184],[-166,250],[-116,226],[-68,266],[-2,232],[44,246],[137,187],[153,202],[202,177],[282,248],[386,174],[462,212]],
      [[-472,228],[-391,177],[-360,185],[-275,243],[-199,221],[-161,233],[-126,226],[-69,270],[-40,261],[44,277],[104,241],[151,257],[256,198],[288,218],[337,200],[422,236],[451,210]],
      [[-461,265],[-386,222],[-243,274],[-177,242],[-71,286],[32,286],[83,281],[155,263],[188,268],[219,245],[241,265],[298,251],[354,228],[393,243],[479,223]],
      [[-446,262],[-361,257],[-276,292],[-158,304],[-72,274],[7,299],[165,320],[249,284],[316,279],[385,241],[474,296]],
    ];
    for(let j=0;j<ridges.length;j++){
      const r=ridges[j],color=[COL.lineHi,COL.alert,COL.dim,COL.panelHi][j];
      const pts=[];
      const rand=rng(224+j);
      for(let i=1;i<r.length;i++) {
        const [x0,y0]=r[i-1],[x1,y1]=r[i];
        const n=Math.ceil((x1-x0)/6);
        for(let k=0;k<n;k++) pts.push([lerp(x0,x1,k/n),lerp(y0,y1,k/n)+(rand()-.5)*4]);
      }
      p.fillStyle=color;p.beginPath(); p.moveTo(-477,475);
      for(const [x,y] of pts) p.lineTo(x,y);
      p.lineTo(477,475);p.fill();
      polyline(p,pts,mixToHex(color,COL.accent,.45),2);
      for(let i=1;i<r.length-1;i++){
        const [x,y]=r[i], left=r[i-1], right=r[i+1];
        if(y>=left[1]||y>=right[1]) continue;
        const len=Math.min(104,right[0]-x);
        celestialFill(p,'M'+x+' '+(y+1)+' l'+(len*.42)+' '+(right[1]-y+31)+' -'+(len*.41)+' -19 -'+(len*.11)+' -4 Z',rgba(COL.bg0,.2));
      }
    }
    // The observatory sits astride the split in the sky.
    const stone=COL.panel, warm=COL.accent;
    celestialFill(p,'M-116 333 L-116 301 L-65 301 L-65 262 L56 262 L56 305 L97 305 L97 334Z',stone);
    p.save(); p.translate(-3,263);
    p.fillStyle=stone; p.beginPath();p.arc(0,0,58,Math.PI,TAU);p.fill();
    p.strokeStyle=COL.lineHi;p.lineWidth=4;p.beginPath();p.arc(0,0,58,Math.PI,TAU);p.stroke();
    for(const x of [-21,22]) {
      p.beginPath(); p.moveTo(x*2,0); p.quadraticCurveTo(x*2,-48,x/2,-56);p.strokeStyle=COL.line;p.lineWidth=2.8;p.stroke();
    }
    p.rotate(-.58);p.fillStyle=stone;p.fillRect(9,-10,85,18);
    line(p,22,-7,91,-7,COL.data,3);
    p.fillStyle=COL.lineHi;p.fillRect(81,-13,9,25);
    p.fillStyle=stone;p.fillRect(88,-14,5,27);
    p.restore();
    line(p,-71,263,62,263,warm,5);
    for(let i=-2;i<=2;i++) {
      fillRR(p,i*20-9,276,10,27,5,i===-1?COL.line:COL.accent);
      line(p,i*20-9,287,i*20+1,287,stone,3);
    }
    const r=rng(803);
    for(const side of [-1,1]){
      p.save();p.scale(side,1);
      for(let i=0;i<26;i++) {
        const x=105+11*i+r()*9, y=369-0.19*x, height=9+Math.pow(r(),2)*60;
        p.save(); p.translate(x,y);p.scale(height*.31,height);
        celestialFill(p,'M0 -1 L-.47 -.48 L-.2 -.59 L-.7 -.21 L-.33 -.3 L-.88 0 L.88 0 L.33 -.3 L.7 -.21 L.2 -.59 L.47 -.48Z',stone);
        p.restore();
      }
      p.restore();
    }
    celestialFill(p,'M-470 232 Q-258 304 -178 339 Q-143 342 -112 316 Q-39 294 66 313 C106 320 114 347 159 344 Q239 307 456 243 L460 460 L-460 460Z',stone);
    for(let i=0;i<7;i++) {
      p.beginPath();p.moveTo(-297,348+18*i);
      p.bezierCurveTo(-167,424+18*i,-83,317+18*i,4,338+18*i);
      p.bezierCurveTo(85,358+18*i,136,416+18*i,292,332+18*i);
      p.strokeStyle=rgba(COL.panelHi,.63);p.lineWidth=3;p.stroke();
    }
  });
  // A very small warm reflection gives the held proof frame a pulse outside the stimulus.
  glow(c,-3,289,51,COL.data,.13+.04*Math.cos(2*t));
}
