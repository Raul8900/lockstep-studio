#!/usr/bin/env python3
"""Pack MakeHuman's system hair, eyebrows and eyelashes (CC0 since September 2020: "This asset was explicitly
released as CC0 in september 2020") into engine/human/mh_proxies.npz, for build_human.py.

    python3 engine/human/prepare_proxies.py DATA_DIR

DATA_DIR holds hair/, eyebrows/ and eyelashes/ as in a MakeHuman install's data folder or the
makehuman_system_assets_cc0.zip pack. Each asset is read from its source (.mhclo + .obj) or, failing that,
its compiled form (.mhpxy + .npz). A proxy rides the body: every vertex is a weighted sum of three base-mesh
vertices plus an offset scaled by the body's own size, so the hair fits any body build_human makes.
"""
import os, sys
import numpy as np
from io import BytesIO
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
KINDS = {'hair': 1024, 'eyebrows': 512, 'eyelashes': 512}

def read_mhclo(p):
    refs = []; w = []; off = []; sc = {}; obj = None; tex = None; reading = False
    for l in open(p, encoding='utf-8', errors='replace'):
        t = l.split()
        if not t or t[0].startswith('#'): continue
        if t[0] == 'verts': reading = True; continue
        if reading:
            if len(t) >= 9 and t[0].lstrip('-').isdigit():
                refs.append([int(x) for x in t[:3]]); w.append([float(x) for x in t[3:6]]); off.append([float(x) for x in t[6:9]]); continue
            if len(t) == 1 and t[0].isdigit():
                refs.append([int(t[0])] * 3); w.append([1, 0, 0]); off.append([0, 0, 0]); continue
            reading = False
        if t[0] in ('x_scale', 'y_scale', 'z_scale'): sc[t[0][0]] = (int(t[1]), int(t[2]), float(t[3]))
        elif t[0] == 'obj_file': obj = t[1]
    s = [sc.get(a, (0, 0, 0)) for a in 'xyz']
    return (np.array(refs, np.int32), np.array(w, np.float32), np.array(off, np.float32),
            np.array([x[2] for x in s], np.float32), np.array([i for x in s for i in x[:2]], np.int32), obj)

def read_obj(p):
    VT = []; F = []; FT = []
    for l in open(p, encoding='utf-8', errors='replace'):
        if l.startswith('vt '): VT.append([float(x) for x in l.split()[1:3]])
        elif l.startswith('f '):
            parts = l.split()[1:]
            f = [int(x.split('/')[0]) - 1 for x in parts]; ft = [int(x.split('/')[1]) - 1 for x in parts]
            if len(f) == 3: f.append(f[2]); ft.append(ft[2])
            F.append(f[:4]); FT.append(ft[:4])
    return np.array(F, np.int32), np.array(FT, np.int32), np.array(VT, np.float32)

def main():
    if len(sys.argv) < 2: sys.exit(__doc__)
    D = sys.argv[1]; out = {}; names = []
    for kind, px in KINDS.items():
        base = os.path.join(D, kind)
        if not os.path.isdir(base): continue
        for name in sorted(os.listdir(base)):
            d = os.path.join(base, name)
            if not os.path.isdir(d): continue
            fs = os.listdir(d)
            clo = [f for f in fs if f.endswith('.mhclo')]; pxy = [f for f in fs if f.endswith('.mhpxy')]
            if clo:
                refs, w, off, sc, sci, objf = read_mhclo(os.path.join(d, clo[0]))
                F, FT, UV = read_obj(os.path.join(d, objf or clo[0][:-6] + '.obj'))
            elif pxy:
                p = np.load(os.path.join(d, pxy[0])); z = np.load(os.path.join(d, pxy[0][:-6] + '.npz'))
                refs = p['ref_vIdxs'].astype(np.int32).reshape(len(p['ref_vIdxs']), -1)
                if refs.shape[1] == 1:          # a single reference: the vertex rides one body vertex
                    refs = np.repeat(refs, 3, 1); w = np.tile(np.float32([1, 0, 0]), (len(refs), 1)); off = np.zeros((len(refs), 3), np.float32)
                else: w, off = p['weights'].astype(np.float32), p['offsets'].astype(np.float32)
                sc, sci = p['tmat_scale'].astype(np.float32), p['tmat_scale_idx'].astype(np.int32)
                F, FT, UV = z['fvert'].astype(np.int32), z['fuvs'].astype(np.int32), z['texco'].astype(np.float32)
            else: continue
            pngs = [f for f in fs if f.endswith('.png') and 'normal' not in f and 'thumb' not in f]
            if not pngs: continue
            im = Image.open(os.path.join(d, pngs[0])).convert('RGBA').resize((px, px), Image.LANCZOS)
            b = BytesIO(); im.save(b, 'PNG', optimize=True)
            k = f'{kind}/{name}'; names.append(k)
            for f_, v in (('refs', refs), ('w', w), ('off', off), ('sc', sc), ('sci', sci), ('F', F), ('FT', FT), ('UV', UV)): out[f'{k}:{f_}'] = v
            out[f'{k}:png'] = np.frombuffer(b.getvalue(), np.uint8)
    # the skin textures: only their fine detail is used (pores, creases, the lips' edge), over the spec's colours
    sk = os.path.join(D, 'skins', 'textures')
    if os.path.isdir(sk):
        for f in sorted(os.listdir(sk)):
            if not f.endswith('_diffuse.png'): continue
            im = Image.open(os.path.join(sk, f)).convert('RGB').resize((1024, 1024), Image.LANCZOS)
            b = BytesIO(); im.save(b, 'PNG', optimize=True)
            k = 'skin/' + f[:-12]; names.append(k); out[f'{k}:png'] = np.frombuffer(b.getvalue(), np.uint8)
    out['names'] = np.array(names)
    out['licence'] = np.array('CC0: MakeHuman system assets (hair, eyebrows, eyelashes, skin textures), released as CC0 in September 2020; makehumancommunity.org')
    p = os.path.join(HERE, 'mh_proxies.npz'); np.savez_compressed(p, **out)
    print(f'{p}: {len(names)} assets ({", ".join(names)}), {os.path.getsize(p) / 1e6:.1f} MB')

if __name__ == '__main__':
    main()
