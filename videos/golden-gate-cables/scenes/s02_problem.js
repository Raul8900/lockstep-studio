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

  /* the worker beside the cut end: he stands easy, looking the cable over while the size lands, then on "far" sets his feet, lays both hands
     flat on the cable's side and shoves with his whole weight, and it does not move. The body is captured (a man
     pushing a heavy object, slowed: the lean, the bent knees, the strain); the arms are keyed so his palms land on
     the cable's surface and stay there, not in the air or through it. */
  const push = c.far - 0.35;
  const O = (a, e, f) => ({ a, e, f, hand: 'open' }), Rr = { a: 6, e: 14 };
  const armK = (d) => [[push - 0.3, Rr], [push + 0.12, O(80, 60, 80)], [push + 0.42 + d, O(118, 8, 88)], [push + 3, O(118, 8, 88)]];
  const kl = armK(0), kr = armK(0.05);
  const worker = (t) => {
    const l = rigArmKeys(kl, t), r = rigArmKeys(kr, t);
    /* where he looks: at the cable, sizing it up, while its thickness is given (not at the camera); then down at his
       hands as he leans in. A fast tremble in the arms read as a machine, not effort, so there is none */
    const hk = tw(t, push - 0.25, push + 0.3, E.ioSine), look = tw(t, 0.15, 0.9, E.ioSine);
    const head = { turn: lerp(0, 24, look) * (1 - hk) + 14 * hk, pitch: lerp(0, 4, look) * (1 - hk) + 10 * hk };
    /* the palms are put on the cable (IK on the wrists): the near upper side, 40 degrees up the curve, the wrist a
       palm's depth off the surface, shoulder width apart; they settle there as the shove starts and hold */
    const wz = zEnd + 0.35, a = 40 * Math.PI / 180, rr = 0.46 + 0.07, hx = B.cx + rr * Math.cos(a), hy = B.cy + rr * Math.sin(a);
    const w = tw(t, push + 0.12, push + 0.42, E.ioSine);
    const reach = w > 0 ? { l: { to: [hx, hy - 0.02, wz + 0.16], w }, r: { to: [hx, hy + 0.02, wz - 0.17], w } } : null;
    return { fig: ggFig('gus'), at: [B.cx + 0.85, wz], y: B.deck + 0.12, face: -1.65, t, still: false,
      act: (() => { const k = 0.55 * tw(t, push - 0.2, push + 0.35, E.ioSine);          // the push only part way in: a lean, not the actor's full dive
        return [{ clip: 'Idle_Loop', time: t + 0.7, w: 1 - k, arms: k > 0 ? 'pose' : undefined }, { clip: 'cmu_push_heavy', time: 1.7 + Math.max(0, t - push) * 0.55, pin: 1, arms: 'pose', w: k }]; })(),
      /* the feet stay where the braced push puts them, from the first frame: blending idle into the push would skate them */
      pose: { arms: { l, r }, reach, head, face: { smile: -0.4 * tw(t, push + 0.2, push + 0.6) },
        plant: { stance: [{ clip: 'Idle_Loop', time: 0, w: 0.45 }, { clip: 'cmu_push_heavy', time: 1.7, pin: 1, w: 0.55 }] } } };
  };

  /* one camera through the beat: a slow push on the cut end, then the crane up to the span */
  const P0 = { from: [B.cx + 0.8, 3.3, zEnd - 5.9], to: [B.cx + 0.72, 2.25, zEnd], fov: 44 };
  const P1 = { from: [B.cx + 0.74, 3.15, zEnd - 5.0], to: [B.cx + 0.7, 2.25, zEnd], fov: 44 };
  const P2 = { from: [B.cx - 28, 40, zEnd - 40], to: [120, 172, -10], fov: 50 };
  const cam = (t) => camPath(t, [[c.t0, P0], [c.heavy + 0.15, P1], [c.end + 0.5, P2]], { ease: E.ioSine });

  addScene('problem', function (ctx, t) {
    const v = view3d(ctx, world, t, cam, { motion: 'slow' });
    if (!v) return;
    const fig = ggFig('gus');
    /* he goes with the cut end: once the crane swings the end out of the frame he leaves too, so he never stands
       on empty water at the frame's edge */
    const ce = v.project([B.cx, B.cy, zEnd]), W = ctx.canvas.width;
    const endInView = ce && isFinite(ce[0]) && ce[0] > -0.1 * W && ce[0] < 0.95 * W && ce[2];
    if (fig && t < c.end && endInView) {
      /* the worker stands on the deck; the camera lowered by the deck's height puts his feet on it */
      ggStage(ctx, v, [worker(t)], { lookY: 1.2, light: [0.7, -0.6] });
    }
    /* the dimension bar across the cut end, bottom to top, on "three feet" */
    const k = tw(t, c.three - 0.15, c.three + 0.45, E.out3) * (1 - tw(t, c.heavy, c.heavy + 0.35));
    if (k > 0) {
      const xb = B.cx,                     // straight across the cut face: the diameter itself, clear of the worker's push
      a = v.project([xb, B.cy - 0.46, zEnd - 0.02]), b = v.project([xb, B.cy + 0.46, zEnd - 0.02]);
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
      pointer(ctx, mid[0], mid[1] - h, mid[0] - 40, mid[1] - h - 230, '3 FT', { p: k, color: COL.accent, size: 84, t });
    }
  });
});
