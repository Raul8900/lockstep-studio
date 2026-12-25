'use strict';
/* TALK: Boston asks; Portland lifts the wire off the battery and it falls; nothing, no music (held); the dead sounder wakes. */
(window.SCENE_DEFS = window.SCENE_DEFS || []).push(function () {
  const s = (x, n, e) => at('talk', x, n, e);
  const c = { please: s('please'), will: s('will'), i: s('i'), so: s('so', 1, 't1'), battery: s('battery', 1, 't1'), port: s('battery', 1, 't1') + 0.22, line: s('line'), dead: s('dead', 1, 't1'), fall: s('dead') - 0.05, wake: s('working') - 0.42, we: s('we'), aurora: s('aurora'),
    alone: s('alone', 1, 't1'), how: s('how'), writing: s('writing', 1, 't1'), very: s('very'), indeed: s('indeed', 1, 't1'), reply: s('very') - 0.12, coast: s('much') - 0.10, much: s('much'), on: s('on', 1, 't1'), two: s('two'), talked: s('talked'), out: at('now', 'in') - 0.10 };
  const boston = useCG('s12_boston'), port = useCG('s13_portland'), wake = useCG('s14_wakes'), reply = useCG('s14b_reply'), coast = useCG('s15_coast');
  const off = c.so + 0.05, first = c.wake + 0.34;
  clicks(morse('CUT OFF YOUR BATTERY', c.please - 0.10, 0.046), 0.20);
  sfx(c.port, 'air', 0.35, { dur: 1.2 }); sfx(c.will - 0.05, 'scrape', 0.6, { of: 'brass', dur: 0.28, pitch: 1.2 }); sfx(c.will + 0.23, 'ting', 0.4, { of: 'brass', pitch: 1.1 });
  sfx(c.fall + 0.42, 'tap', 0.7, { of: 'wood', pitch: 1.2 }); sfx(c.fall + 0.43, 'ting', 0.25, { of: 'brass', pitch: 1.4 }); sfx(c.fall + 0.60, 'tap', 0.3, { of: 'wood', pitch: 1.35 });
  hush(off + 0.1, first + 1.1, { out: 0.5 });
  const told = (t) => t < c.we - 0.05 ? 0.75 : t < c.alone || (t > c.how - 0.05 && t < c.writing) ? 0.17 : 0.42;
  clicks(morse('WE ARE WORKING WITH THE AURORA ALONE HOW DO YOU RECEIVE', first, 0.036), told);
  sfx(first - 0.05, 'hum', 0.65, { dur: c.reply - first, pitch: 1.0 }); sfx(c.aurora - 0.1, 'swell', 0.7, { dur: 3.2 }); sfx(c.aurora - 0.1, 'rush', 0.35, { dur: 2.0 });
  clicks(morse('VERY WELL INDEED', c.reply + 0.1, 0.046), 0.22, { pitch: 0.82 });
  sfx(c.coast - 0.1, 'whoosh', 0.55); sfx(c.coast, 'swell', 0.9, { dur: 6.5 }); sfx(c.coast, 'air', 0.5, { dur: 3.0 }); sfx(c.coast + 0.2, 'hum', 0.35, { dur: 5.0, pitch: 1.5 });
  sfx(c.two, 'ting', 0.3, { of: 'glass', pitch: 0.55 }); sfx(c.talked, 'ting', 0.25, { of: 'glass', pitch: 0.7, x: 0.7 });
  addScene('talk', (ctx, t) => {
    const v = cg(ctx, t < c.port ? boston : t < c.wake ? port : t < c.reply ? wake : t < c.coast ? reply : coast, t);
    onTheWire(ctx, 'BOSTON', t, c.please, c.battery); onTheWire(ctx, 'PORTLAND', t, c.i, c.so);
    onTheWire(ctx, 'FROM BOSTON', t, c.we, c.writing); onTheWire(ctx, 'FROM PORTLAND', t, c.very, c.on);
    if (t >= c.port && t < c.wake) withAlpha(ctx, 1 - tw(t, c.line - 0.2, c.line + 0.15), () => nameTag(ctx, 'Portland, Maine', 'the other end of the wire', 70, 320, { p: prog(t, c.port + 0.1, c.port + 0.6), size: 54 }));
    if (t >= c.coast) {
      const a = tw(t, c.coast + 0.5, c.coast + 0.9), b = v.at('boston'), p = v.at('portland');
      placeName(ctx, 'Boston', b[0] - 36, b[1] + 16, a, 'right'); placeName(ctx, 'Portland', p[0] + 30, p[1] - 44, a, 'center');
    }
  }, { at: c.please - 0.10 });
});
