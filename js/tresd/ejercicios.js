// Ejercicios de la prueba. pose(t) con t de 0 (inicio) a 1 (final del recorrido) devuelve la postura
import * as T from './three.js'; import { eul } from './cuerpo.js'; import { AGARRE as AG } from './agarre.js'; import { tensa } from './material.js';
const V = (x, y, z) => new T.Vector3(x, y, z), mix = (a, b, t) => a + (b - a) * t, lados = f => ({ L: f(1), R: f(-1) });
// Muñeca para que la barra pase por el hueco del puño: dedos (sentido de la mano) y palma (hacia dónde mira)
const agarre = (punto, dedos, palma, extra = {}) => { const d = dedos.clone().normalize(), n = palma.clone().addScaledVector(d, -palma.dot(d)).normalize(); return { en: punto.clone().addScaledVector(d, -AG.c[0]).addScaledVector(n, -AG.c[1]), dedos, palma, ...extra }; };
const D = Math.PI / 180, sua = x => { x = Math.min(1, Math.max(0, x)); return x * x * (3 - 2 * x); };
// Desplaza todo el tronco ya puesto
const mueve = (c, y, z) => { for (const n of ['pelvis', 'lumbar', 'torax', 'pecho', 'cuello', 'cabeza']) { const q = c.P[n].clone(); q.y += y; q.z += z; c.pon(n, c.R[n], q); } };
// Dónde queda el hombro con la clavícula de esa postura
const hombro = (c, p, s = 'L') => c.bind('hombro', s).sub(c.bind('clav', s)).applyQuaternion(c.R.pecho.clone().multiply(p.clav[s])).add(c.arrastra('pecho', 'clav', s));
const largo = c => (c.L.brazo + c.L.ante) * .996;
// Pie apoyado en la punta: el talón sube girando sobre la bola del pie, que no se mueve del suelo
const talon = (c, k, x, z, a, ab = 0) => { const g = eul(a, k * ab), b = c.J.bola.clone(), v = c.J.tobillo.clone().sub(b); v.x *= k; return { en: V(x * k, b.y, z).add(v.applyQuaternion(g)), giro: g, punta: -a }; };
const llano = (x, z = -.035, ab = 6, px = .3) => lados(k => ({ en: V(k * x, .078, z), polo: V(k * px, 0, 1), giro: eul(0, k * ab) }));
const recto = (l = -1, t = 1, p = -1, u = -3, b = -1) => ({ lumbar: eul(l), torax: eul(t), pecho: eul(p), cuello: eul(u), cabeza: eul(b) });
// Altura (o avance) de la pelvis para que la pierna quede casi recta con el tobillo en e
const alta = (C, x, q = eul(3), z = -.02, f = .9992) => { const h = C.J.cadera.clone().sub(C.J.pelvis).applyQuaternion(q), L = (C.L.muslo + C.L.pierna) * f; return .078 + Math.sqrt(L * L - (h.x - x) ** 2 - (z + h.z + .035) ** 2) - h.y; };
const enBarra = function (m) { m.barra.position.copy(this.barra); };
// Mancuerna en el hueco del puño, con el mango a lo largo del eje del agarre
const enManos = function (m, C) { for (const s of ['L', 'R']) { const k = s === 'L' ? 1 : -1, d = V(k * AG.d[0], AG.d[1], AG.d[2]), n = V(k * AG.n[0], AG.n[1], AG.n[2]), x = V().crossVectors(d, n).multiplyScalar(k), q = C.R['mano' + s], g = m['pesa' + s]; g.position.copy(d.clone().multiplyScalar(AG.c[0]).addScaledVector(n, AG.c[1]).addScaledVector(x, AG.c[2]).applyQuaternion(q).add(C.P['mano' + s])); g.quaternion.copy(q).multiply(new T.Quaternion().setFromUnitVectors(V(1, 0, 0), x.multiplyScalar(k))); } };
// Bajada del cable a la torre: las placas suben lo que recorre la carga
const placas = (u, sube, y1) => { u.pila.position.y = sube; if (u.bajada) tensa(u.bajada, V(0, .5 + sube, u.pila.position.z), V(0, y1, u.pila.position.z)); };
// Sentado en máquina de pierna: rodilla fija en el eje y espinilla girando a grados (0 colgando, 90 recta al frente)
const pierna = (c, a, alza = .02) => lados(k => { const s = k > 0 ? 'L' : 'R', h = c.arrastra('pelvis', 'cadera', s), r = h.clone().add(V(k * .012, alza, Math.sqrt(1 - alza * alza)).normalize().multiplyScalar(c.L.muslo)), e = V(0, -Math.cos(a * D), Math.sin(a * D)); return { en: r.clone().addScaledVector(e, c.L.pierna), polo: V(0, 1, .9), giro: eul(-a * .92), rod: r, e }; });
const palanca = function (m, C) { const u = m[this.material].userData, { rod, e } = this.pata, f = V(0, e.z, -e.y), g = this.curl ? -.082 : .088, L = C.L.pierna - .055, y = Math.atan2(e.z, -e.y); u.palanca.position.set(0, rod.y, rod.z); u.palanca.rotation.x = -y; u.rodillo.position.set(0, -L, g); u.eje.position.set(.03, -L, g); tensa(u.palanca.children[0], V(.235, 0, 0), V(.235, -L, g)); tensa(u.poste, V(.235, .44, .36), V(.235, rod.y, rod.z));
  for (const k of [1, -1]) { const [q, x] = this.agarres[k > 0 ? 'L' : 'R']; tensa(u['asa' + k], q.clone().addScaledVector(x, -.075), q.clone().addScaledVector(x, .075)); tensa(u['sop' + k], q.clone().addScaledVector(x, x.z > 0 ? .07 : -.07), V(k * .12, .46, q.z + .07)); } placas(u, this.sube * .34); };
