# Agarre: apoya un cilindro en la palma, cierra cada falange hasta tocarlo y cruza el pulgar por fuera. Escribe web/agarre.js
import numpy as np, json, struct; from scipy.optimize import least_squares; from scipy.spatial.transform import Rotation as Ro
r = .015; d = np.load('../out/malla.npz'); q = np.load('../out/pesos.npz'); v = d['v'].astype(float); V = np.c_[v[:, 0], v[:, 2], -v[:, 1]]; nn = list(map(str, q['nn'])); O, W = q['o'], q['w'] / 255.
b = open('../web/cuerpo.bin', 'rb').read(); n_ = struct.unpack('<I', b[:4])[0]; J = {k: np.array(p) for k, p in json.loads(b[4:4 + n_])['J'].items() if k != 'dedos'}
u = lambda x: x / np.linalg.norm(x); mu = J['muneca']
a = u(u(J['d11'] - J['d41']) + .55 * np.array([.962, .272, 0])) # eje de la barra: casi la línea de los nudillos
m = u(np.mean([J[f'd{i}1'] for i in (1, 2, 3, 4)], 0) - mu); d_ = u(m - a * (m @ a)); n = u(np.cross(a, d_)); n = n if n[2] > 0 else -n
peso = lambda h: (W * (O == nn.index(h + 'L'))).sum(1)
P = {h: peso(h) for h in ['mano', 'pul0', 'pul1', 'pul2'] + [f'd{i}{j}' for i in (1, 2, 3, 4) for j in (1, 2, 3)]}; tot = sum(P.values()); T = tot > .02
fb = np.mean([J[f'd{i}1'] for i in (1, 2, 3, 4)], 0); lat = lambda x: (x - fb) @ a
# la barra baja hacia la palma hasta tocarla
pal = V[(P['mano'] > .6) & (np.abs(lat(V)) < .034)]; c = fb - d_ * .011
def hueco(X, c): z = X - c; z = z - np.outer(z @ a, a); return np.linalg.norm(z, axis=1) - r
lo, hi = 0, .08
for _ in range(40): k = (lo + hi) / 2; lo, hi = (lo, k) if hueco(pal, c + n * k).min() > -.0015 else (k, hi)
c = c + n * hi; print('eje', a.round(3), 'barra a', round(hi * 1000, 1), 'mm de los nudillos; antebrazo-mano', round(np.degrees(np.arccos(d_ @ u(mu - J['codo']))), 1), '°')
rot = lambda ax, g: Ro.from_rotvec(ax * g); ej = np.cross(d_, n); G, Pp = {'mano': Ro.identity()}, {'mano': mu}; pon = lambda h, X: G[h].apply(X - J[h]) + Pp[h]
FIN = {1: J['d13'] + (J['d13'] - J['d12']) * .9, 2: J['d23'] + (J['d23'] - J['d22']) * .85, 3: J['d33'] + (J['d33'] - J['d32']) * .85, 4: J['d43'] + (J['d43'] - J['d42']) * .95}
J['muneca_'] = mu; J['mano'] = mu
for i in (1, 2, 3, 4):
    pa = 'mano'; ang = 0
    for j in (1, 2, 3):
        h = f'd{i}{j}'; Pp[h] = pon(pa, J[h]); fin = J[f'd{i}{j + 1}'] if j < 3 else FIN[i]; di = u(fin - J[h]); pl = u(di - a * (di @ a)); al = Ro.align_vectors([pl + a * [.05, 0, -.04, -.08][i - 1]], [di])[0]
        base = np.arctan2(pl @ n, pl @ d_); sig = P[h] + (P[f'd{i}{j + 1}'] if j < 3 else 0) + (P[f'd{i}3'] if j == 1 else 0); X = V[sig > .55]; X1 = V[P[h] > .55]; f = lambda g: rot(ej, g - base) * al
        g0 = max(ang, .0); tope = ang + np.radians([88, 112, 78][j - 1]); g = g0
        while g < tope:
            Y = f(g).apply(X - J[h]) + Pp[h]
            if hueco(Y, c).min() < -.0008: break
            g += .01
        # si empieza metido en la barra, se abre hasta que solo roce
        if j == 3 and g < ang + .1: g = ang + .1
        G[h] = f(g); ang = g; Y = f(g).apply(X1 - J[h]) + Pp[h]; print(h, 'ángulo', round(np.degrees(g)), 'contacto mm', round(hueco(Y, c).min() * 1000, 1), 'a la palma mm', round(min(np.linalg.norm(pal - y, axis=1).min() for y in Y[::2]) * 1000, 1)); pa = h
