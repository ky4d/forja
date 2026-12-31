// Errores típicos: cada uno parte de la postura buena y la estropea con fuerza e (0 bien, 1 mal).
// f cambia la postura antes de colocar el tronco; g, después (cuando ya se sabe dónde quedan hombros y agarres).
// T cambia el recorrido; zona: qué se enciende; cam: desde dónde se ve mejor. Los textos van en data/faults.js
import { eul } from './cuerpo.js';
import { V, sua, mueve } from './ejercicios.js';

// Zonas en la postura de partida (x en valor absoluto, y, z, radio)
const Z = { rodillas: [[.078, .45, -.02, .14]], lumbar: [[0, 1.0, -.1, .17]], espalda: [[0, 1.02, -.1, .16], [0, 1.16, -.13, .16], [0, 1.3, -.13, .15]], codos: [[.225, 1.1, -.034, .105]], hombros: [[.15, 1.4, -.02, .14], [.06, 1.44, -.05, .1]], cuello: [[0, 1.48, -.02, .11]], cadera: [[.08, .88, -.01, .165], [0, .95, -.05, .16]], talones: [[.072, .05, -.06, .12]], pies: [[.08, .04, .02, .16]], manos: [[.265, .8, .03, .14]], abdomen: [[0, 1.0, .1, .17]], tronco: [[0, 1.0, 0, .18], [0, 1.18, 0, .18], [0, 1.3, 0, .16]] };
export const zonas = n => n.split(' ').flatMap(k => Z[k]).slice(0, 4);

const LR = ['L', 'R'], K = s => s === 'L' ? 1 : -1, onda = x => Math.sin(Math.PI * Math.min(1, Math.max(0, x)));
// Dobla (positivo) o arquea (negativo) la espalda por tramos; com: parte que se compensa girando la cadera
const curva = (p, l, t = 0, c = 0, cu = 0, com = 0) => { const n = { ...p.tronco }, m = (k, a) => { if (a) n[k] = (n[k] || eul()).clone().multiply(eul(a)); }; m('lumbar', l); m('torax', t); m('pecho', c); m('cuello', cu); p.tronco = n; if (com) p.giro = eul(-(l + t + c) * com).multiply(p.giro); };
const inclina = (p, a) => { p.giro = eul(a).multiply(p.giro); };
const pelvis = (p, y, z, x = 0) => { p.pelvis = p.pelvis.clone().add(V(x, y, z)); };
const pie = (p, s, o) => { p.pie[s] = { ...p.pie[s], ...o }; };
const mano = (p, s, o) => { p.mano[s] = { ...p.mano[s], ...o }; };
const enM = (p, s, d) => { const en = p.mano[s].en; mano(p, s, { en: typeof en === 'function' ? A => en(A).clone().add(d) : en.clone().add(d) }); };
// Rodillas hacia dentro, talones arriba, codos hacia fuera, hombros encogidos
const dentro = (p, e, x = .03, L = LR) => { p.pie = { ...p.pie }; for (const s of L) { const o = p.pie[s].polo.clone(); o.x += (K(s) * x - o.x) * e; pie(p, s, { polo: o }); } };
const puntas = (p, C, a, L = LR) => { p.pie = { ...p.pie }; for (const s of L) { const m = p.pie[s], g = m.giro.clone().multiply(eul(a)), v = C.J.tobillo.clone().sub(C.J.bola); v.x *= K(s); const b = m.en.clone().sub(v.clone().applyQuaternion(m.giro)); pie(p, s, { en: b.add(v.applyQuaternion(g)), giro: g, punta: -a }); } };
const codos = (p, e, x, y, z, L = LR) => { p.mano = { ...p.mano }; for (const s of L) { const o = p.mano[s].polo.clone().normalize().lerp(V(K(s) * x, y, z).normalize(), e); mano(p, s, { polo: o }); } };
const encoge = (p, a, L = LR) => { p.clav = { ...p.clav }; for (const s of L) p.clav[s] = eul(0, 0, K(s) * a).multiply(p.clav[s]); };
// Lleva lo que se agarra (barra, asa, cabos) a otro sitio, con las manos detrás
const lleva = (p, ej, d) => { p.mano = { ...p.mano }; for (const s of LR) enM(p, s, d); for (const k of ['barra', 'pesa', 'asa']) if (ej[k]) ej[k] = ej[k].clone().add(d); if (ej.agarres) for (const s of LR) if (ej.agarres[s]) ej.agarres[s] = [ej.agarres[s][0].clone().add(d), ej.agarres[s][1]]; };
// Estira la pierna del todo moviendo el pie por el suelo
const alcanza = (c, p, f = .999) => { for (const s of LR) { const h = c.arrastra('pelvis', 'cadera', s), m = p.pie[s], L = (c.L.muslo + c.L.pierna) * f, dy = h.y - m.en.y, dx = h.x - m.en.x; pie(p, s, { en: V(m.en.x, m.en.y, h.z - Math.sqrt(Math.max(.01, L * L - dy * dy - dx * dx))) }); } };

