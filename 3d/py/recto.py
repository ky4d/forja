"""Reetiqueta como recto abdominal la franja central del abdomen, que la vaina dejaba como oblicuos.
   python -I recto.py cuerpo.bin musculos.png salida.png"""
import json, struct, sys
import numpy as np
from PIL import Image
b = open(sys.argv[1], 'rb').read(); n = struct.unpack('<I', b[:4])[0]; H = json.loads(b[4:4 + n]); o = 4 + n
def lee(t, k):
    global o
    a = np.frombuffer(b, t, k, o); o += a.nbytes; o += (4 - o % 4) % 4; return a
nv = H['nv']; ps = lee('<u2', nv * 3).reshape(-1, 3); nr = lee('i1', nv * 3).reshape(-1, 3) / 127; uv = lee('<u2', nv * 2).reshape(-1, 2) / 65535; lee('u1', nv * 4); lee('u1', nv * 4); ix = lee('<u2', H['ni']).reshape(-1, 3)
lo, hi = np.array(H['lo']), np.array(H['hi']); P = lo + ps / 65535 * (hi - lo)
im = np.array(Image.open(sys.argv[2])); N = im.shape[0]; mal = im.copy(); hechos = 0
flip = len(sys.argv) > 4
for t in ix:
    p = P[t]
    if p[:, 1].min() > 1.27 or p[:, 1].max() < .84 or p[:, 2].max() < .02 or abs(p[:, 0]).min() > .1: continue
    q = uv[t] * N - .5
    if flip: q[:, 1] = N - 1 - q[:, 1]
    x0, y0 = np.floor(q.min(0)).astype(int) - 1; x1, y1 = np.ceil(q.max(0)).astype(int) + 1
    X, Y = np.meshgrid(np.arange(max(0, x0), min(N, x1 + 1)), np.arange(max(0, y0), min(N, y1 + 1)))
    (ax, ay), (bx, by), (cx, cy) = q; d = (by - cy) * (ax - cx) + (cx - bx) * (ay - cy)
    if abs(d) < 1e-9: continue
    u = ((by - cy) * (X - cx) + (cx - bx) * (Y - cy)) / d; v = ((cy - ay) * (X - cx) + (ax - cx) * (Y - cy)) / d; w = 1 - u - v
    ok = (u > -.35) & (v > -.35) & (w > -.35)
    c = u[..., None] * p[0] + v[..., None] * p[1] + w[..., None] * p[2]; nz = nr[t][:, 2].mean()
    y = c[..., 1]; ancho = np.interp(y, [.86, .92, 1.0, 1.1, 1.2, 1.26], [.022, .045, .062, .07, .076, .072])
    m = ok & (abs(c[..., 0]) < ancho) & (y > .868) & (y < 1.235) & (c[..., 2] > .02) & (nz > .15)
    yy, xx = Y[m], X[m]; s = im[yy, xx]; k = (s & 31) == 14
    mal[yy[k], xx[k]] = (s[k] & 224) | 13; hechos += k.sum()
print('puntos cambiados', int((mal != im).sum()), 'de', int(((im & 31) == 14).sum()))
Image.fromarray(mal).save(sys.argv[3], optimize=True)
