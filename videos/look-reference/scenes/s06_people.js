'use strict';
/* PEOPLE — reference still 6: everyday present-day people in ordinary clothes, built by engine/human (a real
   MakeHuman body, CC0, dressed and rigged in code: python3 engine/human/build_human.py
   videos/look-reference/people/person-x.json videos/look-reference/media/person-x.glb) and posed in code with w.person. Three people in conversation: each full length and
   close, then the three together (the hero still, 18.25 s). Poses carry weight: one leg takes it, the hip
   rides up over it, the shoulders tilt back the other way, the head turns to whoever is speaking. */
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
  /* the poses (+x is each figure's own left): A holds a coffee and listens with her weight on her left leg,
     B is mid-sentence with one hand open, C laughs along with his weight on his right leg */
  const POSE = [
    { hips: { shift: 0.025, tilt: 0.05, turn: 0.05 }, side: -0.04, lean: 0.02, head: { yaw: 0.35, pitch: 0.04, roll: 0.06 },
      arm: { l: { elbow: 0.12, curl: 0.45, out: 0.13, fwd: -0.06 }, r: { down: 0.95, fwd: 0.12, out: 0.05, elbow: 1.3, curl: 0.8, thumb: 0.7, palm: [1, 0, -0.15], wrist: -0.6 } },
      leg: { l: { out: 0.01 }, r: { fwd: 0.06, out: 0.06, knee: 0.16, splay: 0.22 } } },
    { hips: { shift: -0.02, tilt: -0.04 }, side: 0.03, lean: 0.05, twist: -0.08, head: { yaw: 0.3, pitch: 0.02, roll: -0.03 },
      arm: { l: { elbow: 0.1, curl: 0.5, out: 0.09 }, r: { down: 1, fwd: 0.22, out: 0.2, elbow: 0.75, palm: [0.35, 1, 0.1], curl: 0.38, thumb: 0.2 } },
      leg: { l: { fwd: 0.04, out: 0.07, knee: 0.12, splay: 0.25 }, r: { out: 0.02 } } },
    { hips: { shift: -0.02, tilt: -0.05 }, side: 0.05, lean: 0.06, head: { yaw: -0.42, pitch: -0.03, roll: 0.05 },
      arm: { l: { down: 0.95, fwd: 0.1, out: 0.12, elbow: 0.7, curl: 0.55, palm: [-1, 0, -0.6] }, r: { elbow: 0.12, curl: 0.5, out: 0.08 } },
      leg: { l: { fwd: 0.05, out: 0.06, knee: 0.14, splay: 0.2 }, r: { out: 0.03 } } },
  ];
  /* flat (style.json characters: 'flat'): three of the cast, Maya, Sam and Zoe, toon heads on rigged bodies (flat.js)
     (people/flat/<name>.json), stood
     in the same set. Heads turn to a world angle (look), so A and C watch B, who talks to A. In
     flat.js's terms the 'l' arm is the figure's right */
  const FLAT = STYLE.characters === 'flat';
  const LOOK = [0.95, -0.85, -1.0];
  const FACE = [0.5, -0.3, -0.55];                                     // the flat bodies: B turned a little to A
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
  const P = [];
  let cup = null;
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
    const names = ['person-a', 'person-b', 'person-c'];
    if (FLAT) {
      const cast = ['maya', 'sam', 'zoe'];
      for (let i = 0; i < 3; i++) FIG[i] = await flatPerson(cast[i]);
      FIG[1].say(flatSay('So the brake catches the rail', 18.45));
      return () => {
        for (let i = 0; i < 3; i++) {                                     // the close portraits, on each flat head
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
    }
    for (let i = 0; i < 3; i++) {
      P[i] = await w.person(names[i], { at: [AT[i][0], 0, AT[i][1]], turn: AT[i][2] });
      P[i].set(POSE[i]);
      w.contact([P[i].object], { size: [1.3, 1.3], height: 0.5, darkness: 1.3, blur: 2.5, opacity: 0.75, static: false });
    }
    /* A's coffee: a paper cup with a card sleeve and a lid, upright in the curl of her right hand */
    const paper = w.surface({ color: '#e9e2d6', roughness: 0.7 });
    const sleeveM = w.surface({ color: '#8a5a3a', roughness: 0.85 });
    const lidM = w.surface({ color: '#f2efe9', roughness: 0.45 });
    cup = new T.Group();
    cup.add(new T.Mesh(new T.CylinderGeometry(0.043, 0.032, 0.13, 40, 1, true), paper));
    const band = new T.Mesh(new T.CylinderGeometry(0.0425, 0.0375, 0.05, 40, 1, true), sleeveM); band.position.y = -0.005; cup.add(band);
    const base = new T.Mesh(new T.CircleGeometry(0.032, 32).rotateX(Math.PI / 2), paper); base.position.y = -0.065; cup.add(base);
    const lid = new T.Mesh(new T.CylinderGeometry(0.041, 0.046, 0.014, 40), lidM); lid.position.y = 0.071; cup.add(lid);
    const dome = new T.Mesh(new T.CylinderGeometry(0.036, 0.041, 0.008, 40), lidM); dome.position.y = 0.081; cup.add(dome);
    cup.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; o.material.side = T.DoubleSide; } });
    w.scene.add(cup);
    return (t) => {
      /* a portrait shot shows its one person; the group shot and the close-ups show all three */
      const k = Math.floor((t - T0) / 0.5);
      for (let i = 0; i < 3; i++) { P[i].set(POSE[i]); P[i].object.visible = !(k >= 0 && k <= 5) || k % 3 === i; }
      cup.visible = P[0].object.visible;
      /* the cup in A's right hand: its side against her palm, upright as far as the hand allows, and her fingers
         and thumb closed round it until each touches the sleeve (grasp: no finger floats off it or sinks in) */
      const hp = P[0].palm('r'), up = new T.Vector3(0, 1, 0);
      const ax = up.clone().addScaledVector(hp.normal, -up.dot(hp.normal)).normalize();
      const R0 = 0.0335, R1 = 0.0445, HH = 0.065, gy = -0.012;           // the sleeve's outside, bottom to top; the hand at the sleeve
      const rg = R0 + (R1 - R0) * (gy + HH) / (2 * HH);
      cup.position.copy(hp.center).addScaledVector(hp.normal, rg + 0.001).addScaledVector(ax, -gy);
      cup.quaternion.setFromUnitVectors(up, ax);
      P[0].grasp('r', P[0].sdf.cylinder(cup.position.clone(), ax, R0, R1, HH));
      /* close-ups: B talking with his hand open, then A's cup */
      const hb = P[1].model; hb.root.updateMatrixWorld(true);
      const h = new T.Vector3().setFromMatrixPosition(hb.bone('finger3-1R').matrixWorld);
      const hh = new T.Vector3().setFromMatrixPosition(hb.bone('head').matrixWorld);
      const mid = hh.clone().lerp(h, 0.55);                                 // B mid-sentence: his face and his open hand
      SHOTS[7] = { from: [mid.x + 0.35, mid.y + 0.05, mid.z + 1.6], to: [mid.x - 0.005, mid.y + 0.03, mid.z], fov: 32 };
      const c = cup.position;
      SHOTS[8] = { from: [c.x + 0.15, c.y + 0.15, c.z + 0.6], to: [c.x, c.y, c.z], fov: 26 };
      /* each close portrait: a three-quarter view from the side the face is turned to, framed on the head */
      for (let i = 0; i < 3; i++) {
        const md = P[i].model; md.root.updateMatrixWorld(true);
        const hd = new T.Vector3().setFromMatrixPosition(md.bone('head').matrixWorld);
        const f = AT[i][2] + POSE[i].head.yaw, a = f + 0.3, e = hd.y + 0.05;
        const cx = hd.x + Math.sin(f) * 0.06, cz = hd.z + Math.cos(f) * 0.06;     // the face is in front of the neck's pivot
        SHOTS[3 + i] = { from: [cx + Math.sin(a) * 0.85, e + 0.03, cz + Math.cos(a) * 0.85], to: [cx, e - 0.03, cz], fov: 30 };
      }
    };
  }, { film: { samples: 16, aperture: 0.0, exposure: 1.0, near: 0.05, far: 60 } });

  addScene('people', function (ctx, t) {
    const k = Math.min(SHOTS.length - 1, Math.max(0, Math.floor((t - T0) / 0.5)));
    const v = view3d(ctx, world, t, () => SHOTS[k], { motion: 'still' });
    if (FLAT && v && FIG.length === 3) {                                  // a portrait shows its one person
      const who = k <= 5 ? [k % 3] : k === 7 ? [1] : [0, 1, 2];        // B's talking close is his alone: A would stand in front of his hand
      flatStage(ctx, v, who.map((i) => flatOne(i, t)), { lookY: SHOTS[k].to[1] });
    }
  });
});
