# three.js r187 (MIT)

`three.bundle.min.js` is three.js 0.187.0 (https://threejs.org, MIT licence, see `LICENSE`) bundled with
the add-ons the engine uses — `GLTFLoader`, `HDRLoader`, `RoomEnvironment`, `SkeletonUtils`,
`BufferGeometryUtils` — and `@pixiv/three-vrm` 3.6.1 (MIT, see `LICENSE-three-vrm`; loads the rigged bodies under toon heads,
`js/rigbody.js`) into one ES module, minified with esbuild 0.24.2. It is loaded only when a
video builds a 3D world (`engine/anim/js/world3d.js`).

To rebuild (from an empty folder):

    npm init -y && npm i --ignore-scripts three@0.187.0 @pixiv/three-vrm@3.6.1
    cat > entry.js <<'JS'
    export * from 'three';
    export { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
    export { HDRLoader } from 'three/examples/jsm/loaders/HDRLoader.js';
    export { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
    export * as SkeletonUtils from 'three/examples/jsm/utils/SkeletonUtils.js';
    export * as BufferGeometryUtils from 'three/examples/jsm/utils/BufferGeometryUtils.js';
    export { VRMLoaderPlugin, VRMUtils } from '@pixiv/three-vrm';
    JS
    npx esbuild@0.24.2 entry.js --bundle --format=esm --minify --legal-comments=none --outfile=three.bundle.min.js
