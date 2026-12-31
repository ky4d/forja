// Movilidad y estiramientos. Misma forma que ejercicios.js: pose(t) con t de 0 a 1.
// En los que llevan estira, los músculos marcados son los que se estiran, no los que trabajan.
import * as T from './three.js'; import { eul, ik } from './cuerpo.js';
import { V, mix, lados, D, sua, mueve, hombro, largo, talon, llano, recto, alta, SUELO, boca, sueltos, atras, agarre } from './ejercicios.js';
const mv = (a, b, t) => a.clone().lerp(b, t), nada = () => {};
// Hacia dónde mira la palma con el antebrazo relajado: sale de la dirección del brazo y del codo
const palma = (k, u, polo) => V().crossVectors(u, polo).normalize().multiplyScalar(-k);
// Brazo casi estirado que da la vuelta: g = 0 abajo, 90 al frente, 180 arriba, 270 atrás (abriéndose hacia fuera)
const CODO = [[.2, 0, -1], [.5, -.5, -.6], [.7, -.7, 0], [.9, -.4, .2], [.9, 0, .3], [.5, -.6, -.5], [.1, -.5, -.85], [.1, 0, -1], [.2, 0, -1]];
const vuelta = (k, g, ab = .16, l = .525) => {
  const s = Math.sin(g * D), at = Math.max(0, -s), d = V(k * (ab + .95 * at), -Math.cos(g * D), s < 0 ? s * .35 : s).normalize();
  const j = Math.min(7, Math.floor(g / 45)), f = g / 45 - j, polo = V(...CODO[j]).lerp(V(...CODO[j + 1]), f); polo.x *= k;
  return { en: A => A.clone().addScaledVector(d, l), dedos: d, palma: palma(k, d, polo), polo, puno: .12 };
};
// Pasa de una mano a otra (con el destino ya calculado) girando la muñeca por el camino corto
const marco = m => { const y = m.dedos.clone().normalize(), z = m.palma.clone().addScaledVector(y, -m.palma.dot(y)).normalize(); return new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(V().crossVectors(y, z), y, z)); };
const pasa = (a, b, t) => { const q = marco(a).slerp(marco(b), t); return { en: mv(a.en, b.en, t), dedos: V(0, 1, 0).applyQuaternion(q), palma: V(0, 0, 1).applyQuaternion(q), polo: mv(a.polo, b.polo, t), puno: mix(a.puno, b.puno, t) }; };
// Lo mismo pasando por una postura intermedia, para que el antebrazo no tenga que girar del revés
const por = (a, m, b, t, c = .5) => (t < c ? pasa(a, m, t / c) : pasa(m, b, (t - c) / (1 - c)));
const fija = (m, h) => ({ ...m, en: typeof m.en === 'function' ? m.en(h) : m.en });
const TRONCO = ['pelvis', 'lumbar', 'torax', 'pecho', 'cuello', 'cabeza'];
// Gira todo el tronco ya puesto alrededor de la pelvis y la lleva a otro sitio
const regira = (c, q, en) => { const d = q.clone().multiply(c.R.pelvis.clone().invert()), o = c.P.pelvis.clone(); for (const n of TRONCO) c.pon(n, d.clone().multiply(c.R[n]), c.P[n].clone().sub(o).applyQuaternion(d).add(en)); };
const cad = (C, q, s = 'L') => C.bind('cadera', s).sub(C.J.pelvis).applyQuaternion(q);
const rodillaDe = (c, p, s) => ik(c.arrastra('pelvis', 'cadera', s), p.pie[s].en, c.L.muslo, c.L.pierna, p.pie[s].polo).M;
// Espinilla apoyada en la esterilla, con el empeine en el suelo; r es la rodilla
const arrodillada = (C, r) => ({ en: r.clone().add(V(0, .004, -C.L.pierna)), polo: V(0, -1, 1), giro: eul(168) });
const pared = (m, x, z, ry) => { m.pared.position.set(x, 0, z); m.pared.rotation.y = ry * D; };

