"""Stylised face bases: a MakeHuman head moved onto one of Quaternius's Universal Base Characters heads
(CC0, packed into ubc.npz by prepare_ubc.py), and the kit's sculpted hair, beard and brow meshes fitted to it.

MakeHuman gives the rig, the eyes, the mouth, the expressions and the clothes; its face, though, is a real
face smoothed, and a smoothed real face reads as uncanny. A stylised base is drawn the other way round: a few
broad planes (brow, cheekbone, jaw, a nose with a clear bridge and tip, lips with a crisp line), which is what
reads as appealing on screen. So the head keeps MakeHuman's topology (and so its skinning and its face bones)
and takes the base's form:

  1. both heads are measured the same way, from their surfaces: the eyes, the crown, the back of the skull,
     the temples, the cheekbones, the jaw, the nose tip, the line of the lips and its corners, the chin;
  2. the base is scaled onto the MakeHuman head by the eyes (their mid point and spacing);
  3. a smooth warp (thin-plate spline) takes each MakeHuman landmark onto the base's, carrying the whole head
     with it, then each skin vertex is drawn onto the base's surface nearby; the displacement is smoothed over
     the mesh, held off the eyeballs (the lids keep their fit) and the inside of the mouth, and fades down the
     neck;
  4. the base's hair meshes, made on the same head, are carried into this head by the same measurements, so
     they sit on it.
`amount` blends between MakeHuman's face (0) and the base's (1).
"""
import os
import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
_UBC = None

def ubc():
    global _UBC
    if _UBC is None:
        p = os.path.join(HERE, 'ubc.npz')
        if not os.path.exists(p): return None
        z = np.load(p); _UBC = {k: z[k] for k in z.files}
    return _UBC

def landmarks(V, eyes, mouth_y=None):
    """named points of a head surface V (facing +z, y up), measured from its eyes' centres (rows +x, -x);
    mouth_y (in eye spacings below the eyes, negative) places the lips' line when it is known (from a rig)"""
    m = eyes.mean(0); d = float(np.linalg.norm(eyes[0] - eyes[1]))
    P = (V - m) / d
    L = {'eyeL': eyes[0], 'eyeR': eyes[1]}
    mid = np.abs(P[:, 0]) < 0.04
    # nose tip: the most forward point of the midline between the eyes and the mouth
    s = mid & (P[:, 1] < -0.15) & (P[:, 1] > -1.0); i = np.argmax(np.where(s, P[:, 2], -9)); L['nose'] = V[i]; ny = P[i, 1]
    # the lips' line: where the mouth folds in, the deepest crease below the nose (the skin there lies well
    # behind the lips' front); its corners are where that crease ends at the sides
    from scipy.spatial import cKDTree
    zone = (np.abs(P[:, 0]) < 0.75) & (P[:, 1] < ny - 0.2) & (P[:, 1] > ny - 0.85) & (P[:, 2] > -0.6)
    idx = np.where(zone)[0]; Z = P[idx]
    tr = cKDTree(Z[:, :2]); front = np.array([Z[nb, 2].max() for nb in tr.query_ball_point(Z[:, :2], 0.07)])
    depth = front - Z[:, 2]
    cm = np.abs(Z[:, 0]) < 0.12
    if mouth_y is not None: cm &= np.abs(Z[:, 1] - mouth_y) < 0.08
    i = np.argmax(np.where(cm, depth, -9)); my = Z[i, 1] if mouth_y is None else mouth_y; dmax = depth[i]
    # follow the crease out from the middle until it fades: that is the corner
    thr = 0.4 * dmax; cx, cy, yc = 0.0, my, my
    for x in np.arange(0.04, 0.8, 0.03):
        f = (np.abs(np.abs(Z[:, 0]) - x) < 0.025) & (np.abs(Z[:, 1] - yc) < 0.06) & (np.abs(Z[:, 1] - my) < 0.12) & (depth > thr)
        if not f.any(): break
        k = np.argmax(np.where(f, depth, -9)); cx, cy, yc = x, Z[k, 1], Z[k, 1]
    def zf(x, y):                                   # the surface's front at (x, y); wider on a coarse mesh
        for r in (0.06, 0.1, 0.16, 0.25):
            s = (np.abs(P[:, 0] - x) < r) & (np.abs(P[:, 1] - y) < r)
            if s.any(): return P[s, 2].max()
        return 0.0
    L['mouth'] = m + d * np.array([0, my, zf(0, my)])
    L['cornerL'] = m + d * np.array([cx, cy, zf(cx * 0.92, cy)]); L['cornerR'] = m + d * np.array([-cx, cy, zf(-cx * 0.92, cy)])
    # chin: the midline below the lips furthest forward and down (about 30 degrees below level)
    s = mid & (P[:, 1] < my - 0.2) & (P[:, 1] > my - 1.6) & (P[:, 2] > -1.0)
    i = np.argmax(np.where(s, P[:, 2] - 0.6 * P[:, 1], -99)); L['chin'] = V[i]; chy = P[i, 1]
    # crown, and the back of the skull at brow height
    s = np.abs(P[:, 0]) < 0.3; i = np.argmax(np.where(s, P[:, 1], -99)); L['crown'] = V[i]
    s = mid & (P[:, 1] > 0.0) & (P[:, 1] < 0.8); i = np.argmin(np.where(s, P[:, 2], 99)); L['back'] = V[i]
    for name, y in (('brow', 0.6), ('forehead', 1.2)):
        L[name] = m + d * np.array([0, y, zf(0, y)])
    # widths at the temples, the cheekbones and the jaw (in front of the ears), each at a set depth
    for name, y, z in (('temple', 0.55, -0.8), ('cheek', -0.4, -0.6), ('jaw', (my + chy) / 2, -0.7)):
        for side, sg in (('L', 1), ('R', -1)):
            s = (np.abs(P[:, 1] - y) < 0.12) & (np.abs(P[:, 2] - z) < 0.15) & (P[:, 0] * sg > 0)
            i = np.argmax(np.where(s, P[:, 0] * sg, -99)); L[name + side] = V[i]
    return L

