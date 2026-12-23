'use strict';
/* What this video draws over its path-traced shots: very little. A thickness, pinned to the band of colour it belongs to. */

/* a small ring on the film at (x, y), a hairline out to the side, and the number standing on it */
function thickness(ctx, x, y, num, unit, k, o = {}) {
  if (k <= 0) return;
  const side = o.side || 1, e = E.out3(clamp(k / 0.6)), n = clamp((k - 0.25) / 0.5), tx = o.tx == null ? x + side * 210 : o.tx, ty = y - (o.up || 120);
  ctx.save(); ctx.globalAlpha *= clamp(k * 3); ctx.lineCap = 'round';
  ctx.shadowColor = 'rgba(0,0,0,0.65)'; ctx.shadowBlur = 14;
  ctx.strokeStyle = '#FFFFFF'; ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(x, y, 20 + 16 * (1 - e), 0, TAU); ctx.stroke();
  const dx = tx - x, dy = ty - y, L = Math.hypot(dx, dy), ux = dx / L, uy = dy / L;
  ctx.lineWidth = 3.5; ctx.beginPath(); ctx.moveTo(x + ux * 24, y + uy * 24); ctx.lineTo(x + ux * (24 + (L - 24) * e), y + uy * (24 + (L - 24) * e)); ctx.stroke();
  ctx.globalAlpha *= n; ctx.shadowBlur = 22;
  const al = side > 0 ? 'left' : 'right', px = tx + side * 14, w = measure(ctx, num, 96, 800, F.disp);
  text(ctx, num, px, ty + 24, { size: 96, weight: 800, family: F.disp, color: '#FFFFFF', align: al });
  text(ctx, unit, px + side * (side > 0 ? w + 14 : w + 14), ty + 24, { size: 44, weight: 600, family: F.ui, color: 'rgba(255,255,255,0.86)', align: al });
  ctx.restore();
}
/* a quiet line of small print, centred */
function smallPrint(ctx, str, y, a) {
  if (a <= 0) return;
  ctx.save(); ctx.globalAlpha *= a; ctx.shadowColor = 'rgba(0,0,0,0.7)'; ctx.shadowBlur = 16;
  text(ctx, str, CX, y, { size: 38, weight: 600, family: F.ui, color: 'rgba(255,255,255,0.82)', align: 'center' }); ctx.restore();
}
