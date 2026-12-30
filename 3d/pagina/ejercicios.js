// Ejercicios de la prueba. pose(t) con t de 0 (inicio) a 1 (final del recorrido) devuelve la postura
import * as T from './three.js'; import { eul } from './cuerpo.js'; import { AGARRE as AG } from './agarre.js';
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
export const EJ = {
  sentadilla: { grupo: 'Pierna', cuadro: [1.95, 1.25], nombre: 'Sentadilla con barra', musculos: { cuadriceps: 1, gluteo: 1, aductores: .45, isquios: .35, lumbares: .45, gluteo_med: .4, recto: .2, soleo: .25 }, material: 'barra', camara: [35, 8, 2.75, .82], fuerza: [.25, .55, .8, 1],
    fases: [[.5, 0, 'Arriba'], [1.7, 1, 'Baja controlando, rodillas afuera'], [.3, 1, 'Aguanta'], [1.2, 0, 'Sube con fuerza, pecho alto']],
    pose(t, C) {
      const inc = mix(3, 38, t), p = { giro: eul(inc), pelvis: V(0, mix(.866, .415, t), 0), tronco: { lumbar: eul(mix(-1, -4, t)), torax: eul(mix(-1, -2, t)), pecho: eul(mix(0, -2, t)), cuello: eul(mix(-2, -10, t)), cabeza: eul(mix(0, -12, t)) },
        clav: lados(k => eul(0, k * 16, k * 6)), pie: lados(k => ({ en: V(k * .175, .078, -.035), polo: V(k * .52, 0, 1), giro: eul(0, k * 12) })) };
      const barra = V(0, 1.408, -.118), z = .035; // la barra baja en vertical sobre el medio pie
      p.alPecho = c => { let b = c.R.pecho, w = barra.clone().sub(c.J.pecho).applyQuaternion(b).add(c.P.pecho), dz = z - w.z; for (const n of ['pelvis', 'lumbar', 'torax', 'pecho', 'cuello', 'cabeza']) { const q = c.P[n].clone(); q.z += dz; c.pon(n, c.R[n], q); } w.z += dz; this.barra = w; const up = V(0, 1, .3).applyQuaternion(b), fr = V(0, -.3, 1).applyQuaternion(b); for (const s of ['L', 'R']) p.mano[s] = agarre(w.clone().add(V((s === 'L' ? 1 : -1) * .4, 0, 0)), up, fr, { polo: V((s === 'L' ? 1 : -1) * .7, -1, -.4).applyQuaternion(b) }); };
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
    }, coloca(m) { m.barra.position.copy(this.barra); m.banco.rotation.y = 0; m.banco.position.z = 0; } },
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
    pose(t, C) {
      const u = sua(t / .6), b = sua((t - .3) / .7), zd = mix(-.035, .5, u), a = 52 * sua((t - .12) / .88), zb = C.J.bola.z - C.J.tobillo.z - .035; // delante sale la izquierda; la derecha gira sobre la punta
      return { giro: eul(mix(3, 7, t)), pelvis: V(0, mix(alta(C, .1), .845, u) - .4 * b, mix(-.02, .075, u)), tronco: recto(-2, 0, -1), clav: lados(k => eul(0, 0, k * -1)),
        pie: { L: { en: V(.1, .078 + .09 * Math.sin(Math.PI * u) * (1 - b), zd), polo: V(.04, .05, 1), giro: eul(-14 * Math.sin(Math.PI * u) * (1 - b), 4) }, R: { ...talon(C, -1, .1, zb, a), polo: V(-.04, -.15, 1) } },
        mano: lados(k => ({ en: A => A.clone().add(V(k * .055, -.534, .02)), dedos: V(k * .03, -1, .03), palma: V(-k, 0, 0), polo: V(k * .2, 0, -1) })) };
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
};
export function fase(ej, s) { const tot = ej.fases.reduce((a, f) => a + f[0], 0); s = ((s % tot) + tot) % tot; let pre = ej.fases.at(-1)[1]; for (const [i, [d, v, txt]] of ej.fases.entries()) { if (s < d) { const u = s / d, z = Math.min(1, s / .3), F = ej.fuerza, a = F.at(i - 1); return { fuerza: a + (F[i] - a) * z * z * (3 - 2 * z), t: pre + (v - pre) * (u * u * (3 - 2 * u)), txt, i, tot }; } s -= d; pre = v; } }
