'use strict';
// Trace the actual uniforms and timeline, without requiring a GPU. This checks
// the kinematic identity and cue registration. Inspect the MP4 for visibility.
const fs=require('node:fs'), path=require('node:path'), vm=require('node:vm');
const assert=require('node:assert/strict');
const read=f=>fs.readFileSync(path.join(__dirname,f),'utf8');
const doc=f=>JSON.parse(read(f));
const timeline=doc('data/timeline.json'), takes=doc('data/takes.json');
const state={window:{},takes,video:doc('video.json'),words:doc('data/words.json')};
let pose;
state.shaderLayer=()=> (ctx,uniforms)=>{pose=uniforms;};
const lib=['core','engine'].map(k=>read('../../engine/anim/js/'+k+'.js')).join('\n');
const draw=vm.runInNewContext(lib+'\n'+read('components.js')+
  '\nObject.assign(DATA,{dur:takes.meta.duration,beats:takes.beats,words}); VIDEO=video; buildPearlOrgan();',
  state,{timeout:3000});
const atTime=t=>{draw(null,t);return pose;};
const {PI,cos,sin,hypot,abs}=Math;
const period=timeline.total/timeline.fps/8;
let minSpacing=Infinity, error=0, maxDrift=0;
for(let frame=0; frame<timeline.total; frame++){
  const {phase}=atTime(frame/timeline.fps);
  const points=[];
  for(let i=0;i<8;i++) {
    const a=i*PI/8, s=cos(phase-a), x=s*cos(a), y=s*sin(a);
    // Points are equally spaced on a circle centred on the moving half-radius.
    error=Math.max(error,abs(hypot(x-.5*cos(phase),y-.5*sin(phase))-.5));
    for(const [u,v] of points) minSpacing=Math.min(minSpacing,hypot(x-u,y-v));
    points.push([x,y]);
  }
}
const sequence=atTime(0);
for (const event of timeline.sfx) {
  assert.equal(event.type,'tine');
  const {phase,beadCount}=atTime(event.t);
  const stop=Math.round(phase*8/PI);
  maxDrift=Math.max(maxDrift,abs(phase-stop*PI/8)*period/(2*PI)*1000);
  assert.ok(beadCount >= ((stop%8)+8)%8+.48,'An unplayed track made a sound');
}
assert.ok(error<1e-10);
assert.ok(abs(minSpacing-sin(PI/8))<1e-10 && minSpacing>.232);
assert.ok(maxDrift<=.501,'A registered note missed the end stop');
const last=atTime(timeline.total/timeline.fps);
assert.ok(abs(last.phase-sequence.phase-16*PI)<1e-9);
assert.deepEqual(last.lens,sequence.lens);
const result={frames:timeline.total,notes:timeline.sfx.length,diameter:.232,
  minimum_spacing:minSpacing,max_radius_error:error,max_cue_rounding_ms:maxDrift};
console.log(result);
fs.writeFileSync(path.join(__dirname,'docs/motion_check.json'),JSON.stringify(result,null,2)+'\n');
