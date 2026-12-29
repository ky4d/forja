# Pesos finales: por músculo en hombro y abdomen, calor en el resto; ayudantes de media rotación y de giro
import numpy as np, json, scipy.sparse as sp
from scipy.spatial import cKDTree
d = np.load('../out/malla.npz'); v, f, W = d['v'].astype(float), d['f'], d['W'].astype(float); names = list(map(str, d['names'])); J = {k: np.array(x) for k, x in json.loads(str(d['J'])).items()}
N = len(v); W /= W.sum(1, keepdims=True); ix = {n: i for i, n in enumerate(names)}
pz = np.load('../out/piezas.npz'); GR = list(map(str, pz['grupos'])); pv = pz['v'][pz['f']].mean(1); av = np.abs(v) * [1, 0, 0] + v * [0, 1, 1]
g = pz['g'][cKDTree(pv).query(av)[1]]; es = lambda *n: np.isin(g, [GR.index(x) for x in n])
e = np.r_[f[:, [0, 1]], f[:, [1, 2]], f[:, [2, 0]]]; A = sp.coo_matrix((np.ones(len(e) * 2), (np.r_[e[:, 0], e[:, 1]], np.r_[e[:, 1], e[:, 0]])), (N, N)).tocsr(); A.data[:] = 1; A = sp.diags(1 / np.asarray(A.sum(1)).ravel()) @ A
sm = lambda x, a=0, b=1: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
def suave(M, n, m=None):
    for _ in range(n): Q = .5 * M + .5 * (A @ M); M = Q if m is None else np.where(m[:, None], Q, M)
    return M
def t_de(a, c, k): a, c = J[a] * [k, 1, 1], J[c] * [k, 1, 1]; x = c - a; return ((v - a) @ x) / (x @ x)
def quita(cols, frac, destino): # pasa parte del peso de unos huesos a otros, en proporción a lo que ya tenían
    c = [ix[n] for n in cols]; q = W[:, c] * frac[:, None]; W[:, c] -= q; t = [ix[n] for n in destino]; r = W[:, t] + 1e-9; W[:, t] += r / r.sum(1, keepdims=True) * q.sum(1, keepdims=True)
