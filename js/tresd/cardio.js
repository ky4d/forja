// Cardio. Misma forma que ejercicios.js, pero t no siempre va de 0 a 1: mapa.js dice por qué puntos pasa cada uno.
import * as T from './three.js'; import { eul, ik } from './cuerpo.js'; import { AGARRE as AG } from './agarre.js';
import { V, mix, lados, D, sua, hombro, talon, recto, alta, SUELO, alto, atras, agarre } from './ejercicios.js'; import { tensa } from './material.js';
import { pasa, fija, palma } from './movilidad.js';
const nada = () => {}, signo = s => (s === 'L' ? 1 : -1), onda = x => Math.sin(Math.PI * Math.min(1, Math.max(0, x)));
const BRAZO = .2899, ANTE = .2518;
// Brazo por ángulos desde la vertical (positivo hacia delante): a el brazo, b el antebrazo; o y i, cuánto se abren hacia fuera
const dobla = (k, a, b, o = .16, i = .02, puno = .3) => {
  const u = V(k * o, -Math.cos(a * D), Math.sin(a * D)).normalize(), v = V(k * i, -Math.cos(b * D), Math.sin(b * D)).normalize(), polo = u.clone().sub(v).add(V(k * .06, 0, -.04));
  return { en: A => A.clone().addScaledVector(u, BRAZO).addScaledVector(v, ANTE), dedos: v, palma: palma(k, v, polo), polo, puno };
};
// Pie en el suelo mientras la cadera lo permita: al estirarse la pierna sube el talón y, si no basta, el pie se despega
const apoya = (c, s, x, z, { ab = 6, pre = 0, h = 0, rod = .3, imp = 0 } = {}) => {
  const k = signo(s), v = c.J.bola.clone().sub(c.J.tobillo); v.x *= k; v.applyQuaternion(eul(0, k * ab));
  const J = c.arrastra('pelvis', 'cadera', s), L = c.L.muslo + c.L.pierna, lim = L * (.94 - .09 * imp), m = L * .998 - lim, pon = a => { const q = talon(c, k, x + v.x * k, z + v.z, a, ab); q.en.y += h; q.polo = V(k * rod, 0, 1); return q; };
  let q = pon(pre); const d0 = q.en.distanceTo(J); if (d0 <= lim) return q;
  const d = lim + m * (1 - Math.exp((lim - d0) / m)); let a = pre, b = 50; q = pon(b);
  if (q.en.distanceTo(J) > d) { const u = q.en.clone().sub(J), l = u.length(), aire = l - d; q.en = J.clone().addScaledVector(u, d / l); q.punta *= 1 - sua(aire / .24); return q; }
  for (let i = 0; i < 14; i++) { const e = (a + b) / 2; pon(e).en.distanceTo(J) > d ? a = e : b = e; } return pon(b);
};
const mezcla = (a, b, t) => ({ en: a.en.clone().lerp(b.en, t), polo: a.polo.clone().lerp(b.polo, t), giro: a.giro.clone().slerp(b.giro, t), punta: mix(a.punta || 0, b.punta || 0, t) });
// Levanta una pierna desde su apoyo (g de 0 a 1): A muslo hacia delante, B espinilla hacia atrás, F pie; M, cuánto se dobla por el camino
const levanta = (c, s, base, g, A, B, F, M = 0) => { if (g <= 0) return base; const b = B * g + M * Math.sin(Math.PI * g), q = atras(c, s, -A * g, b, b + F); q.polo.x += signo(s) * .12; return mezcla(base, q, sua(g / .5)); };
const parado = (C, x = .11, f = .968) => alta(C, x, eul(2), -.02, f);
const sube = (g, k) => eul(0, 0, k * 28 * sua((g - 50) / 110));
// Carga y salto vertical: u = 0 agachado, 1 en lo más alto
const salta = (C, u, { x = .12, yc = .57, aire = .27, lean = -2, a = 166, b = 173 } = {}) => {
  const v = sua(u / .6), br = sua(u / .8), g = mix(-46, a, br), p = { giro: eul(mix(36, lean, v)), pelvis: V(0, mix(yc, parado(C, x) + .1 + aire, u), mix(-.23, -.02, v)), tronco: recto(mix(3, -2, v), mix(2, -1, v), mix(-4, -1, v), mix(-9, -4, v), mix(-8, -2, v)), clav: lados(k => sube(g, k)), mano: lados(k => dobla(k, g, mix(-24, b, br), mix(.22, .16, br), mix(.1, .05, br))), pie: {} };
  p.alPecho = c => { for (const s of ['L', 'R']) p.pie[s] = apoya(c, s, x, -.035, { ab: 10, rod: .42, imp: sua(u / .2) }); }; return p;
};
// Mezcla la postura de pie con la de agachado (v)
const carga = (C, v, op = {}) => { const q = salta(C, 0, op), x = op.x ?? .12; return { ...q, giro: eul(mix(2, 36, v)), pelvis: V(0, mix(parado(C, x), q.pelvis.y, v), mix(-.02, -.23, v)), tronco: recto(mix(-1, 3, v), mix(1, 2, v), mix(-1, -4, v), mix(-3, -9, v), mix(-1, -8, v)), clav: lados(() => eul()), mano: lados(k => dobla(k, mix(2, -46, v), mix(14, -24, v), mix(.16, .22, v), mix(.04, .1, v))) }; };
// De pie (0), manos al suelo (1) y piernas atrás (2): plancha o, con baja, cadera cerca del suelo
const alSuelo = (C, t, { h = 0, baja = 0 } = {}) => {
  const v = Math.min(1, t), q = Math.max(0, t - 1), P = alto(C, 19.4, .09), DZ = -.06, air = onda(q), W = k => V(k * .2, .058 + h, .37);
  const y1 = baja ? .165 : P.pelvis.y, z1 = P.pelvis.z + DZ + (baja ? .045 : 0), e = q, G = mix(mix(2, 77, v), baja ? 76 : 71.6, e), b = baja * e, n = 1 - e;
  const p = { giro: eul(G), pelvis: V(0, mix(mix(parado(C), .43, v), y1, baja ? e ** 1.7 : e) + h * v + (baja ? .2 : .13) * air, mix(mix(-.02, -.25, v), z1, e)), tronco: recto(mix(-1, 6, v) * n + 1 * e - 15 * b, mix(1, 6, v) * n + 1 * e - 15 * b, mix(-1, 0, v) * n + 2 * e - 9 * b, mix(-3, -14, v) * n - 10 * e - 2 * b, mix(-1, -12, v) * n - 8 * e), clav: lados(k => eul(0, k * -6 * v, 0)), mano: {}, pie: {} };
  p.alPecho = c => { for (const s of ['L', 'R']) { const k = signo(s), o = hombro(c, p, s);
    p.mano[s] = pasa(fija(dobla(k, mix(2, 30, v), mix(14, 46, v)), o), { en: W(k), dedos: V(k * .06, 0, 1), palma: V(0, -1, 0), polo: V(k * .7, .3, -1), puno: .06 }, sua((v - .35) / .65));
    const a = apoya(c, s, .12, -.035, { ab: 10, pre: 24 * v, h, rod: .45 }), f = { ...talon(C, k, .09, -.92 + DZ, 63), polo: V(k * .1, -1, .1) }; f.en.y += h; const m = mezcla(a, f, baja ? e ** .75 : e); m.en.y += .1 * air; m.punta = mix(a.punta || 0, f.punta, e); m.polo = V(k * mix(.45, .1, e), -sua(e * 1.6), 1 - .9 * sua((e - .3) / .7)); p.pie[s] = m; } };
  return p;
};
// Brazos de carrera: w = 1, el izquierdo delante
const corre = (w, amp = 1) => lados(k => { const q = (1 + k * w) / 2; return dobla(k, mix(-42, 30, q) * amp, mix(36, 122, q), .2, mix(.02, -.22, q), .45); });

