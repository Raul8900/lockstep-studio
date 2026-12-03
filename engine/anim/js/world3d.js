'use strict';
/* =====================================================================
   world3d.js — 3D worlds in the frame, built with three.js (MIT; loaded
   only when a video builds one). Models, skies and textures come from the
   video's media/ (lockstep find … model / hdri / texture, then take), or
   are built from three.js shapes in the video's own code.

   Setup (once, in a scene's setup code). The builder runs at boot, after the
   media has loaded; it may await models, and returns the world's update
   function, called with the time before every render:

     const lab = world3d(async (T, w) => {            // T: three.js, w: this world
       w.sky('studio');                                 // media/studio.hdr; or w.room() — soft studio light, no file
       w.ground({ color: '#2a2f36' });                  // a floor that catches shadows ({ shadowOnly: true } over a photo)
       w.sun({ dir: [3, 6, 2], intensity: 2.2 });
       const bot = await w.model('robot', { height: 1.8 });       // media/robot.glb, scaled and stood on the floor
       const dish = w.add(new T.Mesh(new T.CylinderGeometry(1, 1, 0.12, 64), w.glass()));
       return (t) => {                                  // pure function of t: set every pose from t
         bot.act(t, [[0, 'Idle'], [c.walk, 'Walking'], [c.wave, 'Wave']]);   // clips by start time, blended
         bot.object.position.x = lerp(-2, 0, tw(t, c.walk, c.walk + 2));
       };
     });

   Draw (every frame):
     view3d(ctx, lab, t, { from: [0, 1.6, 6], to: [0, 1, 0], fov: 35 });
     view3d(ctx, lab, t, camPath(t, [[c.a, { from: [0, 2, 8], to: [0, 1, 0] }], [c.b, { from: [2, 1.4, 3], to: [0, 1.2, 0] }]]));
     view3d(ctx, lab, t, orbit(t, { center: [0, 1, 0], radius: 5, height: 1.8, speed: 0.15 }));

   A film world (world3d(build, { film: { … } }), film3d.js) is rendered many times a frame for
   motion blur, depth of field and anti-aliasing, with fog, bloom, tone mapping and grain; its
   camera may be a function of t, so the camera moves inside the shutter too.

   A world is drawn with a transparent background unless it has a sky, a background colour
   (w.background('#101418')) — so a 3D object can stand in
   a photograph: draw photo() first, then view3d() over it.
   ===================================================================== */

const WORLDS = [];
let T3 = null;                        // the three.js module, once loaded
const _3 = { renderer: null, canvas: null, pmrem: null, gltf: new Map(), hdr: new Map(), tex: new Map(), room: null };

function world3d(build, o = {}) {
  if (window.READY) throw new Error('world3d() called after loading: build worlds in a scene\'s setup code, not in its draw function');
  const w = { build, o, scene: null, camera: null, update: null, ready: false, opaque: false, mixers: [] };
  WORLDS.push(w);
  return w;
}

function _mediaFile(name, ext) {
  const c = CREDITS[name];
  if (c && c.file) return 'project/media/' + c.file;
  return `project/media/${name}${ext}`;
}

