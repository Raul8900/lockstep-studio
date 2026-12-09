#!/usr/bin/env python3
"""Build a rigged, clothed person as a .glb from the CC0 MakeHuman base mesh.

The body, its skeleton and skin weights, the shape targets and the eyes come from MakeHuman's
CC0 assets (engine/human/mh.npz, made by prepare_mh.py). Clothes, hair, shoes, brows and lips are
built here, from the body itself: a garment is the body's own surface over the region it covers,
pushed out by the cloth's thickness, smoothed, with its hems cut straight and given a turned edge;
the body under it is removed. So every garment fits the body it was made for and is skinned with
the same weights, and the figure poses with no cloth passing through skin.

    python3 engine/human/build_human.py spec.json out.glb

Setup, once per machine (the data packs are not in git): python3 engine/human/prepare_mh.py packs the base
mesh, skeleton, weights, targets and eyes into mh.npz; python3 engine/human/prepare_proxies.py packs the
hair, brow and lash proxies and the skin detail maps into mh_proxies.npz (MakeHuman 1.1.1 system assets,
CC0 since September 2020). Without mh_proxies.npz hair and brows fall back to shells built here.

A spec (all optional):
{
  "sex": 0.0 (female) .. 1.0 (male), "age": 30 (years), "muscle": 0.5, "weight": 0.5, "height": 0.5,
  "proportions": 0.5, "race": {"african": 0.2, "asian": 0.2, "caucasian": 0.6},
  "face": {"<target name>": value, ...}          # any MakeHuman target, e.g. "nose/nose-scale-horiz-incr": 0.3
  "skin": "#c69076", "lips": "#a8665c", "brows": "#3a2a20", "eyes": "brown",
  "look": "stylised" (what videos use, set in every spec: adult proportions with slightly larger eyes, a simpler
          nose and mouth, hair and beard as sculpted matt masses, collars and lapels as solid slabs, ribbed
          neckbands) or left out for MakeHuman's own proportions and strand-card hair,
  "face_smooth": 0..1 (stylised: how far the face's small detail is smoothed away),
  "expression": "soft"|"neutral"|"smile"|"laugh"|"serious"|"talk"|"grin" or {"<facial unit>": weight, ...},
  "hair": {"style": "short01".."short04"|"bob01"|"bob02"|"long01"|"ponytail01"|"braid01"|"afro01" (MakeHuman's
           strand-card proxies), or "short"|"crop"|"bob"|"long"|"bun"|"bald" (shells built here), "color": "#2b211b",
           "volume": 1.0, "lift": 0.0, "side": side thickness, "recede": 0..1 (a receding hairline),
           "pole": [x, y, z] (where the parting swirls from), "ears": "clear"|"covered"},
           or {"mesh": "SimpleParted"|"Long"|"Buzzed"|"Buns"|"BuzzedFemale", "color", "scale": [x, y, z], "smooth": 4}
           (a sculpted hair mesh from the stylised base kit, ubc.npz),
  "face_base": {"model": "male"|"female", "amount": 1.0, "smooth": 10, "relax": 30, "undereye": 120,
           "nose": 0.0 (0.1-0.2: a shorter, softer nose)} (the head moved onto a stylised base head; see face_base.py), "brow_mesh": "male"|"female" or {"model", "thin", "flat", "lift_inner"},
  "brow_style": "eyebrow001".."eyebrow012",
  "beard": {"style": "stubble"|"short"|"full", "color": "#2b211b", "length": 1.0, "volume": 1.0, "cheek": 1.0,
            "moustache": 1.0 (stylised: the moustache's weight), "lips": true (stylised full beard: keep the lips clear),
            "taper": 0.35 (how far the hanging beard draws in), "chin_gap": 0.06 (how far under the mouth it starts)}
            or {"mesh": "Beard", "color", "scale", "drop"} (the base kit's trimmed beard),
           # full: cheeks, jaw, chin and throat hanging as a mass, the lips hidden, with a moustache
  "outfit": [ {"type": "tshirt"|"shirt"|"sweater"|"hoodie"|"jacket"|"coat"|"frockcoat"|"trousers"|"jeans"|"chinos"|"shorts"|"skirt"
                       |"shoes"|"sneakers"|"boots",
               "color": "#...", ...type options} ]
           # a v-necked jacket or coat takes "lapels": width (dm) and "lapel_color"; a frockcoat has lapels and
           # skirts to the knee, open at the front. Under any outer layer the inner one is cut away where it is
           # covered, so it never shows through. A skirt takes "open" (a front opening, radians) and "ease".
}
Materials carry their kind in the glb ("skin", "cloth:denim", "hair", ...), so a scene can swap in
its own surfaces (w.person does).
"""
import json, math, os, struct, sys
import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
MH = None

def mh():
    global MH
    if MH is None:
        p = os.path.join(HERE, 'mh.npz')
        if not os.path.exists(p):
            sys.exit(f'{p} is missing: run python3 engine/human/prepare_mh.py (needs the MakeHuman CC0 data)')
        z = np.load(p, allow_pickle=True)
        MH = {k: z[k] for k in z.files}
        MH['meta'] = json.loads(str(MH['meta']))
    return MH

PX = None

def proxies():
    """MakeHuman's CC0 hair, eyebrows and eyelashes (engine/human/mh_proxies.npz, made by prepare_proxies.py),
    or {} when it has not been made: the builder then draws hair and brows itself"""
    global PX
    if PX is None:
        p = os.path.join(HERE, 'mh_proxies.npz')
        PX = {}
        if os.path.exists(p):
            z = np.load(p); PX = {k: z[k] for k in z.files}
            PX['names'] = [str(x) for x in PX['names']]
    return PX

def tint_png(png, color, gain=1.0):
    """a hair texture recoloured: its light and dark (the strands, their shading) kept, its hue replaced by
    `color`; the alpha untouched"""
    from PIL import Image
    from io import BytesIO
    a = np.asarray(Image.open(BytesIO(bytes(png))).convert('RGBA')).astype(np.float64)
    rgb, al = a[..., :3] / 255.0, a[..., 3]
    L = rgb @ np.array([0.3, 0.59, 0.11])
    ref = np.percentile(L[al > 128], 75) if (al > 128).any() else 1.0
    c = np.array(lin(hexc(color)))
    out = np.clip(c[None, None, :] * (L / max(ref, 1e-3))[..., None] ** 0.9 * gain, 0, 1)
    out = np.clip(out, 0, 1) ** (1 / 2.2)
    im = Image.fromarray(np.dstack([out * 255, al]).astype(np.uint8), 'RGBA')
    b = BytesIO(); im.save(b, 'PNG', optimize=True); return b.getvalue()

# ---------------------------------------------------------------- shape

def target(name):
    m = mh(); key = 't:' + name
    if key + ':i' not in m: return None
    return m[key + ':i'].astype(np.int64), m[key + ':d'].astype(np.float64)

def add_target(V, name, w):
    if abs(w) < 1e-6: return False
    t = target(name)
    if t is None: return False
    V[t[0]] += w * t[1]
    return True

def macro_shape(spec):
    m = mh(); V = m['verts'].astype(np.float64).copy()
    g = float(spec.get('sex', 0.5)); yrs = float(spec.get('age', 30))
    age = (yrs - 1) / ((25 - 1) * 2) if yrs < 25 else (yrs - 25) / ((90 - 25) * 2) + 0.5
    age = min(max(age, 0), 1)
    if age < 0.5:
        old = 0; baby = max(0, 1 - age * 5.333); young = max(0, (age - 0.1875) * 3.2); child = max(0, min(1, 5.333 * age) - young)
    else:
        child = baby = 0; old = max(0, age * 2 - 1); young = 1 - old
    tri = lambda v: (max(0, 1 - v * 2), 1 - (max(0, v * 2 - 1) + max(0, 1 - v * 2)), max(0, v * 2 - 1))
    G = {'female': 1 - g, 'male': g}
    A = {'baby': baby, 'child': child, 'young': young, 'old': old}
    mu = dict(zip(['minmuscle', 'averagemuscle', 'maxmuscle'], tri(float(spec.get('muscle', 0.5)))))
    we = dict(zip(['minweight', 'averageweight', 'maxweight'], tri(float(spec.get('weight', 0.5)))))
    h = float(spec.get('height', 0.5)); H = {'minheight': max(0, 1 - h * 2), 'maxheight': max(0, h * 2 - 1)}
    p = float(spec.get('proportions', 0.5)); P = {'uncommonproportions': max(0, 1 - p * 2), 'idealproportions': max(0, p * 2 - 1)}
    race = spec.get('race', {'african': 1 / 3, 'asian': 1 / 3, 'caucasian': 1 / 3}); rs = sum(race.values()) or 1
    for gk, gv in G.items():
        for ak, av in A.items():
            for rk, rv in race.items(): add_target(V, f'macrodetails/{rk}-{gk}-{ak}', gv * av * rv / rs)
            for mk, mv in mu.items():
                for wk, wv in we.items():
                    base = gv * av * mv * wv
                    if base < 1e-6: continue
                    add_target(V, f'macrodetails/universal-{gk}-{ak}-{mk}-{wk}', base)
                    for hk, hv in H.items(): add_target(V, f'macrodetails/height/{gk}-{ak}-{mk}-{wk}-{hk}', base * hv)
                    for pk, pv in P.items(): add_target(V, f'macrodetails/proportions/{gk}-{ak}-{mk}-{wk}-{pk}', base * pv)
                    if gk == 'female':
                        cs = float(spec.get('breast', 0.5)); cup = dict(zip(['mincup', 'averagecup', 'maxcup'], tri(cs)))
                        ff = dict(zip(['minfirmness', 'averagefirmness', 'maxfirmness'], tri(float(spec.get('firmness', 0.5)))))
                        for ck, cv in cup.items():
                            for fk, fv in ff.items(): add_target(V, f'breast/female-{ak}-{mk}-{wk}-{ck}-{fk}', base * cv * fv)
    face = dict(STYLISED_FACE) if spec.get('look') == 'stylised' else {}
    face.update(spec.get('face') or {})
    for name, w in face.items():
        if not add_target(V, name, float(w)): print(f'  (no target {name})', file=sys.stderr)
    return V

# the stylised look (spec "look": "stylised"): MakeHuman's own face targets pushed toward an animated-feature
# head: larger eyes (the lids and sockets with them), a rounder skull with a taller cranium, a smaller, softer
# nose and mouth, fuller cheeks. A spec's own "face" values are added on top (and can undo any of these).
STYLISED_FACE = {
    'eyes/l-eye-scale-incr': 1.22, 'eyes/r-eye-scale-incr': 1.22,
    'head/head-round': 0.2, 'head/head-scale-vert-incr': 0.08,
    'forehead/forehead-scale-vert-incr': 0.1,
    'nose/nose-scale-horiz-decr': 0.55, 'nose/nose-scale-vert-decr': 0.45, 'nose/nose-scale-depth-decr': 0.35, 'nose/nose-point-width-incr': 0.3,
    'nose/nose-flaring-decr': 0.8, 'nose/nose-hump-decr': 0.6, 'nose/nose-nostrils-width-decr': 0.5, 'nose/nose-point-up': 0.2,
    'mouth/mouth-scale-horiz-decr': 0.2,
    # soft full lips with a clear bow (thin lips on a smooth face read as a mannequin's), the nostrils rounded
    # and less flared (pinched dark slits read as real anatomy under a doll's skin)
    'mouth/mouth-upperlip-volume-incr': 0.35, 'mouth/mouth-lowerlip-volume-incr': 0.4, 'mouth/mouth-cupidsbow-incr': 0.3,
    'nose/nose-nostrils-angle-up': 0.3, 'mouth/mouth-laugh-lines-in': 0.5,
    'cheek/l-cheek-volume-decr': 0.15, 'cheek/r-cheek-volume-decr': 0.15,
    'chin/chin-prominent-decr': 0.2, 'eyebrows/eyebrows-trans-up': 0.2,
    # an adult's proportions kept (a child's big cranium and short midface on an adult body reads as a child):
    # no bags under the eyes, the eyes a little more open
    'chin/chin-height-incr': 0.15,
    'eyes/l-eye-bag-decr': 1.0, 'eyes/r-eye-bag-decr': 1.0, 'eyes/l-eye-bag-in': 0.6, 'eyes/r-eye-bag-in': 0.6,
    'eyes/l-eye-bag-height-decr': 0.5, 'eyes/r-eye-bag-height-decr': 0.5, 'eyes/l-eye-height2-incr': 0.4, 'eyes/r-eye-height2-incr': 0.4,
    # the upper lid lifted off the iris and the fold above it shallower: a lid resting low over the iris reads as
    # sleepy or cross, a deep socket as gaunt (both make a smooth face look uncanny)
    'expression/units/caucasian/eye-left-opened-up': 0.42, 'expression/units/caucasian/eye-right-opened-up': 0.42,
    'eyes/l-eye-eyefold-up': 0.5, 'eyes/r-eye-eyefold-up': 0.5, 'eyes/l-eye-eyefold-convex': 0.4, 'eyes/r-eye-eyefold-convex': 0.4,
}

def tri_components(T, n):
    """the connected piece each triangle belongs to (triangles sharing a vertex are connected)"""
    from scipy.sparse import coo_matrix
    from scipy.sparse.csgraph import connected_components
    r = np.concatenate([T[:, 0], T[:, 1], T[:, 2]]); c = np.concatenate([T[:, 1], T[:, 2], T[:, 0]])
    _, lab = connected_components(coo_matrix((np.ones(len(r)), (r, c)), shape=(n, n)), directed=False)
    return lab[T[:, 0]]


def hair_is_grey(c):
    """silver, grey or white hair (little colour in it, not near black): its hairline shades the skin a little,
    never tints it toward the hair (a grey tint on skin reads as a cold halo)"""
    c = np.asarray(c, float)
    return float(c.max() - c.min()) < 0.08 and float(c.mean()) > 0.35


def subnasale_y(V, headw, eye, mouth):
    """the height where the nose meets the upper lip: down the face's midline from the nose's tip, the first
    height where the profile stops falling back. A moustache grows from there, whatever the face's proportions"""
    mid = (headw > 0.5) & (np.abs(V[:, 0] - eye[0]) < 0.04)
    band = (headw > 0.5) & (V[:, 1] < eye[1]) & (V[:, 1] > mouth[1]) & (np.abs(V[:, 0] - eye[0]) < 0.15)
    tip = V[np.where(band)[0][np.argmax(V[band, 2])]]
    ys = np.arange(tip[1], mouth[1], -0.01); zs = []
    for y in ys:
        sl = mid & (np.abs(V[:, 1] - y) < 0.008)
        zs.append(V[sl, 2].max() if sl.any() else np.nan)
    zs = np.array(zs)
    for i in range(1, len(zs) - 1):
        if np.isfinite(zs[i]) and zs[i + 1] >= zs[i] - 0.002 and zs[i] < tip[2] - 0.12: return float(ys[i])
    return float(mouth[1] + 0.25)


def shorten_nose(V, k):
    """the nose made shorter and softer by k (0.1 = a tenth): drawn up toward the bridge and in toward the face,
    the tip a little wider. A long thin nose with a pinched tip is what most often makes a stylised face read
    as uncanny; a short soft one reads as friendly. The change fades out over the cheeks and above the lip."""
    m = mh(); meta = m['meta']
    J = {kk: V[idx].mean(0) for kk, idx in meta['joints'].items()}
    bones = dict((n, b) for n, b in meta['bones'])
    e = (J[bones['eye.L']['head']] + J[bones['eye.R']['head']]) / 2
    mo = J[bones['oris01']['head']]
    names = [b[0] for b in meta['bones']]
    hw = vertex_weights()[:, [i for i, n in enumerate(names) if HEAD_BONES(n)]].sum(1)
    band = (hw > 0.5) & (V[:, 1] < e[1]) & (V[:, 1] > mo[1]) & (np.abs(V[:, 0] - e[0]) < 0.15)
    tip = V[np.where(band)[0][np.argmax(V[band, 2])]]
    L = e[1] - tip[1]                                           # the nose's length, eyes to tip
    piv = np.array([e[0], e[1] - 0.1 * L, tip[2] - 0.9 * L])   # the bridge's root, inside the face
    c = np.array([e[0], (e[1] + mo[1]) / 2, tip[2] - 0.3 * L])
    q = (V - c) / np.array([0.55 * L, 0.75 * L, 0.7 * L])
    w = np.exp(-(q ** 2).sum(1) * 1.5) * (hw > 0.5) * np.clip((V[:, 2] - (e[2] - 0.2 * L)) / (0.2 * L), 0, 1)
    w = w * np.clip((V[:, 1] - mo[1] - 0.12 * L) / (0.2 * L), 0, 1)   # the upper lip stays
    D = V - piv
    D2 = D * np.array([1 + 0.5 * k, 1 - 0.7 * k, 1 - 0.8 * k])
    V = V + (D2 - D) * w[:, None]
    # then the tip and the wings rounded off (volume-keeping smoothing over the same region): drawn in, the
    # wings fold against the cheek and leave a dark crease beside each nostril, and the tip stays pinched
    body_f = [f for f, g in zip(m['faces'], m['face_groups']) if g == 'body']
    T = tri_faces(body_f); E = neighbours(T, len(V))
    deg = np.bincount(E[:, 0], minlength=len(V)).astype(np.float64); deg[deg == 0] = 1
    ws = np.clip(w * 1.6, 0, 1); ws[np.setdiff1d(np.arange(len(V)), np.unique(T))] = 0
    for _ in range(int(40 * min(1.0, k / 0.15))):
        for lam in (0.5, -0.53):
            s_ = np.zeros_like(V); np.add.at(s_, E[:, 0], V[E[:, 1]])
            V = V + (lam * ws)[:, None] * (s_ / deg[:, None] - V)
    return V


def undereye(V, it):
    """the bag and the hollow under each eye smoothed into one plane:
    lit from above, a bag's lower edge throws a crescent of shade that reads as a tired or ill face. Held on
    the lower lid itself (within a few millimetres of the eyeball), free from just below it to the cheek."""
    m = mh(); meta = m['meta']
    J = {k: V[idx].mean(0) for k, idx in meta['joints'].items()}
    bones = dict((n, b) for n, b in meta['bones'])
    body_f = [f for f, g in zip(m['faces'], m['face_groups']) if g == 'body']
    T = tri_faces(body_f); used = np.zeros(len(V), bool); used[np.unique(T)] = True
    w = np.zeros(len(V))
    for sd in ('L', 'R'):
        e = J[bones['eye.' + sd]['head']]; rel = V - e
        zone = np.exp(-((rel[:, 0] / 0.3) ** 2 + ((rel[:, 1] + 0.24) / 0.13) ** 2)) * (rel[:, 2] > -0.05)
        # (eased over a centimetre and more: a hold that lets go over a few millimetres leaves a ridge where the
        # filled sheet meets the lid, a pale line under the eye in the key light)
        hold = np.clip((np.linalg.norm(rel, axis=1) - 0.15) / 0.13, 0, 1); hold = hold * hold * (3 - 2 * hold)
        hold = hold * np.clip(-rel[:, 1] / 0.06, 0, 1)
        w = np.maximum(w, zone * hold)
    w *= used
    E = neighbours(T, len(V)); deg = np.bincount(E[:, 0], minlength=len(V)).astype(np.float64); deg[deg == 0] = 1
    # a smooth sheet over the zone (plain Laplacian: volume-keeping smoothing leaves a hollow this broad where it
    # is), lifted back to the level of the forms round it, and the skin brought out to it only where it lies
    # below it: the hollows fill, the cheek and the lid keep their places
    P = V.copy()
    for _ in range(it):
        s_ = np.zeros_like(P); np.add.at(s_, E[:, 0], P[E[:, 1]])
        P += (0.6 * w)[:, None] * (s_ / deg[:, None] - P)
    Nn = np.zeros_like(V); fn = np.cross(V[T[:, 1]] - V[T[:, 0]], V[T[:, 2]] - V[T[:, 0]]); np.add.at(Nn, T.ravel(), np.repeat(fn, 3, 0))
    Nn /= np.linalg.norm(Nn, axis=1, keepdims=True) + 1e-12
    dn = ((P - V) * Nn).sum(1); z = w > 0.5
    if z.any(): dn += np.percentile(-dn[z], 85)
    # the lift itself relaxed over the surface, so it has no edge of its own (where the clip cuts in, a lift
    # straight from the clip shows its own crease)
    D = np.clip(dn, 0, None) * w
    for _ in range(12):
        s_ = np.zeros(len(V)); np.add.at(s_, E[:, 0], D[E[:, 1]])
        D = np.where(w > 0, 0.5 * D + 0.5 * s_ / deg, D)
    return V + D[:, None] * Nn

HEAD_BONES = lambda s: s in ('head', 'jaw') or s.startswith(('eye', 'levator', 'oculi', 'orbicularis', 'oris', 'risorius', 'temporalis', 'tongue', 'special0'))

def stylise(V, spec):
    """the stylised look's sculpt, on the base mesh before the skeleton is fitted (so the joints follow):
    the head a little larger on the body, and the face's small forms (the folds from nose to mouth, the bags
    and creases round the eyes, the bumps of cheekbone and brow ridge) smoothed into broad simple planes,
    keeping its volume (Taubin). The lids round the eyeballs and the lips' line are held, so the eyes still
    sit in their sockets and the mouth keeps its shape. Feature-film stylisation is simplification, not
    exaggeration: the detail a real face carries is what makes a CG face read as uncanny."""
    m = mh(); meta = m['meta']; names = [b[0] for b in meta['bones']]
    W = vertex_weights()
    hw = W[:, [i for i, n in enumerate(names) if HEAD_BONES(n)]].sum(1)
    J = {k: V[idx].mean(0) for k, idx in meta['joints'].items()}
    bones = dict((n, b) for n, b in meta['bones'])
    jn = lambda bone, end: J[bones[bone][end]]
    eyes = [jn('eye.L', 'head'), jn('eye.R', 'head')]
    mouth = jn('oris01', 'head') if 'oris01' in bones else None
    # the face's small forms smoothed away
    body_f = [f for f, g in zip(m['faces'], m['face_groups']) if g == 'body']
    T = tri_faces(body_f); used = np.zeros(len(V), bool); used[np.unique(T)] = True
    nw = W[:, [i for i, n in enumerate(names) if n.startswith('neck')]].sum(1)
    w = np.clip((hw + 0.6 * nw - 0.3) / 0.4, 0, 1) * used
    for e in eyes:                                   # the lids hold to the eyeball
        # tight under the eye (the lower lid's crease and the bag below it go), wider above (the upper lid's fold stays)
        d = np.linalg.norm((V - e) * np.stack([np.ones(len(V)), np.where(V[:, 1] < e[1], 2.2, 1.25), np.ones(len(V))], 1), axis=1)
        w *= np.clip((d - float(spec.get('lid_hold', 0.22))) / 0.1, 0, 1)
    if mouth is not None:                            # the lips keep their line
        d = np.linalg.norm((V - mouth) * np.array([0.9, 1.8, 1.0]), axis=1)
        w *= 0.45 + 0.55 * np.clip((d - 0.14) / 0.14, 0, 1)
    w *= float(spec.get('face_smooth', 1.0))
    E = neighbours(T, len(V)); deg = np.bincount(E[:, 0], minlength=len(V)).astype(np.float64); deg[deg == 0] = 1
    P = V.copy()
    for _ in range(int(spec.get('face_smooth_it', 70))):
        for lam in (0.5, -0.53):
            s_ = np.zeros_like(P); np.add.at(s_, E[:, 0], P[E[:, 1]])
            P += (lam * w)[:, None] * (s_ / deg[:, None] - P)
    # the cheeks and the folds from the nose to the mouth smoothed further: lumps there read as a real face
    # under a smooth skin (the lids and lips are left as they are, which a longer pass over the whole face moves)
    w2 = np.clip((hw - 0.3) / 0.4, 0, 1) * used
    for e in eyes: w2 *= np.clip((np.linalg.norm(V - e, axis=1) - 0.42) / 0.12, 0, 1)
    if mouth is not None: w2 *= np.clip((np.linalg.norm((V - mouth) * np.array([0.8, 1.6, 1.0]), axis=1) - 0.15) / 0.08, 0, 1)
    w2 *= float(spec.get('face_smooth', 1.0))
    for _ in range(int(spec.get('cheek_smooth_it', 80))):
        for lam in (0.5, -0.53):
            s_ = np.zeros_like(P); np.add.at(s_, E[:, 0], P[E[:, 1]])
            P += (lam * w2)[:, None] * (s_ / deg[:, None] - P)
    V = P
    # the head a little larger on the body, about the top of the neck; the neck blends
    k = float(spec.get('head_scale', 1.0))
    if k != 1.0:
        piv = jn('head', 'head')
        ws = np.clip(hw + 0.5 * W[:, [i for i, n in enumerate(names) if n.startswith('neck')]].sum(1), 0, 1)
        V = piv + (V - piv) * (1 + (k - 1) * ws)[:, None]
    return V

# ---------------------------------------------------------------- skeleton and weights

def skeleton(V):
    m = mh(); meta = m['meta']
    J = {}
    for k, idx in meta['joints'].items(): J[k] = V[idx].mean(0)
    bones = []
    for name, b in meta['bones']:
        bones.append({'name': name, 'parent': b['parent'], 'head': J[b['head']], 'tail': J[b['tail']]})
    return bones

def vertex_weights():
    """(N,4) bone indices and (N,4) weights for every base vertex, from MakeHuman's default weights."""
    m = mh(); meta = m['meta']; names = [b[0] for b in meta['bones']]; N = len(m['verts'])
    W = np.zeros((N, len(names)), np.float32)
    for bi, name in enumerate(names):
        k = 'w:' + name
        if k + ':i' in m: W[m[k + ':i'], bi] = m[k + ':w']
    return W

def cloth_weights(W):
    """cloth does not follow the hand: a sleeve's cuff that took the wrist's and the fingers' weights from the
    body under it twists into flaps when the palm turns. Their weight goes to the forearm's lower bone."""
    m = mh(); names = [b[0] for b in m['meta']['bones']]; W = W.copy()
    for sd in ('L', 'R'):
        tgt = names.index('lowerarm02.' + sd) if 'lowerarm02.' + sd in names else names.index('lowerarm01.' + sd)
        src = [i for i, n in enumerate(names) if n.endswith('.' + sd) and (n.startswith('wrist') or n.startswith('finger') or n.startswith('metacarpal'))]
        W[:, tgt] += W[:, src].sum(1); W[:, src] = 0
    return W

# ---------------------------------------------------------------- mesh helpers

def tri_faces(F):
    out = []
    for f in F:
        if len(f) == 4: out += [[f[0], f[1], f[2]], [f[0], f[2], f[3]]]
        else: out.append(list(f[:3]))
    return np.array(out, np.int64)

def vnormals(V, T):
    n = np.zeros_like(V)
    fn = np.cross(V[T[:, 1]] - V[T[:, 0]], V[T[:, 2]] - V[T[:, 0]])
    for k in range(3): np.add.at(n, T[:, k], fn)
    l = np.linalg.norm(n, axis=1, keepdims=True); l[l == 0] = 1
    return n / l

def neighbours(T, N):
    a = np.concatenate([T[:, [0, 1]], T[:, [1, 2]], T[:, [2, 0]]]); a = np.concatenate([a, a[:, ::-1]])
    a = np.unique(a, axis=0)
    return a

def laplace(P, edges, mask, it=3, lam=0.5):
    """smooth P on vertices where mask is True (others hold still)"""
    P = P.copy(); N = len(P)
    deg = np.bincount(edges[:, 0], minlength=N).astype(np.float64); deg[deg == 0] = 1
    for _ in range(it):
        s = np.zeros_like(P); np.add.at(s, edges[:, 0], P[edges[:, 1]])
        avg = s / deg[:, None]
        P[mask] += lam * (avg[mask] - P[mask])
    return P

def smooth_normals(P, T, sig, mask=None):
    """vertex normals averaged over the surface in space (area-weighted Gaussian of radius sig): the shading of
    cloth reads its large forms, not the crowding of the body's triangles it was cut from (poles at the nipples,
    the navel, the armpits)"""
    from scipy.spatial import cKDTree
    N = vnormals(P, T)
    tri = P[T]; fn = np.cross(tri[:, 1] - tri[:, 0], tri[:, 2] - tri[:, 0])
    va = np.zeros(len(P)); np.add.at(va, T.reshape(-1), np.repeat(np.linalg.norm(fn, axis=1) / 6, 3))
    idx = np.where(mask)[0] if mask is not None else np.arange(len(P))
    kd = cKDTree(P[idx]); out = N.copy()
    for a, lst in zip(idx, kd.query_ball_point(P[idx], 2.5 * sig)):
        j = idx[lst]; w = np.exp(-((P[j] - P[a]) ** 2).sum(1) / (2 * sig * sig)) * va[j] * np.clip(N[j] @ N[a], 0, 1) ** 2
        n = (N[j] * w[:, None]).sum(0); ln = np.linalg.norm(n)
        if ln > 1e-12: out[a] = n / ln
    return out

def boundary_edges(T):
    e = np.concatenate([T[:, [0, 1]], T[:, [1, 2]], T[:, [2, 0]]])
    key = np.sort(e, axis=1)
    u, inv, cnt = np.unique(key, axis=0, return_inverse=True, return_counts=True)
    return e[cnt[inv] == 1]

def boundary_loops(T):
    be = boundary_edges(T); nxt = {}
    for a, b in be: nxt[int(a)] = int(b)
    loops = []; seen = set()
    for s in list(nxt):
        if s in seen: continue
        loop = [s]; seen.add(s); c = nxt[s]
        while c != s and c in nxt and c not in seen:
            loop.append(c); seen.add(c); c = nxt[c]
        loops.append(loop)
    return loops

def hexc(s, a=1.0):
    s = s.lstrip('#'); return [int(s[i:i + 2], 16) / 255 for i in (0, 2, 4)]

