#!/usr/bin/env python3
"""lockstep motion: read data/motion.json (each drawn person's joints, frame by frame, written by render.js motion)
and report the motion errors a viewer notices:
  - a foot that slides while it is planted (on the floor and meant to bear weight), fast or slowly creeping
  - a hand short of the point it is told to reach (a rope, a cable, a wheel's rim)
  - a joint that jumps between two frames (a pop: a clip switched, a blend cut short, a key with no ease)
  - a whole person that jumps (their spot changed between frames inside one shot)
Usage: motion.py <video dir> [--json]"""
import json, math, sys, os
from collections import defaultdict

FPS = 30
CONTACT = 0.03        # a foot within this of its lowest height in the shot is on the floor (m)
SLIDE = 0.012         # a planted foot moving more than this in one frame slides (m; 0.36 m/s)
DRIFT = 0.04          # a foot that stays planted but ends up further than this from where it was put down creeps (m)
REACH = 0.06          # a hand further than this from its target misses it (m)
POP = 0.09            # a joint moving more than this in one frame, and 3x its neighbours, pops (m; 2.7 m/s)

def dist(a, b): return math.sqrt(sum((x - y) ** 2 for x, y in zip(a, b)))
def hdist(a, b): return math.hypot(a[0] - b[0], a[2] - b[2])

def tracks(frames):
    """one track per person per shot: consecutive frames where the person is drawn and their spot moves smoothly"""
    out, cur = [], {}
    for fr in frames:
        seen = set()
        for i, p in enumerate(fr['people']):
            key = (p['who'], i if sum(1 for q in fr['people'] if q['who'] == p['who']) > 1 else 0)
            seen.add(key)
            tr = cur.get(key)
            if tr and (fr['f'] != tr[-1][0] + 1 or math.hypot(p['at'][0] - tr[-1][1]['at'][0], p['at'][1] - tr[-1][1]['at'][1]) > 0.5):
                out.append((key[0], tr)); tr = None
            if not tr: tr = cur[key] = []
            tr.append((fr['f'], p))
        for key in list(cur):
            if key not in seen: out.append((key[0], cur.pop(key)))
    out += [(k[0], tr) for k, tr in cur.items()]
    return [(w, tr) for w, tr in out if len(tr) >= 3]

def runs(items):
    """group (frame, value) items whose frames are consecutive (gaps of up to 2 frames bridged)"""
    g = []
    for f, v in items:
        if g and f - g[-1][-1][0] <= 3: g[-1].append((f, v))
        else: g.append([(f, v)])
    return g

def check(frames):
    issues = []
    for who, tr in tracks(frames):
        t0, t1 = tr[0][0] / FPS, tr[-1][0] / FPS
        # feet
        for foot in ('leftFoot', 'rightFoot', 'leftToes', 'rightToes'):
            ys = [p['joints'][foot][1] for _, p in tr if p['joints'].get(foot)]
            if not ys: continue
            low = min(ys); bad = []
            for (fa, a), (fb, b) in zip(tr, tr[1:]):
                ja, jb = a['joints'].get(foot), b['joints'].get(foot)
                if not ja or not jb or fb != fa + 1: continue
                if ja[1] - low < CONTACT and jb[1] - low < CONTACT:
                    d = hdist(ja, jb)
                    if d > SLIDE: bad.append((fb, d))
            # creep: a foot that stays down the whole time, sliding too slowly to show in one frame, but far by the end
            run = []
            for f, p in tr + [(None, None)]:
                j = p['joints'].get(foot) if p else None
                down = j is not None and j[1] - low < CONTACT and (not run or f == run[-1][0] + 1)
                if down: run.append((f, j)); continue
                if len(run) >= 6:
                    far = max(hdist(run[0][1], x) for _, x in run)
                    if far > DRIFT:
                        issues.append(dict(kind='foot creeps', who=who, joint=foot, t0=run[0][0] / FPS, t1=run[-1][0] / FPS, size=round(far, 3),
                                           note=f'planted {foot} creeps {far*100:.0f} cm from where it was put down'))
                run = [(f, j)] if j is not None and j[1] - low < CONTACT else []
            for g in runs(bad):
                tot = sum(d for _, d in g)
                if len(g) >= 2 or tot > 0.03:
                    issues.append(dict(kind='foot slides', who=who, joint=foot, t0=g[0][0] / FPS, t1=g[-1][0] / FPS, size=round(tot, 3),
                                       note=f'planted {foot} slides {tot*100:.0f} cm over {len(g)} frames'))
        # reach
        bad = defaultdict(list)
        for f, p in tr:
            r = p.get('reach') or {}
            for side, R in r.items():
                if R['w'] < 0.9: continue
                h = p['joints'].get(side + 'Hand')
                if not h: continue
                tgt = [R['to'][0], R['to'][1] - p.get('y', 0), R['to'][2]]
                d = dist(h, tgt)
                if d > REACH: bad[side].append((f, d))
        for side, items in bad.items():
            for g in runs(items):
                worst = max(d for _, d in g)
                issues.append(dict(kind='hand misses', who=who, joint=side + 'Hand', t0=g[0][0] / FPS, t1=g[-1][0] / FPS, size=round(worst, 3),
                                   note=f'{side} hand up to {worst*100:.0f} cm from what it holds'))
        # pops
        for j in tr[0][1]['joints']:
            sp = []
            for (fa, a), (fb, b) in zip(tr, tr[1:]):
                ja, jb = a['joints'].get(j), b['joints'].get(j)
                if ja and jb and fb == fa + 1: sp.append((fb, dist(ja, jb)))
            for i, (f, d) in enumerate(sp):
                nb = [x for _, x in sp[max(0, i - 3):i] + sp[i + 1:i + 4]]
                if d > POP and nb and d > 3 * (sorted(nb)[len(nb) // 2] + 0.005):
                    issues.append(dict(kind='joint pops', who=who, joint=j, t0=f / FPS, t1=f / FPS, size=round(d, 3),
                                       note=f'{j} jumps {d*100:.0f} cm in one frame'))
        # the whole person
        for (fa, a), (fb, b) in zip(tr, tr[1:]):
            d = math.hypot(a['at'][0] - b['at'][0], a['at'][1] - b['at'][1])
            if d > 0.08: issues.append(dict(kind='person jumps', who=who, joint='at', t0=fb / FPS, t1=fb / FPS, size=round(d, 3), note=f'spot moves {d*100:.0f} cm in one frame'))
    issues.sort(key=lambda x: (x['t0'], x['who']))
    return issues

def main():
    vid = sys.argv[1]
    frames = json.load(open(os.path.join(vid, 'data', 'motion.json')))
    iss = check(frames)
    json.dump(iss, open(os.path.join(vid, 'data', 'motion_report.json'), 'w'), indent=1)
    if '--json' in sys.argv: print(json.dumps(iss, indent=1)); return
    people = sorted({p['who'] for fr in frames for p in fr['people']})
    print(f'{len(frames)} frames, people: {", ".join(people) or "none"}; {len(iss)} motion issues')
    for x in iss:
        print(f"  {x['t0']:6.2f}-{x['t1']:6.2f}s  {x['who']:8s} {x['kind']:13s} {x['note']}")

if __name__ == '__main__': main()