/* the API a builder gets as w */
function _worldAPI(w) {
  const T = T3, scene = w.scene;
  return {
    T, scene,
    add(obj) { scene.add(obj); return obj; },
    background(color) { scene.background = new T.Color(COL[color] || color); w.opaque = true; },
    fog(color, near = 8, far = 40) { scene.fog = new T.Fog(new T.Color(COL[color] || color), near, far); },
    /* image-based light (and the background, unless o.background === false) from an HDRI in media/ */
    async sky(name, so = {}) {
      let hdr = _3.hdr.get(name);
      if (!hdr) {
        const file = _mediaFile(name, '.hdr');
        const tex = await new T.HDRLoader().loadAsync(file).catch(() => { throw new Error(`no sky ${file} — take one with: lockstep find <video> hdri "…"`); });
        tex.mapping = T.EquirectangularReflectionMapping;
        hdr = { tex, env: _3.pmrem.fromEquirectangular(tex).texture };
        _3.hdr.set(name, hdr);
      }
      scene.environment = hdr.env;
      scene.environmentIntensity = so.intensity == null ? 1 : so.intensity;
      if (so.rotate) scene.environmentRotation.y = so.rotate;
      if (so.background !== false) {
        scene.background = hdr.tex; w.opaque = true;
        scene.backgroundBlurriness = so.blur || 0;
        scene.backgroundIntensity = so.backgroundIntensity == null ? 1 : so.backgroundIntensity;
        if (so.rotate) scene.backgroundRotation.y = so.rotate;
      }
    },
    /* soft, even studio light with no file (three.js RoomEnvironment) */
    room(intensity = 1) {
      if (!_3.room) _3.room = _3.pmrem.fromScene(new T.RoomEnvironment(), 0.04).texture;
      scene.environment = _3.room; scene.environmentIntensity = intensity;
    },
    /* a directional light with soft shadows; dir: where the light comes from */
    sun(so = {}) {
      const L = new T.DirectionalLight(new T.Color(COL[so.color] || so.color || '#ffffff'), so.intensity == null ? 2 : so.intensity);
      const d = so.dir || [3, 6, 2];
      L.position.set(d[0], d[1], d[2]);
      if (so.shadow !== false) {
        L.castShadow = true;
        const s = so.area || 6;
        Object.assign(L.shadow.camera, { left: -s, right: s, top: s, bottom: -s, near: 0.1, far: 60 });
        L.shadow.mapSize.set(2048, 2048); L.shadow.bias = -0.0004; L.shadow.normalBias = 0.02; L.shadow.radius = 4;
      }
      scene.add(L); scene.add(L.target);
      return L;
    },
    ambient(color = '#ffffff', intensity = 0.4) { const L = new T.HemisphereLight(new T.Color(COL[color] || color), 0x202020, intensity); scene.add(L); return L; },
    /* a floor: o.color, o.size (60), o.shadowOnly (only the shadows show: for a world over a photo) */
    ground(go = {}) {
      const m = go.shadowOnly ? new T.ShadowMaterial({ opacity: go.opacity == null ? 0.35 : go.opacity })
        : new T.MeshStandardMaterial({ color: new T.Color(COL[go.color] || go.color || '#30343a'), roughness: go.roughness == null ? 0.9 : go.roughness });
      const g = new T.Mesh(new T.PlaneGeometry(go.size || 60, go.size || 60), m);
      g.rotation.x = -Math.PI / 2; g.receiveShadow = true; g.position.y = go.y || 0;
      scene.add(g);
      return g;
    },
    /* ---------- lighting presets: a whole lit stage in one call, so no shot starts in a flat void ----------
       await w.lightRig('studio-dark', o)      objects and mechanisms: a graded dark backdrop with a glow behind the
                                               hero, warm key, cool rim at 1.5-2x the key, a dark floor that fades out
       await w.lightRig('golden-exterior', o)  landscapes, harbours, towers: a low warm sun in a physical sky with haze
       await w.lightRig('night-practical', o)  storms, cities, interiors at night: deep blue, a cool moon rim; add
                                               your own practicals (w.lights, w.glow) for the warm points
       o: key, rim, fill (intensities), keyDir, rimDir ([x, y, z] where each light comes from; default: key front-left
       and high, rim behind and right of a camera on +z), tint (the backdrop's colour), glow ([x, y, z]: the backdrop's
       bright patch, default behind the hero), floor (false for none, or a colour), area (shadow box half-size),
       pool (a soft pool of light on the floor round the hero; see below), hdri (a media/ HDRI name for reflections instead of the code-built studio: softboxes at the key and rim), env (reflection strength),
       sun (golden-exterior: direction to the sun), atmosphere (golden-exterior: settings for its sky; night-practical:
       true or settings, for a physical night or storm sky with cloud instead of the backdrop, as an exterior needs),
       reach (sky presets: how far the key and rim stand off, ~ the scene's size; 80). In a film world each preset also sets the grade (bloom,
       vignette, contrast …) under whatever the world's own film settings say.
       Returns { key, rim, fill, backdrop, floor } to animate (key.intensity, rim.color …). */
    async lightRig(name, ro = {}) {
      const P = {
        'studio-dark': { top: '#0d1219', bottom: '#030405', glowCol: '#262d38', key: 3.2, keyCol: '#ffd2a6', rim: 5.5, rimCol: '#cfe0ff', fill: 0.06, env: 1.0,
          film: { bloom: 0.12, threshold: 1.6, vignette: 0.32, contrast: 1.08, saturation: 1.04 } },
        'golden-exterior': { key: 5.0, keyCol: '#ffb874', rim: 0.6, rimCol: '#b9cdf0', fill: 0.2, env: 0.9,
          film: { bloom: 0.12, threshold: 2.2, vignette: 0.24, contrast: 1.05, saturation: 1.06 } },
        'night-practical': { top: '#0b1424', bottom: '#020308', glowCol: '#10203a', key: 0.5, keyCol: '#7f96c8', rim: 2.6, rimCol: '#a9c4ff', fill: 0.1, env: 0.5,
          film: { bloom: 0.12, threshold: 1.2, vignette: 0.36, contrast: 1.1, saturation: 1.0 } },
      }[name];
      if (!P) throw new Error(`lightRig: no preset "${name}"; there are studio-dark, golden-exterior, night-practical`);
      if (w.o.film) w.o.film = Object.assign({}, P.film, w.o.film === true ? {} : w.o.film);
      const api = this, out = {};
      /* reflections: an HDRI if one is named, else the code-built room, dimmed */
      if (ro.hdri) await api.sky(ro.hdri, { background: false, intensity: ro.env == null ? P.env : ro.env, rotate: ro.hdriRotate });
      const skyLit = !!api.atmosphere && (name === 'golden-exterior' || !!ro.atmosphere);
      if (!ro.hdri && !skyLit) {
        /* a photo studio as the reflection: a dark room with a softbox where the key is, a strip light where the
           rim is and a dim panel overhead, so metal and glass show bright shaped highlights on dark (a generic
           bright room would light every surface the same and flatten the frame) */
        const es = new T.Scene(), dark = new T.Color(P.bottom).lerp(new T.Color(P.top), 0.5);
        es.background = dark;
        const box = (dir, w, h, col, k) => {
          const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: new T.Color(col).multiplyScalar(k), side: T.DoubleSide }));
          const v = new T.Vector3(...dir).normalize().multiplyScalar(10); m.position.copy(v); m.lookAt(0, 0, 0); es.add(m);
        };
        const kd = ro.keyDir || [-4, 7, 5], rd = ro.rimDir || [5, 4, -7];
        box(kd, 7, 5, P.keyCol, 6); box(rd, 2.2, 9, P.rimCol, 7); box([0, 1, 0.01], 8, 8, '#ffffff', 0.6);
        box([-kd[0], 0.4, -kd[2]], 5, 3, P.rimCol, 0.5);                       // a faint bounce card opposite the key
        scene.environment = _3.pmrem.fromScene(es, 0.02).texture; scene.environmentIntensity = ro.env == null ? P.env : ro.env;
      }
      if (skyLit) {
        /* a physical sky instead of the backdrop: the golden sun, or (night-practical with o.atmosphere) a storm
           or night sky lit from behind the cloud by a dim moon; the lights keep the preset's colours */
        const night = name !== 'golden-exterior', sd = ro.sun || (night ? [0.6, 0.18, -0.8] : [-0.45, 0.1, -1]);
        const base = night
          ? { sun: sd, sunColor: [0.9, 1.0, 1.25], zenith: [0.006, 0.010, 0.022], horizon: [0.05, 0.065, 0.10], ground: [0.01, 0.012, 0.016],
              sunSize: 0.01, clouds: 0.9, cloudHeight: 1100, cloudScale: 650, wind: [0.03, 0.012], stars: 0,
              haze: { density: 0.0005, falloff: 0.0016, tint: [0.45, 0.52, 0.66], sunScatter: 0.002 } }
          : { sun: sd, sunColor: [10, 5.4, 2.4], zenith: [0.05, 0.13, 0.36], horizon: [1.0, 0.7, 0.45], ground: [0.1, 0.08, 0.06],
              sunSize: 0.012, clouds: 0.3, haze: { density: 0.0006, falloff: 0.01, tint: [1.0, 0.82, 0.64], sunScatter: 0.012 } };
        await api.atmosphere(Object.assign(base, { env: ro.env == null ? P.env : ro.env }, ro.atmosphere === true ? {} : (ro.atmosphere || {})));
        const L = Math.hypot(...sd), d = sd.map((x) => (x / L) * (ro.reach || 80));
        out.key = api.sun({ dir: ro.keyDir || d, intensity: ro.key == null ? P.key : ro.key, color: P.keyCol, area: ro.area || 20 });
        out.key.shadow.mapSize.set(4096, 4096); out.key.shadow.camera.far = Math.max(200, (ro.reach || 80) * 2.5);
        out.rim = api.sun({ dir: ro.rimDir || [-d[0], Math.abs(d[1]) + (ro.reach || 80) * 0.5, -d[2]], intensity: ro.rim == null ? P.rim : ro.rim, color: P.rimCol, shadow: false });
        out.fill = api.ambient(night ? '#6f84aa' : '#bcd0ec', ro.fill == null ? P.fill : ro.fill);
        return out;
      }
      /* the backdrop: a dome that follows the camera, graded from tint at the top to near-black at the
         floor line, with a soft glow round one direction (behind the hero) */
      const top = new T.Color(ro.tint ? (COL[ro.tint] || ro.tint) : P.top), bot = new T.Color(P.bottom), glc = new T.Color(ro.glowColor ? (COL[ro.glowColor] || ro.glowColor) : P.glowCol);
      const gd = new T.Vector3(...(ro.glow || [0, 0.3, -1])).normalize();
      const dm = new T.ShaderMaterial({
        uniforms: { uTop: { value: top }, uBot: { value: bot }, uGlow: { value: glc }, uGlowDir: { value: gd }, uGlowSize: { value: ro.glowSize || 0.28 } },
        side: T.BackSide, depthWrite: false, depthTest: false, fog: false,
        vertexShader: 'varying vec3 vDir; void main(){ vDir = normalize((modelMatrix * vec4(position, 0.0)).xyz); vec4 p = projectionMatrix * modelViewMatrix * vec4(position, 1.0); gl_Position = p.xyww; }',
        fragmentShader: `uniform vec3 uTop, uBot, uGlow, uGlowDir; uniform float uGlowSize; varying vec3 vDir;
          void main(){ vec3 d = normalize(vDir); float h = smoothstep(0.02, 0.7, d.y);
            vec3 c = mix(uBot, uTop, h); float g = exp(-pow(acos(clamp(dot(d, uGlowDir), -1.0, 1.0)) / uGlowSize, 2.0));
            c += uGlow * g * 1.2 * smoothstep(-0.02, 0.12, d.y);
            /* a whisper of dither so the gradient never bands */
            c += (fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - 0.5) / 255.0;
            gl_FragColor = vec4(c, 1.0);
            #include <tonemapping_fragment>
            #include <colorspace_fragment>
          }`,
      });
      const dome = new T.Mesh(new T.SphereGeometry(1, 48, 24), dm);
      dome.scale.setScalar(400); dome.renderOrder = -1000; dome.frustumCulled = false;
      dome.onBeforeRender = (r, s, cam) => { dome.position.copy(cam.position); dome.updateMatrixWorld(); };
      scene.add(dome); w.opaque = true; out.backdrop = dome;
      scene.background = null;
      /* a dark floor that fades into the bottom of the backdrop */
      if (ro.floor !== false) {
        const fc = ro.floor ? new T.Color(COL[ro.floor] || ro.floor) : bot.clone().lerp(top, 0.25);
        out.floor = api.ground({ color: '#' + fc.getHexString(), roughness: ro.floorRoughness == null ? 0.42 : ro.floorRoughness, size: 400 });
        scene.fog = new T.Fog(bot, ro.fogNear || 14, ro.fogFar || 60);
      }
      out.key = api.sun({ dir: ro.keyDir || [-4, 7, 5], intensity: ro.key == null ? P.key : ro.key, color: P.keyCol, area: ro.area || 6 });
      out.rim = api.sun({ dir: ro.rimDir || [5, 4, -7], intensity: ro.rim == null ? P.rim : ro.rim, color: P.rimCol, shadow: false });
      out.fill = api.ambient('#9fb2d0', ro.fill == null ? P.fill : ro.fill);
      /* a pool of light on the floor round the hero (o.pool: true or { at, radius, height, intensity }): from a camera
         that looks down, the floor is the backdrop, so this is the glow behind the subject */
      if (ro.pool && ro.floor !== false) {
        const po = ro.pool === true ? {} : ro.pool, at = po.at || [0, 0, 0], ht = po.height || 30, rad = po.radius || 10;
        const sp = new T.SpotLight(new T.Color(P.keyCol).lerp(new T.Color('#ffffff'), 0.5), po.intensity == null ? 600 : po.intensity, ht * 3, Math.atan(rad / ht) * 1.4, 1.0, 2);
        sp.position.set(at[0], at[1] + ht, at[2]); sp.target.position.set(at[0], at[1], at[2]); sp.castShadow = true;
        sp.shadow.mapSize.set(2048, 2048); sp.shadow.bias = -0.0004; sp.shadow.radius = 6;
        scene.add(sp, sp.target); out.pool = sp;
      }
      return out;
    },

    /* ---------- contact grounding ----------
       a soft dark patch where things touch the floor (the shadow no light casts: the floor occluded by what
       stands on it). Cheap: one small top-down depth render, blurred, on a plane just above the floor. Use it
       under everything that rests on something, with or without a sun shadow.
       w.contact(obj or [objs], o): o.y (floor height, 0), o.size ([w, d] of the patch; default: the objects'
       footprint x 1.6), o.height (how far up an object still darkens the floor; default: its height x 0.5),
       o.darkness (1.2), o.blur (2.5), o.opacity (0.85), o.res (256), o.static (true: rendered once). */
    contact(objs, co = {}) {
      const list = Array.isArray(objs) ? objs : [objs], LAYER = 7;
      const box = new T.Box3(); list.forEach((o) => { o.updateMatrixWorld(true); box.expandByObject(o); });
      const sz = box.getSize(new T.Vector3()), ctr = box.getCenter(new T.Vector3());
      const pw = co.size ? co.size[0] : Math.max(0.2, sz.x * 1.6), pd = co.size ? co.size[1] : Math.max(0.2, sz.z * 1.6);
      const ch = co.height || Math.max(0.05, sz.y * 0.5), res = co.res || 256, y0 = co.y || 0;
      const rtA = new T.WebGLRenderTarget(res, res), rtB = new T.WebGLRenderTarget(res, res);
      rtA.texture.generateMipmaps = rtB.texture.generateMipmaps = false;
      const grp = new T.Group(); grp.position.set(co.at ? co.at[0] : ctr.x, y0 + 0.002, co.at ? co.at[1] : ctr.z); scene.add(grp);
      const pg = new T.PlaneGeometry(pw, pd).rotateX(Math.PI / 2);
      const plane = new T.Mesh(pg, new T.MeshBasicMaterial({ map: rtA.texture, transparent: true, opacity: co.opacity == null ? 0.85 : co.opacity, depthWrite: false, side: T.DoubleSide, fog: false }));
      plane.renderOrder = 1; plane.scale.y = -1; grp.add(plane);
      const cam = new T.OrthographicCamera(-pw / 2, pw / 2, pd / 2, -pd / 2, 0, ch); cam.rotation.x = Math.PI / 2; grp.add(cam);
      cam.layers.set(LAYER);
      list.forEach((o) => o.traverse((m) => m.layers.enable(LAYER)));
      const dmat = new T.MeshDepthMaterial(); dmat.depthTest = false; dmat.depthWrite = false;
      const dark = { value: co.darkness == null ? 1.2 : co.darkness };
      dmat.onBeforeCompile = (sh) => { sh.uniforms.darkness = dark; sh.fragmentShader = 'uniform float darkness;\n' + sh.fragmentShader.replace('gl_FragColor = vec4( vec3( 1.0 - fragCoordZ ), opacity );', 'gl_FragColor = vec4( vec3( 0.0 ), ( 1.0 - fragCoordZ ) * darkness );'); };
      const blurM = new T.ShaderMaterial({ uniforms: { tIn: { value: null }, uStep: { value: new T.Vector2() } }, depthTest: false, depthWrite: false,
        vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
        fragmentShader: `uniform sampler2D tIn; uniform vec2 uStep; varying vec2 vUv;
          void main(){ vec4 s = vec4(0.0); float wt[5]; wt[0] = 0.227; wt[1] = 0.1945; wt[2] = 0.1216; wt[3] = 0.054; wt[4] = 0.0162;
            s += texture2D(tIn, vUv) * wt[0];
            for (int i = 1; i < 5; i++) { s += texture2D(tIn, vUv + uStep * float(i)) * wt[i]; s += texture2D(tIn, vUv - uStep * float(i)) * wt[i]; }
            gl_FragColor = s; }` });
      const quad = new T.Mesh(new T.PlaneGeometry(2, 2), blurM); quad.frustumCulled = false;
      const qs = new T.Scene(); qs.add(quad); const qc = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1);
      const blur = (amt) => {
        blurM.uniforms.tIn.value = rtA.texture; blurM.uniforms.uStep.value.set(amt / res, 0); r.setRenderTarget(rtB); r.render(qs, qc);
        blurM.uniforms.tIn.value = rtB.texture; blurM.uniforms.uStep.value.set(0, amt / res); r.setRenderTarget(rtA); r.render(qs, qc);
      };
      let r = null, done = false;
      const draw = (rr) => {
        if (done && co.static !== false) return;
        r = rr; const prevT = r.getRenderTarget(), prevBg = scene.background, prevFog = scene.fog, prevO = scene.overrideMaterial, prevCC = r.getClearColor(new T.Color()), prevCA = r.getClearAlpha();
        plane.visible = false; scene.background = null; scene.fog = null; scene.overrideMaterial = dmat;
        r.setClearColor(0x000000, 0); r.setRenderTarget(rtA); r.clear(); r.render(scene, cam);
        scene.overrideMaterial = prevO;
        const b = co.blur == null ? 2.5 : co.blur; blur(b); blur(b * 0.4);
        plane.visible = true; scene.background = prevBg; scene.fog = prevFog;
        r.setRenderTarget(prevT); r.setClearColor(prevCC, prevCA);
        done = true;
      };
      w.prePasses = w.prePasses || []; w.prePasses.push((rr) => draw(rr));
      return { plane, group: grp, redraw() { done = false; } };
    },

    /* materials that look right under image-based light */
    mat(color, mo = {}) { return new T.MeshStandardMaterial(Object.assign({ color: new T.Color(COL[color] || color), roughness: 0.45, metalness: 0 }, mo)); },
    glow(color, intensity = 2) { const c = new T.Color(COL[color] || color); return new T.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: intensity, roughness: 0.4 }); },
    glass(mo = {}) { return new T.MeshPhysicalMaterial(Object.assign({ color: 0xffffff, transmission: 1, roughness: 0.05, thickness: 0.4, ior: 1.45, transparent: true }, mo)); },
    /* a picture from media/ as a texture (a planet's surface, a poster on a wall) */
    async texture(name, to = {}) {
      let tex = _3.tex.get(name);
      if (!tex) {
        const file = _mediaFile(name, '.jpg');
        tex = await new T.TextureLoader().loadAsync(file).catch(() => { throw new Error(`no picture ${file}`); });
        tex.colorSpace = to.data ? T.NoColorSpace : T.SRGBColorSpace; tex.anisotropy = 8;
        _3.tex.set(name, tex);
      }
      return tex;
    },
    /* a glTF model from media/, cloned (the same model can stand in a world many times).
       o: height or size (scaled to that height / largest side, in metres), at: [x, y, z],
       turn (radians about the vertical), ground (true: stood on y = 0), shadows (true). */
    async model(name, mo = {}) {
      let g = _3.gltf.get(name);
      if (!g) {
        const file = _mediaFile(name, '.glb');
        g = await new T.GLTFLoader().loadAsync(file).catch((e) => { throw new Error(`model ${file}: ${e && e.message ? e.message : e} — take one with: lockstep find <video> model "…"`); });
        _3.gltf.set(name, g);
      }
      const root = T.SkeletonUtils.clone(g.scene), wrap = new T.Group();
      wrap.add(root);
      root.traverse((o) => { if (o.isMesh) { o.castShadow = mo.shadows !== false; o.receiveShadow = mo.shadows !== false; } });
      /* measured once, in the model's own units (bones posed first: a skinned mesh's box comes from its
         posed vertices); scaling about the origin scales the box with it */
      root.updateMatrixWorld(true);
      const box = new T.Box3().setFromObject(root, true), size = box.getSize(new T.Vector3());
      const k = mo.height ? mo.height / Math.max(1e-6, size.y) : mo.size ? mo.size / Math.max(1e-6, size.x, size.y, size.z) : 1;
      const c = box.getCenter(new T.Vector3()).multiplyScalar(k);
      root.scale.multiplyScalar(k);
      root.position.multiplyScalar(k);
      root.position.x -= c.x; root.position.z -= c.z;
      if (mo.ground !== false) root.position.y -= box.min.y * k;
      const at = mo.at || [0, 0, 0];
      wrap.position.set(at[0], at[1], at[2]);
      if (mo.turn) wrap.rotation.y = mo.turn;
      scene.add(wrap);
      const mixer = g.animations.length ? new T.AnimationMixer(root) : null;
      const actions = new Map();
      if (mixer) for (const clip of g.animations) { const a = mixer.clipAction(clip); a.play(); a.setEffectiveWeight(0); actions.set(clip.name, a); }
      /* bones by name, for posing a rigged model in code (people built by engine/human have identity rest
         rotations, so a bone's rotation is in the world's axes at rest) */
      const bones = new Map(); root.traverse((o) => { if (o.isBone) bones.set(o.name, o); });
      const h = {
        object: wrap, root, clips: g.animations.map((a) => a.name), bones,
        bone(n) { const b = bones.get(n); if (!b) throw new Error(`model ${name} has no bone "${n}"`); return b; },
        meshes() { const out = []; root.traverse((o) => { if (o.isMesh) out.push(o); }); return out; },
        /* the pose at time t from a schedule [[start, clip, o?], …] in time order; each clip
           blends in over o.blend (0.25 s) and plays from its start (o.speed, o.loop: true; o.hold:
           false lets a one-shot clip end — the last frame holds) */
        act(t, schedule) {
          if (!mixer) return;
          for (const a of actions.values()) a.setEffectiveWeight(0);
          let k = -1;
          for (let i = 0; i < schedule.length; i++) if (t >= schedule[i][0]) k = i;
          const set = (i, wgt) => {
            if (i < 0 || wgt <= 0) return;
            const [t0, clip, so = {}] = schedule[i], a = actions.get(clip);
            if (!a) throw new Error(`model ${name} has no clip "${clip}"; it has: ${[...actions.keys()].join(', ')}`);
            const d = a.getClip().duration, local = Math.max(0, t - t0) * (so.speed || 1);
            a.time = so.loop === false ? Math.min(local, d - 1e-3) : local % d;
            a.setEffectiveWeight(a.getEffectiveWeight() + wgt);
          };
          if (k < 0) { set(0, 1); } else {
            const bl = (schedule[k][2] && schedule[k][2].blend) || 0.25, u = k > 0 ? clamp((t - schedule[k][0]) / bl) : 1;
            set(k, u); if (u < 1) set(k - 1, 1 - u);
          }
          mixer.update(0);
        },
      };
      return h;
    },
  };
}

