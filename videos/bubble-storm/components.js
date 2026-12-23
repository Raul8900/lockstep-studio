'use strict';
/* What this video draws over its path-traced shots: very little. A thickness, pinned to the band of colour it belongs to. */

/* a small ring on the film at (x, y), a hairline up to (tx, ty), and the number standing over the end of it, under the colour's name */
function thickness(ctx, x, y, num, k, tx, ty, name) {
  if (k <= 0) return;
  const e = E.out3(clamp(k / 0.6)), n = clamp((k - 0.25) / 0.5), dx = tx - x, dy = ty - y, L = Math.hypot(dx, dy), ux = dx / L, uy = dy / L;
  ctx.save(); ctx.globalAlpha *= clamp(k * 3); ctx.lineCap = 'round';
  ctx.shadowColor = 'rgba(0,0,0,0.65)'; ctx.shadowBlur = 14; ctx.strokeStyle = '#FFFFFF';
  ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(x, y, 20 + 16 * (1 - e), 0, TAU); ctx.stroke();
  ctx.lineWidth = 3.5; ctx.beginPath(); ctx.moveTo(x + ux * 24, y + uy * 24); ctx.lineTo(x + ux * (24 + (L - 24) * e), y + uy * (24 + (L - 24) * e)); ctx.stroke();
  ctx.globalAlpha *= n; ctx.shadowBlur = 22;
  const w1 = measure(ctx, num, 96, 800, F.disp), w2 = measure(ctx, 'nm', 46, 600, F.ui), x0 = tx - (w1 + 12 + w2) / 2;
  text(ctx, num, x0, ty - 24, { size: 96, weight: 800, family: F.disp, color: '#FFFFFF' });
  text(ctx, 'nm', x0 + w1 + 12, ty - 24, { size: 46, weight: 600, family: F.ui, color: 'rgba(255,255,255,0.86)' });
  if (name) text(ctx, name, tx, ty - 122, { size: 54, weight: 700, family: F.disp, color: '#FFFFFF', align: 'center' });
  ctx.restore();
}
/* a quiet line of small print, centred */
function smallPrint(ctx, str, y, a) {
  if (a <= 0) return;
  ctx.save(); ctx.globalAlpha *= a; ctx.shadowColor = 'rgba(0,0,0,0.8)'; ctx.shadowBlur = 20;
  text(ctx, str, CX, y, { size: 48, weight: 600, family: F.ui, color: '#FFFFFF', align: 'center' }); ctx.restore();
}