ORDER = ['eyeL', 'eyeR', 'mouth', 'cornerL', 'cornerR', 'nose', 'chin', 'crown', 'back', 'brow', 'forehead',
         'templeL', 'templeR', 'cheekL', 'cheekR', 'jawL', 'jawR']

class TPS:
    """a 3D thin-plate spline taking points A onto B"""
    def __init__(self, A, B, reg=1e-6):
        n = len(A); K = self.k(A, A) + reg * np.eye(n)
        Pm = np.c_[np.ones(n), A]; M = np.zeros((n + 4, n + 4)); M[:n, :n] = K; M[:n, n:] = Pm; M[n:, :n] = Pm.T
        rhs = np.zeros((n + 4, 3)); rhs[:n] = B
        self.A = A; self.c = np.linalg.solve(M, rhs)
    @staticmethod
    def k(X, Y):
        return np.linalg.norm(X[:, None] - Y[None], axis=2)          # the 3D biharmonic kernel |r|
    def __call__(self, X):
        n = len(self.A)
        return self.k(X, self.A) @ self.c[:n] + np.c_[np.ones(len(X)), X] @ self.c[n:]

def surface_points(V, T, k=6):
    """points spread over each triangle (for nearest-surface lookups on a coarse mesh)"""
    a, b = np.meshgrid(np.arange(k + 1), np.arange(k + 1)); s = (a + b) <= k
    u = a[s] / k; v = b[s] / k; w = 1 - u - v
    A, B, C = V[T[:, 0]], V[T[:, 1]], V[T[:, 2]]
    return (A[:, None] * w[None, :, None] + B[:, None] * u[None, :, None] + C[:, None] * v[None, :, None]).reshape(-1, 3)