def lin(c):
    """sRGB (0..1) to linear: glTF colours (baseColorFactor, COLOR_0) are linear"""
    c = np.asarray(c, np.float64); return np.where(c <= 0.04045, c / 12.92, ((c + 0.055) / 1.055) ** 2.4)

def slab(rows, W_rows, th, keep=None):
    """a strip of cloth given as rows of points (each row n long, running along the strip) made solid: the
    sheet, a back sheet th under it (along the sheet's own normals), and walls round its four edges, so a
    lapel or a collar has a thickness and a rounded edge that catches the light, never a paper-thin flap
    showing its back. keep[a] False drops the quads between a and a+1. Returns V, T, W."""
    R = len(rows); n = len(rows[0]); P = np.concatenate(rows); Wf = np.concatenate(W_rows)
    quads = []
    for r in range(R - 1):
        for a in range(n - 1):
            if keep is not None and not (keep[a] and keep[a + 1]): continue
            i0 = r * n; i1 = (r + 1) * n
            quads.append((i0 + a, i0 + a + 1, i1 + a + 1, i1 + a))
    Tf = np.array([[q[0], q[1], q[2]] for q in quads] + [[q[0], q[2], q[3]] for q in quads], np.int64)
    N = vnormals(P, Tf)
    # the normals evened over the sheet: at an edge (a collar's point, a lapel's tip) a vertex's normal is the
    # average of one or two faces and swings sideways, so the back sheet slid out past the front's edge and
    # showed as a pale strip beside it
    if len(Tf):
        E = neighbours(Tf, len(P)); dg = np.bincount(E[:, 0], minlength=len(P)).clip(1)
        for _ in range(6):
            s_ = np.zeros_like(N); np.add.at(s_, E[:, 0], N[E[:, 1]])
            N = 0.5 * N + 0.5 * s_ / dg[:, None]; N /= np.linalg.norm(N, axis=1, keepdims=True) + 1e-12
    B = P - N * th; m = len(P)
    T = list(Tf) + [[c + m, b + m, a + m] for a, b, c in Tf]
    # walls: every edge used by one quad only
    from collections import Counter
    ec = Counter()
    for q in quads:
        for k in range(4): ec[tuple(sorted((q[k], q[(k + 1) % 4])))] += 1
    for q in quads:
        for k in range(4):
            a, b = q[k], q[(k + 1) % 4]
            if ec[tuple(sorted((a, b)))] == 1: T += [[b, a, a + m], [b, a + m, b + m]]
    return np.concatenate([P, B]), np.array(T, np.int64), np.concatenate([Wf, Wf])

def flow_uv(part, C, pole):
    """texture coordinates for sculpted hair that follow its combing: strands run as meridians toward `pole`
    (a direction from the head's centre C: where the hair is gathered or swept to), u the angle round that
    axis (a turn = 1), v the angle from it (0 at the pole, 1 opposite). Triangles that straddle the u seam get
    their own copies of the seam's vertices, a turn on, so nothing interpolates across it."""
    P = part['V']; d = np.asarray(pole, float); d /= np.linalg.norm(d)
    ref = np.array([0.0, 1.0, 0.0]) if abs(d[1]) < 0.9 else np.array([0.0, 0.0, 1.0])
    e1 = ref - d * (ref @ d); e1 /= np.linalg.norm(e1); e2 = np.cross(d, e1)
    q = P - C; qn = q / (np.linalg.norm(q, axis=1, keepdims=True) + 1e-12)
    u = np.arctan2(q @ e2, q @ e1) / (2 * math.pi); v = np.arccos(np.clip(qn @ d, -1, 1)) / math.pi
    if part.get('N') is None: part['N'] = vnormals(P, part['T'])     # before the seam splits: no crease along it
    T = part['T'].copy(); tu = u[T]
    bad = np.where(tu.max(1) - tu.min(1) > 0.5)[0]
    extra = {}; keys = [k for k in ('V', 'W', 'C', 'N') if part.get(k) is not None]
    add = {k: [] for k in keys}; uu = list(u); vv = list(v); n = len(P)
    for t in bad:
        for j in range(3):
            i = T[t, j]
            if u[i] < 0:
                if i not in extra:
                    extra[i] = n + len(extra)
                    for k in keys: add[k].append(part[k][i])
                    uu.append(u[i] + 1.0); vv.append(v[i])
                T[t, j] = extra[i]
    for k in keys:
        if add[k]: part[k] = np.concatenate([part[k], np.array(add[k], dtype=np.asarray(part[k]).dtype)])
    part['T'] = T; part['UV'] = np.stack([np.array(uu), np.array(vv)], 1)
    return part

# ---------------------------------------------------------------- the figure

