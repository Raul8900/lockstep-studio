#!/usr/bin/env python3
"""Pack the MakeHuman CC0 assets that build_human.py needs into engine/human/mh.npz.

    python3 engine/human/prepare_mh.py [path to makehuman/data]

With no path it clones https://github.com/makehumancommunity/makehuman (shallow) into
~/.cache/lockstep/makehuman first. Only CC0 files are read: the base mesh (3dobjs/base.obj), the
default skeleton and its weights (rigs/), the shape targets (targets/) and the low-poly eyes (eyes/).
"""
import json, os, subprocess, sys
import numpy as np
from io import BytesIO

HERE = os.path.dirname(os.path.abspath(__file__))
FOLDERS = ['macrodetails', 'breast', 'head', 'forehead', 'eyebrows', 'eyes', 'nose', 'mouth', 'ears', 'chin', 'cheek', 'neck',
           'torso', 'hip', 'stomach', 'buttocks', 'pelvis', 'armslegs', 'expression/units/caucasian']

def data_dir():
    if len(sys.argv) > 1: return sys.argv[1]
    root = os.path.expanduser('~/.cache/lockstep/makehuman')
    if not os.path.isdir(os.path.join(root, '.git')):
        os.makedirs(os.path.dirname(root), exist_ok=True)
        subprocess.check_call(['git', 'clone', '-q', '--depth', '1', 'https://github.com/makehumancommunity/makehuman', root],
                              env=dict(os.environ, GIT_LFS_SKIP_SMUDGE='1'))
    return os.path.join(root, 'makehuman', 'data')

def read_obj(p):
    V = []; VT = []; F = []; FT = []; G = []; g = None
    for l in open(p):
        if l.startswith('v '): V.append([float(x) for x in l.split()[1:4]])
        elif l.startswith('vt '): VT.append([float(x) for x in l.split()[1:3]])
        elif l.startswith('g '): g = l.split()[1]
        elif l.startswith('f '):
            parts = l.split()[1:]
            F.append([int(t.split('/')[0]) - 1 for t in parts])
            FT.append([int(t.split('/')[1]) - 1 if '/' in t and t.split('/')[1] else 0 for t in parts])
            G.append(g)
    return np.array(V), np.array(VT), F, FT, G

def main():
    D = data_dir(); out = {}
    V, VT, F, FT, G = read_obj(os.path.join(D, '3dobjs', 'base.obj'))
    out['verts'] = V.astype(np.float32)
    fo = np.empty(len(F), object); fo[:] = [np.array(f, np.int32) for f in F]
    out['faces'] = fo; out['face_groups'] = np.array(G)
    out['uv'] = VT.astype(np.float32); fto = np.empty(len(FT), object); fto[:] = [np.array(f, np.int32) for f in FT]; out['ftex'] = fto
    sk = json.load(open(os.path.join(D, 'rigs', 'default.mhskel')))
    # bones parents first
    order = []; done = set(); bones = sk['bones']
    while len(order) < len(bones):
        for k, b in bones.items():
            if k in done: continue
            if b['parent'] is None or b['parent'] in done: order.append(k); done.add(k)
    meta = {'joints': sk['joints'], 'bones': [[k, {'parent': bones[k]['parent'], 'head': bones[k]['head'], 'tail': bones[k]['tail']}] for k in order],
            'licence': 'CC0 (MakeHuman base mesh, skeleton, weights, targets and eyes; makehumancommunity.org)'}
    out['meta'] = np.array(json.dumps(meta))
    w = json.load(open(os.path.join(D, 'rigs', sk['weights_file'])))['weights']
    for k, lst in w.items():
        a = np.array(lst); out['w:' + k + ':i'] = a[:, 0].astype(np.int32); out['w:' + k + ':w'] = a[:, 1].astype(np.float32)
    n = 0
    for fold in FOLDERS:
        base = os.path.join(D, 'targets', fold)
        for dp, _, files in os.walk(base):
            for fn in files:
                if not fn.endswith('.target'): continue
                rel = os.path.relpath(os.path.join(dp, fn), os.path.join(D, 'targets'))[:-7]
                rows = [l.split() for l in open(os.path.join(dp, fn)) if l.strip() and not l.startswith('#')]
                if not rows: continue
                a = np.array(rows, np.float64)
                out['t:' + rel + ':i'] = a[:, 0].astype(np.int32); out['t:' + rel + ':d'] = a[:, 1:4].astype(np.float16); n += 1
    # eyes: the low-poly proxy (each vertex rides one base vertex) and its texture
    ev, evt, ef, eft, _ = read_obj(os.path.join(D, 'eyes', 'low-poly', 'low-poly.obj'))
    refs = []; reading = False
    for l in open(os.path.join(D, 'eyes', 'low-poly', 'low-poly.mhclo')):
        l = l.strip()
        if l.startswith('verts'): reading = True; continue
        if reading and l and not l.startswith('#'):
            p = l.split()
            if len(p) == 1: refs.append(int(p[0]))
            else: refs.append(int(p[np.argmax([float(x) for x in p[3:6]])]))
    out['eye_refs'] = np.array(refs, np.int32); out['eye_verts'] = ev.astype(np.float32); out['eye_uv'] = evt.astype(np.float32)
    eo = np.empty(len(ef), object); eo[:] = [np.array(f, np.int32) for f in ef]; out['eye_faces'] = eo
    eto = np.empty(len(eft), object); eto[:] = [np.array(f, np.int32) for f in eft]; out['eye_ftex'] = eto
    from PIL import Image
    im = Image.open(os.path.join(D, 'eyes', 'materials', 'brown_eye.png')).convert('RGB').resize((256, 256), Image.LANCZOS)
    b = BytesIO(); im.save(b, 'PNG', optimize=True); out['eye_png'] = np.frombuffer(b.getvalue(), np.uint8)
    p = os.path.join(HERE, 'mh.npz'); np.savez_compressed(p, **out)
    print(f'{p}: {n} targets, {os.path.getsize(p) / 1e6:.1f} MB')

if __name__ == '__main__':
    main()
