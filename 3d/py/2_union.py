# Piezas -> superficie única cerrada (vóxeles de 2 mm, relleno desde fuera, suavizado y marching cubes)
import numpy as np, scipy.ndimage as nd, trimesh, time
from skimage.measure import marching_cubes
d = np.load('../out/piezas.npz'); v, f = d['v'], d['f']; H = .002
tri0 = v[f]; tri = np.concatenate([tri0, tri0 * [-1, 1, 1]]) # simetría
lo = tri.min((0, 1)) - .02; tri = tri[np.abs(tri[:, :, 0]).max(1) < .55]; lo = tri.min((0, 1)) - .02; n = np.ceil((tri.max((0, 1)) + .02 - lo) / H).astype(int); print(n, len(tri))
occ = np.zeros(n, bool)
e = np.linalg.norm(tri[:, 1] - tri[:, 0], axis=1); e = np.maximum(e, np.linalg.norm(tri[:, 2] - tri[:, 0], axis=1)); e = np.maximum(e, np.linalg.norm(tri[:, 2] - tri[:, 1], axis=1))
GR = list(map(str, d['grupos'])); nom = list(map(str, d['nombres'])); brz = np.isin(d['g'], [GR.index(x) for x in ('biceps', 'triceps', 'antebrazo', 'delt_ant', 'delt_lat', 'delt_post')]) | np.isin(d['i'], [i for i, x in enumerate(nom) if x.startswith(('Humerus', 'Radius', 'Ulna'))])
def vox(tri):
    occ = np.zeros(n, bool); e = np.linalg.norm(tri - np.roll(tri, 1, 1), axis=2).max(1); k = np.ceil(e / (H * .7)).astype(int).clip(1, 60)
    for q in np.unique(k):
        a, b = np.meshgrid(np.arange(q + 1), np.arange(q + 1), indexing='ij'); m = a + b <= q; a, b = a[m] / q, b[m] / q; T = tri[k == q]
        for s in range(0, len(T), 200000):
            t = T[s:s + 200000]; p = t[:, None, 0] + (t[:, None, 1] - t[:, None, 0]) * a[None, :, None] + (t[:, None, 2] - t[:, None, 0]) * b[None, :, None]
            ix = ((p.reshape(-1, 3) - lo) / H).astype(int); occ[ix[:, 0], ix[:, 1], ix[:, 2]] = True
    return occ
occ = vox(tri)
t0 = time.time()
gx, gz = np.meshgrid(lo[0] + np.arange(n[0]) * H, lo[2] + np.arange(n[2]) * H, indexing='ij')
mano = np.clip((.85 - gz) / .04, 0, 1) * np.clip((np.abs(gx) - .24) / .03, 0, 1) * (gz > .6); pie = np.clip((.05 - gz) / .02, 0, 1)
ax = np.abs(gx); axila = np.clip((ax - .125) / .015, 0, 1) * np.clip((1.315 - gz) / .02, 0, 1) * (gz > .86); ingle = np.clip((.035 - ax) / .01, 0, 1) * np.clip((.79 - gz) / .01, 0, 1)
R = (3.0 - 1.9 * np.maximum.reduce([mano, pie, axila, ingle]))[:, None, :].astype('f4') # cierre de 6 mm: sella rendijas entre músculos; menos en los dedos
dil = nd.distance_transform_edt(~occ).astype('f4') <= R
out = nd.label(~dil)[0]; fuera = out == out[0, 0, 0]; dentro = ~fuera
sd = nd.distance_transform_edt(dentro).astype('f4') - nd.distance_transform_edt(~dentro).astype('f4') - R # >0 dentro
sd = np.clip(sd, -8, 8); a = nd.gaussian_filter(sd, 1.1); b = nd.gaussian_filter(sd, 4)
w = np.maximum(np.exp(-((gz - .115) / .022) ** 2), np.exp(-((gz - .872) / .025) ** 2) * (np.abs(gx) > .22))[:, None, :].astype('f4'); sd = a * (1 - w) + b * w; print('campo', round(time.time() - t0, 1))
# corte limpio entre brazo y costado por debajo de la axila (lado izquierdo y su espejo)
z0, z1, x0 = [int((q - l) / H) for q, l in ((1.12, lo[2]), (1.345, lo[2]), (.09, lo[0]))]
def firma(t):
    o = vox(t)[x0:, :, z0:z1]; o = np.pad(o, 6); o[:, :, :6] = o[:, :, 6:7]; o[:, :, -6:] = o[:, :, -7:-6]
    dd = nd.distance_transform_edt(~o) <= 2; lb = np.stack([nd.label(~dd[:, :, i])[0] for i in range(dd.shape[2])], 2); s = lb != lb[:1, :1, :]
    return (nd.distance_transform_edt(s) - nd.distance_transform_edt(~s) - 2)[6:-6, 6:-6, 6:-6]
en = lambda t: t[(t[:, :, 2].max(1) > 1.1) & (t[:, :, 2].min(1) < 1.36) & (t[:, :, 0].min(1) > .02)]
A, B = firma(en(tri0[brz])), firma(en(tri0[~brz])); zz = lo[2] + np.arange(z0, z1) * H
corte = nd.gaussian_filter(np.abs(nd.gaussian_filter(A, 1.5) - nd.gaussian_filter(B, 1.5)), 1) / 1.6 - 1.6 * np.clip((1.33 - zz) / .02, 0, 1) + 9 * np.clip((zz - 1.31) / .035, 0, 1)
q = sd[x0:, :, z0:z1]; q[:] = np.minimum(q, corte); im = n[0] - 1 - np.arange(x0, n[0]); q = sd[im, :, z0:z1]; sd[im, :, z0:z1] = np.minimum(q, corte)
vv, ff, _, _ = marching_cubes(sd, 0.0); m = trimesh.Trimesh(vv * H + lo + H / 2, ff[:, ::-1], process=False)
c = max(m.split(only_watertight=False), key=lambda x: len(x.faces)); 
if c.volume < 0: c.invert()
print('union', len(c.vertices), len(c.faces), 'cerrada', c.is_watertight, 'litros', round(c.volume * 1000, 1)); np.savez('../out/union.npz', v=c.vertices.astype('f4'), f=c.faces.astype('i4'))