const sentada = (t, curl) => { const p = { giro: eul(-12), pelvis: V(0, .665, 0), tronco: recto(1, 1, 2, 4, 3), clav: lados(k => eul(0, 0, k * -3)), mano: {}, pie: {} }; return p; };
const sentado = function (t, a) { const p = sentada(); p.alPecho = c => { const L = pierna(c, a); this.pata = L.L; this.sube = t; Object.assign(p.pie, L); this.agarres = {}; for (const s of ['L', 'R']) { const k = s === 'L' ? 1 : -1, q = V(k * .262, .615, .03), h = hombro(c, p, s), d = q.clone().sub(h).setX(0).normalize(); this.agarres[s] = [q, V(0, d.z, -d.y)]; p.mano[s] = agarre(q, d, V(-k, 0, 0), { polo: V(k * .5, 0, -1) }); } }; return p; };
// Cuerda: del cable salen dos cabos, cada uno pasa por un puño y acaba en su tope
const conCuerda = function (m) { const u = m[this.material].userData, A = this.agarres, sale = s => A[s][0].clone().addScaledVector(A[s][1], .055), c = sale('L').add(sale('R')).multiplyScalar(.5), K = c.clone().addScaledVector(u.polea.clone().sub(c).normalize(), .19), l = K.distanceTo(u.polea); for (const s of ['L', 'R']) { const [q, x] = A[s], f = q.clone().addScaledVector(x, -.062); tensa(u['c1' + s], K, sale(s)); tensa(u['c2' + s], sale(s), f); u['tope' + s].position.copy(f); u['tope' + s].quaternion.setFromUnitVectors(V(0, 1, 0), x); } tensa(u.cable, K, u.polea); this.l0 = Math.min(this.l0 ?? l, l); placas(u, l - this.l0, 2.06); };
const ponBanco = (m, x, z, ry = 0) => { m.banco.position.set(x, 0, z); m.banco.rotation.y = ry; };
const SUELO = .012; // grosor de la esterilla
const boca = (h = 0) => ({ giro: eul(-90), pelvis: V(0, .118 + SUELO + h, 0) }); // tumbado boca arriba, con la cabeza hacia atrás
// Barra sobre la parte alta de la espalda; con z se desplaza el cuerpo para llevarla a ese punto
const enEspalda = (ej, p, c, z) => { const b = c.R.pecho, w = V(0, 1.408, -.118).sub(c.J.pecho).applyQuaternion(b).add(c.P.pecho); if (z != null) { mueve(c, 0, z - w.z); w.z = z; } ej.barra = w; const up = V(0, 1, .3).applyQuaternion(b), fr = V(0, -.3, 1).applyQuaternion(b); Object.assign(p.mano, lados(k => agarre(w.clone().add(V(k * .4, 0, 0)), up, fr, { polo: V(k * .7, -1, -.4).applyQuaternion(b) }))); };
// Remo invertido: cuerpo recto que gira sobre los talones; g es el ángulo con el suelo
const BAJA = { y: .86, z: 0, ty: .092, tz: 0 }, enTabla = (g, s, d) => V(0, BAJA.ty + s * Math.sin(g) + d * Math.cos(g), BAJA.tz - s * Math.cos(g) + d * Math.sin(g));
{ let a = .2, b = 1.2; for (let i = 0; i < 40; i++) { const m = (a + b) / 2; enTabla(m, 1.215, .19).y < BAJA.y - .015 ? a = m : b = m; } BAJA.g1 = a; BAJA.tz = -enTabla(a, 1.215, .19).z; a = .05; b = BAJA.g1; for (let i = 0; i < 40; i++) { const m = (a + b) / 2, h = enTabla(m, 1.305, .009); Math.hypot(h.y - BAJA.y, h.z, .11) > .617 ? a = m : b = m; } BAJA.g0 = a; }
// La misma postura por el otro lado, para los ejercicios que alternan: t negativo
const espejo = p => { const v = a => V(-a.x, a.y, a.z), q = a => new T.Quaternion(a.x, -a.y, -a.z, a.w), m = o => Object.fromEntries(Object.entries(o).map(([n, x]) => [n, typeof x === 'function' ? A => v(x(v(A))) : x?.isQuaternion ? q(x) : x?.isVector3 ? v(x) : x])), par = o => ({ L: m({ x: o.R }).x?.isQuaternion ? q(o.R) : m(o.R), R: o.L.isQuaternion ? q(o.L) : m(o.L) }); return { ...p, giro: q(p.giro), pelvis: v(p.pelvis), clav: par(p.clav), pie: par(p.pie), mano: par(p.mano) }; };
// Brazos sueltos a los lados, sin peso
const sueltos = lados(k => ({ en: A => A.clone().add(V(k * .06, -.522, .05)), dedos: V(k * .02, -1, .12), palma: V(-k, 0, 0), polo: V(k * .25, 0, -1), puno: .3 }));
// Plancha alta: cuerpo recto a f grados del suelo, apoyado en las puntas
const alto = (C, f, x = .07) => { const pie = lados(k => ({ ...talon(C, k, x, -.92, 74 - f * .55), polo: V(k * .1, -1, .1) })), e = pie.L.en, g = eul(90 - f + 1), h = C.J.cadera.clone().sub(C.J.pelvis).applyQuaternion(g), L = (C.L.muslo + C.L.pierna) * .9992, l = Math.sqrt(L * L - (h.x - e.x) ** 2); return { giro: g, pelvis: V(0, e.y + l * Math.sin(f * D) - h.y, e.z + l * Math.cos(f * D) - h.z), pie, mano: {} }; };
// Pierna estirada tumbado boca arriba, a grados sobre la horizontal
const estirada = (c, s, a, x = 0) => { const L = (c.L.muslo + c.L.pierna) * .998; return { en: c.arrastra('pelvis', 'cadera', s).add(V(x, Math.sin(a * D) * L, Math.cos(a * D) * L)), polo: V(0, Math.cos(a * D), -Math.sin(a * D)), giro: eul(-90 - a + 22) }; };
// A cuatro patas sobre la esterilla: rodillas bajo la cadera y manos bajo los hombros
const cuatro = () => ({ giro: eul(77), pelvis: V(0, .485 + SUELO, -.25), tronco: recto(1, 1, 0, -12, -8), clav: lados(k => eul(0, k * -4, 0)), mano: {}, pie: {} });
const manoSuelo = (c, p, s) => { const k = s === 'L' ? 1 : -1, h = hombro(c, p, s); return { en: V(k * .185, .058 + SUELO, h.z - .02), dedos: V(k * .06, 0, 1), palma: V(0, -1, 0), polo: V(k * .5, .1, -1), puno: .06 }; };
// Pierna a partir de la cadera: a = muslo hacia atrás desde la vertical, b = espinilla, f = pie
const atras = (c, s, a, b, f) => { const k = s === 'L' ? 1 : -1, h = c.arrastra('pelvis', 'cadera', s), u = V(0, -Math.cos(a * D), -Math.sin(a * D)), v = V(0, -Math.cos(b * D), -Math.sin(b * D)); return { en: h.clone().addScaledVector(u, c.L.muslo).addScaledVector(v, c.L.pierna), polo: u.clone().sub(v).add(V(0, -.02, .02)), giro: eul(f) }; };
export { agarre, V, mix, lados, D, sua, mueve, hombro, largo, talon, llano, recto, alta, SUELO, boca, sueltos, alto, estirada, cuatro, manoSuelo, atras };
export const EJ = {
  sentadilla: { grupo: 'Pierna', cuadro: [1.95, 1.25], nombre: 'Sentadilla con barra', musculos: { cuadriceps: 1, gluteo: 1, aductores: .45, isquios: .35, lumbares: .45, gluteo_med: .4, recto: .2, soleo: .25 }, material: 'barra', camara: [35, 8, 2.75, .82], fuerza: [.25, .55, .8, 1],
    fases: [[.5, 0, 'Arriba'], [1.7, 1, 'Baja controlando, rodillas afuera'], [.3, 1, 'Aguanta'], [1.2, 0, 'Sube con fuerza, pecho alto']],
    pose(t, C) {
      const inc = mix(3, 38, t), p = { giro: eul(inc), pelvis: V(0, mix(.866, .415, t), 0), tronco: { lumbar: eul(mix(-1, -4, t)), torax: eul(mix(-1, -2, t)), pecho: eul(mix(0, -2, t)), cuello: eul(mix(-2, -10, t)), cabeza: eul(mix(0, -12, t)) },
        clav: lados(k => eul(0, k * 16, k * 6)), pie: lados(k => ({ en: V(k * .175, .078, -.035), polo: V(k * .52, 0, 1), giro: eul(0, k * 12) })) };
      p.alPecho = c => enEspalda(this, p, c, .035); // la barra baja en vertical sobre el medio pie
      p.mano = {}; return p;
    }, coloca: enBarra },
  press: { grupo: 'Empuje', cuadro: [1.85, 1.5], centroZ: .22, nombre: 'Press de banca', musculos: { pecho: 1, pecho_sup: .7, triceps: .55, delt_ant: .55, serrato: .25 }, material: 'banco', camara: [52, 24, 2.5, .62], fuerza: [.35, .55, .75, 1],
    fases: [[.4, 0, 'Brazos extendidos'], [1.6, 1, 'Baja al pecho, codos a 45–60°'], [.25, 1, 'Toca sin rebotar'], [1.1, 0, 'Empuja hacia arriba']],
    pose(t) {
      const p = { giro: eul(-90 + 6), pelvis: V(0, .555, .5), tronco: { lumbar: eul(-7), torax: eul(-6), pecho: eul(4), cuello: eul(6), cabeza: eul(4) }, clav: lados(k => eul(0, k * mix(6, 16, t), k * -4)),
        pie: lados(k => ({ en: V(k * .3, .078, .8), polo: V(k * .45, 1, .5), giro: eul(0, k * 10) })), mano: {} };
      p.alPecho = c => { const arr = V(0, 1.375, 0).sub(c.J.pecho), aba = V(0, 1.235, .152).sub(c.J.pecho); for (const x of [arr, aba]) x.applyQuaternion(c.R.pecho).add(c.P.pecho); const w = V(0, mix(arr.y + .5, aba.y + .02, t), mix(arr.z + .02, aba.z, t)); this.barra = w;
        for (const s of ['L', 'R']) { const k = s === 'L' ? 1 : -1; p.mano[s] = agarre(w.clone().add(V(k * .4, 0, 0)), V(0, 1, -.28), V(0, .28, 1), { polo: V(k * .8, -.75, .55) }); } };
      return p;
    }, coloca(m) { m.barra.position.copy(this.barra); ponBanco(m, 0, 0); } },
  laterales: { grupo: 'Empuje', cuadro: [1.95, 1.75], nombre: 'Elevaciones laterales', musculos: { delt_lat: 1, delt_ant: .4, delt_post: .35, trap_sup: .4, manguito: .3, serrato: .2 }, material: 'mancuernas', camara: [22, 6, 2.75, .92], fuerza: [.2, 1, .9, .5],
    fases: [[.4, 0, 'Brazos abajo'], [1.1, 1, 'Sube hasta la altura del hombro'], [.35, 1, 'Aguanta arriba'], [1.6, 0, 'Baja despacio']],
    pose(t, C) {
      const a = mix(9, 86, t) * Math.PI / 180, f = 18 * Math.PI / 180, p = { giro: eul(5), pelvis: V(0, alta(C, .12, eul(5)), -.02), tronco: { lumbar: eul(-1), torax: eul(1), pecho: eul(-1), cuello: eul(-3), cabeza: eul(-1) }, clav: lados(k => eul(0, 0, k * mix(-1, 15, t))),
        pie: lados(k => ({ en: V(k * .12, .078, -.035), polo: V(k * .3, 0, 1), giro: eul(0, k * 6) })), mano: {} }; this.pesas = {};
      for (const s of ['L', 'R']) { const k = s === 'L' ? 1 : -1, d = V(k * Math.sin(a) * Math.cos(f), -Math.cos(a), Math.sin(a) * Math.sin(f) + .1 * (1 - t)).normalize(), pal = V(-k * Math.cos(a) * Math.cos(f), -Math.sin(a), -Math.cos(a) * Math.sin(f)).normalize();
        p.mano[s] = { en: A => A.clone().addScaledVector(d, .528), dedos: d, palma: pal, polo: V(k * .15, mix(0, .35, t), -1), puno: 1 }; }
      return p;
    }, coloca: enManos },
  militar: { grupo: 'Empuje', nombre: 'Press militar con mancuernas', cuadro: [2.3, 1.4], musculos: { delt_ant: 1, delt_lat: 1, triceps: .55, pecho_sup: .3, trap_sup: .4, serrato: .35, recto: .25 }, material: 'mancuernas', camara: [28, 5, 2.9, 1.08], fuerza: [.45, 1, .7, .55],
    fases: [[.35, 0, 'Mancuernas junto a los hombros'], [1.1, 1, 'Empuja arriba, abdomen firme'], [.3, 1, 'Encima de las orejas'], [1.5, 0, 'Baja controlando']],
    pose(t, C) {
      return { giro: eul(3), pelvis: V(0, alta(C, .13), -.02), tronco: recto(-3, 0, -1), clav: lados(k => eul(0, 0, k * mix(2, 32, t))), pie: llano(.13),
        mano: lados(k => ({ en: A => A.clone().add(V(k * (mix(.12, .02, t) + .05 * Math.sin(Math.PI * t)), mix(.075, .537, t), mix(.07, .0, t))), dedos: V(k * (mix(-.05, -.08, t) - .1 * Math.sin(Math.PI * t)), 1, mix(-.04, .02, t)), palma: V(k * mix(-.25, 0, t), .04, 1), polo: V(k * 1, -.55, mix(.75, .45, t)) })) };
    }, coloca: enManos },
  flexiones: { grupo: 'Empuje', nombre: 'Flexiones', cuadro: [1.15, 1.95], musculos: { pecho: 1, triceps: 1, pecho_sup: .5, delt_ant: .5, serrato: .4, recto: .4, oblicuos: .25 }, material: 'nada', camara: [62, 16, 2.6, .34], fuerza: [.35, .6, .8, 1],
    fases: [[.35, 0, 'Cuerpo recto como una tabla'], [1.4, 1, 'Baja en bloque, codos a 45°'], [.2, 1, 'Pecho cerca del suelo'], [1, 0, 'Empuja el suelo y sube']],
    pose(t, C) {
      const f = mix(19.4, 4.4, t), a = 74 - f * .55, pie = lados(k => ({ ...talon(C, k, .07, -.92, a), polo: V(k * .1, -1, .1) })), e = pie.L.en, g = eul(90 - f + 1), h = C.J.cadera.clone().sub(C.J.pelvis).applyQuaternion(g), L = (C.L.muslo + C.L.pierna) * .9992;
      return { giro: g, pelvis: V(0, e.y + L * Math.sin(f * D) - h.y, e.z + L * Math.cos(f * D) - h.z), tronco: recto(0, 0, mix(2, -1, t), -10, -8), clav: lados(k => eul(0, k * mix(-9, 12, t), 0)), pie,
        mano: lados(k => ({ en: V(k * .275, .058, .435), dedos: V(k * .12, .0, 1), palma: V(0, -1, 0), polo: V(k * .75, mix(.3, .8, t), -1), puno: .06 })) };
    }, coloca() {} },
  fondos: { grupo: 'Empuje', nombre: 'Fondos en paralelas', cuadro: [2.15, 1.35], musculos: { triceps: 1, pecho: 1, delt_ant: .55, pecho_sup: .3, serrato: .25, trap_med: .25 }, material: 'paralelas', camara: [48, 8, 2.9, .98], fuerza: [.35, .6, .85, 1],
    fases: [[.4, 0, 'Brazos estirados, hombros abajo'], [1.5, 1, 'Baja con el tronco algo inclinado'], [.25, 1, 'Hombros casi a la altura del codo'], [1.1, 0, 'Empuja hasta estirar los brazos']],
    pose(t) {
      const p = { giro: eul(mix(8, 30, t)), pelvis: V(0, 1.1, 0), tronco: recto(1, 1, 1, mix(-4, -10, t), mix(-2, -8, t)), clav: lados(k => eul(0, k * mix(-4, 8, t), k * mix(-4, 6, t))), mano: {}, pie: {} };
      p.alPecho = c => { const B = 1.12, m = lados(k => agarre(V(k * .275, B, 0), V(k * .3, -.95, 0), V(-k * .95, -.3, 0), { polo: V(k * .3, .15, -1) })), h = hombro(c, p), w = m.L.en, dz = mix(.02, .19, t) - h.z, y0 = w.y + Math.sqrt(largo(c) ** 2 - (h.x - w.x) ** 2 - (w.z - .02) ** 2);
        mueve(c, mix(y0, B + .35, t) - h.y, dz); Object.assign(p.mano, m); const q = c.P.pelvis; Object.assign(p.pie, lados(k => ({ en: q.clone().add(V(k * .07, -.66, -.42)), polo: V(k * .12, -.3, 1), giro: eul(58) }))); };
      return p;
    }, coloca() {} },
  muerto: { grupo: 'Pierna', nombre: 'Peso muerto', cuadro: [1.95, 1.75], musculos: { gluteo: 1, isquios: 1, lumbares: 1, cuadriceps: .55, trap_med: .4, trap_sup: .35, dorsal: .35, aductores: .35, antebrazo: .4 }, material: 'barra', camara: [55, 8, 2.8, .82], fuerza: [.45, 1, .75, .55],
    fases: [[.5, 0, 'Espalda neutra, barra pegada'], [1.5, 1, 'Empuja el suelo con las piernas'], [.4, 1, 'De pie, glúteos apretados'], [1.6, 0, 'Baja con la cadera atrás']],
    pose(t) {
      const i = mix(64, 57, sua(t / .4)) - 54 * sua((t - .22) / .78), p = { giro: eul(i), pelvis: V(0, .8, 0), tronco: recto(mix(-3, -1, t), mix(-1, 1, t), mix(-1, -1, t), mix(-10, -3, t), mix(-12, -1, t)), clav: lados(k => eul(0, k * mix(-8, 4, t), k * -3)), pie: llano(.13, -.035, 10, .24), mano: {} };
      p.alPecho = c => { const b = V(0, mix(.227, this.fin ?? .7944, t), mix(.105, .122, sua(t * 1.4))), m = lados(k => agarre(b.clone().add(V(k * .25, 0, 0)), V(0, -1, .02), V(0, -.02, -1), { polo: V(k * .5, 0, -1) })), h = hombro(c, p), w = m.L.en, z = mix(.16, .0, sua(t * 1.05));
        mueve(c, w.y + Math.sqrt(largo(c) ** 2 - (h.x - w.x) ** 2 - (z - w.z) ** 2) - h.y, z - h.z); if (t === 1) { const f = alta(c, .13, c.R.pelvis, c.P.pelvis.z) - c.P.pelvis.y; if (Math.abs(f) > 2e-4) { this.fin = b.y + f; b.y += f; for (const q of Object.values(m)) q.en.y += f; mueve(c, f, 0); } } this.barra = b; Object.assign(p.mano, m); };
      return p;
    }, coloca: enBarra },
  rumano: { grupo: 'Pierna', nombre: 'Peso muerto rumano', cuadro: [1.95, 1.3], musculos: { isquios: 1, gluteo: 1, lumbares: .55, aductores: .35, trap_med: .3, dorsal: .25, antebrazo: .3 }, material: 'mancuernas', camara: [68, 7, 2.8, .84], fuerza: [.25, .6, .8, 1],
    fases: [[.4, 0, 'De pie, rodillas algo flexionadas'], [1.8, 1, 'Cadera atrás, espalda neutra'], [.25, 1, 'Nota el estiramiento detrás'], [1.3, 0, 'Sube empujando la cadera']],
    pose(t, C) {
      return { giro: eul(mix(4, 72, t)), pelvis: V(0, mix(alta(C, .12, eul(4), -.02, .997), .812, t), mix(-.02, -.21, t)), tronco: recto(-2, -1, -1, mix(-3, -9, t), mix(-1, -8, t)), clav: lados(k => eul(0, k * mix(2, -6, t), k * -3)), pie: llano(.12, -.035, 6, .16),
        mano: lados(k => ({ en: A => { const z = mix(.09, .1, t), x = k * .19, d = .538; return V(x, A.y - Math.sqrt(d * d - (z - A.z) ** 2 - (x - A.x) ** 2), z); }, dedos: V(0, -1, .02), palma: V(-k * .25, 0, -1), polo: V(k * .5, 0, -1) })) };
    }, coloca: enManos },
  zancada: { grupo: 'Pierna', nombre: 'Zancadas con mancuernas', cuadro: [1.95, 1.5], musculos: { cuadriceps: 1, gluteo: 1, gluteo_med: .45, aductores: .4, isquios: .35, soleo: .25, recto: .2 }, material: 'mancuernas', camara: [62, 7, 2.8, .84], fuerza: [.2, .65, .85, 1],
    fases: [[.4, 0, 'De pie, tronco recto'], [1.6, 1, 'Paso largo y baja en vertical'], [.25, 1, 'Rodilla trasera cerca del suelo'], [1.3, 0, 'Empuja con el pie de delante']],
    pose(t0, C) { // negativo: la otra pierna
      const t = Math.abs(t0), u = sua(t / .6), b = sua((t - .3) / .7), zd = mix(-.035, .5, u), a = 52 * sua((t - .12) / .88), zb = C.J.bola.z - C.J.tobillo.z - .035; // delante sale la izquierda; la derecha gira sobre la punta
      const p = { giro: eul(mix(3, 7, t)), pelvis: V(0, mix(alta(C, .1), .845, u) - .4 * b, mix(-.02, .075, u)), tronco: recto(-2, 0, -1), clav: lados(k => eul(0, 0, k * -1)),
        pie: { L: { en: V(.1, .078 + .09 * Math.sin(Math.PI * u) * (1 - b), zd), polo: V(.04, .05, 1), giro: eul(-14 * Math.sin(Math.PI * u) * (1 - b), 4) }, R: { ...talon(C, -1, .1, zb, a), polo: V(-.04, -.15, 1) } },
        mano: lados(k => ({ en: A => A.clone().add(V(k * .055, -.534, .02)), dedos: V(k * .03, -1, .03), palma: V(-k, 0, 0), polo: V(k * .2, 0, -1) })) };
      return t0 < 0 ? espejo(p) : p;
    }, coloca: enManos },
  empuje: { grupo: 'Pierna', nombre: 'Hip thrust con barra', cuadro: [1.25, 1.75], centroZ: .22, musculos: { gluteo: 1, isquios: .5, gluteo_med: .4, aductores: .35, cuadriceps: .3, recto: .25 }, material: 'banco', camara: [66, 10, 2.6, .4], fuerza: [.35, 1, 1, .6],
    fases: [[.35, 0, 'Escápulas en el borde del banco'], [1, 1, 'Empuja con los talones'], [.6, 1, 'Aprieta glúteos, mentón al pecho'], [1.3, 0, 'Baja controlando']],
    pose(t) {
      const p = { giro: eul(mix(-48, -89, t)), pelvis: V(0, .4, .2), tronco: { lumbar: eul(mix(2, 0, t)), torax: eul(2), pecho: eul(2), cuello: eul(mix(6, 16, t)), cabeza: eul(mix(6, 18, t)) }, clav: lados(k => eul(0, k * 2, k * -3)), pie: llano(.17, .6, 12, .3), mano: {} };
      p.alPecho = c => { const e = V(0, 1.29, -.115).sub(c.J.pecho).applyQuaternion(c.R.pecho).add(c.P.pecho); mueve(c, .437 - e.y, -.235 - e.z);
        const b = V(0, .865, .15).sub(c.J.pelvis).applyQuaternion(c.R.pelvis).add(c.P.pelvis); this.barra = b; const d = b.clone().sub(hombro(c, p)).setX(0).normalize(); Object.assign(p.mano, lados(k => agarre(b.clone().add(V(k * .32, 0, 0)), d, V(0, d.z, -d.y).multiplyScalar(-1), { polo: V(k * 1, .1, -.3) }))); };
      return p;
    }, coloca(m) { m.barra.position.copy(this.barra); m.banco.rotation.y = Math.PI / 2; m.banco.position.z = -.33; } },
  remo: { grupo: 'Tirón', nombre: 'Remo con barra', cuadro: [1.7, 1.75], musculos: { dorsal: 1, trap_med: 1, delt_post: .5, biceps: .5, lumbares: .45, antebrazo: .3, manguito: .3, isquios: .25 }, material: 'barra', camara: [58, 10, 2.7, .74], fuerza: [.3, 1, .95, .55],
    fases: [[.35, 0, 'Tronco inclinado, espalda neutra'], [1, 1, 'Lleva los codos atrás'], [.35, 1, 'Junta las escápulas'], [1.4, 0, 'Baja controlando']],
    pose(t) {
      const p = { giro: eul(54), pelvis: V(0, .785, -.17), tronco: recto(-3, -2, mix(0, -3, t), -10, -12), clav: lados(k => eul(0, k * mix(-10, 20, t), 0)), pie: llano(.14, -.035, 8, .2), mano: {} };
      p.alPecho = c => { const h = hombro(c, p), pan = V(0, 1.045, .138).sub(c.J.lumbar).applyQuaternion(c.R.lumbar).add(c.P.lumbar), x = .29; const y0 = h.y - Math.sqrt(largo(c) ** 2 - (x - h.x) ** 2 - .03 ** 2) - .068, b = V(0, mix(y0, pan.y, t), mix(h.z - .03, pan.z, t)); this.barra = b;
        Object.assign(p.mano, lados(k => agarre(b.clone().add(V(k * x, 0, 0)), V(0, -1, mix(.05, .12, t)), V(0, mix(-.05, -.12, t), -1), { polo: V(k * .45, .55, -1) }))); };
      return p;
    }, coloca: enBarra },
  dominadas: { grupo: 'Tirón', nombre: 'Dominadas', cuadro: [2.5, 1.35], musculos: { dorsal: 1, biceps: 1, trap_med: .5, antebrazo: .4, delt_post: .35, manguito: .3, recto: .3, pecho: .25 }, material: 'fija', camara: [152, 4, 3.2, 1.2], fuerza: [.35, 1, .95, .6],
    fases: [[.4, 0, 'Cuelga con el abdomen activo'], [1.2, 1, 'Lleva los codos abajo y atrás'], [.3, 1, 'Barbilla sobre la barra'], [1.7, 0, 'Baja hasta estirar los brazos']],
    pose(t) {
      const p = { giro: eul(mix(0, -14, t)), pelvis: V(0, 1.1, 0), tronco: recto(-1, mix(0, -3, t), mix(0, -4, t), mix(-3, 3, t), mix(-2, 4, t)), clav: lados(k => eul(0, k * mix(-2, 12, t), k * mix(26, 2, t))), mano: {}, pie: {} };
      p.alPecho = c => { const B = 2.16, x = .3, m = lados(k => agarre(V(k * x, B, 0), V(0, 1, mix(0, -.1, t)), V(0, mix(0, .1, t), 1), { polo: V(k * .55, -1, mix(.25, -.12, t)) })), h = hombro(c, p), w = m.L.en, z = mix(-.03, -.135, sua(t * 1.7));
        mueve(c, mix(w.y - Math.sqrt(largo(c) ** 2 - (h.x - w.x) ** 2 - (.03 + w.z) ** 2), B - .075, t) - h.y, z - h.z); Object.assign(p.mano, m); const q = c.P.pelvis; Object.assign(p.pie, lados(k => ({ en: q.clone().add(V(k * .075, mix(-.76, -.7, t), mix(-.2, -.24, t))), polo: V(k * .1, -.2, 1), giro: eul(48) }))); };
      return p;
    }, coloca() {} },
  curl: { grupo: 'Tirón', nombre: 'Curl de bíceps', cuadro: [1.95, 1.2], musculos: { biceps: 1, antebrazo: .5, delt_ant: .25 }, material: 'mancuernas', camara: [40, 6, 2.75, .92], fuerza: [.25, 1, .85, .6],
    fases: [[.3, 0, 'Palmas al frente, codos pegados'], [1, 1, 'Sube flexionando solo el codo'], [.3, 1, 'Aprieta el bíceps'], [1.7, 0, 'Baja despacio']],
    pose(t, C) {
      const a = mix(8, 136, t) * D, b = mix(-2, 7, t) * D, L = C.L;
      return { giro: eul(3), pelvis: V(0, alta(C, .12), -.02), tronco: recto(), clav: lados(k => eul(0, k * 4, k * -1)), pie: llano(.12),
        mano: lados(k => { const r = V(k * mix(.13, .05, t), -Math.cos(a), Math.sin(a)).normalize(); return { en: A => A.clone().add(V(k * .035, -Math.cos(b), Math.sin(b)).normalize().multiplyScalar(L.brazo)).addScaledVector(r, L.ante), dedos: r, palma: V(0, Math.sin(a), Math.cos(a)), polo: V(k * .12, 0, -1) }; }) };
    }, coloca: enManos },
  prensa: { grupo: 'Pierna', nombre: 'Prensa de piernas', cuadro: [1.7, 2.35], centroZ: .2, musculos: { cuadriceps: 1, gluteo: 1, aductores: .45, isquios: .4, gluteo_med: .3, soleo: .25 }, material: 'prensa', camara: [78, 8, 2.8, .68], fuerza: [.35, .6, .85, 1],
    fases: [[.35, 0, 'Piernas casi rectas, sin bloquear'], [1.7, 1, 'Baja hasta acercar las rodillas al pecho'], [.25, 1, 'Zona lumbar pegada al respaldo'], [1.2, 0, 'Empuja con todo el pie']],
    pose(t) {
      const g = eul(-52), p = { giro: g, pelvis: V(0, .43, -.1), tronco: recto(1, 1, 1, 8, 6), clav: lados(k => eul(0, 0, k * -4)), mano: {}, pie: {} }, w = Math.SQRT1_2;
      p.alPecho = c => { const h = c.arrastra('pelvis', 'cadera', 'L'), d = mix(.755, .43, t), e = V(0, h.y + (d + .05) * w, h.z + (d - .05) * w); this.carro = e.clone().add(V(0, w, w).multiplyScalar(.08)); Object.assign(p.pie, lados(k => ({ en: V(k * .13, e.y, e.z), polo: V(k * .32, 1, -.75), giro: eul(-135).multiply(eul(0, k * 9)) }))); this.agarres = {};
        for (const s of ['L', 'R']) { const k = s === 'L' ? 1 : -1, q = V(k * .3, .36, -.17), o = hombro(c, p, s), d2 = q.clone().sub(o).setX(0).normalize(); this.agarres[s] = [q, V(0, d2.z, -d2.y)]; p.mano[s] = agarre(q, d2, V(-k, 0, 0), { polo: V(k, .2, -.4) }); } };
      return p;
    }, coloca(m, C) { const u = m.prensa.userData, R = C.R.pelvis, f = V(0, 0, 1).applyQuaternion(R), y = V(0, 1, 0).applyQuaternion(R), P = C.P.pelvis; u.respaldo.position.copy(P).addScaledVector(y, .37).addScaledVector(f, -.192); u.respaldo.quaternion.copy(R).multiply(eul(90)); u.asiento.position.copy(P).add(V(0, -.165, .1)); u.asiento.quaternion.copy(eul(-14)); u.carro.position.copy(this.carro); u.carro.quaternion.copy(eul(-45)); for (const [i, s] of ['L', 'R'].entries()) { const [q, x] = this.agarres[s]; tensa(u.asas[i], q.clone().addScaledVector(x, -.1), q.clone().addScaledVector(x, .075)); const y = q.clone().addScaledVector(x, x.y > 0 ? -.1 : .075); tensa(u.sop[i], y, V(y.x * .9, .03, y.z - .03)); } } },
  extension: { grupo: 'Pierna', nombre: 'Extensión de cuádriceps', cuadro: [1.6, 1.75], musculos: { cuadriceps: 1 }, material: 'extension', camara: [62, 8, 2.7, .74], fuerza: [.25, 1, 1, .6],
    fases: [[.35, 0, 'Rodilla en el eje, rodillo sobre el tobillo'], [1.1, 1, 'Estira las rodillas'], [.5, 1, 'Aguanta un segundo arriba'], [1.6, 0, 'Baja despacio, sin soltar']],
    pose(t) { return sentado.call(this, t, mix(4, 82, t)); }, coloca: palanca },
  femoral: { grupo: 'Pierna', nombre: 'Curl femoral sentado', curl: true, cuadro: [1.6, 1.75], musculos: { isquios: 1, gemelos: .45 }, material: 'femoral', camara: [68, 6, 2.7, .74], fuerza: [.25, 1, 1, .6],
    fases: [[.35, 0, 'Muslos sujetos, piernas casi rectas'], [1.2, 1, 'Lleva los talones bajo el asiento'], [.35, 1, 'Aprieta detrás del muslo'], [1.7, 0, 'Vuelve despacio, casi hasta estirar']],
    pose(t) { return sentado.call(this, t, mix(78, -14, t)); }, coloca(m, C) { palanca.call(this, m, C); const u = m.femoral.userData, h = this.pata.rod, y = h.y + .115, z = h.z - .12; u.tope.position.set(0, y, z); tensa(u.barraTope, V(-.17, y, z), V(.235, y, z)); tensa(u.brazoTope, V(.235, .6, .27), V(.235, y, z)); } },
  gemelos: { grupo: 'Pierna', nombre: 'Elevación de gemelos en máquina', cuadro: [2.05, 1.4], musculos: { gemelos: 1, soleo: 1 }, material: 'gemelosM', camara: [138, 6, 2.9, .94], centroZ: .1, fuerza: [.35, 1, 1, .6],
    fases: [[.4, 0, 'Talones por debajo del escalón'], [.9, 1, 'Sube todo lo que puedas'], [.5, 1, 'Aprieta un segundo arriba'], [1.6, 0, 'Baja lento hasta estirar']],
    pose(t, C) {
      const pie = lados(k => { const q = talon(C, k, .1, .11, mix(-17, 40, t), 3); q.en.y += .12; return { ...q, polo: V(k * .1, 0, 1) }; }), g = eul(3), h = C.J.cadera.clone().sub(C.J.pelvis).applyQuaternion(g), e = pie.L.en, z = mix(.0, .045, t), L = (C.L.muslo + C.L.pierna) * .9992;
      const p = { giro: g, pelvis: V(0, e.y + Math.sqrt(L * L - (h.x - e.x) ** 2 - (z + h.z - e.z) ** 2) - h.y, z), tronco: recto(-1, 0, -1), clav: lados(k => eul(0, 0, k * 2)), pie, mano: {} };
      p.alPecho = c => { const o = hombro(c, p); this.hom = V(0, o.y + .066, o.z); this.agarres = {}; Object.assign(p.mano, lados(k => { const q = V(k * .235, this.hom.y - .005, o.z + .235); this.agarres[k > 0 ? 'L' : 'R'] = [q, V(1, 0, 0)]; return agarre(q, V(0, 1, .25), V(0, -.25, 1), { polo: V(k * .5, -1, -.1) }); })); };
      return p;
    }, coloca(m) { const u = m.gemelosM.userData; u.yugo.position.copy(this.hom); this.y0 ??= this.hom.y; if (this.hom.y < this.y0) this.y0 = this.hom.y; placas(u, this.hom.y - this.y0 + .01); } },
  contractora: { grupo: 'Empuje', nombre: 'Contractora de pecho', cuadro: [2.0, 1.6], musculos: { pecho: 1, pecho_sup: .5, delt_ant: .5, serrato: .3 }, material: 'contractora', camara: [32, 14, 2.8, .92], fuerza: [.35, 1, 1, .6],
    fases: [[.35, 0, 'Pecho abierto, espalda en el respaldo'], [1.2, 1, 'Junta los brazos por delante'], [.4, 1, 'Aprieta el pecho'], [1.7, 0, 'Abre despacio, sin pasarte']],
    pose(t) {
      const p = { giro: eul(-4), pelvis: V(0, .56, 0), tronco: recto(1, 1, 0, 2, 1), clav: lados(k => eul(0, k * mix(14, -12, t), k * -1)), pie: lados(k => ({ en: V(k * .17, .078, .36), polo: V(k * .3, .6, 1), giro: eul(0, k * 10) })), mano: {} };
      p.alPecho = c => { const a = mix(86, -9, t) * D, y = c.P.pecho.y; this.agarres = {}; this.giros = a; this.ejeB = V(.185, 0, -.02); const o = hombro(c, p); this.ejeB.y = o.y - .03; Object.assign(p.mano, lados(k => { const d = V(k * Math.sin(a), 0, Math.cos(a)), q = V(k * this.ejeB.x, this.ejeB.y, this.ejeB.z).addScaledVector(d, .565); this.agarres[k > 0 ? 'L' : 'R'] = [q, V(0, 1, 0)]; return agarre(q, d, V(-k * Math.cos(a), 0, Math.sin(a)), { polo: V(k * .55, -.8, -.5) }); })); };
      return p;
    }, coloca(m) { const u = m.contractora.userData; for (const s of ['L', 'R']) { const k = s === 'L' ? 1 : -1, b = u['brazo' + s]; b.position.set(k * this.ejeB.x, this.ejeB.y + .45, this.ejeB.z); b.rotation.y = k * this.giros; } u.arriba.position.y = this.ejeB.y + .54; placas(u, (86 * D - this.giros) * .2); } },
  triceps: { grupo: 'Empuje', nombre: 'Tríceps en polea con cuerda', cuadro: [2.5, 1.5], centroZ: .2, musculos: { triceps: 1, antebrazo: .3 }, material: 'cuerda', camara: [112, 6, 2.9, .98], fuerza: [.25, 1, 1, .6],
    fases: [[.3, 0, 'Codos pegados a los costados'], [1, 1, 'Estira solo los antebrazos'], [.35, 1, 'Separa la cuerda al final'], [1.5, 0, 'Sube despacio']],
    pose(t, C) {
      const p = { giro: eul(7), pelvis: V(0, alta(C, .12, eul(7), -.05) - .006, -.05), tronco: recto(-1, 0, -1, -3, -3), clav: lados(k => eul(0, 0, k * -2)), pie: lados(k => ({ ...llano(.12, -.035 + k * .06)[k > 0 ? 'L' : 'R'] })), mano: {} }, a = mix(104, 9, t) * D;
      p.alPecho = c => { this.agarres = {}; Object.assign(p.mano, lados(k => { const s = k > 0 ? 'L' : 'R', e = hombro(c, p, s).add(V(k * .035, -1, .1).normalize().multiplyScalar(c.L.brazo)), d = V(k * mix(-.27, .12, t), -Math.cos(a), Math.sin(a)).normalize(), en = e.addScaledVector(d, c.L.ante), n = V(-k, 0, 0).addScaledVector(d, k * d.x).normalize(), q = en.clone().addScaledVector(d, AG.c[0]).addScaledVector(n, AG.c[1]), x = V(0, Math.sin(a), Math.cos(a)); x.addScaledVector(d, -x.dot(d)).normalize(); this.agarres[s] = [q, V().crossVectors(d, n).multiplyScalar(-k).normalize()]; if (this.agarres[s][1].y + this.agarres[s][1].z < 0) this.agarres[s][1].negate(); return { en, dedos: d, palma: n, polo: V(k * .15, -.5, -1) }; })); };
      return p;
    }, coloca: conCuerda },
  jalon: { grupo: 'Tirón', nombre: 'Jalón al pecho', cuadro: [2.3, 1.55], centroZ: .2, musculos: { dorsal: 1, biceps: 1, trap_med: .5, delt_post: .4, antebrazo: .35, manguito: .3 }, material: 'jalon', camara: [138, 6, 3, 1.08], fuerza: [.3, 1, .95, .55],
    fases: [[.35, 0, 'Brazos estirados, muslos sujetos'], [1.2, 1, 'Codos abajo, pecho arriba'], [.35, 1, 'Barra a la clavícula'], [1.7, 0, 'Sube despacio']],
    pose(t) {
      const p = { giro: eul(mix(-5, -13, t)), pelvis: V(0, .56, 0), tronco: recto(1, mix(0, -2, t), mix(0, -3, t), mix(0, 4, t), mix(-4, 2, t)), clav: lados(k => eul(0, k * mix(-2, 12, t), k * mix(24, 0, t))), pie: lados(k => ({ en: V(k * .15, .078, .34), polo: V(k * .24, .6, 1), giro: eul(0, k * 8) })), mano: {} };
      p.alPecho = c => { const h = hombro(c, p), x = .34, z0 = h.z + .12, w = V(0, 1.335, .165).sub(c.J.pecho).applyQuaternion(c.R.pecho).add(c.P.pecho), y0 = h.y + Math.sqrt(largo(c) ** 2 - (x - h.x) ** 2 - .1 ** 2) + AG.c[0] - .006, b = this.barra = V(0, mix(y0, w.y, t), mix(z0, w.z, t) + .085 * Math.sin(Math.PI * t)); Object.assign(p.mano, lados(k => agarre(b.clone().add(V(k * x, 0, 0)), V(0, 1, mix(.1, .12, t)), V(0, mix(-.1, -.12, t), 1), { polo: V(k * .5, -1, mix(.25, -.25, t)) }))); };
      return p;
    }, coloca(m) { const u = m.jalon.userData, a = this.barra.clone().add(V(0, .07, 0)); u.barra.position.copy(this.barra); tensa(u.cable, a, u.polea); const l = a.distanceTo(u.polea); this.l0 = Math.min(this.l0 ?? l, l); placas(u, l - this.l0, 2.12); } },
  remoPolea: { grupo: 'Tirón', nombre: 'Remo en polea baja', cuadro: [1.65, 2.15], centroZ: .42, musculos: { dorsal: 1, trap_med: 1, biceps: .5, delt_post: .5, lumbares: .3, antebrazo: .3, manguito: .3 }, material: 'remoPolea', camara: [112, 10, 2.9, .68], fuerza: [.3, 1, .95, .55],
    fases: [[.35, 0, 'Espalda recta, brazos estirados'], [1.1, 1, 'Tira hacia el ombligo'], [.35, 1, 'Junta las escápulas'], [1.5, 0, 'Estira despacio, sin redondear']],
    pose(t) {
      const p = { giro: eul(mix(9, -4, t)), pelvis: V(0, .485, -.12), tronco: recto(0, 0, mix(1, -3, t), mix(-5, 0, t), mix(-5, 0, t)), clav: lados(k => eul(0, k * mix(-14, 18, t), k * -2)), pie: lados(k => ({ en: V(k * .13, .335, .625), polo: V(k * .2, 1, .2), giro: eul(-33, k * 4) })), mano: {} };
      p.alPecho = c => { const h = hombro(c, p), pan = V(0, 1.09, .15).sub(c.J.lumbar).applyQuaternion(c.R.lumbar).add(c.P.lumbar), x = .055, y0 = .74, z0 = h.z + Math.sqrt(largo(c) ** 2 - (h.y - y0) ** 2 - (h.x - x - AG.c[1]) ** 2) + AG.c[0] - .004, q = this.asa = V(0, mix(y0, pan.y, t), mix(z0, pan.z + .045, t)); this.agarres = {}; Object.assign(p.mano, lados(k => { const g = V(k * x, q.y, q.z); this.agarres[k > 0 ? 'L' : 'R'] = [g, V(0, 1, 0)]; return agarre(g, V(0, 0, 1), V(-k, 0, 0), { polo: V(k * mix(.35, .3, t), -.75, mix(-.3, -1, t)) }); })); };
      return p;
    }, coloca(m) { const u = m.remoPolea.userData, a = this.asa.clone().add(V(0, 0, .135)); u.asa.position.copy(this.asa); tensa(u.cable, a, u.polea); const l = a.distanceTo(u.polea); this.l0 = Math.min(this.l0 ?? l, l); placas(u, l - this.l0, 1.46); for (const k of [1, -1]) { const g = eul(-33); u['pie' + k].quaternion.copy(g); u['pie' + k].position.copy(V(0, -.089, .05).applyQuaternion(g)).add(V(k * .13, .335, .625)); } } },
  bulgara: { grupo: 'Pierna', nombre: 'Sentadilla búlgara', cuadro: [1.95, 1.75], centroZ: -.1, musculos: { cuadriceps: 1, gluteo: 1, gluteo_med: .5, aductores: .45, isquios: .4, soleo: .25, recto: .2 }, material: 'bancoPesas', camara: [64, 8, 2.8, .82], fuerza: [.3, .65, .85, 1],
    fases: [[.4, 0, 'Empeine sobre el banco, tronco firme'], [1.6, 1, 'Baja recto, el peso en la pierna de delante'], [.25, 1, 'Muslo casi paralelo al suelo'], [1.2, 0, 'Empuja con el talón de delante']],
    pose(t) {
      return { giro: eul(mix(5, 16, t)), pelvis: V(0, mix(.8, .495, t), mix(.03, -.06, t)), tronco: recto(-3, 0, -1, mix(-3, -6, t), mix(-1, -6, t)), clav: lados(k => eul(0, 0, k * -1)),
        pie: { L: { en: V(.1, .078, .29), polo: V(.14, .1, 1), giro: eul(0, 5) }, R: { en: V(-.1, .4325 + .052, -.53), polo: V(-.12, -1, .75), giro: eul(mix(150, 163, t)) } },
        mano: lados(k => ({ en: A => A.clone().add(V(k * .07, -.532, .01)), dedos: V(k * .04, -1, .02), palma: V(-k, 0, 0), polo: V(k * .2, 0, -1) })) };
    }, coloca(m, C) { ponBanco(m, 0, -.6, Math.PI / 2); enManos(m, C); } },
  inclinado: { grupo: 'Empuje', nombre: 'Press inclinado con mancuernas', cuadro: [1.75, 1.6], centroZ: -.12, musculos: { pecho_sup: 1, delt_ant: 1, pecho: .6, triceps: .55, serrato: .25 }, material: 'inclinado', camara: [48, 14, 2.7, .74], fuerza: [.35, .55, .75, 1],
    fases: [[.4, 0, 'Mancuernas arriba, sin chocarlas'], [1.6, 1, 'Baja a los lados del pecho'], [.25, 1, 'Codos por debajo de los hombros'], [1.1, 0, 'Empuja hasta casi juntarlas']],
    pose(t) {
      return { giro: eul(-57), pelvis: V(0, .53, -.05), tronco: recto(-1, -1, 1, 6, 4), clav: lados(k => eul(0, k * mix(-6, 15, t), k * mix(9, -3, t))), pie: lados(k => ({ en: V(k * .24, .078, .36), polo: V(k * .4, .6, 1), giro: eul(0, k * 12) })),
        mano: lados(k => ({ en: A => A.clone().add(V(k * (mix(-.012, .215, t) + .04 * Math.sin(Math.PI * t)), mix(.528, .085, t), mix(.075, .09, t))), dedos: V(k * mix(-.06, -.02, t), 1, mix(-.02, -.05, t)), palma: V(0, .05, 1), polo: V(k * .8, -1, .15) })) };
    }, coloca(m, C) { const u = m.inclinado.userData, R = C.R.pelvis, f = V(0, 0, 1).applyQuaternion(R), y = V(0, 1, 0).applyQuaternion(R), P = C.P.pelvis; u.respaldo.position.copy(P).addScaledVector(y, .4).addScaledVector(f, -.178); u.respaldo.quaternion.copy(R).multiply(eul(90)); u.asiento.position.copy(P).add(V(0, -.16, .11)); u.asiento.quaternion.copy(eul(-12)); tensa(u.pata, V(0, .04, u.asiento.position.z), u.asiento.position); tensa(u.apoyo, V(0, .04, -.72), P.clone().addScaledVector(y, .52).addScaledVector(f, -.2)); enManos(m, C); } },
  martillo: { grupo: 'Tirón', nombre: 'Curl martillo', cuadro: [1.95, 1.2], musculos: { biceps: 1, antebrazo: .75, delt_ant: .2 }, material: 'mancuernas', camara: [48, 6, 2.75, .92], fuerza: [.25, 1, .85, .6],
    fases: [[.3, 0, 'Palmas hacia el cuerpo, codos pegados'], [1, 1, 'Sube sin girar las muñecas'], [.3, 1, 'Pulgares hacia el hombro'], [1.7, 0, 'Baja despacio hasta estirar']],
    pose(t, C) {
      const a = mix(8, 126, t) * D, b = mix(-2, 5, t) * D, L = C.L;
      return { giro: eul(3), pelvis: V(0, alta(C, .12), -.02), tronco: recto(), clav: lados(k => eul(0, k * 4, k * -1)), pie: llano(.12),
        mano: lados(k => { const r = V(k * mix(.06, .03, t), -Math.cos(a), Math.sin(a)).normalize(); return { en: A => A.clone().add(V(k * .1, -Math.cos(b), Math.sin(b)).normalize().multiplyScalar(L.brazo)).addScaledVector(r, L.ante), dedos: r, palma: V(-k, 0, 0), polo: V(k * .15, 0, -1) }; }) };
    }, coloca: enManos },
  remoMano: { grupo: 'Tirón', nombre: 'Remo con mancuerna', cuadro: [1.35, 1.75], centroZ: .2, musculos: { dorsal: 1, trap_med: .7, biceps: .5, delt_post: .5, antebrazo: .3, manguito: .3, lumbares: .25 }, material: 'bancoPesa', camara: [68, 22, 2.6, .62], fuerza: [.25, 1, .95, .55],
    fases: [[.35, 0, 'Brazo estirado, espalda plana'], [1, 1, 'Lleva el codo hacia la cadera'], [.3, 1, 'Sin girar el tronco'], [1.5, 0, 'Baja controlando']],
    pose(t) {
      const p = { giro: eul(68), pelvis: V(0, .81, -.12), tronco: recto(0, 2, 1, -14, -10), clav: { L: eul(0, mix(-15, 16, t), 0), R: eul(0, 6, 0) }, mano: {}, pie: {} };
      p.alPecho = c => { const h = c.arrastra('pelvis', 'cadera', 'R'), y = .4325 + .06, K = V(-.1, y, h.z + Math.sqrt(c.L.muslo ** 2 - (h.y - y) ** 2 - (h.x + .1) ** 2)), o = hombro(c, p, 'R');
        p.pie.R = { en: K.clone().add(V(0, -.004, -c.L.pierna)), polo: V(0, -1, 1), giro: eul(172) }; p.pie.L = { en: V(.24, .078, -.13), polo: V(.45, 0, 1), giro: eul(0, 14) };
        p.mano.R = { en: V(-.17, .4325 + .058, o.z + .13), dedos: V(.05, 0, 1), palma: V(0, -1, 0), polo: V(-.7, .2, -1), puno: .06 };
        p.mano.L = { en: A => A.clone().add(V(mix(0, .045, t), mix(-.535, -.225, t), mix(.02, -.25, t))), dedos: V(0, -1, mix(.02, .06, t)), palma: V(-1, 0, 0), polo: V(.15, mix(0, 1, t), -1) }; };
      return p;
    }, coloca(m, C) { ponBanco(m, -.135, .23); enManos(m, C); } },
  facePull: { grupo: 'Tirón', nombre: 'Face pull', cuadro: [2.6, 1.85], centroZ: .42, musculos: { delt_post: 1, trap_med: 1, manguito: .7, delt_lat: .35, biceps: .3, trap_sup: .3 }, material: 'cuerdaCara', camara: [138, 12, 3, 1.12], fuerza: [.25, 1, 1, .55],
    fases: [[.35, 0, 'Brazos estirados, un paso atrás'], [1.1, 1, 'Tira hacia la frente, codos altos'], [.45, 1, 'Manos a los lados de la cabeza'], [1.6, 0, 'Vuelve despacio']],
    pose(t, C) {
      const p = { giro: eul(-2), pelvis: V(0, alta(C, .13, eul(-2), -.05) - .006, -.05), tronco: recto(1, 0, 0, 0, 0), clav: lados(k => eul(0, k * mix(-12, 17, t), k * mix(3, 5, t))), pie: lados(k => ({ ...llano(.13, -.035 + k * .06)[k > 0 ? 'L' : 'R'] })), mano: {} };
      p.alPecho = c => { this.agarres = {}; Object.assign(p.mano, lados(k => { const s = k > 0 ? 'L' : 'R', A = hombro(c, p, s), m = (a, b) => V(k * mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)).normalize(), U = m([-.12, .1, 1], [1, .12, .02]), d = m([-.18, .12, 1], [-.42, .72, .5]), en = A.clone().addScaledVector(U, c.L.brazo).addScaledVector(d, c.L.ante), n = m([0, -1, .12], [-.1, -.55, .72]); n.addScaledVector(d, -n.dot(d)).normalize(); this.agarres[s] = [en.clone().addScaledVector(d, AG.c[0]).addScaledVector(n, AG.c[1]), V().crossVectors(d, n).multiplyScalar(-k).normalize()]; return { en, dedos: d, palma: n, polo: U.clone().add(V(k * .25, -.02, 0)) }; })); };
      return p;
    }, coloca: conCuerda },
  plancha: { grupo: 'Abdomen', nombre: 'Plancha', cuadro: [1.0, 1.95], musculos: { recto: 1, oblicuos: 1, serrato: .4, gluteo: .4, delt_ant: .3, cuadriceps: .3, lumbares: .25 }, material: 'esterilla', camara: [66, 14, 2.6, .24], fuerza: [.25, .7, 1, .6],
    fases: [[.5, 0, 'Codos bajo los hombros, rodillas apoyadas'], [.9, 1, 'Despega las rodillas'], [3.4, 1, 'Aprieta abdomen y glúteos, respira'], [.9, 0, 'Apoya las rodillas']],
    pose(t, C) {
      const p = { giro: eul(mix(88.5, 83, t)), pelvis: V(0, .25, 0), tronco: recto(mix(-2, 1, t), 1, 1, -14, -8), clav: lados(k => eul(0, k * -10, 0)), mano: {}, pie: {} }, E = V(.17, .042 + SUELO, .5), b = mix(-7, 0, t) * D;
      p.alPecho = c => { const h = hombro(c, p), o = V(h.x, E.y + Math.cos(b) * Math.sqrt(c.L.brazo ** 2 - (h.x - E.x) ** 2), E.z + Math.sin(b) * c.L.brazo); mueve(c, o.y - h.y, o.z - h.z); const a = mix(66, 72, t);
        Object.assign(p.mano, lados(k => ({ en: V(k * (E.x - .03), E.y, E.z + Math.sqrt(c.L.ante ** 2 - .03 ** 2)), dedos: V(k * -.08, 0, 1), palma: V(-k, 0, 0), polo: V(0, -1, -1) })));
        Object.assign(p.pie, lados(k => { const q = talon(c, k, .08, -.809, a); q.en.y += SUELO; return { ...q, polo: V(0, -1, .1) }; })); this.cad = c.arrastra('pelvis', 'cadera', 'L'); this.tob = p.pie.L.en; };
      return p;
    }, coloca() {} },
  crunch: { grupo: 'Abdomen', nombre: 'Crunch abdominal', cuadro: [.95, 1.7], centroZ: -.05, musculos: { recto: 1, oblicuos: .45 }, material: 'esterilla', camara: [62, 16, 2.4, .26], fuerza: [.3, 1, 1, .6],
    fases: [[.3, 0, 'Lumbares en el suelo'], [.9, 1, 'Acerca las costillas a la cadera'], [.4, 1, 'Suelta el aire arriba'], [1.4, 0, 'Baja sin apoyar del todo la cabeza']],
    pose(t) {
      return { ...boca(), tronco: { lumbar: eul(mix(2, 9, t)), torax: eul(mix(1, 16, t)), pecho: eul(mix(1, 13, t)), cuello: eul(mix(10, 13, t)), cabeza: eul(mix(6, 6, t)) }, clav: lados(k => eul(0, k * mix(-4, -14, t), 0)), pie: lados(k => ({ en: V(k * .13, .078 + SUELO, .43), polo: V(k * .16, 1, .3), giro: eul(0, k * 5) })),
        mano: lados(k => ({ en: A => A.clone().add(V(k * .06, mix(.2, .13, t), mix(.49, .515, t))), dedos: V(k * -.02, mix(.3, .15, t), 1), palma: V(0, -1, .2), polo: V(k * .8, -1, 0), puno: .06 })) };
    }, coloca() {} },
  piernas: { grupo: 'Abdomen', nombre: 'Elevación de piernas', cuadro: [1.35, 1.95], centroZ: .1, musculos: { recto: 1, flexor_cadera: 1, oblicuos: .45, cuadriceps: .3 }, material: 'esterilla', camara: [66, 12, 2.7, .42], fuerza: [.8, 1, .5, .9],
    fases: [[.3, 0, 'Lumbares pegadas al suelo'], [1.3, 1, 'Sube las piernas estiradas'], [.3, 1, 'Pies hacia el techo'], [2, 0, 'Baja despacio, casi hasta el suelo']],
    pose(t, C) {
      const p = { ...boca(), tronco: recto(1, 1, 1, 0, -2), clav: lados(k => eul(0, 0, k * -2)), pie: {}, mano: lados(k => ({ en: A => V(k * .27, .058 + SUELO, A.z + .52), dedos: V(k * .05, 0, 1), palma: V(0, -1, 0), polo: V(k, .25, 0), puno: .06 })) }, a = mix(3, 86, t);
      p.alPecho = c => Object.assign(p.pie, lados(k => { const h = c.arrastra('pelvis', 'cadera', k > 0 ? 'L' : 'R'), L = (c.L.muslo + c.L.pierna) * .9992; return { en: h.add(V(k * -.03, Math.sin(a * D) * L, Math.cos(a * D) * L)), polo: V(0, Math.cos(a * D), -Math.sin(a * D)), giro: eul(-90 - a + 22) }; }));
      return p;
    }, coloca() {} },
  goblet: { grupo: 'Pierna', nombre: 'Sentadilla goblet', cuadro: [1.95, 1.3], musculos: { cuadriceps: 1, gluteo: 1, aductores: .6, gluteo_med: .35, isquios: .3, recto: .35, lumbares: .3, soleo: .25 }, material: 'kettle', camara: [38, 8, 2.75, .82], fuerza: [.25, .55, .8, 1],
    fases: [[.45, 0, 'Pesa pegada al pecho'], [1.7, 1, 'Baja entre las piernas'], [.35, 1, 'Codos por dentro de las rodillas'], [1.2, 0, 'Sube empujando el suelo']],
    pose(t, C) {
      const p = { giro: eul(mix(2, 24, t)), pelvis: V(0, mix(alta(C, .2, eul(2), -.02), .43, t), mix(-.02, -.185, t)), tronco: { lumbar: eul(mix(-1, -2, t)), torax: eul(mix(0, -2, t)), pecho: eul(mix(-1, -1, t)), cuello: eul(mix(-2, -8, t)), cabeza: eul(mix(0, -8, t)) }, clav: lados(k => eul(0, k * -6, 0)), mano: {}, pie: lados(k => ({ en: V(k * .2, .078, -.035), polo: V(k * .72, 0, 1), giro: eul(0, k * 24) })) };
      p.alPecho = c => { const R = c.R.pecho, q = V(0, 1.25, .222).sub(c.J.pecho).applyQuaternion(R).add(c.P.pecho), G = this.pesaG = R.clone().multiply(eul(-38)), x = V(0, 1, 0).applyQuaternion(G), d = V(0, 0, 1).applyQuaternion(G); this.pesa = q; this.agarres = {}; Object.assign(p.mano, lados(k => { const g = q.clone().add(V(k * .0575, 0, 0)); this.agarres[k > 0 ? 'L' : 'R'] = [g, x]; return agarre(g, d, V(-k, 0, 0), { polo: V(k * .12, -1, -.1) }); })); };
      return p;
    }, coloca(m) { m.kettle.position.copy(this.pesa); m.kettle.quaternion.copy(this.pesaG); } },
  puente: { grupo: 'Pierna', nombre: 'Puente de glúteos', cuadro: [.95, 1.7], centroZ: -.1, musculos: { gluteo: 1, isquios: .55, gluteo_med: .35, aductores: .3, recto: .25, lumbares: .25 }, material: 'esterilla', camara: [66, 12, 2.4, .26], fuerza: [.25, 1, 1, .6],
    fases: [[.35, 0, 'Pies apoyados, palmas en el suelo'], [1, 1, 'Empuja con los talones'], [1, 1, 'Aprieta los glúteos arriba'], [1.4, 0, 'Baja despacio']],
    pose(t) {
      const a = mix(0, 27, t), p = { giro: eul(-90 - a), pelvis: V(0, .13, 0), tronco: recto(mix(1, 2, t), mix(1, 3, t), mix(1, 6, t), mix(0, 11, t), mix(-2, 6, t)), clav: lados(k => eul(0, 0, k * -2)), pie: lados(k => ({ en: V(k * .12, .078 + SUELO, .37), polo: V(k * .13, 1, .3), giro: eul(0, k * 4) })), mano: lados(k => ({ en: V(k * .27, .058 + SUELO, 0), dedos: V(k * .05, 0, 1), palma: V(0, -1, 0), polo: V(k, .25, 0), puno: .06 })) };
      p.alPecho = c => { const h = hombro(c, p); mueve(c, mix(.126, .13, t) - h.y, -.503 - h.z); };
      return p;
    }, coloca() {} },
  patada: { grupo: 'Pierna', nombre: 'Patada de glúteo', cuadro: [1.25, 1.7], musculos: { gluteo: 1, isquios: .45, gluteo_med: .35, recto: .3, lumbares: .3 }, material: 'esterilla', camara: [66, 12, 2.5, .42], fuerza: [.25, 1, 1, .6],
    fases: [[.35, 0, 'A cuatro patas, espalda plana'], [1, 1, 'Empuja la planta hacia el techo'], [.4, 1, 'Muslo en línea con la espalda'], [1.3, 0, 'Baja sin apoyar la rodilla']],
    pose(t) {
      const p = cuatro(); p.alPecho = c => { const a = mix(6, 78, t); p.pie.R = atras(c, 'R', 0, 90, 170); p.pie.L = atras(c, 'L', a, a + mix(87, 92, t), 168); for (const s of ['L', 'R']) p.mano[s] = manoSuelo(c, p, s); };
      return p;
    }, coloca() {} },
  pressMaquina: { grupo: 'Empuje', nombre: 'Press de pecho en máquina', cuadro: [2.15, 1.75], musculos: { pecho: 1, triceps: 1, delt_ant: .5, pecho_sup: .45, serrato: .3 }, material: 'pressM', camara: [48, 12, 2.9, .96], fuerza: [.35, 1, .8, .6],
    fases: [[.35, 0, 'Asas a la altura del pecho'], [1.1, 1, 'Empuja al frente'], [.3, 1, 'Casi estirado, sin bloquear'], [1.6, 0, 'Vuelve despacio, pecho estirado']],
    pose(t) {
      const p = { giro: eul(-4), pelvis: V(0, .56, 0), tronco: recto(1, 1, 0, 2, 1), clav: lados(k => eul(0, k * mix(16, 2, t), k * -2)), pie: lados(k => ({ en: V(k * .17, .078, .36), polo: V(k * .3, .6, 1), giro: eul(0, k * 10) })), mano: {} };
      p.alPecho = c => { const h = hombro(c, p), R = .78, y0 = 1.0, z1 = .53, z0 = .17, pz = this.pz = (z0 + z1) / 2, a = this.gir = Math.asin((mix(z0, z1, t) - pz) / R), y = y0 + R - R * Math.cos(a); this.py = y0 + R; this.agarres = {}; Object.assign(p.mano, lados(k => { const q = V(k * .31, y, mix(z0, z1, t)); this.agarres[k > 0 ? 'L' : 'R'] = [q, V(1, 0, 0)]; return agarre(q, V(0, mix(.42, .06, t), 1), V(0, -1, mix(.42, .06, t)), { polo: V(k * .42, -1, -.2) }); })); };
      return p;
    }, coloca(m) { const u = m.pressM.userData; u.arriba.position.set(0, this.py, this.pz); u.palanca.position.set(0, this.py, this.pz); u.palanca.rotation.x = -this.gir; this.g0 = Math.asin(-.18 / .78); placas(u, (this.gir - this.g0) * .62); } },
  frances: { grupo: 'Empuje', nombre: 'Press francés', cuadro: [1.6, 1.95], centroZ: .1, discos: .55, musculos: { triceps: 1, antebrazo: .25 }, material: 'banco', camara: [58, 16, 2.6, .66], fuerza: [.3, .7, 1, 1],
    fases: [[.35, 0, 'Brazos algo inclinados hacia la cabeza'], [1.5, 1, 'Dobla los codos, barra hacia la frente'], [.25, 1, 'Codos quietos'], [1.1, 0, 'Estira sin mover los codos']],
    pose(t) {
      const p = { giro: eul(-84), pelvis: V(0, .555, .5), tronco: { lumbar: eul(-7), torax: eul(-4), pecho: eul(3), cuello: eul(6), cabeza: eul(2) }, clav: lados(k => eul(0, k * -2, k * 3)), pie: lados(k => ({ en: V(k * .3, .078, .8), polo: V(k * .45, 1, .5), giro: eul(0, k * 10) })), mano: {} };
      p.alPecho = c => { const h = hombro(c, p), b = 9 * D, a = mix(10, 106, t) * D, X = .19, L = Math.sqrt(c.L.brazo ** 2 - (X - h.x) ** 2), E = V(X, h.y + Math.cos(b) * L, h.z - Math.sin(b) * L), d = V(0, Math.cos(a), -Math.sin(a)), n = V(0, Math.sin(a), Math.cos(a)), w = E.addScaledVector(d, c.L.ante); this.barra = w.clone().setX(0).addScaledVector(d, AG.c[0]).addScaledVector(n, AG.c[1]); Object.assign(p.mano, lados(k => ({ en: V(k * w.x, w.y, w.z), dedos: d, palma: n, polo: V(k * .1, 1, .6) }))); };
      return p;
    }, coloca(m) { enBarra.call(this, m); ponBanco(m, 0, 0); } },
  frontales: { grupo: 'Empuje', nombre: 'Elevaciones frontales', cuadro: [1.95, 1.3], musculos: { delt_ant: 1, delt_lat: .4, pecho_sup: .4, trap_sup: .3, serrato: .3 }, material: 'mancuernas', camara: [52, 6, 2.75, .92], fuerza: [.2, 1, .9, .5],
    fases: [[.35, 0, 'Mancuernas delante de los muslos'], [1.1, 1, 'Sube hasta la altura de los hombros'], [.3, 1, 'Codos apenas flexionados'], [1.7, 0, 'Baja sin balancearte']],
    pose(t, C) {
      const a = mix(17, 89, t) * D, d = V(0, -Math.cos(a), Math.sin(a)), n = V(0, -Math.sin(a), -Math.cos(a));
      return { giro: eul(2), pelvis: V(0, alta(C, .12, eul(2)), -.02), tronco: recto(-1, -1, 0), clav: lados(k => eul(0, k * mix(0, -8, t), k * mix(-1, 5, t))), pie: llano(.12), mano: lados(k => ({ en: A => A.clone().add(V(k * mix(.005, .025, t), 0, 0)).addScaledVector(d, .53), dedos: d, palma: n, polo: V(k * 1, -.5, -.6) })) };
    }, coloca: enManos },
  curlPolea: { grupo: 'Tirón', nombre: 'Curl de bíceps en polea', cuadro: [2.3, 1.65], centroZ: .32, musculos: { biceps: 1, antebrazo: .5, delt_ant: .2 }, material: 'poleaBaja', camara: [62, 8, 2.9, 1.02], fuerza: [.3, 1, .95, .6],
    fases: [[.3, 0, 'Palmas hacia arriba, codos pegados'], [1, 1, 'Sube flexionando solo los codos'], [.35, 1, 'Aprieta, el cable sigue tirando'], [1.7, 0, 'Baja despacio hasta estirar']],
    pose(t, C) {
      const g = eul(1), p = { giro: g, pelvis: V(0, alta(C, .12, g, -.08), -.08), tronco: recto(0, 0, -1), clav: lados(k => eul(0, k * 3, k * -1)), pie: llano(.12, -.095), mano: {} }, a = mix(20, 134, t) * D, d = V(0, -Math.cos(a), Math.sin(a)), n = V(0, Math.sin(a), Math.cos(a));
      p.alPecho = c => { const h = hombro(c, p), b = mix(3, 7, t) * D, X = .2, L = Math.sqrt(c.L.brazo ** 2 - (X - h.x) ** 2), w = V(X, h.y - Math.cos(b) * L, h.z + Math.sin(b) * L).addScaledVector(d, c.L.ante); this.barra = w.clone().setX(0).addScaledVector(d, AG.c[0]).addScaledVector(n, AG.c[1]); Object.assign(p.mano, lados(k => ({ en: V(k * w.x, w.y, w.z), dedos: d, palma: n, polo: V(k * .12, -.2, -1) }))); };
      return p;
    }, coloca(m) { const u = m.poleaBaja.userData, e = u.polea.clone().sub(this.barra).normalize(), a = this.barra.clone().addScaledVector(e, .06); u.barra.position.copy(this.barra); tensa(u.gancho, this.barra, a); tensa(u.cable, a, u.polea); const l = a.distanceTo(u.polea); this.l0 = Math.min(this.l0 ?? l, l); placas(u, l - this.l0, 1.98); } },
  birdDog: { grupo: 'Abdomen', nombre: 'Bird dog', cuadro: [1.25, 2.1], musculos: { recto: 1, lumbares: 1, oblicuos: .5, gluteo: .5, delt_ant: .35, isquios: .3 }, material: 'esterilla', camara: [66, 12, 2.6, .42], fuerza: [.25, .8, 1, .6],
    fases: [[.4, 0, 'Manos bajo los hombros, rodillas bajo la cadera'], [1.3, 1, 'Estira un brazo y la pierna contraria'], [2, 1, 'Aguanta sin girar la cadera'], [1.3, 0, 'Vuelve despacio']],
    pose(t) {
      const p = cuatro(); p.alPecho = c => { p.pie.R = atras(c, 'R', 0, 90, 170); p.pie.L = atras(c, 'L', mix(0, 82, t), mix(90, 84, t), mix(170, 108, t)); p.mano.L = manoSuelo(c, p, 'L');
        const m = manoSuelo(c, p, 'R'), h = hombro(c, p, 'R'), v = m.en.clone().sub(h), x = v.x, l0 = Math.hypot(v.y, v.z), a = mix(Math.atan2(v.z, -v.y), 98 * D, t), l = mix(l0, largo(c) * .985, t); p.mano.R = { en: h.clone().add(V(mix(x, .02, t), -Math.cos(a) * l, Math.sin(a) * l)), dedos: V(mix(-.06, .02, t), mix(0, .12, t), 1), palma: V(sua(t), -1 + .95 * sua(t), 0), polo: V(-.5, mix(.1, -.6, t), -1), puno: .06 }; };
      return p;
    }, coloca() {} },
  sumo: { grupo: 'Pierna', nombre: 'Sentadilla sumo', cuadro: [1.95, 1.4], musculos: { cuadriceps: 1, gluteo: 1, aductores: .8, gluteo_med: .4, isquios: .35, lumbares: .25, antebrazo: .25 }, material: 'kettleAsa', camara: [32, 8, 2.75, .82], fuerza: [.25, .55, .8, 1],
    fases: [[.45, 0, 'Pies muy separados, puntas hacia fuera'], [1.6, 1, 'Baja con el tronco recto'], [.3, 1, 'Rodillas hacia donde apuntan los pies'], [1.2, 0, 'Empuja el suelo y aprieta el glúteo']],
    pose(t, C) {
      const p = { giro: eul(mix(2, 15, t)), pelvis: V(0, mix(alta(C, .35, eul(2), -.02), .5, t), mix(-.02, -.12, t)), tronco: recto(-1, -1, -1, mix(-2, -5, t), mix(0, -4, t)), clav: lados(k => eul(0, k * -6, k * -4)), mano: {}, pie: lados(k => ({ en: V(k * .35, .078, -.035), polo: V(k * 1.05, 0, 1), giro: eul(0, k * 38) })) };
      p.alPecho = c => { const h = hombro(c, p), z = mix(.12, .09, t), w = V(.047, h.y - Math.sqrt(.532 ** 2 - (h.x - .047) ** 2 - (z - h.z) ** 2), z), d = V(0, -1, .02), n = V(0, -.02, -1); this.pesa = w.clone().setX(0).addScaledVector(d, AG.c[0]).addScaledVector(n, AG.c[1]); this.agarres = lados(() => [this.pesa, V(1, 0, 0)]); Object.assign(p.mano, lados(k => ({ en: V(k * w.x, w.y, w.z), dedos: d, palma: n, polo: V(k * .8, 0, -1) }))); };
      return p;
    }, coloca(m) { m.kettleAsa.position.copy(this.pesa); } },
  cajon: { grupo: 'Pierna', nombre: 'Subida al cajón', cuadro: [2.3, 1.4], centroZ: .15, musculos: { cuadriceps: 1, gluteo: 1, gluteo_med: .5, isquios: .4, aductores: .3, soleo: .3 }, material: 'cajon', camara: [64, 9, 2.9, 1.02], fuerza: [.35, 1, .3, .7],
    fases: [[.4, 0, 'Un pie entero sobre el cajón'], [1.3, 1, 'Empuja con el talón de arriba'], [.35, 1, 'Arriba del todo, tronco recto'], [1.6, 0, 'Baja despacio con la otra pierna']],
    pose(t) {
      const u = sua((t - .08) / .62), v = sua((t - .32) / .68), al = Math.sin(Math.PI * Math.min(1, Math.max(0, t))), H = .4;
      return { giro: eul(mix(14, 3, t) + 9 * al), pelvis: V(0, mix(.835, H + .875, sua(t)), mix(.0, .29, sua(t * 1.15))), tronco: recto(-2, 0, -1, mix(-5, -3, t), mix(-4, -1, t)), clav: lados(k => eul(0, 0, k * -1)),
        pie: { L: { en: V(.1, H + .078, .29), polo: V(.13, .1, 1), giro: eul(0, 4) }, R: { en: V(-.1, mix(.078, H + .078, u) + .05 * Math.sin(Math.PI * u), mix(-.15, .29, v)), polo: V(-.13, 0, 1), giro: eul(26 * Math.sin(Math.PI * Math.min(1, t * 1.1)), -4) } },
        mano: lados(k => { const a = (mix(k * -16, 0, t) + 6) * D; return { en: A => A.clone().add(V(k * .07, -Math.cos(a) * .52, Math.sin(a) * .52)), dedos: V(0, -1, .15), palma: V(-k, 0, 0), polo: V(k * .25, 0, -1), puno: .4 }; }) };
    }, coloca() {} },
  buenos: { grupo: 'Pierna', nombre: 'Buenos días', cuadro: [1.95, 1.35], discos: .75, musculos: { isquios: 1, lumbares: 1, gluteo: .7, aductores: .35, trap_med: .25 }, material: 'barra', camara: [58, 8, 2.8, .84], fuerza: [.25, .65, .85, 1],
    fases: [[.45, 0, 'Barra en la espalda, rodillas algo flexionadas'], [1.9, 1, 'Cadera atrás, espalda recta'], [.25, 1, 'Tronco casi horizontal'], [1.4, 0, 'Empuja la cadera adelante']],
    pose(t, C) {
      const p = { giro: eul(mix(4, 73, t)), pelvis: V(0, mix(alta(C, .13, eul(4), -.02, .997), .81, t), mix(-.02, -.225, t)), tronco: recto(-2, -1, -1, mix(-3, -9, t), mix(-1, -8, t)), clav: lados(k => eul(0, k * 16, k * 6)), pie: llano(.13, -.035, 8, .2), mano: {} };
      p.alPecho = c => enEspalda(this, p, c); return p;
    }, coloca: enBarra },
  tricepsAlto: { grupo: 'Empuje', nombre: 'Extensión de tríceps sobre la cabeza', cuadro: [2.35, 1.2], musculos: { triceps: 1, antebrazo: .25, recto: .25 }, material: 'pesaV', camara: [118, 8, 2.9, 1.1], fuerza: [.4, .75, 1, 1],
    fases: [[.35, 0, 'Codos al techo, cerca de la cabeza'], [1.5, 1, 'Baja por detrás flexionando los codos'], [.3, 1, 'Abdomen firme, espalda sin arquear'], [1.1, 0, 'Estira los brazos hasta arriba']],
    pose(t, C) {
      const p = { giro: eul(2), pelvis: V(0, alta(C, .12, eul(2)), -.02), tronco: recto(-1, 0, 0, 1, 1), clav: lados(k => eul(0, k * -4, k * 28)), pie: llano(.12), mano: {} };
      p.alPecho = c => { const h = hombro(c, p), b = mix(3, 10, t) * D, a = mix(4, 128, t) * D, X = .155, x = .066, L = Math.sqrt(c.L.brazo ** 2 - (X - h.x) ** 2), l = Math.sqrt(c.L.ante ** 2 - (X - x) ** 2), w = V(x, h.y + Math.cos(b) * L + Math.cos(a) * l, h.z + Math.sin(b) * L - Math.sin(a) * l); this.pesa = V(0, w.y + .034 - .0545, w.z - .068); Object.assign(p.mano, lados(k => ({ en: V(k * w.x, w.y, w.z), dedos: V(k * -.3, 0, -1), palma: V(0, 1, 0), polo: V(k * .25, 1, .7), puno: .12 }))); };
      return p;
    }, coloca(m) { m.pesaV.position.copy(this.pesa); } },
  fondosBanco: { grupo: 'Empuje', nombre: 'Fondos en banco', cuadro: [1.5, 1.6], centroZ: .15, musculos: { triceps: 1, pecho: .45, delt_ant: .5, trap_med: .25 }, material: 'bancoSolo', camara: [58, 12, 2.6, .58], fuerza: [.35, .65, .9, 1],
    fases: [[.4, 0, 'Manos al borde, cadera fuera del banco'], [1.5, 1, 'Baja llevando los codos atrás'], [.25, 1, 'Codos a unos 90°'], [1.1, 0, 'Empuja con las palmas']],
    pose(t) {
      const p = { giro: eul(mix(-3, 2, t)), pelvis: V(0, .5, .035), tronco: recto(0, 1, 1, 2, 0), clav: lados(k => eul(0, k * mix(4, 16, t), k * mix(-4, 7, t))), mano: {}, pie: lados(k => ({ en: V(k * .11, .078, .6), polo: V(k * .13, 1, .5), giro: eul(0, k * 5) })) };
      p.alPecho = c => { const h = hombro(c, p), W = V(.2, .4325 + .057, -.175), l = mix(largo(c) * .995, .385, t), z = mix(.03, .045, t); mueve(c, W.y + Math.sqrt(l * l - (z - W.z) ** 2 - (h.x - W.x) ** 2) - h.y, z - h.z); Object.assign(p.mano, lados(k => ({ en: V(k * W.x, W.y, W.z), dedos: V(k * .05, -.12, 1), palma: V(0, -1, -.12), polo: V(k * .22, 0, -1), puno: .16 }))); };
      return p;
    }, coloca(m) { ponBanco(m, 0, -.25, Math.PI / 2); } },
  invertido: { grupo: 'Tirón', nombre: 'Remo invertido', cuadro: [1.35, 1.9], centroZ: .1, musculos: { dorsal: 1, trap_med: 1, biceps: .8, delt_post: .5, recto: .3, gluteo: .25, antebrazo: .35 }, material: 'barraBaja', camara: [52, 10, 2.7, .52], fuerza: [.35, 1, .95, .55],
    fases: [[.35, 0, 'Cuerpo recto, talones en el suelo'], [1.1, 1, 'Lleva el pecho a la barra'], [.35, 1, 'Junta las escápulas'], [1.6, 0, 'Baja hasta estirar los brazos']],
    pose(t, C) {
      const g = mix(BAJA.g0, BAJA.g1, t), G = g / D - 90, p = { giro: eul(G), pelvis: enTabla(g, Math.sqrt(((C.L.muslo + C.L.pierna) * .9985) ** 2 - .001) + .0197, .03), tronco: recto(0, 0, mix(0, -2, t), mix(6, 2, t), mix(6, 0, t)), clav: lados(k => eul(0, k * mix(-8, 17, t), 0)), mano: {}, pie: lados(k => ({ en: V(k * .075, BAJA.ty, BAJA.tz), polo: V(k * .1, 1, .4), giro: eul(G + 8, k * 4) })) };
      this.barra = V(0, BAJA.y, BAJA.z); p.alPecho = c => { const h = hombro(c, p), d = this.barra.clone().sub(h).setX(0).normalize().lerp(V(0, 1, .02), t * .8).normalize(); Object.assign(p.mano, lados(k => agarre(V(k * .28, BAJA.y, BAJA.z), d, V(0, -d.z, d.y), { polo: V(k * .75, -1, -.35) }))); };
      return p;
    }, coloca() {} },
  superman: { grupo: 'Abdomen', nombre: 'Superman', cuadro: [.9, 2.3], musculos: { lumbares: 1, gluteo: .7, trap_med: .45, isquios: .35, delt_post: .3 }, material: 'esterilla', camara: [62, 16, 2.7, .2], fuerza: [.2, 1, 1, .6],
    fases: [[.4, 0, 'Boca abajo, brazos al frente'], [.9, 1, 'Eleva brazos, pecho y piernas a la vez'], [2, 1, 'Aguanta dos segundos'], [1.1, 0, 'Baja despacio']],
    pose(t) {
      const p = { giro: eul(90), pelvis: V(0, mix(.148, .121, t) + SUELO, -.12), tronco: recto(mix(1, -7, t), mix(2, -8, t), mix(2, -5, t), mix(-6, -4, t), mix(-6, 2, t)), clav: lados(k => eul(0, 0, k * 22)), mano: {}, pie: {} };
      p.alPecho = c => { const a = mix(-2.5, 11, t) * D, L = (c.L.muslo + c.L.pierna) * .999, h = hombro(c, p); Object.assign(p.pie, lados(k => ({ en: c.arrastra('pelvis', 'cadera', k > 0 ? 'L' : 'R').add(V(k * .02, Math.sin(a) * L, -Math.cos(a) * L)), polo: V(0, -1, 0), giro: eul(mix(152, 160, t)) }))); const y = mix(.05 + SUELO, h.y + .09, t), x = .2; Object.assign(p.mano, lados(k => ({ en: V(k * x, y, h.z + Math.sqrt(.53 ** 2 - (y - h.y) ** 2 - (x - h.x) ** 2)), dedos: V(0, mix(0, .12, t), 1), palma: V(0, -1, .1 * t), polo: V(k, .25, 0), puno: .06 }))); };
      return p;
    }, coloca() {} },
  escaladores: { grupo: 'Abdomen', nombre: 'Escaladores', cuadro: [1.15, 1.95], musculos: { recto: 1, flexor_cadera: 1, oblicuos: .6, delt_ant: .4, serrato: .4, cuadriceps: .35 }, material: 'nada', camara: [62, 14, 2.6, .36], fuerza: [.8, 1, .8, 1],
    fases: [[.3, 0, 'Una rodilla hacia el pecho'], [.45, 1, 'Cambia con un pequeño salto'], [.3, 1, 'Cadera baja y estable'], [.45, 0, 'Cambia de pierna']],
    pose(t, C) {
      const f = 19.4, a = 74 - f * .55, e = talon(C, 1, .07, -.92, a).en, g = eul(90 - f + 1), h = C.J.cadera.clone().sub(C.J.pelvis).applyQuaternion(g), L = (C.L.muslo + C.L.pierna) * .9992, s = Math.sin(Math.PI * t), gs = eul(90 - f + 1 + 5 * s);
      const pata = (k, u) => { const q = talon(C, k, .07, mix(-.92, -.3, u), mix(a, 42, u)); q.en.y = mix(q.en.y, .16, u) + .05 * s; q.en.z = mix(-.92, -.24, u); return { ...q, polo: V(k * (.1 * u + .75 * s), mix(-1, -.12, sua(u * 2.2)), mix(.1, 1, sua(u * 2.2))) }; };
      return { giro: gs, pelvis: V(0, e.y + L * Math.sin(f * D) - h.y + .055 * s, e.z + L * Math.cos(f * D) - h.z), tronco: recto(2, 1, 2, -10, -8), clav: lados(k => eul(0, k * -9, 0)), pie: { L: pata(1, 1 - t), R: pata(-1, t) },
        mano: lados(k => ({ en: V(k * .22, .058, .435), dedos: V(k * .08, 0, 1), palma: V(0, -1, 0), polo: V(k * .75, .3, -1), puno: .06 })) };
    }, coloca() {} },
  libre: { grupo: 'Pierna', nombre: 'Sentadilla', cuadro: [1.95, 1.3], musculos: { cuadriceps: 1, gluteo: 1, aductores: .45, isquios: .35, gluteo_med: .35, recto: .25, lumbares: .3, soleo: .25 }, material: 'nada', camara: [48, 8, 2.75, .82], fuerza: [.25, .55, .8, 1],
    fases: [[.4, 0, 'Puntas un poco hacia fuera'], [1.6, 1, 'Cadera atrás y abajo, como si te sentaras'], [.3, 1, 'Muslos paralelos al suelo, pecho alto'], [1.1, 0, 'Empuja el suelo con todo el pie']],
    pose(t, C) {
      const a = mix(7, 90, sua(t)) * D, u = sua(t);
      return { giro: eul(mix(3, 33, t)), pelvis: V(0, mix(alta(C, .15), .462, t), mix(-.02, -.215, t)), tronco: recto(mix(-1, -3, t), mix(0, -2, t), mix(-1, -2, t), mix(-3, -9, t), mix(-1, -9, t)), clav: lados(k => eul(0, k * mix(0, -10, t), 0)), pie: lados(k => ({ en: V(k * .16, .078, -.035), polo: V(k * .45, 0, 1), giro: eul(0, k * 12) })),
        mano: lados(k => ({ en: A => A.clone().add(V(k * mix(.05, -.02, t), -Math.cos(a) * .522, Math.sin(a) * .522)), dedos: V(0, -Math.cos(a), Math.sin(a) + .1), palma: V(-k * (1 - u * .8), -u, 0), polo: V(k * mix(.25, .7, t), -t * .6, -(1 - t)), puno: .12 })) };
    }, coloca() {} },
  zancadaLibre: { grupo: 'Pierna', nombre: 'Zancada', cuadro: [1.95, 1.5], musculos: { cuadriceps: 1, gluteo: 1, gluteo_med: .45, aductores: .4, isquios: .35, soleo: .25, recto: .2 }, material: 'nada', camara: [62, 7, 2.8, .84], fuerza: [.2, .65, .85, 1, .2, .65, .85, 1],
    fases: [[.3, 0, 'De pie, tronco recto'], [1.5, 1, 'Paso largo hacia delante y baja recto'], [.25, 1, 'Rodilla de delante sobre el tobillo'], [1.2, 0, 'Empuja con el talón de delante'], [.3, 0, 'Ahora, la otra pierna'], [1.5, -1, 'Paso largo hacia delante y baja recto'], [.25, -1, 'Rodilla trasera cerca del suelo'], [1.2, 0, 'Empuja con el talón de delante']],
    pose(t, C) { return { ...EJ.zancada.pose(t, C), mano: sueltos }; }, coloca() {} },
  zancadaAtras: { grupo: 'Pierna', nombre: 'Zancada hacia atrás', cuadro: [1.95, 1.5], centroZ: -.25, musculos: { cuadriceps: 1, gluteo: 1, gluteo_med: .45, isquios: .45, aductores: .35, soleo: .25, recto: .25 }, material: 'nada', camara: [62, 7, 2.8, .84], fuerza: [.2, .65, .85, 1, .2, .65, .85, 1],
    fases: [[.3, 0, 'De pie, pies a la anchura de la cadera'], [1.6, 1, 'Paso largo hacia atrás y baja'], [.25, 1, 'La rodilla de atrás casi toca el suelo'], [1.2, 0, 'Empuja con el talón de delante'], [.3, 0, 'Ahora, la otra pierna'], [1.6, -1, 'Paso largo hacia atrás y baja'], [.25, -1, 'Rodilla de delante sobre el tobillo'], [1.2, 0, 'Empuja con el talón de delante']],
    pose(t0, C) {
      const t = Math.abs(t0), u = sua(t / .62), b = sua((t - .3) / .7), zb = C.J.bola.z - C.J.tobillo.z - .035, at = talon(C, -1, .1, mix(zb, zb - .535, u), 52 * sua(t / .6)); at.en.y += .07 * Math.sin(Math.PI * u);
      const p = { giro: eul(mix(3, 8, t)), pelvis: V(0, mix(alta(C, .1), .845, u) - .4 * b, mix(-.02, -.46, sua(t * .55 + .45 * t * t))), tronco: recto(-2, 0, -1), clav: lados(k => eul(0, 0, k * -1)), pie: { L: { en: V(.1, .078, -.035), polo: V(.04, .05, 1), giro: eul(0, 4) }, R: { ...at, polo: V(-.04, -.15, 1) } }, mano: sueltos };
      return t0 < 0 ? espejo(p) : p;
    }, coloca() {} },
  pared: { grupo: 'Pierna', nombre: 'Sentadilla en pared', cuadro: [1.95, 1.35], centroZ: -.12, musculos: { cuadriceps: 1, gluteo: .5, aductores: .35, isquios: .25 }, material: 'pared', camara: [56, 8, 2.75, .84], fuerza: [.3, .6, .85, 1, 1],
    fases: [[.4, 0, 'Espalda en la pared, pies un paso por delante'], [1.5, 1, 'Baja deslizando la espalda'], [1.8, 1, 'Rodillas a 90°, encima de los tobillos'], [1.8, 1, 'Aguanta y respira con normalidad'], [1.2, 0, 'Sube despacio']],
    pose(t, C) {
      const g = eul(0), h = C.J.cadera.clone().sub(C.J.pelvis), z = -.3, zt = z + h.z + C.L.muslo, L = (C.L.muslo + C.L.pierna) * .994, y0 = .078 + Math.sqrt(L * L - (h.x - .13) ** 2 - C.L.muslo ** 2) - h.y, y1 = .078 + C.L.pierna - h.y;
      return { giro: g, pelvis: V(0, mix(y0, y1, t), z), tronco: recto(-1, 0, 0, 0, 0), clav: lados(k => eul(0, k * 4, 0)), pie: lados(k => ({ en: V(k * .13, .078, zt), polo: V(k * .16, .4, 1), giro: eul(0, k * 5) })),
        mano: lados(k => ({ en: A => A.clone().add(V(k * .085, -.52, .045)), dedos: V(k * .03, -1, .08), palma: V(-k, 0, -.2), polo: V(k * .5, 0, -1), puno: .2 })) };
    }, coloca(m) { m.pared.position.set(0, 0, -.3 - .132); } },
  puenteUna: { grupo: 'Pierna', nombre: 'Puente de glúteo a una pierna', cuadro: [1.05, 1.85], centroZ: .05, musculos: { gluteo: 1, isquios: .6, gluteo_med: .5, recto: .3, cuadriceps: .25, lumbares: .25 }, material: 'esterilla', camara: [66, 12, 2.5, .3], fuerza: [.25, 1, 1, .6],
    fases: [[.35, 0, 'Un pie apoyado, la otra pierna estirada'], [1, 1, 'Empuja con el talón apoyado'], [1, 1, 'Las dos caderas a la misma altura'], [1.4, 0, 'Baja despacio sin apoyar del todo']],
    pose(t, C) { const p = EJ.puente.pose(mix(.06, 1, t), C), f = p.alPecho; p.alPecho = c => { f(c); p.pie.R = estirada(c, 'R', mix(34, 24, t), .03); }; return p; }, coloca() {} },
  puenteIsquios: { grupo: 'Pierna', nombre: 'Puente de isquiotibiales', cuadro: [.95, 1.85], centroZ: .08, musculos: { isquios: 1, gluteo: 1, lumbares: .4, gemelos: .3, recto: .2 }, material: 'esterilla', camara: [66, 12, 2.5, .24], fuerza: [.25, 1, 1, .6],
    fases: [[.35, 0, 'Piernas casi estiradas, talones en el suelo'], [1, 1, 'Clava los talones y sube la cadera'], [.8, 1, 'Hombros, cadera y rodillas alineados'], [1.4, 0, 'Baja sin apoyar del todo']],
    pose(t) {
      const a = mix(1, 17, t), p = { giro: eul(-90 - a), pelvis: V(0, .13, 0), tronco: recto(mix(1, 1, t), mix(1, 2, t), mix(1, 4, t), mix(0, 8, t), mix(-2, 3, t)), clav: lados(k => eul(0, 0, k * -2)), pie: lados(k => ({ en: V(k * .1, .093 + SUELO, .715), polo: V(k * .12, 1, .1), giro: eul(-42, k * 5) })), mano: lados(k => ({ en: V(k * .27, .058 + SUELO, 0), dedos: V(k * .05, 0, 1), palma: V(0, -1, 0), polo: V(k, .25, 0), puno: .06 })) };
      p.alPecho = c => { const h = hombro(c, p); mueve(c, mix(.128, .13, t) - h.y, -.503 - h.z); };
      return p;
    }, coloca() {} },
  talones: { grupo: 'Pierna', nombre: 'Elevación de talones', cuadro: [1.95, 1.1], musculos: { gemelos: 1, soleo: 1 }, material: 'nada', camara: [132, 6, 2.8, .86], fuerza: [.25, 1, 1, .6],
    fases: [[.35, 0, 'Pies a la anchura de la cadera'], [.9, 1, 'Sube los talones lo más alto que puedas'], [1, 1, 'Aguanta un segundo arriba'], [1.5, 0, 'Baja despacio hasta apoyar']],
    pose(t, C) {
      const zb = C.J.bola.z - C.J.tobillo.z - .035, pie = lados(k => ({ ...talon(C, k, .1, zb, mix(0, 40, t), 4), polo: V(k * .1, 0, 1) })), g = eul(3), h = C.J.cadera.clone().sub(C.J.pelvis).applyQuaternion(g), e = pie.L.en, z = mix(-.02, .03, t), L = (C.L.muslo + C.L.pierna) * .9992;
      return { giro: g, pelvis: V(0, e.y + Math.sqrt(L * L - (h.x - e.x) ** 2 - (z + h.z - e.z) ** 2) - h.y, z), tronco: recto(-1, 0, -1), clav: lados(k => eul(0, 0, k * -1)), pie, mano: sueltos };
    }, coloca() {} },
  bancaPesas: { grupo: 'Empuje', nombre: 'Press de banca con mancuernas', cuadro: [1.6, 1.5], centroZ: .22, musculos: { pecho: 1, triceps: 1, pecho_sup: .6, delt_ant: .55, serrato: .25 }, material: 'bancoPesas', camara: [52, 22, 2.5, .62], fuerza: [.35, .55, .75, 1],
    fases: [[.4, 0, 'Brazos estirados sobre el pecho'], [1.6, 1, 'Baja abriendo un poco los codos'], [.25, 1, 'Nota el estiramiento del pecho'], [1.1, 0, 'Empuja y júntalas un poco arriba']],
    pose(t, C) {
      const p = EJ.press.pose(t, C); delete p.alPecho; p.mano = lados(k => ({ en: A => A.clone().add(V(k * (mix(.014, .2, t) + .04 * Math.sin(Math.PI * t)), mix(.525, .09, t), mix(.05, .13, t))), dedos: V(k * mix(-.06, -.02, t), 1, mix(-.05, -.12, t)), palma: V(0, .08, 1), polo: V(k * .8, -.8, .45) })); return p;
    }, coloca(m, C) { ponBanco(m, 0, 0); enManos(m, C); } },
  rodillas: { grupo: 'Empuje', nombre: 'Flexiones con rodillas apoyadas', cuadro: [1.1, 1.75], musculos: { pecho: 1, triceps: 1, pecho_sup: .5, delt_ant: .5, serrato: .4, recto: .3 }, material: 'esterilla', camara: [62, 16, 2.5, .34], fuerza: [.35, .6, .8, 1],
    fases: [[.35, 0, 'Línea recta de rodillas a cabeza'], [1.4, 1, 'Baja el pecho, codos a 45°'], [.2, 1, 'Cadera ni arriba ni abajo'], [1, 0, 'Empuja hasta estirar los brazos']],
    pose(t, C) {
      const f = mix(30.5, 8.5, t), g = eul(90 - f + 1), h = C.J.cadera.clone().sub(C.J.pelvis).applyQuaternion(g), L = C.L.muslo, p = { giro: g, pelvis: V(0, .068 + SUELO + L * Math.sin(f * D) - h.y, -.45 + L * Math.cos(f * D) - h.z), tronco: recto(0, 0, mix(2, -1, t), -10, -8), clav: lados(k => eul(0, k * mix(-9, 12, t), 0)), pie: {},
        mano: lados(k => ({ en: V(k * .275, .058 + SUELO, .435), dedos: V(k * .12, 0, 1), palma: V(0, -1, 0), polo: V(k * .75, mix(.3, .8, t), -1), puno: .06 })) };
      p.alPecho = c => { for (const s of ['L', 'R']) p.pie[s] = atras(c, s, 90 - f, 90, 170); }; return p;
    }, coloca() {} },
  diamante: { grupo: 'Empuje', nombre: 'Flexiones diamante', cuadro: [1.15, 1.95], musculos: { triceps: 1, pecho: 1, delt_ant: .5, pecho_sup: .4, serrato: .35, recto: .4, oblicuos: .25 }, material: 'nada', camara: [50, 20, 2.6, .34], fuerza: [.35, .6, .8, 1],
    fases: [[.35, 0, 'Pulgares e índices juntos bajo el pecho'], [1.4, 1, 'Baja con los codos pegados al cuerpo'], [.2, 1, 'Cuerpo recto, abdomen firme'], [1.1, 0, 'Empuja hasta estirar los brazos']],
    pose(t, C) {
      const f = mix(19, 7, t);
      return { ...alto(C, f), tronco: recto(0, 0, mix(2, 0, t), -10, -8), clav: lados(k => eul(0, k * mix(-10, 10, t), 0)), mano: lados(k => ({ en: V(k * .092, .058, .24), dedos: V(k * -.42, 0, 1), palma: V(0, -1, 0), polo: V(k * .42, mix(.2, .7, t), -1), puno: .04 })) };
    }, coloca() {} },
  pica: { grupo: 'Empuje', nombre: 'Flexiones en pica', cuadro: [1.35, 1.6], centroZ: -.15, musculos: { delt_ant: 1, triceps: 1, delt_lat: .6, pecho_sup: .4, trap_sup: .35, serrato: .4, recto: .25 }, material: 'nada', camara: [66, 10, 2.6, .46], fuerza: [.35, .6, .8, 1],
    fases: [[.35, 0, 'Cadera arriba, brazos y espalda en línea'], [1.4, 1, 'Lleva la cabeza hacia el suelo'], [.2, 1, 'Un poco por delante de las manos'], [1.1, 0, 'Empuja hasta estirar los brazos']],
    pose(t, C) {
      const th = mix(65.5, 43, t) * D, g = eul(mix(139, 133.5, t)), pie = lados(k => ({ ...talon(C, k, .1, -.67, mix(34, 48, t)), polo: V(k * .1, -.6, .8) })), e = pie.L.en, h = C.J.cadera.clone().sub(C.J.pelvis).applyQuaternion(g), L = (C.L.muslo + C.L.pierna) * .994;
      return { giro: g, pelvis: V(0, e.y + L * Math.sin(th) - h.y, e.z + L * Math.cos(th) - h.z), tronco: recto(0, 0, 0, mix(4, 8, t), mix(2, 6, t)), clav: lados(k => eul(0, 0, k * mix(24, 12, t))), pie, mano: lados(k => ({ en: V(k * .23, .058, .35), dedos: V(k * -.05, 0, 1), palma: V(0, -1, 0), polo: V(k * .8, .1, -1), puno: .06 })) };
    }, coloca() {} },
  fondosSuelo: { grupo: 'Empuje', nombre: 'Fondos en el suelo', cuadro: [1.2, 1.5], centroZ: .05, musculos: { triceps: 1, delt_ant: .5, pecho: .4, trap_med: .25 }, material: 'nada', camara: [60, 12, 2.4, .42], fuerza: [.35, .65, .9, 1],
    fases: [[.4, 0, 'Cadera despegada, dedos hacia los pies'], [1.2, 1, 'Dobla los codos hacia atrás'], [.25, 1, 'La cadera casi toca el suelo'], [1, 0, 'Empuja con las palmas']],
    pose(t) {
      const p = { giro: eul(mix(-33, -38, t)), pelvis: V(0, .2, 0), tronco: recto(2, 2, 2, 8, 6), clav: lados(k => eul(0, k * mix(6, 14, t), k * mix(-4, 4, t))), mano: {}, pie: lados(k => ({ en: V(k * .12, .078, .5), polo: V(k * .14, 1, .4), giro: eul(0, k * 5) })) };
      p.alPecho = c => { const h = hombro(c, p), W = V(.21, .058, -.34), l = mix(largo(c) * .99, .468, t), z = mix(-.31, -.29, t); mueve(c, W.y + Math.sqrt(l * l - (z - W.z) ** 2 - (h.x - W.x) ** 2) - h.y, z - h.z); Object.assign(p.mano, lados(k => ({ en: V(k * W.x, W.y, W.z), dedos: V(k * .08, 0, 1), palma: V(0, -1, 0), polo: V(k * .2, 0, -1), puno: .06 }))); };
      return p;
    }, coloca() {} },
  enY: { grupo: 'Tirón', nombre: 'Elevaciones en Y boca abajo', cuadro: [.9, 2.2], musculos: { trap_med: 1, delt_post: 1, delt_lat: .4, manguito: .5, lumbares: .4, trap_sup: .3 }, material: 'esterilla', camara: [48, 24, 2.7, .2], fuerza: [.2, 1, 1, .6],
    fases: [[.4, 0, 'Brazos en Y, pulgares hacia arriba'], [.9, 1, 'Junta las escápulas y eleva los brazos'], [2, 1, 'Aguanta dos segundos, mirada al suelo'], [1.1, 0, 'Baja despacio']],
    pose(t) {
      const p = { giro: eul(90), pelvis: V(0, mix(.148, .142, t) + SUELO, -.12), tronco: recto(mix(1, -3, t), mix(2, -6, t), mix(2, -4, t), mix(-6, -2, t), mix(-6, 2, t)), clav: lados(k => eul(0, k * mix(0, 8, t), k * 16)), mano: {}, pie: {} };
      p.alPecho = c => { const a = -2.5 * D, L = (c.L.muslo + c.L.pierna) * .999, h = hombro(c, p), y = mix(.07 + SUELO, h.y + .1, t), x = .46; Object.assign(p.pie, lados(k => ({ en: c.arrastra('pelvis', 'cadera', k > 0 ? 'L' : 'R').add(V(k * .02, Math.sin(a) * L, -Math.cos(a) * L)), polo: V(0, -1, 0), giro: eul(152) })));
        Object.assign(p.mano, lados(k => { const v = V(k * (x - h.x), y - h.y, 0); v.z = Math.sqrt(.525 ** 2 - v.x ** 2 - v.y ** 2); return { en: V(k * x, y, h.z + v.z), dedos: v, palma: V(-k * v.z, 0, Math.abs(v.x)), polo: V(k * .6, .2, -.6), puno: .12 }; })); };
      return p;
    }, coloca() {} },
  hollow: { grupo: 'Abdomen', nombre: 'Hollow hold (barca)', cuadro: [.95, 2.55], centroZ: -.1, musculos: { recto: 1, flexor_cadera: .7, oblicuos: .6, cuadriceps: .35, serrato: .25 }, material: 'esterilla', camara: [62, 12, 2.7, .26], fuerza: [.3, 1, 1, .6],
    fases: [[.5, 0, 'Pega la zona lumbar al suelo'], [1, 1, 'Despega hombros y piernas'], [3, 1, 'Aguanta sin separar la lumbar'], [1.2, 0, 'Baja despacio']],
    pose(t) {
      const p = { ...boca(), tronco: recto(mix(1, 6, t), mix(1, 10, t), mix(1, 8, t), mix(2, 8, t), mix(0, 5, t)), clav: lados(k => eul(0, k * -4, k * 22)), pie: {}, mano: {} };
      p.alPecho = c => { for (const s of ['L', 'R']) p.pie[s] = estirada(c, s, mix(-1, 14, t), (s === 'L' ? 1 : -1) * -.035); const h = hombro(c, p), y = mix(.058 + SUELO, h.y + .15, t), x = .16; Object.assign(p.mano, lados(k => ({ en: V(k * x, y, h.z - Math.sqrt(.528 ** 2 - (y - h.y) ** 2 - (x - h.x) ** 2)), dedos: V(0, y - h.y, -.5), palma: V(0, .7, .1), polo: V(k, -.2, 0), puno: .06 }))); };
      return p;
    }, coloca() {} },
  toques: { grupo: 'Abdomen', nombre: 'Plancha con toques de hombro', cuadro: [1.15, 1.95], musculos: { recto: 1, oblicuos: 1, delt_ant: .5, serrato: .5, pecho: .3, gluteo: .3 }, material: 'nada', camara: [46, 10, 2.6, .36], fuerza: [.6, .9, 1, .8, .9, 1, .8],
    fases: [[.3, 0, 'Manos bajo los hombros, pies separados'], [.6, 1, 'Toca el hombro contrario'], [.35, 1, 'La cadera, quieta'], [.6, 0, 'Vuelve a apoyar la mano'], [.6, -1, 'Ahora, la otra mano'], [.35, -1, 'La cadera, quieta'], [.6, 0, 'Vuelve a apoyar la mano']],
    pose(t, C) {
      const p = { ...alto(C, 19.4, .17), tronco: recto(1, 1, 2, -10, -8), clav: lados(k => eul(0, k * -8, 0)) }; p.pelvis.x = .022 * t; p.pie = { L: { ...p.pie.L }, R: { ...p.pie.R } };
      p.alPecho = c => { for (const s of ['L', 'R']) { const k = s === 'L' ? 1 : -1, u = sua(Math.max(0, -k * t)), S = V(k * .2, .058, .4), o = hombro(c, p, s === 'L' ? 'R' : 'L'), F = o.clone().add(V(k * .125, -.115, .035)), en = S.clone().lerp(F, u); en.z += .07 * Math.sin(Math.PI * u); p.mano[s] = { en, dedos: V(mix(k * .08, -k, u), .42 * u, mix(1, .02, u)), palma: V(k * -.25 * u, mix(-1, 1, u) || .01, mix(0, -.6, Math.sin(Math.PI * u))), polo: V(k * .75, mix(.2, -1.1, u), mix(-1, -.3, u)), puno: .06 }; } };
      return p;
    }, coloca() {} },
  deadBug: { grupo: 'Abdomen', nombre: 'Dead bug', cuadro: [1.05, 2.1], musculos: { recto: 1, oblicuos: .6, flexor_cadera: .6, cuadriceps: .25 }, material: 'esterilla', camara: [62, 12, 2.6, .34], fuerza: [.5, 1, 1, .7, .5, 1, 1, .7],
    fases: [[.3, 0, 'Brazos al techo, rodillas a 90°'], [1.4, 1, 'Baja un brazo y la pierna contraria'], [.4, 1, 'La lumbar no se despega'], [1.2, 0, 'Vuelve al centro'], [.3, 0, 'Ahora, el otro lado'], [1.4, -1, 'Baja un brazo y la pierna contraria'], [.4, -1, 'La lumbar no se despega'], [1.2, 0, 'Vuelve al centro']],
    pose(t) {
      const u = k => Math.max(0, k * t), p = { ...boca(), tronco: recto(2, 2, 1, 3, 1), clav: lados(k => eul(0, k * mix(-8, 0, u(-k)), k * mix(0, 20, u(-k)))), pie: {}, mano: {} };
      p.alPecho = c => { for (const s of ['L', 'R']) { const k = s === 'L' ? 1 : -1, a = mix(0, 79, u(k)) * D, b = mix(88, 82, u(k)), h = c.arrastra('pelvis', 'cadera', s); p.pie[s] = { en: h.add(V(0, Math.cos(a) * c.L.muslo + Math.cos(b * D) * c.L.pierna * .998, Math.sin(a) * c.L.muslo + Math.sin(b * D) * c.L.pierna * .998)), polo: V(0, 1, -1), giro: eul(-90 - (90 - b) + 14) };
        const g = mix(2, 80, u(-k)) * D, o = hombro(c, p, s); p.mano[s] = { en: o.add(V(k * -.01, Math.cos(g) * .525, -Math.sin(g) * .525)), dedos: V(0, Math.cos(g), -Math.sin(g)), palma: V(-k, 0, 0), polo: V(k * .6, -.3 * Math.sin(g), Math.cos(g) * .8), puno: .06 }; } };
      return p;
    }, coloca() {} },
};
export function fase(ej, s) { const tot = ej.fases.reduce((a, f) => a + f[0], 0); s = ((s % tot) + tot) % tot; let pre = ej.fases.at(-1)[1]; for (const [i, [d, v, txt]] of ej.fases.entries()) { if (s < d) { const u = s / d, z = Math.min(1, s / .3), F = ej.fuerza, a = F.at(i - 1); return { fuerza: a + (F[i] - a) * z * z * (3 - 2 * z), t: pre + (v - pre) * (u * u * (3 - 2 * u)), txt, i, tot }; } s -= d; pre = v; } }