class Base:
    """the fit of one base head onto one MakeHuman head (both in MakeHuman units)"""
    def __init__(self, model, V_mh, eyes_mh, head_mask, mouth_y=None):
        U = ubc(); self.model = model
        QV = U[f'{model}_V'].astype(np.float64); QT = U[f'{model}_T'].astype(np.int64)
        qe = U[f'{model}_eyes'][:, :3].astype(np.float64)
        # the base placed on this head: centred on it, scaled to the head's size (its height from chin
        # to crown and its width at the temples), so the head keeps its size on the body; the eyes go where
        # the base has them (a stylised face sets them wider), and the eyeballs move with them
        sub = np.where(head_mask)[0]
        Lm = landmarks(V_mh[sub], eyes_mh, mouth_y)
        Q0 = landmarks(surface_points(QV, QT, 5), qe)      # the base is coarse: measured on points spread over it
        size = lambda L: np.array([np.linalg.norm(L['crown'] - L['chin']), np.linalg.norm(L['templeL'] - L['templeR'])])
        self.s = float(np.sqrt(np.prod(size(Lm) / size(Q0))))
        A = np.array([Lm[k] for k in ORDER]); B = np.array([Q0[k] for k in ORDER])
        self.t = A.mean(0) - B.mean(0) * self.s; self.t[0] = 0.0      # over all the landmarks; the middle stays in the middle
        self.S = lambda X: X * self.s + self.t
        self.QV = self.S(QV); self.QT = QT
        self.Lm = np.array([Lm[k] for k in ORDER]); self.Lq = self.S(np.array([Q0[k] for k in ORDER]))
        self.eyes = self.S(qe); self.eye_r = U[f'{model}_eyes'][:, 3].astype(np.float64) * self.s
        self.d = float(np.linalg.norm(eyes_mh[0] - eyes_mh[1]))
        self.fwd = TPS(self.Lm, self.Lq)        # this head -> the base
        self.inv = TPS(self.Lq, self.Lm)        # the base -> this head

    def displacement(self, V, T, mask, edges, eyes, helpers=(), amount=1.0, smooth=10, hold=False, reach=0.35, lashes=()):
        """per-vertex offsets that carry V's head onto the base, where mask > 0; the helpers (teeth, tongue,
        lashes: points inside or on the skin) are carried as the skin nearest them is"""
        from scipy.spatial import cKDTree
        idx = np.where(mask > 0)[0]; X = V[idx]
        Y = self.fwd(X)
        pts = surface_points(self.QV, self.QT, 6)
        dist, j = cKDTree(pts).query(Y)
        near = pts[j]
        # draw onto the surface where it is near (not the inside of the mouth, which lies behind the lips)
        snap = np.clip(1.5 - dist / (reach * self.d), 0, 1)
        # only where the two surfaces face the same way: the lips' inner side and the mouth's lining (facing in)
        # must not be drawn out onto the outer skin, or the corner of an opening mouth shows a dark hole
        def vn(P, F):
            n = np.zeros_like(P); fn = np.cross(P[F[:, 1]] - P[F[:, 0]], P[F[:, 2]] - P[F[:, 0]])
            for k in range(3): np.add.at(n, F[:, k], fn)
            return n / np.linalg.norm(n, axis=1, keepdims=True).clip(1e-12)
        nm = vn(V, T)[idx]; nq = vn(self.QV, self.QT)[cKDTree(self.QV).query(near)[1]]
        snap = (snap * np.clip(((nm * nq).sum(1) - 0.2) / 0.4, 0, 1))[:, None]
        Y = Y + (near - Y) * snap
        D = np.zeros_like(V); D[idx] = Y - X
        # smooth the field over the mesh (the base is coarse; its facets must not print on the skin)
        deg = np.bincount(edges[:, 0], minlength=len(V)).astype(np.float64); deg[deg == 0] = 1
        act = (mask > 0).astype(np.float64)
        for _ in range(smooth):
            s_ = np.zeros_like(D); np.add.at(s_, edges[:, 0], D[edges[:, 1]])
            D = D + 0.5 * act[:, None] * (s_ / deg[:, None] - D)
        w = mask.copy()
        if hold:                     # held off the eyeballs: the lids keep their fit round them
            for e in eyes:
                r = np.linalg.norm(V - e, axis=1) / self.d
                w = w * np.clip((r - 0.3) / 0.3, 0, 1)
        D = D * (w * amount)[:, None]
        helpers = np.asarray(helpers, np.int64)
        if len(helpers):            # the teeth and tongue go by the warp itself, so the arch narrows with the lips
            D[helpers] = (self.fwd(V[helpers]) - V[helpers]) * amount * mask[helpers].clip(0.6, 1)[:, None]
        lashes = np.asarray(lashes, np.int64)
        if len(lashes):             # the lashes ride the lid they grow from (a warp of their own lets them float off it)
            skin = np.setdiff1d(idx, np.concatenate([helpers, lashes]))
            D[lashes] = D[skin[cKDTree(V[skin]).query(V[lashes])[1]]]
        return D

    def carry(self, X, amount=1.0):
        """points made on the base head (base units, metres) into this head, for the given blend"""
        P = self.S(X)
        return P + (1 - amount) * (self.inv(P) - P)
