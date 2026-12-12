'use strict';
// Exercise the actual scene library with a minimal recording context. No browser
// is required here. The end-to-end selftest covers Chromium, fonts and encoding.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');

function checkLibrary() {
  const drawn = [];
  const ctx = new Proxy({
    globalAlpha: 1,
    measureText: s => ({ width: String(s).length * 22 }),
    fillText: (s) => drawn.push(String(s))
  }, { get: (obj,k) => k in obj ? obj[k] : () => {} });
  mctx = ctx;
  applyStyle({inks:{wetSand:'#D58A50'}});
  assert.equal(STYLE.inks.wetSand, '#D58A50');
  applyStyle({});
  assert.equal(STYLE.inks.wetSand, undefined);
  initCaptionStyle();
  DATA.dur = 4;
  DATA.beats = [{id:'one', t0:.1}, {id:'two', t0:1.5}, {id:'three', t0:2.7}];
  assert.equal(sceneStart('one'), 0);
  assert.equal(sceneStart('two'), 1);
  VIDEO.lead = .12;
  VIDEO.chapters = [{id:'three',lead:-.2}];
  assert.equal(sceneStart('two'), 1.38);
  assert.equal(sceneStart('three'), 2.9);
  assert.throws(() => sceneStart('missing'), /unknown beat/);
  VIDEO.chapters[0].lead = '100ms';
  assert.throws(() => sceneStart('three'), /seconds/);
  VIDEO.chapters[0].lead = 0;
  for (const id of ['one','two','three']) addScene(id, () => {});
  finalizeScenes();
  assert.equal(SCENES[1].t1, 2.7);
  assert.equal(SCENES[2].t1, 4);
  VIDEO.chapters[0].lead = 2;
  assert.throws(() => finalizeScenes(), /inverted cut/);
  VIDEO.chapters[0].lead = 0;
  finalizeScenes();
  reviewAt(1.8,'proof');
  assert.throws(() => reviewAt(NaN,'bad'));
  assert.throws(() => reviewAt(DATA.dur,'after'));
  assert.throws(() => reviewAt(1.9,'  '));
  assert.equal(REVIEW.length, 1);

  const word = (w,t0,t1,beat,take) => ({w,t0,t1,beat,take});
  const words = [
    word('Here',.1,.52,'one',0), word('it',.52,.66,'one',0),
    word('is.',.66,1.2,'one',0), word('In',1.50,1.75,'two',1),
    word('nineteen',1.75,2.1,'two',1), word('ninety-nine,',2.1,2.43,'two',1),
    word('go.',2.7,3.0,'three',2)
  ];
  VIDEO.numerals = {'nineteen ninety-nine': '1999'};
  const phrases = ['Here', 'it is.', 'In nineteen ninety-nine,', 'go.'];
  CAPS = buildCaptions(words,phrases);
  assert.equal(CAPS[1].show1, 1.38);             // padding stops at the cut
  assert.equal(CAPS[3].show0, 2.7);              // no stray caption in the previous scene
  assert.equal(CAPS[2].text, 'In 1999,');
  assert.equal(CAPS[2].lines[0][1].t0, 1.75);
  assert.equal(CAPS[2].lines[0][1].t1, 2.43);
  assert.equal(words[4].w, 'nineteen');           // original spoken cue is intact
  assert.equal(CAPS[0].show1, CAPS[1].show0);
  drawCaptions(ctx, CAPS[1].show0);
  assert.ok(drawn.includes('it'));
  drawn.length = 0;
  window.CLEAN_PICTURE = true;
  drawCaptions(ctx, .8);
  assert.deepEqual(drawn, []);
  window.CLEAN_PICTURE = false;
  assert.throws(() => buildCaptions(words,['Wrong']), /mismatch/);
  assert.throws(() => buildCaptions(words,['Here']), /cover/);

  bigNumber(ctx, 3.8, 200, 200, {p:.23, decimals:1, suffix:' cm'});
  assert.ok(drawn.includes('3.8 cm'), drawn.join(','));
  drawn.length=0;
  bigNumber(ctx, 1000, 200, 200, {p:.23, count:true, sep:false});
  assert.ok(Number(drawn[0]) > 0 && Number(drawn[0]) < 1000);
  drawn.length=0;
  ringGauge(ctx, 300, 300, 125, .57);
  assert.deepEqual(drawn, []);
  ringGauge(ctx, 300, 300, 125, .57, {percent:true, p:.28});
  assert.ok(drawn.includes('57%'), drawn.join(','));
}

const files = ['core','engine','kit','overlays','procedural'];
const source = files.map(f => fs.readFileSync('engine/anim/js/'+f+'.js','utf8')).join('\n');
vm.runInNewContext(source + '\n(' + checkLibrary.toString() + ')()', {assert,window:{},console}, {timeout:5000});