TR = ['pelvis', 'lumbar', 'torax', 'pecho']; dedos = np.zeros(N, bool)
for s, k in (('L', 1), ('R', -1)):
    lado = v[:, 0] * k > 0; th = t_de('hombro', 'codo', k); BR = ['brazo' + s, 'ante' + s, 'mano' + s]
    ejeb = J['hombro'] * [k, 1, 1] + np.clip(th, 0, 1)[:, None] * ((J['codo'] - J['hombro']) * [k, 1, 1]); rb = np.linalg.norm(v - ejeb, axis=1)
    ins = (J['hombro'] + [.012, -.01, -.055]) * [k, 1, 1]; di = np.linalg.norm(v - ins, axis=1)
    enb = es('biceps', 'triceps', 'antebrazo') | ((rb < .075) & (th > .35) & (v[:, 0] * k > .14)); enb &= lado & (v[:, 2] > .68) & ~es('dorsal', 'serrato', 'oblicuos', 'lumbares', 'recto', 'pecho', 'pecho_sup', 'trap_med', 'gluteo_med', 'gluteo', 'cuadriceps')
    enb &= ~(es('triceps', 'biceps') & (rb > .085) & (th > .1))
    # objetivo de peso del brazo en la zona del hombro
    obj = np.full(N, np.nan); obj[enb] = sm(th, -.06, .2)[enb]
    m = lado & es('delt_ant', 'delt_lat', 'delt_post') & ~enb; obj[m] = sm(th, -.12, .3)[m]
    for n, a, r, tope in (('pecho', .03, .165, .8), ('pecho_sup', .03, .15, .7), ('dorsal', .015, .12, .6), ('serrato', .02, .08, .2), ('manguito', .02, .11, .5), ('trap_sup', .02, .08, .25), ('trap_med', .02, .08, .2), ('oblicuos', 0, .06, .1), ('lumbares', 0, .05, 0), ('recto', 0, .05, 0), ('nada', .02, .1, .5), ('cuello', 0, .05, 0)):
        m = lado & es(n) & ~enb & (v[:, 2] > .95) & (v[:, 0] * k < .24) & (rb > .03); obj[m] = tope * (1 - sm(di, a, r))[m]
    m = ~np.isnan(obj); act = W[:, [ix[n] for n in BR]].sum(1); mas = m & (act < obj); men = m & (act > obj)
    dest = np.where(enb, 1, 0)
    quita(BR, np.where(men, 1 - obj / np.maximum(act, 1e-9), 0), ['clav' + s, 'pecho', 'torax'])
    fr = np.where(mas, (obj - act) / np.maximum(1 - act, 1e-9), 0); q = W * fr[:, None]; q[:, [ix[n] for n in BR]] = 0; W -= q; r = W[:, [ix[n] for n in BR]] + np.stack([1e-9 * (th < 1), 1e-9 * (th >= 1), 0 * th], 1); W[:, [ix[n] for n in BR]] += r / r.sum(1, keepdims=True) * q.sum(1)[:, None]
    lj = th > 1.35; W[:, ix['ante' + s]] += np.where(lj, W[:, ix['brazo' + s]], 0); W[:, ix['brazo' + s]] *= ~lj
    # escápula: se lleva hombro, espalda alta y clavícula
    esc = lado & es('manguito', 'delt_post', 'delt_lat', 'delt_ant'); quita(['pecho', 'torax'], np.where(esc, .85, 0), ['clav' + s])
    quita(['clav' + s], 1 - sm(np.where(lado, np.abs(v[:, 0]), 0), .03, .13) * np.where(es('pecho', 'dorsal', 'serrato', 'oblicuos', 'recto', 'lumbares'), .55, 1), ['pecho', 'torax'])
    # el abdomen no sigue al muslo
    MU = ['muslo' + s, 'pierna' + s]; ab = es('recto', 'oblicuos', 'lumbares') | ((v[:, 2] > .93)); quita(MU, np.where(ab, sm(v[:, 2], .86, .92), 0), ['pelvis', 'lumbar'])
    # cadera: glúteo repartido por altura; isquios y aductores nacen en la pelvis
    tc = t_de('cadera', 'rodilla', k); obj = np.full(N, np.nan); mu = lado & (v[:, 2] > .5) & (v[:, 2] < 1.02)
    m = mu & es('gluteo'); obj[m] = (.8 * (1 - sm(v[:, 2], .79, .95)))[m]
    m = mu & es('isquios', 'aductores'); obj[m] = np.maximum(sm(tc, -.02, .2), 0)[m]; m = mu & (np.abs(v[:, 0]) < .03) & (v[:, 2] > .8) & (v[:, 2] < .9); obj[m] = .1
    m = ~np.isnan(obj); act = W[:, [ix[n] for n in MU]].sum(1); quita(MU, np.where(m & (act > obj), 1 - obj / np.maximum(act, 1e-9), 0), ['pelvis'])
    fr = np.where(m & (act < obj), (obj - act) / np.maximum(1 - act, 1e-9), 0); q = W * fr[:, None]; q[:, [ix[n] for n in MU]] = 0; W -= q; W[:, ix['muslo' + s]] += q.sum(1)
    dedos |= sum(W[:, ix[n]] for n in names if n[:3] in ('ded', 'pul') and n.endswith(s)) > .15
W = suave(W, 7, ~dedos); W /= W.sum(1, keepdims=True); out = {n: W[:, i].copy() for n, i in ix.items()}
for s, k in (('L', 1), ('R', -1)):
    h = np.minimum(out['pecho'] + out['torax'] + out['clav' + s], out['brazo' + s]); tr = out['pecho'] + out['torax'] + out['clav' + s] + 1e-9; out['hombroH' + s] = 2 * h; out['brazo' + s] = out['brazo' + s] - h
    for n in ('pecho', 'torax', 'clav' + s): out[n] = out[n] * (1 - h / tr)
    for nom, a, b in (('codoH', 'brazo', 'ante'), ('caderaH', 'pelvis', 'muslo'), ('rodillaH', 'muslo', 'pierna')):
        a = a if a == 'pelvis' else a + s; b += s; h = np.minimum(out[a], out[b]); out[nom + s] = 2 * h; out[a] = out[a] - h; out[b] = out[b] - h
    for hueso, a, c in (('brazo', 'hombro', 'codo'), ('muslo', 'cadera', 'rodilla')): # T: solo dirección, sin giro
        t = sm(t_de(a, c, k), .1, .85); w = out[hueso + s]; out[hueso + 'T' + s] = w * (1 - t); out[hueso + s] = w * t
    t = np.clip(t_de('codo', 'muneca', k), 0, 1); w = out['ante' + s]; out['anteT1' + s] = w * np.where(t < .55, t / .55, (1 - t) / .45); out['anteT2' + s] = w * np.where(t < .55, 0, (t - .55) / .45); out['ante' + s] = w * np.where(t < .55, 1 - t / .55, 0)
