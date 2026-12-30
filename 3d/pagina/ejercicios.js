// Los tres ejercicios de la prueba. f(t) con t de 0 (inicio) a 1 (final del recorrido) devuelve la postura
import * as T from './three.js'; import { eul } from './cuerpo.js';
const V = (x, y, z) => new T.Vector3(x, y, z), mix = (a, b, t) => a + (b - a) * t, lados = f => ({ L: f(1), R: f(-1) });
const agarre = (punto, dedos, palma, extra = {}) => ({ en: punto.clone().addScaledVector(dedos.clone().normalize(), -.083).addScaledVector(palma.clone().normalize(), -.027), dedos, palma, ...extra });
export const EJ = {
  sentadilla: { nombre: 'Sentadilla con barra', musculos: { cuadriceps: 1, gluteo: 1, aductores: .45, isquios: .35, lumbares: .45, gluteo_med: .4, recto: .2, soleo: .25 }, material: 'barra', camara: [35, 8, 2.75, .82], fuerza: [.25, .55, .8, 1],
    fases: [[.5, 0, 'Arriba'], [1.7, 1, 'Baja controlando, rodillas afuera'], [.3, 1, 'Aguanta'], [1.2, 0, 'Sube con fuerza, pecho alto']],
    pose(t, C) {
      const inc = mix(3, 38, t), p = { giro: eul(inc), pelvis: V(0, mix(.866, .415, t), 0), tronco: { lumbar: eul(mix(-1, -4, t)), torax: eul(mix(-1, -2, t)), pecho: eul(mix(0, -2, t)), cuello: eul(mix(-2, -10, t)), cabeza: eul(mix(0, -12, t)) },
        clav: lados(k => eul(0, k * 16, k * 6)), pie: lados(k => ({ en: V(k * .175, .078, -.035), polo: V(k * .52, 0, 1), giro: eul(0, k * 12) })) };
      const barra = V(0, 1.408, -.118), z = .035; // la barra baja en vertical sobre el medio pie
      p.alPecho = c => { let b = c.R.pecho, w = barra.clone().sub(c.J.pecho).applyQuaternion(b).add(c.P.pecho), dz = z - w.z; for (const n of ['pelvis', 'lumbar', 'torax', 'pecho', 'cuello', 'cabeza']) { const q = c.P[n].clone(); q.z += dz; c.pon(n, c.R[n], q); } w.z += dz; this.barra = w; const up = V(0, 1, -.12).applyQuaternion(b), fr = V(0, .1, 1).applyQuaternion(b); for (const s of ['L', 'R']) p.mano[s] = agarre(w.clone().add(V((s === 'L' ? 1 : -1) * .4, 0, 0)), up, fr, { polo: V((s === 'L' ? 1 : -1) * .25, -1, -.55).applyQuaternion(b) }); };
      p.mano = {}; return p;
    }, coloca(m) { m.barra.position.copy(this.barra); } },
  press: { nombre: 'Press de banca', musculos: { pecho: 1, pecho_sup: .7, triceps: .55, delt_ant: .55, serrato: .25 }, material: 'banco', camara: [52, 24, 2.5, .62], fuerza: [.35, .55, .75, 1],
    fases: [[.4, 0, 'Brazos extendidos'], [1.6, 1, 'Baja al pecho, codos a 45–60°'], [.25, 1, 'Toca sin rebotar'], [1.1, 0, 'Empuja hacia arriba']],
    pose(t) {
      const p = { giro: eul(-90 + 6), pelvis: V(0, .555, .5), tronco: { lumbar: eul(-7), torax: eul(-6), pecho: eul(4), cuello: eul(6), cabeza: eul(4) }, clav: lados(k => eul(0, k * mix(6, 16, t), k * -4)),
        pie: lados(k => ({ en: V(k * .3, .078, .8), polo: V(k * .45, 1, .5), giro: eul(0, k * 10) })), mano: {} };
      p.alPecho = c => { const arr = V(0, 1.375, 0).sub(c.J.pecho), aba = V(0, 1.235, .152).sub(c.J.pecho); for (const x of [arr, aba]) x.applyQuaternion(c.R.pecho).add(c.P.pecho); const w = V(0, mix(arr.y + .5, aba.y + .02, t), mix(arr.z + .02, aba.z, t)); this.barra = w;
        for (const s of ['L', 'R']) { const k = s === 'L' ? 1 : -1; p.mano[s] = agarre(w.clone().add(V(k * .4, 0, 0)), V(0, 1, -.28), V(0, .28, 1), { polo: V(k * .8, -.75, .55) }); } };
      return p;
    }, coloca(m) { m.barra.position.copy(this.barra); } },
  laterales: { nombre: 'Elevaciones laterales', musculos: { delt_lat: 1, delt_ant: .4, delt_post: .35, trap_sup: .4, manguito: .3, serrato: .2 }, material: 'mancuernas', camara: [22, 6, 2.75, .92], fuerza: [.2, 1, .9, .5],
    fases: [[.4, 0, 'Brazos abajo'], [1.1, 1, 'Sube hasta la altura del hombro'], [.35, 1, 'Aguanta arriba'], [1.6, 0, 'Baja despacio']],
    pose(t) {
      const a = mix(9, 86, t) * Math.PI / 180, f = 18 * Math.PI / 180, p = { giro: eul(5), pelvis: V(0, .868, -.02), tronco: { lumbar: eul(-1), torax: eul(1), pecho: eul(-1), cuello: eul(-3), cabeza: eul(-1) }, clav: lados(k => eul(0, 0, k * mix(-1, 15, t))),
        pie: lados(k => ({ en: V(k * .12, .078, -.035), polo: V(k * .3, 0, 1), giro: eul(0, k * 6) })), mano: {} }; this.pesas = {};
      for (const s of ['L', 'R']) { const k = s === 'L' ? 1 : -1, d = V(k * Math.sin(a) * Math.cos(f), -Math.cos(a), Math.sin(a) * Math.sin(f) + .1 * (1 - t)).normalize(), pal = V(-k * Math.cos(a) * Math.cos(f), -Math.sin(a), -Math.cos(a) * Math.sin(f)).normalize();
        p.mano[s] = { en: A => A.clone().addScaledVector(d, .528), dedos: d, palma: pal, polo: V(k * .15, mix(0, .35, t), -1), puno: 1 }; }
      return p;
    }, coloca(m, C) { for (const s of ['L', 'R']) { const q = C.R['mano' + s], w = V(0, 0, 0); w.copy(C.J.nudillo).sub(C.J.muneca).multiplyScalar(.97); if (s === 'R') w.x *= -1; w.z += .027; m['pesa' + s].position.copy(w.applyQuaternion(q).add(C.P['mano' + s])); m['pesa' + s].quaternion.copy(q); } } },
};
export function fase(ej, s) { const tot = ej.fases.reduce((a, f) => a + f[0], 0); s = ((s % tot) + tot) % tot; let pre = ej.fases.at(-1)[1]; for (const [i, [d, v, txt]] of ej.fases.entries()) { if (s < d) { const u = s / d, z = Math.min(1, s / .3), F = ej.fuerza, a = F.at(i - 1); return { fuerza: a + (F[i] - a) * z * z * (3 - 2 * z), t: pre + (v - pre) * (u * u * (3 - 2 * u)), txt, i, tot }; } s -= d; pre = v; } }
