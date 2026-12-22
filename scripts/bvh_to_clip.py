#!/usr/bin/env python3
"""Convert a CMU motion-capture BVH (the MotionBuilder-friendly release: frame 0 is a T-pose facing +Z) into a clip
for rigbody.js: JSON with, per VRM humanoid bone, its rotation in the VRM's normalized space every frame, and the hips'
offset from where they stand in the T-pose, per unit of hip height.

  python3 scripts/bvh_to_clip.py in.bvh out.json [--fps 30] [--from S] [--to S]

The rotations are mapped by world delta from the T-pose: a bone's normalized world rotation is its world rotation now
times its world rotation in the T-pose inverted, and its local one is its VRM parent's inverted times that. So joints
one rig has and the other lacks (CMU's Neck1, LHipJoint) fold into the next bone, and nothing needs the two rigs'
rest axes to agree."""
import json, re, sys, math, argparse
import numpy as np

MAP = {'Hips': 'hips', 'LowerBack': 'spine', 'Spine': 'chest', 'Spine1': 'upperChest', 'Neck': 'neck', 'Head': 'head'}
for S, s in (('Left', 'left'), ('Right', 'right')):
    MAP.update({f'{S}Shoulder': f'{s}Shoulder', f'{S}Arm': f'{s}UpperArm', f'{S}ForeArm': f'{s}LowerArm', f'{S}Hand': f'{s}Hand',
                f'{S}UpLeg': f'{s}UpperLeg', f'{S}Leg': f'{s}LowerLeg', f'{S}Foot': f'{s}Foot', f'{S}ToeBase': f'{s}Toes'})
VPAR = {'spine': 'hips', 'chest': 'spine', 'upperChest': 'chest', 'neck': 'upperChest', 'head': 'neck'}
for s in ('left', 'right'):
    VPAR.update({f'{s}Shoulder': 'upperChest', f'{s}UpperArm': f'{s}Shoulder', f'{s}LowerArm': f'{s}UpperArm', f'{s}Hand': f'{s}LowerArm',
                 f'{s}UpperLeg': 'hips', f'{s}LowerLeg': f'{s}UpperLeg', f'{s}Foot': f'{s}LowerLeg', f'{s}Toes': f'{s}Foot'})

def parse(path):
    txt = open(path).read()
    head, motion = txt.split('MOTION')
    joints, stack, cur = [], [], None
    for line in head.splitlines():
        w = line.split()
        if not w: continue
        if w[0] in ('ROOT', 'JOINT'):
            cur = {'name': w[1], 'parent': stack[-1] if stack else None, 'chan': []}; joints.append(cur)
        elif w[0] == 'End': cur = {'name': None, 'parent': stack[-1], 'chan': [], 'end': True}
        elif w[0] == '{': stack.append(len(joints) - 1 if not cur.get('end') else -1)
        elif w[0] == '}': stack.pop()
        elif w[0] == 'OFFSET':
            cur['off'] = np.array([float(x) for x in w[1:4]])
        elif w[0] == 'CHANNELS': cur['chan'] = w[2:]
    lines = motion.strip().splitlines()
    n = int(lines[0].split()[1]); ft = float(lines[1].split()[2])
    data = np.array([[float(x) for x in l.split()] for l in lines[2:2 + n]])
    return joints, data, ft

def rmat(axis, deg):
    a = math.radians(deg); c, s = math.cos(a), math.sin(a)
    if axis == 'X': return np.array([[1, 0, 0], [0, c, -s], [0, s, c]])
    if axis == 'Y': return np.array([[c, 0, s], [0, 1, 0], [-s, 0, c]])
    return np.array([[c, -s, 0], [s, c, 0], [0, 0, 1]])

