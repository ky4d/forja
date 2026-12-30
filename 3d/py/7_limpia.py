# Quita del tronco las manchas pintadas como músculo del brazo (donde brazo y costado se tocan en reposo)
import numpy as np, sys
from PIL import Image, ImageDraw
from scipy.ndimage import distance_transform_edt as edt, binary_dilation
q = np.load('../out/uv.npz'); p = np.load('../out/pesos.npz'); vm, f, uv = q['vm'], q['f'], q['uv']; nn = list(map(str, p['nn'])); o, w = p['o'][vm], p['w'][vm].astype(float); w /= w.sum(1, keepdims=True)
br = [i for i, n in enumerate(nn) if n.startswith(('brazo', 'ante', 'mano', 'codo', 'pul0', 'pul1', 'pul2')) or n[1:2].isdigit()]; assert br, nn
wb = (w * np.isin(o, br)).sum(1)[f].mean(1); I = np.asarray(Image.open('../web/musculos.png')).copy(); N = I.shape[0]
from scipy.sparse import coo_matrix; from scipy.sparse.csgraph import connected_components as cc
base = np.load('../out/tex.npz')['I'][::2, ::2]; I = base.copy(); g = I & 31
c = (uv[f].mean(1) * N).astype(int).clip(0, N - 1); gf = g[c[:, 1], c[:, 0]]; F = vm[f]; malas = (wb < .45) & np.isin(gf, [10, 11, 12])
e = np.sort(np.concatenate([F[:, [0, 1]], F[:, [1, 2]], F[:, [2, 0]]]), 1); quien = np.tile(np.arange(len(F)), 3); orden = np.lexsort((e[:, 1], e[:, 0])); e, quien = e[orden], quien[orden]; ig = (e[1:] == e[:-1]).all(1); a, b = quien[:-1][ig], quien[1:][ig]
for m_ in (10, 11, 12): # islas sueltas: solo se queda la pieza grande de cada lado
    mio = (gf == m_) & ~malas; k = mio[a] & mio[b]; n, et = cc(coo_matrix((np.ones(k.sum()), (a[k], b[k])), shape=(len(F),) * 2), directed=False); t = np.bincount(et[mio], minlength=n); chicas = mio & (t[et] < 60); print(m_, 'piezas', sorted(t[t > 5])[::-1][:8], 'quitadas', chicas.sum()); malas |= chicas
m = Image.new('L', (N, N)); d = ImageDraw.Draw(m)
for t in np.nonzero(malas)[0]: d.polygon([tuple(x) for x in (uv[f[t]] * N - .5)], fill=1, outline=1)
malo = (np.asarray(m) > 0) & np.isin(g, [10, 11, 12])
m2 = Image.new('L', (N, N)); d = ImageDraw.Draw(m2)
for t in np.nonzero(wb < .45)[0]: d.polygon([tuple(x) for x in (uv[f[t]] * N - .5)], fill=1, outline=1)
malo |= (np.asarray(m2) > 0) & np.isin(g, [10, 11, 12])
j = edt(malo | (np.isin(g, [0, 10, 11, 12])), return_distances=False, return_indices=True); R = I.copy(); R[malo] = I[tuple(j)][malo]
from scipy.ndimage import label
motas = np.zeros_like(malo)
for m_ in (10, 11, 12): et, n = label((R & 31) == m_, np.ones((3, 3))); t = np.bincount(et.ravel()); motas |= (et > 0) & (t[et] < 70)
j = edt(motas | ((R & 31) == 0), return_distances=False, return_indices=True); R[motas] = R[tuple(j)][motas]; malo |= motas
print(nn[:12], 'texeles cambiados', malo.sum(), 'ahora', np.unique(R[malo] & 31, return_counts=True)); Image.fromarray(R).save('../web/musculos.png', optimize=True)
