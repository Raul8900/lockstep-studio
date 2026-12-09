#!/usr/bin/env python3
"""Pack the face shapes and sculpted hair of Quaternius's Universal Base Characters (CC0) into ubc.npz.

build_human.py's "face_base" moves a MakeHuman head onto one of these stylised faces (the rig, eyes, mouth
and expressions stay MakeHuman's), and "hair": {"mesh": ...} fits one of the sculpted hair, beard and brow
meshes to the head. Only the heads (above the neck), the eyeballs and the hair meshes are kept, in metres,
in the kit's own space (y up, facing +z).

    python3 engine/human/prepare_ubc.py "<kit>/Universal Base Characters[Standard]"

The kit: quaternius.com, "Universal Base Characters" (Standard, CC0 1.0). The glTF (Godot) exports are read.
"""
import glob, os, sys
import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))

def load(path):
    import pygltflib
    g = pygltflib.GLTF2().load(path); blob = g.binary_blob()
    if blob is None and g.buffers and g.buffers[0].uri:
        blob = open(os.path.join(os.path.dirname(path), g.buffers[0].uri), 'rb').read()
    def acc(i):
        a = g.accessors[i]; bv = g.bufferViews[a.bufferView]
        n = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4}[a.type]
        dt = {5126: np.float32, 5125: np.uint32, 5123: np.uint16, 5121: np.uint8}[a.componentType]
        sz = np.dtype(dt).itemsize; off = (bv.byteOffset or 0) + (a.byteOffset or 0); st = bv.byteStride
        if st and st != n * sz:
            raw = np.frombuffer(blob, np.uint8, count=st * (a.count - 1) + n * sz, offset=off)
            return np.stack([raw[i * st:i * st + n * sz].view(dt) for i in range(a.count)])
        return np.frombuffer(blob, dt, count=a.count * n, offset=off).reshape(a.count, n).copy()
    out = {}
    for node in g.nodes:
        if node.mesh is None: continue
        M = np.eye(4)
        if node.skin is None:                     # a loose mesh: its node's transform places it on the body
            if node.scale: M = M @ np.diag(list(node.scale) + [1])
            if node.rotation:
                x, y, z, w = node.rotation
                R = np.array([[1 - 2 * (y * y + z * z), 2 * (x * y - z * w), 2 * (x * z + y * w)],
                              [2 * (x * y + z * w), 1 - 2 * (x * x + z * z), 2 * (y * z - x * w)],
                              [2 * (x * z - y * w), 2 * (y * z + x * w), 1 - 2 * (x * x + y * y)]])
                Rm = np.eye(4); Rm[:3, :3] = R; M = Rm @ M
            if node.translation: Tm = np.eye(4); Tm[:3, 3] = node.translation; M = Tm @ M
        for p in g.meshes[node.mesh].primitives:
            V = acc(p.attributes.POSITION).astype(np.float64)
            V = V @ M[:3, :3].T + M[:3, 3]
            T = acc(p.indices).reshape(-1, 3).astype(np.int64)
            out.setdefault(node.name, []).append((V, T))
    return {k: merge(v) for k, v in out.items()}

def merge(parts):
    Vs, Ts, n = [], [], 0
    for V, T in parts: Vs.append(V); Ts.append(T + n); n += len(V)
    return np.concatenate(Vs), np.concatenate(Ts)

def weld(V, T, tol=1e-5):
    """one vertex where the export split them at seams, so the surface is one connected mesh"""
    k = np.round(V / tol).astype(np.int64)
    _, first, inv = np.unique(k, axis=0, return_index=True, return_inverse=True)
    return V[first], inv.reshape(-1)[T]

def sphere(P):
    A = np.c_[2 * P, np.ones(len(P))]; b = (P ** 2).sum(1)
    c = np.linalg.lstsq(A, b, rcond=None)[0]; return c[:3], float(np.sqrt(c[3] + c[:3] @ c[:3]))

def head(V, T, cut):
    keep = (V[:, 1] > cut) & (np.abs(V[:, 0]) < 0.13)   # the head and neck, not the shoulders or arms
    tk = keep[T].all(1); T = T[tk]
    used = np.unique(T); remap = -np.ones(len(V), np.int64); remap[used] = np.arange(len(used))
    return V[used], remap[T]

def main():
    if len(sys.argv) < 2: sys.exit(__doc__)
    kit = sys.argv[1]; out = {}
    for sex, body, mesh in (('male', 'Superhero_Male_FullBody', 'SuperHero_Male'), ('female', 'Superhero_Female_FullBody', 'Superhero_Female')):
        f = glob.glob(os.path.join(glob.escape(kit), 'Base Characters', '*', body + '.gltf'))[0]
        m = load(f)
        V, T = weld(*m[mesh]); V, T = head(V, T, 1.47)
        out[f'{sex}_V'] = V.astype(np.float32); out[f'{sex}_T'] = T.astype(np.int32)
        E, _ = m['Eyes']; eyes = []
        for side in (1, -1):
            c, r = sphere(E[E[:, 0] * side > 0]); eyes.append(np.r_[c, r])
        out[f'{sex}_eyes'] = np.array(eyes, np.float32)        # rows: +x eye, -x eye; centre and radius
        B, BT = weld(*m['Eyebrows']); out[f'{sex}_brows_V'] = B.astype(np.float32); out[f'{sex}_brows_T'] = BT.astype(np.int32)
    for f in sorted(glob.glob(os.path.join(glob.escape(kit), 'Hairstyles', 'Origin at 0', '*', '*.gltf'))):
        name = os.path.splitext(os.path.basename(f))[0]
        if not name.startswith('Hair_'): continue
        m = load(f); V, T = weld(*merge(list(m.values())))   # welded: smoothing must not crack the seams
        out[f'{name}_V'] = V.astype(np.float32); out[f'{name}_T'] = T.astype(np.int32)
    np.savez_compressed(os.path.join(HERE, 'ubc.npz'), **out)
    print('ubc.npz:', ', '.join(sorted({k.rsplit('_', 1)[0] for k in out})))

if __name__ == '__main__':
    main()
