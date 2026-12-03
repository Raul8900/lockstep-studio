'use strict';
/* EXTERIOR — reference still 2 (ref-exterior.jpg): Taipei 101 in a typhoon at night, on the night-practical
   preset with a storm sky. What it shows: a big subject at its true scale. Low cloud lit from behind by a
   dim moon, cool haze that swallows the far city, a cool rim down the tower's right edge, warm practicals
   (lit rooms in the facade and the city, the crown lit from inside), rain streaks close to the lens, and
   the frame built on the tower's vertical with the city falling away below. */
(window.SCENE_DEFS = window.SCENE_DEFS || []).push(function () {
  const CAM = { from: [-300, 140, 760], to: [0, 262, 0], fov: 38 };
  const world = world3d(async (T, w) => {
    const rig = await w.lightRig('night-practical', {
      atmosphere: { sun: [0.55, 0.22, -0.8], sunColor: [0.45, 0.5, 0.65], horizon: [0.022, 0.03, 0.05], zenith: [0.003, 0.005, 0.011], clouds: 0.95, cloudHeight: 900,
        haze: { density: 0.0003, falloff: 0.0016, tint: [0.3, 0.36, 0.48], sunScatter: 0.002 } },
      reach: 900, area: 320, key: 0.4, rim: 16, fill: 0.08, env: 0.5,
      keyDir: [-500, 420, 700], rimDir: [700, 500, -500],
    });
    rig.key.shadow.camera.far = 3000;
    /* the ground and the city, kept to the blocks of a street grid, lit windows in the night */
    const groundMat = w.surface({ color: '#14181c', roughness: 0.35, glsl: { albedo: /* glsl */`
      float n = fbm4(P.xz * 0.004); base *= 0.7 + 0.5 * n;
      vec2 g = abs(fract(P.xz / 90.0) - 0.5); float road = smoothstep(0.47, 0.49, max(g.x, g.y));
      base = mix(base, vec3(0.03), road * 0.8); rough = mix(0.5, 0.12, road);
      emit = vec3(1.0, 0.62, 0.3) * road * 0.05;` } });
    const ground = new T.Mesh(new T.PlaneGeometry(14000, 14000), groundMat); ground.rotation.x = -Math.PI / 2; ground.position.y = -0.5; ground.receiveShadow = true; w.add(ground);
    const cityMat = w.surface({ color: RF.CITY, roughness: 0.7, glsl: { albedo: /* glsl */`
      vec2 cell = floor(vec2(P.x + P.z, P.y) / vec2(4.0, 3.6));
      float lit = step(0.74, hash12(cell + floor(P.xz / 37.0))) * step(0.4, fract((P.x + P.z) / 4.0)) * step(0.35, fract(P.y / 3.6)) * step(abs(N.y), 0.5);
      emit = vec3(1.0, 0.62, 0.32) * lit * 0.35;` } });
    const NB = 2600, city = w.instances(new T.BoxGeometry(1, 1, 1), cityMat, NB); city.frustumCulled = false;
    { const Rg = rng(101); let k = 0;
      while (k < NB) {
        const x = (Rg() - 0.5) * 3600, z = (Rg() - 0.5) * 3600, r = Math.hypot(x, z);
        if (r < 170 || r > 1900) continue;
        if (Math.abs(((x % 90) + 90) % 90 - 45) > 34 || Math.abs(((z % 90) + 90) % 90 - 45) > 34) continue;
        const big = Rg() < 0.07, ht = big ? 60 + Rg() * 110 : 12 + Rg() * 45 * (1 - r / 2600);
        city.set(k++, [x, ht / 2, z], [14 + Rg() * 22, ht, 14 + Rg() * 22], [0, Rg() * 0.3, 0]);
      }
      city.commit(); }
    const pod = w.box([150, 34, 110], '#3d4650', { at: [0, 17, -25], mat: { roughness: 0.6 } });
    /* the tower */
    const geos = refTowerGeos(T);
    const glass = new T.Mesh(refMerge(T, geos.glass), refFacade(T, w, RF.GLASS, 0.45));
    const crown = new T.Mesh(refMerge(T, geos.dark), refFacade(T, w, '#3b4544', 0.5));
    const metal = new T.Mesh(refMerge(T, geos.metal), w.surface({ color: '#aab3b9', roughness: 0.4, metalness: 0.6 }));
    for (const m of [glass, crown, metal]) { m.castShadow = m.receiveShadow = true; w.add(m); }
    const spire = w.surface({ color: '#b9bfc4', roughness: 0.35, metalness: 0.7 });
    const add = (geo, y) => { const m = new T.Mesh(geo, spire); m.position.y = y; m.castShadow = true; w.add(m); return m; };
    add(new T.CylinderGeometry(9, 9.5, 1.4, 48), 441); add(new T.CylinderGeometry(0.9, 2.4, 50, 24), 466);
    for (let i = 0; i < 9; i++) add(new T.CylinderGeometry(1.15, 1.15, 1.0, 20), 486 + i * 2.1);
    add(new T.CylinderGeometry(0.25, 0.9, 6, 12), 505);
    /* warm practicals: the crown lit from inside, an aviation light at the tip */
    for (const [y, I] of [[400, 1.2e4], [418, 0.9e4]]) for (const [x, z] of [[16, 16], [-16, 16], [16, -16], [-16, -16]]) {
      const L = new T.PointLight(0xffb870, I, 60, 2); L.position.set(x, y, z); w.add(L);
    }
    const tipLight = new T.Mesh(new T.SphereGeometry(0.9, 16, 10), w.glow('#ff3b2f', 6)); tipLight.position.y = 508.6; w.add(tipLight);
    /* rain near the lens: thin streaks slanting with the wind */
    const NR = 2400, rainMat = new T.MeshBasicMaterial({ color: new T.Color('#9fb3c8'), transparent: true, opacity: 0.22, depthWrite: false });
    const rain = w.instances(new T.BoxGeometry(0.03, 2.2, 0.03), rainMat, NR); rain.frustumCulled = false; rain.castShadow = rain.receiveShadow = false;
    { const Rr = rng(7), cp = CAM.from;
      for (let i = 0; i < NR; i++) {
        const x = cp[0] + (Rr() - 0.5) * 140, y = cp[1] + (Rr() - 0.5) * 140, z = cp[2] - 30 - Rr() * 140;
        rain.set(i, [x, y, z], [1, 0.8 + 0.5 * Rr(), 1], [0, 0, -0.35]);
      }
      rain.commit(); }
    return () => {};
  }, { film: { samples: 16, aperture: 0, exposure: 1.0, streak: 0, contrast: 1.16, near: 0.5, far: 9000 } });

  addScene('exterior', function (ctx, t) {
    view3d(ctx, world, t, () => CAM, { motion: 'still' });
  });
});
