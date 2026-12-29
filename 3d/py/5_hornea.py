# UV + horneado: normales finas del atlas, sombra de surcos y mapa de músculos
import numpy as np, trimesh, xatlas, time, sys
from scipy.spatial import cKDTree; import scipy.ndimage as nd; from PIL import Image
from embreex import rtcore_scene as rs; from embreex.mesh_construction import TriangleMesh
S = 2048; t0 = time.time(); tic = lambda *a: print(*a, round(time.time() - t0, 1), flush=True); un = lambda a: a / np.maximum(np.linalg.norm(a, axis=-1, keepdims=True), 1e-12)
d = np.load('../out/malla.npz'); v, f = d['v'], d['f']; N0 = np.asarray(trimesh.Trimesh(v, f, process=False).vertex_normals, 'f4')
at = xatlas.Atlas(); at.add_mesh(v, f.astype('u4'), N0); co = xatlas.ChartOptions(); co.max_iterations = 4; co.max_cost = 6; co.normal_deviation_weight = 1.2; po = xatlas.PackOptions(); po.resolution = S; po.padding = 5; po.bilinear = True; at.generate(co, po)
vm, F, uv = at[0]; tic('uv', at.chart_count, 'islas, uso', round(float(at.utilization), 2), at.width, at.height, len(vm)); uv = uv.astype('f8')
if at.width != at.height: uv = uv * [at.width / max(at.width, at.height), at.height / max(at.width, at.height)]
P, N = v[vm].astype('f8'), un(N0[vm].astype('f8')); np.savez('../out/uv.npz', vm=vm, f=F.astype('i4'), uv=uv, n=N)
# rasterizado: qué triángulo y qué coordenadas en cada texel
tid = np.full((S, S), -1, 'i4'); bc = np.zeros((S, S, 3), 'f4'); T2 = uv[F] * S
for i, (a, b, c) in enumerate(T2):
    x0, y0 = np.floor(np.minimum(np.minimum(a, b), c) - .5).astype(int).clip(0); x1, y1 = np.ceil(np.maximum(np.maximum(a, b), c) + .5).astype(int).clip(0, S)
    dt = (b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1])
    if abs(dt) < 1e-9: continue
    x, y = np.meshgrid(np.arange(x0, x1) + .5, np.arange(y0, y1) + .5); w1 = ((x - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (y - a[1])) / dt; w2 = ((b[0] - a[0]) * (y - a[1]) - (x - a[0]) * (b[1] - a[1])) / dt; w0 = 1 - w1 - w2
    m = np.minimum(np.minimum(w0, w1), w2) > -.02; yy, xx = np.nonzero(m); tid[yy + y0, xx + x0] = i; bc[yy + y0, xx + x0] = np.stack([w0[m], w1[m], w2[m]], 1)
Y, X = np.nonzero(tid >= 0); t = tid[Y, X]; w = bc[Y, X][:, :, None]; p = (P[F[t]] * w).sum(1); n = un((N[F[t]] * w).sum(1)); tic('texeles', len(t))
h = np.load('../out/hi.npz'); hv, hf = h['v'], h['f']; hn = np.asarray(trimesh.Trimesh(hv, hf, process=False).vertex_normals, 'f4')
_, k = cKDTree(hv).query(p, k=5, workers=-1); dt = (hn[k] * n[:, None]).sum(2); j = np.where((dt > .2).any(1), np.argmax(dt > .2, 1), 0); k = k[np.arange(len(k)), j]; q = p + hn[k] * ((hv[k] - p) * hn[k]).sum(1)[:, None]; nh = un(hn[k] + 0.); tic('proyección')
z = np.load('../out/piezas.npz'); nz = [i for i, x in enumerate(z['nombres']) if 'Iliotibial' in x]; sel = ~np.isin(z['i'], nz); z = {k: (z[k][sel] if k in 'fgtki' else z[k]) for k in z.files}; pv, pf = z['v'], z['f']; # sin la cintilla
pn = np.zeros_like(pv); fn = np.cross(pv[pf[:, 1]] - pv[pf[:, 0]], pv[pf[:, 2]] - pv[pf[:, 0]])
for c in range(3): np.add.at(pn, pf[:, c], fn)
pn = un(pn); lado = np.where(q[:, 0] < 0, -1., 1.)[:, None] * [1, 0, 0] + [0, 1, 1]
def rayo(V, F, o, r, far):
    sc = rs.EmbreeScene(); TriangleMesh(sc, V.astype('f4'), F.astype('i4')); return sc.run(o.astype('f4'), r.astype('f4'), dists=np.full(len(o), far, 'f4'), output=1)
R = rayo(pv, pf, (q + nh * .0042) * lado, -nh * lado, .012); hit = R['primID'] >= 0; pr = R['primID']; W = np.stack([1 - R['u'] - R['v'], R['u'], R['v']], 1)[:, :, None]
no = un((pn[pf[np.maximum(pr, 0)]] * W).sum(1)) * lado; s = np.sign((no * nh).sum(1, keepdims=True)); no *= np.where(s == 0, 1, s); tic('rayos', round(float(hit.mean()), 3))
sua = np.where(hit & ((no * nh).sum(1) > .15), .72, 0)[:, None]; piel = z['k'][np.maximum(pr, 0)] == 2; sua[piel] *= .8; nf = un(no * sua + nh * (1 - sua))
near = cKDTree(pv[pf].mean(1)).query(q[~hit] * lado[~hit], workers=-1)[1]; pr[~hit] = near
# manchas sueltas: cada texel toma la etiqueta de la mayoría de su entorno en 3D
et = z['g'][pr].astype(int) + 32 * z['t'][pr] + 64 * (z['k'][pr] != 0); mu = np.random.default_rng(2).choice(len(q), 400000, replace=False); kk = cKDTree(q[mu]).query(q, k=15, workers=-1)[1]; vot = et[mu][kk]; cu = (vot == et[:, None]).sum(1); du = cu <= 5; so = np.sort(vot[du], 1); modo = so[:, 7]; et[du] = modo; tic('manchas', int(du.sum()))
ID = et.astype('u1')
# marco tangente idéntico al de three.js
e1, e2 = P[F[:, 1]] - P[F[:, 0]], P[F[:, 2]] - P[F[:, 0]]; s1, s2 = uv[F[:, 1]] - uv[F[:, 0]], uv[F[:, 2]] - uv[F[:, 0]]
a, b = np.cross(e2[t], n), np.cross(n, e1[t]); T = a * s1[t][:, :1] + b * s2[t][:, :1]; B = a * s1[t][:, 1:] + b * s2[t][:, 1:]; dm = np.sqrt(np.maximum((T * T).sum(1), (B * B).sum(1)))[:, None] + 1e-20; T, B = T / dm, B / dm
m = un(np.linalg.solve(np.stack([T, B, n], 2) + np.eye(3) * 1e-9, nf[:, :, None])[:, :, 0]); tic('normales', 'z<0:', int((m[:, 2] < 0).sum()))
m[:, 2] = np.maximum(m[:, 2], .05); m = un(m)
# sombra ambiental a media resolución
z2 = (Y % 2 == 0) & (X % 2 == 0); o, on = (q + nh * .0012)[z2], nf[z2]; sc = rs.EmbreeScene(); TriangleMesh(sc, hv.astype('f4'), hf.astype('i4')); rg = np.random.default_rng(1); ao = np.zeros(len(o)); K = 40
ax = np.where(np.abs(on[:, :1]) > .7, [[0, 1., 0]], [[1., 0, 0]]); tx = un(np.cross(on, ax)); ty = np.cross(on, tx)
for i in range(K):
    r = np.sqrt((i + rg.random(len(o))) / K); ph = 2 * np.pi * (i * .618034 + rg.random(len(o)) * .3); r = np.minimum(r, .985); D = tx * (r * np.cos(ph))[:, None] + ty * (r * np.sin(ph))[:, None] + on * np.sqrt(1 - r * r)[:, None]
    g = sc.run(o.astype('f4'), D.astype('f4'), dists=np.full(len(o), .035, 'f4'), query='DISTANCE'); ao += np.where(g < .0349, 1 - .6 * g / .035, 0)
ao = 1 - ao / K; tic('sombra', round(float(ao.mean()), 2))
def relleno(A, ok): i = nd.distance_transform_edt(~ok, return_distances=False, return_indices=True); return A[i[0], i[1]]
ok = tid >= 0; nm = np.zeros((S, S, 2), 'f4'); nm[Y, X] = m[:, :2]; nm = relleno(nm, ok)
A2 = np.zeros((S // 2, S // 2), 'f4'); o2 = np.zeros((S // 2, S // 2), bool); A2[Y[z2] // 2, X[z2] // 2] = ao; o2[Y[z2] // 2, X[z2] // 2] = True; A2 = nd.gaussian_filter(relleno(A2, o2), .7); AO = np.asarray(Image.fromarray(A2).resize((S, S), Image.BILINEAR))
im = np.concatenate([nm * .5 + .5, AO[:, :, None]], 2); im = (im * 255 + .5).clip(0, 255).astype('u1'); I = np.zeros((S, S), 'u1'); I[Y, X] = ID; I = relleno(I, ok)
np.savez('../out/tex.npz', im=im, I=I, ok=ok); tic('fin')
