'use strict';
/* What this video draws over its path-traced shots: few, thin, and always pinned to a 3D point. */

/* a level mark at a cut: a short bright bar growing out from the pin at (x, y) */
function cutMark(ctx, x, y, k, col, w = 74) {
  if (k <= 0) return;
  const e = E.outBackSoft(clamp(k));
  ctx.save(); ctx.lineCap = 'round'; ctx.globalAlpha *= clamp(k * 3);
  ctx.shadowColor = 'rgba(0,0,0,0.8)'; ctx.shadowBlur = 16; ctx.strokeStyle = col; ctx.lineWidth = 15;
  ctx.beginPath(); ctx.moveTo(x - w * e, y); ctx.lineTo(x + w * e, y); ctx.stroke();
  ctx.shadowColor = col; ctx.shadowBlur = 26; ctx.strokeStyle = '#FFFFFF'; ctx.lineWidth = 7; ctx.stroke();
  ctx.restore();
}
/* a word with an arrow beside a pin: dir -1 the arrow points up, 1 down */
function verdict(ctx, str, x, y, k, col, dir) {
  if (k <= 0) return;
  const e = E.outBackSoft(clamp(k)), a = clamp(k * 3), bob = (1 - clamp(k)) * 40 * dir;
  ctx.save(); ctx.globalAlpha *= a; ctx.translate(x, y + bob); ctx.scale(0.8 + 0.2 * e, 0.8 + 0.2 * e);
  ctx.shadowColor = 'rgba(0,0,0,0.85)'; ctx.shadowBlur = 22;
  text(ctx, str, 0, 0, { size: 74, weight: 900, family: F.disp, color: col, align: 'center' });
  ctx.strokeStyle = col; ctx.lineWidth = 11; ctx.lineCap = ctx.lineJoin = 'round';
  const y0 = dir < 0 ? -90 : 34, y1 = y0 + 62 * dir;
  ctx.beginPath(); ctx.moveTo(0, y0); ctx.lineTo(0, y1); ctx.moveTo(-24, y1 - 24 * dir); ctx.lineTo(0, y1); ctx.lineTo(24, y1 - 24 * dir); ctx.stroke();
  ctx.restore();
}
/* a counted number landing over its pin */
function countDigit(ctx, n, x, y, t, t0) {
  const k = prog(t, t0 - 0.04, t0 + 0.22); if (k <= 0) return;
  const s = 1 + 0.9 * (1 - E.out3(k));
  ctx.save(); ctx.globalAlpha *= clamp(k * 2.5); ctx.translate(x, y); ctx.scale(s, s);
  ctx.shadowColor = 'rgba(0,0,0,0.9)'; ctx.shadowBlur = 26;
  text(ctx, String(n), 0, 46, { size: 132, weight: 900, family: F.disp, color: COL.accent, align: 'center' });
  ctx.restore();
}