def quat(m):
    t = np.trace(m)
    if t > 0:
        s = math.sqrt(t + 1.0) * 2; w = 0.25 * s; x = (m[2, 1] - m[1, 2]) / s; y = (m[0, 2] - m[2, 0]) / s; z = (m[1, 0] - m[0, 1]) / s
    elif m[0, 0] > m[1, 1] and m[0, 0] > m[2, 2]:
        s = math.sqrt(1.0 + m[0, 0] - m[1, 1] - m[2, 2]) * 2; w = (m[2, 1] - m[1, 2]) / s; x = 0.25 * s; y = (m[0, 1] + m[1, 0]) / s; z = (m[0, 2] + m[2, 0]) / s
    elif m[1, 1] > m[2, 2]:
        s = math.sqrt(1.0 + m[1, 1] - m[0, 0] - m[2, 2]) * 2; w = (m[0, 2] - m[2, 0]) / s; x = (m[0, 1] + m[1, 0]) / s; y = 0.25 * s; z = (m[1, 2] + m[2, 1]) / s
    else:
        s = math.sqrt(1.0 + m[2, 2] - m[0, 0] - m[1, 1]) * 2; w = (m[1, 0] - m[0, 1]) / s; x = (m[0, 2] + m[2, 0]) / s; y = (m[1, 2] + m[2, 1]) / s; z = 0.25 * s
    q = np.array([x, y, z, w]); return q / np.linalg.norm(q)

def world(joints, row):
    i, R, P = 0, {}, {}
    for j, J in enumerate(joints):
        loc = np.eye(3); pos = J['off'].copy()
        for c in J['chan']:
            v = row[i]; i += 1
            if c.endswith('position'): pos[{'X': 0, 'Y': 1, 'Z': 2}[c[0]]] = v
            else: loc = loc @ rmat(c[0], v)
        p = J['parent']
        if p is None: R[j], P[j] = loc, pos
        else: R[j] = R[p] @ loc; P[j] = P[p] + R[p] @ pos
    return R, P

def main():
    ap = argparse.ArgumentParser(); ap.add_argument('src'); ap.add_argument('out')
    ap.add_argument('--fps', type=float, default=30); ap.add_argument('--from', dest='t0', type=float, default=None)
    ap.add_argument('--to', dest='t1', type=float, default=None); 
    a = ap.parse_args()
    joints, data, ft = parse(a.src)
    idx = {J['name']: j for j, J in enumerate(joints)}
    R0, P0 = world(joints, data[0])
    hipsY = P0[idx['Hips']][1]
    feetY = min(P0[idx[n]][1] for n in ('LeftToeBase', 'RightToeBase', 'LeftFoot', 'RightFoot'))
    hipH = hipsY - feetY
    src_fps = 1 / ft
    t_all = np.arange(1, len(data)) / src_fps                       # (frame 0 is the added T-pose)
    t0 = a.t0 if a.t0 is not None else 0; t1 = a.t1 if a.t1 is not None else t_all[-1]
    times = np.arange(t0, t1 + 1e-6, 1 / a.fps)
    bones = {v: [] for v in MAP.values()}; hips = []
    inv0 = {k: R0[idx[k]].T for k in MAP if k in idx}
    for tt in times:
        f = 1 + int(round(tt * src_fps)); f = min(f, len(data) - 1)
        R, P = world(joints, data[f])
        N = {}
        for k, v in MAP.items():
            if k in idx: N[v] = R[idx[k]] @ inv0[k]
        for v in MAP.values():
            if v not in N: continue
            par = VPAR.get(v)
            Lm = N[v] if par is None else N[par].T @ N[v]
            bones[v].append(quat(Lm))
        d = (P[idx['Hips']] - P0[idx['Hips']]) / hipH
        hips.append(d)
    out = {'src': a.src.split('/')[-1], 'fps': a.fps, 'dur': float(times[-1] - times[0]), 'bones': {}, 'hips': [round(float(x), 4) for h in hips for x in h]}
    for v, qs in bones.items():
        if not qs: continue
        qs = np.array(qs)
        for i in range(1, len(qs)):                                 # keep each quaternion on the same side as the last
            if np.dot(qs[i], qs[i - 1]) < 0: qs[i] = -qs[i]
        out['bones'][v] = [round(float(x), 4) for x in qs.flatten()]
    json.dump(out, open(a.out, 'w'), separators=(',', ':'))
    print(f"{a.out}: {len(times)} frames, {out['dur']:.2f}s, hip height {hipH:.2f} units")

if __name__ == '__main__':
    main()
