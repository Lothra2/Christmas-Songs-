"""Light baker: path traces every set from dump.js and writes one PNG of vertex light per set.
usage: python3 bake.py <dumpdir> <outdir> [rays] [names...]    needs: embreex numpy scipy pillow"""
import sys, json, os, numpy as np
from embreex import rtcore_scene as rs
from embreex.mesh_construction import TriangleMesh
from scipy.spatial import cKDTree
from PIL import Image
D, O = sys.argv[1:3]; RAYS = int(sys.argv[3]) if len(sys.argv) > 3 else 128
def bake(n):
    r = lambda x, t: np.fromfile(f'{D}/{n}.{x}', t)
    P = r('pos', np.float32).reshape(-1, 3); N = r('nor', np.float32).reshape(-1, 3); A = r('alb', np.float32).reshape(-1, 3); E = r('emi', np.float32); G = r('grp', np.int32); I = r('idx', np.int32).reshape(-1, 3); C = json.load(open(f'{D}/{n}.json'))
    V = len(P); rng = np.random.default_rng(1); sc = rs.EmbreeScene(); TriangleMesh(sc, P[I])
    # sample points sit slightly inside their triangles so corners do not go black
    cen = P[I].mean(1); acc = np.zeros((V, 3)); cnt = np.zeros(V)
    for k in range(3): np.add.at(acc, I[:, k], cen); np.add.at(cnt, I[:, k], 1)
    c = acc / np.maximum(cnt, 1)[:, None]; d = c - P; l = np.linalg.norm(d, axis=1, keepdims=True); Q = (P + d * np.minimum(0.15, 0.03 / np.maximum(l, 1e-6)) + N * 0.012).astype(np.float32)
    sun = np.array(C['sun'], float); sun /= np.linalg.norm(sun); sunC = np.array(C['sunC']); up, hor = map(np.array, C['sky']); fill = np.array(C['fill']) if C['fill'] else None
    # sun, with a soft edge
    S = np.zeros(V); ns = 24; cosn = np.clip(N @ sun, 0, None)
    if sunC.max() > 0:
        for _ in range(ns):
            j = sun + rng.normal(0, 0.022, (V, 3)); j /= np.linalg.norm(j, axis=1, keepdims=True); S += sc.run(Q, j.astype(np.float32)) < 0
        S = S / ns * cosn
    direct = S[:, None] * sunC
    # one set of gather rays, reused for every bounce
    t = np.where(np.abs(N[:, :1]) > 0.9, [[0, 1, 0]], [[1, 0, 0]]); U = np.cross(N, t); U /= np.linalg.norm(U, axis=1, keepdims=True) + 1e-9; W = np.cross(N, U)
    emi = np.where(E[:, None] > 0, A * E[:, None], 0)
    if fill is not None: emi = np.where(E[:, None] < 0, fill[None], emi)
    const = np.zeros((V, 3)); tri = np.empty((RAYS, V), np.int32); rot = rng.random((V, 2))
    for k in range(RAYS):
        u = (k + 0.5) / RAYS; v = (k * 0.6180339887) % 1; u = (u + rot[:, 0]) % 1; a = 2 * np.pi * ((v + rot[:, 1]) % 1); q = np.sqrt(u)
        d = N * np.sqrt(1 - u)[:, None] + U * (q * np.cos(a))[:, None] + W * (q * np.sin(a))[:, None]; h = sc.run(Q, d.astype(np.float32)); tri[k] = h; m = h < 0; y = d[:, 1]
        s = hor + (up - hor) * np.clip(y, 0, 1)[:, None] ** 0.6
        if C['open']: s = np.where(y[:, None] < 0, hor * 0.35, s)
        else:
            tz = (13 - Q[:, 2]) / np.maximum(d[:, 2], 1e-6); px = Q[:, 0] + d[:, 0] * tz; py = Q[:, 1] + y * tz; f = (d[:, 2] > 0) & (np.abs(px) < 5.1) & (py > -0.1) & (py < 4.8); s = np.where(f[:, None], fill * 1.15, s * 1.6)
        const[m] += s[m]
    ind = const / RAYS
    base = ind.copy(); L = direct + ind; Ti = I
    for b in range(4):
        out = emi + A * L; tl = out[Ti].mean(1); tl = np.vstack([tl, np.zeros((1, 3))]); g = np.zeros((V, 3))
        for k in range(RAYS): g += tl[tri[k]]
        ind = base + g / RAYS; L = direct + ind
    # smooth the indirect light between neighbours that face the same way
    tree = cKDTree(np.hstack([P * 1.0, N * 0.6])); dist, nb = tree.query(np.hstack([P, N * 0.6]), k=20, distance_upper_bound=0.42, workers=-1); ok = np.isfinite(dist); nb = np.where(ok, nb, 0); w = np.exp(-(dist / 0.2) ** 2, where=ok, out=np.zeros_like(dist)) * (G[nb] == G[:, None]); ind = (ind[nb] * w[..., None]).sum(1) / np.maximum(w.sum(1), 1e-9)[:, None]
    L = direct + ind; lum = L @ [0.3, 0.6, 0.1]
    x = 1.5 * (1 - np.exp(-L * 0.82)); mx = 2.0; b = np.clip(np.sqrt(np.clip(x, 0, mx) / mx) * 255 + 0.5, 0, 255).astype(np.uint8)
    w = 512; hh = -(-(V + 1) // w); im = np.zeros((hh * w, 3), np.uint8); im[:V] = b; im[-1] = [V >> 16, V >> 8 & 255, V & 255]  # the last pixel says how many vertices this light is for
    Image.fromarray(im.reshape(hh, w, 3)).save(f'{O}/{n}.png', optimize=True)
    print(n, V, 'light p10/50/90 %.2f %.2f %.2f' % tuple(np.percentile(lum, [10, 50, 90])), os.path.getsize(f'{O}/{n}.png') // 1024, 'KB', flush=True)
os.makedirs(O, exist_ok=True)
for n in sys.argv[4:]: bake(n)
