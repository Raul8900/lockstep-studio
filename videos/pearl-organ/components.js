'use strict';
/* An analytic model of eight independent slider bearings. No accumulated physics,
   tweens of circular positions, media assets or rotating parent transforms. */
const PEARL_NOTES = [69, 76, 81, 83, 85, 81, 76, 73, 66, 73, 76, 81, 80, 76, 73, 71];
function buildPearlOrgan() {
  const paint = shaderLayer(PEARL_SHADER);
  const period = Math.round(DATA.dur * FPS) / FPS / 8;
  const step = period / 16;
  const origin = at('line', 'back', 1, 't1') + .18 - period;
  const phaseAt = t => (t - origin) * TAU / period;
  const red = at('one', 'red');
  const single = at('line', 'straight');
  const close = at('line', 'reaches') - .08;
  const reverse = at('line', 'note', 1, 't1') - .29;
  const second = at('duet', 'turn');
  const next = at('duet', 'start');
  const add = at('choir', 'six');
  const vanish = at('vanish', 'tracks');
  const again = at('after', 'eight');
  const end = at('after', 'wheel');

  // The ith pearl hits a stop when phase = i*pi/8 + k*pi. Index both the
  // lights and the melody by the same angular positions, alternating ends.
  function count(t) {
    const opening = 7 * (1 - tw(t, red + .23, single - .15, E.ioSine));
    const partner = tw(t, next - .12, next + .32);
    const chorus = clamp((t - add + .22) / step, 0, 6);
    return 1 + opening + partner + chorus;
  }
  for (let k = Math.ceil(-origin / step); origin + k * step < DATA.dur; k++) {
    const t = origin + k * step, slot = ((k % 16) + 16) % 16;
    if (count(t) < slot % 8 + .5) continue;
    const pan = .56 * Math.cos(Math.PI * slot / 8);
    const gain = (slot % 4 ? .64 : .91) * (count(t) < 3 ? 1.14 : 1);
    sfx(t, 'tine', gain, { note: PEARL_NOTES[slot], pan, dur: step * 5.85 });
    if (slot % 4 === 0 && count(t) > 3) {
      sfx(t, 'tine', .61, { note: [45, 49, 42, 52][slot / 4], pan: 0, dur: step * 8 });
    }
  }
  reviewAt(red + .25, 'Find the red one');
  reviewAt(origin + .5 * period, 'Left stop');
  reviewAt(origin + period, 'Right stop');
  reviewAt(origin + 1.5 * period, 'Left note');
  reviewAt(origin + 2 * period, 'Right note');
  reviewAt(next + .7, 'Two voices');
  reviewAt(add + 1.8, 'All eight');
  reviewAt(vanish + 1.2, 'The wheel returns');
  reviewAt(again + .5, 'Track by eye');

  return function draw(ctx, t) {
    const isolate = tw(t, red + .06, single - .05, E.ioSine);
    const phase = phaseAt(t);
    const unmask = tw(t, vanish - .04, vanish + .68, E.ioSine);
    const final = tw(t, again - .28, again + .22) - tw(t, end - .16, end + .48);
    let lens = [2.69 + .11 * isolate, .4 * (1 - isolate), 0, 0];
    if (t >= close && t < sceneStart('duet')) {
      // Cut to a stationary endpoint. The eye can see what makes the sound.
      lens = t < reverse ? [1.45, 1.00, -.63, -.02] : [1.58, .74, .60, -.02];
    } else if (t >= sceneStart('duet')) {
      const returning = tw(t, vanish + .36, DATA.dur - .28, E.ioSine);
      lens = [2.80 - .11 * returning, .40 * returning, 0, 0];
    }
    const tracks = 1 + tw(t, second, second + .95) + clamp((t - add + .30) / step, 0, 6);
    paint(ctx, {
      lens, phase, beadCount: count(t), trackCount: tracks, reveal: isolate * (1 - unmask),
      red: tw(t, red - .25, red + .12) - tw(t, add + 1.6, add + 2.3) + final,
      accent: Math.pow(.5 + .5 * Math.cos(phase * 16), 12)
    });
  };
}
let pearlOrgan;
function playOrgan(id) {
  (window.SCENE_DEFS = window.SCENE_DEFS || []).push(function () {
    if (!pearlOrgan) pearlOrgan = buildPearlOrgan();
    addScene(id, pearlOrgan);
  });
}

