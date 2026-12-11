'use strict';
/* PERSON — reference still 3 (ref-person.jpg): a real person as a character beside their real portrait, on the
   studio-dark stage (reference/characters.md). Elisha Otis, 1854, built like any other person
   (engine/human: python3 engine/human/build_human.py videos/look-reference/people/otis.json videos/look-reference/media/otis.glb) from his engraving:
   dark hair swept back, full over the ears, a long full beard with the moustache running into it, a white
   shirt collar under a dark frock coat. Posed in his key action: the top hat swept off and raised ("All
   safe, gentlemen"), weight on his back leg. The engraving stands on a board beside him so the two can be
   compared. Look-dev: the first four times of the beat are the turnaround (front, three-quarter, side) and
   the face close, without the board; the hero still is at 8.0 s. */
(window.SCENE_DEFS = window.SCENE_DEFS || []).push(function () {
  const HERO = { from: [-0.8, 1.45, 3.8], to: [0.18, 1.08, 0], fov: 38 };
  const TURN = [
    { from: [0, 1.25, 3.4], to: [0, 0.98, 0], fov: 36 },
    { from: [-2.3, 1.25, 2.5], to: [0, 0.98, 0], fov: 36 },
    { from: [-3.4, 1.25, 0.05], to: [0, 0.98, 0], fov: 36 },
    null,                                                       // the face close: framed on his head at render time
  ];
  /* the turnaround: standing easy, the hat held low at his side */
  const REST = { hips: { shift: 0.015, tilt: 0.03 }, head: { yaw: 0.05 },
    arm: { l: { elbow: 0.12, curl: 0.45, out: 0.1 }, r: { elbow: 0.05, curl: 0.75, out: 0.2, fwd: -0.02, thumb: 0.5, palm: [-1, 0, 0] } },
    leg: { r: { fwd: 0.03, out: 0.05, knee: 0.08, splay: 0.15 } } };
  /* the hero: weight back on his left leg, chest open to the crowd, the hat swept up and out in his right
     hand, the left hand open at his side; head turned to the crowd and lifted a little */
  const HEROPOSE = { hips: { shift: 0.03, tilt: 0.06, turn: -0.1 }, side: -0.05, lean: -0.03, twist: -0.12,
    head: { yaw: 0.35, pitch: -0.06, roll: 0.05 },
    arm: { r: { down: -0.7, out: 0.75, fwd: 0.3, elbow: 0.45, curl: 0.8, thumb: 0.8 },
           l: { down: 1, out: 0.3, fwd: 0.12, elbow: 0.25, curl: 0.3, palm: [0.3, -0.2, 1] } },
    leg: { l: { out: 0.02 }, r: { fwd: 0.05, out: 0.09, knee: 0.1, splay: 0.3 } } };
  /* flat (style.json characters: 'flat'): the cast's presenter, Sam (people/flat/sam.json), drawn in 2D by
     flat.js and stood in the same lit set as a cut-out, presenting the engraving on the board; the 3D figure
     and hat are not built. Poses in flat.js's terms: the 'l' arm is his right, the 'r' arm points to the board */
  const FLAT = STYLE.characters === 'flat';
  const REST_F = { shift: 0.018, tilt: 6, arms: { l: { a: 13, e: 26 }, r: { a: 11, e: 7 } },
    legs: { l: { x: -0.035 }, r: { x: 0.095, splay: 0.4 } } };
  const HERO_F = { shift: -0.02, tilt: -3, head: { roll: -3, pitch: -2 }, face: { smile: 0.55, brow: 0.5 },
    arms: { r: { a: 48, e: -72, hand: 'point' }, l: { a: 12, e: 12 } },
    legs: { l: { x: -0.08, splay: 0.3 }, r: { x: 0.08 } } };
  let OF = null;
  let P, hat, board;
  const world = world3d(async (T, w) => {
    const rig = await w.lightRig('studio-dark', {
      glow: [0.3, 0.16, -1], glowSize: 0.3, glowColor: '#2c3441', key: 3.4, rim: 7, env: 0.5, floor: '#14171c', floorRoughness: 0.95,
      pool: { radius: 2.2, height: 5, intensity: 25 }, keyDir: [-2.6, 6, 6], rimDir: [2.6, 4, -7], area: 3, fogNear: 4, fogFar: 12,
    });
    rig.key.color.set('#ffeedd'); rig.rim.color.set('#dde4f5');           // a cool rim, so the dark coat's edge separates from the dark ground
    /* portrait fill from the camera's side: the shadow side of the face and the black coat at about a third
       of the key, so the coat reads as cloth with folds, not a hole */
    const fill = new T.DirectionalLight('#f3efe8', 0.7); fill.position.set(-1.5, 2.0, 6); w.scene.add(fill);
    /* a seamless sweep: the floor fades into the same colour the backdrop starts from */
    const sweep = new T.Color('#161b23'); rig.backdrop.material.uniforms.uBot.value.copy(sweep); w.scene.fog.color.copy(sweep);
    if (FLAT) OF = (await flatPerson('sam')).say(flatSay('This is the man who made lifts safe', 8.05));
    else P = await w.person('otis', { at: [0, 0, 0], turn: 0 });
    /* the top hat (an 1850s stovepipe, from the portrait's era): one turned profile, so the crown, its rounded
       top edge, the fillet into the brim and the brim's rolled lip read as one felt shape. The crown waists a
       little and flares to the top, the brim curls up at the sides and dips front and back, the whole hat a
       little oval (longer front to back); a darker band; the inside lined. Matt felt: a soft sheen only */
    if (!FLAT) {
    const felt = w.surface({ color: '#1b1b20', roughness: 0.72 });
    const bandM = w.surface({ color: '#0d0d10', roughness: 0.85 });
    const lining = w.surface({ color: '#3a2a22', roughness: 0.9 });
    const prof = [[0, 0.181], [0.04, 0.1805], [0.068, 0.179], [0.0795, 0.1765], [0.0838, 0.172], [0.0842, 0.165], [0.0815, 0.135],
      [0.0782, 0.095], [0.0778, 0.06], [0.0785, 0.03], [0.0795, 0.017], [0.0835, 0.0115], [0.095, 0.0095], [0.118, 0.0088],
      [0.134, 0.0082], [0.1405, 0.0068], [0.1428, 0.0042], [0.1415, 0.0012], [0.135, 0.0], [0.11, 0.0006], [0.084, 0.0012], [0.0765, 0.002]]
      .map(([r, y]) => new T.Vector2(r, y));
    const inner = [[0.0765, 0.002], [0.0752, 0.02], [0.0752, 0.168], [0.05, 0.1695], [0, 0.17]].map(([r, y]) => new T.Vector2(r, y));
    const shape = (g) => {
      const pa = g.attributes.position;
      for (let i = 0; i < pa.count; i++) {
        const x = pa.getX(i), z = pa.getZ(i), r = Math.hypot(x, z), a = Math.atan2(z, x), e = Math.max(0, (r - 0.1) / 0.043);
        pa.setY(i, pa.getY(i) + e * e * (0.024 * Math.cos(a) ** 2 - 0.007 * Math.sin(a) ** 2));
        pa.setZ(i, z * (r > 0.09 ? 0.88 + 0.06 * Math.max(0, 1 - (r - 0.09) / 0.05) : 0.94));
      }
      g.computeVertexNormals(); return g;
    };
    hat = new T.Group();
    hat.add(new T.Mesh(shape(new T.LatheGeometry(prof, 96)), felt));
    hat.add(new T.Mesh(shape(new T.LatheGeometry(inner, 96)), lining));
    const bg = new T.CylinderGeometry(0.0801, 0.0794, 0.026, 96, 1, true); bg.translate(0, 0.0255, 0);
    hat.add(new T.Mesh(shape(bg), bandM));
    /* the hat casts no shadow: raised beside his chest, its shadow would be a black oval on the black coat */
    hat.traverse((o) => { if (o.isMesh) { o.castShadow = false; o.receiveShadow = true; o.material.side = T.DoubleSide; } });
    w.scene.add(hat);
    }
    /* the engraving on a board on a stand, turned toward the camera */
    board = new T.Group(); w.add(board);
    const pic = await w.picture('otis-portrait', { width: 0.5, frame: '#2a2622', lit: true });
    pic.position.set(0, 1.5, 0); board.add(pic);
    /* the engraving a stop under Otis, so he stays the brightest thing in frame */
    pic.traverse((o) => { if (o.isMesh && o.material && o.material.color) o.material.color.multiplyScalar(0.55); });
    const wood = w.surface({ color: '#3a2a1e', roughness: 0.7 });
    const post = new T.Mesh(new T.CylinderGeometry(0.018, 0.022, 1.2, 16), wood); post.position.set(0, 0.6, -0.05); post.castShadow = true; board.add(post);
    const foot = new T.Mesh(new T.CylinderGeometry(0.15, 0.17, 0.03, 40), wood); foot.position.set(0, 0.015, -0.05); foot.castShadow = foot.receiveShadow = true; board.add(foot);
    board.position.set(0.72, 0, -0.35); board.rotation.y = -0.3;
    if (!FLAT) w.contact([P.object], { size: [1.4, 1.4], height: 0.5, darkness: 1.3, blur: 2.5, opacity: 0.75, static: false });
    w.contact([board], { size: [0.7, 0.7], height: 0.4, darkness: 1.2, opacity: 0.7 });
    return (t) => {
      const lt = t - 6;
      const turn = lt < 2.0;
      board.visible = !turn;
      if (FLAT) {                                                  // the face close, on the flat head's eyes
        const e = OF.height('eyes'), a = 0.05 - 0.3;
        TURN[3] = { from: [Math.sin(a) * 1.45, e + 0.02, Math.cos(a) * 1.45], to: [0, e - 0.1, 0], fov: 30 };
        return;
      }
      const pose = turn ? REST : HEROPOSE;
      P.set(pose);
      const m = P.model; m.root.updateMatrixWorld(true);
      const pos = (n) => new T.Vector3().setFromMatrixPosition(m.bone(n).matrixWorld);
      /* the hat held by its crown in his right hand: the crown's side against the palm, its axis across the
         palm (the knuckles' line, crown top on the thumb's side) and upright as far as the hand allows, then
         his fingers closed round it until each touches the felt */
      const hp = P.palm('r');
      const up = new T.Vector3(0, 1, 0);
      /* low at his side the crown hangs along the knuckles' line (top down, the lined opening up); raised, it is
         tipped halfway to upright */
      const ax = (turn ? hp.across.clone() : hp.across.clone().lerp(up, 0.5)).normalize();
      ax.addScaledVector(hp.normal, -ax.dot(hp.normal)).normalize();
      const gy = turn ? 0.13 : 0.11, rc = 0.0815;                       // where on the crown the hand is; the crown's radius there
      hat.position.copy(hp.center).addScaledVector(hp.normal, rc + 0.002).addScaledVector(ax, -gy);
      hat.quaternion.setFromUnitVectors(up, ax);
      const cc = hat.position.clone().addScaledVector(ax, 0.095);
      P.grasp('r', P.sdf.cylinder(cc, ax, 0.0785, 0.084, 0.078));
      /* the face close: three-quarter from the key light's side, so the near cheek is the lit one */
      const hd = pos('head'), f = pose.head.yaw || 0, a = f - 0.3, e = hd.y + 0.05;
      const cx = hd.x + Math.sin(f) * 0.06, cz = hd.z + Math.cos(f) * 0.06;
      TURN[3] = { from: [cx + Math.sin(a) * 0.9, e + 0.03, cz + Math.cos(a) * 0.9], to: [cx, e - 0.05, cz], fov: 30 };
    };
  }, { film: { samples: 16, aperture: 0.0, exposure: 1.0, near: 0.05, far: 60 } });

  addScene('person', function (ctx, t) {
    const lt = t - 6, k = lt < 0.5 ? 0 : lt < 1.0 ? 1 : lt < 1.5 ? 2 : lt < 2.0 ? 3 : -1;
    const v = view3d(ctx, world, t, () => (k < 0 ? HERO : TURN[k]), { motion: 'still' });     // read when the frame is drawn: the face close is set by the world's frame
    if (FLAT && v && OF) {
      const cam = k < 0 ? HERO : TURN[k];
      flatStage(ctx, v, [{ fig: OF, at: [0, 0], face: 0, look: k < 0 ? 0.8 : 0.05, pose: k < 0 ? HERO_F : REST_F, t, still: true }], { lookY: cam.to[1] });
    }
  });
});