class Figure:
    def __init__(self, spec):
        m = mh(); self.spec = spec
        self.V = macro_shape(spec)
        # a resting expression (MakeHuman's facial units): 'soft' is the at-ease face of someone being looked
        # at, a hint of a smile and relaxed lids, not the blank stare of the neutral mesh
        ex = spec.get('expression', 'soft')
        presets = {'neutral': {}, 'soft': {'mouth-corner-puller': 0.32, 'mouth-compression': 0.15, 'eye-left-slit': 0.22, 'eye-right-slit': 0.22},
                   'smile': {'mouth-corner-puller': 0.6, 'mouth-elevation': 0.15, 'eye-left-slit': 0.25, 'eye-right-slit': 0.25, 'mouth-compression': 0.1},
                   # laughing: the cheeks lifted into the eyes (which narrow), the corners of the mouth pulled up
                   # and back, the lips just parted, the brows lifted at their outer ends
                   'laugh': {'mouth-corner-puller': 1.0, 'mouth-elevation': 0.3, 'mouth-upward-retraction': 0.25, 'mouth-parling': 0.3,
                             'eye-left-slit': 0.6, 'eye-right-slit': 0.6, 'eyebrows-left-extern-up': 0.25, 'eyebrows-right-extern-up': 0.25},
                   # talking: the jaw dropped a little, the lips parted, a little warmth at the corners
                   'talk': {'mouth-parling': 0.55, 'mouth-open': 0.3, 'mouth-upward-retraction': 0.3, 'mouth-corner-puller': 0.3, 'mouth-elevation': 0.1, 'eye-left-slit': 0.15, 'eye-right-slit': 0.15},
                   # a broad smile: corners up and back, the cheeks lifted, the lips just parted
                   'grin': {'mouth-corner-puller': 0.95, 'mouth-elevation': 0.3, 'mouth-parling': 0.2, 'mouth-upward-retraction': 0.15,
                            'eye-left-slit': 0.45, 'eye-right-slit': 0.45},
                   'serious': {'mouth-compression': 0.3, 'eyebrows-left-down': 0.2, 'eyebrows-right-down': 0.2}}
        pr = dict(presets.get(ex, {}) if isinstance(ex, str) else ex)
        if spec.get('look') == 'stylised':            # open eyes: a stylised face reads by them
            for k in ('eye-left-slit', 'eye-right-slit'):
                if k in pr: pr[k] *= 0.6
        for k, wgt in pr.items():
            add_target(self.V, 'expression/units/caucasian/' + k, float(wgt))
        if spec.get('look') == 'stylised': self.V = stylise(self.V, spec)
        self.base = None
        if spec.get('face_base'):
            self.V = self.V + self.face_base(spec)
            # the base's form and the expression on it relaxed together: the warp leaves small lumps under the
            # eyes and in the cheeks (a smile's folds pushed onto a new shape) that light picks out as bags and
            # creases; the same smoothing as the stylised sculpt, lids and lips held, the head's size untouched
            fb = spec['face_base'] if isinstance(spec['face_base'], dict) else {}
            r = int(fb.get('relax', 30))
            if r: self.V = stylise(self.V, dict(spec, head_scale=1.0, face_smooth_it=r, cheek_smooth_it=int(r * 1.3), lid_hold=0.17))
            u = int(fb.get('undereye', 120))
            if u: self.V = undereye(self.V, u)
            nk = float(fb.get('nose', 0.0))
            if nk: self.V = shorten_nose(self.V, nk)
        self.F = [list(f) for f in m['faces']]
        self.groups = list(m['face_groups'])
        self.bones = skeleton(self.V)
        self.bix = {b['name']: i for i, b in enumerate(self.bones)}
        self.W = vertex_weights()
        self.J0 = {b['name']: dict(b) for b in self.bones}
        if spec.get('arms_rest', 0.3) is not None: self.repose(float(spec.get('arms_rest', 0.3)))
        body_f = [f for f, g in zip(self.F, self.groups) if g == 'body']
        self.T = tri_faces(body_f)
        # the body's texture coordinates, per triangle corner (MakeHuman's UV map has seams)
        uvs = m['uv'] if 'uv' in m else None
        self.Tuv = uvs[tri_faces([ft for ft, g in zip(m['ftex'], self.groups) if g == 'body'])].astype(np.float64) if uvs is not None else None
        # one level of midpoint subdivision of the body (the new vertices appended, so MakeHuman's indices
        # still hold): twice the density for clean cuts at hems and hairlines and for painted detail on the face
        if spec.get('subdivide', 1):
            T = self.T; e = np.sort(np.concatenate([T[:, [0, 1]], T[:, [1, 2]], T[:, [2, 0]]]), axis=1)
            ue, inv = np.unique(e, axis=0, return_inverse=True); inv = inv.reshape(-1)
            n0 = len(self.V); mid = n0 + inv
            self.V = np.concatenate([self.V, (self.V[ue[:, 0]] + self.V[ue[:, 1]]) / 2])
            self.W = np.concatenate([self.W, (self.W[ue[:, 0]] + self.W[ue[:, 1]]) / 2])
            nT = len(T); m01, m12, m20 = mid[:nT], mid[nT:2 * nT], mid[2 * nT:]
            self.T = np.concatenate([np.stack([T[:, 0], m01, m20], 1), np.stack([T[:, 1], m12, m01], 1),
                                     np.stack([T[:, 2], m20, m12], 1), np.stack([m01, m12, m20], 1)])
            if self.Tuv is not None:
                U = self.Tuv; a, b, c = (U[:, 0] + U[:, 1]) / 2, (U[:, 1] + U[:, 2]) / 2, (U[:, 2] + U[:, 0]) / 2
                self.Tuv = np.concatenate([np.stack([U[:, 0], a, c], 1), np.stack([U[:, 1], b, a], 1), np.stack([U[:, 2], c, b], 1), np.stack([a, b, c], 1)])
        self.N = vnormals(self.V, self.T)
        self.edges = neighbours(self.T, len(self.V))
        self.parts = []          # (name, kind, color, rough, verts, tris, weights, colors|None, uv|None, extras)
        self.body_keep = np.ones(len(self.T), bool)
        self.J = {b['name']: b for b in self.bones}
        self._regions()

    def face_base(self, spec):
        """the head moved onto a stylised base head (face_base.py): the offsets are worked out on the
        neutral face, so the expression already on the mesh rides on top of the new form"""
        if HERE not in sys.path: sys.path.insert(0, HERE)
        import face_base as fb
        o = spec['face_base']; o = {'model': o} if isinstance(o, str) else o
        if fb.ubc() is None:
            print('  (face_base: engine/human/ubc.npz is missing; run prepare_ubc.py)', file=sys.stderr); return 0
        m = mh(); names = [b[0] for b in m['meta']['bones']]
        V0 = macro_shape(spec)
        if spec.get('look') == 'stylised': V0 = stylise(V0, spec)
        J = {b['name']: b for b in skeleton(V0)}
        eyes = np.array([J['eye.L']['head'], J['eye.R']['head']])
        d = np.linalg.norm(eyes[0] - eyes[1])
        mouth_y = (J['oris01']['tail'][1] - eyes[:, 1].mean()) / d
        W = vertex_weights()
        hw = W[:, [i for i, n in enumerate(names) if HEAD_BONES(n)]].sum(1)
        T = tri_faces([f for f, g in zip(m['faces'], m['face_groups']) if g == 'body'])
        used = np.zeros(len(V0), bool); used[np.unique(T)] = True
        mask = np.clip((hw - 0.15) / 0.55, 0, 1) ** 1.5 * used          # the head, fading down the neck
        model = o.get('model', 'male' if float(spec.get('sex', 0.5)) >= 0.5 else 'female')
        self.base = fb.Base(model, V0, eyes, used & (hw > 0.05), mouth_y)
        self.base_amount = float(o.get('amount', 1.0))
        # the teeth, tongue and lashes go with the skin round them (the eyeballs stay: the lids are held round them)
        hg = [g for g in set(m['face_groups']) if g in ('helper-upper-teeth', 'helper-lower-teeth', 'helper-tongue') or 'eyelashes' in g]
        helpers = np.unique(tri_faces([f for f, g in zip(m['faces'], m['face_groups']) if g in hg]))
        lashes = np.unique(tri_faces([f for f, g in zip(m['faces'], m['face_groups']) if 'eyelashes' in g]))
        helpers = np.setdiff1d(helpers, lashes)
        a = self.base_amount
        D = self.base.displacement(V0, T, mask, neighbours(T, len(V0)), eyes, helpers, amount=a, smooth=int(o.get('smooth', 10)),
                                   hold=bool(o.get('hold', False)), reach=float(o.get('reach', 0.35)), lashes=lashes)
        # the eyeballs (and the joints that place them) moved whole to where the base has its eyes, at its size
        for side, k in (('l', 0), ('r', 1)):
            idx = np.unique(tri_faces([f for f, g in zip(m['faces'], m['face_groups']) if g in (f'helper-{side}-eye', f'joint-{side}-eye')]))
            hv = np.unique(tri_faces([f for f, g in zip(m['faces'], m['face_groups']) if g == f'helper-{side}-eye']))
            P = V0[hv]; A = np.c_[2 * P, np.ones(len(P))]; c = np.linalg.lstsq(A, (P ** 2).sum(1), rcond=None)[0]
            c0, r0 = c[:3], np.sqrt(c[3] + c[:3] @ c[:3])
            c1 = c0 + a * (self.base.eyes[k] - c0); k_ = 1 + a * (self.base.eye_r[k] * float(o.get('eye_scale', 1.0)) / r0 - 1)
            D[idx] = c1 + (V0[idx] - c0) * k_ - V0[idx]
        return D

    def repose(self, out):
        """bring the arms down from MakeHuman's A-pose (about 45 degrees out) to `out` (radians from hanging
        straight down) before anything is built, so the clothes are cut on arms near where they will be posed:
        skinning a sleeve made on an A-pose down to the sides bunches the shoulders up like pads. The shoulder
        drops with it (a quarter of the turn on the clavicle). The skin is moved by its own weights; the
        skeleton's rest stays rotation-free (heads and tails moved), so the rig works unchanged"""
        from scipy.spatial.transform import Rotation as Rot
        idx = {b['name']: i for i, b in enumerate(self.bones)}
        kids = {}
        for b in self.bones: kids.setdefault(b['parent'], []).append(b['name'])
        def below(n):
            out_ = [n]
            for k in kids.get(n, []): out_ += below(k)
            return out_
        M = np.tile(np.eye(4), (len(self.bones), 1, 1))
        def rot_about(R, c):
            m = np.eye(4); m[:3, :3] = R; m[:3, 3] = c - R @ c; return m
        for sd, sg in (('L', 1), ('R', -1)):
            ua = np.asarray(self.J0[f'upperarm01.{sd}']['head']); wr = np.asarray(self.J0[f'wrist.{sd}']['head'])
            d0 = (wr - ua) / np.linalg.norm(wr - ua)
            fwd = d0[2]                                           # keep the arm's lean forward
            d1 = np.array([sg * np.sin(out), -np.cos(out), 0.0]); d1[2] = fwd * 0.5; d1 /= np.linalg.norm(d1)
            ax = np.cross(d0, d1); ang = np.arcsin(min(1.0, np.linalg.norm(ax))); ax /= np.linalg.norm(ax) + 1e-12
            Rc = Rot.from_rotvec(ax * ang * 0.25).as_matrix(); Ra = Rot.from_rotvec(ax * ang * 0.75).as_matrix()
            cl = np.asarray(self.J0[f'clavicle.{sd}']['head'])
            Mc = rot_about(Rc, cl)
            for n in below(f'clavicle.{sd}'): M[idx[n]] = Mc
            ua2 = (Mc @ np.append(ua, 1))[:3]
            Ma = rot_about(Ra, ua2) @ Mc
            for n in below(f'upperarm01.{sd}'): M[idx[n]] = Ma
        # the skin: linear blend of the bones' moves
        W = self.W; s_ = W.sum(1, keepdims=True); s_[s_ == 0] = 1; Wn = W / s_
        Vh = np.concatenate([self.V, np.ones((len(self.V), 1))], 1)
        out_v = np.zeros_like(self.V)
        moved = np.where(np.abs(M - np.eye(4)).sum((1, 2)) > 1e-9)[0]
        rest_w = 1 - Wn[:, moved].sum(1)
        out_v += self.V * rest_w[:, None]
        for b in moved: out_v += (Vh @ M[b].T)[:, :3] * Wn[:, b:b + 1]
        self.V = out_v
        for i, b in enumerate(self.bones):
            b['head'] = (M[i] @ np.append(b['head'], 1))[:3]; b['tail'] = (M[i] @ np.append(b['tail'], 1))[:3]

    # bone-group membership per vertex
    def grp(self, pred):
        idx = [i for i, b in enumerate(self.bones) if pred(b['name'])]
        return self.W[:, idx].sum(1)

    def _regions(self):
        n = lambda *ks: (lambda s: any(s.startswith(k) for k in ks))
        self.armL = self.grp(lambda s: s.endswith('.L') and n('upperarm', 'lowerarm', 'wrist', 'finger', 'metacarpal')(s))
        self.armR = self.grp(lambda s: s.endswith('.R') and n('upperarm', 'lowerarm', 'wrist', 'finger', 'metacarpal')(s))
        self.hand = self.grp(n('wrist', 'finger', 'metacarpal'))
        self.legL = self.grp(lambda s: s.endswith('.L') and n('upperleg', 'lowerleg', 'foot', 'toe')(s))
        self.legR = self.grp(lambda s: s.endswith('.R') and n('upperleg', 'lowerleg', 'foot', 'toe')(s))
        self.foot = self.grp(n('foot', 'toe'))
        self.headw = self.grp(lambda s: s in ('head', 'jaw') or n('eye', 'levator', 'oculi', 'orbicularis', 'oris', 'risorius', 'temporalis', 'tongue', 'special0')(s))
        self.neckw = self.grp(n('neck'))
        V = self.V
        def along(a, b, P):
            a = np.asarray(a); d = np.asarray(b) - a; return ((P - a) @ d) / (d @ d)
        J = self.J
        self.tArmL = along(J['upperarm01.L']['head'], J['wrist.L']['head'], V)
        self.tArmR = along(J['upperarm01.R']['head'], J['wrist.R']['head'], V)
        self.tLegL = along(J['upperleg01.L']['head'], J['foot.L']['head'], V)
        self.tLegR = along(J['upperleg01.R']['head'], J['foot.R']['head'], V)
        self.arm = np.maximum(self.armL, self.armR); self.leg = np.maximum(self.legL, self.legR)
        self.tArm = np.where(V[:, 0] > 0, self.tArmL, self.tArmR)
        self.tLeg = np.where(V[:, 0] > 0, self.tLegL, self.tLegR)
        self.torso = np.clip(1 - self.arm - self.leg - self.headw - self.neckw, 0, 1)
        self.neckY = J['neck01']['head'][1]; self.hipY = J['upperleg01.L']['head'][1]
        self.waistY = J['spine04']['head'][1] if 'spine04' in J else self.hipY + 1.0
        self.headC = (J['head']['head'] + J['head']['tail']) / 2

    def bodyv(self):
        return np.unique(self.T)

    def form(self):
        """the dress form: the body with its small forms smoothed away (nipples, navel, ribs, knuckles of the
        spine, the dip between the breasts), keeping its volume (Taubin smoothing: no shrinking). Cloth is laid
        over this, not over the skin"""
        if not hasattr(self, '_form'):
            P = self.V.copy(); mv = np.zeros(len(P), bool); mv[self.bodyv()] = True
            mv &= (self.headw < 0.5) & (self.hand < 0.5)
            # the chest first: nipples and the cleft between the breasts smoothed right away (cloth spans them)
            br = self.grp(lambda n: n.startswith('breast')); mb = mv & (br > 0.02)
            P = laplace(P, self.edges, mb, it=120, lam=0.5)
            for _ in range(int(self.spec.get('form_smooth', 120))):
                P = laplace(P, self.edges, mv, it=1, lam=0.5); P = laplace(P, self.edges, mv, it=1, lam=-0.53)
            # then the larger forms cloth never follows (the point of the breast, the navel, the lines of the
            # ribs and the belly): a Gaussian average over the surface in space (not over the mesh's edges,
            # which crowd round the nipples and the navel), moved along the normal only, on the torso
            from scipy.spatial import cKDTree
            sig = float(self.spec.get('form_sigma', 0.16)); tw = np.clip((0.6 - np.maximum(self.arm, self.leg)) / 0.3, 0, 1) * mv
            idx = np.where(tw > 0)[0]
            for _ in range(2):
                N = vnormals(P, self.T); kd = cKDTree(P[idx])
                # each point weighted by the area it stands for (the mesh is far denser at the nipples)
                tri = P[self.T]; ta = np.linalg.norm(np.cross(tri[:, 1] - tri[:, 0], tri[:, 2] - tri[:, 0]), axis=1) / 6
                va = np.zeros(len(P)); np.add.at(va, self.T.reshape(-1), np.repeat(ta, 3))
                nb = kd.query_ball_point(P[idx], 2.5 * sig)
                Pn = P.copy()
                for a, lst in zip(idx, nb):
                    Q = P[idx[lst]]; w = np.exp(-((Q - P[a]) ** 2).sum(1) / (2 * sig * sig)) * va[idx[lst]]
                    avg = (Q * w[:, None]).sum(0) / w.sum()
                    n = (N[idx[lst]] * w[:, None]).sum(0); n /= np.linalg.norm(n) + 1e-12   # the normal, averaged the same way
                    Pn[a] = P[a] + n * (((avg - P[a]) @ n) * tw[a])
                P = Pn
            P = laplace(P, self.edges, mb, it=10, lam=0.5)     # the crowded triangles at the nipples, evened out
            self._form = (P, vnormals(P, self.T))
        return self._form

    def tube(self, P, sel, joints, t_ref, t_lo, ease, taper=0.0, amount=1.0, pct=85):
        """cloth round a limb that hangs as a tube: past t_lo (0 at the first joint, 1 at the last, along the
        limb's bent axis through `joints`) each point is pushed out from the axis to at least the radius the
        cloth has at t_ref plus `ease`, narrowing by `taper` per unit of t; so a trouser leg falls straight from
        the knee and a sleeve does not cling to the forearm"""
        J = [np.asarray(j, np.float64) for j in joints]
        seg = [np.linalg.norm(J[i + 1] - J[i]) for i in range(len(J) - 1)]; tot = sum(seg)
        best = np.full(len(P), np.inf); T = np.zeros(len(P)); AX = np.zeros_like(P)
        acc = 0.0
        for i in range(len(J) - 1):
            a, d = J[i], J[i + 1] - J[i]
            u = np.clip(((P - a) @ d) / (d @ d), -0.3 if i == 0 else 0, 1.3 if i == len(J) - 2 else 1)
            ax = a + u[:, None] * d; dist = np.linalg.norm(P - ax, axis=1)
            m = dist < best; best[m] = dist[m]; AX[m] = ax[m]; T[m] = (acc + u[m] * seg[i]) / tot
            acc += seg[i]
        rad = P - AX; r = best + 1e-9
        near = sel & (np.abs(T - t_ref) < 0.05)
        if not near.any(): return P
        rr = np.percentile(r[near], pct)
        want = (rr + ease) * (1 - taper * np.clip(T - t_ref, 0, None))
        k = np.clip((T - t_lo) / 0.12, 0, 1) * amount
        rn = np.maximum(r, r * (1 - k) + want * k)
        P = P.copy(); P[sel] = AX[sel] + rad[sel] * (rn[sel] / r[sel])[:, None]
        return P

    def clear(self, P, gap, it=4):
        """push cloth points out until each is at least `gap` outside the body (along the body's normals
        near it): smoothing shrinks cloth over bumps (breasts, shoulder blades, knees), and this puts it back on
        top of them, so the cloth spans the hollows and never shows skin through it"""
        from scipy.spatial import cKDTree
        if not hasattr(self, '_kd'):
            bv = self.bodyv(); self._kdv = bv; F = self.form()[0]; self._kd = cKDTree(F[bv])
        F, FN = self.form(); BV = F[self._kdv]; BN = FN[self._kdv]
        P = P.copy(); g = np.broadcast_to(np.asarray(gap, np.float64), (len(P),))
        for _ in range(it):
            d, j = self._kd.query(P, k=10)
            s = ((P[:, None, :] - BV[j]) * BN[j]).sum(-1)              # height over each nearby body point
            lat = np.sqrt(np.maximum(d ** 2 - s ** 2, 0))
            need = np.where(lat < 0.25, g[:, None] - s, -1e9)           # only body points nearly under this one
            k = need.argmax(1); amt = need[np.arange(len(P)), k]
            mv = amt > 0
            P[mv] += BN[j[mv, k[mv]]] * amt[mv, None]
        return P

    # ----- a garment cut cleanly from the body: the region where field > 0, its edges cut exactly on field = 0
    def cut(self, field, attrs):
        """the body triangles where field > 0, clipped along field = 0 (new vertices on the cut edges, every
        attribute interpolated). attrs: {name: (N,) or (N, k) array}. Returns (attrs of the piece, tris, the
        piece's index into the body for vertices that are body vertices else -1, boundary flag)"""
        T = self.T; f = field
        pos = f[T] > 0; anyp = pos.any(1); full = pos.all(1)
        Ts = T[anyp]; ps = pos[anyp]
        used = np.unique(Ts[ps]); rm = -np.ones(len(f), np.int64); rm[used] = np.arange(len(used))
        out = {k: [np.asarray(v)[used]] for k, v in attrs.items()}
        src = [used.copy()]
        n = len(used); emap = {}
        def ev(a, b):
            nonlocal n
            key = (a, b) if a < b else (b, a)
            if key in emap: return emap[key]
            t = f[a] / (f[a] - f[b])
            for k, v in attrs.items():
                v = np.asarray(v); out[k].append((v[a] + t * (v[b] - v[a]))[None])
            src.append(np.array([-1])); emap[key] = n; n += 1
            return emap[key]
        tris = [rm[Ts[ps.all(1)]]]
        extra = []
        for tri, pp in zip(Ts[~ps.all(1)], ps[~ps.all(1)]):
            k = int(pp.sum()); i = int(np.argmax(pp != (k == 2)))     # the odd one out
            a, b, c = tri[i], tri[(i + 1) % 3], tri[(i + 2) % 3]
            if k == 1:                       # a inside alone
                extra.append([rm[a], ev(a, b), ev(a, c)])
            else:                            # a outside alone
                ab, ac = ev(a, b), ev(a, c)
                extra += [[ab, rm[b], rm[c]], [ab, rm[c], ac]]
        if extra: tris.append(np.array(extra, np.int64))
        A = {k: np.concatenate(v) for k, v in out.items()}
        Tl = np.concatenate(tris)
        bset = np.zeros(n, bool)
        for L in boundary_loops(Tl): bset[L] = True
        return A, Tl, np.concatenate(src), bset

    def garment(self, name, kind, color, field, offset, rough=0.85, smooth=12, hide=True, rim=0.05, extra_off=None,
                shape=None, taper=None, clear=True, double=False, gap_k=0.7, min_off=0.008, post_smooth=0, hem_smooth=None, region_smooth=None):
        """a garment (or hair, or brows) over the region field > 0: laid on the dress form, offset by its
        thickness (+ extra_off(P)), smoothed with its cut edges held, shaped (shape(P, A)), kept clear of the
        body, with a turned hem; the body under it removed"""
        Fm, FN = self.form()
        attrs = {'F': Fm, 'N': FN, 'V': self.V, 'W': self.W, 'arm': self.arm, 'leg': self.leg, 'hand': self.hand, 'foot': self.foot,
                 'headw': self.headw, 'tArm': self.tArm, 'tLeg': self.tLeg, 'f': field}
        A, Tl, src, bset = self.cut(field, attrs)
        Nn = A['N'] / (np.linalg.norm(A['N'], axis=1, keepdims=True) + 1e-9)
        off = np.full(len(A['F']), offset, np.float64)
        if extra_off is not None: off = off + extra_off(A['V'])
        ed = neighbours(Tl, len(A['F']))
        if taper:
            dist = np.full(len(off), np.inf); dist[bset] = 0
            el = np.linalg.norm(A['F'][ed[:, 0]] - A['F'][ed[:, 1]], axis=1)
            for _ in range(200):
                nd = np.full(len(off), np.inf); np.minimum.at(nd, ed[:, 0], dist[ed[:, 1]] + el)
                nd = np.minimum(nd, dist)
                if np.allclose(nd, dist): break
                dist = nd
            k = np.clip(dist / taper, 0, 1); k = k * k * (3 - 2 * k)
            off = min_off + (off - min_off) * k
        P = A['F'] + Nn * off[:, None]
        if smooth: P = laplace(P, ed, ~bset, it=smooth, lam=0.5)
        if shape is not None: P = shape(P, A)
        if post_smooth: P = laplace(P, ed, ~bset, it=post_smooth, lam=0.5)     # the shaped cloth evened out
        if region_smooth is not None:
            # cloth spanning a hollow or a point of the body it would never follow (the fork of the legs, the
            # point of the bust): smoothed further there, with a soft edge to the region
            wfn, it = region_smooth; wr = wfn(P, A) * (~bset)
            for _ in range(int(it)):
                q = np.zeros_like(P); np.add.at(q, ed[:, 0], P[ed[:, 1]])
                dg = np.bincount(ed[:, 0], minlength=len(P)).astype(np.float64); dg[dg == 0] = 1
                P = P + (0.5 * wr)[:, None] * (q / dg[:, None] - P)
        if clear: P = self.clear(P, np.maximum(off * gap_k, min_off))
        # the cut edges run smooth (a hem is a clean line, not the zigzag of the triangles it crosses)
        for L in boundary_loops(Tl):
            if len(L) < 6: continue
            L = np.array(L)
            for _ in range(int(hem_smooth if hem_smooth is not None else self.spec.get('hem_smooth', 16))): P[L] = 0.5 * P[L] + 0.25 * (np.roll(P[L], 1, 0) + np.roll(P[L], -1, 0))
        Wt = cloth_weights(A['W'])
        verts = [P]; tris = [Tl]; wts = [Wt]
        if rim:
            Nl = vnormals(P, Tl)
            for L in boundary_loops(Tl):
                k0 = sum(len(v) for v in verts)
                verts.append(P[L] - Nl[L] * rim); wts.append(Wt[L])
                nL = len(L)
                for a in range(nL):
                    b = (a + 1) % nL
                    tris.append(np.array([[L[a], L[b], k0 + b], [L[a], k0 + b, k0 + a]]))
        Vall = np.concatenate(verts); Tall = np.concatenate(tris)
        sm = np.zeros(len(Vall), bool); sm[:len(P)] = True
        Nall = smooth_normals(Vall, Tall, float(self.spec.get('normal_sigma', 0.05)), sm) if kind.startswith('cloth') else None
        self.parts.append(dict(name=name, kind=kind, color=color, rough=rough, V=Vall, T=Tall, W=np.concatenate(wts), double=double, N=Nall))
        if hide:
            # body triangles wholly inside, less a ring round the cut, go
            ins = field > 0
            cross = self.T[(ins[self.T].any(1)) & ~(ins[self.T].all(1))]
            ring = np.zeros(len(field), bool); ring[cross.reshape(-1)] = True
            e = self.edges; nb = ring.copy(); nb[e[ring[e[:, 0]], 1]] = True
            self.body_keep &= ~((ins & ~nb)[self.T].all(1))
        return A

    # ----- a garment: the body's surface over a region, offset and hemmed
    def shell(self, name, kind, color, mask_f, offset, rough=0.85, smooth=6, hide=True, rim=0.06, snap=None, extra_off=None, swell=None, clear=True, taper=None, shape=None, on_form=True):
        """mask_f(V) -> float per vertex (> 0 inside). offset in body units (dm). snap(i, P) -> P moved to the cut."""
        V = self.V; T = self.T
        inside = mask_f(V) > 0
        sel = inside[T].all(1)
        if not sel.any(): return
        Ts = T[sel]; used = np.unique(Ts); remap = -np.ones(len(V), np.int64); remap[used] = np.arange(len(used))
        if on_form: Fm, FN = self.form(); P = Fm[used].copy(); Nn = FN[used].copy()
        else: P = V[used].copy(); Nn = self.N[used].copy()
        off = np.full(len(used), offset, np.float64)
        if extra_off is not None: off = off + extra_off(V[used])
        Tl = remap[Ts]
        ed = neighbours(Tl, len(P))
        bl = boundary_loops(Tl); bset = np.zeros(len(P), bool)
        for L in bl: bset[L] = True
        if taper:
            # the edge comes down to the skin (a hairline, not a helmet): the offset grows with the distance in
            # from the boundary, measured over the surface
            dist = np.full(len(P), np.inf); dist[bset] = 0
            el = np.linalg.norm(P[ed[:, 0]] - P[ed[:, 1]], axis=1)
            for _ in range(60):
                nd = np.full(len(P), np.inf); np.minimum.at(nd, ed[:, 0], dist[ed[:, 1]] + el)
                nd = np.minimum(nd, dist)
                if np.allclose(nd, dist): break
                dist = nd
            k = np.clip(dist / taper, 0, 1); k = k * k * (3 - 2 * k)
            off = 0.012 + (off - 0.012) * k
        P = P + Nn * off[:, None]
        if snap is not None:
            for i in np.where(bset)[0]: P[i] = snap(used[i], P[i])
        # smooth the cloth: removes the body's small forms (navel, collarbones, knuckles of the spine), keeps the hems still
        if smooth: P = laplace(P, ed, ~bset, it=smooth, lam=0.5)
        if swell is not None: P = P + vnormals(P, Tl) * swell(P)[:, None]
        if shape is not None: P = shape(P, used)
        if clear: P = self.clear(P, off * 0.7 if not taper else np.maximum(off * 0.7, 0.008))
        Wt = self.W[used]
        verts = [P]; tris = [Tl]; wts = [Wt]
        # a turned hem: each boundary loop is extruded inward toward the body, so the edge has thickness
        if rim:
            Nl = vnormals(P, Tl)
            base = len(P)
            for L in bl:
                k0 = sum(len(v) for v in verts)
                inner = P[L] - Nl[L] * rim
                verts.append(inner); wts.append(Wt[L])
                n = len(L)
                for a in range(n):
                    b = (a + 1) % n
                    tris.append(np.array([[L[a], L[b], k0 + b], [L[a], k0 + b, k0 + a]]))
        Pv = np.concatenate(verts); Tt = np.concatenate(tris); Wv = np.concatenate(wts)
        self.parts.append(dict(name=name, kind=kind, color=color, rough=rough, V=Pv, T=Tt, W=Wv))
        if hide:
            # body faces wholly under the cloth (shrunk by one ring) go
            ins2 = inside.copy()
            bnd_body = used[bset]
            ins2[bnd_body] = False
            for a, b in self.edges:
                pass
            ring = np.zeros(len(V), bool); ring[bnd_body] = True
            nb = np.zeros(len(V), bool); e = self.edges; nb[e[ring[e[:, 0]], 1]] = True
            ins2[nb] = False
            self.body_keep &= ~ins2[T].all(1)
        return used

    # ------------------------------------------------------------ clothes
    def armlen(self, sd):
        return np.linalg.norm(np.asarray(self.J['wrist.' + sd]['head']) - self.J['upperarm01.' + sd]['head'])

    def leglen(self, sd):
        return np.linalg.norm(np.asarray(self.J['foot.' + sd]['head']) - self.J['upperleg01.' + sd]['head'])

    def top(self, o):
        sleeve = float(o.get('sleeve', 0.4)); hem = o.get('hem', -0.15); color = o.get('color', '#5c6f86')
        neck = o.get('neck', 'crew'); off = float(o.get('fit', 0.06)); kind = o.get('kind', 'cloth:cotton')
        J = self.J; hipY = self.hipY; neckY = self.neckY; V = self.V
        hemY = hipY + hem
        nC = J['neck01']['head']
        def neck_cut(P):
            # crew: a ring round the base of the neck, lower in front; v: a V down the chest; collar: higher
            dz = P[:, 2] - nC[2]; dx = np.abs(P[:, 0])
            front = np.clip(dz / 1.0, 0, 1)
            if neck == 'v': y = neckY - 0.25 - float(o.get('v_depth', 1.0)) * front * np.clip(1 - dx / 0.6, 0, 1)
            elif neck == 'collar': y = neckY - 0.02 - 0.5 * front * np.clip(1 - dx / 0.45, 0, 1)
            elif neck == 'hood': y = neckY + 0.2 - 0.3 * front
            else: y = neckY - 0.12 - 0.4 * front * np.clip(1 - (dx / 0.85) ** 2, 0, 1)
            return y
        # the region, as a signed distance (dm): the neckline, the hem, the sleeve ends, never the head or hands
        f = np.minimum(neck_cut(V) - V[:, 1], V[:, 1] - hemY)
        La = self.armlen('L')
        f = np.where(self.arm > 0.35, np.minimum(f, (sleeve - self.tArm) * La), f)
        f = np.minimum(f, (0.25 - self.hand) * 4)
        f = np.where(self.headw > 0.3, -1.0, f)
        f = np.where((self.leg > 0.95), np.minimum(f, -0.01), f)
        loose = float(o.get('loose', 0.5))
        chestY = J['spine02']['head'][1] if 'spine02' in J else neckY - 1.2
        def extra(P):
            return loose * 0.12 * np.clip((chestY - P[:, 1]) / 1.6, 0, 1)
        hang = float(o.get('hang', 0.55)); sease = float(o.get('sleeve_ease', 0.1))
        def shape(P, A):
            # sleeves hang as tubes from the upper arm
            for sd, xs in (('L', A['V'][:, 0] > 0), ('R', A['V'][:, 0] <= 0)):
                sel = xs & (A['arm'] > 0.5)
                P = self.tube(P, sel, [J['upperarm01.' + sd]['head'], J['lowerarm01.' + sd]['head'], J['wrist.' + sd]['head']], 0.3, 0.2, sease, taper=float(o.get('sleeve_taper', 0.7)), pct=55)
            # a long sleeve ends in a cuff gathered round the wrist (a knit's rib, a shirt's buttoned band),
            # not in the open end of a tube
            if sleeve > 0.6 and float(o.get('cuff', 0.09)) > 0:
                for sd, xs in (('L', A['V'][:, 0] > 0), ('R', A['V'][:, 0] <= 0)):
                    a0 = np.asarray(J['lowerarm01.' + sd]['head']); a1 = np.asarray(J['wrist.' + sd]['head']); d = a1 - a0
                    u = np.clip(((P - a0) @ d) / (d @ d), 0, 1.2)[:, None]; ax = a0 + u * d
                    uf = np.clip(((A['F'] - a0) @ d) / (d @ d), 0, 1.2)[:, None]; rF = np.linalg.norm(A['F'] - (a0 + uf * d), axis=1)
                    q = P - ax; r = np.linalg.norm(q, axis=1) + 1e-9
                    k = np.clip((A['tArm'] - (sleeve - float(o.get('cuff', 0.09)))) / 0.05, 0, 1); k = k * k * (3 - 2 * k)
                    k = k * (xs & (A['arm'] > 0.5))
                    # one radius for the whole cuff (the wrist's own, at the cuff), so the thumb's root or a
                    # stray body vertex under the hem never pushes a flap of the band out
                    band = (k > 0.5) & np.isfinite(rF)
                    want = (np.median(rF[band]) if band.sum() > 8 else rF) + off * 1.4
                    rn = r + k * (want - r)
                    P = P.copy(); P = ax + q * (rn / r)[:, None] * k[:, None] + (P - ax) * (1 - k[:, None])
            # the body of the garment spans the hollows of the torso as cloth does: round each level it is a
            # string round the body (the convex hull of the slice: across the cleft between the breasts, the
            # spine, the small of the back), and down each side it falls straight from what stands out most
            # (the bust, the shoulder blades) instead of tucking in under it (the upper envelope along the
            # height). `hang` 0 hugs, 1 is fully taut
            tor = (A['arm'] < 0.3) & (A['headw'] < 0.2) & (P[:, 1] < neckY - 0.35)
            if tor.sum() > 50:
                P = P.copy(); P[tor] = self.drape(P[tor], neckY - float(o.get('drape_top', 0.7)), hug=float(o.get('hug', 0.0)), hang=hang)
            return P
        def bust(P, A):
            # the points of the chest: cloth stretches across them, it never shows a nipple
            br = sum(A['W'][:, self.bix[n]] for n in ('breast.L', 'breast.R') if n in self.bix)
            return np.clip(np.asarray(br) * 3, 0, 1) * (A['arm'] < 0.3)
        A = self.garment(o.get('name', 'top'), kind, color, f, off, rough=o.get('rough', 0.88), extra_off=extra,
                         smooth=int(o.get('smooth', 40)), shape=shape, rim=float(o.get('rim', 0.05)), post_smooth=int(o.get('post_smooth', 6)),
                         region_smooth=(bust, int(o.get('bust_smooth', 40))))
        if neck == 'collar': self.collar(o, color, kind)
        if neck == 'v' and o.get('lapels'): self.lapels(o, color, kind)
        if neck in ('crew', 'v') and self.spec.get('look') == 'stylised' and o.get('rib', True):
            self.rib(self.parts[-1], o.get('rib_color', color), kind, float(o.get('rib_r', 0.06)))
        return A

    def rib(self, part, color, kind, r):
        """a knit's or a tee's neckband: a soft rolled band round the neckline (the top edge of the garment), so
        the opening reads as a finished edge, not the cut rim of a shell"""
        Pg, Tg = part['V'], part['T']; loops = boundary_loops(Tg)
        if not loops: return
        L = max(loops, key=lambda l: Pg[l, 1].mean())
        if len(L) < 12: return
        pts = Pg[L]; Wl = part['W'][L]; Ng = vnormals(Pg, Tg)[L]
        # evened out along the loop (a closed curve), resampled to even spacing
        for _ in range(8): pts = 0.5 * pts + 0.25 * (np.roll(pts, 1, 0) + np.roll(pts, -1, 0))
        seg = np.linalg.norm(np.roll(pts, -1, 0) - pts, axis=1); cs = np.concatenate([[0], np.cumsum(seg)])
        n = 96; tq = np.linspace(0, cs[-1], n, endpoint=False)
        P = np.stack([np.interp(tq, cs, np.concatenate([pts[:, k], pts[:1, k]])) for k in range(3)], 1)
        Nl = np.stack([np.interp(tq, cs, np.concatenate([Ng[:, k], Ng[:1, k]])) for k in range(3)], 1)
        for _ in range(6): Nl = 0.5 * Nl + 0.25 * (np.roll(Nl, 1, 0) + np.roll(Nl, -1, 0))
        idx = np.clip(np.searchsorted(cs, tq) - 1, 0, len(L) - 1); Wn = Wl[idx]
        P = np.vstack([P, P[:2]]); Wn = np.vstack([Wn, Wn[:2]]); Nl = np.vstack([Nl, Nl[:2]])
        # a rolled edge: a round band centred on the cut, so half of it stands proud of the cloth all round
        c = P[:-2].mean(0); up = P - c; up[:, 1] = 0
        hc = np.array(hexc(color)) * 0.9
        self._lock('neckband', kind, '#%02x%02x%02x' % tuple(int(255 * min(1, x)) for x in hc), P, np.full(len(P), r), Wn, flat=1.0, up=up, segs=12, cap=0)

    def drape(self, P, topY, hug=0.08, hang=0.8, nb=96, dy=0.06):
        """cloth round a torso, P (n, 3) the torso part of a garment: each horizontal slice pushed out to its
        convex hull (less `hug` of the gap kept, so the cloth still shows the form under it a little), then,
        below topY, along each direction from the torso's axis, out to the upper envelope of those radii
        down the height (blended by `hang`): it falls from the bust and the shoulder blades"""
        from scipy.spatial import ConvexHull
        c = np.array([0.0, np.median(P[:, 2])])
        y0, y1 = P[:, 1].min(), P[:, 1].max(); ns = max(2, int((y1 - y0) / dy) + 1)
        si = np.clip(((P[:, 1] - y0) / dy).astype(int), 0, ns - 1)
        q = P[:, [0, 2]] - c; r = np.linalg.norm(q, axis=1) + 1e-9; th = np.arctan2(q[:, 0], q[:, 1])
        ang = np.linspace(-np.pi, np.pi, nb, endpoint=False) + np.pi / nb
        D = np.stack([np.sin(ang), np.cos(ang)], 1)
        H = np.full((ns, nb), np.nan)
        for k in range(ns):
            m = si == k
            if m.sum() < 6: continue
            Q = q[m]
            try: hull = ConvexHull(Q)
            except Exception: continue
            # the radius of the hull along each direction: the ray from the axis to the hull's edge
            E = hull.equations                      # n.x + d <= 0 inside
            den = D @ E[:, :2].T                    # (nb, faces)
            with np.errstate(divide='ignore', invalid='ignore'):
                t = np.where(den > 1e-9, -E[:, 2][None] / den, np.inf)
            H[k] = t.min(1)
        # fill gaps (slices with too few points) from neighbours
        for k in range(ns):
            if np.isnan(H[k]).all():
                j = [i for i in range(ns) if not np.isnan(H[i]).all()]
                if j: H[k] = H[min(j, key=lambda i: abs(i - k))]
        H = np.where(np.isfinite(H), H, np.nan)
        ys = y0 + (np.arange(ns) + 0.5) * dy
        # down each direction: the upper envelope of the radius over the height below topY (a concave majorant,
        # so a straight fall from the widest point and a straight span between two that stand out)
        G = H.copy()
        below = ys < topY
        for b in range(nb):
            col = H[:, b]; ok = below & np.isfinite(col)
            idx = np.where(ok)[0]
            if len(idx) < 3: continue
            pts = [(ys[i], col[i]) for i in idx]
            hull = []
            for p in pts:                           # upper hull, monotone chain
                while len(hull) >= 2 and ((hull[-1][0] - hull[-2][0]) * (p[1] - hull[-2][1]) - (hull[-1][1] - hull[-2][1]) * (p[0] - hull[-2][0])) >= 0:
                    hull.pop()
                hull.append(p)
            hx, hy = np.array(hull).T
            env = np.interp(ys[idx], hx, hy)
            G[idx, b] = col[idx] + hang * (env - col[idx])
        # each point's target radius: bilinear in (height, direction)
        fy = np.clip((P[:, 1] - y0) / dy - 0.5, 0, ns - 1); k0 = np.floor(fy).astype(int); k1 = np.minimum(k0 + 1, ns - 1); wy = fy - k0
        fb = (th + np.pi) / (2 * np.pi) * nb - 0.5; b0 = np.floor(fb).astype(int) % nb; b1 = (b0 + 1) % nb; wb = fb - np.floor(fb)
        def g(k, bb): return G[k, bb]
        # a little blur over neighbouring slices and directions: the cloth is one smooth sheet
        for _ in range(6):
            Gp = np.pad(G, ((1, 1), (0, 0)), mode='edge')
            G = 0.25 * Gp[:-2] + 0.5 * Gp[1:-1] + 0.25 * Gp[2:]
            G = 0.25 * np.roll(G, 1, 1) + 0.5 * G + 0.25 * np.roll(G, -1, 1)
        want = (g(k0, b0) * (1 - wb) + g(k0, b1) * wb) * (1 - wy) + (g(k1, b0) * (1 - wb) + g(k1, b1) * wb) * wy
        want = np.where(np.isfinite(want), want, r)
        rn = np.maximum(r, r + (1 - hug) * (want - r))
        out = P.copy(); out[:, 0] = c[0] + q[:, 0] * rn / r; out[:, 2] = c[1] + q[:, 1] * rn / r
        return out

    def collar(self, o, color, kind):
        """a shirt collar on the neckline of the garment just built: a stand that rises close round the neck,
        then the fall turned down over it to lie on the shoulders, open at the throat with its two points"""
        part = self.parts[-1]; P = part['V']; Wt = part['W']; T = part['T']
        loops = boundary_loops(T)
        L = np.array(max(loops, key=lambda l: P[l, 1].mean()))       # the neckline: the highest loop
        ring = P[L]; c = ring.mean(0)
        q = ring - c; az = np.arctan2(q[:, 0], q[:, 2])
        o_ = np.argsort(az); L = L[o_]; ring = ring[o_]; q = q[o_]; az = az[o_]
        # start the strip at the back so the opening (az near 0, the front) falls between its two ends
        st = np.argmin(np.abs(np.abs(az) - np.pi)); idx = np.roll(np.arange(len(L)), -st)
        L = L[idx]; ring = ring[idx]; q = q[idx]; az = az[idx]
        az = np.unwrap(az)
        if az[-1] < az[0]: L = L[::-1]; ring = ring[::-1]; q = q[::-1]; az = az[::-1]
        out = q.copy(); out[:, 1] = 0; out /= np.linalg.norm(out, axis=1, keepdims=True) + 1e-9
        up = np.array([0, 1.0, 0])
        hs = float(o.get('collar_stand', 0.28)); hf = float(o.get('collar_fall', 0.36))
        # the neck's radius a stand's height up
        nv = (self.neckw > 0.5) & (self.headw < 0.5)
        yy = ring[:, 1].mean() + hs
        sel = nv & (np.abs(self.V[:, 1] - yy) < 0.12)
        nr = np.median(np.linalg.norm((self.V[sel] - c)[:, [0, 2]], axis=1)) if sel.sum() > 5 else 0.5
        rh = np.linalg.norm(q[:, [0, 2]], axis=1)
        front = np.clip(np.cos(az), 0, 1)
        # the throat stays open: the stand is lower in front and the collar's two ends stop short of the middle
        h1 = hs * (1 - 0.45 * front ** 2)
        r1 = c + out * np.minimum(rh, nr + 0.05)[:, None] + up * (ring[:, 1] - c[1] + h1)[:, None]
        r2 = r1 + out * 0.035 + up * 0.012
        tip = 0.16 * np.clip((front - 0.8) / 0.2, 0, 1)                  # the collar points, longer in front
        r3 = r2 + out * (0.13 + 0.06 * front)[:, None] - up * (h1 + hf * 0.55 + tip)[:, None] + np.array([0, 0, 1.0]) * (0.05 * front + tip * 0.3)[:, None]
        # smooth each row along the neckline: the ring's vertices sit unevenly, and a collar that follows them
        # exactly shows teeth along its edge
        def sm(R, k=4):
            R = R.copy()
            for _ in range(k): R[1:-1] = 0.25 * R[:-2] + 0.5 * R[1:-1] + 0.25 * R[2:]
            return R
        r1, r2, r3 = sm(r1), sm(r2), sm(r3, 8)
        rows = [ring + out * 0.005, r1, r2, r3]
        keep = np.abs(np.angle(np.exp(1j * az))) > float(o.get('collar_gap', 0.22))     # the opening at the throat
        n = len(L); Pn = np.concatenate(rows); Wn = np.concatenate([Wt[L]] * 4)
        if self.spec.get('look') == 'stylised':
            Vs, Ts, Ws = slab(rows, [Wt[L]] * 4, 0.022, keep=keep)
            self.parts.append(dict(name='collar', kind=kind, color=color, rough=part['rough'], V=Vs, T=Ts, W=Ws,
                                   slab=(rows, [Wt[L]] * 4, 0.022, keep)))
            return
        tris = []
        for r in range(3):
            for a in range(n - 1):
                b = a + 1
                if not (keep[a] and keep[b]): continue
                i0 = r * n; i1 = (r + 1) * n
                tris += [[i0 + a, i0 + b, i1 + b], [i0 + a, i1 + b, i1 + a]]
        self.parts.append(dict(name='collar', kind=kind, color=color, rough=part['rough'], V=Pn, T=np.array(tris), W=Wn, double=True))

    def lapels(self, o, color, kind):
        """the lapels of a coat or jacket: down each side of its V the cloth folds back on itself, a band lying
        on the chest that is widest at the notch under the collar and narrows to nothing where the coat
        closes; round the back of the neck it is the collar, standing a little. Width o['lapels'] (dm)."""
        part = self.parts[-1]; P = part['V']; Wt = part['W']; T = part['T']
        loops = boundary_loops(T)
        L = np.array(max(loops, key=lambda l: P[l, 1].mean()))
        ring = P[L]; c = ring.mean(0)
        az = np.arctan2(ring[:, 0] - c[0], ring[:, 2] - c[2])
        # start at the back of the neck, run round to the back again, so the V's bottom is mid-strip
        st = np.argmin(np.abs(np.abs(az) - np.pi)); idx = np.roll(np.arange(len(L)), -st)
        L = L[idx]; ring = ring[idx]; az = np.unwrap(az[idx])
        if az[-1] < az[0]: L = L[::-1]; ring = ring[::-1]; az = az[::-1]
        Nl = vnormals(P, T)
        width = float(o['lapels']); y_top = ring[:, 1].max(); y_bot = ring[:, 1].min()
        t = np.clip((y_top - ring[:, 1]) / max(y_top - y_bot, 1e-6), 0, 1)
        front = np.clip(np.cos(az), 0, 1)
        # the lapel's width down the V: rises to the notch, then tapers to the closing point
        fb = np.clip((front - 0.25) / 0.2, 0, 1); fb = fb * fb * (3 - 2 * fb)       # no step at the notch
        w = width * (fb * np.clip(t / 0.18, 0.45, 1) * np.clip((1 - t) / 0.7, 0, 1) + (1 - fb) * 0.55)
        side = np.sign(ring[:, 0]); side[side == 0] = 1
        from scipy.spatial import cKDTree
        kd = cKDTree(P)
        # out across the chest (in front), or down over the shoulders (round the back)
        lat = np.stack([side * front, -(1 - front), np.zeros_like(front)], 1)
        lat /= np.linalg.norm(lat, axis=1, keepdims=True) + 1e-9
        def smooth(A, k):                                                    # along the strip, ends held
            A = A.copy()
            for _ in range(k): A[1:-1] = 0.25 * A[:-2] + 0.5 * A[1:-1] + 0.25 * A[2:]
            return A
        # the fold line: the V's cut edge (a zigzag of the coat's triangles) smoothed, and set a little in over
        # the opening so it covers the teeth of the cut
        Nr = smooth(Nl[L], 6); Nr /= np.linalg.norm(Nr, axis=1, keepdims=True) + 1e-9
        fold = smooth(ring, 10) - lat * 0.03
        inner = fold + Nr * 0.07
        # the outer edge: out across the coat by the lapel's width, laid on the coat's surface (projected onto
        # its tangent plane at the nearest point, not snapped to a vertex, which makes a saw edge)
        tgt = fold + lat * w[:, None]
        _, ni = kd.query(tgt)
        No = smooth(Nl[ni], 8); No /= np.linalg.norm(No, axis=1, keepdims=True) + 1e-9
        tgt = tgt - ((tgt - P[ni]) * No).sum(1, keepdims=True) * No
        outer = smooth(tgt, 12) + No * 0.085
        mid = 0.5 * (inner + outer) + 0.5 * (Nr + No) * 0.03                # a soft roll along the fold
        rows = [inner, mid, outer]
        n = len(L); Pn = np.concatenate(rows)
        W0 = smooth(Wt[L].astype(np.float64), 6); W1 = smooth(Wt[ni].astype(np.float64), 10)       # skinned as smoothly as it is shaped
        Wn = np.concatenate([W0, 0.5 * (W0 + W1), W1])
        if self.spec.get('look') == 'stylised':
            # solid cloth with a rounded edge (the flat sheet's back showed as pale shards)
            Vs, Ts, Ws = slab(rows, [W0, 0.5 * (W0 + W1), W1], 0.03)
            self.parts.append(dict(name='lapels', kind=kind, color=o.get('lapel_color', color), rough=part['rough'], V=Vs, T=Ts, W=Ws))
            return
        tris = []
        for r in range(2):
            for a in range(n - 1):
                b = a + 1; i0 = r * n; i1 = (r + 1) * n
                tris += [[i0 + a, i0 + b, i1 + b], [i0 + a, i1 + b, i1 + a]]
        self.parts.append(dict(name='lapels', kind=kind, color=o.get('lapel_color', color), rough=part['rough'], V=Pn, T=np.array(tris), W=Wn, double=True))

    def bottoms(self, o):
        length = float(o.get('length', 0.97)); color = o.get('color', '#2f3d56'); waist = o.get('waist', 0.35)
        off = float(o.get('fit', 0.07)); kind = o.get('kind', 'cloth:denim')
        J = self.J; V = self.V
        topY = self.hipY + waist
        Ll = self.leglen('L')
        f = topY - V[:, 1]
        f = np.where(self.leg > 0.3, np.minimum(f, (length - self.tLeg) * Ll), f)
        f = np.where((self.torso > 0.3) & (V[:, 1] < self.hipY - 2.5), -1.0, f)
        f = np.minimum(f, (0.3 - self.foot) * 4)
        f = np.where((self.arm > 0.3) | (self.headw > 0.3), -1.0, f)
        # the leg of the trousers: from the knee down it falls straight (as wide as at the knee, plus ease),
        # not following the calf in; o.straight 0 for tights, 1 for a straight leg
        straight = float(o.get('straight', 1.0)); ease = float(o.get('ease', 0.05))
        def shape(P, A):
            for sd, xs in (('L', A['V'][:, 0] > 0), ('R', A['V'][:, 0] <= 0)):
                sel = xs & (A['leg'] > 0.3) & (A['tLeg'] > 0.3)
                P = self.tube(P, sel, [J['upperleg01.' + sd]['head'], J['lowerleg01.' + sd]['head'], J['foot.' + sd]['head']], 0.5, 0.42, ease, taper=0.15, amount=straight)
            return P
        # the fork of the legs: cloth bridges it in a soft fold, not drawn up into it (the body's groin under
        # trousers reads as anatomy)
        bv = self.bodyv(); mb = np.zeros(len(V), bool); mb[bv] = True
        cz = (np.abs(V[:, 0]) < 0.06) & mb & (self.headw < 0.1) & (V[:, 1] < self.hipY + 0.5)
        cy = V[cz, 1].min() if cz.any() else self.hipY - 0.85
        def fork(P, A):
            wy = np.clip(1 - np.abs(P[:, 1] - (cy - 0.05)) / 0.45, 0, 1); wx = np.clip(1 - np.abs(P[:, 0]) / 0.45, 0, 1)
            return np.clip(1.6 * wy * wx, 0, 1)
        return self.garment(o.get('name', 'trousers'), kind, color, f, off, rough=o.get('rough', 0.9), smooth=int(o.get('smooth', 24)), shape=shape, double=True,
                            region_smooth=(fork, int(o.get('fork_smooth', 60))))

    def under_coat(self):
        """under an outer layer (a jacket, a coat, a sweater over a shirt), the inner layer is cut away wherever
        the outer one lies close over it: only what shows (the V of the chest, the collar, the cuffs past the
        sleeves) is kept, so a raised arm or a twist never pushes the shirt out through the layer over it"""
        from scipy.spatial import cKDTree
        outer_names = ('top', 'jacket', 'coat', 'frockcoat', 'lapels', 'coatskirt')
        tailored = ('jacket', 'coat', 'frockcoat', 'lapels', 'coatskirt')     # cut to lie over a shirt: nothing comes out through them
        fore = np.array([any(k in b['name'] for k in ('lowerarm', 'wrist', 'finger', 'metacarpal')) for b in self.bones])
        for i, p in enumerate(self.parts):
            if p['name'] not in ('top', 'collar') or len(p['T']) == 0: continue
            outs = [q for q in self.parts[i + 1:] if q['name'] in outer_names and len(q['T'])]
            if not outs: continue
            Q = np.concatenate([q['V'] for q in outs])
            # how far each outer point is from that layer's edges (the V, the hem, the sleeve ends)
            # (an edge another outer layer covers, a frock coat's waist seam under its skirts, is no opening)
            Bl = []
            for q in outs:
                bl = boundary_loops(q['T'])
                if not bl: Bl.append(q['V'][:1] + 1e3); continue
                B = q['V'][np.concatenate(bl)]
                others = [r['V'] for r in outs if r is not q and r['name'] == 'coatskirt']   # (lapels over the V leave it open)
                if others:
                    B = B[cKDTree(np.concatenate(others)).query(B)[0] > 0.15]
                Bl.append(B if len(B) else q['V'][:1] + 1e3)
            Bq = np.concatenate(Bl)
            # (any outer layer: a sweater's sleeve over a fuller shirt sleeve hides it at the elbow just as a coat's does)
            far_edge = (cKDTree(Bq).query(Q)[0] > 0.22)
            d, j = cKDTree(Q).query(p['V'])
            # covered: the outer layer lies over the vertex, out along its normal (near the edge of a V the
            # nearest outer point is off to the side, and the shirt there shows); away from the outer layer's
            # edges, an inner vertex that came out through it (the shirt looser than a fitted coat at the waist,
            # a shirt sleeve fuller than the coat's) is covered too: it can never show there
            Cv = Q[j] - p['V']
            Nv = vnormals(p['V'], p['T'])
            covered = (d < 0.3) & (((Cv * Nv).sum(1) > 0.85 * d) | far_edge[j])
            keep = ~covered[p['T']].all(1)
            if p.get('slab') is not None:
                # a solid collar is cut whole columns at a time (a column is one step along the neckline, through
                # every row and both faces) and rebuilt with its walls: cut a triangle at a time, the slab's thin
                # walls and half-covered quads stay behind as jagged shards along the sweater's edge
                rows, Wr, th, k0 = p['slab']; n = len(rows[0])
                col = np.arange(len(p['V'])) % n
                frac = np.bincount(col, covered.astype(float), n) / np.maximum(np.bincount(col, None, n), 1)
                ck = np.asarray(k0, bool) & (frac < 0.5)
                # short runs: a gap of a few columns closes (the collar stays whole where the outer layer only
                # grazes it), and a short run of kept columns between cut ones goes (a strip reads as a shard)
                def runs(b):
                    out = []; i = 0
                    while i < n:
                        j = i
                        while j < n and b[j] == b[i]: j += 1
                        out.append((i, j, bool(b[i]))); i = j
                    return out
                for a_, b_, v in runs(ck):
                    if not v and b_ - a_ <= 4 and a_ > 0 and b_ < n and np.asarray(k0, bool)[a_:b_].all(): ck[a_:b_] = True
                for a_, b_, v in runs(ck):
                    if v and b_ - a_ < max(8, n // 16): ck[a_:b_] = False
                p['V'], p['T'], p['W'] = slab(rows, Wr, th, keep=ck)
                keep = np.ones(len(p['T']), bool)
            # under a coat whose skirts hang from its waist seam the shirt never shows below the seam: its tail
            # (which a seam's close fit would push out through the cloth) is cut a little above it
            sk = [q for q in outs if q['name'] == 'coatskirt']
            if sk:
                seam = sk[0]['V'][:, 1].max()
                keep &= ~(p['V'][p['T'], 1] < seam + 0.25).all(1)
            p['T'] = p['T'][keep]
            # what the cut leaves as islands (a few triangles of shirt cut off from the rest, standing on edge
            # under the outer layer's rim) goes: each reads as a pale shard along the neckline or the cuff
            if len(p['T']) and p.get('slab') is None:
                lab = tri_components(p['T'], len(p['V']))
                cnt = np.bincount(lab)
                p['T'] = p['T'][cnt[lab] >= max(60, int(0.02 * cnt.max()))]
            # what is kept but lies near under the outer edge sinks a little toward the body, so the outer edge
            # stays on top when a shoulder lifts (not at the cuffs, which show past the sleeve)
            near = (d < 0.4) & ((Cv * Nv).sum(1) > 0.3 * d) & (p['W'][:, fore].sum(1) < 0.2)
            mv = Nv * (0.06 * near)[:, None]
            if p.get('slab') is not None:
                # a solid collar's two faces move together (each back vertex as its front one): moved apart,
                # the back face stands out past the front's edge as a pale strip
                m_ = len(p['V']) // 2; mv[m_:] = mv[:m_]
            p['V'] = p['V'] - mv

    def buttons(self, name, n, color=None):
        """a row of n cloth-covered buttons down the closing edge of a coat, from just below the V of its lapels to
        just above its waist hem: small domed discs lying on the cloth, a shade darker than it, matt; each rides
        on the coat vertex under it"""
        part = next((q for q in self.parts if q['name'] == name), None)
        if part is None or n <= 0: return
        P = part['V']; Wp = part['W']
        front = (np.abs(P[:, 0]) < 0.1) & (P[:, 2] > np.median(P[:, 2]))
        if front.sum() < 10: return
        ytop = P[front, 1].max(); ybot = P[:, 1].min()
        y0 = ytop - 0.18; y1 = ybot + 0.22
        if y0 <= y1: return
        col = np.array(hexc(color)) if color else np.clip(np.array(hexc(part['color'])) * 1.9 + 0.03, 0, 1)
        r = 0.1; segs, rows = 14, 5
        allV, allT, allW = [], [], []
        for i in range(n):
            y = y0 + (y1 - y0) * i / max(n - 1, 1)
            m = front & (np.abs(P[:, 1] - y) < 0.12)
            if not m.any(): continue
            idx = np.nonzero(m)[0]; j = idx[np.argmax(P[idx, 2] - 2.0 * np.abs(P[idx, 0] - 0.04))]
            c = P[j]
            sel = (np.abs(P[:, 1] - c[1]) < 0.3) & (np.abs(P[:, 0]) < 0.8)
            ax = np.array([0.0, c[1], np.mean(P[sel, 2]) - 0.6]); nrm = c - ax; nrm[1] = 0; nrm /= np.linalg.norm(nrm) + 1e-9
            t1 = np.cross([0.0, 1.0, 0.0], nrm); t1 /= np.linalg.norm(t1) + 1e-9; t2 = np.cross(nrm, t1)
            base = len(allV) and sum(len(v) for v in allV)
            V_ = [c + nrm * 0.03]
            for rr in range(1, rows + 1):
                ph = rr / rows * math.pi / 2
                for k in range(segs):
                    a = 2 * math.pi * k / segs
                    V_.append(c + nrm * (0.006 + 0.03 * math.cos(ph)) + r * math.sin(ph) * (math.cos(a) * t1 + math.sin(a) * t2))
            T_ = [[0, 1 + (k + 1) % segs, 1 + k] for k in range(segs)]
            for rr in range(rows - 1):
                for k in range(segs):
                    a0 = 1 + rr * segs + k; a1 = 1 + rr * segs + (k + 1) % segs
                    T_ += [[a0, a1, a0 + segs], [a1, a1 + segs, a0 + segs]]
            allV.append(np.array(V_)); allT.append(np.array(T_) + base); allW.append(np.tile(Wp[j], (len(V_), 1)))
        if not allV: return
        self.parts.append(dict(name=name + '-buttons', kind='cloth:wool', color='#%02x%02x%02x' % tuple(int(255 * x) for x in np.clip(col, 0, 1)),
                               rough=0.6, V=np.concatenate(allV), T=np.concatenate(allT), W=np.concatenate(allW), double=True))

    def skirt(self, o):
        """a skirt: the body's hips plus a cone that hangs to `length` (fraction of the leg)"""
        color = o.get('color', '#6b3a3a'); length = float(o.get('length', 0.45)); topY = self.hipY + float(o.get('waist', 0.3))
        J = self.J; V = self.V
        # waist ring from the body
        if o.get('ring', True):
            self.bottoms({'name': 'skirt-top', 'length': 0.12, 'waist': o.get('waist', 0.3), 'color': color, 'kind': o.get('kind', 'cloth:wool'), 'fit': 0.07})
        # cone
        knee = (J['lowerleg01.L']['head'][1] + J['lowerleg01.R']['head'][1]) / 2
        hipY = self.hipY; y0 = hipY + float(o.get('top', -0.6)); y1 = hipY + (knee - hipY) * length * 2.0
        # a coat's skirts start at its bodice's hem (the waist seam), just under its edge
        ov = next((q for q in self.parts if q['name'] == o.get('over')), None)
        if ov is not None:
            armc = [i for i, b in enumerate(self.bones) if any(b['name'].startswith(k) for k in ('upperarm', 'lowerarm', 'hand', 'finger', 'wrist', 'metacarpal'))]
            tq = ov['V'][np.asarray(ov['W'])[:, armc].sum(1) < 0.05]     # the bodice, not its sleeves
            hy = tq[:, 1].min(); y0 = hy + 0.06
        segs = 64; rows = 10
        hipsel = (np.abs(V[:, 1] - y0) < 0.15) & (self.headw < 0.1) & (self.arm < 0.1)
        cx = 0.0; cz = V[hipsel, 2].mean() if hipsel.any() else 0.1
        ease = float(o.get('ease', 0.1))
        rx = np.abs(V[hipsel, 0]).max() + ease if hipsel.any() else 1.8
        rz = (V[hipsel, 2].max() - V[hipsel, 2].min()) / 2 + ease if hipsel.any() else 1.2
        flare = float(o.get('flare', 0.35))
        P = []; Wt = []
        pelvis = self.bix['root']; ulL = self.bix['upperleg01.L']; ulR = self.bix['upperleg01.R']
        # an opening at the front (a coat's skirts), radians each side, widening toward the hem: the sheet runs
        # from one edge of the opening round the back to the other, so each front edge is a smooth line
        gap = float(o.get('open', 0.0))
        cols = segs if gap <= 0 else segs + 1
        if ov is not None:
            # the bodice's hem round the body (lower at the back than in front): its height and how far out it
            # stands at each angle; the skirts' top row follows it, so the seam is closed all the way round
            low = tq[tq[:, 1] < hipY]
            la = np.arctan2(low[:, 0] / rx, (low[:, 2] - cz) / rz); lr = np.hypot(low[:, 0] / rx, (low[:, 2] - cz) / rz)
            hem_y = np.full(cols, hy); hem_r = np.zeros(cols)
            for s_ in range(cols):
                m = np.abs(np.angle(np.exp(1j * (la - 2 * math.pi * s_ / segs)))) < 0.12
                if m.any():
                    hem_y[s_] = low[m, 1].min(); mm = m & (low[:, 1] < hem_y[s_] + 0.1); hem_r[s_] = lr[mm].max()
        for r in range(rows + 1):
            u = r / rows
            if ov is not None: u = (r / rows) ** 1.5         # rows close together under the waist seam, where the shape turns
            y = y0 + (y1 - y0) * u; k = 1 + flare * u; g = gap * u
            for s in range(cols):
                if ov is not None: y = hem_y[s] + 0.05 + (y1 - hem_y[s] - 0.05) * u
                a = 2 * math.pi * s / segs if gap <= 0 else g + (2 * math.pi - 2 * g) * s / segs
                x = math.sin(a) * rx * k; z = cz + math.cos(a) * rz * k * (1 + 0.15 * u)
                P.append([x, y, z])
                w = np.zeros(len(self.bones), np.float32)
                side = ulL if x > 0 else ulR
                sw = min(0.6, u * 0.8) * min(1, abs(x) / (rx * 0.5))
                w[pelvis] = 1 - sw; w[side] = sw
                Wt.append(w)
        P = np.array(P)
        # the cone clears the body (and the trousers that will lie on it): at each row and angle it stands at
        # least `clear` (dm) outside the furthest point of the hips and thighs in that direction
        body = (self.headw < 0.1) & (self.arm < 0.1) & (V[:, 1] < y0 + 0.2) & (V[:, 1] > y1 - 0.2)
        if body.any():
            Q = V[body]; qa = np.arctan2(Q[:, 0] / rx, (Q[:, 2] - cz) / rz); qr = np.hypot(Q[:, 0] / rx, (Q[:, 2] - cz) / rz)
            clr = float(o.get('clear', 0.18)) / max(rx, rz)
            pa = np.arctan2(P[:, 0] / rx, (P[:, 2] - cz) / rz); pr = np.hypot(P[:, 0] / rx, (P[:, 2] - cz) / rz)
            need = np.zeros(len(P))
            # a coat's skirts leave its bodice flush at the waist seam: below the seam they stand out at least as
            # far as the bodice's hem (no ledge where one ends and the other begins), then flare from there
            for i in range(len(P)):
                m = (np.abs(Q[:, 1] - P[i, 1]) < 0.2) & (np.abs(np.angle(np.exp(1j * (qa - pa[i])))) < 0.12)
                if m.any(): need[i] = qr[m].max() + clr
                sc = i % cols
                if ov is not None and hem_r[sc] > 0 and P[i, 1] > hem_y[sc] - 0.6:
                    # the top row tucked just inside the bodice's hem, the rows under it just outside: the bodice
                    # laps over the skirts at the seam, as cloth sewn there does
                    if i < cols: need[i] = hem_r[sc] - 0.03 / max(rx, rz)
                    else: need[i] = max(need[i], hem_r[sc] + (0.004 if P[i, 1] > hem_y[sc] - 0.25 else 0.012) / max(rx, rz))
            grow = np.maximum(1, need / np.maximum(pr, 1e-6))
            if ov is not None:                               # the tucked top row may come in as well as out
                top = need[:cols] > 0; grow[:cols][top] = need[:cols][top] / np.maximum(pr[:cols][top], 1e-6)
            for _ in range(3):                                # spread the push a little round the ring, no dents
                g2 = grow.reshape(rows + 1, cols); g2 = np.maximum(g2, (np.roll(g2, 1, 1) + np.roll(g2, -1, 1)) / 2 * 0.98)
                grow = g2.reshape(-1)
            P[:, 0] *= grow; P[:, 2] = cz + (P[:, 2] - cz) * grow
        T = []
        for r in range(rows):
            for s in range(segs):
                a = r * cols + s; b = r * cols + (s + 1) % cols
                T += [[a, a + cols, b], [b, a + cols, b + cols]]
        T = np.array(T); Wt = np.array(Wt)
        self.parts.append(dict(name=o.get('name', 'skirt'), kind=o.get('kind', 'cloth:wool'), color=color, rough=0.9, V=P, T=T, W=Wt, double=True))
        # hide the thighs above the hem (they are inside the cone)
        hide = (self.leg > 0.3) & (V[:, 1] > y1 + 0.25)
        self.body_keep &= ~hide[self.T].all(1)

    def shoes(self, o):
        """a shoe lofted round the foot: measured from the foot itself (heel to toe, its width and the height of
        its instep at each station), a rounded-rectangle section, a flat sole of its own colour, lace bars on a
        sneaker; rigid on the foot bone. o.style sneaker | shoe | boot, o.color, o.sole, o.accent, o.laces"""
        style = o.get('style', 'boot' if o.get('boot') else 'sneaker')
        color = np.array(hexc(o.get('color', '#e8e4dc'))); sole = (np.array(hexc(o['sole'])) if 'sole' in o else np.array(hexc('#efece6')) if style == 'sneaker'
                else 0.62 * color if self.spec.get('look') == 'stylised' else np.array(hexc('#1c1714')))   # stylised: a darker shade of the upper
        laces = np.array(hexc(o.get('laces', o.get('color', '#e8e4dc')))); accent = o.get('accent')
        J = self.J; V = self.V
        ground = V[self.bodyv(), 1].min()
        sole_t = {'sneaker': 0.32, 'shoe': 0.18, 'boot': 0.3}[style]
        allV = []; allT = []; allW = []; allC = []
        for sd in ('L', 'R'):
            side = (V[:, 0] > 0) if sd == 'L' else (V[:, 0] <= 0)
            fv = side & (self.foot > 0.45) & (V[:, 1] < J['foot.' + sd]['head'][1] + 0.3)
            F = V[fv]; ank = J['foot.' + sd]['head']
            z0, z1 = F[:, 2].min() - 0.1, F[:, 2].max() + (0.16 if style != 'shoe' else 0.2)
            sty = self.spec.get('look') == 'stylised'
            n = 36; m = 40; rows = []; srows = []
            fb = self.bix['foot.' + sd]
            margin = 0.06 if sty and style != 'sneaker' else 0.1
            heel_h = {'sneaker': 0.0, 'shoe': 0.1, 'boot': 0.14}[style] if sty else 0.0
            made = sty                                    # a made shoe: an upper on a sole of its own
            # the foot measured at each station along it, then evened out heel to toe: each toe and knuckle of
            # the foot read straight into the upper's section leaves ridges and lumps (a melted look)
            Z = z0 + (z1 - z0) * np.arange(n + 1) / n; MX = []; MW = []; MT = []
            for z in Z:
                sl = F[np.abs(F[:, 2] - z) < 0.18]
                if len(sl) < 3: sl = F[np.argsort(np.abs(F[:, 2] - z))[:12]]
                MX.append((sl[:, 0].max() + sl[:, 0].min()) / 2); MW.append((sl[:, 0].max() - sl[:, 0].min()) / 2); MT.append(sl[:, 1].max())
            MX, MW, MT = (np.array(a_) for a_ in (MX, MW, MT))
            if made:
                for _ in range(int(o.get('shoe_smooth', 10))):
                    for a_ in (MX, MW, MT): a_[1:-1] = 0.25 * a_[:-2] + 0.5 * a_[1:-1] + 0.25 * a_[2:]
            def ring_at(cx, yc, w, hh, z, ex=0.55, ey=(0.4, 0.8)):
                th = 2 * np.pi * np.arange(m) / m; c, s_ = np.cos(th), np.sin(th)
                return np.stack([cx + w * np.sign(c) * np.abs(c) ** ex, yc + hh * np.sign(s_) * np.abs(s_) ** np.where(s_ < 0, ey[0], ey[1]), np.full(m, z)], 1)
            for i in range(n + 1):
                u = i / n; z = z0 + (z1 - z0) * u
                cx = MX[i]; w = MW[i] + margin; top = MT[i] + 0.1
                if style == 'boot': top = max(top, ank[1] + 0.9 * np.clip((0.55 - u) / 0.25, 0, 1))
                else:
                    collar = ank[1] - (0.3 if style == 'sneaker' else 0.45)
                    kk = np.clip((0.45 - u) / 0.2, 0, 1); top = max(top, collar * kk + top * (1 - kk))
                # the ends close round: the toe lower and narrower, the heel rounded
                e = (1 - np.clip(abs(2 * u - 1), 0, 1) ** 3.5) ** 0.35        # round at both ends, full in between
                et = np.clip(np.sin(np.pi * u) ** 0.25, 0, 1)
                yb = ground - sole_t * (1.0 if u > 0.02 else 0.9)
                toe = np.clip((u - 0.72) / 0.28, 0, 1)
                if made:
                    # a made shoe, not a sock: the upper sits on a sole of its own (a slab a little wider than
                    # the upper, a block heel, the arch lifted between heel and tread, the toe springing up off
                    # the ground) and narrows and lowers to its toe
                    spring = 0.07 * toe ** 2
                    ys = ground - sole_t + spring                      # the sole's underside at the tread
                    sb = ys                                             # heel and tread both on the ground
                    # between them the arch lifts off it: the heel reads as a block of its own
                    arch = heel_h * 0.5 * np.clip((0.12 - abs(u - 0.37)) / 0.05, 0, 1) if heel_h else 0.0
                    yb = ys + (0.15 if style == 'sneaker' else 0.075)
                    yt = yb + (top - yb) * (1 - 0.58 * toe ** 1.3) * et + 0.02
                    if style == 'sneaker':
                        # a sneaker: a rounder, fuller toe box and a cushioned sole that rolls up at the toe
                        yt = yb + (top - yb) * (1 - 0.45 * toe ** 1.4) * et + 0.03
                        w = w * (0.42 + 0.58 * e) if u > 0.5 else w * (0.55 + 0.45 * e)
                    else:
                        w = w * (0.22 + 0.78 * e) if u > 0.5 else w * (0.5 + 0.5 * e)
                    yc = (yt + yb) / 2; hh = (yt - yb) / 2
                    rows.append(ring_at(cx, yc, w, hh, z, ey=(0.25, 0.8)))
                    sw = w + 0.025 * (0.6 + 0.4 * et); sbot = sb + arch
                    srows.append(ring_at(cx, (sbot + yb + 0.02) / 2, sw, (yb + 0.02 - sbot) / 2, z + (0.015 if u > 0.98 else -0.015 if u < 0.02 else 0), ex=0.3, ey=(0.15, 0.15)))
                    continue
                yt = yb + (top - yb) * (1 - 0.45 * toe ** 1.5) * et + 0.02
                w = w * (0.2 + 0.8 * e) if u > 0.5 else w * (0.45 + 0.55 * e)
                yc = (yt + yb) / 2; hh = (yt - yb) / 2
                rows.append(ring_at(cx, yc, w, hh, z))
            def loft(rows):
                P = np.array(rows).reshape(-1, 3)
                Tt = []
                for i in range(n):
                    for j in range(m):
                        a_ = i * m + j; b_ = i * m + (j + 1) % m
                        Tt += [[a_, b_, a_ + m], [b_, b_ + m, a_ + m]]
                # caps at heel and toe
                for i, flip in ((0, True), (n, False)):
                    c_ = len(P); P = np.vstack([P, P[i * m:(i + 1) * m].mean(0)])
                    for j in range(m):
                        a_ = i * m + j; b_ = i * m + (j + 1) % m
                        Tt.append([c_, b_, a_] if flip else [c_, a_, b_])
                Tt = np.array(Tt)
                # outward winding check: flip if the normals point in
                Nt = np.cross(P[Tt[:, 1]] - P[Tt[:, 0]], P[Tt[:, 2]] - P[Tt[:, 0]]); cen = P.mean(0)
                if (Nt * (P[Tt].mean(1) - cen)).sum() < 0: Tt = Tt[:, ::-1]
                return P, Tt
            P, Tt = loft(rows)
            if srows:
                Ps, Ts = loft(srows)
                Cu = np.tile(color, (len(P), 1)); Cs_ = np.tile(sole, (len(Ps), 1))
                if style == 'sneaker':
                    # lace bars across the instep, and a side stripe in the accent colour
                    zz = (P[:, 2] - z0) / (z1 - z0); xx = np.abs(P[:, 0] - P[:, 0].mean())
                    yy = (P[:, 1] - P[:, 1].min()) / (np.ptp(P[:, 1]) + 1e-9)
                    bar = (yy > 0.62) & (zz > 0.42) & (zz < 0.78) & (xx < 0.2) & (np.sin(zz * 2 * np.pi * 7) > 0.55)
                    Cu[bar] = laces * 0.9
                    if accent:
                        st = (np.abs(yy - 0.32) < 0.14) & (zz > 0.25) & (zz < 0.72) & (xx > 0.26)
                        Cu[st] = hexc(accent)
                Tt = np.concatenate([Tt, Ts + len(P)]); P = np.concatenate([P, Ps]); C = np.concatenate([Cu, Cs_])
                W = np.zeros((len(P), len(self.bones)), np.float32); W[:, fb] = 1
                k = sum(len(v) for v in allV)
                allV.append(P); allT.append(Tt + k); allW.append(W); allC.append(C)
                continue
            C = np.tile(color, (len(P), 1))
            C[P[:, 1] < ground - sole_t + (0.3 if style == 'sneaker' else 0.17)] = sole
            if style == 'sneaker':
                # lace bars across the instep, and a side stripe in the accent colour
                zz = (P[:, 2] - z0) / (z1 - z0); up = P[:, 1] > ground + 0.55
                xx = np.abs(P[:, 0] - P[:, 0].mean())
                bar = up & (zz > 0.42) & (zz < 0.78) & (xx < 0.22) & (np.sin(zz * 2 * np.pi * 7) > 0.55)
                C[bar] = laces * 0.92
                if accent:
                    st = (np.abs(P[:, 1] - (ground + 0.25)) < 0.1) & (zz > 0.25) & (zz < 0.7) & (xx > 0.3)
                    C[st] = hexc(accent)
            W = np.zeros((len(P), len(self.bones)), np.float32); W[:, fb] = 1
            k = sum(len(v) for v in allV)
            allV.append(P); allT.append(Tt + k); allW.append(W); allC.append(C)
        kind = 'leather' if style in ('shoe', 'boot') else 'cloth:canvas'
        self.parts.append(dict(name='shoes', kind=o.get('kind', kind), color='#ffffff', rough=0.7, V=np.concatenate(allV), T=np.concatenate(allT), W=np.concatenate(allW), C=np.concatenate(allC)))
        # the foot inside the shoe goes
        hide = (self.foot > 0.2) & (V[:, 1] < max(J['foot.L']['head'][1], J['foot.R']['head'][1]) + (0.9 if style == 'boot' else -0.1))
        self.body_keep &= ~hide[self.T].all(1)

    # ------------------------------------------------------------ hair
    def hair(self, o):
        style = o.get('style', 'short'); color = o.get('color', '#2b211b')
        if style == 'bald': return
        if self.spec.get('look') == 'stylised':
            # sculpted hair, not cards of strands: MakeHuman's proxy styles map to the shell styles
            style = {'ponytail01': 'pony', 'braid01': 'pony', 'bob01': 'bob', 'bob02': 'bob', 'long01': 'long', 'afro01': 'short',
                     'short01': 'short', 'short02': 'short', 'short03': 'crop', 'short04': 'short'}.get(style, style)
            o = dict(o); o['style'] = style; o.setdefault('fade', 0.04)
        elif self.proxy('hair/' + style, color, rough=0.7, gain=float(o.get('gain', 1.0)), name='hair'): return
        V = self.V; C = self.headC; J = self.J
        eyeY = (J['eye.L']['head'][1] + J['eye.R']['head'][1]) / 2
        p = V - C
        az = np.arctan2(p[:, 0], p[:, 2])               # 0 = front, ±pi = back
        fr = np.cos(az)                                  # 1 front, -1 back
        hl = float(o.get('hairline', 0.0))
        # the hairline: high on the forehead, down to the temples, over the ears, at the nape behind
        if style == 'pony': hl += 0.1                     # hair drawn back off the forehead: the line sits higher
        front_y = eyeY + 0.54 + hl; side_y = eyeY + 0.1; back_y = eyeY - 0.75 * float(o.get('nape', 1.0))
        if style == 'crop': side_y += 0.1; back_y += 0.25
        fc = np.clip((fr - 0.45) / 0.5, 0, 1) ** 0.8          # the forehead's line runs level, then turns down at the temples
        if self.spec.get('look') == 'stylised': fc = np.clip((fr - 0.25) / 0.75, 0, 1) ** 1.4   # a rounded arch
        yline = np.where(fr > 0, front_y * fc + side_y * (1 - fc), side_y * (1 + fr) + back_y * (-fr))
        if self.spec.get('look') == 'stylised':
            # the larger stylised head: the line a little higher; a man's recedes at the temples (an M, not a bowl)
            # (the hairline of a real face stands about two brow-heights above the brows: on the larger stylised
            # head that is well up the forehead; a line any lower reads as a bowl cut)
            yline = yline + float(o.get('lift', 0.3 if style != 'pony' else 0.18)) * np.clip(fr + 0.3, 0, 1)
            if float(self.spec.get('sex', 0.5)) > 0.5 and style != 'pony' and float(o.get('recede', 0.24)) > 0:
                yline = yline + float(o.get('recede', 0.24)) * np.exp(-((fr - 0.72) / 0.14) ** 2) * (V[:, 1] > eyeY + 0.25)
            if style in ('short', 'crop') and not o.get('locks', True):
                # the fringe's edge broken into the tips of locks (each a soft point), not one ruled line
                n_tips = 11; ph = (az / (2 * math.pi) * n_tips * 2.6 + 0.3) % 1.0
                yline = yline - float(o.get('tips', 0.035)) * (1 - np.abs(2 * ph - 1)) ** 1.5 * np.clip((fr - 0.2) / 0.4, 0, 1)
        f = V[:, 1] - yline
        f = np.minimum(f, (self.headw + self.neckw - 0.4) * 4)
        f = np.minimum(f, V[:, 1] - (eyeY - 1.3))
        self.hair_field = (f, color)                      # for paint_face's hairline: inside the hair where > 0
        # the ears stay clear (unless the style is worn over them)
        for sg in ((1, -1) if o.get('ears', 'clear') == 'clear' else ()):
            band = (self.headw > 0.5) & (np.abs(V[:, 1] - (eyeY - 0.2)) < 0.3) & (np.abs(V[:, 2] - C[2]) < 0.5) & (V[:, 0] * sg > 0)
            if band.any():
                i = np.argmax(V[band, 0] * sg); ec = V[band][i] + np.array([-sg * 0.1, 0, 0])
                f = np.minimum(f, np.linalg.norm((V - ec) * np.array([1, 0.8, 1.1]), axis=1) - 0.42)
        vol = float(o.get('volume', 1.0))
        th = {'short': 0.2, 'crop': 0.07, 'bob': 0.18, 'long': 0.18, 'bun': 0.08, 'pony': 0.09}.get(style, 0.12) * vol
        if self.spec.get('look') == 'stylised' and style == 'short': th *= 1.35     # a bold shape on top
        side_th = float(o.get('side', {'short': 0.07, 'crop': 0.04}.get(style, th * 0.7)))
        locks = self.spec.get('look') == 'stylised' and style in ('short', 'crop', 'bob', 'long') and o.get('locks', True)
        if locks: th, side_th = 0.05, 0.035          # the shell is only the hair's base (its shape is the locks over it)
        def extra(P):
            q = P - C
            top = np.clip((q[:, 1] - 0.2) / 0.9, 0, 1)
            fwd = np.clip(np.cos(np.arctan2(q[:, 0], q[:, 2])), 0, 1)
            return side_th + (th - side_th) * top * (0.7 + 0.3 * fwd) - th * 0.5
        self.garment('hair', 'hair', color, f, th * 0.5, rough=0.8, extra_off=extra, smooth=16, rim=0, hide=False,
                     taper=float(o.get('taper', 0.35)), clear=True, gap_k=0.85,
                     hem_smooth=4 if self.spec.get('look') == 'stylised' else None)
        # the hairline is not a hard edge: the hair thins to the skin over the last few millimetres
        part = self.parts[-1]; Ph, Th = part['V'], part['T']
        ed = neighbours(Th, len(Ph)); dist = np.full(len(Ph), np.inf)
        for L in boundary_loops(Th): dist[L] = 0
        el = np.linalg.norm(Ph[ed[:, 0]] - Ph[ed[:, 1]], axis=1)
        for _ in range(100):
            nd = np.full(len(Ph), np.inf); np.minimum.at(nd, ed[:, 0], dist[ed[:, 1]] + el); nd = np.minimum(nd, dist)
            if np.allclose(nd, dist): break
            dist = nd
        k = np.clip(dist / float(o.get('fade', 0.12)), 0, 1); k = k * k * (3 - 2 * k)
        skin = np.array(hexc(self.spec.get('skin', '#c69076'))); hc = np.array(hexc(color))
        part['C'] = hc * k[:, None] + (0.55 * hc + 0.45 * skin) * (1 - k[:, None]); part['color'] = '#ffffff'
        if locks:
            base = part
            base['C'] = base['C'] * 0.88                              # the base a shade darker: depth between the locks
            self.hair_locks(o, color, style, base)
        elif style in ('bob', 'long'):
            self._drape(o, None, color)
        if self.spec.get('look') == 'stylised':
            # where the hair is drawn to: the tie for a ponytail or a bun; short hair combed back and to one side;
            # a crop falls from the crown's whorl
            pole = o.get('pole') or {'pony': (0, 0.35, -1), 'bun': (0, 0.5, -1), 'short': (0.45, 0.5, -1), 'crop': (0.1, 1.0, -0.55)}.get(style, (0, 1, 0.1))
            for pt in self.parts:
                if pt['name'] in ('hair', 'hair_drape', 'drape') or (pt['kind'] == 'hair' and pt.get('png') is None and pt['name'].startswith('hair')):
                    pt['kind'] = 'hair:sculpt'; flow_uv(pt, C, pole)
        hk = 'hair:lock' if self.spec.get('look') == 'stylised' else 'hair'
        if style == 'bun':
            top = C + np.array([0, 0.55, -0.95]); r = 0.4
            self._sphere('bun', 'hair', color, top, r, self.bix['head'], sx=1.05, sy=0.85, sz=0.9)
        if style == 'pony':
            # a ponytail: gathered at the back of the crown, falling in an S to between the shoulder blades,
            # full at the tie and tapering to a soft point; a band at the tie
            hb = np.zeros(len(self.bones), np.float32); hb[self.bix['head']] = 1
            back = V[(self.headw > 0.6) & (np.abs(V[:, 0]) < 0.15)]
            zb = back[:, 2].min() if len(back) else C[2] - 1.0
            root = np.array([0.0, C[1] + 0.05, zb + 0.05])
            L = float(o.get('length', 2.2)); n = 14
            s_ = np.linspace(0, 1, n)
            pts = np.stack([0.03 * np.sin(s_ * 3.0), root[1] + 0.12 - L * s_ ** 1.15, root[2] - 0.38 * np.sin(s_ * 2.6) - 0.05 * s_], 1)
            rad = 0.25 * (1 - 0.8 * s_ ** 1.3) + 0.14 * np.exp(-((s_ - 0.2) / 0.16) ** 2)
            # the tail skinned to the head at its tie, toward the upper back down its length
            sp = self.bix.get('spine01', self.bix.get('neck01', self.bix['head']))
            Wt = np.zeros((n, len(self.bones)), np.float32); wt = np.clip((s_ - 0.15) / 0.6, 0, 1)
            Wt[:, self.bix['head']] = 1 - wt; Wt[:, sp] = wt
            self._lock('ponytail', hk, color, pts, rad, Wt, flat=0.8)
            tie = np.stack([np.zeros(3), root[1] + 0.12 - np.array([0.0, 0.02, 0.04]), root[2] + np.array([0.02, 0.0, -0.02])], 1)
            self._lock('hairtie', 'cloth:cotton', o.get('tie', '#2a2522'), tie, np.full(3, 0.17), np.tile(hb, (3, 1)), segs=16)

    def hair_locks(self, o, color, style, base):
        """the stylised look's hair as a designed shape: big locks over a thin base, each a flat tapered mass
        lying on the skull and combed one way, so the hair stands off the head with a silhouette of its own
        (volume on top, a fringe with real thickness at its edge, grooves between the locks) instead of a cap
        painted on the scalp. short / crop: a man's cut, top locks lifted at the front (the quiff) and combed
        back and away from the parting, short side locks swept back above the ears, crown locks fanning down to
        the nape. bob / long: a parting, locks falling from it over the skull and hanging past the ears (bob: to
        the jaw, turning in at the ends; long: to the shoulders), the face left open.
        o: volume, pole (its x sign is the parting's side), length (bob/long, dm below the eyes), fringe
        (bob/long: a side-swept fringe lock, default true), ears ('over': men's side locks cover the ears)"""
        V = self.V; C = self.headC; J = self.J
        eyeY = (J['eye.L']['head'][1] + J['eye.R']['head'][1]) / 2
        H = V[(self.headw > 0.6) & (V[:, 1] > eyeY - 1.1)]
        Hd = H - C; Hr = np.linalg.norm(Hd, axis=1); Hu = Hd / Hr[:, None]
        def scalp(D):
            cs = D @ Hu.T
            w = np.clip((cs - 0.985) / 0.015, 0, 1)
            r = (w * Hr[None]).max(1)
            bad = r <= 0
            if bad.any(): r[bad] = Hr[np.argmax(cs[bad], 1)]
            return r
        def sph(az, el): return np.array([math.cos(el) * math.sin(az), math.sin(el), math.cos(el) * math.cos(az)])
        def angles(p):
            q = p - C; return math.atan2(q[0], q[2]), math.asin(np.clip(q[1] / (np.linalg.norm(q) + 1e-9), -1, 1))
        # the base's outer edge is the hairline: its elevation round the head
        PB = base['V']; loop = max(boundary_loops(base['T']), key=len); ring = PB[loop]
        raz = np.array([angles(p)[0] for p in ring]); rel = np.array([angles(p)[1] for p in ring])
        def hairline(az):
            d = np.abs((raz - az + math.pi) % (2 * math.pi) - math.pi)
            return float(rel[np.argsort(d)[:3]].mean())
        rng = np.random.RandomState(int(o.get('seed', 3)))
        hc = np.array(hexc(color)); hb = np.zeros(len(self.bones), np.float32); hb[self.bix['head']] = 1
        bodyP = self.V[self.bodyv()][::3]
        nb = self.bix['neck01']; sp = self.bix.get('spine01', nb)
        count = [0]; specs = []
        def lock(dirs, offs, widths, flat=0.42, n=26, drop=None):
            """a lock along control directions (unit, from the head's centre) at offsets off the skull;
            drop: (y_end, out): after its last control point the lock falls straight down to y_end, moving out
            by `out` as it falls (hair hanging past the head)"""
            dirs = np.array([d / np.linalg.norm(d) for d in dirs]); m = len(dirs)
            s_ = np.linspace(0, 1, n); x = s_ * (m - 1); i0 = np.clip(np.floor(x).astype(int), 0, m - 2); t = (x - i0)[:, None]
            P0 = dirs[np.clip(i0 - 1, 0, m - 1)]; P1 = dirs[i0]; P2 = dirs[i0 + 1]; P3 = dirs[np.clip(i0 + 2, 0, m - 1)]
            D = 0.5 * (2 * P1 + (-P0 + P2) * t + (2 * P0 - 5 * P1 + 4 * P2 - P3) * t ** 2 + (-P0 + 3 * P1 - 3 * P2 + P3) * t ** 3)
            D /= np.linalg.norm(D, axis=1, keepdims=True)
            off = np.interp(s_, np.linspace(0, 1, len(offs)), offs); wd = np.interp(s_, np.linspace(0, 1, len(widths)), widths)
            rr = scalp(D)
            for _ in range(4): rr[1:-1] = 0.5 * rr[1:-1] + 0.25 * (rr[:-2] + rr[2:])
            pts = C + D * (rr + off)[:, None]
            W = np.tile(hb, (n, 1))
            if drop is not None:
                y_end, out = drop; last = pts[-1]; dl = D[-1].copy(); dl[1] = 0; dl /= np.linalg.norm(dl) + 1e-9
                k = max(4, int(n * 0.9)); u = np.linspace(0, 1, k + 1)[1:]
                curl = float(o.get('curl', 0.25 if style == 'bob' else 0.1))
                hang = last + np.stack([dl[0] * (out * np.sin(u * math.pi * 0.6) - curl * u ** 3), (y_end - last[1]) * u, dl[2] * (out * np.sin(u * math.pi * 0.6) - curl * u ** 3)], 1)
                # clear of the neck, shoulders and face
                for _ in range(3):
                    d2 = ((hang[:, None, :] - bodyP[None]) ** 2).sum(-1); j = d2.argmin(1); near = bodyP[j]
                    dist = np.sqrt(d2[np.arange(len(hang)), j]); push = np.clip(0.22 - dist, 0, None)
                    dv = hang - near; dv /= np.linalg.norm(dv, axis=1, keepdims=True) + 1e-9
                    hang = hang + dv * push[:, None]
                pts = np.concatenate([pts, hang]); wd = np.concatenate([wd, wd[-1] * (1 + 0.12 * np.sin(u * math.pi) - 0.3 * u ** 3)])   # a blunt cut end: hanging locks that taper to points read as dripping claws
                kk = np.clip((self.neckY + 0.3 - hang[:, 1]) / 1.2, 0, 1)
                Wh = np.zeros((len(hang), len(self.bones)), np.float32); Wh[:, self.bix['head']] = 1 - 0.7 * kk; Wh[:, nb] = 0.4 * kk; Wh[:, sp] = 0.3 * kk
                W = np.concatenate([W, Wh]); D = np.concatenate([D, np.tile(dl, (len(hang), 1))])
            for _ in range(3): pts[1:-1] = 0.5 * pts[1:-1] + 0.25 * (pts[:-2] + pts[2:])
            tan = np.gradient(pts, axis=0); up = np.cross(D, tan)
            count[0] += 1
            specs.append((pts, wd, W, flat, up))
        vol = float(o.get('volume', 1.0)); pole = o.get('pole') or (0.45, 0.5, -1)
        sg = 1.0 if pole[0] >= 0 else -1.0
        if style in ('short', 'crop'):
            cr = style == 'crop'
            lift = (0.11 if cr else 0.17) * min(vol, 2.0) ** 0.8
            n_top = 9 if cr else 7
            # the locks rise from just behind the base's soft hairline (the hairline stays a soft edge, the hair
            # stands up from it), each a little different in where it starts and how high it stands
            # the hair's front edge: one rounded roll along the hairline from temple to temple, so the front reads
            # as one clean line of hair, not a row of tips
            ah = np.linspace(-0.72, 0.72, 9)
            lock([sph(a, hairline(a) + 0.045) for a in ah], [0.03, lift * 0.45, lift * 0.55, lift * 0.45, 0.03],
                 [0.04, 0.1, 0.11, 0.1, 0.04], flat=0.55, n=40)
            for a0 in np.linspace(-0.72, 0.72, n_top) + rng.uniform(-0.03, 0.03, n_top):
                e0 = hairline(a0) + 0.065 + rng.uniform(-0.01, 0.01)
                lf = lift * rng.uniform(0.9, 1.08) * (1 - 0.45 * abs(a0))     # lower toward the temples: the head's shape kept
                dirs = [sph(a0, e0), sph(a0 * 0.92 - 0.1 * sg, e0 + 0.3), sph(a0 * 0.75 - 0.3 * sg, 1.2), sph(math.pi - (a0 * 0.7 - 0.35 * sg), 0.62)]
                w = (0.16 if cr else 0.21) * (1 - 0.25 * abs(a0))      # wide and round enough to overlap: one mass, grooved
                lock(dirs, [lift * 0.42, lf, lf * 0.75, 0.06], [w * 0.85, w, w * 0.95, w * 0.6], flat=0.62)   # starting as high as the roll: one mass
            over = o.get('ears') == 'over'
            for sd in (1, -1):
                for j in range(2):
                    a0 = sd * (1.08 + 0.4 * j); e0 = hairline(a0) + 0.03
                    if over: dirs = [sph(a0, e0 + 0.1), sph(sd * (1.6 + 0.2 * j), e0 - 0.15), sph(sd * (2.1 + 0.15 * j), e0 - 0.45)]
                    else: dirs = [sph(a0, e0), sph(sd * (1.75 + 0.18 * j), e0 + 0.02), sph(sd * (2.45 + 0.12 * j), e0 - 0.1)]
                    w = 0.14 if cr else 0.18
                    lock(dirs, [0.03, 0.045 + 0.05 * over, 0.03], [w * 0.75, w, w * 0.6], flat=0.5)
            # the crown: locks fanning down to the nape, each starting where the top locks end (not all from one
            # point, which stands up as a knot)
            for a1 in np.linspace(math.pi - 1.4, math.pi + 1.4, 6):
                e1 = hairline(a1) + 0.06
                start = sph(math.pi + (a1 - math.pi) * 0.4, 1.0)
                lock([start, sph(a1, 0.55), sph(a1, e1)], [0.03, 0.06, 0.035], [0.16, 0.22, 0.12], flat=0.5)
        else:
            L = float(o.get('length', 1.6 if style == 'bob' else 3.0))
            y_end = eyeY - L; px = sg * 0.32
            part_pts = [sph(px * 0.9, 1.05), sph(px, 1.25), sph(px * 0.8, 1.45)]      # the parting, front to back
            # locks round the head, from the parting down: the front ones sweep to the sides over the temples,
            # leaving the face open; the back ones fall straight
            n = 16
            for k, a1 in enumerate(np.concatenate([np.linspace(0.95, math.pi, n // 2), -np.linspace(0.95, math.pi - 0.2, n // 2)])):
                sd = 1.0 if a1 > 0 else -1.0
                start = part_pts[min(2, int(abs(a1) / 1.1))] if sd == sg else sph(-px * 0.2 + 0.1 * sd, 1.2)
                e_ear = -0.15
                mid = sph(a1 * 0.85, 0.75)
                dirs = [start, mid, sph(a1, 0.3), sph(a1, e_ear)]
                w = 0.2 if abs(a1) < 1.6 else 0.24
                out = 0.18 * vol + (0.1 if abs(a1) > 1.4 else 0.0)
                lock(dirs, [0.02, 0.1 * vol, 0.12 * vol, 0.13 * vol], [w * 0.6, w, w, w], flat=0.42, drop=(y_end + 0.035 * rng.uniform(-1, 1), out))      # the ends cut nearly level: one hem, not a row of tips
            if o.get('fringe', True):
                # a side-swept fringe: from the parting across the forehead's top to the far temple
                for j, dz in enumerate((0.0, 0.18)):
                    dirs = [sph(px * 0.7, 1.1 - dz), sph(px * 0.1 - 0.15 * sg, 0.72 - dz * 0.5), sph(-sg * 0.75, 0.5 - dz * 0.3), sph(-sg * 1.15, 0.15)]
                    lock(dirs, [0.06, 0.12 * vol, 0.12 * vol, 0.1 * vol], [0.12, 0.22, 0.2, 0.13], flat=0.4)
        pole = o.get('pole') or ((0.45, 0.5, -1) if style in ('short', 'crop') else (sg * 0.3, 1.0, 0.1))
        self.fuse_locks(specs, color, C, pole)

    def fuse_locks(self, specs, color, C, pole, res=0.03, k=0.09, name='hair_locks', taubin=12, kind='hair:fused'):
        """the locks fused into one sculpted mass: each lock a distance field (a tapered tube of elliptical
        section), the fields joined by a smooth minimum (where two locks meet the surface runs into a soft groove,
        not the crisp edge of one shape lying on another), the surface taken off the field (marching cubes) and
        evened out. One mass with grooves is how a sculpted head of hair reads; separate lying shapes read as
        plates. Skinned like the nearest lock's line; strands combed toward `pole`"""
        from skimage.measure import marching_cubes
        from scipy.spatial import cKDTree
        allp = np.concatenate([sp[0] for sp in specs]); rmax = max(float(sp[1].max()) for sp in specs)
        lo = allp.min(0) - rmax - 0.1; hi = allp.max(0) + rmax + 0.1
        shp = np.ceil((hi - lo) / res).astype(int) + 1
        F = np.full(shp, 1.0, np.float32)
        for pts, wd, W, flat, up in specs:
            tan = np.gradient(pts, axis=0); tan /= np.linalg.norm(tan, axis=1, keepdims=True) + 1e-12
            u = up - tan * np.sum(up * tan, 1, keepdims=True); u /= np.linalg.norm(u, axis=1, keepdims=True) + 1e-12
            v = np.cross(tan, u)
            a0 = np.floor((pts.min(0) - wd.max() - 2 * k - lo) / res).astype(int).clip(0); a1 = np.ceil((pts.max(0) + wd.max() + 2 * k - lo) / res).astype(int).clip(None, shp - 1)
            gx, gy, gz = [lo[i] + res * np.arange(a0[i], a1[i] + 1) for i in range(3)]
            G = np.stack(np.meshgrid(gx, gy, gz, indexing='ij'), -1).reshape(-1, 3).astype(np.float32)
            d = np.full(len(G), 1.0, np.float32)
            for i in range(len(pts) - 1):
                a = pts[i]; b = pts[i + 1]; ab = b - a; L2 = ab @ ab + 1e-12
                t = np.clip((G - a) @ ab / L2, 0, 1)
                c = a + t[:, None] * ab
                r = wd[i] + (wd[i + 1] - wd[i]) * t
                uu = u[i] + (u[i + 1] - u[i]) * t[:, None]; vv = v[i] + (v[i + 1] - v[i]) * t[:, None]
                q = G - c
                lu = np.sum(q * uu, 1); lv = np.sum(q * vv, 1) / flat; lt = q @ (ab / math.sqrt(L2))   # lt: past the lock's ends
                d = np.minimum(d, (np.sqrt(lu * lu + lv * lv + lt * lt) - r) * flat)
            sub = F[a0[0]:a1[0] + 1, a0[1]:a1[1] + 1, a0[2]:a1[2] + 1]
            dd = d.reshape(sub.shape)
            h = np.clip(k - np.abs(sub - dd), 0, None) / k
            F[a0[0]:a1[0] + 1, a0[1]:a1[1] + 1, a0[2]:a1[2] + 1] = np.minimum(sub, dd) - h * h * k * 0.25
        verts, faces, _, _ = marching_cubes(F, 0.0, spacing=(res, res, res))
        P = verts + lo; T = faces[:, ::-1].astype(np.int64)
        # wound outward (the field is negative inside)
        Nn = vnormals(P, T); g = np.gradient(F)
        idx = np.clip(np.round(verts / res).astype(int), 0, shp - 1)
        gr = np.stack([gg[idx[:, 0], idx[:, 1], idx[:, 2]] for gg in g], 1)
        if np.mean(np.sum(Nn * gr, 1)) < 0: T = T[:, ::-1]
        # evened out (Taubin: no shrinking)
        E = neighbours(T, len(P)); deg = np.bincount(E[:, 0], minlength=len(P)).astype(np.float64); deg[deg == 0] = 1
        for _ in range(taubin):
            for lam in (0.5, -0.53):
                s_ = np.zeros_like(P); np.add.at(s_, E[:, 0], P[E[:, 1]]); P = P + lam * (s_ / deg[:, None] - P)
        cl = np.concatenate([sp[0] for sp in specs]); cw = np.concatenate([sp[2] for sp in specs])
        _, j = cKDTree(cl).query(P)
        hc = np.array(hexc(color))
        Nv = vnormals(P, T)
        # the underside of the hair (the eave of a fringe over the brow, the ends over the neck) a shade lighter:
        # it faces away from the key light, and at the hair's own value it goes near black, a hard dark line
        # round the face
        dn = np.clip((-Nv[:, 1] - 0.2) / 0.6, 0, 1)
        Cv = np.clip(np.tile(hc, (len(P), 1)) * (1 + float(self.spec.get('hair_underside', 0.45)) * dn[:, None]), 0, 1)
        part = dict(name=name, kind=kind, color='#ffffff', rough=0.8, V=P, T=T, W=cw[j].astype(np.float32), C=Cv)
        part['N'] = Nv
        flow_uv(part, C, pole)
        self.parts.append(part)
        return part

    def beard(self, o):
        """a short or full beard and its moustache, built like the hair: a shell over the cheeks, the jaw, the
        chin and (for a full beard) the throat, thicker where a beard grows thick (the chin and under it),
        thinning to the skin along its edges (the cheek line, the sideburns), with the lips left clear; the
        moustache a second, thinner shell over the upper lip. Colour fades toward the skin at the edges."""
        style = o.get('style', 'full'); color = o.get('color', '#2b211b')
        if style not in ('short', 'full'): return
        V = self.V; C = self.headC; J = self.J
        eyeY = (J['eye.L']['head'][1] + J['eye.R']['head'][1]) / 2
        mouth = np.asarray(J['oris01']['head'] if 'oris01' in J else C - np.array([0, 0.9, -0.8]))
        p = V - C; fr = np.cos(np.arctan2(p[:, 0], p[:, 2]))
        full = style == 'full'; length = float(o.get('length', 1.0 if full else 0.4))
        if full and self.spec.get('look') == 'stylised' and o.get('locks', True):
            return self.beard_locks(o, color, mouth, eyeY, length)
        # the upper edge: low on the cheek in front (a line from the corner of the moustache up to the
        # sideburn), up to the ear's top in front of it
        # the cheek line: from the sideburn in front of the ear it runs down across the cheek to the corner
        # of the moustache, a little above the mouth's corner; the moustache (its own shell) covers the lip
        cf = np.clip((fr - 0.2) / 0.62, 0, 1) ** 0.85
        top_front = mouth[1] + (0.28 if full else 0.12) * float(o.get('cheek', 1.0))
        y_top = (eyeY - 0.12) * (1 - cf) + top_front * cf
        f = y_top - V[:, 1]
        f = np.minimum(f, (fr + 0.2) * 2)                                   # nothing behind the ear
        f = np.minimum(f, (self.headw + self.neckw - 0.4) * 4)
        neckY = self.neckY
        f = np.minimum(f, V[:, 1] - (neckY - (0.15 if full else -0.35)))   # how far down the throat it grows
        f = np.where((self.neckw > 0.4) & (fr < 0.3), -1.0, f)               # the back of the neck stays clear
        # the lips stay clear
        sty = self.spec.get('look') == 'stylised'
        # (stylised: the sideburn stops in front of the ear; a shell wrapped over the ear shows the ear as a lump)
        if sty: f = np.where(V[:, 1] > mouth[1] - 0.15, np.minimum(f, (fr - 0.22) * 2), f)
        # (stylised: only the lower lip shows, under the moustache's edge; the beard thins toward it, no crater)
        lip_c, lip_rx, lip_ry = (0.09, 0.19, 0.06) if sty else (0.05, 0.22, 0.075)
        lip_e = lambda P: np.sqrt(((P[:, 0] - mouth[0]) / lip_rx) ** 2 + ((P[:, 1] - mouth[1] + lip_c) / lip_ry) ** 2)
        e = lip_e(V)
        if not full or o.get('lips', sty): f = np.where(fr > 0.6, np.minimum(f, (e - 1) * 0.3), f)   # a full beard hides them
        th = (0.3 if full else 0.07) * float(o.get('volume', 1.0))
        def extra(P):
            q = P - C; frp = np.clip(np.cos(np.arctan2(q[:, 0], q[:, 2])), 0, 1)
            low = np.clip((mouth[1] - P[:, 1]) / 0.9, 0, 1)                   # thick at the chin and below it
            if sty:     # a stylised full beard is one bushy mass: as thick on the cheeks and jaw as at the chin
                near = np.clip((lip_e(P) - 1) / 2.0, 0.15, 1) ** 0.7
                return th * (0.55 + 0.45 * low * (0.6 + 0.4 * frp)) * (0.6 + 0.4 * length) * near - th * 0.5
            return th * (0.35 + 0.65 * low * (0.4 + 0.6 * frp)) * (0.6 + 0.4 * length) - th * 0.5
        def shape(P, A):
            if not full: return P
            # a full beard hangs: below the chin it falls forward and down off the throat, as a mass
            q = P - C; frp = np.clip(np.cos(np.arctan2(q[:, 0], q[:, 2])), 0, 1)
            low = np.clip((mouth[1] - 0.35 - P[:, 1]) / 0.8, 0, 1)
            if sty:
                # stylised: it hangs as a broad rounded mass (as wide as the jaw), not a point off the chin
                w_ = np.clip(frp, 0, 1) ** 0.35
                P = P.copy(); P[:, 2] += 0.55 * length * low * w_; P[:, 1] -= 0.75 * length * low * w_
                return P
            P = P.copy(); P[:, 2] += 0.75 * length * low * frp; P[:, 1] -= 0.9 * length * low * frp ** 2
            return P
        self.garment('beard', 'hair:beard', color, f, th * 0.5, rough=0.85, extra_off=extra, shape=shape, smooth=20, rim=0, hide=False,
                     taper=0.4 if sty else 0.18, clear=True, gap_k=0.85)
        if sty:
            # one soft mass, not a crumpled surface: the shell's small lumps smoothed away (its edge held)
            bp = self.parts[-1]; Pb = bp['V'].astype(np.float64); Eb = neighbours(bp['T'], len(Pb))
            hold = np.zeros(len(Pb), bool)
            for L in boundary_loops(bp['T']): hold[L] = True
            db = np.bincount(Eb[:, 0], minlength=len(Pb)).astype(np.float64); db[db == 0] = 1
            for _ in range(int(o.get('smooth_it', 30))):
                for lam in (0.5, -0.53):
                    s_ = np.zeros_like(Pb); np.add.at(s_, Eb[:, 0], Pb[Eb[:, 1]])
                    Pb += (lam * ~hold)[:, None] * (s_ / db[:, None] - Pb)
            bp['V'] = Pb
        self._fade_edge(self.parts[-1], color, 0.1)
        if sty:
            self.parts[-1]['kind'] = 'hair:beardsculpt'; flow_uv(self.parts[-1], C + np.array([0, 0.4, 0.3]), (0, 1, 0.25))
            self.moustache_sculpt(color, mouth, self.parts[-1], float(o.get('moustache', 1.0)))
            return
        # the moustache: over the upper lip, from under the nose to the corners of the mouth, a little past them
        dx = np.abs(V[:, 0] - mouth[0])
        fm = np.minimum.reduce([V[:, 1] - (mouth[1] + 0.06 - 0.12 * np.clip(dx / 0.3, 0, 1) ** 2),
                                (mouth[1] + 0.3) - V[:, 1], 0.36 - dx, (fr - 0.7) * 2])
        self.garment('moustache', 'hair:beard', color, fm, 0.06, rough=0.85, smooth=10, rim=0, hide=False, taper=0.06, clear=True, gap_k=0.85)
        self._fade_edge(self.parts[-1], color, 0.05)
        if self.spec.get('look') == 'stylised':
            self.parts[-1]['kind'] = 'hair:beardsculpt'; flow_uv(self.parts[-1], mouth + np.array([0, 0.25, -0.3]), (0, 1, 0))

    def beard_locks(self, o, color, mouth, eyeY, length):
        """the stylised full beard as one sculpted mass, like the stylised hair: broad locks from the cheek line
        (high on the cheek in front of the ear, falling to the corner of the moustache) down over the jaw and
        the chin, hanging below it as a full rounded mass (square at the bottom, not a point), with the
        moustache two drooping locks from under the nose over the upper lip, past the corners of the mouth and
        into the beard; all fused, so the moustache runs into the beard with a soft groove, not a knot laid on
        a slab. The lower lip shows between them (o['lips'] false: a gap so small it reads as shadow).
        The locks start thin on the cheek, so the beard's upper edge thins into the skin."""
        from scipy.spatial import cKDTree
        V = self.V; C = self.headC; W = self.W
        bv = self.bodyv(); vol = float(o.get('volume', 1.0)); km = float(o.get('moustache', 1.0))
        sel = bv[(self.headw[bv] + self.neckw[bv] > 0.3) & (V[bv, 1] > self.neckY - 0.6) & (V[bv, 1] < eyeY + 0.4)]
        Q = V[sel] - C; az_v = np.arctan2(Q[:, 0], Q[:, 2]); r_v = np.hypot(Q[:, 0], Q[:, 2])
        kd = cKDTree(np.stack([az_v * 0.9, Q[:, 1]], 1))
        def skin(az, y):
            """the face's outermost surface (round the head's vertical axis) at an angle and height"""
            d, j = kd.query([az * 0.9, y - C[1]], k=10)
            return float(r_v[j].max())
        # the front of the face, looked at straight on: for the moustache
        frontsel = sel[Q[:, 2] > 0.2]; kdf = cKDTree(V[frontsel][:, :2])
        def front(x, y):
            d, j = kdf.query([x, y], k=10); return float(V[frontsel][j, 2].max())
        bodyP = V[bv][::2]; kb = cKDTree(bodyP); kw = cKDTree(V[sel])
        def wts(P):
            _, j = kw.query(P); return W[sel][j]
        rng = np.random.RandomState(int(o.get('seed', 5))); specs = []
        def add(pts, wd, flat, out_dir):
            for _ in range(3): pts[1:-1] = 0.5 * pts[1:-1] + 0.25 * (pts[:-2] + pts[2:])
            tan = np.gradient(pts, axis=0); up = np.cross(out_dir, tan)
            specs.append((pts, wd, wts(pts), flat, up))
        y_mouth = mouth[1]; chinY = y_mouth - 0.62
        y_end = chinY - (0.25 + 0.5 * length)
        cheek = float(o.get('cheek', 1.0))
        n_l = 13
        for a in np.linspace(-1.32, 1.32, n_l) + rng.uniform(-0.03, 0.03, n_l):
            fr = math.cos(a); cf = float(np.clip((fr - 0.2) / 0.62, 0, 1)) ** 0.85
            infront = abs(a) < 0.36
            # (in front, from just under the lower lip: lower, a band of bare chin shows between the moustache and
            # the beard, which reads as a hole in it)
            y0 = (y_mouth - float(o.get('chin_gap', 0.06))) if infront else (eyeY - 0.2) * (1 - cf) + (y_mouth + 0.3 * cheek) * cf
            n = 34; t = np.linspace(0, 1, n)
            # down the face to the jaw / chin (on the skin), then hanging free below the chin
            yj = y0 + (chinY - 0.05 - y0) * t
            aj = a * (1 - 0.12 * t)
            off = vol ** 0.6 * (-0.03 + 0.14 * np.clip(t / 0.45, 0, 1) ** 0.7 + 0.03 * t)     # the tip under the skin: no point at the edge
            rs = np.array([skin(ai, yi) for ai, yi in zip(aj, yj)])
            for _ in range(3): rs[1:-1] = 0.5 * rs[1:-1] + 0.25 * (rs[:-2] + rs[2:])
            rr = rs + off
            P1 = np.stack([C[0] + np.sin(aj) * rr, yj, C[2] + np.cos(aj) * rr], 1)
            # the hanging part: straight down off the chin, drawing in a little toward the bottom (rounded, square-ish)
            m = 22; u = np.linspace(0, 1, m + 1)[1:]
            ah = aj[-1] * (1 - float(o.get('taper', 0.35)) * u ** 1.3)     # how far the hanging mass draws in: a spade or a block
            rh = rr[-1] * (1 - 0.1 * u ** 2) + 0.06 * vol * np.sin(u * math.pi * 0.8)
            yh = chinY - 0.05 + (y_end - (chinY - 0.05)) * u * (1 - 0.12 * (1 - math.cos(a)) * 2) 
            P2 = np.stack([C[0] + np.sin(ah) * rh, yh, C[2] + np.cos(ah) * rh], 1)
            # hanging hair stands clear of the throat and chest
            for _ in range(3):
                dd, j = kb.query(P2); near = bodyP[j]; push = np.clip(0.12 - dd, 0, None)
                dv = P2 - near; dv /= np.linalg.norm(dv, axis=1, keepdims=True) + 1e-9; P2 = P2 + dv * push[:, None]
            pts = np.concatenate([P1, P2])
            s_ = np.linspace(0, 1, len(pts))
            w0 = 0.2 * vol ** 0.4 * (1 - 0.2 * abs(a))
            wd = w0 * np.interp(s_, [0, 0.12, 0.5, 0.85, 1], [0.6 if infront else 0.7, 0.9, 1.0, 0.9, 0.6])
            od = np.stack([np.sin(aj), np.zeros(n), np.cos(aj)], 1); od = np.concatenate([od, np.tile(od[-1], (m, 1))])
            add(pts, wd, 0.6, od)
        # the beard's upper edge: one band along the cheek line each side, from the sideburn to the corner of
        # the moustache, so the edge is one soft line, not the row of the locks' ends
        for sg in (1, -1):
            n = 30; aa = sg * np.linspace(1.32, 0.42, n)
            cf = np.clip((np.cos(aa) - 0.2) / 0.62, 0, 1) ** 0.85
            yy = (eyeY - 0.2) * (1 - cf) + (y_mouth + 0.3 * cheek) * cf - 0.08
            rr = np.array([skin(a_, y_) for a_, y_ in zip(aa, yy)]) + 0.04 * vol
            pts = np.stack([C[0] + np.sin(aa) * rr, yy, C[2] + np.cos(aa) * rr], 1)
            od = np.stack([np.sin(aa), np.zeros(n), np.cos(aa)], 1)
            add(pts, 0.14 * vol ** 0.4 * np.interp(np.linspace(0, 1, n), [0, 0.2, 0.8, 1], [0.6, 1, 1, 0.7]), 0.5, od)
        # the moustache: from under the nose, over the upper lip, drooping past the corners into the beard
        if km > 0:
            # it fills the upper lip, from just under the nose to the mouth's line: a moustache that starts at the
            # mouth leaves a band of bare lip above it, which reads as a beard strapped on, not grown
            J = self.J; eye = (J['eye.L']['head'] + J['eye.R']['head']) / 2
            y_sn = subnasale_y(V, self.headw, eye, mouth) - 0.015
            y_lo = y_mouth + 0.06
            y_c = max(y_lo + 0.02, (y_sn + y_lo) / 2)
            r_fill = max(km * 0.095, 0.55 * (y_sn - y_lo))
            for sg in (1, -1):
                n = 24; t = np.linspace(0, 1, n)
                xs = mouth[0] + sg * (0.02 + 0.44 * t ** 0.85)
                ys = y_c - 0.03 * t - (0.36 + y_c - y_lo - 0.02) * np.clip((t - 0.45) / 0.55, 0, 1) ** 1.4
                zs = np.array([front(x, y) for x, y in zip(xs, ys)])
                for _ in range(3): zs[1:-1] = 0.5 * zs[1:-1] + 0.25 * (zs[:-2] + zs[2:])
                rad = r_fill * np.interp(t, [0, 0.2, 0.6, 1], [0.75, 1.0, 0.95, 0.7])
                pts = np.stack([xs, ys, zs + rad * 0.42 + 0.01], 1)
                od = np.tile([0.0, 0.0, 1.0], (n, 1)); od[:, 0] = sg * 0.4 * t
                add(pts, rad, 0.45, od / np.linalg.norm(od, axis=1, keepdims=True))
        # strands run down, fanning a little (combed from a point behind the head: no star where they meet)
        part = self.fuse_locks(specs, color, mouth + np.array([0, 0.8, -1.4]), (0, -1, 0.15), res=0.025, k=0.05, name='beard', taubin=10, kind='hair:beardfused')
        part['UV'][:, 0] *= 3.0          # a lock spans a small angle from that point: three turns to the turn
        # a little darker under the moustache and deep under the chin: the mass reads with form
        Pb = part['V']; dk = np.clip((mouth[1] - 0.6 - Pb[:, 1]) / 1.5, 0, 1) * 0.12
        part['C'] = part['C'] * (1 - dk)[:, None]

    def moustache_sculpt(self, color, mouth, beard, k=1.0):
        """the stylised moustache: two tapered locks, one each side, from under the nose out over the upper lip and
        down past the corners of the mouth into the beard, lying on whichever surface is in front there (the
        skin or the beard). A crumpled shell over the lip reads as a mess; a swept stroke reads as a moustache"""
        if k <= 0: return
        from scipy.spatial import cKDTree
        V = self.V; bv = self.bodyv()
        sel = bv[(V[bv, 2] > mouth[2] - 0.3) & (np.abs(V[bv, 1] - mouth[1]) < 0.5)]
        cand = np.concatenate([V[sel], beard['V']]); Wc = np.concatenate([self.W[sel], beard['W']])
        kd = cKDTree(cand[:, :2])
        for sd, sg in (('L', 1), ('R', -1)):
            n = 14; t = np.linspace(0, 1, n)
            xs = mouth[0] + sg * (0.015 + 0.36 * t ** 0.9)
            ys = mouth[1] + 0.1 - 0.03 * t - 0.2 * np.clip((t - 0.45) / 0.55, 0, 1) ** 1.6
            pts = []; Ws = []
            for xi, yi in zip(xs, ys):
                d, j = kd.query([xi, yi], k=12); j = j[d < max(d.min() * 1.5, 0.03)]; i = j[np.argmax(cand[j, 2])]
                pts.append(cand[i]); Ws.append(Wc[i])
            pts = np.array(pts)
            for _ in range(6): pts[1:-1] = 0.5 * pts[1:-1] + 0.25 * (pts[:-2] + pts[2:])
            rad = k * 0.115 * (1 - 0.78 * t ** 1.5) * (0.7 + 0.3 * np.clip(t / 0.25, 0, 1) ** 0.5)
            Nn = np.zeros_like(pts); Nn[:, 2] = 1.0; Nn[:, 0] = sg * 0.35 * t; Nn /= np.linalg.norm(Nn, axis=1, keepdims=True)
            fl = 0.6
            pts = pts + Nn * (rad * fl * 0.95)[:, None]               # standing on the beard, not sunk in it
            tan = np.gradient(pts, axis=0); up = np.cross(Nn, tan)
            self._lock('moustache' + sd, 'hair:mlock', color, pts, rad, np.array(Ws), flat=fl, up=up, segs=16, cap=0.45)

    def _fade_edge(self, part, color, fade):
        """a hair shell's colour fades toward the skin over its last few millimetres, so its edge is not a line"""
        Ph, Th = part['V'], part['T']
        ed = neighbours(Th, len(Ph)); dist = np.full(len(Ph), np.inf)
        for L in boundary_loops(Th): dist[L] = 0
        el = np.linalg.norm(Ph[ed[:, 0]] - Ph[ed[:, 1]], axis=1)
        for _ in range(100):
            nd = np.full(len(Ph), np.inf); np.minimum.at(nd, ed[:, 0], dist[ed[:, 1]] + el); nd = np.minimum(nd, dist)
            if np.allclose(nd, dist): break
            dist = nd
        k = np.clip(dist / fade, 0, 1); k = k * k * (3 - 2 * k)
        skin = np.array(hexc(self.spec.get('skin', '#c69076'))); hc = np.array(hexc(color))
        part['C'] = hc * k[:, None] + (0.55 * hc + 0.45 * skin) * (1 - k[:, None]); part['color'] = '#ffffff'

    def brows_sculpt(self, color):
        """the stylised look's brows: one smooth tapered shape over each eye (full at the inner end, thinning to a
        point past the outer corner, a gentle arch), lying on the skin, skinned like the skin under it. No strands
        and no ragged cut edge: a painted face's brow is a clean stroke"""
        from scipy.spatial import cKDTree
        V = self.V; J = self.J; k = float(self.spec.get('brow_thickness', 1.0))
        for sd, sg in (('L', 1), ('R', -1)):
            e = J['eye.' + sd]['head']
            sel = np.where((self.headw > 0.5) & (V[:, 2] > e[2] - 0.2) & (np.abs(V[:, 1] - e[1] - 0.25) < 0.35) & (V[:, 0] * sg > -0.05))[0]
            sel = np.intersect1d(sel, self.bodyv())
            kd = cKDTree(V[sel][:, :2])
            n = 16; t = np.linspace(0, 1, n); u = -0.16 + 0.6 * t
            # the inner end level with the arch's start (an inner end lower than the arch reads as a frown), the
            # peak two thirds out, the tail dropping past the eye's outer corner
            # (the outer half wraps back round the skull, so seen from a little above it already looks higher)
            yc = e[1] + 0.29 + 0.012 * np.sin(np.clip(t / 0.5, 0, 1) * math.pi / 2) - 0.085 * np.clip((t - 0.58) / 0.42, 0, 1) ** 1.6
            pts = []; Ws = []; Ns = []
            for ui, yi in zip(u, yc):
                d, j = kd.query([e[0] + sg * ui, yi], k=6); j = sel[j]
                i = j[np.argmax(V[j, 2])]
                pts.append(V[i]); Ns.append(self.N[i]); Ws.append(self.W[i])
            pts = np.array(pts); Ns = np.array(Ns)
            # the centreline and its normals evened out (they were read off the mesh's vertices)
            for _ in range(6):
                pts[1:-1] = 0.5 * pts[1:-1] + 0.25 * (pts[:-2] + pts[2:]); Ns[1:-1] = 0.5 * Ns[1:-1] + 0.25 * (Ns[:-2] + Ns[2:])
            Ns /= np.linalg.norm(Ns, axis=1, keepdims=True)
            rad = k * (0.031 * (1 - 0.7 * t ** 1.2) + 0.007) * (0.6 + 0.4 * np.clip(t / 0.15, 0, 1) ** 0.5)   # a stroke, not a block
            fl = 0.26
            pts = pts + Ns * (rad * fl * 0.35 + 0.0015)[:, None]      # sunk almost flush: a brow standing proud of the skin reads as stuck on
            # the smoothed line can cut under the brow bone where the skin curves: lift each point back clear of the
            # skin nearest it
            kd3 = cKDTree(V[sel])
            for _ in range(2):
                _, jj = kd3.query(pts, k=8); jj = sel[jj]
                lift = np.max(np.einsum('nkd,nd->nk', V[jj] - pts[:, None, :], Ns), axis=1) + rad * fl * 0.35 + 0.0015
                pts = pts + Ns * np.clip(lift, 0, None)[:, None]
            tan = np.gradient(pts, axis=0); up = np.cross(Ns, tan)   # the section's wide axis lies in the skin
            segs = 16
            self._lock('brow' + sd, 'hair:brow', color, pts, rad, np.array(Ws), flat=fl, up=up, segs=segs, cap=0.3)
            # painted into the face, not stuck on it: the stroke's edges and its outer tail fade toward the skin's
            # own colour (hairs thin out at a brow's edge), so no outline reads round it
            part = self.parts[-1]; nr = n * segs
            a = 2 * math.pi * (np.arange(len(part['V'])) % segs) / segs
            edge = np.where(np.arange(len(part['V'])) < nr, np.abs(np.cos(a)), 1.0)
            tt = np.concatenate([np.repeat(t, segs), [0.0, 1.0]])
            fade = np.clip((edge - 0.5) / 0.5, 0, 1) ** 1.5 * 0.75 + 0.45 * np.clip((tt - 0.7) / 0.3, 0, 1) ** 1.5
            fade = np.clip(fade, 0, 0.85)[:, None]
            bc = np.array(hexc(color)); sk = np.array(hexc(self.spec.get('skin', '#c69076')))
            part['C'] = bc * (1 - fade) + (0.7 * sk + 0.3 * bc) * fade; part['color'] = '#ffffff'

    def brows(self):
        """brows as a thin raised strip of hair over each eye, thick at the inner end, tapering out"""
        s = self.spec; V = self.V; J = self.J
        color = s.get('brows', (s.get('hair') or {}).get('color', '#3a2a20'))
        f = np.full(len(V), -1.0)
        k = float(s.get('brow_thickness', 1.3 if s.get('look') == 'stylised' else 1.7))
        for sd in ('L', 'R'):
            e = J['eye.' + sd]['head']; sg = 1 if sd == 'L' else -1
            u = (V[:, 0] - e[0]) * sg                              # out from the nose
            yc = e[1] + 0.235 + 0.05 * np.clip((u + 0.15) / 0.4, 0, 1) - 0.1 * np.clip((u - 0.22) / 0.22, 0, 1) ** 2
            thick = k * 0.042 * (1.0 - 0.6 * np.clip((u + 0.15) / 0.55, 0, 1))
            fs = np.minimum.reduce([thick - np.abs(V[:, 1] - yc), (u + 0.17) * 0.5, (0.42 - u) * 0.5])
            fs = np.where((V[:, 2] > e[2] - 0.35) & (self.headw > 0.5), fs, -1.0)
            f = np.maximum(f, fs)
        self.garment('brows', 'hair', color, f, 0.006, rough=0.85, smooth=2, rim=0, hide=False, taper=0.03, clear=False, min_off=0.002)
        # hairs, not a painted bar: the edges fade into the skin
        part = self.parts[-1]; Ph, Th = part['V'], part['T']
        ed = neighbours(Th, len(Ph)); dist = np.full(len(Ph), np.inf)
        for L in boundary_loops(Th): dist[L] = 0
        el = np.linalg.norm(Ph[ed[:, 0]] - Ph[ed[:, 1]], axis=1)
        for _ in range(60):
            nd = np.full(len(Ph), np.inf); np.minimum.at(nd, ed[:, 0], dist[ed[:, 1]] + el); nd = np.minimum(nd, dist)
            if np.allclose(nd, dist): break
            dist = nd
        sty = s.get('look') == 'stylised'
        k = np.clip(dist / (0.008 if sty else 0.025), 0, 1); k = k * k * (3 - 2 * k)
        skin = np.array(hexc(s.get('skin', '#c69076'))); hc = np.array(hexc(color))
        part['C'] = hc * (0.35 + 0.65 * k[:, None]) + skin * (0.65 * (1 - k[:, None])); part['color'] = '#ffffff'
        if sty: part['kind'] = 'hair:brow'

    def _sphere(self, name, kind, color, c, r, bone, sx=1, sy=1, sz=1, segs=24):
        P = []; T = []
        for i in range(segs + 1):
            th = math.pi * i / segs
            for j in range(segs):
                ph = 2 * math.pi * j / segs
                P.append([c[0] + r * sx * math.sin(th) * math.cos(ph), c[1] + r * sy * math.cos(th), c[2] + r * sz * math.sin(th) * math.sin(ph)])
        for i in range(segs):
            for j in range(segs):
                a = i * segs + j; b = i * segs + (j + 1) % segs
                T += [[a, b, a + segs], [b, b + segs, a + segs]]
        W = np.zeros((len(P), len(self.bones)), np.float32); W[:, bone] = 1
        self.parts.append(dict(name=name, kind=kind, color=color, rough=0.8, V=np.array(P), T=np.array(T), W=W))

    def _lock(self, name, kind, color, pts, radii, weights, flat=1.0, segs=18, up=None, cap=0.6):
        """a lock of hair (or any tapered tube) along a centreline: elliptical section (`flat` < 1 flattens it
        across the curve's bend plane), rounded closed ends, each ring skinned to `weights` (a row of bone
        weights per centreline point)"""
        pts = np.asarray(pts, float); n = len(pts)
        tan = np.gradient(pts, axis=0); tan /= np.linalg.norm(tan, axis=1, keepdims=True) + 1e-12
        U0 = np.broadcast_to(np.asarray(up if up is not None else [1.0, 0, 0], float), (n, 3))
        P = []; T = []; Wr = []
        for i in range(n):
            t = tan[i]; u0 = U0[i]; u = u0 - t * (u0 @ t); u /= np.linalg.norm(u) + 1e-12; v = np.cross(t, u)
            for j in range(segs):
                a = 2 * math.pi * j / segs
                P.append(pts[i] + radii[i] * (math.cos(a) * u + flat * math.sin(a) * v)); Wr.append(weights[i])
        for i in range(n - 1):
            for j in range(segs):
                a = i * segs + j; b = i * segs + (j + 1) % segs
                T += [[a, b, a + segs], [b, b + segs, a + segs]]          # outward: (along, round) turns about +u
        if cap:
            for end, ring in ((pts[0] - tan[0] * radii[0] * cap, 0), (pts[-1] + tan[-1] * radii[-1] * cap, n - 1)):
                c = len(P); P.append(end); Wr.append(weights[ring])
                ctr = np.mean([P[ring * segs + j] for j in range(segs)], axis=0)
                for j in range(segs):
                    a = ring * segs + j; b = ring * segs + (j + 1) % segs
                    tri = [c, a, b]
                    # wound to face out of the lock (its end), whichever way the ring turns
                    if np.dot(np.cross(P[a] - P[c], P[b] - P[c]), P[c] - ctr) < 0: tri = [c, b, a]
                    T.append(tri)
        part = dict(name=name, kind=kind, color=color, rough=0.8, V=np.array(P), T=np.array(T), W=np.array(Wr, np.float32))
        if kind in ('hair:sculpt', 'hair:lock', 'hair:mlock'):
            # strands run along the lock: u round it (a turn = 1), v along it
            nr = n * segs; u = np.concatenate([np.tile(np.arange(segs) / segs - 0.5, n), np.zeros(len(P) - nr)])
            v = np.concatenate([np.repeat(np.linspace(0, 1, n), segs), [0.0, 1.0][:len(P) - nr]])
            part['N'] = vnormals(part['V'], part['T'])
            # the seam: copies of the u = -0.5 column for the triangles that close the ring
            Tn = part['T'].copy(); tu = u[Tn]; extra = {}; Vx = list(part['V']); Wx = list(part['W']); Nx = list(part['N']); ux = list(u); vx = list(v)
            for t in np.where(tu.max(1) - tu.min(1) > 0.5)[0]:
                for j in range(3):
                    i = Tn[t, j]
                    if u[i] < 0 and i < nr:
                        if i not in extra:
                            extra[i] = len(Vx); Vx.append(part['V'][i]); Wx.append(part['W'][i]); Nx.append(part['N'][i]); ux.append(u[i] + 1); vx.append(v[i])
                        Tn[t, j] = extra[i]
            part.update(V=np.array(Vx), W=np.array(Wx, np.float32), N=np.array(Nx), T=Tn, UV=np.stack([ux, vx], 1))
        self.parts.append(part)

    def _drape(self, o, used, color):
        """hair that falls: the lower edge of the cap swept down to `length` (dm below the eyes), pushed clear of the face, neck and shoulders"""
        part = self.parts[-1]; P = part['V']; T = part['T']
        J = self.J; C = self.headC
        eyeY = (J['eye.L']['head'][1] + J['eye.R']['head'][1]) / 2
        L = float(o.get('length', 1.6 if o.get('style') == 'bob' else 3.2))
        loops = boundary_loops(T[: len(T)])
        # the outer boundary loop of the cap (the longest)
        loop = max(loops, key=len)
        ring = P[loop]
        q = ring - C; az = np.arctan2(q[:, 0], q[:, 2])
        # the face stays open: points at the front keep to the hairline
        front = np.cos(az) > 0.35
        bodyP = self.V[self.bodyv()]
        rows = 9; newP = []; newW = []; base = len(P)
        hb = self.bix['head']; nb = self.bix['neck01']; sp = self.bix['spine01']
        for r in range(1, rows + 1):
            u = r / rows
            row = ring.copy()
            drop = np.where(front, 0.0, 1.0) * (ring[:, 1] - (eyeY - L)) * u
            # the side strands frame the face: they fall too, but start further back
            sidef = (np.cos(az) > 0.35) & (np.abs(np.sin(az)) > 0.55)
            drop = np.where(sidef, (ring[:, 1] - (eyeY - L * 0.85)) * u, drop)
            row[:, 1] -= drop
            # outward from the head's axis, more as it falls (volume), then clear of the body
            rad = row[:, [0, 2]] - C[[0, 2]]; rl = np.linalg.norm(rad, axis=1, keepdims=True) + 1e-6
            row[:, [0, 2]] += rad / rl * (0.08 + 0.25 * u * float(o.get('volume', 1.0)))
            newP.append(row)
            w = np.zeros((len(row), len(self.bones)), np.float32)
            yy = row[:, 1]
            k = np.clip((self.neckY - yy) / 1.0, 0, 1)
            w[:, hb] = 1 - k * 0.7; w[:, nb] = k * 0.4; w[:, sp] = k * 0.3
            newW.append(w)
        Q = np.concatenate(newP)
        # push clear of the body (nearest body point within 0.35 dm -> out along the offset)
        for _ in range(2):
            for i in range(0, len(Q), 512):
                blk = Q[i:i + 512]
                d = ((blk[:, None, :] - bodyP[None, ::3, :]) ** 2).sum(-1)
                j = d.argmin(1); near = bodyP[::3][j]; dist = np.sqrt(d[np.arange(len(blk)), j])
                push = np.clip(0.3 - dist, 0, None)
                dirv = blk - near; dirv /= np.linalg.norm(dirv, axis=1, keepdims=True) + 1e-6
                Q[i:i + 512] = blk + dirv * push[:, None]
        n = len(loop); Tn = []
        prev = np.array(loop)
        for r in range(rows):
            cur = base + r * n + np.arange(n)
            for a in range(n):
                b = (a + 1) % n
                if front[a] and front[b] and not ((np.abs(np.sin(az[a])) > 0.55) and (np.abs(np.sin(az[b])) > 0.55)): continue
                Tn += [[prev[a], prev[b], cur[b]], [prev[a], cur[b], cur[a]]]
            prev = cur
        part['V'] = np.concatenate([P, Q]); part['W'] = np.concatenate([part['W'], np.concatenate(newW)])
        part['T'] = np.concatenate([T, np.array(Tn, np.int64).reshape(-1, 3)]); part['double'] = True

    # ------------------------------------------------------------ face paint (vertex colours on the skin)
    def skin_colors(self):
        s = self.spec; V = self.V; J = self.J
        skin = np.array(hexc(s.get('skin', '#c69076'))); lips = np.array(hexc(s.get('lips', '#a5625a')))
        brow = np.array(hexc(s.get('brows', (s.get('hair') or {}).get('color', '#3a2a20'))))
        C = np.tile(skin, (len(V), 1))
        # warmth: ears, nose, cheeks, knuckles a little redder; under the jaw and the soles a little paler
        oris = self.grp(lambda n: n.startswith('oris'))
        cheek = self.grp(lambda n: n.startswith('risorius') or n.startswith('levator'))
        lipm = np.clip((oris - 0.55) / 0.3, 0, 1)
        # the lips are the part of the oris region in front of the teeth and not the skin round them: the
        # mouth's red sits within a narrow band of the mouth line
        mouth = J['oris01']['head'] if 'oris01' in J else self.headC
        ml = np.clip(1 - np.abs(V[:, 1] - mouth[1] - 0.0) / 0.2, 0, 1) * np.clip(1 - np.abs(V[:, 0]) / 0.33, 0, 1)
        lipm = lipm * (ml > 0.05)
        sty = s.get('look') == 'stylised'
        la = 0.85 if sty else 0.6
        C = C * (1 - la * lipm[:, None]) + lips * la * lipm[:, None]
        # the lips' inner faces, which show when the mouth opens: darker and deeper red, toward the cavity's shade
        near = (np.abs(V[:, 0] - mouth[0]) < 0.36) & (np.abs(V[:, 1] - mouth[1]) < 0.25) & (self.headw > 0.5)
        if near.any():
            zf = V[near, 2].max()
            T = self.T; fn = np.cross(V[T[:, 1]] - V[T[:, 0]], V[T[:, 2]] - V[T[:, 0]])
            Nv = np.zeros_like(V); np.add.at(Nv, T.ravel(), np.repeat(fn, 3, 0))
            Nv /= np.linalg.norm(Nv, axis=1, keepdims=True) + 1e-12
            # centred on the line where the lips meet (the middle of the teeth; the mouth joint sits at the lower lip)
            tv = [k for k, gg in enumerate(self.groups) if gg in ('helper-upper-teeth', 'helper-lower-teeth')]
            my = np.mean([V[np.unique(tri_faces([self.F[k] for k in tv])), 1].min(), V[np.unique(tri_faces([self.F[k] for k in tv])), 1].max()]) if tv else mouth[1]
            ell = ((V[:, 0] - mouth[0]) / 0.3) ** 2 + ((V[:, 1] - my) / 0.2) ** 2 < 1
            k = np.clip((zf - 0.04 - V[:, 2]) / 0.08, 0, 1) * np.clip((0.35 - Nv[:, 2]) / 0.3, 0, 1) * near * ell
            C = C * (1 - 0.8 * k[:, None]) + np.array(hexc('#5a2624')) * 0.8 * k[:, None]
        if sty:
            # a soft warm flush on the cheeks and the tip of the nose, as a painted face carries it
            for sd, sg in (('L', 1), ('R', -1)):
                e = J['eye.' + sd]['head']; cc = e + np.array([sg * 0.12, -0.42, 0.05])
                d = np.linalg.norm((V - cc) * np.array([1.0, 1.3, 2.0]), axis=1)
                k = np.clip(1 - d / 0.38, 0, 1) ** 1.5 * 0.22 * (V[:, 2] > e[2] - 0.2) * (self.headw > 0.5)
                C = C * (1 - k[:, None]) + (skin * np.array([1.08, 0.72, 0.68])) * k[:, None]
        if sty:
            # no dark ring under the eyes: the lower lid's hollow takes a little light skin (tired eyes read as unwell)
            for sd, sg in (('L', 1), ('R', -1)):
                e = J['eye.' + sd]['head']; cc = e + np.array([sg * 0.02, -0.19, 0.1])
                d = np.linalg.norm((V - cc) * np.array([0.75, 1.6, 1.3]), axis=1)
                k = np.clip(1 - d / 0.25, 0, 1) ** 1.1 * float(s.get('undereye', 0.7)) * (V[:, 2] > e[2] - 0.12) * (self.headw > 0.5)
                C = C * (1 - k[:, None]) + np.clip(skin * 1.16, 0, 1) * k[:, None]
                # the socket above the lid a little lighter too: the brow's shadow sinks a stylised eye into a hollow
                cc = e + np.array([sg * 0.03, 0.12, 0.08])
                d = np.linalg.norm((V - cc) * np.array([0.75, 1.6, 1.4]), axis=1)
                k = np.clip(1 - d / 0.22, 0, 1) ** 1.3 * float(s.get('socket_light', 0.45)) * (V[:, 2] > e[2] - 0.15) * (self.headw > 0.5)
                C = C * (1 - k[:, None]) + np.clip(skin * 1.14, 0, 1) * k[:, None]
        if sty and s.get('lash_paint', bool(s.get('face_base'))):
            # the upper lash line painted on the lid's edge: a dark band that lies on the lid wherever the lid
            # is (a lash strip fitted to MakeHuman's lid floats off a reshaped one as a flap or a second line,
            # and a painted line blinks with the lid), fuller toward the outer corner, gone at the inner one
            from scipy.spatial import cKDTree
            lash = np.array(hexc(s.get('lash_color', '#2a1d18')))
            body = np.zeros(len(V), bool); body[self.bodyv()] = True
            for sd, sg in (('L', 1), ('R', -1)):
                e = np.asarray(J['eye.' + sd]['head']); rel = V - e; d = np.linalg.norm(rel, axis=1)
                # the lid's edge: where MakeHuman's upper-lash strip is rooted (it is made on the lid's margin and
                # moves with it), as the skin vertices nearest the strip's root row
                hv = np.unique(tri_faces([f for f, gg in zip(self.F, self.groups) if gg == f'helper-{sd.lower()}-eyelashes-2']))
                front = body & (self.headw > 0.5) & (d < 0.45)
                if not len(hv) or not front.any(): continue
                fi = np.where(front)[0]; tr = cKDTree(V[fi])
                dh, jh = tr.query(V[hv]); root = dh <= np.percentile(dh, 40)
                up = np.zeros(len(V), bool); up[fi[np.unique(jh[root])]] = True
                if up.sum() < 3: continue
                dist, _ = cKDTree(V[up]).query(V)
                u = rel[:, 0] * sg                                         # out from the nose
                span = np.ptp(u[up]); u0 = u[up].min()
                along = np.clip((u - u0) / max(span, 1e-6), 0, 1)
                # (bold enough to read at phone size: a faint line leaves the eye bare and it reads as dead)
                fem = float(s.get('sex', 1)) < 0.5
                wid = float(s.get('lash_width', 0.05 if not fem else 0.065)) * (0.45 + 0.75 * along)
                k = np.clip(1 - dist / wid, 0, 1) ** 0.5 * front * (rel[:, 1] > -0.02) * np.clip(along / 0.25, 0, 1)
                if fem and s.get('lash_flick', True):
                    # a short flick past the outer corner, rising: the lashes' sweep, read as one stroke
                    lu = u[up].max(); ly = rel[up][np.argmax(u[up]), 1]
                    t = (u - lu) / 0.07
                    yc = ly + 0.035 * np.clip(t, 0, 1)
                    kf = np.clip(1 - np.abs(rel[:, 1] - yc) / (0.022 * (1 - np.clip(t, 0, 1)) + 0.004), 0, 1)
                    kf *= (t > -0.3) & (t < 1.0) & front
                    k = np.maximum(k, kf * np.clip(1 - t, 0, 1) ** 0.7)
                k *= float(s.get('lash_strength', 1.0))
                C = C * (1 - k[:, None]) + lash * k[:, None]
        red = np.array([0.85, 0.45, 0.4])
        C = C * (1 - 0.1 * cheek[:, None]) + red * skin * 1.4 * 0.1 * cheek[:, None]
        # brows: an arc over each eye (unless paint_face paints them into the skin map)
        for sd in (() if getattr(self, 'brow_tex', False) or self.spec.get('brow_mesh') else ('L', 'R')):
            e = J['eye.' + sd]['head']
            dx = (V[:, 0] - e[0]); sgn = 1 if sd == 'L' else -1
            u = dx * sgn                                   # out from the nose
            yc = e[1] + 0.27 + 0.04 * np.clip(u / 0.25, -1, 1) - 0.09 * np.clip((u - 0.2) / 0.25, 0, 1) ** 2
            thick = 0.065 * np.clip(1 - (u + 0.05) / 0.6, 0.35, 1)
            inb = (u > -0.27) & (u < 0.55) & (V[:, 2] > e[2] - 0.4) & (np.abs(V[:, 1] - yc) < thick)
            paint = sty and s.get('brow_paint', False)
            if paint:
                # the stylised brow painted into the skin, a stroke with a solid core and feathered edges (a
                # raised strip reads as a stuck-on piece): inner end level with the arch's start, the peak two
                # thirds out, the tail dropping past the eye's outer corner and thinning to a point
                tt = np.clip((u + 0.22) / 0.72, 0, 1)
                yc = e[1] + 0.285 + 0.014 * np.sin(np.clip(tt / 0.55, 0, 1) * math.pi / 2) - 0.08 * np.clip((tt - 0.6) / 0.4, 0, 1) ** 1.6
                thick = float(s.get('brow_thickness', 1.0)) * 0.042 * (1 - 0.72 * tt ** 1.3) + 0.006
                inb = (u > -0.24) & (u < 0.52) & (V[:, 2] > e[2] - 0.4)
                k = np.clip((thick - np.abs(V[:, 1] - yc)) / (0.6 * thick) + 0.4, 0, 1)
                k = k * np.clip((u + 0.24) / 0.05, 0, 1) * np.clip((0.52 - u) / 0.1, 0, 1)
            else:
                k = np.clip(1 - np.abs(V[:, 1] - yc) / thick, 0, 1) * np.clip((u + 0.27) / 0.08, 0, 1) * np.clip((0.55 - u) / 0.12, 0, 1)
            k = k * k * (3 - 2 * k)                       # a soft edge, as hairs thin out
            k = k * inb * float(s.get('brow_strength', 0.85 if paint else (0.3 if sty else 0.15)))
            C = C * (1 - k[:, None]) + brow * k[:, None]
        # stubble or a beard shadow
        b = s.get('beard')
        if b and b.get('style') == 'stubble':
            jaw = self.grp(lambda n: n == 'jaw')
            under = (V[:, 1] < mouth[1] + 0.12) & (V[:, 1] > self.neckY + 0.05) & (V[:, 2] > self.headC[2] - 0.35)
            k = np.clip(jaw * 1.2, 0, 1) * under * 0.32
            bc = np.array(hexc(b.get('color', '#2b211b')))
            C = C * (1 - k[:, None]) + bc * k[:, None]
        return C

    # ------------------------------------------------------------ eyes
    def eyes(self):
        m = mh(); ev = m['eye_verts']; ef = m['eye_faces']; euv = m['eye_uv']; eft = m['eye_ftex']
        refs = m['eye_refs']               # base vertex index per eye vertex (single-reference fitting)
        P = self.V[refs].copy()
        W = self.W[refs].copy()
        # unweld by uv: one vertex per (v, vt) pair
        pairs = {}; Pv = []; UV = []; Wv = []; T = []
        for f, ft in zip(ef, eft):
            idx = []
            for v, t in zip(f, ft):
                k = (int(v), int(t))
                if k not in pairs:
                    pairs[k] = len(Pv); Pv.append(P[v]); UV.append(euv[t]); Wv.append(W[v])
                idx.append(pairs[k])
            if len(idx) == 4: T += [[idx[0], idx[1], idx[2]], [idx[0], idx[2], idx[3]]]
            else: T.append(idx[:3])
        self.parts.append(dict(name='eyes', kind='eye', color='#ffffff', rough=0.35, V=np.array(Pv), T=np.array(T), W=np.array(Wv), UV=np.array(UV), tex='eye'))

    def proxy(self, asset, color, rough=0.75, gain=1.0, name=None):
        """a MakeHuman proxy (hair, eyebrows, eyelashes) fitted to this body: each vertex is a weighted sum of
        three body vertices plus an offset scaled by the body's own size, skinned with their weights; its
        texture (alpha cards of strands) recoloured to `color`. False when the asset is not packed."""
        X = proxies()
        if asset not in X.get('names', []): return False
        g = lambda f: X[f'{asset}:{f}']
        refs, w, off, sc, sci = g('refs').astype(np.int64), g('w').astype(np.float64), g('off').astype(np.float64), g('sc'), g('sci')
        V = self.V
        s = np.array([abs(V[sci[2 * a], a] - V[sci[2 * a + 1], a]) / sc[a] if sc[a] else 1.0 for a in range(3)])
        P = (V[refs] * w[..., None]).sum(1) + off * s
        W = (self.W[refs] * w[..., None]).sum(1)
        F, FT, UVs = g('F'), g('FT'), g('UV')
        pairs = {}; Pv = []; UV = []; Wv = []; T = []
        for f, ft in zip(F, FT):
            q = []
            for v, t in zip(f, ft):
                k = (int(v), int(t))
                if k not in pairs: pairs[k] = len(Pv); Pv.append(P[v]); UV.append(UVs[t]); Wv.append(W[v])
                q.append(pairs[k])
            T.append([q[0], q[1], q[2]])
            if f[3] != f[2] and f[3] != f[0]: T.append([q[0], q[2], q[3]])
        self.parts.append(dict(name=name or asset.split('/')[0], kind='hair', color='#ffffff', rough=rough, V=np.array(Pv), T=np.array(T, np.int64),
                               W=np.array(Wv), UV=np.array(UV), png=tint_png(g('png'), color, gain), alpha=0.35, double=True))
        return True

    def fit_base(self):
        """the stylised base this head was moved onto; a figure built without one still gets a fit (with
        none of the base's form applied), so the base's hair meshes can be worn on MakeHuman's own head"""
        if self.base is None:
            if HERE not in sys.path: sys.path.insert(0, HERE)
            import face_base as fb
            if fb.ubc() is None: return None
            J = self.J; eyes = np.array([J['eye.L']['head'], J['eye.R']['head']]); d = np.linalg.norm(eyes[0] - eyes[1])
            used = np.zeros(len(self.V), bool); used[self.bodyv()] = True
            model = 'male' if float(self.spec.get('sex', 0.5)) >= 0.5 else 'female'
            self.base = fb.Base(model, self.V, eyes, used & (self.headw > 0.05), (J['oris01']['tail'][1] - eyes[:, 1].mean()) / d)
            self.base_amount = 0.0
        return self.base

    def mesh_hair(self, asset, color, o=None, kind='hair:mesh', name='hair', clear=0.03):
        """one of the base kit's sculpted hair, beard or brow meshes, made on the base's head, carried onto this
        one; smoothed (the kit's meshes are low and lean on a normal map we do not use), held just off the skin,
        coloured darker at the roots and in its grooves, and bound to the head. o: 'scale' [x, y, z] grows the
        mass about the head's centre (fuller or longer hair), 'drop' lengthens what hangs below the mouth"""
        import face_base as fb
        o = o or {}; base = self.fit_base(); U = fb.ubc()
        if base is None or f'{asset}_V' not in U:
            print(f'  (no base mesh {asset})', file=sys.stderr); return False
        X = U[f'{asset}_V'].astype(np.float64); T = U[f'{asset}_T'].astype(np.int64)
        ek = asset.replace('_brows', '_eyes')
        if asset.endswith('_brows') and ek in U:
            # the kit's brow mesh carries the base's upper lashes too (pieces at the height of its eyes): fitted
            # to its own lids, they float off ours as dark flaps over each eye, so only the brows are kept
            from scipy.sparse import coo_matrix
            from scipy.sparse.csgraph import connected_components
            ed = np.concatenate([T[:, [0, 1]], T[:, [1, 2]]])
            _, lab = connected_components(coo_matrix((np.ones(len(ed)), (ed[:, 0], ed[:, 1])), shape=(len(X),) * 2), directed=False)
            ey = float(np.asarray(U[ek])[:, 1].mean())
            keep = np.array([X[lab == c, 1].mean() > ey + 0.008 and (lab == c).sum() > 0.05 * len(X) for c in range(lab.max() + 1)])[lab]
            ri = -np.ones(len(X), np.int64); ri[keep] = np.arange(keep.sum())
            T = ri[T[keep[T].all(1)]]; X = X[keep]
        P = base.carry(X, self.base_amount)
        # one level of midpoint subdivision, then a volume-keeping smoothing: round locks, not facets
        e = np.sort(np.concatenate([T[:, [0, 1]], T[:, [1, 2]], T[:, [2, 0]]]), axis=1)
        ue, inv = np.unique(e, axis=0, return_inverse=True); inv = inv.reshape(-1)
        n0 = len(P); mid = n0 + inv; P = np.concatenate([P, (P[ue[:, 0]] + P[ue[:, 1]]) / 2]); nT = len(T)
        m01, m12, m20 = mid[:nT], mid[nT:2 * nT], mid[2 * nT:]
        T = np.concatenate([np.stack([T[:, 0], m01, m20], 1), np.stack([T[:, 1], m12, m01], 1), np.stack([T[:, 2], m20, m12], 1), np.stack([m01, m12, m20], 1)])
        E = neighbours(T, len(P)); allv = np.ones(len(P), bool)
        for _ in range(int(o.get('smooth', 4))):
            P = laplace(P, E, allv, it=1, lam=0.5); P = laplace(P, E, allv, it=1, lam=-0.53)
        C0 = self.headC
        if o.get('scale') is not None: P = C0 + (P - C0) * np.asarray(o['scale'], float)
        if o.get('thin') is not None:      # a lighter brow: narrower top to bottom about its own middle line
            for sg in (1, -1):
                sd = P[:, 0] * sg > 0; c = P[sd].mean(0); P[sd, 1] = c[1] + (P[sd, 1] - c[1]) * float(o['thin'])
        if o.get('lift_inner'):            # a friendlier brow: the inner end raised (a heroic brow dips toward the nose)
            for sg in (1, -1):
                sd = P[:, 0] * sg > 0; ax = np.abs(P[sd, 0]); t = (ax - ax.min()) / max(np.ptp(ax), 1e-6)
                P[np.where(sd)[0], 1] += float(o['lift_inner']) * (1 - t).clip(0, 1) ** 1.5
        if o.get('trim') is not None:      # cut level: what hangs below the cut is gathered up to it (a blunt end)
            ty = self.J['oris01']['tail'][1] + float(o['trim']); lo = P[:, 1] < ty
            P[lo, 1] = ty - 0.06 * (1 - np.exp(-(ty - P[lo, 1]) / 0.15))
            # what the gathering flattened into shelves (a lock's end squashed level, standing out from the
            # head as a thin pale fin) goes; the cut's own sides stay as the blunt end
            fn = np.cross(P[T[:, 1]] - P[T[:, 0]], P[T[:, 2]] - P[T[:, 0]])
            fl = np.abs(fn[:, 1]) > 0.7 * np.linalg.norm(fn, axis=1)
            T = T[~(lo[T].all(1) & fl)]; E = neighbours(T, len(P))
            if o.get('tuck'):              # the cut ends drawn in to the head and neck (no bob standing off the nape)
                w_ = np.clip((ty + 0.5 - P[:, 1]) / 0.5, 0, 1) * float(o['tuck'])
                P[:, 0] = C0[0] + (P[:, 0] - C0[0]) * (1 - 0.25 * w_); P[:, 2] = C0[2] + (P[:, 2] - C0[2]) * (1 - 0.25 * w_)
        if o.get('front') is not None:     # only the sides and back (an under-layer: no locks over the face)
            fz = C0[2] + float(o['front']); keep = ~(P[T][:, :, 2].mean(1) > fz)
            T = T[keep]
            # and no stray strip left hanging where the cut went through a lock: small pieces dropped
            from scipy.sparse import coo_matrix
            from scipy.sparse.csgraph import connected_components
            ed = np.concatenate([T[:, [0, 1]], T[:, [1, 2]]])
            _, lab = connected_components(coo_matrix((np.ones(len(ed)), (ed[:, 0], ed[:, 1])), shape=(len(P), len(P))), directed=False)
            tl = lab[T[:, 0]]; cnt = np.bincount(tl, minlength=lab.max() + 1)
            T = T[cnt[tl] >= 0.04 * len(T)]; E = neighbours(T, len(P))
            # the cut edge tucked in toward the head over a few rings, so a lock cut through ends under the
            # layer over it, not as a ragged open edge standing beside the ear
            bl = boundary_loops(T)
            if bl:
                ring = np.zeros(len(P), bool); ring[np.concatenate(bl)] = True
                pull = np.zeros(len(P)); amt = 0.1
                for _ in range(4):
                    pull[ring] = np.maximum(pull[ring], amt); amt *= 0.6
                    nxt = np.zeros(len(P), bool); nxt[E[ring[E[:, 0]], 1]] = True; ring = nxt & (pull == 0)
                dirn = C0 - P; dirn /= np.linalg.norm(dirn, axis=1, keepdims=True) + 1e-9
                P = P + pull[:, None] * dirn
        if o.get('drop'):
            my = self.J['oris01']['tail'][1]; below = np.clip((my - P[:, 1]) / 0.3, 0, None)
            P[:, 1] -= float(o['drop']) * np.minimum(below, 1) * (my - P[:, 1]).clip(0)
        # held off the skin: anything closer than `clear` (or under it) moved out along the skin's normal
        from scipy.spatial import cKDTree
        sk = np.where((self.headw + self.neckw > 0.2))[0]; sk = sk[np.isin(sk, self.bodyv())]
        dist, j = cKDTree(self.V[sk]).query(P); nrm = self.N[sk][j]
        sd = ((P - self.V[sk][j]) * nrm).sum(1)
        push = np.where(dist < 0.5, np.clip(clear - sd, 0, None), 0.0)
        pf = push.copy()
        for _ in range(6):
            s_ = np.zeros(len(P)); np.add.at(s_, E[:, 0], pf[E[:, 1]]); deg = np.bincount(E[:, 0], minlength=len(P)).clip(1)
            pf = np.maximum(push, 0.5 * pf + 0.5 * s_ / deg)
        P = P + pf[:, None] * nrm
        if o.get('flat') is not None:      # a lower relief: drawn in toward the skin it sits on (keeping the clearance)
            dist, j = cKDTree(self.V[sk]).query(P); nrm = self.N[sk][j]; sd = ((P - self.V[sk][j]) * nrm).sum(1)
            P = P - (np.clip(sd - clear, 0, None) * (1 - float(o['flat'])))[:, None] * nrm
        # colour: darker at the roots and in the grooves between locks, a touch lighter on the crests
        Nn = vnormals(P, T)
        lp = np.zeros_like(P); np.add.at(lp, E[:, 0], P[E[:, 1]]); deg = np.bincount(E[:, 0], minlength=len(P)).clip(1)
        el = np.linalg.norm(P[E[:, 0]] - P[E[:, 1]], axis=1).mean()
        cav = ((lp / deg[:, None] - P) * Nn).sum(1) / el
        dist2, j2 = cKDTree(self.V[sk]).query(P)
        root = np.clip(dist2 / float(o.get('root_depth', 0.25)), 0, 1) ** 0.7
        k = np.clip(1 - float(o.get('groove', 1.4)) * cav, 0.55, 1.12) * (0.72 + 0.28 * root)
        Cc = np.clip(np.array(hexc(color))[None] * k[:, None], 0, 1)
        Wh = np.zeros((len(P), len(self.bones)))
        if o.get('follow'):
            # brows and beards ride the face's own bones (brows lift, the jaw opens), weighted like the skin under them
            dk, jk = cKDTree(self.V[sk]).query(P, k=4); wk = 1 / (dk + 1e-4); wk /= wk.sum(1, keepdims=True)
            Wh = (self.W[sk][jk] * wk[:, :, None]).sum(1)
        else: Wh[:, self.bix['head']] = 1
        self.parts.append(dict(name=name, kind=kind, color='#ffffff', rough=0.8, V=P, T=T, W=Wh, C=Cc, N=Nn, double=True))
        self.mesh_hair_parts = getattr(self, 'mesh_hair_parts', []) + [(P, T, color, name)]
        return True

    def behind_beard(self):
        """nothing passes through a beard: a collar point or a lapel that comes out through the front of the
        mass (thin bright slivers across it) is pushed back behind the beard's surface"""
        from scipy.spatial import cKDTree
        bp = [p for p in self.parts if p['name'] == 'beard'][-1]
        Pb = np.asarray(bp['V'], float); Nb = vnormals(Pb, bp['T']); kd = cKDTree(Pb)
        for p in self.parts:
            if p['name'] in ('beard', 'hair', 'hair_under', 'brows', 'body') or p.get('kind', '').startswith('hair') or len(p['V']) == 0: continue
            V = np.asarray(p['V'], float); d, j = kd.query(V)
            sd = ((V - Pb[j]) * Nb[j]).sum(1)                  # >0 outside the beard, <0 inside it
            ins = (sd < 0.06) & (d < 0.4)
            if ins.any():
                V = V.copy(); V[ins] -= (sd[ins] + 0.08)[:, None] * Nb[j[ins]]; p['V'] = V

    def scalp_mesh(self, C):
        """under a sculpted hair mesh the scalp takes the hair's colour (a little darker), fading out past the
        mass's edge, so no skin shows through a gap and the hairline is soft"""
        hm = [h for h in getattr(self, 'mesh_hair_parts', []) if h[3] == 'hair']
        if not hm: return C
        import face_base as fb
        from scipy.spatial import cKDTree
        P, T, color, _ = hm[0]
        S = fb.surface_points(P, T, 2)
        idx = np.where(self.headw + self.neckw > 0.3)[0]
        d = cKDTree(S).query(self.V[idx])[0]
        hc = np.array(hexc(color))
        w = np.clip(1 - (d - 0.03) / 0.07, 0, 1) ** 1.5     # tight to the mass: a wide band reads as a grey halo
        if hair_is_grey(hc):
            # silver or grey hair: the skin under its edge only shades a little (tinted toward grey it reads as
            # a cold halo round the face, a wig line); under the mass itself it still darkens, so no gap shows
            w = np.clip(1 - (d - 0.015) / 0.035, 0, 1) ** 2
            C = C.copy(); C[idx] = C[idx] * (1 - 0.25 * w[:, None]); return C
        C = C.copy(); C[idx] = C[idx] * (1 - w[:, None]) + (hc * 0.8)[None] * w[:, None]
        return C

    def scalp(self, C):
        """under a hair proxy the scalp takes the hair's colour, so the gaps between strands read as hair, not skin"""
        hp = [p for p in self.parts if p['name'] == 'hair' and p.get('png') is not None]
        if not hp: return self.scalp_mesh(C)
        from PIL import Image
        from io import BytesIO
        from scipy.spatial import cKDTree
        hc = np.array(hexc((self.spec.get('hair') or {}).get('color', '#2b211b')))
        # where the hair really covers: points spread over every card (a card is a large quad, so its corners
        # alone leave its middle uncovered), kept where the card's texture is strand, not cut-out
        H = hp[0]; P, T, UV = H['V'], H['T'], H['UV']
        al = np.asarray(Image.open(BytesIO(bytes(H['png']))).convert('RGBA'))[..., 3]
        hgt, wid = al.shape
        b = np.array([[1, 0, 0], [0, 1, 0], [0, 0, 1], [1/3, 1/3, 1/3], [2/3, 1/6, 1/6], [1/6, 2/3, 1/6], [1/6, 1/6, 2/3],
                      [.5, .5, 0], [0, .5, .5], [.5, 0, .5]])
        S = np.einsum('kj,tjc->tkc', b, P[T]).reshape(-1, 3)
        U = np.einsum('kj,tjc->tkc', b, UV[T]).reshape(-1, 2)
        px = np.clip((U[:, 0] % 1) * (wid - 1), 0, wid - 1).astype(int); py = np.clip((1 - U[:, 1] % 1) * (hgt - 1), 0, hgt - 1).astype(int)
        S = S[al[py, px] > 90]
        idx = np.where(self.headw + self.neckw > 0.3)[0]
        d = cKDTree(S).query(self.V[idx])[0]
        # what lies under the cards, fading out past the hairline (so the line between hair and forehead is
        # soft, as fine hairs thin out). Hair darker than the skin tints the scalp toward the hair; grey or fair
        # hair only shades it a little, so a light head of hair never turns the temples ashen. The fade is wide
        # and eased (about 2 cm): on the face's coarse mesh a narrow one is a single row of vertices, a cut line.
        lum = lambda c: float(np.dot(np.asarray(c, float), [0.2126, 0.7152, 0.0722]))
        sk = C[idx]
        if lum(hc) < lum(sk.mean(0)):
            k = np.clip(1 - (d - 0.06) / 0.2, 0, 1) ** 1.6 * 0.8; tgt = 0.35 * sk + 0.65 * hc * 0.85
        else:
            k = np.clip(1 - (d - 0.05) / 0.14, 0, 1) ** 1.6 * 0.5; tgt = sk * 0.8
        C = C.copy(); C[idx] = sk * (1 - k[:, None]) + tgt * k[:, None]
        return C

    def paint_face(self, M):
        """the stylised look's brows painted into the skin map M (a linear multiplier of the vertex colours, texel
        rows top down): a clean stroke over each eye with a full rounded inner end, the arch's peak two thirds
        out and the tail thinning to a point past the eye's outer corner, its edge feathered over a few texels.
        Painted at the map's resolution, not the mesh's, so its edge is smooth; a brow modelled as a raised
        strip reads as a piece stuck on, a painted one as part of the face"""
        s = self.spec; J = self.J; V = self.V
        H, W = M.shape[:2]
        skin = lin(hexc(s.get('skin', '#c69076')))
        brow = lin(hexc(s.get('brows', (s.get('hair') or {}).get('color', '#3a2a20'))))
        ratio = np.clip(brow / np.maximum(skin, 1e-3), 0.05, 1.5)
        strength = float(s.get('brow_strength', 0.88)); kth = float(s.get('brow_thickness', 1.0))
        Tb = self.T[self.body_keep]; U = self.Tuv[self.body_keep]
        def mask(P, sd):
            e = J['eye.' + sd]['head']; sg = 1 if sd == 'L' else -1
            u = (P[:, 0] - e[0]) * sg                                      # out from the nose
            tt = np.clip((u + 0.18) / 0.72, 0, 1)
            # low over the eye (a brow set high reads as surprise, a wide bare lid as a doll's), the arch two thirds
            # out, the tail dropping past the eye's corner
            yc = e[1] + float(s.get('brow_height', 0.215)) + 0.04 * np.sin(np.clip(tt / 0.62, 0, 1) * math.pi / 2) - 0.09 * np.clip((tt - 0.62) / 0.38, 0, 1) ** 1.4
            # half its height: fullest a quarter of the way out, thinning steadily to a point at the tail (an even
            # band reads as a strip of tape)
            half = kth * 0.064 * (0.8 + 0.2 * np.sin(np.clip(tt / 0.25, 0, 1) * math.pi / 2)) * (1 - 0.92 * tt ** 1.2) + 0.003
            dy = np.abs(P[:, 1] - yc) / half
            # the inner end rounded: an ellipse closing the stroke, not a square cut
            u0 = -0.18; r = kth * 0.04
            din = np.hypot((u - u0 - r) / r, (P[:, 1] - yc) / half)
            k = np.where(u < u0 + r, np.clip((1 - din) / 0.45, 0, 1), np.clip((1 - dy) / 0.45, 0, 1))
            # the tail fades to nothing rather than stopping, and the inner end is lighter (its hairs stand up and
            # are sparser): a brow drawn at one weight end to end reads as marker
            k = k * np.clip((0.54 - u) / 0.16, 0, 1) * (0.6 + 0.4 * np.clip((u - u0) / 0.14, 0, 1)) * (P[:, 2] > e[2] - 0.4)
            # hair strokes: fine lines slanting up and out from the inner end, flatter along the tail; they
            # break the edge up and keep the stroke from reading as a marker line
            ang = 1.1 - 0.8 * tt
            ph = (u * np.sin(ang) - (P[:, 1] - yc) * np.cos(ang)) / 0.011
            jit = np.sin(u * 53.0 + 1.3) * np.sin(P[:, 1] * 71.0) + 0.6 * np.sin(u * 131.0 - P[:, 1] * 97.0)
            hs = 0.5 + 0.5 * np.sin(2 * math.pi * ph + 2.4 * jit)
            k = k * (0.93 + 0.07 * hs) * np.clip(0.7 + 0.3 * hs + 2.5 * (1 - dy), 0, 1)
            k = k * k * (3 - 2 * k)
            return k
        # the hairline: the skin just outside the hair's edge shaded toward the hair over about a centimetre, its
        # edge broken by the tips of fine hairs, so the hair grows out of the scalp rather than sitting on it as a
        # cap with a ruled edge. Dark hair tints the skin toward its colour; fair or grey hair only shades it a
        # little (a light head of hair never turns the temples ashen)
        hf = getattr(self, 'hair_field', None)
        if hf is not None:
            fv, hcol = hf; hcl = lin(hexc(hcol))
            lum = lambda c: float(np.dot(np.asarray(c, float), [0.2126, 0.7152, 0.0722]))
            dark = lum(hcl) < lum(skin) and not hair_is_grey(hexc(hcol))
            hratio = np.clip(0.3 + 0.7 * hcl / np.maximum(skin, 1e-3), 0.05, 1.5) if dark else np.full(3, 0.85)
            hstr = float((s.get('hair') or {}).get('hairline_paint', 0.7 if dark else 0.45))
        KH = np.zeros((H, W))
        # the triangles near either brow, and those along the hairline
        C3 = self.V[Tb].mean(1)
        near = np.zeros(len(Tb), bool)
        for sd in ('L', 'R'):
            e = J['eye.' + sd]['head']
            near |= (np.abs(C3[:, 0] - e[0]) < 0.6) & (np.abs(C3[:, 1] - e[1] - 0.25) < 0.2) & (C3[:, 2] > e[2] - 0.45)
        brow_tri = near.copy()
        if hf is not None:
            near |= (fv[Tb].max(1) > -0.3) & (fv[Tb].min(1) < 0.3) & (self.headw[Tb].mean(1) > 0.3)
        K = np.zeros((H, W))
        for t in np.nonzero(near)[0]:
            uv = U[t]; px = uv[:, 0] * W; py = (1 - uv[:, 1]) * H
            x0, x1 = int(max(0, np.floor(px.min()))), int(min(W - 1, np.ceil(px.max())))
            y0, y1 = int(max(0, np.floor(py.min()))), int(min(H - 1, np.ceil(py.max())))
            if x1 < x0 or y1 < y0: continue
            gx, gy = np.meshgrid(np.arange(x0, x1 + 1) + 0.5, np.arange(y0, y1 + 1) + 0.5)
            A = np.array([[px[1] - px[0], px[2] - px[0]], [py[1] - py[0], py[2] - py[0]]])
            if abs(np.linalg.det(A)) < 1e-9: continue
            bb = np.linalg.solve(A, np.stack([gx.ravel() - px[0], gy.ravel() - py[0]]))
            b1, b2 = bb; b0 = 1 - b1 - b2
            ins = (b0 > -0.02) & (b1 > -0.02) & (b2 > -0.02)
            if not ins.any(): continue
            P = self.V[Tb[t]]; Q = b0[ins, None] * P[0] + b1[ins, None] * P[1] + b2[ins, None] * P[2]
            yy = gy.ravel()[ins].astype(int); xx = gx.ravel()[ins].astype(int)
            if brow_tri[t]:
                k = np.maximum(mask(Q, 'L'), mask(Q, 'R'))
                K[yy, xx] = np.maximum(K[yy, xx], k)
            if hf is not None:
                fq = b0[ins] * fv[Tb[t][0]] + b1[ins] * fv[Tb[t][1]] + b2[ins] * fv[Tb[t][2]]
                # fine hair tips: the edge pushed in and out a few millimetres along the line
                q = Q - self.headC
                az = np.arctan2(q[:, 0], q[:, 2])
                br = 0.5 + 0.5 * np.sin(az * 9.0 + 1.5 * np.sin(az * 4.0))
                kh = np.clip((fq + 0.2 + 0.04 * br) / 0.22, 0, 1); kh = kh * kh * (3 - 2 * kh)
                KH[yy, xx] = np.maximum(KH[yy, xx], kh)
        K = K * strength
        out = M * (1 - K[..., None]) + M * ratio * K[..., None]
        if hf is not None:
            KH = KH * hstr
            out = out * (1 - KH[..., None]) + out * hratio * KH[..., None]
        return out

    def skin_detail(self):
        """the fine detail of one of MakeHuman's CC0 skin textures (pores, the creases of the lids and lips, the
        mottling of real skin) as a map to multiply the painted skin colours by: the texture over its own
        blurred self, so its own tone and hue drop out. Stored /1.6 (a texture holds 0..1), the material's
        factor puts it back. None when the textures are not packed or spec 'skin_detail' is 0."""
        s = self.spec; X = proxies()
        amt = float(s.get('skin_detail', 1.0))
        if amt <= 0: return None
        race = s.get('race') or {}
        dark = race.get('african', 0) > 0.5
        age = float(s.get('age', 30)); sex = float(s.get('sex', 0.5))
        name = s.get('skin_map') or f"skin/{'young' if age < 38 else 'middleage' if age < 56 else 'old'}_{'darkskinned' if dark else 'lightskinned'}_{'male' if sex > 0.5 else 'female'}"
        if f'{name}:png' not in X:
            name = name.replace('middleage_', 'young_')
            if f'{name}:png' not in X: return None
        from PIL import Image, ImageFilter
        from io import BytesIO
        im = Image.open(BytesIO(bytes(X[f'{name}:png']))).convert('RGB')
        a = lin(np.asarray(im).astype(np.float64) / 255.0)
        if s.get('look') == 'stylised':
            # the stylised look's skin: the real skin's pigment (the warmth of the nose, cheeks, ears and lips, the
            # mottling across a face) with its pores and fine creases blurred away. A flat even colour on a face
            # reads as a mannequin, real pores on a smooth sculpt as a mask; a blurred real albedo on a mid-stylised
            # shape is what viewers rate most appealing and least eerie (Zell et al. 2015)
            w = im.width
            sm = lin(np.asarray(im.filter(ImageFilter.GaussianBlur(w * 0.006))).astype(np.float64) / 255.0)
            big = lin(np.asarray(im.filter(ImageFilter.GaussianBlur(w * 0.05))).astype(np.float64) / 255.0)
            d = (sm + 0.01) / (big + 0.01)                        # hue and tone variation about the local mean
            d = 1 + (np.clip(d, 0.78, 1.22) - 1) * float(s.get('skin_pigment', 0.55))
            if self.Tuv is not None and getattr(self, 'brow_tex', False):
                big2 = [np.asarray(Image.fromarray(d[..., c].astype(np.float32), 'F').resize((2 * w, 2 * im.height), Image.BILINEAR)) for c in range(3)]
                d = self.paint_face(np.stack(big2, 2).astype(np.float64))
            out = np.clip(d / 1.6, 0, 1) ** (1 / 2.2)
            img = Image.fromarray((out * 255).astype(np.uint8), 'RGB')
            b = BytesIO(); img.save(b, 'PNG', optimize=True); return b.getvalue()
        bl = lin(np.asarray(im.filter(ImageFilter.GaussianBlur(10))).astype(np.float64) / 255.0)
        L = lambda x: x @ np.array([0.3, 0.59, 0.11])
        d = (L(a) + 0.01) / (L(bl) + 0.01)                        # brightness detail only: the hue stays the spec's
        d = 1 + (np.clip(d, 0.5, 1.5) - 1) * amt
        out = np.clip(d / 1.6, 0, 1) ** (1 / 2.2)
        img = Image.fromarray((np.repeat(out[..., None], 3, 2) * 255).astype(np.uint8), 'RGB')
        b = BytesIO(); img.save(b, 'PNG', optimize=True); return b.getvalue()

    def mouth_inside(self):
        """the inside of the mouth, for any face whose lips part: MakeHuman's teeth and tongue helpers (they follow
        the jaw), a dark cavity behind them and the inner faces of the lips darkened. Without them an open mouth shows
        the skin's own inner surface, a flat skin-coloured plate between the lips"""
        J = self.J
        if 'oris01' not in J: return
        mo = np.asarray(J['oris01']['head'])
        for g, col, kind, rough in (('helper-upper-teeth', '#e8e2d6', 'teeth', 0.55), ('helper-lower-teeth', '#e2dbcf', 'teeth', 0.55),
                                    ('helper-tongue', '#9c4e4a', 'mouth', 0.7)):
            fs = [f for f, gg in zip(self.F, self.groups) if gg == g]
            if not fs: continue
            T = tri_faces(fs); used = np.unique(T); rm = -np.ones(len(self.V), np.int64); rm[used] = np.arange(len(used))
            self.parts.append(dict(name=g.replace('helper-', ''), kind=kind, color=col, rough=rough, V=self.V[used], T=rm[T], W=self.W[used]))
        # the cavity: a dark closed shell inside the arch of the teeth, each of its points carried as the nearest
        # tooth is (the upper half with the head, the lower with the jaw), so it opens with the mouth
        tv = np.concatenate([np.unique(tri_faces([f for f, gg in zip(self.F, self.groups) if gg == g]))
                             for g in ('helper-upper-teeth', 'helper-lower-teeth') if g in self.groups])
        if not len(tv): return
        Pt = self.V[tv]; lo, hi = Pt.min(0), Pt.max(0)
        c = (lo + hi) / 2; r = (hi - lo) / 2 * np.array([0.92, 1.0, 0.88])
        u, v = np.meshgrid(np.linspace(0, np.pi, 13), np.linspace(0, 2 * np.pi, 25), indexing='ij')
        P = np.stack([np.sin(u) * np.cos(v), np.cos(u), np.sin(u) * np.sin(v)], -1).reshape(-1, 3) * r + c
        nu, nv = u.shape; T = []
        for i in range(nu - 1):
            for j in range(nv - 1):
                a = i * nv + j; T += [[a, a + nv, a + 1], [a + 1, a + nv, a + nv + 1]]
        from scipy.spatial import cKDTree
        _, j = cKDTree(Pt).query(P); near = tv
        self.parts.append(dict(name='mouth', kind='mouth', color='#3b1a18', rough=0.9, V=P, T=np.array(T), W=self.W[near][j], double=True))

    def lashes(self, color):
        if self.spec.get('look') == 'stylised':
            # the painted line alone tucks into the lid's margin and the eye reads bare (dead): the solid strip
            # rides on it, so the line shows at phone size (lash_geo false: the painted line only)
            if not self.spec.get('lash_geo', True): return
            return self.lash_line('#2a1d18')
        if self.proxy('eyelashes/' + self.spec.get('lash_style', 'eyelashes01'), color, rough=0.9, name='lashes'): return
        m = mh(); out_v = []; out_t = []; out_w = []
        for g in ('helper-l-eyelashes-1', 'helper-l-eyelashes-2', 'helper-r-eyelashes-1', 'helper-r-eyelashes-2'):
            fs = [f for f, gg in zip(self.F, self.groups) if gg == g]
            T = tri_faces(fs); used = np.unique(T); rm = -np.ones(len(self.V), np.int64); rm[used] = np.arange(len(used))
            k = sum(len(v) for v in out_v)
            out_v.append(self.V[used]); out_t.append(rm[T] + k); out_w.append(self.W[used])
        self.parts.append(dict(name='lashes', kind='hair', color=color, rough=0.9, V=np.concatenate(out_v), T=np.concatenate(out_t), W=np.concatenate(out_w), double=True))

    def lash_line(self, color):
        """the stylised eye's upper lashes as one solid shape: MakeHuman's upper-lash helper (a strip along the
        lid's edge) kept whole and dark, no cards of single hairs; the lower lashes left out, as animated films do"""
        m = mh(); out_v = []; out_t = []; out_w = []
        for g in ('helper-l-eyelashes-2', 'helper-r-eyelashes-2'):
            fs = [f for f, gg in zip(self.F, self.groups) if gg == g]
            if not fs: continue
            T = tri_faces(fs); used = np.unique(T); rm = -np.ones(len(self.V), np.int64); rm[used] = np.arange(len(used))
            k = sum(len(v) for v in out_v)
            out_v.append(self.V[used]); out_t.append(rm[T] + k); out_w.append(self.W[used])
        if out_v:
            Pl = np.concatenate(out_v)
            # held close to the lid: a lash strip standing out past the eye's corner reads as winged eyeliner
            from scipy.spatial import cKDTree
            bv = self.bodyv(); lid = bv[self.headw[bv] > 0.5]
            d, _ = cKDTree(self.V[lid]).query(Pl); root = d <= np.percentile(d, 40)     # the row along the lid
            # (on a face base the lids are reshaped under a strip fitted to MakeHuman's: drawn in further, so it
            # lies as a line along the lid and not as a flap with a second strip showing above it)
            fb = bool(self.spec.get('face_base'))
            _, j = cKDTree(Pl[root]).query(Pl); Pl = Pl + float(self.spec.get('lash_pull', 0.4)) * (Pl[root][j] - Pl)
            # and drawn in at the corners, so the line ends inside the eye's opening and not as a flick past it
            # (a man's further in: any line past the corner on a man reads as eyeliner)
            for sd in ('L', 'R'):
                e = np.asarray(self.J['eye.' + sd]['head']); on = np.sign(Pl[:, 0]) == np.sign(e[0])
                Pl[on, 0] = e[0] + (Pl[on, 0] - e[0]) * float(self.spec.get('lash_span', 0.93 if float(self.spec.get('sex', 0.5)) < 0.5 else 0.86))
            self.parts.append(dict(name='lashes', kind='hair', color=color, rough=0.9, V=Pl, T=np.concatenate(out_t), W=np.concatenate(out_w), double=True))

    def build(self):
        s = self.spec
        self.eyes()
        self.mouth_inside()
        self.lashes('#2a1d18')
        for g in s.get('outfit', []):
            t = g['type']
            if t in ('tshirt', 'shirt', 'sweater', 'hoodie', 'polo', 'blouse', 'top'):
                d = {'tshirt': dict(sleeve=0.38, hem=-0.2, neck='crew', fit=0.06, sleeve_ease=0.18), 'polo': dict(sleeve=0.36, hem=-0.25, neck='collar', fit=0.06),
                     'shirt': dict(sleeve=0.93, hem=-0.35, neck='collar', fit=0.07, sleeve_ease=0.1), 'blouse': dict(sleeve=0.9, hem=-0.1, neck='v', fit=0.05),
                     'sweater': dict(sleeve=0.92, hem=-0.25, neck='crew', fit=0.1, kind='cloth:knit', sleeve_ease=0.04, hang=0.7), 'hoodie': dict(sleeve=0.92, hem=-0.4, neck='hood', fit=0.12, kind='cloth:knit'),
                     'top': {}}[t]
                d.update(g); self.top(d)
            elif t in ('jacket', 'coat', 'frockcoat'):
                # a tailored coat's sleeve ends open over the shirt's cuff, not gathered round the wrist
                d = dict(sleeve=0.99, hem=-0.6 if t == 'jacket' else -3.2, neck='v', fit=0.24, kind='cloth:wool', loose=0.8, hang=1.0, sleeve_ease=0.2, cuff=0)
                # a frock coat is cut close to the body down to its waist seam, the skirts flaring from there
                if t == 'frockcoat': d.update(hem=-0.5, lapels=0.75, skirt=0.5, fit=0.13, sleeve_ease=0.08, loose=0.15, hang=0.45)
                d.update(g); d['name'] = t; self.top(d)
                # a frock coat's skirts: below the waist the coat hangs as a cone to the knee over the legs
                if d.get('skirt'):
                    self.skirt({'color': d['color'], 'kind': d['kind'], 'ring': False, 'top': d['hem'] + 0.25, 'length': d['skirt'],
                                'flare': float(d.get('skirt_flare', 0.2)), 'ease': float(d.get('skirt_ease', 0.12)), 'clear': 0.12, 'open': float(d.get('open', 0.25)), 'name': 'coatskirt', 'over': t})
                if d.get('buttons', 4 if t == 'frockcoat' else 0): self.buttons(t, int(d.get('buttons', 4)), d.get('button_color'))
            elif t in ('trousers', 'jeans', 'chinos', 'shorts'):
                d = {'trousers': dict(kind='cloth:wool'), 'chinos': dict(kind='cloth:cotton'), 'jeans': dict(kind='cloth:denim'), 'shorts': dict(length=0.42, kind='cloth:cotton')}[t]
                d.update(g); self.bottoms(d)
            elif t == 'skirt': self.skirt(g)
            elif t in ('shoes', 'sneakers', 'boots'):
                d = dict(style={'boots': 'boot', 'sneakers': 'sneaker', 'shoes': 'shoe'}[t]); d.update(g); self.shoes(d)
        self.under_coat()
        if s.get('hair'):
            h = s['hair']
            if h.get('mesh'):
                self.mesh_hair('Hair_' + h['mesh'], h.get('color', '#2b211b'), h)
                if h.get('under'):        # a second mass under the first: fullness over the ears and at the nape
                    u = dict(h['under']); self.mesh_hair('Hair_' + u.pop('mesh', 'Long'), u.pop('color', h.get('color', '#2b211b')), u, name='hair_under')
            else: self.hair(s['hair'])
        b = s.get('beard') or {}
        if b.get('mesh'): self.mesh_hair('Hair_' + b['mesh'], b.get('color', '#2b211b'), dict({'follow': True}, **b), kind='hair:mesh', name='beard', clear=0.02)
        elif b.get('style') in ('short', 'full'): self.beard(s['beard'])
        if any(p['name'] == 'beard' for p in self.parts): self.behind_beard()
        if s.get('brow_mesh'):
            bm = s['brow_mesh']; bm = {'model': bm} if isinstance(bm, str) else bm
            self.mesh_hair(bm.get('model', 'male') + '_brows', s.get('brows', '#3a2a20'), dict({'thin': 0.66 if bm.get('model', 'male') == 'male' else 0.6, 'flat': 0.55, 'lift_inner': 0.05 if bm.get('model', 'male') == 'male' else 0.035, 'follow': True}, **bm, smooth=bm.get('smooth', 2), groove=0.6, root_depth=0.08),
                           kind='hair:brow', name='brows', clear=0.012)
        bc = s.get('brows', (s.get('hair') or {}).get('color', '#3a2a20'))
        # the stylised look paints its brows into the skin map (paint_face) where the skin maps and the UV map
        # are there; without them it models them (brows_sculpt)
        self.brow_tex = (s.get('look') == 'stylised' and s.get('brow_paint', True) and self.Tuv is not None
                         and float(s.get('skin_detail', 1.0)) > 0 and any(k.startswith('skin/') for k in proxies()))
        if s.get('brow_mesh'): self.brow_tex = False
        elif self.brow_tex: pass
        elif s.get('look') == 'stylised' and not s.get('brow_paint', False): self.brows_sculpt(bc)
        elif not self.proxy('eyebrows/' + s.get('brow_style', 'eyebrow001'), bc, rough=0.85, name='brows') and s.get('brow_geo', True): self.brows()
        # the body last: what is left of it after the clothes took their regions
        Tb = self.T[self.body_keep]
        Cs = self.scalp(self.skin_colors())
        detail = self.skin_detail()
        if detail is not None and self.Tuv is not None:
            # one vertex per (body vertex, uv) pair: the UV map's seams split the mesh
            Ub = self.Tuv[self.body_keep].reshape(-1, 2); vb = Tb.reshape(-1)
            key = np.stack([vb, np.round(Ub[:, 0] * 2e5), np.round(Ub[:, 1] * 2e5)], 1).astype(np.int64)
            uk, first, inv = np.unique(key, axis=0, return_index=True, return_inverse=True)
            vi = vb[first]
            self.parts.insert(0, dict(name='body', kind='skin:smooth' if s.get('look') == 'stylised' else 'skin', color='#ffffff', rough=0.6, V=self.V[vi], T=inv.reshape(-1, 3), W=self.W[vi], C=Cs[vi],
                                      UV=Ub[first], png=detail, factor=1.6))
        else:
            used = np.unique(Tb); rm = -np.ones(len(self.V), np.int64); rm[used] = np.arange(len(used))
            self.parts.insert(0, dict(name='body', kind='skin:smooth' if s.get('look') == 'stylised' else 'skin', color='#ffffff', rough=0.6, V=self.V[used], T=rm[Tb], W=self.W[used], C=Cs[used]))
        return self

def eye_texture(color, stylised=False):
    """MakeHuman's eye texture with the iris repainted in `color` (a name or #hex): radial fibres, a dark
    limbal ring, a lighter collarette, a round pupil; the sclera's veins faded. PNG bytes, 512 px"""
    from PIL import Image
    from io import BytesIO
    names = {'brown': '#4a3222', 'dark': '#2e1d14', 'hazel': '#4c3b23', 'blue': '#5f7f9e', 'green': '#5d7652', 'grey': '#7c8890', 'amber': '#8a5a2a'}
    c = np.array(lin(hexc(names.get(color, color))))
    im = Image.open(BytesIO(mh()['eye_png'].tobytes())).convert('RGB').resize((512, 512), Image.LANCZOS)
    a = np.asarray(im).astype(np.float64) / 255.0
    Y, X = np.mgrid[:512, :512] / 2.0
    al = lin(a)
    # the sclera: veins and the pink corners faded toward a soft off-white
    sat = al.max(2) - al.min(2)
    white = np.array(lin(hexc('#ece6df')))
    al = al * 0.35 + white * 0.65 * (al.mean(2, keepdims=True) / white.mean())
    if stylised:
        # an animated feature's eye: a clean white, a large iris (a third wider than a real one, which is what
        # makes the eyes read at a distance and gives the face its warmth), a big soft pupil, the iris lit
        # from below (the light crossing the eye) and shaded under the upper lid, a crisp dark rim; fibres
        # faint. No veins, no wet detail: the one highlight comes from the material
        al = np.broadcast_to(np.array(lin(hexc('#efebe6'))), al.shape).copy()
        for cx, cy in ((182.5, 74.7), (76.5, 179.8)):
            dx, dy = X - cx, Y - cy; r = np.hypot(dx, dy); ang = np.arctan2(dy, dx)
            R = 41.0; rp = 14.0          # the iris filling most of the opening: white showing round it reads as a stare
            t = np.clip((r - rp) / (R - rp), 0, 1)
            fib = 0.5 + 0.5 * np.sin(ang * 31 + 1.3 * np.sin(ang * 7))
            # "below" on the eyeball's texture: the iris centre's v runs toward the lower lid along -y here,
            # so the lift is taken across the iris radially and evened out by the ring term
            ring = np.exp(-((r - (rp + 0.55 * (R - rp))) / (0.35 * (R - rp))) ** 2)
            iris = c[None, None, :] * (0.75 + 0.6 * ring[..., None] + 0.12 * fib[..., None]) * (1.05 - 0.25 * t[..., None])
            limb = np.clip((r - (R - 5.5)) / 5.5, 0, 1)[..., None]
            iris = iris * (1 - 0.8 * limb)
            aa = np.clip(R + 0.8 - r, 0, 1)[..., None]
            al = al * (1 - aa) + iris * aa
            pp = np.clip(rp + 1.2 - r, 0, 1)[..., None]
            al = al * (1 - pp) + 0.006 * pp
            # the catchlight: the window of light every animated eye carries, up and to one side of the pupil,
            # with a small second one below; painted, so it is there in every light (an eye without it reads dead)
            for ox, oy, rr, a_ in ((-0.3, 0.32, 0.13, 0.8), (0.3, -0.38, 0.05, 0.3)):
                d = np.hypot(X - (cx + ox * R), Y - (cy + oy * R))
                k = (np.clip((rr * R + 1.0 - d) / 2.0, 0, 1) * a_)[..., None]
                al = al * (1 - k) + np.array(lin(hexc('#fbf8f2'))) * k
        srgb = np.where(al <= 0.0031308, al * 12.92, 1.055 * np.clip(al, 0, None) ** (1 / 2.4) - 0.055)
        out = Image.fromarray((np.clip(srgb, 0, 1) * 255).astype(np.uint8))
        b = BytesIO(); out.save(b, 'PNG', optimize=True); return b.getvalue()
    for cx, cy in ((182.5, 74.7), (76.5, 179.8)):
        dx, dy = X - cx, Y - cy; r = np.hypot(dx, dy); ang = np.arctan2(dy, dx)
        R = 29.5; rp = 9.5
        rng = np.random.RandomState(7)
        fib = np.zeros_like(r)
        for k, w_ in ((24, 0.5), (57, 0.3), (131, 0.2)):
            ph = rng.uniform(0, 6.28, 3)
            fib += w_ * (0.5 + 0.5 * np.sin(ang * k + ph[0] + 0.8 * np.sin(ang * 5 + ph[1])))
        t = np.clip((r - rp) / (R - rp), 0, 1)
        iris = c[None, None, :] * (0.55 + 0.75 * fib[..., None]) * (1.15 - 0.35 * t[..., None])
        coll = np.exp(-((r - (rp + 5)) / 2.5) ** 2)[..., None]
        iris = iris * (1 + 0.45 * coll)
        limb = np.clip((r - (R - 4.5)) / 4.5, 0, 1)[..., None]
        iris = iris * (1 - 0.75 * limb)
        aa = np.clip(R + 0.8 - r, 0, 1)[..., None]
        al = al * (1 - aa) + iris * aa
        pp = np.clip(rp + 0.8 - r, 0, 1)[..., None]
        al = al * (1 - pp) + 0.004 * pp
    srgb = np.where(al <= 0.0031308, al * 12.92, 1.055 * np.clip(al, 0, None) ** (1 / 2.4) - 0.055)
    out = Image.fromarray((np.clip(srgb, 0, 1) * 255).astype(np.uint8))
    b = BytesIO(); out.save(b, 'PNG', optimize=True); return b.getvalue()

# ---------------------------------------------------------------- glb writer

def write_glb(fig, path, scale=0.1):
    bones = fig.bones; nb = len(bones)
    bin_ = bytearray(); views = []; accs = []
    def add(arr, target=None, comp=None, typ=None, minmax=False):
        nonlocal bin_
        arr = np.ascontiguousarray(arr)
        while len(bin_) % 4: bin_ += b'\0'
        off = len(bin_); bin_ += arr.tobytes()
        v = {'buffer': 0, 'byteOffset': off, 'byteLength': arr.nbytes}
        if target: v['target'] = target
        views.append(v)
        a = {'bufferView': len(views) - 1, 'componentType': comp, 'count': int(arr.shape[0]), 'type': typ}
        if minmax: a['min'] = arr.min(0).tolist(); a['max'] = arr.max(0).tolist()
        accs.append(a); return len(accs) - 1
    nodes = []; mats = []; prims = []; images = []; textures = []
    # skeleton nodes, rest rotation identity; translation = head - parent head
    heads = {b['name']: np.asarray(b['head']) * scale for b in bones}
    idx = {b['name']: i for i, b in enumerate(bones)}
    for b in bones:
        par = b['parent']; t = heads[b['name']] - (heads[par] if par else 0)
        nodes.append({'name': b['name'], 'translation': [float(x) for x in t], 'extras': {'tail': [float(x) for x in np.asarray(b['tail']) * scale]}})
    for b in bones:
        if b['parent']:
            p = nodes[idx[b['parent']]]; p.setdefault('children', []).append(idx[b['name']])
    roots = [idx[b['name']] for b in bones if not b['parent']]
    ibm = np.zeros((nb, 4, 4), np.float32)
    for i, b in enumerate(bones):
        m = np.eye(4, dtype=np.float32); m[:3, 3] = -heads[b['name']]
        ibm[i] = m.T            # column-major
    ibm_acc = add(ibm.reshape(nb, 16), None, 5126, 'MAT4')
    pngs = []
    def texture(png):
        pngs.append(png); return len(pngs) - 1
    for part in fig.parts:
        P = (part['V'] * scale).astype(np.float32); T = part['T'].astype(np.uint32)
        if len(T) == 0: continue
        Nn = (part['N'] if part.get('N') is not None else vnormals(P.astype(np.float64), T.astype(np.int64))).astype(np.float32)
        W = part['W']
        top = np.argsort(-W, axis=1)[:, :4]
        tw = np.take_along_axis(W, top, 1).astype(np.float32); s = tw.sum(1, keepdims=True); s[s == 0] = 1; tw /= s
        attrs = {'POSITION': add(P, 34962, 5126, 'VEC3', True), 'NORMAL': add(Nn, 34962, 5126, 'VEC3'),
                 'JOINTS_0': add(top.astype(np.uint16), 34962, 5123, 'VEC4'), 'WEIGHTS_0': add(tw, 34962, 5126, 'VEC4')}
        if part.get('C') is not None: attrs['COLOR_0'] = add(lin(part['C']).astype(np.float32), 34962, 5126, 'VEC3')
        if part.get('UV') is not None:
            uv = np.asarray(part['UV'], np.float32).copy(); uv[:, 1] = 1 - uv[:, 1]; attrs['TEXCOORD_0'] = add(uv, 34962, 5126, 'VEC2')
        bcf = [float(x) * float(part.get('factor', 1.0)) for x in lin(hexc(part['color']))] + [1.0]
        mat = {'name': f"{part['name']}|{part['kind']}", 'pbrMetallicRoughness': {'baseColorFactor': bcf, 'metallicFactor': 0.0, 'roughnessFactor': float(part['rough'])}}
        if part.get('double'): mat['doubleSided'] = True
        if part.get('tex') == 'eye':
            mat['pbrMetallicRoughness']['baseColorTexture'] = {'index': texture(eye_texture(fig.spec.get('eyes', 'brown'), fig.spec.get('look') == 'stylised'))}
        if part.get('png') is not None:
            mat['pbrMetallicRoughness']['baseColorTexture'] = {'index': texture(part['png'])}
            if part.get('alpha'): mat['alphaMode'] = 'MASK'; mat['alphaCutoff'] = float(part['alpha'])
        mats.append(mat)
        prims.append({'attributes': attrs, 'indices': add(T.reshape(-1), 34963, 5125, 'SCALAR'), 'material': len(mats) - 1})
    for i, png in enumerate(pngs):
        while len(bin_) % 4: bin_ += b'\0'
        off = len(bin_); bin_ += png; views.append({'buffer': 0, 'byteOffset': off, 'byteLength': len(png)})
        images.append({'bufferView': len(views) - 1, 'mimeType': 'image/png'}); textures.append({'source': i})
    mesh_node = len(nodes)
    nodes.append({'name': 'person', 'mesh': 0, 'skin': 0})
    gl = {'asset': {'version': '2.0', 'generator': 'lockstep build_human (MakeHuman CC0 base mesh)'},
          'scene': 0, 'scenes': [{'nodes': roots + [mesh_node]}], 'nodes': nodes,
          'meshes': [{'name': 'person', 'primitives': prims}], 'materials': mats,
          'skins': [{'joints': list(range(nb)), 'inverseBindMatrices': ibm_acc, 'skeleton': roots[0]}],
          'accessors': accs, 'bufferViews': views, 'buffers': [{'byteLength': len(bin_)}]}
    if images: gl['images'] = images; gl['textures'] = textures; gl['samplers'] = [{}]
    js = json.dumps(gl, separators=(',', ':')).encode()
    while len(js) % 4: js += b' '
    while len(bin_) % 4: bin_ += b'\0'
    with open(path, 'wb') as f:
        f.write(struct.pack('<III', 0x46546C67, 2, 12 + 8 + len(js) + 8 + len(bin_)))
        f.write(struct.pack('<II', len(js), 0x4E4F534A)); f.write(js)
        f.write(struct.pack('<II', len(bin_), 0x004E4942)); f.write(bin_)

def main():
    if len(sys.argv) < 3: sys.exit(__doc__)
    spec = json.load(open(sys.argv[1]))
    fig = Figure(spec).build()
    write_glb(fig, sys.argv[2])
    n = sum(len(p['T']) for p in fig.parts)
    print(f'{sys.argv[2]}: {len(fig.parts)} parts, {n} triangles, {len(fig.bones)} bones')

if __name__ == '__main__':
    main()
