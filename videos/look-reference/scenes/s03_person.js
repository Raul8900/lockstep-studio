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
    arm: { l: { elbow: 0.12, curl: 0.45, out: 0.1 }, r: { elbow: 0.15, curl: 0.75, out: 0.12, thumb: 0.5 } },
    leg: { r: { fwd: 0.03, out: 0.05, knee: 0.08, splay: 0.15 } } };
  /* the hero: weight back on his left leg, chest open to the crowd, the hat swept up and out in his right
     hand, the left hand open at his side; head turned to the crowd and lifted a little */
  const HEROPOSE = { hips: { shift: 0.03, tilt: 0.06, turn: -0.1 }, side: -0.05, lean: -0.03, twist: -0.12,
    head: { yaw: 0.35, pitch: -0.06, roll: 0.05 },
    arm: { r: { down: -0.7, out: 0.75, fwd: 0.3, elbow: 0.45, curl: 0.8, thumb: 0.8 },
           l: { down: 1, out: 0.3, fwd: 0.12, elbow: 0.25, curl: 0.3, palm: [0.3, -0.2, 1] } },
    leg: { l: { out: 0.02 }, r: { fwd: 0.05, out: 0.09, knee: 0.1, splay: 0.3 } } };
  let P, hat, board;
  const world = world3d(async (T, w) => {
    const rig = await w.lightRig('studio-dark', {
      glow: [0.3, 0.16, -1], glowSize: 0.3, glowColor: '#2c3441', key: 3.4, rim: 15, env: 0.5, floor: '#14171c', floorRoughness: 0.95,
      pool: { radius: 2.2, height: 5, intensity: 25 }, keyDir: [-4, 5, 4.5], rimDir: [4.5, 4, -4], area: 3, fogNear: 4, fogFar: 12,
    });
    rig.key.color.set('#ffeedd'); rig.rim.color.set('#c0d0ff');           // a cool rim, so the dark coat's edge separates from the dark ground
    /* portrait fill from the camera's side: the shadow side of the face and the black coat at about a third
       of the key, so the coat reads as cloth with folds, not a hole */
    const fill = new T.DirectionalLight('#f3efe8', 0.7); fill.position.set(-1.5, 2.0, 6); w.scene.add(fill);
    /* a seamless sweep: the floor fades into the same colour the backdrop starts from */
    const sweep = new T.Color('#161b23'); rig.backdrop.material.uniforms.uBot.value.copy(sweep); w.scene.fog.color.copy(sweep);
    P = await w.person('otis', { at: [0, 0, 0], turn: 0 });
    /* the top hat: a tall crown a little wider at the top, a band, a brim curled up at the sides, black felt
       (silk plush, matt with a soft sheen) */
    const felt = w.surface({ color: '#151518', roughness: 0.62 });
    const bandM = w.surface({ color: '#0b0b0d', roughness: 0.8 });
    hat = new T.Group();
    const crown = new T.Mesh(new T.CylinderGeometry(0.083, 0.078, 0.17, 48, 1, false), felt); crown.position.y = 0.095; hat.add(crown);
    const band = new T.Mesh(new T.CylinderGeometry(0.0795, 0.0795, 0.03, 48, 1, true), bandM); band.position.y = 0.027; hat.add(band);
    /* the brim: a ring whose outer edge curls up at the sides, down a little front and back */
    const bg = new T.RingGeometry(0.078, 0.14, 64, 3); bg.rotateX(-Math.PI / 2);
    const pa = bg.attributes.position;
    for (let i = 0; i < pa.count; i++) {
      const x = pa.getX(i), z = pa.getZ(i), r = Math.hypot(x, z), a = Math.atan2(z, x), e = Math.max(0, (r - 0.1) / 0.04);
      pa.setY(i, e * e * (0.022 * Math.cos(a) ** 2 - 0.006 * Math.sin(a) ** 2));
      pa.setZ(i, z * 0.88);                                    // oval, longer front to back
    }
    bg.computeVertexNormals();
    const brim = new T.Mesh(bg, felt); brim.position.y = 0.012; hat.add(brim);
    /* the hat casts no shadow: raised beside his chest, its shadow would be a black oval on the black coat */
    hat.traverse((o) => { if (o.isMesh) { o.castShadow = false; o.receiveShadow = true; o.material.side = T.DoubleSide; } });
    w.scene.add(hat);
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
    w.contact([P.object], { size: [1.4, 1.4], height: 0.5, darkness: 1.3, blur: 2.5, opacity: 0.75, static: false });
    w.contact([board], { size: [0.7, 0.7], height: 0.4, darkness: 1.2, opacity: 0.7 });
    return (t) => {
      const lt = t - 6;
      const turn = lt < 2.0;
      board.visible = !turn;
      const pose = turn ? REST : HEROPOSE;
      P.set(pose);
      const m = P.model; m.root.updateMatrixWorld(true);
      const pos = (n) => new T.Vector3().setFromMatrixPosition(m.bone(n).matrixWorld);
      /* the hat held by its brim in the right hand: crown down (its opening toward the leg) when held low,
         crown up when raised */
      const wr = pos('wristR'), f3 = pos('finger3-1R'), f1 = pos('finger1-1R'), f5 = pos('finger5-1R');
      /* the grip: halfway between the thumb's tip and the middle fingertip */
      const grip = pos('finger1-3R').add(pos('finger3-3R')).multiplyScalar(0.5);
      const fd = f3.clone().sub(wr).normalize(), palm = new T.Vector3().crossVectors(f1.clone().sub(f5), fd).normalize();
      if (turn) {
        /* held low by the edge of its brim, the crown turned out from the leg: the hat's centre is a brim's
           width on from the fingertips, its brim in the fingers, nothing passing through the hand */
        const ax = palm.clone().negate();
        const along = fd.clone().addScaledVector(ax, -fd.dot(ax)).normalize();
        /* the brim's plane runs between the thumb's tip and the fingertips (pinched), its edge 3 cm into the grip */
        hat.position.copy(grip).addScaledVector(along, 0.128).addScaledVector(ax, -0.012);
        hat.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), ax);
      } else {
        /* held by the near edge of the brim between thumb and fingers: the hat's centre a brim's width out
           past the fingers, its crown tipped a little away from him */
        const outw = new T.Vector3(fd.x, 0, fd.z).normalize();
        /* raised by its crown: the side of the crown in the palm, the fingers closing round it, the hat
           upright (a hat balanced on the fingertips or floating by its brim reads as not held) */
        const k3 = pos('finger3-1R'), t3 = pos('finger3-3R');
        const pc = wr.clone().lerp(k3, 0.75);
        const bend = t3.clone().sub(k3); const pn = bend.addScaledVector(fd, -bend.dot(fd)).normalize();
        const up = new T.Vector3(0, 1, 0);
        hat.position.copy(pc).addScaledVector(pn, 0.083 + 0.018); hat.position.y -= 0.085;
        hat.quaternion.setFromUnitVectors(up, new T.Vector3(pn.x * 0.12, 1, pn.z * 0.12).normalize());
      }
      /* the face close: three-quarter from the key light's side, so the near cheek is the lit one */
      const hd = pos('head'), f = pose.head.yaw || 0, a = f - 0.3, e = hd.y + 0.05;
      const cx = hd.x + Math.sin(f) * 0.06, cz = hd.z + Math.cos(f) * 0.06;
      TURN[3] = { from: [cx + Math.sin(a) * 0.9, e + 0.03, cz + Math.cos(a) * 0.9], to: [cx, e - 0.05, cz], fov: 30 };
    };
  }, { film: { samples: 16, aperture: 0.0, exposure: 1.0, near: 0.05, far: 60 } });

  addScene('person', function (ctx, t) {
    const lt = t - 6, k = lt < 0.5 ? 0 : lt < 1.0 ? 1 : lt < 1.5 ? 2 : lt < 2.0 ? 3 : -1;
    view3d(ctx, world, t, () => (k < 0 ? HERO : TURN[k]), { motion: 'still' });     // read when the frame is drawn: the face close is set by the world's frame
  });
});