// Curva suave y periódica que pasa por los puntos [fase, valor…]
const ciclo = (K, x) => {
  const n = K.length, P = i => { const q = K[(i % n + n) % n], v = Math.floor(i / n); return [q[0] + v, ...q.slice(1)]; }; x -= Math.floor(x); if (x < K[0][0]) x += 1; let i = 0; while (P(i + 1)[0] <= x) i++;
  const [a, b, c, d] = [P(i - 1), P(i), P(i + 1), P(i + 2)], h = c[0] - b[0], u = (x - b[0]) / h, u2 = u * u, u3 = u2 * u;
  return b.slice(1).map((y, j) => { j++; const m0 = (c[j] - a[j]) / (c[0] - a[0]) * h, m1 = (d[j] - b[j]) / (d[0] - b[0]) * h; return (2 * u3 - 3 * u2 + 1) * y + (u3 - 2 * u2 + u) * m0 + (3 * u2 - 2 * u3) * c[j] + (u3 - u2) * m1; });
};
// Zancada de carrera en la cinta: fase, avance de la bola del pie, inclinación del pie; en el aire, además, altura
const PISADA = .36, LARGO = .52, pisada = f => [.3 - LARGO * f / PISADA, f < .1 ? mix(-5, 0, sua(f / .1)) : 50 * sua((f - .1) / .3) ** 1.3];
const VUELO = [[.5, -.36, .33, 82], [.64, -.12, .31, 66], [.79, .2, .2, 24], [.92, .37, .075, -4]];