// Errores que se repiten en muchos ejercicios. k: cuánto se nota en cada punto del recorrido
const abajo = t => sua(t), siempre = () => 1, inicio = t => 1 - sua(t), LADO = [82, 8];
const redonda = (k, l = 22, t = 16, c = 10, com = .5, mas = {}) => ({ zona: 'espalda', cam: LADO, f: (p, e, x) => curva(p, l * e * k(x), t * e * k(x), c * e * k(x), 0, com), ...mas });
const arquea = (k, l = 20, t = 8, com = .7, mas = {}, cu = 0) => ({ zona: 'lumbar', cam: LADO, f: (p, e, x) => curva(p, -l * e * k(x), -t * e * k(x), 0, cu * e * k(x), com), ...mas });
const valgo = (k = abajo, x = .03, L = LR, mas = {}) => ({ zona: 'rodillas', cam: [12, 6], f: (p, e, t) => dentro(p, e * k(t), x, L), ...mas });
const abre = (x, y, z, mas = {}) => ({ zona: 'codos', g: (p, e) => codos(p, e, x, y, z), ...mas });
const sube = (a, k = siempre, mas = {}) => ({ zona: 'hombros', cam: [150, 8], f: (p, e, t) => encoge(p, a * e * k(t)), ...mas });
const vaiven = (a, dz = .05, mas = {}) => ({ zona: 'lumbar', cam: LADO, f: (p, e, t) => { const b = onda(t * 1.15) * e; inclina(p, -a * b); curva(p, -9 * b, -4 * b); pelvis(p, -.012 * b, dz * b); }, ...mas });

