'use strict';
/* PERSON — reference still 3 (ref-person.jpg): a real person's story on the studio-dark stage
   (reference/characters.md). The cast's presenter, Sam (people/flat/sam.json: a toon head on a rigged body,
   flat.js), stands beside Elisha Otis's 1854 engraving on a board and presents it, so the real portrait sits
   in the same lit set as the character. Look-dev: the first four times of the beat are the turnaround (front,
   three-quarter, side) and the face close, without the board; the hero still is at 8.0 s. */
(window.SCENE_DEFS = window.SCENE_DEFS || []).push(function () {
  const HERO = { from: [-0.8, 1.45, 3.8], to: [0.18, 1.08, 0], fov: 38 };
  const TURN = [
    { from: [0, 1.25, 3.4], to: [0, 0.98, 0], fov: 36 },
    { from: [-2.3, 1.25, 2.5], to: [0, 0.98, 0], fov: 36 },
    { from: [-3.4, 1.25, 0.05], to: [0, 0.98, 0], fov: 36 },
    null,                                                       // the face close: framed on his head at render time
  ];
  /* poses: the 'l' arm is his right, the 'r' arm points to the board */
  const REST_F = { shift: 0.032, tilt: 7, arms: { l: { a: 2, e: 30 }, r: { a: 1, e: 10 } },
    legs: { l: { x: -0.035 }, r: { x: 0.095, splay: 0.4 } } };
  const HERO_F = { shift: -0.02, tilt: -3, head: { roll: -3, pitch: -2 }, face: { smile: 0.55, brow: 0.5 },
    arms: { r: { a: 48, e: -72, hand: 'point' }, l: { a: 12, e: 12 } },
    legs: { l: { x: -0.08, splay: 0.3 }, r: { x: 0.08 } } };
  let OF = null, board;
  const world = world3d(async (T, w) => {
    const rig = await w.lightRig('studio-dark', {
      glow: [0.3, 0.16, -1], glowSize: 0.3, glowColor: '#2c3441', key: 3.4, rim: 7, env: 0.5, floor: '#14171c', floorRoughness: 0.95,
      pool: { radius: 2.2, height: 5, intensity: 25 }, keyDir: [-2.6, 6, 6], rimDir: [2.6, 4, -7], area: 3, fogNear: 4, fogFar: 12,
    });
    rig.key.color.set('#ffeedd'); rig.rim.color.set('#dde4f5');           // a cool rim, so a dark top's edge separates from the dark ground
    /* portrait fill from the camera's side: the shadow side at about a third of the key, so dark clothes read
       as cloth with folds, not a hole */
    const fill = new T.DirectionalLight('#f3efe8', 0.7); fill.position.set(-1.5, 2.0, 6); w.scene.add(fill);
    /* a seamless sweep: the floor fades into the same colour the backdrop starts from */
    const sweep = new T.Color('#161b23'); rig.backdrop.material.uniforms.uBot.value.copy(sweep); w.scene.fog.color.copy(sweep);
    OF = (await flatPerson('sam')).say(flatSay('This is the man who made lifts safe', 8.05));
    /* the engraving on a board on a stand, turned toward the camera */
    board = new T.Group(); w.add(board);
    const pic = await w.picture('otis-portrait', { width: 0.5, frame: '#2a2622', lit: true });
    pic.position.set(0, 1.5, 0); board.add(pic);
    /* the engraving a stop under the character, so the person stays the brightest thing in frame */
    pic.traverse((o) => { if (o.isMesh && o.material && o.material.color) o.material.color.multiplyScalar(0.55); });
    const wood = w.surface({ color: '#3a2a1e', roughness: 0.7 });
    const post = new T.Mesh(new T.CylinderGeometry(0.018, 0.022, 1.2, 16), wood); post.position.set(0, 0.6, -0.05); post.castShadow = true; board.add(post);
    const foot = new T.Mesh(new T.CylinderGeometry(0.15, 0.17, 0.03, 40), wood); foot.position.set(0, 0.015, -0.05); foot.castShadow = foot.receiveShadow = true; board.add(foot);
    board.position.set(0.72, 0, -0.35); board.rotation.y = -0.3;
    w.contact([board], { size: [0.7, 0.7], height: 0.4, darkness: 1.2, opacity: 0.7 });
    return (t) => {
      const lt = t - 6;
      const turn = lt < 2.0;
      board.visible = !turn;
      const e = OF.height('eyes'), a = 0.05 - 0.3;                 // the face close, on the toon head's eyes
      TURN[3] = { from: [Math.sin(a) * 1.45, e + 0.02, Math.cos(a) * 1.45], to: [0, e - 0.1, 0], fov: 30 };
    };
  }, { film: { samples: 16, aperture: 0.0, exposure: 1.0, near: 0.05, far: 60 } });

  addScene('person', function (ctx, t) {
    const lt = t - 6, k = lt < 0.5 ? 0 : lt < 1.0 ? 1 : lt < 1.5 ? 2 : lt < 2.0 ? 3 : -1;
    const v = view3d(ctx, world, t, () => (k < 0 ? HERO : TURN[k]), { motion: 'still' });     // read when the frame is drawn: the face close is set by the world's frame
    if (v && OF) {
      const cam = k < 0 ? HERO : TURN[k];
      flatStage(ctx, v, [{ fig: OF, at: [0, 0], face: 0, look: k < 0 ? 0.8 : 0.05, pose: k < 0 ? HERO_F : REST_F, t, still: true }], { lookY: cam.to[1] });
    }
  });
});