export const CARDIO = {
  jSentadilla: { nombre: 'Sentadilla con salto', cuadro: [2.65, 1.5], musculos: { cuadriceps: 1, gluteo: 1, gemelos: .6, soleo: .4, isquios: .3 }, material: 'nada', camara: [52, 5, 3.4, 1.22], fuerza: [.5, .7, 1, .85],
    fases: [[.45, .5, ''], [.32, 1, ''], [.4, .5, ''], [.4, 0, '']], pose: (t, C) => (t <= .5 ? carga(C, t * 2) : salta(C, t * 2 - 1)), coloca: nada },
  jBurpee: { nombre: 'Burpees', cuadro: [2.6, 1.9], centroZ: -.25, musculos: { cuadriceps: 1, gluteo: 1, pecho: .5, recto: .5, delt_ant: .4, triceps: .35, gemelos: .4 }, material: 'nada', camara: [62, 7, 3.4, 1.2], fuerza: [.6, .8, .9, 1, .8, .5],
    fases: [[.4, 1, ''], [.3, 2, ''], [.3, 1, ''], [.45, -1, ''], [.34, .35, ''], [.35, 0, '']],
    pose(t, C) { if (t >= 0) return alSuelo(C, t); const s = -t, p = alSuelo(C, 0), g = mix(2, 168, sua(s / .9)); p.pelvis.y += .36 * s; p.giro = eul(mix(2, -2, s)); p.clav = lados(k => sube(g, k)); p.mano = lados(k => dobla(k, g, mix(14, 174, sua(s / .9)))); p.alPecho = c => { for (const l of ['L', 'R']) p.pie[l] = apoya(c, l, .12, -.035, { ab: 10, rod: .45, imp: sua(s / .5) }); }; return p; }, coloca: nada },
  jRodillas: { nombre: 'Rodillas altas', cuadro: [1.95, 1.4], musculos: { flexor_cadera: 1, cuadriceps: 1, gemelos: .6, recto: .5, gluteo: .35 }, material: 'nada', camara: [58, 6, 2.8, .92], fuerza: [1, 1],
    fases: [[.28, 1, ''], [.28, -1, '']],
    pose(t, C) {
      const p = { giro: eul(3, 5 * t, 0), pelvis: V(0, parado(C, .08, .992) + .012 + .04 * (1 - t * t), -.02), tronco: recto(1, 1, 0, -3, -1), clav: lados(() => eul()), mano: corre(-t), pie: {} };
      p.tronco.torax = eul(1, -7 * t); p.tronco.pecho = eul(0, -5 * t); p.tronco.cabeza = eul(-1, 7 * t);
      p.alPecho = c => { for (const s of ['L', 'R']) p.pie[s] = levanta(c, s, apoya(c, s, .08, -.035, { pre: 12 }), sua(((1 + signo(s) * t) / 2 - .3) / .7), 94, 6, 12, 58); }; return p;
    }, coloca: nada },
  jTalones: { nombre: 'Talones al glúteo', cuadro: [1.95, 1.4], musculos: { isquios: 1, gemelos: .7, cuadriceps: .4, soleo: .4 }, material: 'nada', camara: [112, 6, 2.8, .9], fuerza: [1, 1],
    fases: [[.26, 1, ''], [.26, -1, '']],
    pose(t, C) {
      const p = CARDIO.jRodillas.pose(t, C); p.mano = corre(-t, .85);
      p.alPecho = c => { for (const s of ['L', 'R']) p.pie[s] = levanta(c, s, apoya(c, s, .08, -.035, { pre: 12 }), sua(((1 + signo(s) * t) / 2 - .3) / .7), 4, 136, 14, 0); }; return p;
    }, coloca: nada },
  jZancada: { nombre: 'Zancadas con salto', cuadro: [2.15, 1.6], centroZ: -.08, musculos: { cuadriceps: 1, gluteo: 1, gluteo_med: .4, gemelos: .45, isquios: .35, aductores: .3 }, material: 'nada', camara: [68, 6, 3, .98], fuerza: [1, 1],
    fases: [[.6, -1, ''], [.6, 1, '']],
    pose(t, C) {
      const a = Math.abs(t), p = { giro: eul(mix(3, 7, a), 4 * t), pelvis: V(0, .505 + .62 * (1 - a * a), -.08), tronco: recto(0, 1, 0, -4, -2), clav: lados(() => eul()), mano: corre(-t, 1.05), pie: {} };
      p.alPecho = c => { const g = sua((a - .6) / .24); for (const s of ['L', 'R']) { const k = signo(s), w = k * t, J = c.arrastra('pelvis', 'cadera', s);
        const del = { ...talon(C, k, .13, .4, mix(24, 0, sua((a - .7) / .2)), 4), polo: V(k * .14, .1, 1) }, det = { ...talon(C, k, .11, -.49, mix(66, 60, a)), polo: V(k * .06, -.25, 1) };
        const vuelo = { en: J.clone().add(V(k * .02, -.64 - .03 * w, .4 * w - .02)), polo: V(k * .1, 0, 1), giro: eul(mix(40, 14, (w + 1) / 2)), punta: 0 }; p.pie[s] = mezcla(vuelo, w > 0 ? del : det, g); } }; return p;
    }, coloca: nada },
  jTijera: { nombre: 'Saltos de tijera', cuadro: [2.35, 1.7], musculos: { delt_lat: 1, gluteo_med: 1, gemelos: .7, aductores: .6, cuadriceps: .4, trap_sup: .35 }, material: 'nada', camara: [18, 5, 3, 1.1], fuerza: [.9, 1],
    fases: [[.3, 1, ''], [.3, 0, '']],
    pose(t, C) {
      const x = mix(.07, .37, t), o = onda(t), g = mix(9, 170, t), pre = mix(12, 8, t) + 26 * o, y = parado(C, x, .982) + .018 + .05 * o;
      const p = { giro: eul(2), pelvis: V(0, y, -.02), tronco: recto(-1, 1, -1, -2, -1), clav: lados(k => eul(0, 0, k * 28 * sua((g - 60) / 110))), pie: {},
        mano: lados(k => { const u = V(k * Math.sin(g * D), -Math.cos(g * D), .1 + .06 * o), f = sua((g - 80) / 90), polo = V(k * mix(.15, .9, f), -.25 * onda(g / 180), mix(-1, .25, f)); return { en: A => A.clone().addScaledVector(u.clone().normalize(), .527), dedos: u, palma: palma(k, u, polo), polo, puno: .12 }; }) };
      p.alPecho = c => { for (const s of ['L', 'R']) { const q = apoya(c, s, x, -.035, { ab: mix(6, 14, t), pre, rod: .2 + t * .5 }); p.pie[s] = q; } }; return p;
    }, coloca: nada },
  jBoxeo: { nombre: 'Boxeo de sombra', cuadro: [1.95, 1.6], centroZ: .1, musculos: { delt_ant: 1, triceps: .7, pecho: .5, serrato: .6, oblicuos: .6, gemelos: .3 }, material: 'nada', camara: [48, 6, 2.8, .92], fuerza: [1, .6, 1, .6],
    fases: [[.25, 1, ''], [.25, 0, ''], [.25, -1, ''], [.25, 0, '']],
    pose(t, C) {
      const j = Math.max(0, t), r = Math.max(0, -t), yp = -24 - 8 * j + 34 * r, y1 = -5 * j + 7 * r, y2 = -7 * j + 9 * r, y3 = -6 * j + 9 * r, tot = yp + y1 + y2 + y3;
      const p = { giro: eul(5, yp), pelvis: V(0, .862 - .012 * (j + r), -.02 + .03 * j + .05 * r), tronco: { lumbar: eul(3, y1), torax: eul(3, y2), pecho: eul(1, y3), cuello: eul(-1, -tot * .45), cabeza: eul(4, -tot * .5) }, clav: { L: eul(0, mix(-8, -20, j), 5), R: eul(0, mix(8, 20, r), -5) }, mano: {}, pie: {} };
      p.alPecho = c => { const m = c.arrastra('pecho', 'cabeza'); for (const s of ['L', 'R']) { const k = signo(s), h = hombro(c, p, s), e = s === 'L' ? j : r, G = V(k * .088, m.y - .115, m.z + (k > 0 ? .25 : .19)), F = V(0, m.y - .05, m.z + 1).sub(h).normalize().multiplyScalar(.522).add(h), en = G.lerp(F, e), polo = V(k * mix(.3, .75, e), -1, mix(.1, 0, e)), M = ik(h, en, BRAZO, ANTE, polo).M; p.mano[s] = { en, polo, dedos: en.clone().sub(M), palma: V(-k * (1 - sua(e * 1.1)), -1.1 * sua(e * 1.1), mix(-.5, 0, e)), puno: 1 }; }
        p.pie.L = apoya(c, 'L', .11, .17, { ab: -4, pre: 6 * r, rod: .1 }); p.pie.R = apoya(c, 'R', .15, -.27, { ab: mix(38, 8, r), pre: mix(24, 44, r) - 4 * j, rod: mix(.8, .2, r) }); }; return p;
    }, coloca: nada },
  jPecho: { nombre: 'Saltos con rodillas al pecho', cuadro: [2.3, 1.5], musculos: { cuadriceps: 1, gluteo: 1, flexor_cadera: .7, recto: .6, gemelos: .6 }, material: 'nada', camara: [58, 5, 3.2, 1.05], fuerza: [1, .8, .8],
    fases: [[.25, 1, ''], [.45, .14, ''], [.25, 0, '']],
    pose(t, C) {
      const p = salta(C, t, { yc: .62, aire: .34, lean: 12, a: 62, b: 104 }), g = sua((t - .42) / .58); p.tronco = recto(mix(3, 8, t), mix(2, 6, t), mix(-4, 2, t), -7, -5);
      p.alPecho = c => { for (const s of ['L', 'R']) p.pie[s] = levanta(c, s, apoya(c, s, .12, -.035, { ab: 10, rod: .42, imp: 1 }), g, 118, 12, 26, 44); }; return p;
    }, coloca: nada },
  jSprawl: { nombre: 'Sprawls', cuadro: [1.95, 2], centroZ: -.28, musculos: { recto: 1, cuadriceps: .8, delt_ant: .6, triceps: .5, gluteo: .5, flexor_cadera: .6, pecho: .4 }, material: 'esterilla', camara: [58, 9, 3, .84], fuerza: [.6, .9, 1, .8],
    fases: [[.3, 1, ''], [.25, 2, ''], [.3, 1, ''], [.3, 0, '']], pose(t, C) { const p = alSuelo(C, t, { h: SUELO, baja: 1 }); if (t < 1) { p.pelvis.y += SUELO * (1 - t); } return p; }, coloca(m) { m.esterilla.position.z = -.3; } },
  jCajon: { nombre: 'Saltos al cajón', cuadro: [2.35, 1.7], centroZ: .02, musculos: { cuadriceps: 1, gluteo: 1, gemelos: .6, soleo: .4, isquios: .35 }, material: 'cajon', camara: [70, 8, 3.2, 1.08], fuerza: [.6, 1, .8, .5],
    fases: [[.45, 1, ''], [.6, 2, ''], [.5, 3, ''], [.9, 4, '']],
    pose(t, C) {
      const H = .4, A = -.335, B = .28, dz = A + .035, y0 = parado(C), S = { ab: 8, rod: .4 };
      if (t <= 1) { const p = carga(C, t, { yc: .6 }); p.pelvis.z += dz; p.alPecho = c => { for (const s of ['L', 'R']) p.pie[s] = apoya(c, s, .12, A, S); }; return p; }
      const e = V(0, H + .56, B - .17), cima = V(0, H + y0, B + .015);
      if (t <= 2) { const u = t - 1, v = sua(u / .45), w = sua((u - .5) / .5), g = mix(mix(-46, 118, sua(u / .55)), 58, w), p = { giro: eul(mix(mix(36, 6, v), 33, w)), pelvis: V(0, mix(.6, e.y, sua(u / .8)) + .3 * onda((u - .08) / .92), mix(dz - .23, e.z, sua((u - .08) / .85))), tronco: recto(mix(3, 0, v) + 3 * w, 2, -3, -8, -7), clav: lados(k => sube(g, k)), mano: lados(k => dobla(k, g, mix(mix(-24, 134, sua(u / .55)), 84, w), mix(.22, .2, v), mix(.1, .04, v))), pie: {} };
        p.alPecho = c => { const f = sua((u - .28) / .52); for (const s of ['L', 'R']) { const q = mezcla(apoya(c, s, .12, A, { ...S, imp: 1 }), apoya(c, s, .12, B, { ...S, h: H }), f); q.en.y += .17 * Math.sin(Math.PI * f); p.pie[s] = q; } }; return p; }
      if (t <= 3) { const u = t - 2, p = { giro: eul(mix(33, 2, u)), pelvis: e.clone().lerp(cima, u), tronco: recto(mix(3, -1, u), mix(2, 1, u), mix(-3, -1, u), mix(-8, -3, u), mix(-7, -1, u)), clav: lados(k => sube(mix(58, 2, u), k)), mano: lados(k => dobla(k, mix(58, 2, u), mix(84, 14, u), .2, .04)), pie: {} }; p.alPecho = c => { for (const s of ['L', 'R']) p.pie[s] = apoya(c, s, .12, B, { ...S, h: H }); }; return p; }
      // baja andando hacia atrás: primero un pie y luego el otro
      const u = t - 3, a = Math.min(1, u / .52), b = Math.max(0, (u - .48) / .52), o = onda(u), p = { giro: eul(2 + 13 * o), pelvis: V(.03 * Math.sin(2 * Math.PI * u), mix(mix(H + y0, .905, sua(a)), y0, sua(b)), mix(mix(cima.z, -.2, sua(a)), dz - .02, sua(b))), tronco: recto(-1, 1, -1, -3 + 6 * o, -1 + 6 * o), clav: lados(() => eul()), mano: lados(k => dobla(k, 2 + 16 * o, 14 + 22 * o, mix(.2, .16, sua(u / .5)) + .1 * o, .04)), pie: {} };
      p.alPecho = c => { for (const [s, f] of [['R', a], ['L', b]]) { const q = mezcla(apoya(c, s, .12, B, { ...S, h: H }), apoya(c, s, .12, A, S), sua(f)); q.en.z = mix(B, A, sua(f / .75)); q.en.y = mix(H + .078, .078, sua((f - .35) / .65)) + .06 * onda(f / .8); q.giro = eul(26 * onda(f), signo(s) * 8); if (f <= 0 || f >= 1) p.pie[s] = apoya(c, s, .12, f ? A : B, { ...S, h: f ? 0 : H }); else p.pie[s] = q; } }; return p;
    }, coloca: nada },
  jSwing: { nombre: 'Swing con kettlebell', cuadro: [1.95, 1.85], centroZ: .12, musculos: { gluteo: 1, isquios: 1, lumbares: .6, delt_ant: .35, cuadriceps: .3, antebrazo: .3 }, material: 'kettleAsa', camara: [66, 7, 2.9, .9], fuerza: [1, .5],
    fases: [[.55, 1, ''], [.6, 0, '']],
    pose(t, C) {
      const v = sua(t / .8), g = mix(-32, 88, t), p = { giro: eul(mix(60, -2, v)), pelvis: V(0, mix(.775, alta(C, .2, eul(2), -.02, .998), v), mix(-.23, -.01, v)), tronco: recto(mix(1, -2, v), mix(1, -1, v), mix(-1, -1, v), mix(-10, -2, v), mix(-10, 0, v)), clav: lados(k => eul(0, k * -7, k * -3)), mano: {}, pie: lados(k => ({ en: V(k * .2, .078, -.035), polo: V(k * .5, 0, 1), giro: eul(0, k * 16) })) };
      p.alPecho = c => { const h = hombro(c, p), r = Math.sqrt(.528 ** 2 - (h.x - .047) ** 2), q = eul(-g), d = V(0, -1, .02).applyQuaternion(q), n = V(0, -.02, -1).applyQuaternion(q), w = V(.047, h.y - Math.cos(g * D) * r, h.z + Math.sin(g * D) * r); this.pesa = w.clone().setX(0).addScaledVector(d, AG.c[0]).addScaledVector(n, AG.c[1]); this.gira = eul(-g + 8 * onda(t)); Object.assign(p.mano, lados(k => ({ en: V(k * w.x, w.y, w.z), dedos: d, palma: n, polo: V(k * .8, 0, -1).applyQuaternion(q) }))); }; return p;
    }, coloca(m) { m.kettleAsa.position.copy(this.pesa); m.kettleAsa.quaternion.copy(this.gira); } },
  jComba: { nombre: 'Saltar a la comba', cuadro: [2.2, 1.9], musculos: { gemelos: 1, soleo: .8, cuadriceps: .4, antebrazo: .5, delt_lat: .3 }, material: 'comba', camara: [42, 6, 2.9, 1.02], fuerza: [1, 1],
    fases: [[.2, 1, ''], [.2, 0, '']],
    pose(t, C) {
      const f = ((t % 1) + 1) % 1, j = Math.max(0, -Math.cos(2 * Math.PI * f)), aire = .09 * j, carga = Math.max(0, Math.cos(2 * Math.PI * f)), p = { giro: eul(2), pelvis: V(0, parado(C, .07, .985) + .035 + aire - .028 * carga, -.02), tronco: recto(-1, 1, -1, -2, 0), clav: lados(() => eul()), mano: {}, pie: {} };
      p.alPecho = c => { for (const s of ['L', 'R']) { const k = signo(s); p.pie[s] = apoya(c, s, .07, -.035, { pre: 26 - 8 * carga, rod: .2, imp: .5 }); p.pie[s].en.y = Math.max(p.pie[s].en.y, talon(c, k, .1, .075, 26).en.y + aire * .9);
        const h = hombro(c, p, s), a = 2 * Math.PI * f, q = V(k * .345, h.y - .405 + .012 * Math.cos(a), h.z + .2 + .012 * Math.sin(a)), d = V(k * .32, -.12, 1), n = V(-k * .45, .85, .1), g = agarre(q, d, n, { polo: V(k * .35, -.2, -1) }); p.mano[s] = g; (this.asa ||= {})[s] = [q, V().crossVectors(d, n).multiplyScalar(k).normalize()]; } this.f = f; }; return p;
    }, coloca(m) {
      const u = m.comba.userData, a = 2 * Math.PI * this.f, P = {}; for (const s of ['L', 'R']) { const [q, x] = this.asa[s], X = x.clone().multiplyScalar(Math.sign(x.x) * signo(s)); u['puno' + s].position.copy(q).addScaledVector(X, .035); u['puno' + s].quaternion.setFromUnitVectors(V(1, 0, 0), X); P[s] = q.clone().addScaledVector(X, .11); }
      const c = P.L.clone().add(P.R).multiplyScalar(.5), R = c.y - .012; u.traza(i => { const w = Math.PI * i, r = R * Math.sin(w) ** .55, x = P.L.x * Math.cos(w) * (1 + .12 * Math.sin(w)); return V(x, c.y + Math.cos(a) * r, c.z + Math.sin(a) * r); });
    } },
  jCuerdas: { nombre: 'Cuerdas de batalla', cuadro: [1.8, 2.8], centroZ: .8, musculos: { delt_ant: 1, delt_lat: .7, biceps: .5, triceps: .5, recto: .5, cuadriceps: .4, antebrazo: .6, dorsal: .3 }, material: 'batalla', camara: [56, 9, 3.2, .8], fuerza: [1, 1],
    fases: [[.22, 1, ''], [.22, 0, '']],
    pose(t, C) {
      const f = 2 * Math.PI * t, s0 = Math.sin(f), p = { giro: eul(27, 3 * s0), pelvis: V(0, .66 + .008 * Math.cos(2 * f), -.2), tronco: { lumbar: eul(1, 2 * s0), torax: eul(0, 4 * s0), pecho: eul(-3, 4 * s0), cuello: eul(-8, -5 * s0), cabeza: eul(-8, -6 * s0) }, clav: lados(k => eul(0, k * -8, k * (3 + 6 * k * s0))), mano: {}, pie: lados(k => ({ en: V(k * .19, .078, -.035), polo: V(k * .5, 0, 1), giro: eul(0, k * 14) })) };
      p.alPecho = c => { this.f = t; this.asa = {}; for (const s of ['L', 'R']) { const k = signo(s), w = k * s0, h = hombro(c, p, s), q = V(k * .2, .86 + .2 * w, h.z + .37 - .05 * w * w), d = V(0, .45 + .3 * w, .85), n = V(-k, 0, 0); p.mano[s] = agarre(q, d, n, { polo: V(k * .5, -1, -.5) }); this.asa[s] = [q, V(0, -d.z, d.y).normalize()]; } }; return p;
    }, coloca(m) {
      const u = m.batalla.userData; for (const s of ['L', 'R']) { const k = signo(s), [q, x] = this.asa[s], a = q.clone().addScaledVector(x, .07), B = .84, A = .2, F = u.fin; tensa(u['tope' + s], q.clone().addScaledVector(x, -.09), q.clone().addScaledVector(x, .07));
        const o = v => k * Math.sin(2 * Math.PI * (this.f - 1.7 * v)); u['traza' + s](v => { const y = .03 + (B - .03) * (1 - v) ** 2.1 + A * (1 - v) ** .6 * o(v) * (v < .001 ? 1 : 1), z0 = mix(a.z, F.z, v), r = V(mix(a.x, k * .02, v ** 1.4), Math.max(.021, y) + (F.y - .03) * v ** 6, z0); return r.lerp(a, Math.max(0, 1 - v / .1) ** 2); }); }
    } },
  jRemo: { nombre: 'Remo en máquina', cuadro: [1.55, 2.3], centroZ: .16, musculos: { cuadriceps: 1, dorsal: 1, gluteo: .7, trap_med: .7, biceps: .5, isquios: .4, lumbares: .4, delt_post: .4 }, material: 'ergo', camara: [68, 9, 2.8, .66], fuerza: [1, .5],
    fases: [[.65, 2, ''], [.95, 0, '']],
    pose(t) {
      const l = sua(t / 1.35), b = sua((t - .55) / 1.1), r = sua((t - 1.05) / .95), g = mix(26, -20, b), p = { giro: eul(g), pelvis: V(0, .475, mix(.2, -.222, l)), tronco: recto(mix(4, -1, b), mix(5, 0, b), mix(2, -2, b), mix(-14, 6, b), mix(-12, 6, b)), clav: lados(k => eul(0, k * mix(-10, 16, r), 0)), mano: {}, pie: {} };
      p.alPecho = c => { this.z = c.P.pelvis.z; for (const s of ['L', 'R']) { const k = signo(s); const g2 = -45 + 16 * (1 - l), f = talon(c, k, .13, .688, g2); f.en.y += .31; f.punta = -45 - g2; f.polo = V(k * .15, 1, .2); p.pie[s] = f; }
        const h = hombro(c, p), W = V(0, 1.2, .128).sub(c.J.pecho).applyQuaternion(c.R.pecho).add(c.P.pecho), lej = V(0, mix(.7, .78, b), 0); lej.z = h.z + Math.sqrt(.52 ** 2 - (h.y - lej.y - .04) ** 2 - .004) + .06; const q = this.q = lej.lerp(W, r), d = V(0, mix(-.12, .06, r), 1), n = V(0, -1, mix(-.12, .06, r)); Object.assign(p.mano, lados(k => agarre(q.clone().add(V(k * .19, 0, 0)), d, n, { polo: V(k * mix(.5, .45, r), -.7, -.5) }))); }; return p;
    }, coloca(m) { const u = m.ergo.userData; u.asiento.position.set(0, .345, this.z - .01); u.barra.position.copy(this.q); tensa(u.cadena, this.q, u.sale); } },
  jBici: { nombre: 'Bici estática', cuadro: [1.95, 1.7], centroZ: .1, musculos: { cuadriceps: 1, gluteo: .7, gemelos: .5, isquios: .4, flexor_cadera: .35, soleo: .35 }, material: 'bici', camara: [66, 7, 2.9, .9], fuerza: [1, 1],
    fases: [[.52, 1, ''], [.52, 0, '']],
    pose(t, C) {
      const p = { giro: eul(27), pelvis: V(.004 * Math.sin(2 * Math.PI * t), 1.033, -.19), tronco: recto(4, 5, 2, -13, -11), clav: lados(k => eul(0, k * -7, 0)), pie: {}, mano: {} }; this.f = t;
      p.alPecho = c => { for (const s of ['L', 'R']) { const k = signo(s), a = 2 * Math.PI * t + (k > 0 ? 0 : Math.PI), y = .35 + .165 * Math.cos(a), z = .1 + .165 * Math.sin(a), q = talon(C, k, .125, z, 17 - 11 * Math.sin(a - .5)); q.en.y += y + .012; q.punta = 0; q.polo = V(k * .16, .2, 1); p.pie[s] = q; }
        Object.assign(p.mano, lados(k => agarre(V(k * .19, 1.147, .5), V(-k * .12, -.5, 1), V(-k, -.35, -.2), { polo: V(k * .6, -1, -.2), puno: .9 }))); }; return p;
    }, coloca(m) { const u = m.bici.userData; for (const s of ['L', 'R']) { const k = signo(s), a = 2 * Math.PI * this.f + (k > 0 ? 0 : Math.PI), y = .35 + .165 * Math.cos(a), z = .1 + .165 * Math.sin(a); tensa(u['biela' + s], V(k * .06, .35, .1), V(k * .06, y, z)); u['pedal' + s].position.set(k * .118, y, z); u['pedal' + s].rotation.x = (17 - 11 * Math.sin(a - .5)) * D; } } },
  jCinta: { nombre: 'Carrera en cinta', cuadro: [2.15, 1.85], centroZ: .08, musculos: { cuadriceps: 1, gemelos: .8, isquios: .6, gluteo: .6, soleo: .5, flexor_cadera: .4 }, material: 'cinta', camara: [62, 6, 3, 1], fuerza: [1, 1],
    fases: [[.24, 1, ''], [.24, 0, '']],
    pose(t, C) {
      const H = .15, w = -Math.cos(2 * Math.PI * (t + .06)), p = { giro: eul(6, -5 * w), pelvis: V(0, H + .885 + .022 * Math.cos(4 * Math.PI * (t - .43)), 0), tronco: { lumbar: eul(1, 3 * w), torax: eul(1, 5 * w), pecho: eul(0, 5 * w), cuello: eul(-4, -4 * w), cabeza: eul(-3, -4 * w) }, clav: lados(() => eul()), mano: corre(-w * -1, 1), pie: {} }; this.f = t;
      const base = f => { const [z, a] = pisada(f), q = talon(C, 1, .075, z, a); return [q.en.y, q.en.z, a]; }, K = [0, .12, .24, PISADA].map(f => [f, ...base(f)]); for (const [f, z, y, a] of VUELO) K.push([f, y + .075, z - .1, a]);
      for (const s of ['L', 'R']) { const k = signo(s), f = (((t + (k > 0 ? 0 : .5)) % 1) + 1) % 1; let y, z, a, pu = 0; if (f <= PISADA) { [y, z, a] = base(f); pu = -Math.max(0, a); } else { [y, z, a] = ciclo(K, f); pu = -a * (1 - sua((f - PISADA) / .08)); } p.pie[s] = { en: V(k * .05, y + H, z), polo: V(k * .1, 0, 1), giro: eul(a, k * 4), punta: pu }; }
      return p;
    }, coloca(m) { const paso = LARGO / PISADA / 4, x = (((this.f * 4) % 1) + 1) % 1; m.cinta.userData.rayas.forEach((r, i) => { r.position.z = .78 - (i + x) * paso; r.visible = r.position.z > -.82; }); } },
};