export { pasa, fija, palma };
export const MOVILIDAD = {
  mIsquios: { estira: 1, nombre: 'Estiramiento de isquiotibiales', cuadro: [1.95, 1.4], centroZ: .04, musculos: { isquios: 1, lumbares: .5, gluteo: .45, gemelos: .4 }, material: 'nada', camara: [100, 7, 2.8, .84], fuerza: [.3, .7, 1, .6],
    fases: [[.5, 0, ''], [1.6, 1, ''], [3, 1, ''], [1.6, 0, '']],
    pose(t, C) {
      const g = eul(mix(3, 84, t)), z = mix(-.02, -.16, t);
      return { giro: g, pelvis: V(0, alta(C, .1, g, z, mix(.9992, .992, t)), z), tronco: recto(mix(-1, 10, t), mix(1, 13, t), mix(-1, 10, t), mix(-3, 12, t), mix(-1, 8, t)), clav: lados(k => eul(0, k * mix(0, -6, t), 0)), pie: llano(.1),
        mano: lados(k => ({ en: A => A.clone().add(V(k * mix(.06, .0, t), -.522, mix(.05, .02, t))).setY(Math.max(.2, A.y - .522)), dedos: V(k * .02, -1, .12), palma: V(-k, 0, mix(0, -.5, t)), polo: V(k * .35, 0, -1), puno: .25 })) };
    }, coloca: nada },
  mCuadriceps: { estira: 1, nombre: 'Estiramiento de cuádriceps', cuadro: [1.95, 1.2], musculos: { cuadriceps: 1, flexor_cadera: .5, tibial: .3 }, material: 'nada', camara: [62, 6, 2.8, .88], fuerza: [.3, .7, 1, .6],
    fases: [[.4, 0, ''], [1.2, 1, ''], [3, 1, ''], [1.2, 0, '']],
    pose(t, C) {
      const g = eul(mix(3, 0, t)), u = sua(t / .75), m = sua((t - .25) / .75), p = { giro: g, pelvis: V(0, alta(C, .075, g), -.02), tronco: recto(-1, 1, 0, -2, -1), clav: { L: eul(0, 14 * m, -6 * m), R: eul() }, pie: { R: llano(.075).R }, mano: {} };
      p.alPecho = c => { const a = mix(1, 10, u) - 24 * Math.sin(Math.PI * u), b = mix(2, 162, u); p.pie.L = u < .001 ? llano(.075).L : atras(c, 'L', a, b, b + 26 * u);
        // la mano baja por el lado de fuera y rodea el pie por el empeine
        const h = hombro(c, p), q = p.pie.L.en.clone().add(V(.014, .004, -.04)), d = V(-.05, -1, -.12); p.mano.L = pasa(fija(sueltos.L, h), agarre(q, d, V(-1, 0, 0), { polo: V(.6, .2, -1), puno: .72 }), m);
        p.mano.R = vuelta(-1, 62 * m, .16 + .5 * m); };
      return p;
    }, coloca: nada },
  mCirculos: { nombre: 'Círculos de brazos', cuadro: [2.3, 1.75], musculos: { delt_ant: 1, delt_lat: 1, delt_post: .7, trap_sup: .4, serrato: .35, manguito: .4 }, material: 'nada', camara: [38, 5, 3, 1.06], fuerza: [.8, .8],
    fases: [[1, 1, ''], [1, 0, '']],
    pose(t, C) {
      const g = (((t % 1) + 1) % 1) * 360, up = .5 - .5 * Math.cos(g * D), at = Math.max(0, -Math.sin(g * D));
      return { giro: eul(3), pelvis: V(0, alta(C, .12), -.02), tronco: recto(-1, 1, mix(0, -3, up)), clav: lados(k => eul(0, k * (12 * at - 6 * Math.max(0, Math.sin(g * D))), k * 28 * up)), pie: llano(.12), mano: lados(k => vuelta(k, g)) };
    }, coloca: nada },
  mNino: { estira: 1, nombre: 'Postura del niño', cuadro: [1.3, 1.75], centroZ: 0, musculos: { lumbares: 1, dorsal: .6, gluteo: .45, delt_post: .3 }, material: 'esterilla', camara: [68, 14, 2.6, .44], fuerza: [.3, .7, 1, .6],
    fases: [[.5, 0, ''], [1.8, 1, ''], [4, 1, ''], [1.8, 0, '']],
    pose(t, C) {
      const a = 63 * sua(t / .8), f = sua((t - .15) / .85), g = eul(mix(2, 74, f)), x = mix(.1, .17, f), r = V(x, mix(.054, .068, f) + SUELO, -.15), h = cad(C, g), y = r.y + Math.sqrt(C.L.muslo ** 2 - (x - h.x) ** 2) * Math.cos(a * D), z = r.z - Math.sqrt(C.L.muslo ** 2 - (x - h.x) ** 2) * Math.sin(a * D);
      const p = { giro: g, pelvis: V(0, y - h.y, z - h.z), tronco: recto(mix(-1, 12, f), mix(1, 14, f), mix(-1, 6, f), mix(-3, 4, f), mix(-1, 4, f)), clav: lados(k => eul(0, 0, k * 20 * f)), pie: lados(k => { const q = arrodillada(C, V(k * r.x, r.y, r.z)); q.en.x = k * mix(.09, .06, f); return q; }), mano: {} };
      p.alPecho = c => { for (const s of ['L', 'R']) { const k = s === 'L' ? 1 : -1, o = hombro(c, p, s), w = V(k * .19, .058 + SUELO, 0); w.z = o.z + Math.sqrt(Math.max(.01, .53 ** 2 - (o.y - w.y) ** 2 - (w.x - o.x) ** 2));
        const m = vuelta(k, mix(4, 78, f)); p.mano[s] = pasa(fija(m, o), { en: w, dedos: V(0, 0, 1), palma: V(0, -1, 0), polo: V(k, .35, 0), puno: .06 }, sua((t - .45) / .55)); } };
      return p;
    }, coloca: nada },
  mFlexores: { estira: 1, nombre: 'Estiramiento de flexores de cadera', cuadro: [2.05, 1.4], centroZ: -.1, musculos: { flexor_cadera: 1, cuadriceps: 1, recto: .4, oblicuos: .3 }, material: 'esterilla', camara: [-66, 8, 2.7, .93], fuerza: [.35, .7, 1, .6],
    fases: [[.5, 0, ''], [1.6, 1, ''], [3, 1, ''], [1.6, 0, '']],
    pose(t, C) {
      const g = eul(mix(3, -3, t)), r = V(-.09, .056 + SUELO, -.28), a = mix(0, 31, t) * D, h = cad(C, g, 'R');
      const p = { giro: g, pelvis: V(0, r.y + C.L.muslo * Math.cos(a) - h.y, r.z + C.L.muslo * Math.sin(a) - h.z), tronco: recto(mix(-1, -4, t), mix(1, -3, t), mix(-1, -3, t), 0, 0), clav: { L: eul(0, 0, 0), R: eul(0, 0, -28 * t) }, pie: { R: arrodillada(C, r), L: { en: V(.11, .078 + SUELO, .2), polo: V(.1, .5, 1), giro: eul(0, 4) } }, mano: { R: vuelta(-1, 176 * t, .1) } };
      p.alPecho = c => { const q = rodillaDe(c, p, 'L'), o = hombro(c, p), w = q.clone().add(V(.01, .085, -.13)), d = w.clone().sub(o); if (d.length() > .525) w.copy(o).addScaledVector(d.normalize(), .525); p.mano.L = { en: w, dedos: V(-.1, -.25, 1), palma: V(0, -1, -.25), polo: V(.6, .1, -1), puno: .12 }; };
      return p;
    }, coloca: nada },
  mPecho: { estira: 1, nombre: 'Estiramiento de pecho', cuadro: [1.95, 1.2], musculos: { pecho: 1, pecho_sup: .8, delt_ant: .6, biceps: .5 }, material: 'nada', camara: [48, 6, 2.8, .9], fuerza: [.35, .7, 1, .6],
    fases: [[.4, 0, ''], [1.4, 1, ''], [3, 1, ''], [1.4, 0, '']],
    pose(t, C) {
      const p = { giro: eul(mix(3, 1, t)), pelvis: V(0, alta(C, .11), -.02), tronco: recto(mix(-1, -3, t), mix(1, -5, t), mix(-1, -6, t), mix(-3, 2, t), mix(-1, 1, t)), clav: lados(k => eul(0, k * mix(12, 24, t), k * -3)), pie: llano(.11), mano: {} };
      p.alPecho = c => { const g = mix(20, 47, t) * D, o = hombro(c, p), x = .045, l = Math.sqrt(mix(.515, .53, t) ** 2 - (o.x - x) ** 2), w = V(x, o.y - Math.cos(g) * l, o.z - Math.sin(g) * l); Object.assign(p.mano, lados(k => ({ en: V(k * w.x, w.y, w.z), dedos: V(-k * .45, -Math.cos(g), -Math.sin(g)), palma: V(-k, .1, -.1), polo: V(k, .25 * Math.sin(g), -.5), puno: .55 }))); };
      return p;
    }, coloca: nada },
  mHombro: { estira: 1, nombre: 'Estiramiento de hombro cruzado', cuadro: [1.95, 1.2], musculos: { delt_post: 1, delt_lat: .7, manguito: .6, trap_med: .45 }, material: 'nada', camara: [40, 6, 2.8, .9], fuerza: [.35, .7, 1, .6],
    fases: [[.4, 0, ''], [1.3, 1, ''], [3, 1, ''], [1.3, 0, '']],
    pose(t, C) {
      const p = { giro: eul(3), pelvis: V(0, alta(C, .11), -.02), tronco: recto(), clav: { L: eul(0, -20 * t, 0), R: eul(0, 6 * t, 0) }, pie: llano(.11), mano: {} };
      p.alPecho = c => { const h = hombro(c, p), a = sua(t / .7), b = sua((t - .3) / .7), g = 86 * a, az = mix(8, -52, sua((t - .2) / .8)) * D, d = V(Math.sin(az) * Math.sin(g * D), -Math.cos(g * D), Math.cos(az) * Math.sin(g * D)).normalize(), po = V(.3 + .5 * a, -.75 * a, -1 + a);
        const L = { en: h.clone().addScaledVector(d, .528), dedos: d, palma: palma(1, d, po), polo: po, puno: .15 }; p.mano.L = pasa(fija(sueltos.L, h), L, sua(t / .3));
        const o = hombro(c, p, 'R'), e = h.clone().addScaledVector(d, .3); p.mano.R = pasa(fija(sueltos.R, o), { en: e.clone().add(V(-.02, -.045, .105)), dedos: V(.55, 1, -.05), palma: V(.1, 0, -1), polo: V(-.7, -1, .15), puno: .3 }, b); };
      return p;
    }, coloca: nada },
  mTriceps: { estira: 1, nombre: 'Estiramiento de tríceps', cuadro: [2.05, 1.2], musculos: { triceps: 1, dorsal: .45, delt_post: .35 }, material: 'nada', camara: [150, 6, 2.8, .95], fuerza: [.35, .7, 1, .6],
    fases: [[.4, 0, ''], [1.4, 1, ''], [3, 1, ''], [1.4, 0, '']],
    pose(t, C) {
      const p = { giro: eul(3), pelvis: V(0, alta(C, .11), -.02), tronco: recto(-1, 1, -1, mix(-3, 2, t), mix(-1, 2, t)), clav: { L: eul(0, -4 * t, 28 * sua(t / .7)), R: eul(0, 0, -26 * sua((t - .3) / .7)) }, pie: llano(.11), mano: {} };
      p.alPecho = c => { const h = hombro(c, p), o = hombro(c, p, 'R'), a = sua(t / .6), b = sua((t - .4) / .6), q = c.P.cuello;
        const up = fija(vuelta(1, 172 * a, .16 + .3 * Math.sin(Math.PI * a)), h), at = { en: V(.085, h.y + .055, q.z - .13), dedos: V(-.3, -1, -.1), palma: V(-.1, -.1, 1), polo: V(.25, 1, .6), puno: .15 };
        p.mano.L = por(up, { ...pasa(up, at, .5), dedos: V(-1, .1, -.25), palma: V(-.15, 0, 1) }, at, b); const cd = ik(h, p.mano.L.en, c.L.brazo, c.L.ante, p.mano.L.polo).M;
        const sub = fija(vuelta(-1, 165 * b, .16 + .45 * Math.sin(Math.PI * b)), o); p.mano.R = pasa(sub, { en: cd.clone().add(V(-.085, .0, -.06)), dedos: V(1, .25, .1), palma: V(0, -.35, 1), polo: V(-1, .35, -.45), puno: .35 }, sua((t - .55) / .45)); };
      return p;
    }, coloca: nada },
  mDorsal: { estira: 1, nombre: 'Estiramiento de dorsal en la pared', cuadro: [1.75, 1.75], centroZ: .3, musculos: { dorsal: 1, trap_med: .45, delt_post: .3, isquios: .5, triceps: .3 }, material: 'pared', camara: [112, 9, 2.8, .72], fuerza: [.35, .7, 1, .6],
    fases: [[.4, 0, ''], [1.6, 1, ''], [3, 1, ''], [1.6, 0, '']], w: V(.17, 1, .84),
    pose(t, C) {
      const g = eul(mix(46, 86, t)), p = { giro: g, pelvis: V(0, .86, 0), tronco: recto(0, mix(1, -3, t), mix(0, -4, t), mix(-6, -4, t), mix(-6, -2, t)), clav: lados(k => eul(0, 0, k * mix(16, 26, t))), pie: llano(.11), mano: lados(k => ({ en: V(k * this.w.x, this.w.y, this.w.z), dedos: V(0, 1, 0), palma: V(0, 0, 1), polo: V(k, -.6, 0), puno: .06 })) };
      p.alPecho = c => { const s = hombro(c, p).sub(c.P.pelvis), y = z => alta(c, .11, g, z, mix(.998, .99, t)); let a = -.4, b = .2; for (let i = 0; i < 24; i++) { const z = (a + b) / 2; Math.hypot(this.w.x - s.x, this.w.y - s.y - y(z), this.w.z - s.z - z) > .53 ? a = z : b = z; } mueve(c, y(a) - c.P.pelvis.y, a - c.P.pelvis.z); };
      return p;
    }, coloca(m) { pared(m, 0, this.w.z + .06, 180); } },
  mGemelos: { estira: 1, nombre: 'Estiramiento de gemelos en la pared', cuadro: [1.85, 1.6], centroZ: -.28, musculos: { gemelos: 1, soleo: .7, isquios: .25 }, material: 'pared', camara: [124, 8, 2.8, .82], fuerza: [.35, .7, 1, .6],
    fases: [[.4, 0, ''], [1.5, 1, ''], [3, 1, ''], [1.5, 0, '']],
    pose(t, C) {
      const g = eul(mix(12, 17, t)), z = -.76, h = cad(C, g, 'R'), a = mix(22, 32, t) * D, L = (C.L.muslo + C.L.pierna) * .9985;
      return { giro: g, pelvis: V(0, .078 + L * Math.cos(a) - h.y, z + L * Math.sin(a) - h.z), tronco: recto(-1, 0, 0, -6, -5), clav: lados(k => eul(0, k * mix(-6, 2, t), 0)), pie: { R: { en: V(-.09, .078, z), polo: V(-.02, 0, 1), giro: eul(0, -2) }, L: { en: V(.1, .078, -.2), polo: V(.12, .1, 1), giro: eul(0, 4) } },
        mano: lados(k => ({ en: V(k * .18, 1.27, .17), dedos: V(0, 1, 0), palma: V(0, 0, 1), polo: V(k * .5, -1, -.1), puno: .06 })) };
    }, coloca(m) { pared(m, 0, .23, 180); } },
  mGluteo: { estira: 1, nombre: 'Estiramiento de glúteo sentado', cuadro: [1.15, 1.6], centroZ: .3, musculos: { gluteo: 1, gluteo_med: 1, lumbares: .4 }, material: 'esterilla', camara: [58, 14, 2.5, .42], fuerza: [.35, .7, 1, .6],
    fases: [[.4, 0, ''], [1.5, 1, ''], [3, 1, ''], [1.5, 0, '']],
    pose(t) {
      const p = { giro: eul(mix(-14, -9, t)), pelvis: V(0, mix(.119, .104, t) + SUELO, 0), tronco: { lumbar: eul(mix(4, 1, t), 4 * t), torax: eul(mix(3, 2, t), 8 * t), pecho: eul(mix(2, 0, t), 8 * t), cuello: eul(0, -6 * t), cabeza: eul(0, -6 * t) }, clav: lados(k => eul(0, k * (k > 0 ? 14 : mix(14, -10, t)), k * 3)), mano: {}, pie: {} };
      p.alPecho = c => { const j = c.arrastra('pelvis', 'cadera', 'R'), l = (c.L.muslo + c.L.pierna) * .997, y = .084 + SUELO; p.pie.R = { en: V(j.x, y, j.z + Math.sqrt(l * l - (j.y - y) ** 2)), polo: V(0, 1, 0), giro: eul(-72) };
        p.pie.L = { en: V(-.2, .078 + SUELO, mix(.4, .33, t)), polo: V(mix(.25, -.02, t), 1, mix(.1, -.12, t)), giro: eul(0, 6) };
        const q = rodillaDe(c, p, 'L'), atr = (s, k) => { const o = hombro(c, p, s); return { en: V(k * .21, .058 + SUELO, o.z - .19), dedos: V(k * .6, 0, -.8), palma: V(0, -1, 0), polo: V(k * .4, 0, -1), puno: .06 }; };
        p.mano.L = atr('L', 1); const o = hombro(c, p, 'R'); p.mano.R = por(atr('R', -1), { en: o.clone().add(V(-.1, -.36, .22)), dedos: V(.25, -.45, 1), palma: V(1, 0, -.2), polo: V(-.8, -.2, -1), puno: .25 }, { en: q.clone().add(V(.035, -.03, .085)), dedos: V(1, -.15, -.35), palma: V(-.25, 0, -1), polo: V(-1, -.7, .1), puno: .3 }, sua(t * 1.1)); };
      return p;
    }, coloca: nada },
  mRodillas: { estira: 1, nombre: 'Rodillas al pecho', cuadro: [.95, 1.6], centroZ: -.2, musculos: { lumbares: 1, gluteo: .7, isquios: .25 }, material: 'esterilla', camara: [66, 16, 2.4, .28], fuerza: [.35, .7, 1, .6],
    fases: [[.4, 0, ''], [1.6, 1, ''], [3, 1, ''], [1.6, 0, '']],
    pose(t) {
      const p = { giro: eul(mix(-90, -98, t)), pelvis: V(0, .123 + SUELO + .024 * t, 0), tronco: recto(mix(1, 8, t), mix(1, 4, t), 1, mix(5, 7, t), mix(4, 5, t)), clav: lados(k => eul(0, k * mix(0, -10, t), 0)), pie: {}, mano: {} };
      p.alPecho = c => { const a = mix(98, 134, t) * D, b = mix(2, -14, t) * D, u = V(0, Math.sin(a), Math.cos(a)), v = V(0, Math.sin(b), Math.cos(b)); for (const s of ['L', 'R']) { const k = s === 'L' ? 1 : -1, j = c.arrastra('pelvis', 'cadera', s), r = j.clone().addScaledVector(u, c.L.muslo); r.x = k * mix(.09, .12, t);
        const e = r.clone().addScaledVector(v, c.L.pierna); e.x = k * .085; p.pie[s] = { en: e, polo: u.clone().sub(v).add(V(k * .1, 0, 0)), giro: eul(-b / D - 62) };
        const o = hombro(c, p, s); p.mano[s] = pasa({ en: o.clone().add(V(k * .05, .36, .34)), dedos: V(0, .5, 1), palma: V(-k * .3, -1, .3), polo: V(k, -.8, 0), puno: .15 }, { en: r.clone().add(V(k * .035, .055, .1)), dedos: V(-k, .1, .22), palma: V(-k * .1, -1, -.25), polo: V(k, -.5, -.1), puno: .42 }, sua(t * 1.15)); } };
      return p;
    }, coloca: nada },
  mCobra: { estira: 1, nombre: 'Cobra', cuadro: [1.05, 2], centroZ: -.05, musculos: { recto: 1, oblicuos: .6, flexor_cadera: .45, pecho: .35 }, material: 'esterilla', camara: [44, 10, 2.6, .34], fuerza: [.35, .7, 1, .6],
    fases: [[.4, 0, ''], [1.6, 1, ''], [3, 1, ''], [1.6, 0, '']],
    pose(t) {
      const p = { giro: eul(mix(90, 80, t)), pelvis: V(0, mix(.148, .135, t) + SUELO, -.1), tronco: recto(mix(1, -17, t), mix(1, -17, t), mix(0, -9, t), mix(-8, -14, t), mix(-8, -10, t)), clav: lados(k => eul(0, k * mix(10, 4, t), k * -4)), mano: {}, pie: {} };
      p.alPecho = c => { const L = (c.L.muslo + c.L.pierna) * .999; for (const s of ['L', 'R']) { const k = s === 'L' ? 1 : -1, j = c.arrastra('pelvis', 'cadera', s), e = V(j.x + k * .02, .062 + SUELO, 0); e.z = j.z - Math.sqrt(L * L - (j.y - e.y) ** 2 - .0004); p.pie[s] = { en: e, polo: V(0, -1, 0), giro: eul(154) }; }
        Object.assign(p.mano, lados(k => ({ en: V(k * .22, .058 + SUELO, .3), dedos: V(k * .05, 0, 1), palma: V(0, -1, 0), polo: V(k * .35, mix(1, .1, t), -1), puno: .06 }))); };
      return p;
    }, coloca: nada },
  mBalanceo: { nombre: 'Balanceo de piernas', cuadro: [1.95, 1.7], musculos: { flexor_cadera: 1, gluteo: 1, isquios: .8, cuadriceps: .4, gluteo_med: .35 }, material: 'pared', camara: [66, 6, 2.8, .88], fuerza: [.8, 1],
    fases: [[.7, 1, ''], [.7, 0, '']],
    pose(t, C) {
      const g = eul(mix(8, -3, t)), a = mix(27, -58, t), m = Math.sin(Math.PI * t), p = { giro: g, pelvis: V(0, alta(C, .075, g), -.02), tronco: recto(mix(-6, 3, t), 1, mix(-1, 1, t)), clav: lados(() => eul()), pie: { R: llano(.075).R }, mano: { R: { en: V(-.655, 1.2, .06), dedos: V(0, 1, .35), palma: V(-1, 0, 0), polo: V(-.1, -1, -.6), puno: .06 }, L: vuelta(1, 22, .32 - .1 * t) } };
      p.alPecho = c => { const b = a + mix(24, 8, t) + 34 * m; p.pie.L = atras(c, 'L', a, b, b + mix(24, 6, t) - 30 * m); }; return p;
    }, coloca(m) { pared(m, -.713, 0, 90); } },
  mGusano: { nombre: 'Gusano', cuadro: [1.8, 2.15], centroZ: -.25, musculos: { isquios: 1, delt_ant: 1, recto: .6, pecho: .5, serrato: .4, gemelos: .4, triceps: .35 }, material: 'nada', camara: [70, 9, 2.9, .74], fuerza: [.6, .8, 1, .8, 1, .8, .7, .6],
    fases: [[.2, 0, ''], [1, .5, ''], [.2, .5, ''], [2, 1, ''], [.5, 1, ''], [2, .5, ''], [.2, .5, ''], [1, 0, '']],
    pose(t, C) {
      const v = Math.min(1, t * 2), u = Math.max(0, t * 2 - 1), la = v < 1 ? mix(90, 98, v) : mix(98, 19.4, u), f = v < 1 ? mix(.9992, .955, sua(v)) : mix(.955, .9992, sua(u * 2)), fl = v < 1 ? v : (1 - sua(u * 1.7));
      const pie = lados(k => ({ ...talon(C, k, .09, -.92, Math.max(0, 58 - la) * 63.5 / 38.6), polo: V(k * .1, mix(0, -1, u), 1 - u) })), E = pie.L.en, L = (C.L.muslo + C.L.pierna) * f, ps = 34 * Math.sin(Math.PI * u) * D, arm = .53 - .05 * Math.sin(Math.PI * u);
      const p = { giro: eul(60), pelvis: V(0, .9, 0), tronco: recto(12 * fl, mix(0, 15, fl), mix(1, 12, fl), mix(-9, 8, fl), mix(-8, 6, fl)), clav: lados(k => eul(0, k * -8 * u, k * 24 * Math.sin(Math.PI * u))), pie, mano: {} };
      p.alPecho = c => {
        const pon = (g, l) => { const q = eul(g), h = cad(c, q); regira(c, q, V(0, E.y + l * Math.sin(la * D) - h.y, E.z + l * Math.cos(la * D) - h.z)); };
        let g = 90; const l = Math.sqrt(L * L - (c.J.cadera.x - E.x) ** 2); for (let i = 0; i < 8; i++) { pon(g, l); const s = hombro(c, p).sub(c.P.pelvis).applyQuaternion(eul(g).invert()), r = Math.hypot(s.y, s.z), dy = .058 + arm * Math.cos(ps) - c.P.pelvis.y; g = (Math.acos(Math.max(-1, Math.min(1, dy / r))) - Math.atan2(s.z, s.y)) / D; }
        if (v < 1) g = mix(3, g, v); pon(g, l);
        for (const s of ['L', 'R']) { const k = s === 'L' ? 1 : -1, o = hombro(c, p, s);
          if (v < 1) { const e = 82 * (1 - sua((v - .55) / .45)) * D, w = o.clone().add(V(k * mix(.05, .02, v), -.525, mix(.04, .02, v))); const j = sua((v - .35) / .65); w.y = Math.max(w.y, .058 + .15 * Math.sin(e)); w.x = mix(w.x, k * .2, j); p.mano[s] = { en: w, dedos: V(k * .04, -Math.sin(e), Math.cos(e)), palma: V(-k * (1 - sua((v - .3) / .7)), -Math.cos(e) - .05, -Math.sin(e) * v), polo: V(k * mix(.5, .75, j), .3 * j, -1), puno: mix(.3, .06, v) }; continue; }
          // las manos avanzan por turnos: una se queda en el suelo mientras la otra da el paso
          const n = 5, x = u * n - (k > 0 ? 0 : .45), i = Math.floor(x), q = sua((x - i) / .55), fz = i < 0 ? 0 : Math.min(1, (i + q) / n), aire = u > 0 && u < 1 && x > 0 ? Math.sin(Math.PI * Math.min(1, (x - i) / .55)) : 0;
          const zc = o.z + Math.sin(ps) * arm + .02, dz = (fz - u) * .95, y = .058 + .035 * aire, mx = Math.sqrt(Math.max(.0001, .534 ** 2 - (o.y - y) ** 2 - .0009)), z = Math.min(o.z + mx, Math.max(o.z - mx, zc + dz));
          p.mano[s] = { en: V(k * .2, y, z), dedos: V(k * .05, -.25 * aire, 1), palma: V(0, -1, -.25 * aire), polo: V(k * .75, .3, -1), puno: .06 }; } };
      return p;
    }, coloca: nada },
};
