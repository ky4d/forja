// Cuerpo articulado: malla única con huesos «planos». Cada hueso guarda su giro respecto a la
// postura de partida y dónde está su articulación; los brazos y las piernas se resuelven por IK.
import * as T from 'three'; import { AGARRE as AG } from './agarre.js';
const V = (x, y, z) => new T.Vector3(x, y, z), Q = () => new T.Quaternion();
const rad = Math.PI / 180, ANG = 112; // ángulo del brazo en el que se esculpió la corrección intermedia
export const eul = (x = 0, y = 0, z = 0) => Q().setFromEuler(new T.Euler(x * rad, y * rad, z * rad, 'YXZ'));
// Base ortonormal a partir de la dirección del hueso y su eje de bisagra
const base = (d, h) => { const y = d.clone().normalize(), z = h.clone().addScaledVector(y, -h.dot(y)).normalize(), x = V().crossVectors(y, z); return new T.Matrix4().makeBasis(x, y, z); };
const giro = (d0, h0, d1, h1) => Q().setFromRotationMatrix(base(d1, h1).multiply(base(d0, h0).transpose()));
// Dos segmentos: punto intermedio según hacia dónde apunta la articulación (polo)
function ik(A, T1, a, b, polo) {
  const d = V().subVectors(T1, A), L = Math.min(d.length(), (a + b) * .9995), u = d.normalize(), c = (a * a + L * L - b * b) / (2 * a * L), s = Math.sqrt(Math.max(0, 1 - c * c));
  const p = polo.clone().addScaledVector(u, -polo.dot(u)).normalize();
  return { M: A.clone().addScaledVector(u, a * c).addScaledVector(p, a * s), F: A.clone().addScaledVector(u, L), p, u };
}
export async function cargar(url) {
  const buf = await (await fetch(url)).arrayBuffer(), n = new Uint32Array(buf, 0, 1)[0], H = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, n)));
  let o = 4 + n; const lee = (C, len, B = C.BYTES_PER_ELEMENT) => { const a = new C(buf, o, len); o += len * B; o += (4 - o % 4) % 4; return a; };
  const ps = lee(Uint16Array, H.nv * 3), nr = lee(Int8Array, H.nv * 3), uv = lee(Uint16Array, H.nv * 2), si = lee(Uint8Array, H.nv * 4), sw = lee(Uint8Array, H.nv * 4), ix = lee(Uint16Array, H.ni);
  const pos = new Float32Array(H.nv * 3); for (let i = 0; i < pos.length; i++) { const k = i % 3; pos[i] = H.lo[k] + ps[i] / 65535 * (H.hi[k] - H.lo[k]); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(pos, 3)); g.setAttribute('normal', new T.BufferAttribute(nr, 3, true)); g.setAttribute('uv', new T.BufferAttribute(uv, 2, true)); g.setAttribute('skinIndex', new T.BufferAttribute(si, 4)); g.setAttribute('skinWeight', new T.BufferAttribute(sw, 4, true)); g.setIndex(new T.BufferAttribute(ix, 1));
  // correcciones de forma: desplazamiento y normal por vértice; el 4.º valor dice cuál (1 y 2 axilas, 3 cara)
  const ci = lee(Uint16Array, H.nc), cd = lee(Int16Array, H.nc * 3), cn = lee(Int8Array, H.nc * 3), cq = lee(Uint8Array, H.nc), aC = new Float32Array(H.nv * 4), aN = new Float32Array(H.nv * 3);
  for (let i = 0; i < H.nc; i++) { const j = ci[i]; for (let k = 0; k < 3; k++) { aC[j * 4 + k] = cd[i * 3 + k] / 32767 * H.esc; aN[j * 3 + k] = cn[i * 3 + k] / 63; } aC[j * 4 + 3] = cq[i]; }
  g.setAttribute('aCor', new T.BufferAttribute(aC, 4)); g.setAttribute('aCorN', new T.BufferAttribute(aN, 3));
  // hombro a media altura y con el brazo por encima de la cabeza (1 izquierda, 2 derecha)
  for (const [nom, nn, es] of [['aMedio', H.nm, H.esc3], ['aAlto', H.nh, H.esc2]]) {
  const di = lee(Uint16Array, nn), dd = lee(Int16Array, nn * 3), dn = lee(Int8Array, nn * 3), dq = lee(Uint8Array, nn), bC = new Float32Array(H.nv * 4), bN = new Float32Array(H.nv * 3);
  for (let i = 0; i < nn; i++) { const j = di[i]; for (let k = 0; k < 3; k++) { bC[j * 4 + k] = dd[i * 3 + k] / 32767 * es; bN[j * 3 + k] = dn[i * 3 + k] / 63; } bC[j * 4 + 3] = dq[i]; }
  g.setAttribute(nom, new T.BufferAttribute(bC, 4)); g.setAttribute(nom + 'N', new T.BufferAttribute(bN, 3));
  }
  const J = Object.fromEntries(Object.entries(H.J).map(([k, p]) => [k, V(...p)]));
  return { g, J, huesos: H.huesos };
}
const PIVOTE = { pelvis: 'pelvis', lumbar: 'lumbar', torax: 'torax', pecho: 'pecho', cuello: 'cuello', cabeza: 'cabeza', clav: 'clav', brazo: 'hombro', brazoT: 'hombro', hombroH: 'hombro', codoH: 'codo', ante: 'codo', anteT1: 'codo', anteT2: 'codo', mano: 'muneca', muslo: 'cadera', musloT: 'cadera', caderaH: 'cadera', rodillaH: 'rodilla', pierna: 'rodilla', pie: 'tobillo', punta: 'bola' };
for (const d of ['pul0', 'pul1', 'pul2', ...[1, 2, 3, 4].flatMap(i => [1, 2, 3].map(j => `d${i}${j}`))]) PIVOTE[d] = d;
const FALANGES = [...[1, 2, 3, 4].flatMap(i => [[`d${i}1`, 'mano'], [`d${i}2`, `d${i}1`], [`d${i}3`, `d${i}2`]]), ['pul0', 'mano'], ['pul1', 'pul0'], ['pul2', 'pul1']];
export class Cuerpo {
  constructor({ g, J, huesos }, material) {
    this.J = J; this.idx = Object.fromEntries(huesos.map((n, i) => [n, i])); this.bones = huesos.map(() => { const b = new T.Bone(); b.matrixAutoUpdate = false; b.matrixWorldAutoUpdate = false; return b; });
    this.piv = huesos.map(n => { const s = /[LR]$/.test(n) ? n.at(-1) : '', k = s ? n.slice(0, -1) : n; return this.bind(PIVOTE[k], s); });
    this.mesh = new T.SkinnedMesh(g, material); this.mesh.frustumCulled = false;
    this.mesh.bind(new T.Skeleton(this.bones, this.piv.map(p => new T.Matrix4().makeTranslation(-p.x, -p.y, -p.z))), new T.Matrix4()); this.mesh.bindMode = 'detached';
    this.R = {}; this.P = {}; this.cor = [0, 0, 0]; this.alto = [0, 0]; this.medio = [0, 0]; const D = (a, b) => a.distanceTo(b);
    this.L = { brazo: D(J.hombro, J.codo), ante: D(J.codo, J.muneca), muslo: D(J.cadera, J.rodilla), pierna: D(J.rodilla, J.tobillo) };
  }
  bind(j, s) { const p = this.J[j].clone(); if (s === 'R') p.x *= -1; return p; }
  // Pone un hueso: giro respecto al reposo y lugar de su articulación
  pon(n, q, p) { this.R[n] = q; this.P[n] = p; const i = this.idx[n]; if (i != null) this.bones[i].matrixWorld.makeRotationFromQuaternion(q).setPosition(p); }
  // Lugar de una articulación arrastrada por un hueso ya puesto
  arrastra(n, j, s = '') { const i = this.idx[n]; return this.bind(j, s).sub(this.piv[i]).applyQuaternion(this.R[n]).add(this.P[n]); }
  /* p: { pelvis:[x,y,z], giro:Q, tronco:{lumbar,torax,pecho,cuello,cabeza: Q relativos}, clav:{L,R: Q},
          mano:{L,R:{ en:V, polo:V, palma:V, dedos:V, puno }}, pie:{L,R:{ en:V, polo:V, giro:Q, punta }} } */
  posar(p) {
    this.pon('pelvis', p.giro.clone(), p.pelvis.clone());
    let pa = 'pelvis'; for (const n of ['lumbar', 'torax', 'pecho', 'cuello', 'cabeza']) { this.pon(n, this.R[pa].clone().multiply(p.tronco[n] || Q()), this.arrastra(pa, n)); pa = n; }
    if (p.alPecho) p.alPecho(this);
    for (const s of ['L', 'R']) {
      const k = s === 'L' ? 1 : -1, X = V(1, 0, 0);
      { // brazo
        this.pon('clav' + s, this.R.pecho.clone().multiply(p.clav?.[s] || Q()), this.arrastra('pecho', 'clav', s));
        const m = p.mano[s], A = this.arrastra('clav' + s, 'hombro', s), r = ik(A, typeof m.en === 'function' ? m.en(A) : m.en, this.L.brazo, this.L.ante, m.polo), dU = V().subVectors(r.M, A), dF = V().subVectors(r.F, r.M);
        const h0 = V(1, 0, 0), dU0 = V().subVectors(this.bind('codo', s), this.bind('hombro', s)), dF0 = V().subVectors(this.bind('muneca', s), this.bind('codo', s));
        const h = V().crossVectors(r.u, r.p); // eje de la bisagra: el codo apunta al polo
        const RU = giro(dU0, h0, dU, h), RF = giro(dF0, h0, dF, h), RC = this.R['clav' + s];
        const sw = Q().setFromUnitVectors(dU0.clone().applyQuaternion(RC).normalize(), dU.clone().normalize()).multiply(RC);
        this.pon('brazoT' + s, sw, A); this.pon('brazo' + s, RU, A); this.pon('hombroH' + s, RC.clone().slerp(sw, .5), A);
        this.pon('codoH' + s, RU.clone().slerp(RF, .5), r.M); this.pon('ante' + s, RF, r.M);
        // mano: dirección de los dedos y hacia dónde mira la palma
        const c = m.puno ?? 1, f0 = c < .5 ? V().subVectors(this.bind('nudillo', s), this.bind('muneca', s)) : V(k * AG.d[0], AG.d[1], AG.d[2]), n0 = c < .5 ? V(0, 0, 1) : V(k * AG.n[0], AG.n[1], AG.n[2]), RM = giro(f0, n0, m.dedos, m.palma);
        const eje = dF.clone().normalize(), rel = RM.clone().multiply(RF.clone().invert()), pr = eje.clone().multiplyScalar(rel.x * eje.x + rel.y * eje.y + rel.z * eje.z), tw = new T.Quaternion(pr.x, pr.y, pr.z, rel.w).normalize(); if (tw.w < 0) tw.set(-tw.x, -tw.y, -tw.z, -tw.w);
        this.pon('anteT1' + s, Q().slerp(tw, .5).multiply(RF), r.M); this.pon('anteT2' + s, tw.clone().multiply(RF), r.M); this.pon('mano' + s, RM, r.F);
        // cada falange lleva el giro ya calculado para rodear la barra; con la mano abierta solo una parte
        for (const [n, a] of FALANGES) { const q = AG.Q[n], g = Q().set(q[0], k * q[1], k * q[2], q[3]); this.pon(n + s, this.R[a + s].clone().multiply(c === 1 ? g : Q().slerp(g, c)), this.arrastra(a + s, PIVOTE[n], s)); }
        // cuánto se ha separado el brazo del costado: activa la corrección de la axila
        const ca = dU.clone().normalize().applyQuaternion(this.R.pecho.clone().invert()), an = ca.angleTo(dU0) / rad, fr = Math.min(1, Math.max(0, (ca.z - .35) / .4)), x = Math.min(1, Math.max(0, (an - 8) / 72)) * (1 - fr * .85); const o = s === 'L' ? 0 : 1, su = y => { y = Math.min(1, Math.max(0, y)); return y * y * (3 - 2 * y); }, al = su((an - ANG) / (154 - ANG)), me = su((an - 80) / (ANG - 80)) * (1 - al); this.an = an; this.cor[o] = x * (1 - me - al); const de = 1 - fr; this.medio[o] = me * de; this.alto[o] = al * de; this.delante = fr; // esculpidas con el brazo por el costado: con el brazo al frente sobran
      }
      { // pierna
        const m = p.pie[s], A = this.arrastra('pelvis', 'cadera', s), tob = m.en.clone(), r = ik(A, tob, this.L.muslo, this.L.pierna, m.polo), dU = V().subVectors(r.M, A), dF = V().subVectors(r.F, r.M), h = V().crossVectors(r.u, r.p), h0 = V(-1, 0, 0);
        const dU0 = V().subVectors(this.bind('rodilla', s), this.bind('cadera', s)), dF0 = V().subVectors(this.bind('tobillo', s), this.bind('rodilla', s)), RU = giro(dU0, h0, dU, h), RF = giro(dF0, h0, dF, h), RP = this.R.pelvis;
        const sw = Q().setFromUnitVectors(dU0.clone().applyQuaternion(RP).normalize(), dU.clone().normalize()).multiply(RP);
        this.pon('musloT' + s, sw, A); this.pon('muslo' + s, RU, A); this.pon('caderaH' + s, RP.clone().slerp(sw, .5), A); this.pon('rodillaH' + s, RU.clone().slerp(RF, .5), r.M); this.pon('pierna' + s, RF, r.M);
        this.pon('pie' + s, m.giro, r.F); this.pon('punta' + s, m.giro.clone().multiply(eul(m.punta || 0)), this.arrastra('pie' + s, 'bola', s));
      }
    }
  }
}