const PEARL_SHADER = `#version 300 es
precision highp float;
uniform vec2 resolution;
uniform float phase, red, trackCount, beadCount, reveal, accent;
uniform vec4 lens; // width, tilt, aim x, aim y
out vec4 frag;
const float PI=3.14159265359;
const float STEP=PI/8.;
const vec3 GOLD=vec3(1.,.655,.246);
const vec3 EMERALD=vec3(.032,.38,.34);
const vec3 LIGHT=vec3(-.52,.51,.685);
const vec3 NIGHT=vec3(.007,.028,.036);
float aa;
float grain;
float sq(float x){return x*x;}
float sat(float x){return clamp(x,0.,1.);}
float lineAt(float d,float w){return 1.-smoothstep(w-aa,w+aa,abs(d));}
float hash21(vec2 p) {
  vec3 q=fract(p.xyx*vec3(.1031,.1030,.0973));
  q+=dot(q,q.yzx+33.33);
  return fract((q.x+q.y)*q.z);
}
float noise2(vec2 p) {
  vec2 i=floor(p), u=fract(p);
  u=u*u*(3.-2.*u);
  return mix(mix(hash21(i),hash21(i+vec2(1,0)),u.x),
             mix(hash21(i+vec2(0,1)),hash21(i+vec2(1,1)),u.x),u.y);
}
vec2 axis(float a){return vec2(cos(a),sin(a));}
float amount(int i,float count){return smoothstep(float(i),float(i)+1.,count);}
float sizeOf(int i){return .116*amount(i,beadCount);}
float pulse(float a){
  float since=mod(phase-a+PI,2.*PI)-PI;
  return exp(-max(0.,since)*3.1)*smoothstep(-.16,.035,since);
}
// Warm and cool softboxes reflected by concentric turned metal bevels.
vec3 metal(float ang,float bevel,float r){
  float x=ang+bevel*.46;
  float f=.08+.94*pow(abs(cos(x+.8)),10.)+.46*pow(abs(cos(x-1.15)),12.);
  f+=.52*pow(abs(cos(x-1.46)),58.)+.035*sin(ang*32.+r*71.);
  vec3 c=mix(vec3(.25,.10,.037),vec3(.96,.59,.21),sat(.65+.36*bevel));
  c*=f*(.92+grain*.16+.08*sin(520.*r));
  return c+vec3(1.,.94,.7)*sq(max(0.,f-.55))*1.4;
}
// Gilt reed bank. Each reed lights from the same stop that strikes its note.
// The carved wood, rails and screws are drawn in the dial's plane.
vec3 cabinet(vec2 p){
  vec2 a=abs(p);
  float wood=noise2(vec2(p.x*12.,p.y*1.1))+.24*noise2(vec2(p.x*96.,p.y*3.));
  vec3 c=mix(vec3(.002,.006,.011),vec3(.008,.058,.055),wood);
  float r=length(p);
  float luster=.23+.14*cos(p.y*4.+p.x*3.);
  c+=GOLD*luster*(lineAt(r-1.56,.003)+.47*lineAt(r-1.588,.002));
  float top=abs(p.y);
  // Rosettes in the carved cabinet and polished rails.
  vec2 side=vec2(a.x-1.16,top-1.22);
  float z=length(side);
  float b=atan(side.y,side.x);
  float petals=cos(12.*b);
  float s=.5+.5*sin(60.*b+12.*z);
  vec3 rose=metal(b,petals,z);
  if(z<.39){
    c+=rose*(.15*lineAt(z-.32,.004)+.45*lineAt(z-.34,.003)+.27*lineAt(z-.215-.084*petals,.004));
    c+=GOLD*lineAt(z-.204,.09)*s*s*.07;
    c+=rose*lineAt(z-.073,.023);
    c+=GOLD*.12*lineAt(z,.046);
  }
  float y=-p.y;
  if(y>1.49 && a.x<1.15) {
    vec2 frame=vec2(a.x-1.022,abs(y-2.023)-.308);
    float d=length(max(frame,0.))+min(max(frame.x,frame.y),0.)-.072;
    vec3 rail=metal(p.x*1.42,.6*sin(d*120.),y);
    c=mix(c,vec3(.002,.003,.006),1.-smoothstep(-.008,.008,d));
    c+=rail*(lineAt(d,.022)*.8+lineAt(d+.056,.007)+lineAt(d-.052,.004));
    float i=floor(p.x/.121+8.);
    if(i>=0. && i<16. && d<-.064){
      float x=p.x-(i-7.5)*.121, w=abs(x);
      float live=smoothstep(mod(i,8.),mod(i,8.)+1.,beadCount);
      float ring=pulse(i*STEP)*live;
      const float notes[16]=float[16](${PEARL_NOTES.map(n => n + '.').join(',')});
      float len=.23*exp2((66.-notes[int(i)])/24.);
      float ly=y-1.764-.032*ring;
      float edge=max(w-.048,abs(ly-len)-len);
      float l=.4-.17*sin(i*.3-ly*9.)+.11*noise2(p*12.);
      vec3 bar=(.073+.53*l)*GOLD*(.78+.26*sin(x*56.));
      bar+=vec3(.54,.48,.37)*pow(sat(.45+.5*cos(p.x*3.1+ly*9.)),8.)*.67;
      bar*=.93+.08*grain;
      bar+=GOLD*.21*(lineAt(x+.043,.003)+lineAt(ly-.014,.004));
      bar*=1.-.43*lineAt(ly-.064,.002);
      bar+=vec3(1.,.52,.14)*ring*1.43;
      c=mix(c,bar,1.-smoothstep(-aa,aa,edge));
      float screw=length(vec2(x,ly-.038));
      c=mix(c,vec3(.018,.011,.007),lineAt(screw,.016));
      c+=GOLD*.29*lineAt(screw-.016,.003);
      c+=GOLD*ring*exp(-55.*sq(ly-.03));
      c*=.66;
    }
  }
  c*=.24+.76*smoothstep(1.38,1.69,r);
  return c;
}
vec3 dial(vec2 p,vec3 rd){
  float r=length(p), a=atan(p.y,p.x);
  float light=sat(.51-.35*p.x+.38*p.y);
  // Three interlaced families of fine engine-turned grooves.
  float v=smoothstep(.06,.36,r)*sin(114.*r+.78*sin(48.*a+18.*r));
  float lace=smoothstep(.06,.36,r)*sin(r*40.+7.*sin(a*16.))*.5+.5;
  float ma=sin(60.*a+5.*r)*smoothstep(.09,.39,r);
  vec3 base=mix(vec3(.001,.013,.025),vec3(.011,.168,.139),light*light);
  vec3 c=base*(.88+.07*v+.062*ma+.09*lace+.055*grain);
  c+=EMERALD*(.034*noise2(p*5.)+.04*noise2(p*22.));
  c+=vec3(.05,.152,.133)*exp(-8.*sq(dot(p,vec2(.78,-.62))+.67+rd.x*.6))*.55;
  // Subtle radial keylines.
  c+=GOLD*(.055*lineAt(r-1.053,.002)+.026*lineAt(r-1.07,.002));
  c*=.56+.44*(1.-smoothstep(.96,1.127,r));
  float k=floor(a/STEP+.5), phi=k*STEP;
  vec2 loc=vec2(dot(p,axis(phi)),dot(p,axis(phi+PI*.5)));
  float clock=mod(k+16.,8.);
  float live=smoothstep(clock,clock+1.,beadCount);
  float sound=pulse(phi)*live*(1.-smoothstep(.105,.202,abs(loc.y)));
  // Inlaid tracks can be uncovered without changing any motion.
  float shade=1., hot=0., rail=0., edge=0., rim=0.;
  for(int i=0;i<8;i++){
    float turn=(i==1) ? smoothstep(1.,2.,trackCount) : 1.;
    float b=float(i)*STEP*turn;
    vec2 along=axis(b), uv=vec2(dot(p,along),dot(p,vec2(-along.y,along.x)));
    float pos=cos(phase-b);
    float visible=amount(i,beadCount), track=amount(i,trackCount)*reveal;
    float d=abs(uv.y);
    float close=1.-smoothstep(.93,1.045,abs(uv.x));
    float t=track*close;
    rail=max(rail,t*lineAt(d,.023));
    edge=max(edge,t*lineAt(d-.025,.0028));
    hot=max(hot,t*lineAt(d,.0045)*(.38+.62*exp(-sq(uv.x-pos)*6.)));
    rim=max(rim,t*lineAt(length(vec2(abs(uv.x)-1.,uv.y))-.045,.004));
    vec2 near=p-along*pos;
    vec2 far=near+LIGHT.xy*.127*visible;
    // Contact occlusion and a directional penumbra projected onto the face.
    shade*=1.-visible*.71*exp(-dot(near,near)*43.);
    shade*=1.-visible*.66*(1.-smoothstep(.045,.197,length(far)));
  }
  vec3 rc=abs(p.y)<.031 ? mix(GOLD,vec3(1.,.24,.08),red) : GOLD;
  c=mix(c,vec3(.001,.009,.014),.94*rail);
  c+=edge*rc*(.38+.42*light)+hot*rc*.79+rim*GOLD;
  c*=shade;
  // Floating brass crown with discrete luminous keys and inset screws.
  if (r>1.108) {
    float rel=r-1.121;
    vec3 m=metal(a,sin(rel*130.),r);
    vec3 bezel=m*.13;
    bezel=mix(bezel,m*.98,lineAt(r-1.154,.026));
    bezel=mix(bezel,vec3(.005,.02,.022)+m*.06,lineAt(r-1.261,.079));
    bezel+=m*(lineAt(r-1.132,.005)+lineAt(r-1.198,.004)+.65*lineAt(r-1.313,.003));
    float tick=abs(fract(a/STEP*8.+.5)-.5);
    float h=.021+.015*step(abs(loc.y),.17);
    bezel+=GOLD*(.20+light*.34)*lineAt(tick*.060,.0024)*lineAt(r-1.274,h);
    vec2 uv=loc-vec2(1.248,0.);
    float diamond=abs(uv.x)+abs(uv.y)*.84;
    bezel=mix(bezel,vec3(.026,.013,.007),lineAt(diamond,.075));
    bezel=mix(bezel,m*1.35,lineAt(diamond,.059));
    bezel=mix(bezel,vec3(.006,.045,.045)+.09*light*GOLD,lineAt(diamond,.036));
    bezel+=GOLD*lineAt(diamond,.012)*1.18;
    bezel=mix(bezel,m*.98,lineAt(r-1.362,.024));
    bezel+=m*lineAt(r-1.402,.004);
    float scallop=fract(a/STEP*19.);
    bezel+=lineAt(r-1.427,.012)*m*smoothstep(.1,.95,scallop);
    float q=length(vec2(uv.x+.092,uv.y));
    bezel+=sound*(GOLD+.15)*(exp(-q*q*66.)*1.36+lineAt(diamond,.06)*2.);
    c=mix(c,bezel,smoothstep(1.113,1.124,r));
    c=mix(c,cabinet(p),smoothstep(1.436,1.46,r));
  }
  vec2 hotSpot=loc-vec2(1.096,0.);
  c+=vec3(1.,.44,.09)*sound*.69*exp(-dot(hotSpot,hotSpot)*33.);
  return c;
}
// A perspective ray hits real spherical surfaces. The iridescent reflected
// environment moves with the normal and the camera rather than the screen.
vec3 enamel(vec3 n,vec3 rd,vec3 p,float ruby,float flare){
  float d=dot(n,LIGHT), f=pow(1.-sat(dot(n,-rd)),2.);
  vec3 ref=reflect(rd,n);
  float pearl=sin(9.*n.z+3.2*ref.y+.85*sin(p.y*30.));
  vec3 pale=mix(vec3(.52,.64,.62),vec3(1.,.89,.69),sat(.56+.38*d+.13*pearl));
  vec3 under=mix(vec3(.031,.124,.13),vec3(.18,.004,.001),ruby);
  vec3 color=mix(pale,vec3(.97,.046,.016),ruby);
  vec3 c=mix(under,color,sat(.48+.62*d+.07*n.z));
  c+=vec3(.93,.27,.012)*ruby*exp(-sq(n.y+.47)*13.)*.56;
  c*=.78+.22*n.z;
  c+=mix(vec3(.18,.49,.51),vec3(.97,.42,.083),ruby)*f*.97;
  c+=vec3(.46,.85,1.)*pow(sat(dot(n,normalize(vec3(.95,.17,.13)))),9.)*.49;
  c+=GOLD*pow(sat(dot(ref,normalize(vec3(-.4,-.7,-.48)))),11.)*.66;
  float sky=smoothstep(.45,.59,ref.y+.12*ref.x);
  c+=vec3(.96,.83,.69)*sky*sat(ref.z+.5)*.31;
  c+=vec3(1.,.99,.91)*pow(sat(dot(ref,LIGHT)),12.)*.51;
  c+=vec3(1.,.98,.94)*pow(sat(dot(ref,LIGHT)),76.)*2.5;
  c+=vec3(.72,.93,1.)*smoothstep(.91,.98,dot(ref,normalize(vec3(.81,.43,.36))))*.71;
  c+=flare*GOLD*.66*sat(dot(n,vec3(p.xy,0.)));
  return c;
}
vec3 trace(vec3 ro,vec3 rd) {
  vec3 plane=ro-rd*ro.z/rd.z;
  float best=1000., key=-1., hit=0.;
  vec3 normal=vec3(0.);
  for (int i=0;i<8;i++) {
    float rad=sizeOf(i);
    if(rad<.0001) continue;
    float a=float(i)*STEP;
    float x=cos(phase-a);
    vec3 center=vec3(x*axis(a),rad);
    vec3 rel=center-ro;
    float b=dot(rel,rd);
    vec3 offset=b*rd-rel;
    float det=rad*rad-dot(offset,offset);
    if(det<0.) continue;
    float t=b-sqrt(det);
    if(t<best){
      best=t;key=float(i);
      normal=(offset-sqrt(det)*rd)/rad;
      hit=pulse(a+(x<0.?PI:0.));
    }
  }
  if(key>=0.)return enamel(normal,rd,ro+best*rd,key<.5?red:0.,hit);
  return dial(plane.xy,rd);
}
void main(){
  vec2 fragPos=gl_FragCoord.xy;
  vec2 uv=(fragPos-.5*resolution)/resolution.x;
  grain=hash21(floor(fragPos))-.5;
  float tilt=lens.y, h=4.6;
  vec3 back=vec3(0.,-sin(tilt),cos(tilt)), up=vec3(0.,cos(tilt),sin(tilt));
  vec3 ro=vec3(lens.zw,.06)+h*back;
  vec3 rd=normalize(-back*h+lens.x*(vec3(uv.x,0.,0.)+up*(uv.y-.203)));
  aa=lens.x/resolution.x*.85;
  vec3 c=trace(ro,rd);
  float vign=1.-.3*smoothstep(.42,.98,length(uv*vec2(1.12,1.)));
  c*=vign;
  c*=1.+accent*.012;
  // Retain specular rolloff and the warm colour of the pearl.
  c=pow(max(vec3(0),c*(1.19+c*.36)/(1.04+c*.74)),vec3(.485));
  frag=vec4(c+grain*.018,1.);
}`;
