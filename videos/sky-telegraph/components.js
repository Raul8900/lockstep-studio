'use strict';
/* What this video writes over its pictures: who is speaking down the wire, and a clock that counts the storm in. */

/* the name of the operator whose words are heard, over the captions, between two short wires; the current runs in them */
function onTheWire(ctx, name, t, a, b) {
  const k = win(t, a - 0.12, b + 0.12, 0.16, 0.2);
  if (k <= 0) return;
  const y = 1296, size = 46, ls = 9;
  ctx.save(); ctx.globalAlpha *= k; ctx.shadowColor = 'rgba(0,0,0,0.75)'; ctx.shadowBlur = 18;
  const w = measure(ctx, name, size, 800, F.disp) + ls * name.length, L = 92 * E.out3(clamp((t - a + 0.12) / 0.4));
  text(ctx, name, CX + ls / 2, y, { size, weight: 800, family: F.disp, color: COL.accent, align: 'center', ls });
  ctx.strokeStyle = COL.accent; ctx.lineWidth = 4; ctx.lineCap = 'round';
  for (const s of [-1, 1]) {
    const x0 = CX + s * (w / 2 + 26);
    ctx.globalAlpha = k * 0.45; ctx.beginPath(); ctx.moveTo(x0, y - 16); ctx.lineTo(x0 + s * L, y - 16); ctx.stroke();
    const u = (t * 1.7 + (s > 0 ? 0 : 0.5)) % 1, x1 = x0 + s * L * u;
    ctx.globalAlpha = k * Math.sin(Math.PI * u); ctx.beginPath(); ctx.arc(x1, y - 16, 6, 0, TAU); ctx.fillStyle = COL.ink; ctx.fill();
  }
  ctx.restore();
}

/* the hours it has left to fall: a figure that runs down as the cloud comes */
function hoursLeft(ctx, h, y, a) {
  if (a <= 0) return;
  ctx.save(); ctx.globalAlpha *= a; ctx.shadowColor = 'rgba(0,0,0,0.7)'; ctx.shadowBlur = 26;
  const n = Math.max(1, Math.ceil(h - 0.001)), w1 = measure(ctx, '18', 210, 800, F.disp), word = n === 1 ? 'hour' : 'hours', w2 = measure(ctx, 'hours', 80, 700, F.disp), x0 = CX - (w1 + 22 + w2) / 2;
  text(ctx, 'reaches Earth in', CX, y - 190, { size: 52, weight: 700, family: F.disp, color: COL.ink, align: 'center' });
  text(ctx, String(n), x0 + w1, y, { size: 210, weight: 800, family: F.disp, color: n <= 3 ? COL.alert : COL.ink, align: 'right' });
  text(ctx, word, x0 + w1 + 22, y, { size: 80, weight: 700, family: F.disp, color: COL.accent });
  ctx.restore();
}

/* a place on the Earth: its name beside its light */
function placeName(ctx, name, x, y, a, align, size = 58) {
  if (a <= 0) return;
  ctx.save(); ctx.globalAlpha *= a; ctx.shadowColor = 'rgba(0,0,0,0.9)'; ctx.shadowBlur = 22;
  text(ctx, name, x, y, { size, weight: 800, family: F.disp, color: COL.ink, align }); ctx.restore();
}

/* the operators' key: when it is down for these words, exactly as the shots move it (cg/_telegraph.py, morse()). American Morse, the code
   of 1859: a dash is two dots long, L one long stroke (=), and C, O, R, Y and Z have a space inside them */
const MORSE = { A: '.-', B: '-...', C: '.. .', D: '-..', E: '.', F: '.-.', G: '--.', H: '....', I: '..', J: '-.-.', K: '-.-', L: '=', M: '--', N: '-.', O: '. .', P: '.....', Q: '..-.', R: '. ..',
  S: '...', T: '-', U: '..-', V: '...-', W: '.--', X: '.-..', Y: '.. ..', Z: '... .' };
function morse(words, t0, unit) {
  const out = []; let t = t0;
  for (const ch of words) {
    if (ch === ' ') { t += 3 * unit; continue; }
    for (const d of MORSE[ch]) {
      if (d === ' ') { t += unit; continue; }
      const n = d === '.' ? 1 : d === '-' ? 2 : 4.5; out.push([t, t + n * unit]); t += (n + 1) * unit;
    }
    t += 2 * unit;
  }
  return out;
}
/* the sound of it: the lever down, and softer, up. gain(t) lets it duck under the voice */
function clicks(marks, gain, o = {}) {
  for (const [a, b] of marks) {
    const g = typeof gain === 'function' ? gain(a) : gain;
    if (g > 0) { sfx(a, 'click', g, { of: 'brass', pitch: 0.74, x: 0.5, ...o }); sfx(b, 'click', g * 0.5, { of: 'steel', pitch: 1.05, x: 0.52, ...o }); }
  }
}
