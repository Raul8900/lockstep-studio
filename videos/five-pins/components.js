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
/* a verdict on a solid plate over a pin, with an arrow: dir -1 it points up, 1 down */
function verdict(ctx, str, x, y, k, col, dir) {
  if (k <= 0) return;
  const e = E.outBackSoft(clamp(k)), size = 86, tw0 = measure(ctx, str, size, 900, F.disp), w = tw0 + 150, h = 132;
  ctx.save(); ctx.globalAlpha *= clamp(k * 3); ctx.translate(clamp(x, 60 + w / 2, W - 60 - w / 2), y + (1 - clamp(k)) * 46 * dir); ctx.scale(0.8 + 0.2 * e, 0.8 + 0.2 * e);
  ctx.shadowColor = 'rgba(0,0,0,0.7)'; ctx.shadowBlur = 34; ctx.shadowOffsetY = 10;
  ctx.fillStyle = col; ctx.beginPath(); ctx.roundRect(-w / 2, -h / 2, w, h, 26); ctx.fill();
  ctx.shadowColor = 'transparent';
  ctx.strokeStyle = COL.onAccent; ctx.lineWidth = 14; ctx.lineCap = ctx.lineJoin = 'round';
  const ax = -w / 2 + 64, r = 30;
  ctx.beginPath(); ctx.moveTo(ax, -r * dir); ctx.lineTo(ax, r * dir); ctx.moveTo(ax - 24, (r - 24) * dir); ctx.lineTo(ax, r * dir); ctx.lineTo(ax + 24, (r - 24) * dir); ctx.stroke();
  text(ctx, str, ax + 50, size * 0.36, { size, weight: 900, family: F.disp, color: COL.onAccent, align: 'left' });
  ctx.restore();
}
/* a counted number landing over its pin */
function countDigit(ctx, n, x, y, t, t0) {
  const k = prog(t, t0 - 0.04, t0 + 0.22); if (k <= 0) return;
  const s = 1 + 0.9 * (1 - E.out3(k)), size = 190;
  ctx.save(); ctx.globalAlpha *= clamp(k * 2.5); ctx.translate(x, y); ctx.scale(s, s);
  ctx.font = fontCSS(900, size, F.disp); ctx.textAlign = 'center'; ctx.lineJoin = 'round';
  ctx.shadowColor = 'rgba(0,0,0,0.8)'; ctx.shadowBlur = 30; ctx.strokeStyle = COL.onAccent; ctx.lineWidth = 26; ctx.strokeText(String(n), 0, size * 0.35);
  ctx.shadowColor = 'transparent'; ctx.fillStyle = COL.accent; ctx.fillText(String(n), 0, size * 0.35);
  ctx.restore();
}

/* a line of light over a picture, with a white core */
function glowLine(ctx, x0, y0, x1, y1, col, w = 7) {
  ctx.save(); ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1);
  ctx.globalCompositeOperation = 'multiply'; ctx.strokeStyle = rgba(COL.onAccent, 0.75); ctx.lineWidth = w * 3.4; ctx.stroke();
  ctx.globalCompositeOperation = 'source-over'; ctx.shadowColor = col; ctx.shadowBlur = 28; ctx.strokeStyle = col; ctx.lineWidth = w * 1.6; ctx.stroke();
  ctx.shadowBlur = 0; ctx.strokeStyle = 'rgba(255,255,255,0.85)'; ctx.lineWidth = w * 0.5; ctx.stroke(); ctx.restore();
}
