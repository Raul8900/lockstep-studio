'use strict';
/* TALK: Boston asks; Portland lifts the wire off the battery and sets it on the post to the ground; nothing, no music (held); the dead sounder wakes. */
(window.SCENE_DEFS = window.SCENE_DEFS || []).push(function () {
  const s = (x, n, e) => at('talk', x, n, e);
  const c = { in: s('next') - 0.10, bos: s('boston'), please: s('please'), battery: s('battery', 1, 't1'), port: s('battery', 1, 't1') + 0.16, will: s('will'), i: s('i'), so: s('so', 1, 't1'), ground: s('battery', 2, 't1') + 0.06, wire: s('wire'), dead: s('dead', 1, 't1'), wake: s('how') - 0.42,
    how: s('how'), writing: s('writing', 1, 't1'), reply: s('very') - 0.12, very: s('very'), much: s('much'), on: s('on', 1, 't1'), coast: s('for') - 0.10, two: s('two'), sky: s('sky'), out: at('now', 'which') - 0.08 };
  const boston = useCG('s12_boston'), port = useCG('s13_portland'), wake = useCG('s14_wakes'), reply = useCG('s14b_reply'), coast = useCG('s15_coast');
  const off = c.so + 0.05, first = c.wake + 0.10;
  sfx(c.in, 'air', 0.45, { dur: 1.4 }); clicks(morse('PO PO BN', c.bos - 0.3, 0.052), 0.28); clicks(morse('CUT OFF YOUR BATTERY', c.please - 0.10, 0.046), 0.20);
  sfx(c.port, 'air', 0.35, { dur: 1.2 }); sfx(c.will - 0.05, 'scrape', 0.6, { of: 'brass', dur: 0.28, pitch: 1.2 }); sfx(c.will + 0.23, 'ting', 0.4, { of: 'brass', pitch: 1.1 });
  sfx(c.ground, 'ting', 0.5, { of: 'brass', pitch: 0.9, x: 0.4 }); sfx(c.ground + 0.02, 'tap', 0.4, { of: 'wood', pitch: 1.3, x: 0.4 });
  hush(off + 0.1, first + 0.9, { out: 0.5 });
  clicks(morse('HOW DO YOU RECEIVE MY WRITING', first, 0.036), (t) => t < c.how - 0.05 ? 0.8 : t < c.writing ? 0.18 : 0.42);
  sfx(first - 0.05, 'hum', 0.7, { dur: c.reply - first, pitch: 1.0 }); sfx(first, 'swell', 0.6, { dur: 2.4 });
  clicks(morse('VERY WELL INDEED MUCH BETTER', c.reply + 0.1, 0.046), 0.22, { pitch: 0.82 });
  sfx(c.coast - 0.1, 'whoosh', 0.55); sfx(c.coast, 'swell', 0.9, { dur: 5.0 }); sfx(c.coast, 'air', 0.5, { dur: 3.0 }); sfx(c.coast + 0.2, 'hum', 0.35, { dur: c.out - c.coast - 0.2, pitch: 1.5 });
  const msgs = [{ who: 0, say: 'Please cut off your battery.', t: s('messages') - 0.06, at: [s('messages'), s('portland') - 0.05, c.please - 0.45, s('your'), s('battery')] }, { who: 1, say: 'I will do so.', t: c.i - 0.04, at: said(12) },
    { who: 0, say: 'How do you receive my writing?', t: c.how - 0.04, typing: c.wake + 0.12, at: said(14) }, { who: 1, say: 'Very well indeed.', t: c.very - 0.04, at: said(15) }, { who: 1, say: 'Much better than when the batteries were on.', t: c.much - 0.04, typing: c.much - 0.40, at: said(15).slice(3) }];
  hideCaptions(c.please, c.battery); hideCaptions(c.i, c.so); hideCaptions(c.how, c.writing); hideCaptions(c.very, c.on);
  for (const m of msgs) sfx(m.t, 'tap', 0.42, { of: 'wood', pitch: m.who ? 1.9 : 1.6, x: m.who ? 0.7 : 0.3 });
  addScene('talk', (ctx, t) => {
    const v = cg(ctx, t < c.port ? boston : t < c.wake ? port : t < c.reply ? wake : t < c.coast ? reply : coast, t);
    if (t < c.coast) thread(ctx, t, msgs, { in: c.in + 0.05, out: c.coast - 0.02, cut: c.will + 0.23 });
    if (t >= c.coast) {
      withAlpha(ctx, 1 - tw(t, c.out - 0.2, c.out - 0.02), () => nameTag(ctx, '“With the aid of the aurora alone”', 'Boston, that morning. The aurora is drawn in.', 70, 320, { p: prog(t, c.coast + 0.15, c.coast + 0.7), size: 44 }));
      const a = tw(t, c.coast + 0.4, c.coast + 0.8), b = v.at('boston'), p = v.at('portland');
      placeName(ctx, 'Boston', b[0] + 26, b[1] + 74, a, 'center'); placeName(ctx, 'Portland', p[0] + 30, p[1] - 44, a, 'center');
    }
  }, { at: c.in });
});
