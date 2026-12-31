// Cuerpo articulado: malla única con huesos «planos». Cada hueso guarda su giro respecto a la
// postura de partida y dónde está su articulación; los brazos y las piernas se resuelven por IK.
import * as T from './three.js'; import { AGARRE as AG } from './agarre.js';
const V = (x, y, z) => new T.Vector3(x, y, z), Q = () => new T.Quaternion();
const suave = y => { y = Math.min(1, Math.max(0, y)); return y * y * (3 - 2 * y); }, SUBE = 28, RUEDA = 22; // grados que sube y rueda la clavícula con el brazo arriba del todo
const rad = Math.PI / 180;
export const eul = (x = 0, y = 0, z = 0) => Q().setFromEuler(new T.Euler(x * rad, y * rad, z * rad, 'YXZ'));
// Base ortonormal a partir de la dirección del hueso y su eje de bisagra
const base = (d, h) => { const y = d.clone().normalize(), z = h.clone().addScaledVector(y, -h.dot(y)).normalize(), x = V().crossVectors(y, z); return new T.Matrix4().makeBasis(x, y, z); };
const giro = (d0, h0, d1, h1) => Q().setFromRotationMatrix(base(d1, h1).multiply(base(d0, h0).transpose()));
// Dos segmentos: punto intermedio según hacia dónde apunta la articulación (polo)
export function ik(A, T1, a, b, polo) {
  const d = V().subVectors(T1, A), L = Math.min(d.length(), (a + b) * .9995), u = d.normalize(), c = (a * a + L * L - b * b) / (2 * a * L), s = Math.sqrt(Math.max(0, 1 - c * c));
  const p = polo.clone().addScaledVector(u, -polo.dot(u)).normalize();
  return { M: A.clone().addScaledVector(u, a * c).addScaledVector(p, a * s), F: A.clone().addScaledVector(u, L), p, u };
}
export function cargar(buf) {
  const n = new Uint32Array(buf, 0, 1)[0], H = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, n)));
  let o = 4 + n; const lee = (C, len, B = C.BYTES_PER_ELEMENT) => { const a = new C(buf, o, len); o += len * B; o += (4 - o % 4) % 4; return a; };
  const ps = lee(Uint16Array, H.nv * 3), nr = lee(Int8Array, H.nv * 3), uv = lee(Uint16Array, H.nv * 2), si = lee(Uint8Array, H.nv * 4), sw = lee(Uint8Array, H.nv * 4), ix = lee(Uint16Array, H.ni);
  const pos = new Float32Array(H.nv * 3); for (let i = 0; i < pos.length; i++) { const k = i % 3; pos[i] = H.lo[k] + ps[i] / 65535 * (H.hi[k] - H.lo[k]); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(pos, 3)); g.setAttribute('normal', new T.BufferAttribute(nr, 3, true)); g.setAttribute('uv', new T.BufferAttribute(uv, 2, true)); g.setAttribute('skinIndex', new T.BufferAttribute(si, 4)); g.setAttribute('skinWeight', new T.BufferAttribute(sw, 4, true)); g.setIndex(new T.BufferAttribute(ix, 1));
  // correcciones de forma: desplazamiento y normal por vértice; el 4.º valor dice cuál (3, la cara)
  const ci = lee(Uint16Array, H.nc), cd = lee(Int16Array, H.nc * 3), cn = lee(Int8Array, H.nc * 3), cq = lee(Uint8Array, H.nc), aC = new Float32Array(H.nv * 4), aN = new Float32Array(H.nv * 3);
  for (let i = 0; i < H.nc; i++) { const j = ci[i]; for (let k = 0; k < 3; k++) { aC[j * 4 + k] = cd[i * 3 + k] / 32767 * H.esc; aN[j * 3 + k] = cn[i * 3 + k] / 63; } aC[j * 4 + 3] = cq[i]; }
  g.setAttribute('aCor', new T.BufferAttribute(aC, 4)); g.setAttribute('aCorN', new T.BufferAttribute(aN, 3));
  // formas del hombro según hacia dónde va el brazo: en una textura, 2 puntos por forma (desplazamiento y normal).
  // aForma dice en qué fila está cada vértice (positivo, lado izquierdo; negativo, derecho; 0, no cambia)
  const hi = lee(Uint16Array, H.nh), hs = lee(Uint8Array, H.nh), ha = lee(Uint8Array, H.nh), hd = lee(Int16Array, H.nh * H.kh * 3), hn = lee(Int8Array, H.nh * H.kh * 3), col = 32 * H.kh, fil = Math.ceil((H.nh + 1) / 16), D = new Float32Array(col * fil * 4), aF = new Float32Array(H.nv);
  for (let i = 0; i < H.nh; i++) { aF[hi[i]] = hs[i] === 1 ? i + 1 : -i - 1; for (let k = 0; k < H.kh; k++) { const o = ((i + 1) * H.kh * 2 + k * 2) * 4, e = (i * H.kh + k) * 3; for (let c = 0; c < 3; c++) { D[o + c] = hd[e + c] / 32767 * H.escH; D[o + 4 + c] = hn[e + c] / 63; } D[o + 3] = ha[i] / 255; } }
  g.setAttribute('aForma', new T.BufferAttribute(aF, 1));
  const sk = new T.Skeleton([new T.Bone()]).computeBoneTexture(), Datos = sk.boneTexture.constructor, formas = new Datos(D, col, fil, sk.boneTexture.format, sk.boneTexture.type); formas.needsUpdate = true; sk.dispose(); // la clase de textura de datos, que three.js no trae suelta aquí
  // qué parte de la piel se mezcla con cuaterniones dobles: del pecho para arriba y los brazos enteros
  const bz = H.huesos.map(n => /^(clav|brazo|hombro|codo|ante|mano|pul|d\d)/.test(n)), kd = new Float32Array(H.nv);
  for (let i = 0; i < H.nv; i++) { let w = 0; for (let k = 0; k < 4; k++) if (bz[si[i * 4 + k]]) w += sw[i * 4 + k] / 255; const y = Math.min(1, Math.max(0, (pos[i * 3 + 1] - .98) / .14)); kd[i] = Math.max(y * y * (3 - 2 * y), Math.min(1, w * 4)); }
  g.setAttribute('aDoble', new T.BufferAttribute(kd, 1));
  const J = Object.fromEntries(Object.entries(H.J).map(([k, p]) => [k, V(...p)]));
  return { g, J, huesos: H.huesos, formas };
}
const PIVOTE = { pelvis: 'pelvis', lumbar: 'lumbar', torax: 'torax', pecho: 'pecho', cuello: 'cuello', cabeza: 'cabeza', clav: 'clav', brazo: 'hombro', brazoT: 'hombro', hombroH: 'hombro', codoH: 'codo', ante: 'codo', anteT1: 'codo', anteT2: 'codo', mano: 'muneca', muslo: 'cadera', musloT: 'cadera', caderaH: 'cadera', rodillaH: 'rodilla', pierna: 'rodilla', pie: 'tobillo', punta: 'bola' };
for (const d of ['pul0', 'pul1', 'pul2', ...[1, 2, 3, 4].flatMap(i => [1, 2, 3].map(j => `d${i}${j}`))]) PIVOTE[d] = d;
const FALANGES = [...[1, 2, 3, 4].flatMap(i => [[`d${i}1`, 'mano'], [`d${i}2`, `d${i}1`], [`d${i}3`, `d${i}2`]]), ['pul0', 'mano'], ['pul1', 'pul0'], ['pul2', 'pul1']];
// Hueso con el que se mezcla cada uno en la piel (ya puesto cuando le toca a él)
const VECINO = { lumbar: 'pelvis', torax: 'lumbar', pecho: 'torax', cuello: 'pecho', cabeza: 'cuello', clav: 'pecho', hombroH: 'clav', brazoT: 'hombroH', brazo: 'brazoT', codoH: 'brazo', ante: 'codoH', anteT1: 'ante', anteT2: 'anteT1', mano: 'anteT2', caderaH: 'pelvis', musloT: 'caderaH', muslo: 'musloT', rodillaH: 'muslo', pierna: 'rodillaH', pie: 'pierna', punta: 'pie', ...Object.fromEntries(FALANGES) };
export class Cuerpo {
  constructor({ g, J, huesos }, material) {
    this.J = J; this.idx = Object.fromEntries(huesos.map((n, i) => [n, i])); this.bones = huesos.map(() => { const b = new T.Bone(); b.matrixAutoUpdate = false; b.matrixWorldAutoUpdate = false; return b; });
    this.piv = huesos.map(n => { const s = /[LR]$/.test(n) ? n.at(-1) : '', k = s ? n.slice(0, -1) : n; return this.bind(PIVOTE[k], s); });
    this.vecino = huesos.map(n => { const s = /[LR]$/.test(n) ? n.at(-1) : '', v = VECINO[s ? n.slice(0, -1) : n]; return v ? this.idx[v] ?? this.idx[v + s] : -1; });
    this.mesh = new T.SkinnedMesh(g, material); this.mesh.frustumCulled = false;
    this.mesh.bind(new T.Skeleton(this.bones, this.piv.map(p => new T.Matrix4().makeTranslation(-p.x, -p.y, -p.z))), new T.Matrix4()); this.mesh.bindMode = 'detached';
    // giro y traslado de cada hueso en cuaternión doble: la piel los mezcla sin perder volumen (piel.js)
    this.dq = new Float32Array(huesos.length * 8); this.R = {}; this.P = {}; this.forma = [new Float32Array(7), new Float32Array(7)]; const D = (a, b) => a.distanceTo(b);
    this.L = { brazo: D(J.hombro, J.codo), ante: D(J.codo, J.muneca), muslo: D(J.cadera, J.rodilla), pierna: D(J.rodilla, J.tobillo) };
  }
  bind(j, s) { const p = this.J[j].clone(); if (s === 'R') p.x *= -1; return p; }
  // Pone un hueso: giro respecto al reposo y lugar de su articulación
  pon(n, q, p) { this.R[n] = q; this.P[n] = p; const i = this.idx[n]; if (i != null) {
    this.bones[i].matrixWorld.makeRotationFromQuaternion(q).setPosition(p);
    const t = this.piv[i].clone().applyQuaternion(q).negate().add(p), d = this.dq, o = i * 8, v = this.vecino[i];
    if (v >= 0) { const w = v * 8; if (q.x * d[w] + q.y * d[w + 1] + q.z * d[w + 2] + q.w * d[w + 3] < 0) q = new T.Quaternion(-q.x, -q.y, -q.z, -q.w); } // mismo signo que el hueso de al lado
    d[o] = q.x; d[o + 1] = q.y; d[o + 2] = q.z; d[o + 3] = q.w;
    d[o + 4] = .5 * (t.x * q.w + t.y * q.z - t.z * q.y); d[o + 5] = .5 * (t.y * q.w + t.z * q.x - t.x * q.z); d[o + 6] = .5 * (t.z * q.w + t.x * q.y - t.y * q.x); d[o + 7] = -.5 * (t.x * q.x + t.y * q.y + t.z * q.z);
  } }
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
        // La clavícula y el omóplato acompañan al brazo: a partir de 50° suben con él, como en un hombro de verdad
        const m = p.mano[s], qC = p.clav?.[s] || Q(), abajo = V().subVectors(this.bind('codo', s), this.bind('hombro', s)).normalize(); let A, r;
        const ya = Math.asin(Math.min(1, Math.max(-1, V(1, 0, 0).applyQuaternion(qC).y * k))) / rad; // lo que ya la sube la propia postura
        const ejeC = V().subVectors(this.bind('hombro', s), this.bind('clav', s)).normalize(); // rueda sobre su eje: el hombro no se mueve
        const prueba = e => { this.pon('clav' + s, this.R.pecho.clone().multiply(eul(0, 0, k * Math.max(0, e * SUBE - Math.max(0, ya)))).multiply(qC).multiply(Q().setFromAxisAngle(ejeC, -k * e * RUEDA * rad)), this.arrastra('pecho', 'clav', s)); A = this.arrastra('clav' + s, 'hombro', s); r = ik(A, typeof m.en === 'function' ? m.en(A) : m.en, this.L.brazo, this.L.ante, m.polo); };
        const alza = () => suave((V().subVectors(r.M, A).normalize().applyQuaternion(this.R.pecho.clone().invert()).angleTo(abajo) / rad - 50) / 105);
        prueba(0); let e = alza(); if (e > 0) { prueba(e); e = (e + alza()) / 2; prueba(e); }
        const dU = V().subVectors(r.M, A), dF = V().subVectors(r.F, r.M);
        const h0 = V(1, 0, 0), dU0 = V().subVectors(this.bind('codo', s), this.bind('hombro', s)), dF0 = V().subVectors(this.bind('muneca', s), this.bind('codo', s));
        const h = V().crossVectors(r.u, r.p); // eje de la bisagra: el codo apunta al polo
        const RU = giro(dU0, h0, dU, h), RF = giro(dF0, h0, dF, h), RC = this.R['clav' + s];
        const sw = Q().setFromUnitVectors(dU0.clone().applyQuaternion(RC).normalize(), dU.clone().normalize()).multiply(RC);
        this.pon('hombroH' + s, RC.clone().slerp(sw, .5), A); this.pon('brazoT' + s, sw, A); this.pon('brazo' + s, RU, A);
        this.pon('codoH' + s, RU.clone().slerp(RF, .5), r.M); this.pon('ante' + s, RF, r.M);
        // mano: dirección de los dedos y hacia dónde mira la palma
        const c = m.puno ?? 1, marcoM = (f, n) => giro(f, n, m.dedos, m.palma), abre = () => marcoM(V().subVectors(this.bind('nudillo', s), this.bind('muneca', s)), V(0, 0, 1)), cierra = () => marcoM(V(k * AG.d[0], AG.d[1], AG.d[2]), V(k * AG.n[0], AG.n[1], AG.n[2]));
        const RM = c <= .46 ? abre() : c >= .7 ? cierra() : abre().slerp(cierra(), suave((c - .46) / .24)); // de mano abierta a puño, sin saltos
        const eje = dF.clone().normalize(), rel = RM.clone().multiply(RF.clone().invert()), co = rel.x * eje.x + rel.y * eje.y + rel.z * eje.z;
        // giro del antebrazo, de -70° a 290° (el recorrido real va de 0 a 190): así no salta de un lado a otro al pasar de 180
        let tg = 2 * Math.atan2(co, rel.w) * k; const vu = 2 * Math.PI; tg = ((tg - 110 * rad + Math.PI) % vu + vu) % vu - Math.PI + 110 * rad; const tw = f => Q().setFromAxisAngle(eje, k * tg * f);
        this.pon('anteT1' + s, tw(.5).multiply(RF), r.M); this.pon('anteT2' + s, tw(1).multiply(RF), r.M); this.pon('mano' + s, RM, r.F);
        // cada falange lleva el giro ya calculado para rodear la barra; con la mano abierta solo una parte
        for (const [n, a] of FALANGES) { const q = AG.Q[n], g = Q().set(q[0], k * q[1], k * q[2], q[3]); this.pon(n + s, this.R[a + s].clone().multiply(c === 1 ? g : Q().slerp(g, c)), this.arrastra(a + s, PIVOTE[n], s)); }
        // formas del hombro que tocan: por la altura del brazo y si va por el costado o por delante
        const ca = dU.clone().normalize().applyQuaternion(this.R.pecho.clone().invert()), an = ca.angleTo(dU0) / rad, fr = suave(Math.atan2(ca.z, Math.max(.05, ca.x * k)) / (Math.PI / 2)), F = this.forma[s === 'L' ? 0 : 1], sube = (a, b) => Math.min(1, Math.max(0, (an - a) / (b - a)));
        const alto = sube(118, 154), medio = sube(82, 118) - alto, bajo = sube(14, 82) - medio - alto; this.an = an;
        // giro del brazo sobre su eje (0 con el codo hacia atrás, unos 90 con el antebrazo hacia arriba)
        const gb = RU.clone().multiply(sw.clone().invert()), ub = dU.clone().normalize(), giroB = 2 * Math.atan2(gb.x * ub.x + gb.y * ub.y + gb.z * ub.z, gb.w) / rad * k, gg = ((giroB + 180) % 360 + 360) % 360 - 180; this.gb = gg;
        const gi = suave((-gg - 5) / 62); F[0] = bajo * (1 - fr) * (1 - gi); F[5] = bajo * (1 - fr) * gi; F[1] = medio * (1 - fr); F[2] = alto; F[3] = bajo * fr; F[4] = medio * fr; F[6] = sube(20, 80); // la última quita la sombra grabada en la axila
      }
      { // pierna
        const m = p.pie[s], A = this.arrastra('pelvis', 'cadera', s), tob = m.en.clone(), r = ik(A, tob, this.L.muslo, this.L.pierna, m.polo), dU = V().subVectors(r.M, A), dF = V().subVectors(r.F, r.M), h = V().crossVectors(r.u, r.p), h0 = V(-1, 0, 0);
        const dU0 = V().subVectors(this.bind('rodilla', s), this.bind('cadera', s)), dF0 = V().subVectors(this.bind('tobillo', s), this.bind('rodilla', s)), RU = giro(dU0, h0, dU, h), RF = giro(dF0, h0, dF, h), RP = this.R.pelvis;
        const sw = Q().setFromUnitVectors(dU0.clone().applyQuaternion(RP).normalize(), dU.clone().normalize()).multiply(RP);
        this.pon('caderaH' + s, RP.clone().slerp(sw, .5), A); this.pon('musloT' + s, sw, A); this.pon('muslo' + s, RU, A); this.pon('rodillaH' + s, RU.clone().slerp(RF, .5), r.M); this.pon('pierna' + s, RF, r.M);
        this.pon('pie' + s, m.giro, r.F); this.pon('punta' + s, m.giro.clone().multiply(eul(m.punta || 0)), this.arrastra('pie' + s, 'bola', s));
      }
    }
  }
}
