'use strict';
/* PEOPLE — reference still 6: three of the cast, Maya, Sam and Zoe (people/flat/<name>.json: toon heads on
   rigged bodies, flat.js), in ordinary present-day clothes, in conversation: each full length and close, then
   the three together (the hero still, 18.25 s). Poses carry weight: one leg takes it, the hip rides up over
   it, the shoulders tilt back the other way, the head turns to whoever is speaking. */
(window.SCENE_DEFS = window.SCENE_DEFS || []).push(function () {
  const T0 = 15;
  /* where they stand: a loose half circle opening to the camera (x, z, turn in radians) */
  const AT = [[-0.5, 0.25, 0.5], [0.05, -0.45, 0.0], [0.66, 0.15, -0.55]];
  const EYE = [1.53, 1.66, 1.62];
  const toward = (i, d, h, side = 0) => {                                         // a camera d metres in front of person i
    const [x, z, a] = AT[i], b = a + side;
    return [x + Math.sin(b) * d, h, z + Math.cos(b) * d];
  };
  const full = (i) => ({ from: toward(i, 3.4, 1.0, 0.25), to: [AT[i][0], 0.88, AT[i][1]], fov: 34 });
  const face = (i) => ({ from: toward(i, 0.85, EYE[i] + 0.04, 0.35), to: [AT[i][0], EYE[i] - 0.03, AT[i][1]], fov: 30 });
  const SHOTS = [full(0), full(1), full(2), face(0), face(1), face(2),
    { from: [0.38, 1.3, 6.1], to: [0.12, 1.02, -0.1], fov: 29 }, null, null];
  /* A holds a coffee and listens, B is mid-sentence with one hand open, C laughs along. Heads turn to a world
     angle (look), so A and C watch B, who talks to A. The 'l' arm is the figure's right */
  const LOOK = [0.95, -0.85, -1.0];
  const FACE = [0.5, -0.3, -0.55];                                     // the bodies: B turned a little to A
  const POSE_F = [
    { shift: 0.03, tilt: 5, head: { roll: 5 }, face: { smile: 0.35 },
      arms: { l: { a: 0, f: 10, e: 140, fz: 55, hand: 'cup', w: -10, front: true }, r: { a: 4, e: 20 } }, legs: { l: { x: -0.06 }, r: { x: 0.09, splay: 0.4 } } },
    { shift: -0.028, tilt: -4, head: { roll: -3 }, face: { brow: 0.4, smile: 0.5 },
      arms: { l: { a: 0, e: 84, hand: 'open', rest: 'belly', front: true }, r: { a: 4, e: 26 } }, legs: { l: { x: -0.09 }, r: { x: 0.06 } } },
    { shift: -0.032, tilt: -5, head: { roll: 6, pitch: -6 }, face: { smile: 1, squint: 0.4, brow: 0.3 },
      arms: { l: { a: 5, e: 26 }, r: { a: 1, e: 12 } }, legs: { l: { x: -0.07 }, r: { x: 0.09 } } },
  ];
  const FIG = [];
  const flatOne = (i, t) => ({ fig: FIG[i], at: [AT[i][0], AT[i][1]], face: FACE[i], look: LOOK[i], pose: POSE_F[i], t, still: true });
  const world = world3d(async (T, w) => {
    const rig = await w.lightRig('studio-dark', {
      glow: [0.3, 0.16, -1], glowSize: 0.3, glowColor: '#2c3441', key: 3.2, rim: 7, env: 0.7, floor: '#16191e', floorRoughness: 0.95,
      pool: { radius: 3.2, height: 5, intensity: 25 }, keyDir: [-2.6, 6, 6], rimDir: [2.6, 4, -7], area: 3, fogNear: 4.5, fogFar: 13,
    });
    rig.key.color.set('#fff0e2'); rig.rim.color.set('#dde4f5');
    /* portrait light: a soft fill from the camera's side lifts the shadow side of the faces to about a third
       of the key, so a jaw or a nose never throws a black shadow */
    const fill = new T.DirectionalLight('#f3efe8', 0.55); fill.position.set(3.5, 2.0, 6); w.scene.add(fill);
    const sweep = new T.Color('#161b23'); rig.backdrop.material.uniforms.uBot.value.copy(sweep); w.scene.fog.color.copy(sweep);
    const cast = ['maya', 'sam', 'zoe'];
    for (let i = 0; i < 3; i++) FIG[i] = await flatPerson(cast[i]);
    FIG[1].say(flatSay('So the brake catches the rail', 18.45));
    return () => {
      for (let i = 0; i < 3; i++) {                                     // the close portraits, on each head
        const e = FIG[i].height('eyes'), f = LOOK[i], a = f + (i === 2 ? -0.3 : 0.3);
        const dd = i === 0 ? 1.75 : 1.35, de = i === 0 ? 0.13 : 0;          // (A's takes in the cup under her face: a cup cut by the frame's corner reads as a mistake)
        SHOTS[3 + i] = { from: [AT[i][0] + Math.sin(a) * dd, e + 0.02 - de, AT[i][1] + Math.cos(a) * dd], to: [AT[i][0], e - 0.09 - de, AT[i][1]], fov: 30 };
      }
      SHOTS[1] = Object.assign({}, full(1), { to: [AT[1][0] - 0.22, 0.95, AT[1][1]] });   // room for his open hand
      SHOTS[6] = { from: [0.1, 1.2, 5.8], to: [0.08, 0.98, -0.1], fov: 30 };   // the three filling the frame, a little room at the edges
      const eb = FIG[1].height('eyes');                                 // B mid-sentence: his face and his open hand
      SHOTS[7] = { from: [AT[1][0] - 0.3, eb - 0.15, AT[1][1] + 2.4], to: [AT[1][0] - 0.12, eb - 0.28, AT[1][1]], fov: 32 };
      const g = { from: [AT[0][0] + 0.45, 1.3, AT[0][1] + 0.7], to: [AT[0][0], 1.1, AT[0][1]] };   // A's cup, framed on her hand
      const c = flatPoint(FIG[0], flatOne(0, 19.25), g, 'hand.l');
      const ea = FIG[0].height('eyes'), my = c[1] * 0.4 + ea * 0.6;          // her cup and her whole face together
      const mx = (c[0] + AT[0][0]) / 2;                                    // centred between the cup and her face, so neither is cut
      SHOTS[8] = { from: [mx + 0.4, my + 0.06, c[2] + 2.1], to: [mx + 0.02, my, c[2]], fov: 27 };   // (from B's side, so he is behind the camera's edge, not a slice at it)
    };
  }, { film: { samples: 16, aperture: 0.0, exposure: 1.0, near: 0.05, far: 60 } });

  addScene('people', function (ctx, t) {
    const k = Math.min(SHOTS.length - 1, Math.max(0, Math.floor((t - T0) / 0.5)));
    const v = view3d(ctx, world, t, () => SHOTS[k], { motion: 'still' });
    if (v && FIG.length === 3) {                                  // a portrait shows its one person
      const who = k <= 5 ? [k % 3] : k === 7 ? [1] : [0, 1, 2];        // B's talking close is his alone: A would stand in front of his hand
      flatStage(ctx, v, who.map((i) => flatOne(i, t)), { lookY: SHOTS[k].to[1] });
    }
  });
});
