'use strict';
/* WORKSHOP — reference still 5 (ref-workshop.jpg): an 1850s machine shop in the afternoon, lit only by its
   windows. What it shows: a period interior lit like a painting. Low sun comes through tall iron-framed
   windows, lays the window grid on the floorboards and shows as soft shafts in the dusty air; everything
   away from the light falls into warm shadow lifted by bounce. The room is built from what was really
   there: lime-washed brick, worn plank floor, timber roof, a belt-driven lathe under the line shaft, a
   bench with a vice and hand tools. Every material is matt or satin (brick, timber, painted cast iron,
   leather); only machined steel catches a highlight, because it would. */
(window.SCENE_DEFS = window.SCENE_DEFS || []).push(function () {
  const CAM = { from: [0.6, 1.45, 1.6], to: [-2.7, 1.25, -1.95], fov: 50 };
  const ROOM = { x0: -6, x1: 6, z0: -5, z1: 6, h: 5 };
  const WINS = [-3.3, -0.5, 2.3].map((z) => ({ z, w: 1.3, y0: 0.98, y1: 3.75 }));
  const SUN = new Float32Array([0.74, -0.55, -0.42]);               // the way the light travels: into the room, down, and away from us, so it lights the faces we see
  const world = world3d(async (T, w) => {
    const rig = await w.lightRig('studio-dark', { floor: false, key: 7.5, rim: 0, fill: 0.0, env: 0.18, keyDir: [-SUN[0] * 10, -SUN[1] * 10, -SUN[2] * 10], area: 9 });
    rig.backdrop.visible = false;
    rig.key.color.set('#ffc98f'); rig.key.shadow.camera.far = 40; rig.key.shadow.bias = -0.0005; rig.key.shadow.normalBias = 0.03; rig.key.shadow.mapSize.set(4096, 4096);
    w.scene.add(new T.HemisphereLight(new T.Color('#e8d2b8'), new T.Color('#5a3c26'), 0.22));    // what the room gives back: warm and low
    const lit = new T.PointLight(new T.Color('#ffc890'), 2.2, 11, 1); lit.position.set(-1.6, 2.6, 2.6); w.add(lit);    // the sunlit boards lighting the room back up, broad and soft
    const mk = (geo, mat, at, parent, rot) => { const m = new T.Mesh(geo, mat); if (at) m.position.set(...at); if (rot) m.rotation.set(...rot); m.castShadow = m.receiveShadow = true; (parent || w).add(m); return m; };
    /* ---- materials ---- */
    const brick = w.surface({ color: '#8a4a36', roughness: 0.9, glsl: { albedo: /* glsl */`
      vec2 uv = abs(N.x) > 0.5 ? P.zy : P.xy;
      float row = floor(uv.y / 0.075); vec2 b = vec2(uv.x / 0.23 + 0.5 * mod(row, 2.0), uv.y / 0.075);
      vec2 f = fract(b), id = floor(b);
      float mort = 1.0 - smoothstep(0.0, 0.06, min(min(f.x, 1.0 - f.x) * 3.0, min(f.y, 1.0 - f.y)));
      vec3 bc = mix(vec3(0.42, 0.18, 0.11), vec3(0.6, 0.32, 0.2), hash12(id)) * (0.8 + 0.3 * fbm4(uv * 30.0));
      vec3 c = mix(bc, vec3(0.62, 0.58, 0.5), mort);
      float wash = smoothstep(0.4, 0.66, fbm4(uv * 0.9) + 0.1 * (P.y - 1.2) + 0.16 * fbm4(uv * 5.0));       // old lime-wash, worn through low down
      vec3 lime = vec3(0.66, 0.61, 0.52) * (0.8 + 0.2 * fbm4(uv * 9.0)) * mix(0.82, 1.0, fbm4(uv * 2.5 + 7.0));   // dirty, uneven
      base = mix(c * 0.85, lime, wash * 0.85);
      base *= mix(0.72, 1.0, smoothstep(0.0, 0.9, P.y));                         // grime along the foot of the wall
      h = -0.006 * mort * (1.0 - wash);` } });
    const plank = w.surface({ color: '#6b4a30', roughness: 0.78, glsl: { albedo: /* glsl */`
      float lane = floor(P.z / 0.19), off = hash12(vec2(lane, 3.0)) * 4.0, seg = floor((P.x + off) / 2.6);
      vec2 id = vec2(lane, seg); float fz = fract(P.z / 0.19), fx = fract((P.x + off) / 2.6);
      float gap = 1.0 - smoothstep(0.0, 0.03, min(fz, 1.0 - fz)) * smoothstep(0.0, 0.004, min(fx, 1.0 - fx));
      float grain = fbm4(vec2(P.x * 1.2, P.z * 28.0) + id * 7.0);
      vec3 c = mix(vec3(0.2, 0.13, 0.08), vec3(0.36, 0.24, 0.14), hash12(id)) * (0.7 + 0.5 * grain) * mix(0.75, 1.05, fbm4(P.xz * 0.9 + 11.0));
      c = mix(c, c * vec3(1.2, 1.15, 1.05), smoothstep(0.5, 0.8, fbm4(P.xz * 0.6)) * 0.5);         // worn paths
      c = mix(c, vec3(0.12, 0.09, 0.07), smoothstep(0.66, 0.8, fbm4(P.xz * 1.1 + 4.0)) * 0.7);    // oil stains under the machines
      base = c * (1.0 - 0.75 * gap); rough = mix(0.8, 0.55, smoothstep(0.66, 0.8, fbm4(P.xz * 1.1 + 4.0)));
      h = -0.004 * gap + 0.0015 * grain;` } });
    const timber = w.surface({ color: '#3e2a1c', roughness: 0.82, glsl: { albedo: /* glsl */`
      vec3 q = abs(N.x) > 0.5 ? P.zyx : (abs(N.y) > 0.5 ? P.xzy : P.xyz);
      float g = fbm4(vec2(q.x * 1.5, q.y * 22.0) + q.z); base *= 0.7 + 0.55 * g; h = 0.002 * g;` } });
    const iron = w.surface({ color: '#4a5446', roughness: 0.6, glsl: { albedo: /* glsl */`
      base *= 0.85 + 0.25 * fbm4(P.xz * 9.0 + P.y * 7.0);
      float wear = smoothstep(0.62, 0.8, fbm4(P.xz * 24.0 + P.y * 17.0)) * smoothstep(0.5, 0.9, N.y);           // paint rubbed through to the iron on top faces
      base = mix(base, vec3(0.3, 0.29, 0.27), wear * 0.75); rough = mix(rough, 0.42, wear);
      base = mix(base, vec3(0.16, 0.12, 0.08), smoothstep(0.6, 0.82, fbm4(P.xy * 6.0 + P.zy * 5.0)) * 0.45);      // oil and grime
      base *= mix(0.62, 1.0, smoothstep(0.0, 0.55, P.y));                                                         // dirtier near the floor
      h = 0.0015 * fbm4(P.xy * 40.0 + P.z * 30.0);` } });   // painted cast iron: satin, worn and oily
    const steel = w.surface({ color: '#9aa1a3', roughness: 0.34, metalness: 0.85, glsl: { albedo: /* glsl */`base *= 0.85 + 0.2 * fbm4(P.xz * 30.0);` } });         // machined: the one bright metal
    const darkSteel = w.surface({ color: '#3a3c3e', roughness: 0.5, metalness: 0.7 });
    const brass = w.surface({ color: '#b08d4f', roughness: 0.42, metalness: 0.8 });
    const leather = w.surface({ color: '#5a3622', roughness: 0.62, side: T.DoubleSide, glsl: { albedo: /* glsl */`base *= 0.8 + 0.3 * fbm4(L.xy * 20.0);` } });
    const stone = w.surface({ color: '#a59d8c', roughness: 0.9, glsl: { albedo: /* glsl */`base *= 0.85 + 0.25 * fbm4(P.xz * 5.0 + P.y * 3.0);` } });
    /* ---- the room: floor, walls with deep window reveals, the roof ---- */
    mk(new T.BoxGeometry(14, 0.1, 13), plank, [0, -0.05, 0.5]);
    const WT = 0.45, xw = ROOM.x0 - WT / 2;
    { const zs = [ROOM.z0 - WT, ...WINS.flatMap((v) => [v.z - v.w / 2, v.z + v.w / 2]), ROOM.z1];
      for (let i = 0; i < zs.length; i += 2) mk(new T.BoxGeometry(WT, ROOM.h, zs[i + 1] - zs[i]), brick, [xw, ROOM.h / 2, (zs[i] + zs[i + 1]) / 2]);
      for (const v of WINS) {
        mk(new T.BoxGeometry(WT, v.y0, v.w), brick, [xw, v.y0 / 2, v.z]);
        mk(new T.BoxGeometry(WT, ROOM.h - v.y1, v.w), brick, [xw, (ROOM.h + v.y1) / 2, v.z]);
        mk(new T.BoxGeometry(WT + 0.12, 0.09, v.w + 0.16), stone, [xw + 0.06, v.y0 - 0.045, v.z]);          // the stone sill
      } }
    mk(new T.BoxGeometry(14, ROOM.h, WT), brick, [0, ROOM.h / 2, ROOM.z0 - WT / 2]);
    mk(new T.BoxGeometry(WT, ROOM.h, 13), brick, [ROOM.x1 + WT / 2, ROOM.h / 2, 0.5]);
    mk(new T.BoxGeometry(14, WT, 13), timber, [0, ROOM.h + WT / 2, 0.5]);
    for (let x = -5.25; x < 6; x += 1.5) mk(new T.BoxGeometry(0.24, 0.32, 11.2), timber, [x, ROOM.h - 0.16, 0.5]);    // joists
    mk(new T.BoxGeometry(12, 0.3, 0.3), timber, [0, ROOM.h - 0.47, ROOM.z0 + 0.15]);                                    // the wall plate the joists bear on
    mk(new T.BoxGeometry(0.3, 0.3, 11), timber, [ROOM.x0 + 0.15, ROOM.h - 0.47, 0.5]);
    /* ---- the windows: iron frames, glazing bars, glass blown out by the sun ---- */
    const frame = w.surface({ color: '#2a332c', roughness: 0.55 });
    const pane = w.surface({ color: '#d9d2c0', roughness: 0.3, glsl: { albedo: /* glsl */`
      float n = fbm4(P.zy * 6.0); emit = vec3(0.95, 0.82, 0.64) * (0.75 + 0.35 * n) * mix(0.85, 1.15, smoothstep(1.0, 3.8, P.y)); base *= 0.5;` } });
    for (const v of WINS) {
      const g = new T.Group(); g.position.set(ROOM.x0 - 0.3, (v.y0 + v.y1) / 2, v.z); w.add(g);
      const H = v.y1 - v.y0, gl = new T.Mesh(new T.PlaneGeometry(v.w, H), pane); gl.rotation.y = Math.PI / 2; gl.castShadow = false; g.add(gl);
      for (const k of [1, 2]) mk(new T.BoxGeometry(0.05, H, 0.035), frame, [0.01, 0, -v.w / 2 + k * v.w / 3], g);
      for (let k = 1; k < 6; k++) mk(new T.BoxGeometry(0.05, 0.035, v.w), frame, [0.01, -H / 2 + k * H / 6, 0], g);
      for (const s of [-1, 1]) { mk(new T.BoxGeometry(0.07, H, 0.07), frame, [0.01, 0, s * v.w / 2], g); mk(new T.BoxGeometry(0.07, 0.07, v.w), frame, [0.01, s * H / 2, 0], g); }
    }
    /* ---- light shafts: stacked soft slices along the sun's path from each window, dust in them ---- */
    { const d = new T.Vector3(SUN[0], SUN[1], SUN[2]).normalize(), NS = 64, LEN = 7.0, pos = [], uvs = [], ss = [], idx = [];
      for (const v of WINS) for (let k = 0; k < NS; k++) {
        const s = ((k + 0.5) / NS) * LEN, o = pos.length / 3;
        for (const [u, t] of [[0, 0], [1, 0], [1, 1], [0, 1]]) {
          const p = new T.Vector3(ROOM.x0, v.y0 + t * (v.y1 - v.y0), v.z - v.w / 2 + u * v.w).addScaledVector(d, s);
          pos.push(p.x, p.y, p.z); uvs.push(u, t); ss.push(s / LEN);
        }
        idx.push(o, o + 1, o + 2, o, o + 2, o + 3);
      }
      const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uvs, 2)); g.setAttribute('aS', new T.Float32BufferAttribute(ss, 1)); g.setIndex(idx);
      const m = new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending, fog: false,
        vertexShader: /* glsl */`attribute float aS; varying vec2 vUv; varying float vS; varying vec3 vP; void main(){ vUv = uv; vS = aS; vec4 wp = modelMatrix * vec4(position, 1.0); vP = wp.xyz; gl_Position = projectionMatrix * viewMatrix * wp; }`,
        fragmentShader: /* glsl */`varying vec2 vUv; varying float vS; varying vec3 vP;
          float h3(vec3 p){ p = fract(p * 0.1031); p += dot(p, p.zyx + 31.32); return fract((p.x + p.y) * p.z); }
          float n3(vec3 p){ vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
            return mix(mix(mix(h3(i), h3(i + vec3(1,0,0)), f.x), mix(h3(i + vec3(0,1,0)), h3(i + vec3(1,1,0)), f.x), f.y), mix(mix(h3(i + vec3(0,0,1)), h3(i + vec3(1,0,1)), f.x), mix(h3(i + vec3(0,1,1)), h3(i + vec3(1,1,1)), f.x), f.y), f.z); }
          void main(){
            float soft = 0.03 + vS * 0.1;
            float e = smoothstep(0.0, soft, vUv.x) * smoothstep(1.0, 1.0 - soft, vUv.x) * smoothstep(0.0, soft, vUv.y) * smoothstep(1.0, 1.0 - soft, vUv.y);
            float bars = 1.0 - 0.15 * (1.0 - smoothstep(0.0, 0.012 + vS * 0.05, abs(fract(vUv.x * 3.0) - 0.5) - 0.5 + 0.03)) * (1.0 - vS);
            float dust = 0.55 + 0.9 * n3(vP * 2.2 + vec3(0.0, 0.0, 0.0)) * n3(vP * 0.7 + 3.0);
            float a = e * bars * dust * pow(1.0 - vS, 1.3) * 0.024;
            gl_FragColor = vec4(vec3(1.0, 0.82, 0.58), a);           // additive: src * alpha
          }` });
      const beams = new T.Mesh(g, m); beams.renderOrder = 5; beams.castShadow = beams.receiveShadow = false; beams.frustumCulled = false; w.scene.add(beams);
      const Rg = rng(17), NM = 140, mote = w.instances(new T.SphereGeometry(1, 6, 4), new T.MeshBasicMaterial({ color: new T.Color(3.0, 2.4, 1.6), transparent: true, opacity: 0.3, blending: T.AdditiveBlending, depthWrite: false }), NM);
      mote.castShadow = mote.receiveShadow = false;
      for (let i = 0; i < NM; i++) { const v = WINS[i % 3], s = Rg() * LEN * 0.75; const p = new T.Vector3(ROOM.x0, v.y0 + Rg() * (v.y1 - v.y0), v.z - v.w / 2 + Rg() * v.w).addScaledVector(d, s);
        if (p.y < 0.1) { mote.set(i, [0, -10, 0], 0.0001); continue; } mote.set(i, [p.x, p.y, p.z], 0.0012 + Rg() * 0.0022); }
      mote.commit(); }
    /* ---- the line shaft along the beam, parallel to the lathe; a pulley over the headstock, the belt down to the cone ---- */
    const SY = ROOM.h - 0.95, LX = -2.6, LZ = -1.95, HZ = -0.85, BY = 0.92, BL = 2.3;
    const CX = LX + HZ;                                       // the cone pulley's x: the lathe's axis runs along x
    mk(new T.BoxGeometry(12.2, 0.36, 0.3), timber, [0, ROOM.h - 0.5, LZ]);                                            // the beam the shaft hangs from
    mk(new T.CylinderGeometry(0.04, 0.04, 11.5, 16), darkSteel, [0, SY, LZ], null, [0, 0, Math.PI / 2]);
    for (const x of [-5, -1.6, 1.6, 4.6]) {
      const hg = mk(new T.BoxGeometry(0.06, 0.42, 0.22), iron, [x, SY + 0.27, LZ]);
      mk(new T.TorusGeometry(0.075, 0.028, 10, 24), iron, [x, SY, LZ], null, [0, Math.PI / 2, 0]);
    }
    const PR = 0.34;
    mk(new T.CylinderGeometry(PR, PR, 0.15, 48), timber, [CX, SY, LZ], null, [0, 0, Math.PI / 2]);
    mk(new T.CylinderGeometry(PR + 0.012, PR + 0.012, 0.02, 48), iron, [CX - 0.08, SY, LZ], null, [0, 0, Math.PI / 2]);
    mk(new T.CylinderGeometry(PR + 0.012, PR + 0.012, 0.02, 48), iron, [CX + 0.08, SY, LZ], null, [0, 0, Math.PI / 2]);
    mk(new T.CylinderGeometry(0.07, 0.07, 0.22, 16), iron, [CX, SY, LZ], null, [0, 0, Math.PI / 2]);
    for (let k = 0; k < 6; k++) { const a = k * Math.PI / 3; mk(new T.BoxGeometry(0.03, PR * 1.9, 0.03), iron, [CX, SY, LZ], null, [a, 0, 0]); }
    /* ---- the lathe, axis along x: cast-iron bed on A-frame legs, headstock with a stepped cone, tailstock, carriage ---- */
    const lathe = new T.Group(); lathe.position.set(LX, 0, LZ); lathe.rotation.y = Math.PI / 2; w.add(lathe);   // local +z runs to world -x
    for (const s of [-1, 1]) mk(new T.BoxGeometry(0.08, 0.16, BL), iron, [s * 0.11, BY, 0], lathe);
    for (const s of [-1, 1]) mk(new T.BoxGeometry(0.03, 0.012, BL), steel, [s * 0.11, BY + 0.086, 0], lathe);
    for (const z of [-0.9, 0, 0.9]) mk(new T.BoxGeometry(0.3, 0.05, 0.05), iron, [0, BY - 0.06, z], lathe);           // cross-ribs
    for (const z of [-0.95, 0.95]) {
      const leg = new T.Shape(); leg.moveTo(-0.32, 0); leg.lineTo(0.32, 0); leg.lineTo(0.32, 0.05); leg.quadraticCurveTo(0.14, 0.3, 0.15, BY - 0.08); leg.lineTo(-0.15, BY - 0.08); leg.quadraticCurveTo(-0.14, 0.3, -0.32, 0.05); leg.lineTo(-0.32, 0);
      const hole = new T.Path(); hole.moveTo(-0.17, 0.12); hole.quadraticCurveTo(0, 0.2, 0.17, 0.12); hole.quadraticCurveTo(0.06, 0.4, 0.06, BY - 0.24); hole.lineTo(-0.06, BY - 0.24); hole.quadraticCurveTo(-0.06, 0.4, -0.17, 0.12);
      leg.holes.push(hole);
      const lg = new T.ExtrudeGeometry(leg, { depth: 0.07, bevelEnabled: true, bevelSize: 0.012, bevelThickness: 0.012, bevelSegments: 2, curveSegments: 16 }); lg.translate(0, 0, -0.035);
      mk(lg, iron, [0, 0, z], lathe);
    }
    mk(new T.BoxGeometry(0.5, 0.03, 1.7), iron, [0, 0.32, 0], lathe);                                                 // chip tray between the legs
    // headstock: a rounded casting with two bearing caps
    const hsShape = new T.Shape(); hsShape.moveTo(-0.17, 0); hsShape.lineTo(0.17, 0); hsShape.lineTo(0.15, 0.24); hsShape.quadraticCurveTo(0.15, 0.4, 0, 0.42); hsShape.quadraticCurveTo(-0.15, 0.4, -0.15, 0.24); hsShape.lineTo(-0.17, 0);
    for (const z of [HZ - 0.19, HZ + 0.19]) { const hg = new T.ExtrudeGeometry(hsShape, { depth: 0.07, bevelEnabled: true, bevelSize: 0.01, bevelThickness: 0.01, bevelSegments: 2 }); hg.translate(0, 0, -0.035); mk(hg, iron, [0, BY + 0.08, z], lathe);
      mk(new T.CylinderGeometry(0.06, 0.06, 0.1, 24), iron, [0, BY + 0.5, z], lathe, [Math.PI / 2, 0, 0]); }
    mk(new T.BoxGeometry(0.34, 0.1, 0.5), iron, [0, BY + 0.13, HZ], lathe);
    const cone = new T.Mesh(new T.LatheGeometry([[0, -0.16], [0.085, -0.16], [0.085, -0.085], [0.115, -0.085], [0.115, -0.005], [0.145, -0.005], [0.145, 0.075], [0.175, 0.075], [0.175, 0.155], [0, 0.155]].map(([r, y]) => new T.Vector2(r, y)), 48), iron);
    cone.rotation.x = -Math.PI / 2; cone.position.set(0, BY + 0.5, HZ); cone.castShadow = cone.receiveShadow = true; lathe.add(cone);   // the big step toward the shaft pulley's side
    mk(new T.CylinderGeometry(0.028, 0.028, 0.62, 16), steel, [0, BY + 0.5, HZ + 0.12], lathe, [Math.PI / 2, 0, 0]);
    mk(new T.CylinderGeometry(0.15, 0.15, 0.05, 40), darkSteel, [0, BY + 0.5, HZ + 0.44], lathe, [Math.PI / 2, 0, 0]);  // faceplate / chuck
    for (let k = 0; k < 3; k++) { const a = k * 2.094; mk(new T.BoxGeometry(0.03, 0.06, 0.05), darkSteel, [Math.cos(a) * 0.07, BY + 0.5 + Math.sin(a) * 0.07, HZ + 0.49], lathe, [0, 0, a]); }
    mk(new T.CylinderGeometry(0.035, 0.035, 0.95, 24), brass, [0, BY + 0.5, HZ + 0.98], lathe, [Math.PI / 2, 0, 0]);    // the work: a brass bar
    // tailstock
    mk(new T.BoxGeometry(0.24, 0.12, 0.32), iron, [0, BY + 0.14, 0.8], lathe);
    const ts = new T.ExtrudeGeometry(hsShape, { depth: 0.24, bevelEnabled: true, bevelSize: 0.01, bevelThickness: 0.01, bevelSegments: 2 }); ts.translate(0, 0, -0.12); mk(ts, iron, [0, BY + 0.1, 0.8], lathe, null).scale.set(0.75, 0.95, 1);
    mk(new T.CylinderGeometry(0.026, 0.026, 0.32, 16), steel, [0, BY + 0.5, 0.56], lathe, [Math.PI / 2, 0, 0]);
    mk(new T.ConeGeometry(0.026, 0.05, 16), steel, [0, BY + 0.5, 0.375], lathe, [-Math.PI / 2, 0, 0]);
    mk(new T.CylinderGeometry(0.016, 0.016, 0.16, 10), darkSteel, [0, BY + 0.5, 1.02], lathe, [Math.PI / 2, 0, 0]);
    mk(new T.TorusGeometry(0.075, 0.012, 8, 28), darkSteel, [0, BY + 0.5, 1.1], lathe);                                  // handwheel
    for (let k = 0; k < 3; k++) mk(new T.BoxGeometry(0.008, 0.15, 0.008), darkSteel, [0, BY + 0.5, 1.1], lathe, [0, 0, k * 2.094]);
    // carriage and slide rest with the cutting tool against the bar
    mk(new T.BoxGeometry(0.4, 0.06, 0.22), iron, [0, BY + 0.12, 0.1], lathe);
    mk(new T.BoxGeometry(0.22, 0.06, 0.14), iron, [0.05, BY + 0.18, 0.1], lathe);
    mk(new T.BoxGeometry(0.08, 0.09, 0.08), darkSteel, [0.1, BY + 0.255, 0.1], lathe);
    mk(new T.BoxGeometry(0.16, 0.02, 0.02), steel, [0.03, BY + 0.31, 0.1], lathe).position.y = BY + 0.5 - 0.035 - 0.01;
    mk(new T.CylinderGeometry(0.012, 0.012, 2.1, 10), darkSteel, [0.17, BY - 0.02, 0], lathe, [Math.PI / 2, 0, 0]);        // lead screw
    mk(new T.CylinderGeometry(0.06, 0.06, 0.02, 24), darkSteel, [0.3, BY + 0.12, 0.1], lathe, [0, 0, Math.PI / 2]);      // apron wheel
    // the belt: two straight runs from the shaft pulley down to the cone's big step
    { const top = new T.Vector3(CX, SY, LZ), bot = new T.Vector3(CX - 0.1, BY + 0.5, LZ);
      for (const s of [-1, 1]) {
        const a = top.clone().add(new T.Vector3(0, 0, s * PR)), b = bot.clone().add(new T.Vector3(0, 0, s * 0.175)), len = a.distanceTo(b);
        const belt = mk(new T.BoxGeometry(0.075, len, 0.008), leather, [(a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2]);
        const yA = b.clone().sub(a).normalize(), xA = new T.Vector3(1, 0, 0).addScaledVector(yA, -yA.x).normalize(), zA = new T.Vector3().crossVectors(xA, yA);
        belt.setRotationFromMatrix(new T.Matrix4().makeBasis(xA, yA, zA));                    // width across the pulley face, along the shaft
      } }
    // shavings on the chip tray and a few on the floor
    { const Rg = rng(5), NC = 90, curls = w.instances(new T.TorusGeometry(0.014, 0.0025, 4, 10, 4.5), brass, NC);
      for (let i = 0; i < NC; i++) { const onTray = i < 60; curls.set(i, [LX + (Rg() - 0.5) * 0.9, onTray ? 0.34 + Rg() * 0.01 : 0.004, LZ + (Rg() - 0.5) * (onTray ? 0.35 : 0.8)], 0.6 + Rg() * 0.8, [Rg() * 6, Rg() * 6, Rg() * 6]); }
      curls.commit(); }
    /* ---- the bench under the windows, where the light is: a thick top, a vice, hand tools ---- */
    const BX = ROOM.x0 + 0.38, BT = 0.88;
    mk(new T.BoxGeometry(0.72, 0.08, 7.8), timber, [BX, BT - 0.04, -0.6]);
    mk(new T.BoxGeometry(0.05, 0.18, 7.8), timber, [BX + 0.36, BT - 0.12, -0.6]);                                        // front apron
    for (const z of [-4.3, -1.9, 0.9, 3.1]) for (const dx of [-0.26, 0.26]) mk(new T.BoxGeometry(0.1, BT - 0.08, 0.1), timber, [BX + dx, (BT - 0.08) / 2, z]);
    mk(new T.BoxGeometry(0.6, 0.04, 7.6), timber, [BX, 0.16, -0.6]);
    { const vz = -1.35, vx = BX + 0.36;
      mk(new T.BoxGeometry(0.14, 0.16, 0.24), iron, [vx - 0.02, BT + 0.08, vz]); mk(new T.BoxGeometry(0.07, 0.15, 0.24), iron, [vx + 0.14, BT + 0.075, vz]);
      mk(new T.BoxGeometry(0.012, 0.03, 0.22), steel, [vx + 0.055, BT + 0.15, vz]); mk(new T.BoxGeometry(0.012, 0.03, 0.22), steel, [vx + 0.095, BT + 0.15, vz]);
      mk(new T.CylinderGeometry(0.014, 0.014, 0.34, 10), steel, [vx + 0.16, BT + 0.06, vz], null, [0, 0, Math.PI / 2]);
      mk(new T.CylinderGeometry(0.01, 0.01, 0.26, 8), steel, [vx + 0.33, BT + 0.06, vz], null, [Math.PI / 2, 0, 0]);
      mk(new T.BoxGeometry(0.1, 0.03, 0.04), brass, [vx + 0.075, BT + 0.17, vz]); }                                     // a brass part in the jaws
    { const tx = BX + 0.12;
      const hm = new T.Group(); hm.position.set(tx, BT + 0.018, -0.35); hm.rotation.y = 0.5; w.add(hm);
      mk(new T.CylinderGeometry(0.013, 0.016, 0.32, 10), timber, [0, 0, 0], hm, [0, 0, Math.PI / 2]); mk(new T.BoxGeometry(0.036, 0.036, 0.12), darkSteel, [0.16, 0.004, 0], hm);
      for (let i = 0; i < 3; i++) { const f = new T.Group(); f.position.set(tx - 0.05 + i * 0.06, BT + 0.006, 0.45 + i * 0.05); f.rotation.y = 0.2 * i - 0.25; w.add(f);
        mk(new T.BoxGeometry(0.2, 0.008, 0.022), darkSteel, [0, 0, 0], f); mk(new T.CylinderGeometry(0.012, 0.014, 0.1, 8), timber, [-0.15, 0.006, 0], f, [0, 0, Math.PI / 2]); }
      const sq = new T.Group(); sq.position.set(tx + 0.05, BT + 0.003, 1.3); sq.rotation.y = -0.4; w.add(sq);
      mk(new T.BoxGeometry(0.28, 0.006, 0.025), steel, [0, 0, 0], sq); mk(new T.BoxGeometry(0.03, 0.012, 0.16), timber, [-0.125, 0.003, 0.07], sq);
      const cal = new T.Group(); cal.position.set(tx, BT + 0.004, -2.4); cal.rotation.y = 0.9; w.add(cal);
      for (const s of [-1, 1]) mk(new T.TorusGeometry(0.08, 0.005, 6, 20, Math.PI * 0.9), darkSteel, [0, 0, s * 0.012], cal, [Math.PI / 2, 0, s * 0.2]);
      for (let i = 0; i < 5; i++) mk(new T.CylinderGeometry(0.008, 0.008, 0.02, 8), brass, [tx + 0.1 + (i % 2) * 0.03, BT + 0.01, 2.0 + i * 0.035]); }   // turned brass pins
    /* ---- tools hung on the piers between the windows ---- */
    for (const pz of [-1.9, 0.9]) {
      mk(new T.BoxGeometry(0.04, 0.07, 1.15), timber, [ROOM.x0 + 0.02, 2.17, pz]);                                  // a batten; the tools hang on the lime-wash
      const Rg = rng(23 + pz * 10);
      for (let i = 0; i < 6; i++) {
        const z = pz - 0.42 + i * 0.17, len = 0.24 + Rg() * 0.28, y0 = 2.16;
        mk(new T.CylinderGeometry(0.007, 0.007, 0.05, 6), darkSteel, [ROOM.x0 + 0.055, y0, z], null, [0, 0, Math.PI / 2]);
        if (i % 3 === 0) { mk(new T.CylinderGeometry(0.012, 0.014, len, 8), timber, [ROOM.x0 + 0.07, y0 - len / 2, z]); mk(new T.BoxGeometry(0.03, 0.03, 0.1), darkSteel, [ROOM.x0 + 0.07, y0 - len, z]); }
        else if (i % 3 === 1) mk(new T.TorusGeometry(0.06 + Rg() * 0.03, 0.007, 6, 20, Math.PI * 1.4), darkSteel, [ROOM.x0 + 0.06, y0 - 0.1, z], null, [0, Math.PI / 2, Math.PI * 0.3]);
        else mk(new T.BoxGeometry(0.012, len, 0.03), darkSteel, [ROOM.x0 + 0.07, y0 - len / 2, z]);
      }
    }
    /* ---- the back wall: a shelf of tins and jars, a grindstone in its trough, crates ---- */
    mk(new T.BoxGeometry(2.6, 0.04, 0.3), timber, [-3.2, 2.1, ROOM.z0 + 0.15]);
    mk(new T.BoxGeometry(2.6, 0.04, 0.3), timber, [-3.2, 1.55, ROOM.z0 + 0.15]);
    { const Rg = rng(31), tin = w.surface({ color: '#5c4a32', roughness: 0.6, metalness: 0.3 }), jar = w.surface({ color: '#5e6a50', roughness: 0.45 });
      for (const sy of [1.57, 2.12]) for (let i = 0; i < 9; i++) { if (Rg() < 0.2) continue; const r = 0.045 + Rg() * 0.04, hh = 0.09 + Rg() * 0.14; mk(new T.CylinderGeometry(r, r, hh, 20), Rg() < 0.7 ? tin : jar, [-4.3 + i * 0.27, sy + hh / 2, ROOM.z0 + 0.15]); } }
    { const gs = new T.Group(); gs.position.set(-1.9, 0, -4.0); gs.rotation.y = 0.35; w.add(gs);
      mk(new T.CylinderGeometry(0.46, 0.46, 0.13, 48), stone, [0, 0.62, 0], gs, [0, 0, Math.PI / 2]);
      mk(new T.CylinderGeometry(0.025, 0.025, 0.7, 10), darkSteel, [0, 0.62, 0], gs, [0, 0, Math.PI / 2]);
      mk(new T.BoxGeometry(0.03, 0.2, 0.03), darkSteel, [0.34, 0.52, 0], gs); mk(new T.CylinderGeometry(0.014, 0.014, 0.14, 8), timber, [0.4, 0.42, 0], gs, [0, 0, Math.PI / 2]);
      mk(new T.BoxGeometry(0.4, 0.22, 0.7), timber, [0, 0.3, 0], gs);
      for (const s of [-1, 1]) { mk(new T.BoxGeometry(0.06, 0.62, 0.08), timber, [s * 0.2, 0.62, 0], gs); for (const dz of [-0.3, 0.3]) mk(new T.BoxGeometry(0.07, 0.2, 0.07), timber, [s * 0.15, 0.1, dz], gs); } }
    mk(new T.BoxGeometry(0.7, 0.5, 0.5), timber, [-4.9, 0.25, -4.55], null, [0, 0.3, 0]);
    mk(new T.BoxGeometry(0.5, 0.4, 0.45), timber, [-4.85, 0.7, -4.5], null, [0, 0.1, 0]);
    /* a hand-cranked pillar drill against the back wall */
    { const dr = new T.Group(); dr.position.set(-0.9, 0, -4.55); dr.rotation.y = -0.15; w.add(dr);
      mk(new T.BoxGeometry(0.5, 0.06, 0.5), iron, [0, 0.03, 0], dr);
      mk(new T.CylinderGeometry(0.06, 0.075, 1.9, 24), iron, [0, 0.98, -0.1], dr);
      mk(new T.BoxGeometry(0.36, 0.04, 0.3), iron, [0, 0.82, 0.14], dr); mk(new T.CylinderGeometry(0.05, 0.05, 0.1, 16), iron, [0, 0.78, -0.02], dr);
      mk(new T.BoxGeometry(0.1, 0.14, 0.42), iron, [0, 1.75, 0.08], dr);
      mk(new T.CylinderGeometry(0.02, 0.02, 0.55, 12), steel, [0, 1.42, 0.26], dr);
      mk(new T.CylinderGeometry(0.004, 0.012, 0.12, 8), steel, [0, 1.09, 0.26], dr);
      mk(new T.TorusGeometry(0.22, 0.015, 8, 36), iron, [0.1, 1.62, 0.12], dr, [0, Math.PI / 2, 0]);
      for (let k = 0; k < 4; k++) mk(new T.BoxGeometry(0.012, 0.44, 0.012), iron, [0.1, 1.62, 0.12], dr, [k * Math.PI / 4, 0, 0]);
      mk(new T.CylinderGeometry(0.015, 0.015, 0.12, 8), timber, [0.16, 1.84, 0.12], dr, [0, 0, Math.PI / 2]); }
    /* a stool at the edge of the frame, out of the line to the lathe's bed */
    const stoolG = new T.Group(); { const st = stoolG; st.position.set(-0.59, 0, -0.56); w.add(st);
      mk(new T.CylinderGeometry(0.19, 0.19, 0.05, 24), timber, [0, 0.66, 0], st);
      for (let i = 0; i < 3; i++) { const a = i * 2.094; mk(new T.CylinderGeometry(0.02, 0.025, 0.68, 8), timber, [Math.cos(a) * 0.12, 0.33, Math.sin(a) * 0.12], st, [Math.sin(a) * 0.12, 0, -Math.cos(a) * 0.12]); } }
    w.contact([lathe], { size: [3.0, 1.6], darkness: 1.3, opacity: 0.6, static: true });
    /* in front: a packing crate with a spare gear wheel leaning on it, so the near floor has something to hold the eye */
    const crate = new T.Group(); crate.position.set(-2.55, 0, 0.05); crate.rotation.y = 0.55; crate.scale.setScalar(0.85); w.add(crate);
    mk(new T.BoxGeometry(0.7, 0.55, 0.55), timber, [0, 0.275, 0], crate);
    for (const y of [0.06, 0.49]) mk(new T.BoxGeometry(0.72, 0.07, 0.57), timber, [0, y, 0], crate);
    for (const x of [-0.31, 0.31]) mk(new T.BoxGeometry(0.07, 0.55, 0.57), timber, [x, 0.275, 0], crate);
    mk(new T.BoxGeometry(0.42, 0.32, 0.38), timber, [0.04, 0.71, 0.0], crate, [0, -0.45, 0]);
    { const gear = new T.Group(); gear.position.set(0.12, 0.4, 0.38); gear.rotation.set(-0.22, 0, 0); crate.add(gear);
      /* the rim is a ring, not a disc: the light and the floor show between its spokes */
      const rimS = new T.Shape(); rimS.absarc(0, 0, 0.33, 0, TAU, false);
      const hole = new T.Path(); hole.absarc(0, 0, 0.27, 0, TAU, true); rimS.holes.push(hole);
      const rg = new T.ExtrudeGeometry(rimS, { depth: 0.06, bevelEnabled: true, bevelSize: 0.006, bevelThickness: 0.006, bevelSegments: 2, curveSegments: 56 }); rg.translate(0, 0, -0.03);
      mk(rg, iron, null, gear);
      for (let k = 0; k < 16; k++) { const a = k * TAU / 16; mk(new T.BoxGeometry(0.08, 0.07, 0.06), iron, [Math.cos(a) * 0.35, Math.sin(a) * 0.35, 0], gear, [0, 0, a]); }
      mk(new T.CylinderGeometry(0.075, 0.075, 0.13, 24), iron, null, gear, [Math.PI / 2, 0, 0]);
      for (let k = 0; k < 5; k++) mk(new T.BoxGeometry(0.045, 0.22, 0.04), iron, [Math.cos(k * TAU / 5) * 0.17, Math.sin(k * TAU / 5) * 0.17, 0], gear, [0, 0, k * TAU / 5 - Math.PI / 2]); }
    w.contact([crate], { size: [1.3, 1.3], darkness: 1.3, opacity: 0.6, static: true });
    w.contact([stoolG], { size: [0.7, 0.7], darkness: 1.3, opacity: 0.6, static: true });
    return () => {};
  }, { film: { samples: 16, aperture: 0.016, focus: 4.85, near: 0.05, far: 80, bloom: 0.16, threshold: 1.3, vignette: 0.38 } });

  addScene('workshop', function (ctx, t) {
    view3d(ctx, world, t, () => CAM, { motion: 'still' });
  });
});