export const FALLOS = {
  sentadilla: [
    { zona: 'talones', cam: LADO, f: (p, e, t, C) => { const b = e * sua(t); puntas(p, C, 26 * b); pelvis(p, .02 * b, .085 * b); inclina(p, -4 * b); } },
    valgo(),
    redonda(abajo, 26, 16, 6, .35)],
  'sentadilla-barra': [
    { zona: 'lumbar talones', cam: LADO, f: (p, e, t) => inclina(p, 15 * e * sua(t)), g: (p, e, t, c, ej) => { const d = V(0, 0, .12 * e * sua(t)); mueve(c, 0, d.z * .8); lleva(p, ej, V(0, 0, d.z * .8)); } },
    { zona: 'lumbar cadera', cam: LADO, f: (p, e, t) => { const b = e * onda(t); inclina(p, 24 * b); pelvis(p, .1 * b, -.02 * b); } },
    redonda(abajo, 26, 14, 4, .3)],
  'sentadilla-sumo': [valgo(abajo, .05), redonda(abajo, 24, 18, 12, .25)],
  'sentadilla-goblet': [
    { zona: 'manos lumbar', cam: LADO, f: (p, e, t) => inclina(p, 12 * e), g: (p, e, t, c, ej) => lleva(p, ej, V(0, -.03 * e, .17 * e)) },
    { zona: 'talones', cam: LADO, f: (p, e, t, C) => { const b = e * sua(t); puntas(p, C, 26 * b); pelvis(p, .02 * b, .07 * b); } }],
  'sentadilla-pared': [{ zona: 'rodillas', cam: LADO, f: (p, e, t) => { p.pie = { ...p.pie }; for (const s of LR) pie(p, s, { en: p.pie[s].en.clone().add(V(0, 0, -.2 * e)) }); } }],
  'sentadilla-bulgara': [{ zona: 'rodillas', cam: LADO, f: (p, e, t, C) => { p.pie = { ...p.pie }; pie(p, 'L', { en: p.pie.L.en.clone().add(V(0, 0, -.2 * e)) }); puntas(p, C, 16 * e * sua(t), ['L']); pelvis(p, 0, .03 * e); } }],
  zancada: [{ zona: 'rodillas', cam: LADO, f: (p, e, t, C) => { const b = e * sua(t); p.pie = { ...p.pie }; pie(p, 'L', { en: p.pie.L.en.clone().add(V(0, 0, -.23 * b)) }); puntas(p, C, 18 * b, ['L']); pelvis(p, .03 * b, .06 * b); } }],
  'zancada-mancuernas': [
    { zona: 'rodillas', cam: LADO, f: (p, e, t, C) => { const b = e * sua(t); p.pie = { ...p.pie }; pie(p, 'L', { en: p.pie.L.en.clone().add(V(0, 0, -.23 * b)) }); puntas(p, C, 18 * b, ['L']); pelvis(p, .03 * b, .06 * b); } },
    { zona: 'espalda', cam: LADO, f: (p, e, t) => { const b = e * sua(t); inclina(p, 26 * b); curva(p, 6 * b, 8 * b, 6 * b); } },
    valgo(abajo, -.22, ['L'])],
  'zancada-atras': [
    { zona: 'rodillas', cam: LADO, f: (p, e, t, C) => { const b = e * sua(t); p.pie = { ...p.pie }; pie(p, 'R', { en: p.pie.R.en.clone().add(V(0, 0, .2 * b)) }); puntas(p, C, 18 * b, ['L']); pelvis(p, .02 * b, .2 * b); } },
    { zona: 'espalda', cam: LADO, f: (p, e, t) => { const b = e * sua(t); inclina(p, 28 * b); curva(p, 6 * b, 8 * b, 6 * b); } }],
  'subida-cajon': [null, valgo(t => .4 + .6 * onda(t * .8 + .1), -.22, ['L'])],
  'peso-muerto': [
    redonda(t => 1 - .75 * sua(t), 24, 20, 14, .3),
    { zona: 'lumbar manos', cam: LADO, f: (p, e, t) => inclina(p, 6 * e * onda(t)), g: (p, e, t, c, ej) => { const z = .15 * e * (.35 + .65 * onda(t * .9 + .05)); mueve(c, -.012 * e, z * .85); lleva(p, ej, V(0, 0, z)); } },
    { zona: 'lumbar', cam: LADO, f: (p, e, t) => { const b = e * sua((t - .55) / .45); inclina(p, -4 * b); curva(p, -20 * b, -10 * b, -4 * b, 0, .2); }, g: (p, e, t, c, ej) => { const b = e * sua((t - .55) / .45); mueve(c, 0, .07 * b); } }],
  'peso-muerto-rumano': [
    { zona: 'rodillas', cam: LADO, f: (p, e, t) => { const b = e * sua(t); inclina(p, -26 * b); pelvis(p, -.24 * b, .07 * b); } },
    redonda(abajo, 24, 20, 14, .3)],
  'buenos-dias': [redonda(abajo, 24, 20, 12, .3), { zona: 'rodillas', cam: LADO, f: (p, e, t) => { const b = e * sua(t); inclina(p, -34 * b); pelvis(p, -.27 * b, .06 * b); } }],
  'puente-gluteos': [arquea(abajo, 18, 6, .6, {}, 14), { zona: 'pies', cam: LADO, f: (p, e, t, C) => puntas(p, C, 34 * e * (.3 + .7 * sua(t))) }],
  'hip-thrust': [arquea(abajo, 22, 12, .5), { zona: 'pies', cam: LADO, f: (p, e, t, C) => puntas(p, C, 32 * e * (.3 + .7 * sua(t))) }],
  'puente-una-pierna': [null, arquea(abajo, 18, 6, .6, {}, 14)],
  'puente-isquios': [null, arquea(abajo, 18, 6, .5, {}, 14)],
  'patada-gluteo': [arquea(abajo, 20, 10, .75), { zona: 'cadera', cam: [150, 22], f: (p, e, t) => { p.giro = p.giro.clone().multiply(eul(0, -20 * e * sua(t), 0)); } }],
  'bird-dog': [arquea(abajo, 20, 10, .75)],
  flexiones: [
    { zona: 'lumbar', cam: LADO, f: (p, e, t) => hunde(p, e) }, abre(1, .25, -.05, { cam: [40, 34] }),
    { zona: 'cuello', cam: LADO, T: (t, e) => t * (1 - .72 * e), f: (p, e, t) => curva(p, 0, 0, 4 * e, 34 * e * sua(t)) }],
  'flexiones-rodillas': [{ zona: 'cadera', cam: LADO, f: (p, e, t) => { inclina(p, 19 * e); pelvis(p, .13 * e, -.09 * e); } }, abre(1, .25, -.05, { cam: [40, 34] })],
  'flexiones-diamante': [abre(1, .3, -.1, { cam: [40, 34] }), { zona: 'lumbar', cam: LADO, f: (p, e, t) => hunde(p, e) }],
  plancha: [
    { zona: 'lumbar', cam: LADO, f: (p, e, t) => { const b = e * sua(t); inclina(p, -17 * b); curva(p, -10 * b, 6 * b, 6 * b); }, g: (p, e, t, c) => { if (t > .02 && e) alcanza(c, p); } },
    { zona: 'cadera', cam: LADO, f: (p, e, t) => inclina(p, 24 * e * sua(t)), g: (p, e, t, c) => { if (t > .02 && e) acercaPies(c, p, e * sua(t)); } }],
  'mountain-climbers': [{ zona: 'cadera', cam: LADO, f: (p, e, t) => { inclina(p, 24 * e); pelvis(p, .17 * e, -.02 * e); } }],
  'toques-hombro': [{ zona: 'cadera', cam: [160, 26], f: (p, e, t) => { p.giro = p.giro.clone().multiply(eul(0, 20 * e * t, 0)); pelvis(p, 0, 0, .07 * e * t); } }],
  crunch: [{ zona: 'cuello', cam: LADO, f: (p, e, t) => curva(p, 0, 0, 0, 30 * e * sua(t)), g: (p, e, t, c) => { const n = c.P.cabeza.clone().add(V(0, .06, -.1).applyQuaternion(c.R.cabeza)); p.mano = { ...p.mano }; for (const s of LR) { const k = K(s), m = p.mano[s], b = sua(e); mano(p, s, { en: A => (typeof m.en === 'function' ? m.en(A) : m.en).clone().lerp(n.clone().add(V(k * .1, .0, 0)), b), dedos: m.dedos.clone().lerp(V(-k * 1, .1, -.2), b), palma: m.palma.clone().lerp(V(0, .4, 1).applyQuaternion(c.R.cabeza), b), polo: m.polo.clone().lerp(V(k, .3, .2), b) }); } } }],
  'elevacion-piernas': [{ zona: 'lumbar abdomen', cam: LADO, f: (p, e, t) => { const b = e * (1 - sua(t)); inclina(p, 11 * b); curva(p, -26 * b, 8 * b, 5 * b); pelvis(p, .03 * b, 0); } }],
  'dead-bug': [{ zona: 'lumbar abdomen', cam: LADO, f: (p, e, t) => { const b = e * Math.min(1, Math.abs(t)); inclina(p, 11 * b); curva(p, -26 * b, 8 * b, 5 * b); pelvis(p, .03 * b, 0); } }],
  hollow: [{ zona: 'lumbar abdomen', cam: LADO, f: (p, e, t) => { const b = e * sua(t); inclina(p, 14 * b); curva(p, -30 * b, 4 * b, 4 * b); pelvis(p, .03 * b, 0); } }],
  superman: [{ zona: 'cuello', cam: LADO, f: (p, e, t) => curva(p, 0, 0, 0, -34 * e * sua(t)) }],
  'press-banca': [null, { zona: 'cadera', cam: LADO, f: (p, e, t) => puenteo(p, e * (.25 + .75 * sua(t))) }, abre(1, -.25, -.12, { cam: [20, 48] })],
  'press-inclinado-mancuernas': [null, abre(1, -.35, -.3, { cam: [20, 40] })],
  'press-frances': [abre(1, .15, .1, { zona: 'codos', cam: [175, 50] })],
  'press-pecho-maquina': [{ zona: 'espalda', cam: LADO, f: (p, e, t) => { const b = e * sua(t); inclina(p, 14 * b); curva(p, 6 * b, 8 * b, 6 * b); } }],
  contractora: [null, null, { zona: 'espalda', cam: LADO, f: (p, e, t) => { const b = e * sua(t); inclina(p, 14 * b); curva(p, 6 * b, 8 * b, 6 * b); } }],
  'press-militar': [arquea(t => .35 + .65 * sua(t), 22, 14, .45), { zona: 'rodillas', cam: LADO, f: (p, e, t) => pelvis(p, -.15 * e * onda(t * 1.9), 0) }],
  'elevaciones-laterales': [vaiven(15), sube(20, t => .35 + .65 * sua(t)), { zona: 'manos', cam: [10, 4], f: (p, e, t) => { const b = e * sua(t); p.mano = { ...p.mano }; for (const s of LR) { enM(p, s, V(-K(s) * .06 * b, .17 * b, .02 * b)); const k = K(s), d = p.mano[s].dedos.clone().lerp(V(k * .7, .7, .2), b); mano(p, s, { dedos: d, palma: V(k * .5, -.7, -.1).lerp(p.mano[s].palma, 1 - b), polo: p.mano[s].polo.clone().normalize().lerp(V(0, -1, 0), b) }); } } }],
  'elevaciones-frontales': [vaiven(17), { zona: 'hombros', cam: LADO, T: (t, e) => t * (1 + .75 * e) }],
  'extension-triceps': [abre(1, .15, .3, { cam: [12, 6] })],
  'triceps-polea': [{ zona: 'codos', g: (p, e, t, c, ej) => lleva(p, ej, V(0, .06 * e, .13 * e)), cam: [95, 6] }, { zona: 'espalda', cam: [95, 8], f: (p, e, t) => { const b = e * (.35 + .65 * sua(t)); inclina(p, 24 * b); curva(p, 5 * b, 8 * b, 6 * b); pelvis(p, 0, -.05 * b); } }],
  'curl-biceps': [vaiven(17), { zona: 'codos', cam: LADO, f: (p, e, t) => { const b = e * sua(t); p.mano = { ...p.mano }; for (const s of LR) enM(p, s, V(0, .07 * b, .13 * b)); } }],
  'curl-martillo': [vaiven(17), { zona: 'codos', cam: LADO, f: (p, e, t) => { const b = e * sua(t); p.mano = { ...p.mano }; for (const s of LR) enM(p, s, V(0, .07 * b, .13 * b)); } }],
  'curl-polea': [{ zona: 'codos', cam: LADO, g: (p, e, t, c, ej) => lleva(p, ej, V(0, .1 * e * sua(t), .14 * e * sua(t))) }, vaiven(15)],
  'remo-barra': [{ zona: 'lumbar', cam: LADO, f: (p, e, t) => { const b = e * sua(t); inclina(p, -27 * b); pelvis(p, 0, .09 * b); } }, redonda(siempre, 22, 18, 12, .35)],
  'remo-mancuerna': [{ zona: 'tronco', cam: [15, 20], f: (p, e, t) => { const b = e * sua(t), n = { ...p.tronco }; for (const [k, g] of [['lumbar', 8], ['torax', 14], ['pecho', 12]]) n[k] = n[k].clone().multiply(eul(0, -g * b, 0)); p.tronco = n; } }, sube(22, abajo, { cam: [20, 26], f: (p, e, t) => encoge(p, 24 * e * sua(t), ['L']) })],
  'remo-polea': [{ zona: 'lumbar', cam: LADO, f: (p, e, t) => inclina(p, e * (18 * (1 - t) - 26 * t)) }, redonda(inicio, 20, 20, 14, .1), sube(22, t => .3 + .7 * sua(t))],
  'jalon-pecho': [{ zona: 'lumbar', cam: LADO, f: (p, e, t) => inclina(p, -30 * e * sua(t)) }, null, sube(22, abajo)],
  'face-pull': [{ zona: 'codos', cam: [150, 10], g: (p, e, t, c, ej) => { const b = e * sua(t); lleva(p, ej, V(0, -.26 * b, .08 * b)); codos(p, b, .35, -1, -.5); } }, { zona: 'lumbar', cam: [95, 8], f: (p, e, t) => { const b = e * sua(t); inclina(p, -17 * b); pelvis(p, -.02 * b, .06 * b); } }],
  dominadas: [{ zona: 'cadera', cam: LADO, f: (p, e, t) => { const b = Math.sin(Math.PI * 2 * t) * e; inclina(p, 14 * b); curva(p, -12 * b, -4 * b); }, g: (p, e, t, c) => { const b = Math.sin(Math.PI * 2 * t) * e; p.pie = { ...p.pie }; for (const s of LR) pie(p, s, { en: p.pie[s].en.clone().add(V(0, .05 * Math.abs(b), -.26 * b)) }); } }, { zona: 'codos', T: (t, e) => t + (.55 - .55 * t) * e }],
  'remo-invertido': [{ zona: 'cadera', cam: LADO, f: (p, e, t) => { pelvis(p, -.15 * e, -.02 * e); inclina(p, 17 * e); } }, { zona: 'cuello', cam: LADO, f: (p, e, t) => curva(p, 0, 0, 0, 34 * e * sua(t)) }],
  'fondos-paralelas': [{ zona: 'hombros', cam: [62, 8], T: (t, e) => t * (1 + .28 * e) }, sube(22)],
  'fondos-banco': [{ zona: 'hombros', cam: [70, 10], T: (t, e) => t * (1 + .3 * e) }, abre(1, .1, -.45, { cam: [165, 24] })],
  'fondos-suelo': [null, sube(20, siempre, { cam: [30, 12] })],
  'gemelos-maquina': [null, { zona: 'rodillas', cam: [95, 6], f: (p, e, t) => pelvis(p, -.07 * e * (1 - .6 * t), 0) }],
};
// Los de casa: muchos son los mismos fallos con otro material
const F = FALLOS, manosAdelante = { zona: 'codos', cam: LADO, f: (p, e, t) => { const b = e * sua(t); p.mano = { ...p.mano }; for (const s of LR) enM(p, s, V(0, .06 * b, .11 * b)); } };
const cae = { zona: 'cadera', cam: LADO, f: (p, e) => { pelvis(p, -.13 * e, -.02 * e); inclina(p, 15 * e); } };
Object.assign(FALLOS, {
  'remo-mochila': [{ zona: 'lumbar', cam: LADO, f: (p, e, t) => { const b = e * sua(t); inclina(p, -25 * b); pelvis(p, 0, .08 * b); } }, redonda(siempre, 22, 18, 12, .35)],
  'remo-goma': [{ zona: 'lumbar', cam: LADO, f: (p, e, t) => inclina(p, e * (14 * (1 - t) - 26 * t)) }, redonda(inicio, 20, 20, 14, .1), sube(22, t => .3 + .7 * sua(t))],
  'jalon-goma': [{ zona: 'lumbar', cam: LADO, f: (p, e, t) => { const b = e * sua(t); inclina(p, -20 * b); curva(p, -6 * b, -5 * b); } }, sube(22, abajo)],
  'aperturas-goma': [sube(20, t => .35 + .65 * sua(t)), arquea(t => .3 + .7 * sua(t), 20, 10, .5)],
  'remo-mesa': [cae, F['remo-invertido'][1]], 'remo-trx': [{ ...cae, f: (p, e) => { pelvis(p, -.09 * e, -.1 * e); inclina(p, 17 * e); } }, F['remo-invertido'][1]],
  'curl-mochila': [vaiven(16), manosAdelante], 'curl-goma': [vaiven(17), manosAdelante],
  'flexiones-pies-alto': F.flexiones.slice(0, 2), 'flexiones-manos-alto': F.flexiones.slice(0, 2), 'flexiones-mochila': F.flexiones.slice(0, 2),
  'press-goma': F['press-militar'], 'laterales-garrafas': F['elevaciones-laterales'].slice(0, 2), 'sentadilla-mochila': F.sentadilla,
  'sentadilla-silla': [null, valgo(abajo, -.13, ['L'])], 'puente-minibanda': F['puente-gluteos'],
  'curl-femoral-toalla': [{ zona: 'cadera', cam: LADO, f: (p, e) => { inclina(p, 13 * e); curva(p, 4 * e, 2 * e, 0, -4 * e); } }, null],
  'gemelo-escalon': [null, { zona: 'rodillas', cam: [95, 6], f: (p, e, t) => pelvis(p, -.07 * e * (1 - .6 * t), 0) }],
  'plancha-lateral': [{ zona: 'cadera', cam: [6, 8], T: (t, e) => t * (1 - .8 * e) }, null],
  'rueda-abdominal': [{ zona: 'lumbar', cam: LADO, f: (p, e, t) => { const b = e * sua(t); curva(p, -20 * b, -6 * b, 0, 0, .55); pelvis(p, -.05 * b, .02 * b); } }, null],
  'plancha-fitball': [{ zona: 'lumbar', cam: LADO, f: (p, e) => { inclina(p, -15 * e); curva(p, -12 * e, 4 * e, 6 * e); } }, { zona: 'cadera', cam: LADO, f: (p, e) => inclina(p, 22 * e) }],
  'paseo-garrafas': [sube(20, siempre, { cam: [20, 8] }), { zona: 'espalda', cam: LADO, f: (p, e) => { inclina(p, 14 * e); curva(p, 6 * e, 8 * e, 6 * e); } }],
});
// Cadera hundida en plancha alta: baja la pelvis y el pecho se queda arriba
function hunde(p, e) { inclina(p, -9 * e); curva(p, -13 * e, 2 * e, 6 * e); pelvis(p, -.09 * e, 0); }
// Cadera despegada del banco, con los hombros en su sitio
function puenteo(p, b) { inclina(p, -15 * b); curva(p, -4 * b); pelvis(p, .125 * b, -.01 * b); }
// Al subir la cadera, los pies se acercan para que la pierna siga recta
function acercaPies(c, p, b) { for (const s of LR) { const h = c.arrastra('pelvis', 'cadera', s), m = p.pie[s], L = (c.L.muslo + c.L.pierna) * .998, dy = h.y - m.en.y, dx = h.x - m.en.x; pie(p, s, { en: m.en.clone().lerp(V(m.en.x, m.en.y, h.z - Math.sqrt(Math.max(.01, L * L - dy * dy - dx * dx))), Math.min(1, b * 3)) }); } }

// La postura del ejercicio con el error F puesto en fuerza e
export function falla(F, ej, t, C, e) {
  if (e <= 0) return ej.pose(t, C);
  const u = F.T ? F.T(t, e) : t, p = ej.pose(u, C); F.f?.(p, e, u, C, ej);
  if (F.g) { const a = p.alPecho; p.alPecho = c => { a?.call(p, c); F.g(p, e, u, c, ej); }; }
  return p;
}
