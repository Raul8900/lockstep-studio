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

/* the conversation as it would look now: one message under another, older ones pushed up and out, and a battery that says what Portland did.
   msgs: [{ who: 0 Boston (left) | 1 Portland (right), say, t: when it lands, typing: when its dots start }]; cut: when the battery comes off */
function thread(ctx, t, msgs, o) {
  const k = win(t, o.in, o.out, 0.3, 0.25);
  if (k <= 0) return;
  const X0 = 70, X1 = 1010, top = 296, size = 54, lh = 66, padX = 36, padY = 24, gap = 22;
  ctx.save(); ctx.globalAlpha *= k;
  // who, and the battery
  _shadow(ctx, 0.7, () => fillRR(ctx, X0, top, X1 - X0, 112, 30, 'rgba(12,12,16,0.82)'), 22);
  text(ctx, 'Boston to Portland, Maine', X0 + 34, top + 50, { size: 42, weight: 800, family: F.disp, color: '#FFFFFF' });
  text(ctx, 'Their real words from 1859, shortened', X0 + 34, top + 90, { size: 29, weight: 600, family: F.ui, color: 'rgba(255,255,255,0.74)' });
  const e = E.out3(clamp((t - o.cut) / 0.45)), lv = 1 - e, bx = X1 - 34 - 74, by = top + 36, red = e > 0.5, col = red ? COL.alert : COL.ink, beat = red ? 1 + 0.10 * Math.max(0, Math.sin((t - o.cut) * 9)) * (1 - prog(t, o.cut + 0.9, o.cut + 1.3)) : 1;
  text(ctx, Math.round(lv * 100) + '%', bx - 18, by + 33, { size: 40, weight: 800, family: F.disp, color: col, align: 'right' });
  ctx.save(); ctx.translate(bx + 34, by + 19); ctx.scale(beat, beat); ctx.translate(-34, -19);
  ctx.strokeStyle = col; ctx.lineWidth = 4; ctx.beginPath(); ctx.roundRect(0, 0, 66, 38, 9); ctx.stroke();
  fillRR(ctx, 70, 12, 6, 14, 3, col); if (lv > 0.02) fillRR(ctx, 6, 6, 54 * lv, 26, 5, col); else fillRR(ctx, 6, 6, 7, 26, 3, col);
  ctx.restore();
  // the messages: laid out from the last one up
  const lines = (s) => { const L = ['']; for (const w of s.split(' ')) { const n = L[L.length - 1] ? L[L.length - 1] + ' ' + w : w; if (measure(ctx, n, size, 700, F.disp) > 640 && L[L.length - 1]) L.push(w); else L[L.length - 1] = n; } return L; };
  const B = msgs.map((m) => { const L = lines(m.say); return { ...m, L, h: L.length * lh + padY * 2 - 8, w: Math.max(...L.map((s) => measure(ctx, s, size, 700, F.disp))) + padX * 2 }; }), room = 470;
  let y = top + 112 + gap;
  const total = B.reduce((a, m) => a + (m.h + gap) * E.out3(clamp((t - (m.typing ?? m.t)) / 0.28)), 0), up = Math.max(0, total - room);
  ctx.beginPath(); ctx.rect(0, top + 112 + 8, W, 900); ctx.clip();
  for (const m of B) {
    const on = E.out3(clamp((t - (m.typing ?? m.t)) / 0.28)), y0 = y - up; y += (m.h + gap) * on;
    if (on <= 0) continue;
    const said = t >= m.t, pop = said ? 0.94 + 0.06 * E.out3(clamp((t - m.t) / 0.2)) : 1, w = said ? m.w : 150, h = said ? m.h : 92, x = m.who ? X1 - w : X0, ox = m.who ? X1 : X0;
    ctx.save(); ctx.globalAlpha *= on * clamp(1 - (top + 128 - y0) / 70);
    ctx.translate(ox, y0 + h); ctx.scale(pop, pop); ctx.translate(-ox, -y0 - h);
    _shadow(ctx, 0.55, () => fillRR(ctx, x, y0, w, h, 38, m.who ? COL.accent : COL.ink), 20);
    if (said) m.L.forEach((s, i) => text(ctx, s, x + padX, y0 + padY + 44 + i * lh, { size, weight: 700, family: F.disp, color: COL.onAccent }));
    else for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.arc(x + 45 + i * 30, y0 + 46 - 8 * Math.max(0, Math.sin(t * 9 - i * 0.9)), 9, 0, TAU); ctx.fillStyle = COL.onAccent; ctx.fill(); }
    ctx.restore();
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