# pulgar: tres huesos; roza la barra, y la yema descansa sobre las puntas del índice y el corazón
J['fin'] = J['pul2'] + u(J['pulgar3'] - J['pul2']) * .026
seg = [(pon(f'd{i}{j}', J[f'd{i}{j}']), pon(f'd{i}{j}', J[f'd{i}{j + 1}'] if j < 3 else FIN[i])) for i in (1, 2, 3) for j in (1, 2, 3)]
def dseg(p, s): k = np.clip((p - s[0]) @ (s[1] - s[0]) / ((s[1] - s[0]) @ (s[1] - s[0])), 0, 1); return np.linalg.norm(p - s[0] - k * (s[1] - s[0]))
def cad(x):
    q0 = Ro.from_rotvec(x[:3]); q1 = q0 * Ro.from_rotvec(x[3:6]); q2 = q1 * Ro.from_rotvec(x[6:9]); p0 = J['pul0']; p1 = p0 + q0.apply(J['pul1'] - J['pul0']); p2 = p1 + q1.apply(J['pul2'] - J['pul1']); return (q0, q1, q2), p0, p1, p2, p2 + q2.apply(J['fin'] - J['pul2'])
pad0 = u(np.cross(a, u(J['fin'] - J['pul2']))); pad0 = -pad0 if pad0 @ (c - J['pul2']) < 0 else pad0
ya = pon('d12', J['d13']); yb = pon('d22', J['d23']); me = ya * .2 + yb * .8; ra_ = me - c; ra_ = u(ra_ - a * (ra_ @ a)); meta = me + ra_ * .0155; print('dedos en', ((ya - c) @ d_ * 1000).round(1), ((ya - c) @ n * 1000).round(1))
def coste(x):
    (q0, q1, q2), p0, p1, p2, p3 = cad(x); e = [8 * (p3 - meta)]; e = list(e[0])
    for k in np.linspace(0, 1, 6):
        for A, B, ra in ((p0, p1, .011), (p1, p2, .0095), (p2, p3, .0085)):
            X = A + (B - A) * k; e.append(30 * min(0, hueco(X[None], c)[0] - ra))
            if A is not p0: e += [22 * min(0, dseg(X, s) - ra - .0072) for s in seg]
    e += [4 * hueco(p1[None], c)[0], 6 * hueco(p2[None], c)[0]] + list(.12 * (u(p3 - p2) @ np.array([a, d_, n]).T - np.array([-.85, .45, .1])))
    e += list(.012 * x[:3]) + list(.02 * x[3:6]) + list(.02 * x[6:9]); return e
best = min((least_squares(coste, np.random.default_rng(s).normal(0, .35, 9)) for s in range(14)), key=lambda z: z.cost); (q0, q1, q2), p0, p1, p2, p3 = cad(best.x)
G['pul0'], G['pul1'], G['pul2'] = q0, q1, q2; Pp['pul0'], Pp['pul1'], Pp['pul2'] = J['pul0'], p1, p2
print('pulgar', best.cost.round(6), 'yema a meta mm', round(np.linalg.norm(p3 - meta) * 1000, 1), 'giros°', [round(np.degrees(np.linalg.norm(best.x[k:k + 3]))) for k in (0, 3, 6)])
for h in ('pul0', 'pul1', 'pul2'): X = V[P[h] > .6]; print(h, 'barra mm', round(hueco(pon(h, X), c).min() * 1000, 1), 'dedos mm', round(min(min(dseg(y, s) for s in seg) for y in pon(h, X)[::2]) * 1000 - 7.2, 1))
pad = lambda h: h[:-1] + '0' if False else {'1': 'mano', '2': h[:-1] + '1', '3': h[:-1] + '2'}[h[-1]] if h[0] == 'd' else {'pul0': 'mano', 'pul1': 'pul0', 'pul2': 'pul1'}[h]
cen = c + a * (lat(np.mean([J[f'd{i}1'] for i in (1, 2, 3, 4)], 0))) - mu
json_ = {h: [round(float(x), 5) for x in (G[pad(h)].inv() * G[h]).as_quat()] for h in G if h != 'mano'}
f5 = lambda x: [round(float(y), 5) for y in x]
open('../web/agarre.js', 'w').write(f"// Generado por py/47_agarre.py: agarre de la mano izquierda (la derecha es su espejo)\n// d: hacia los dedos, n: lo que mira la palma, c: centro de la barra desde la muñeca (a lo largo de d, de n y del eje), Q: giro de cada falange\nexport const AGARRE = {json.dumps(dict(r=r, d=f5(d_), n=f5(n), c=f5([cen @ d_, cen @ n, cen @ np.cross(d_, n)]), Q=json_))};\n")
