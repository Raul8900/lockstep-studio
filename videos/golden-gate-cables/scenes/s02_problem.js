'use strict';
/* PROBLEM — the finished cable is too heavy to lift. Shot 1: on a barge by the south tower, the cut end of a length of
   finished cable, 0.92 m of bright wire ends, a worker beside it for scale; a dimension bar "3 FT" on "three feet".
   Shot 2 (on "far"): the camera cranes up off the barge and tilts to the empty span between the towers, where the
   cable has to go. */
(window.SCENE_DEFS = window.SCENE_DEFS || []).push(function () {
  const c = { t0: beatOf('problem').t0 - 0.5, three: at('problem', 'three'), thick: at('problem', 'thick', 1, 't1'), far: at('problem', 'far'),
    heavy: at('problem', 'heavy'), end: beatOf('wire').t0 - 0.5 };
  const world = ggMainWorld();
  const B = GG_BARGE, zEnd = B.cz - B.len / 2;
  sfx(c.three - 0.05, 'pop', 0.5);
  sfx(c.far - 0.3, 'riser', 0.45);

  /* the worker beside the cut end: he stands easy while the size lands, then on "far" squats, gets his hands under
     the cable and heaves (a motion-captured bend-and-lift), and it does not move */
  const lift = c.thick - 0.1;
  const worker = (t) => ({ fig: ggFig('gus'), at: [B.cx + 1.05, zEnd + 0.35], y: B.deck + 0.12, face: -1.75, t, still: false,
    act: rigActMix({ clip: 'Idle_Loop', time: t + 0.7 }, { clip: 'cmu_bend_lift', time: t - lift + 0.85, pin: 1 }, t, lift, 0.5) });

  /* one camera through the beat: a slow push on the cut end, then the crane up to the span */
  const P0 = { from: [B.cx + 0.8, 3.3, zEnd - 5.9], to: [B.cx + 0.72, 2.25, zEnd], fov: 44 };
  const P1 = { from: [B.cx + 0.74, 3.15, zEnd - 5.0], to: [B.cx + 0.7, 2.25, zEnd], fov: 44 };
  const P2 = { from: [B.cx - 28, 40, zEnd - 40], to: [120, 172, -10], fov: 50 };
  const cam = (t) => camPath(t, [[c.t0, P0], [c.heavy + 0.15, P1], [c.end + 0.5, P2]], { ease: E.ioSine });

  addScene('problem', function (ctx, t) {
    const v = view3d(ctx, world, t, cam, { motion: 'slow' });
    if (!v) return;
    const fig = ggFig('gus');
    if (fig && t < c.end) {
      /* the worker stands on the deck; the camera lowered by the deck's height puts his feet on it */
      ggStage(ctx, v, [worker(t)], { lookY: 1.2, light: [0.7, -0.6] });
    }
    /* the dimension bar beside the cut end: up the left of the cable, on "three feet" */
    const k = tw(t, c.three - 0.15, c.three + 0.45, E.out3) * (1 - tw(t, c.thick + 0.25, c.thick + 0.6));
    if (k > 0) {
      const xb = B.cx + 0.64, a = v.project([xb, B.cy - 0.46, zEnd]), b = v.project([xb, B.cy + 0.46, zEnd]);
      const e0 = v.project([B.cx, B.cy - 0.46, zEnd]), e1 = v.project([B.cx, B.cy + 0.46, zEnd]);
      const mid = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], h = (a[1] - b[1]) / 2 * k;
      ctx.save(); ctx.globalAlpha = Math.min(1, k * 1.5); ctx.strokeStyle = COL.accent; ctx.lineWidth = 6; ctx.lineCap = 'round';
      ctx.shadowColor = 'rgba(0,0,0,0.6)'; ctx.shadowBlur = 10;
      ctx.beginPath(); ctx.moveTo(mid[0], mid[1] - h); ctx.lineTo(mid[0], mid[1] + h); ctx.stroke();
      for (const [p, q, s] of [[b, e1, -1], [a, e0, 1]]) {
        const y = mid[1] + s * h;
        ctx.beginPath(); ctx.moveTo(mid[0] - 22, y); ctx.lineTo(mid[0] + 22, y); ctx.stroke();
        ctx.globalAlpha = 0.5 * k; ctx.lineWidth = 3; ctx.setLineDash([8, 10]);
        ctx.beginPath(); ctx.moveTo(mid[0] + 22, y); ctx.lineTo(lerp(mid[0], q[0], k), y); ctx.stroke(); ctx.setLineDash([]);
        ctx.globalAlpha = Math.min(1, k * 1.5); ctx.lineWidth = 6; void p;
      }
      ctx.restore();
      pointer(ctx, mid[0], mid[1] - h, mid[0] + 60, mid[1] - h - 260, '3 FT', { p: k, color: COL.accent, size: 84, t });
    }
  });
});
