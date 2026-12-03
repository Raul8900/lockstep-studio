'use strict';
/* PERSON — reference still 3 (ref-person.jpg): a real person as a character beside their real portrait, on the
   studio-dark stage (reference/characters.md). Elisha Otis, 1854: built in code from his engraving (swept-back
   hair full over the ears, a long full beard, a dark frock coat with wide lapels, a white collar and a dark
   cravat), posed in his key action (the top hat raised: "All safe, gentlemen"), with the engraving on a board
   beside him so the two can be compared. Look-dev: the first three times of the beat are the turnaround
   (front, three-quarter, side) without the board; the hero still is at 8.0 s. */
(window.SCENE_DEFS = window.SCENE_DEFS || []).push(function () {
  const HERO = { from: [-0.8, 1.45, 3.15], to: [0.14, 1.27, 0], fov: 38 };
  const TURN = [
    { from: [0, 1.25, 3.3], to: [0, 1.0, 0], fov: 36 },
    { from: [-2.2, 1.25, 2.4], to: [0, 1.0, 0], fov: 36 },
    { from: [-3.3, 1.25, 0.05], to: [0, 1.0, 0], fov: 36 },
    { from: [-0.42, 1.62, 1.1], to: [0.03, 1.56, 0], fov: 30 },
  ];
  let ch, board;
  const world = world3d(async (T, w) => {
    const rig = await w.lightRig('studio-dark', {
      glow: [0.3, 0.16, -1], glowSize: 0.3, glowColor: '#2c3441', key: 4.2, rim: 11, env: 0.35, floor: '#0f1114', floorRoughness: 0.95,
      pool: { radius: 1.3, height: 5, intensity: 25 }, keyDir: [-4, 5, 4.5], rimDir: [4.5, 4, -4], area: 3, fogNear: 2.5, fogFar: 10,
    });
    rig.key.color.set('#ffe6cf'); rig.rim.color.set('#b8ccff');           // a cool rim, so the dark coat's edge separates from the dark ground
    /* a seamless sweep: the floor fades into the same colour the backdrop starts from, so no horizon line
       shows behind a figure framed at eye level */
    const sweep = new T.Color('#141921'); rig.backdrop.material.uniforms.uBot.value.copy(sweep); w.scene.fog.color.copy(sweep);                 // a near-white key, so a black coat reads black, not brown
    /* from the engraving: dark brown hair greying a little, a high forehead, full over the ears; a broad, full
       beard with the moustache running into it; a broad face */
    ch = refCharacter(T, w, { hat: true, hair: '#2f251f', beard: '#2b211b', grey: 0.35, hairline: 0.66, hairSide: 0.045, hairShort: true,
      beardFull: 1.3, mous: 'full', eyeScale: 1.12, jaw: 0.2, headScale: 1.12 });
    w.add(ch.g);
    /* the engraving on a board on a stand, turned toward the camera */
    board = new T.Group(); w.add(board);
    const pic = await w.picture('otis-portrait', { width: 0.5, frame: '#2a2622', lit: true });
    pic.position.set(0, 1.5, 0); board.add(pic);
    const wood = w.surface({ color: '#3a2a1e', roughness: 0.7 });
    const post = new T.Mesh(new T.CylinderGeometry(0.018, 0.022, 1.2, 16), wood); post.position.set(0, 0.6, -0.05); post.castShadow = true; board.add(post);
    const foot = new T.Mesh(new T.CylinderGeometry(0.15, 0.17, 0.03, 40), wood); foot.position.set(0, 0.015, -0.05); foot.castShadow = foot.receiveShadow = true; board.add(foot);
    board.position.set(0.62, 0, -0.3); board.rotation.y = -0.3;
    w.contact([ch.g], { size: [1.4, 1.4], at: [0, 0.05], height: 0.5, darkness: 1.3, blur: 2.5, opacity: 0.75, static: false });
    w.contact([board], { size: [0.7, 0.7], height: 0.4, darkness: 1.2, opacity: 0.7 });
    return (t) => {
      const lt = t - 6;
      const turn = lt < 1.5;
      board.visible = !turn;
      if (turn) ch.set({ hatInHand: true, arm: { r: { raise: 0.1, spread: 0.1, elbow: 0.3, curl: 0.7 } } });
      else ch.set({
        lean: -0.03, twist: -0.14, headYaw: 0.42, headPitch: -0.03, headRoll: 0.04, hips: -0.18, sway: 0.045, hatInHand: true,
        arm: { r: { raise: 0.6, spread: 2.2, roll: 0.3, elbow: 1.15, wrist: 0.25, curl: 0.75 },
               l: { raise: 0.45, spread: 0.22, elbow: 1.2, wrist: -0.2, curl: 0.25 } },
        leg: { l: { step: -0.04, spread: 0.06 }, r: { step: 0.18, spread: 0.02, knee: 0.22, foot: -0.12 } },
      });
    };
  }, { film: { samples: 16, aperture: 0.0, exposure: 1.0, near: 0.05, far: 60 } });

  addScene('person', function (ctx, t) {
    const lt = t - 6, cam = lt < 0.5 ? TURN[0] : lt < 1.0 ? TURN[1] : lt < 1.5 ? TURN[2] : lt < 2.0 ? TURN[3] : HERO;
    view3d(ctx, world, t, () => cam, { motion: 'still' });
  });
});
