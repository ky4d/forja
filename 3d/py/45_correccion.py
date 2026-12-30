# Correcciones de forma: axila con el brazo arriba (esculpida en postura y devuelta al reposo) y cara lisa de maniquí
import numpy as np, json, trimesh, scipy.sparse as sp; from scipy.sparse.linalg import spsolve
d = np.load('../out/malla.npz'); q = np.load('../out/pesos.npz'); v, f = d['v'].astype(float), d['f']; V = np.c_[v[:, 0], v[:, 2], -v[:, 1]]; N = len(V)
O = json.load(open('../out/pose.json')); nn = list(map(str, q['nn']))
def postura(M):
    B = []
    for n in nn: m = np.array(M[n]['m']).reshape(4, 4).T; t = np.eye(4); t[:3, 3] = -np.array(M[n]['p']); B.append(m @ t)
    S = (np.array(B)[q['o']] * (q['w'] / 255.)[:, :, None, None]).sum(1); return S, np.einsum('nij,nj->ni', S[:, :3, :3], V) + S[:, :3, 3]
S, P = postura(O['laterales'])
e = trimesh.Trimesh(V, f, process=False).edges_unique; A = sp.coo_matrix((np.ones(len(e) * 2), (np.r_[e[:, 0], e[:, 1]], np.r_[e[:, 1], e[:, 0]])), (N, N)).tocsr(); L = sp.eye(N) - sp.diags(1 / np.asarray(A.sum(1)).ravel()) @ A
sm = lambda x: (lambda t: t * t * (3 - 2 * t))(np.clip(x, 0, 1)); nor = lambda X: np.asarray(trimesh.Trimesh(X, f, process=False).vertex_normals)
def alisa(X, m, dureza): # placa suave dentro de la máscara, anclada fuera
    w = sp.diags((1 - m) ** 2 * 30 + dureza); return np.stack([spsolve((L.T @ L + w).tocsc(), w @ X[:, i]) for i in range(3)], 1)
dl = np.zeros_like(V); dn = np.zeros_like(V); ID = np.zeros(N, 'u1'); n0 = nor(V)
for s, k in ((1, 1), (2, -1)):
    c = np.array([.165 * k, 1.265, -.01]); r = np.linalg.norm((V - c) * [1.15, .62, .8], axis=1); m = sm((.118 - r) / .05) * (V[:, 0] * k > .05)
    m *= sm((1.375 - V[:, 1]) / .05); X = alisa(P, m, .00012); R = S[:, :3, :3]; z = m > .002
    dl[z] = np.linalg.solve(R[z], (X - P)[z][:, :, None])[:, :, 0]; np1 = nor(X); g = np.einsum('nji,nj->ni', R, np1); g /= np.linalg.norm(g, axis=1, keepdims=True); dn[z] = (g - n0)[z] * sm(m[z] * 4)[:, None]; ID[z] = s
    print('axila', s, int(z.sum()), 'mueve máx mm', round(1000 * np.linalg.norm((X - P)[z], axis=1).max(), 1))
# cara: suaviza ojos, boca y nariz; orejas y cráneo casi igual
cab = (V[:, 1] > 1.47); m = sm((V[:, 1] - 1.485) / .03) * sm((V[:, 2] - .0) / .05) * sm((.075 - np.abs(V[:, 0])) / .015) * sm((1.70 - V[:, 1]) / .04)
X = alisa(V, m, .02); X = V + (X - V) * .92; z = (m > .002) & cab; dl[z] = (X - V)[z]; dn[z] = (nor(X) - n0)[z]; ID[z] = 3; print('cara', int(z.sum()), 'mm', round(1000 * np.linalg.norm(dl[z], axis=1).max(), 1))
# hombro con el brazo arriba del todo: transición lisa del costado y el pecho al brazo
def esculpe(nom, dz):
    S, P = postura(O[nom]); hl = np.zeros_like(V); hn = np.zeros_like(V); HI = np.zeros(N, 'u1'); H0 = np.array(O[nom]['brazoL']['p'])
    for s, k in ((1, 1), (2, -1)):
        c = H0 * [k, 1, 1] + [0, dz, 0]; r = np.linalg.norm((V - c) * [1, .72, .8], axis=1); m = sm((.15 - r) / .06) * (V[:, 0] * k > .06)
        X = alisa(P, m, .0004); R = S[:, :3, :3]; z = m > .002; sv = np.linalg.svd(R[z], compute_uv=False)[:, -1]
        d_ = np.stack([np.linalg.solve(a.T @ a + .02 * np.eye(3), a.T @ b) for a, b in zip(R[z], (X - P)[z])]); hl[z] = d_
        g = np.einsum('nji,nj->ni', R, nor(X)); g /= np.linalg.norm(g, axis=1, keepdims=True) + 1e-9; hn[z] = (g - n0)[z] * sm(m[z] * 4)[:, None]; HI[z] = s
        print(nom, s, int(z.sum()), 'mm máx', round(1000 * np.linalg.norm((X - P)[z], axis=1).max(), 1), 'delta', round(1000 * np.linalg.norm(d_, axis=1).max(), 1), 'sv mín', round(float(sv.min()), 2))
    return hl, hn, HI
hl, hn, HI = esculpe('militar', -.025); ml, mn, MI = esculpe('medio', -.045)
np.savez('../out/correc.npz', dl=dl, dn=dn, ID=ID, hl=hl, hn=hn, HI=HI, ml=ml, mn=mn, MI=MI)