# manos: tres falanges por dedo, cada una con su articulación
hz = np.load('../out/huesos.npz'); nmb = list(map(str, pz['nombres'])); tope = lambda p, d, w=.004: p[(p @ d) > (p @ d).max() - w].mean(0); JJ = {}
D5 = ['first', 'second', 'third', 'fourth', 'fifth']; fal = lambda a, i: hz['%s_phalanx_of_%s_finger_of_hand.l' % (a, D5[i])] if '%s_phalanx_of_%s_finger_of_hand.l' % (a, D5[i]) in hz.files else None
pf_, pv_ = pz['f'], pz['v']; me = {i: x for i, x in enumerate(nmb) if 'metacarpal' in x}; palma = []; met1 = None
for i, x in me.items():
    q = pv_[np.unique(pf_[pz['i'] == i])]
    if x.startswith('First'): met1 = q
    else: palma.append(q)
for i, x in enumerate(nmb):
    if any(c in x for c in ('Scaphoid', 'Lunate', 'Triquetr', 'Pisiform', 'Trapezium', 'Trapezoid', 'Capitate', 'Hamate')): palma.append(pv_[np.unique(pf_[pz['i'] == i])])
nubes = {'mano': np.concatenate(palma), 'pul0': met1, 'pul1': fal('Proximal', 0), 'pul2': fal('Distal', 0)}
for i in range(1, 5):
    for j, a in enumerate(('Proximal', 'Middle', 'Distal')): nubes['d%d%d' % (i, j + 1)] = fal(a, i)
for k_, q in nubes.items():
    if k_ == 'mano': continue
    ce = q.mean(0); dr = np.linalg.svd(q - ce, full_matrices=False)[2][0]; dr = dr * np.sign(dr @ (J['muneca'] - ce)); JJ[k_] = tope(q, dr).tolist()
ks = list(nubes); fam = np.array([k_[:2] for k_ in ks]); DD = np.stack([cKDTree(nubes[k_]).query(av)[0] for k_ in ks], 1)
for s in 'LR':
    old = out['mano' + s] + sum(out.pop(n + s) for n in ('ded1', 'ded2', 'ded3', 'pul1', 'pul2')); C5 = [f_ for f_ in dict.fromkeys(fam) if f_ != 'ma']
    cerca = np.stack([DD[:, fam == f_].min(1) for f_ in C5], 1); mio = np.array(C5)[np.argmin(cerca, 1)]; vale = (fam[None] == 'ma') | (fam[None] == mio[:, None]); d_ = np.where(vale, DD, 9); q = np.exp(-((d_ - d_.min(1, keepdims=True)) / .0028)); q /= q.sum(1, keepdims=True)
    jp, dp = ks.index('pul0'), (np.array(JJ['pul1']) - JJ['pul0']); tp = sm(((av - JJ['pul0']) @ dp) / (dp @ dp), .0, .75); q[:, 0] += q[:, jp] * (1 - tp); q[:, jp] *= tp
    q = suave(q, 3, old > .3)
    for j, k_ in enumerate(ks): out[k_ + s] = old * q[:, j]
json.dump(JJ, open('../out/dedos.json', 'w'))
nn = list(out); M = np.stack([out[n] for n in nn], 1); M[M < .004] = 0
o = np.argsort(-M, 1)[:, :4]; w = np.take_along_axis(M, o, 1); p = 1 - w.sum(1) / M.sum(1); print('peso perdido max', round(float(p.max()), 3), 'medio', round(float(p.mean()), 4)); w /= w.sum(1, keepdims=True)
w8 = np.floor(w * 255 + .5).astype(int); w8[:, 0] += 255 - w8.sum(1)
np.savez('../out/pesos.npz', o=o.astype('u1'), w=w8.astype('u1'), nn=np.array(nn)); np.savez('../out/etiqueta.npz', g=g)