/* boot: three.js loaded, every world built (models, skies and textures loaded) */
async function load3D() {
  if (!WORLDS.length) return;
  T3 = await import('/vendor/three/three.bundle.min.js');
  const canvas = makeCanvas(W, H);
  const r = new T3.WebGLRenderer({ canvas, antialias: true, alpha: true, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
  r.setPixelRatio(1); r.setSize(W, H, false);
  r.outputColorSpace = T3.SRGBColorSpace; r.toneMapping = T3.AgXToneMapping; r.toneMappingExposure = 1;
  r.shadowMap.enabled = true; r.shadowMap.type = T3.PCFSoftShadowMap;
  _3.renderer = r; _3.canvas = canvas; _3.pmrem = new T3.PMREMGenerator(r);
  for (const w of WORLDS) {
    w.scene = new T3.Scene();
    w.camera = new T3.PerspectiveCamera(40, W / H, 0.05, 500);
    const api = _worldAPI(w);
    if (typeof kit3d === 'function') Object.assign(api, kit3d(T3, api, w));   // kit3d.js: things built in code
    if (typeof film3d === 'function') Object.assign(api, film3d(T3, api, w)); // film3d.js: sky, shaders, the film camera
    w.update = (await w.build(T3, api)) || null;
    if (w.o.exposure != null) w.exposure = w.o.exposure;
    w.ready = true;
  }
}

/* Draw world w as seen at time t by camera cam: { from: [x, y, z], to: [x, y, z], fov (40),
   roll (radians) } into ctx. o: alpha, exposure. Returns the camera, and project([x, y, z]): the
   frame position of a point of the world — to pin an overlay to something in it. */
function view3d(ctx, w, t, cam, o = {}) {
  if (!w.ready) return null;
  const a = o.alpha == null ? 1 : o.alpha;
  if (a <= 0.003) return null;
  if (w.o.film && typeof filmRender === 'function') return filmRender(ctx, w, t, cam, o);   // film3d.js
  if (typeof cam === 'function') cam = cam(t);
  if (w.update) w.update(t);
  const c = w.camera, f = cam.from || [0, 1.6, 6], to = cam.to || [0, 1, 0];
  c.position.set(f[0], f[1], f[2]); c.up.set(0, 1, 0);
  c.lookAt(to[0], to[1], to[2]);
  if (cam.roll) c.rotateZ(cam.roll);
  if (c.fov !== (cam.fov || 40)) { c.fov = cam.fov || 40; c.updateProjectionMatrix(); }
  const r = _3.renderer;
  for (const pp of w.prePasses || []) pp(r, c, t, null);
  r.toneMappingExposure = o.exposure || w.exposure || 1;
  r.setClearColor(0x000000, 0);
  r.render(w.scene, c);
  ctx.save(); ctx.globalAlpha *= clamp(a);
  ctx.drawImage(_3.canvas, 0, 0, W, H);
  ctx.restore();
  const v = new T3.Vector3();
  return { camera: c, project: (p) => { v.set(p[0], p[1], p[2]).project(c); return [(v.x + 1) / 2 * W, (1 - v.y) / 2 * H, v.z < 1]; } };
}

/* ---------- camera paths ---------- */
const _lerp3 = (a, b, e) => [lerp(a[0], b[0], e), lerp(a[1], b[1], e), lerp(a[2], b[2], e)];
/* the camera at time t along keys [[time, { from, to, fov }], …]: it holds before the first and
   after the last, and travels between neighbours with o.ease (E.ioSine: a smooth dolly). A key may
   also give its own ease for the move that arrives at it. */
function camPath(t, keys, o = {}) {
  if (t <= keys[0][0]) return keys[0][1];
  for (let i = 1; i < keys.length; i++) {
    if (t <= keys[i][0]) {
      const [t0, A] = keys[i - 1], [t1, B] = keys[i], e = (B.ease || o.ease || E.ioSine)(prog(t, t0, t1));
      return { from: _lerp3(A.from, B.from, e), to: _lerp3(A.to || [0, 1, 0], B.to || [0, 1, 0], e), fov: lerp(A.fov || 40, B.fov || 40, e), roll: lerp(A.roll || 0, B.roll || 0, e) };
    }
  }
  return keys[keys.length - 1][1];
}
/* a camera circling center at radius and height, speed turns per second, from angle start */
function orbit(t, o = {}) {
  const c = o.center || [0, 1, 0], r = o.radius || 6, a = (o.start || 0) + TAU * (o.speed == null ? 0.05 : o.speed) * t;
  return { from: [c[0] + Math.sin(a) * r, o.height == null ? c[1] + 1 : o.height, c[2] + Math.cos(a) * r], to: c, fov: o.fov || 40 };
}
