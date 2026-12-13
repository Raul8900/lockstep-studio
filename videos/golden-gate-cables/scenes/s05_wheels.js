'use strict';
/* WHEELS — the whole span from high behind the San Francisco anchorage, the two footwalks running away up the frame.
   On "two wheels" a wheel leaves each anchorage on each footwalk (gold from San Francisco, blue from Marin), each
   trailing several bright wires; they meet and pass at mid-span. The camera cranes up and back so the whole span reads.
   "1,000 miles" stands in the sky on "thousand".

   This file also builds the late bridge world (key 'late') that the payoff and loop beats reuse: its wheels(t) and
   cable(t) switch on the clock (two pairs of meeting wheels here; the flagged wheel on its last trip in the loop). */
const GG_LATE = {};
(window.SCENE_DEFS = window.SCENE_DEFS || []).push(function () {
  const c = {
    t0: beatOf('wheels').t0 - 0.5, two: at('wheels', 'two'), once: at('wheels', 'once'), several: at('wheels', 'several'), shift: at('wheels', 'shift'),
    thousand: at('wheels', 'thousand'), wire: at('wheels', 'wire'), end: beatOf('strands').t0 - 0.5,
    loop0: beatOf('loop').t0 - 0.5,
  };
  /* the run: leave the anchorages just after "two wheels", meet at mid-span on "shift", carry on past it */
  const go = c.two - 0.1, meet = c.shift + 0.1, speed = GG.END / (meet - go);
  const runX = (t, dir) => -dir * GG.END + dir * speed * Math.max(0, t - go) * smooth(clamp((t - go) / 0.6));
  /* the loop's flagged wheel rolls in at the hook's pace and stops where the hook's starts (GG_MAIN().hookX(0)) */
  GG_LATE.loopWheelX = (t) => { const x1 = GG_MAIN().hookX(0); return ggWheelX(t, x1 - 5.8, x1, c.loop0, DATA.dur); };
  /* the same golden look as the hook's world (ggMainWorld: keep these in step with it, so the loop's last frame is the
     hook's first) */
  GG_LATE.world = ggWorld({
    key: 'late', barge: true, golden: true, people: ['walt', 'gus', 'frank'],
    sun: [0.72, 0.13, -0.68],
    atmosphere: { zenith: [0.1, 0.15, 0.3], horizon: [1.45, 0.88, 0.46], sunColor: [13, 6.8, 2.7], clouds: 0.55, cloudScale: 1000 },
    wheels: (t) => {
      if (t < beatOf('payoff').t0 - 0.5) return [
        { x: runX(t, 1), side: -1, dir: 1 }, { x: runX(t, -1), side: -1, dir: -1 },
        { x: runX(t, 1), side: 1, dir: 1 }, { x: runX(t, -1), side: 1, dir: -1 },
      ];
      if (t < c.loop0) return [];
      return [{ x: GG_LATE.loopWheelX(t), side: -1, dir: 1, flags: true }];
    },
    cable: (t) => (t < beatOf('payoff').t0 - 0.5 ? 0.55 : 1),
  });
  const world = GG_LATE.world;
  sfx(go, 'whoosh', 0.5);
  sfx(meet - 0.15, 'swell', 0.35);
  sfx(c.thousand, 'impact', 0.7);
  /* a crane up and back over the San Francisco anchorage: the span recedes up the frame */
  const cam = (t) => {
    const k = tw(t, c.t0, c.end, E.ioSine);
    return { from: [lerp(-1060, -1045, k), lerp(270, 310, k), lerp(-95, -88, k)], to: [lerp(160, 200, k), lerp(40, 25, k), lerp(0, -8, k)], fov: 48 };
  };
  /* the wires a wheel trails: drawn over the 3D frame along the footwalk (they are under a pixel wide at this range),
     several parallel lines in the wheel's colour with a glow, and a bright head where the wheel is */
  const wireY = (x) => ggCableY(x) - GG.FLOOR + 0.55 + 2 * 0.46 + 0.04;
  const drawRun = (ctx, v, x0, x1, side, col, a) => {
    const n = Math.max(2, Math.ceil(Math.abs(x1 - x0) / 15)), pts = [];
    for (let i = 0; i <= n; i++) { const x = lerp(x0, x1, i / n), q = v.project([x, wireY(x), side * GG.CZ]); if (q[2]) pts.push(q); }
    if (pts.length < 2) return null;
    ctx.save(); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    const path = (off) => {
      ctx.beginPath();
      for (let i = 0; i < pts.length; i++) {
        const p = pts[i], q = pts[Math.min(pts.length - 1, i + 1)], r = pts[Math.max(0, i - 1)];
        let nx = -(q[1] - r[1]), ny = q[0] - r[0]; const l = Math.hypot(nx, ny) || 1; nx /= l; ny /= l;
        const X = p[0] + nx * off, Y = p[1] + ny * off;
        i ? ctx.lineTo(X, Y) : ctx.moveTo(X, Y);
      }
      ctx.stroke();
    };
    ctx.globalCompositeOperation = 'lighter'; ctx.strokeStyle = rgba(col, 0.13 * a); ctx.lineWidth = 16; path(0);
    ctx.globalCompositeOperation = 'source-over';
    for (const off of [-4.2, -1.4, 1.4, 4.2]) { ctx.strokeStyle = rgba(col, 0.95 * a); ctx.lineWidth = 1.8; path(off); }
    ctx.restore();
    return pts[pts.length - 1];
  };
  const head = (ctx, p, col, a, t) => {
    if (!p) return;
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    glow(ctx, p[0], p[1], 34 + 4 * Math.sin(t * 9), col, 0.55 * a);
    glow(ctx, p[0], p[1], 12, '#ffffff', 0.9 * a);
    ctx.restore();
  };
  addScene('wheels', function (ctx, t) {
    const v = view3d(ctx, world, t, cam, { motion: 'slow' });
    if (!v) return;
    const a = tw(t, go - 0.3, go + 0.3, E.lin);
    for (const side of [-1, 1]) {
      const pA = drawRun(ctx, v, -GG.END, runX(t, 1), side, COL.accent, a);
      const pB = drawRun(ctx, v, GG.END, runX(t, -1), side, COL.data, a);
      head(ctx, pA, COL.accent, a, t); head(ctx, pB, COL.data, a, t + 1.3);
    }
    const p = prog(t, c.thousand - 0.25, c.thousand + 1.0);
    if (p > 0) bigNumber(ctx, 1000, 640, 330, { p, from: 0, size: 170, maxW: 520, color: 'accent', label: 'MILES OF WIRE', t, hit: c.thousand + 0.55 });
  });
});
