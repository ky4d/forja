// Qué ejercicios tienen figura 3D y cómo se reparte su recorrido entre las fases de la animación.
// Va aparte del modelo para que la app arranque sin cargar nada de 3D.
import { store } from '../logic/store.js';

const M = {
  sentadilla: 'libre', 'sentadilla-barra': 'sentadilla', zancada: 'zancadaLibre', 'peso-muerto': 'muerto', 'puente-gluteos': 'puente',
  flexiones: 'flexiones', 'press-banca': 'press', 'fondos-banco': 'fondosBanco', 'press-militar': 'militar', 'remo-barra': 'remo',
  dominadas: 'dominadas', 'curl-biceps': 'curl', plancha: 'plancha', crunch: 'crunch', 'mountain-climbers': 'escaladores', 'hip-thrust': 'empuje',
  'sentadilla-bulgara': 'bulgara', 'peso-muerto-rumano': 'rumano', 'sentadilla-goblet': 'goblet', 'elevacion-talones': 'talones',
  'press-banca-mancuernas': 'bancaPesas', 'remo-mancuerna': 'remoMano', 'elevaciones-frontales': 'frontales', 'extension-triceps': 'tricepsAlto',
  superman: 'superman', 'bird-dog': 'birdDog', 'elevacion-piernas': 'piernas', 'dead-bug': 'deadBug', 'flexiones-rodillas': 'rodillas',
  'flexiones-diamante': 'diamante', 'flexiones-pica': 'pica', 'fondos-suelo': 'fondosSuelo', 'remo-invertido': 'invertido', 'elevaciones-y': 'enY',
  'sentadilla-pared': 'pared', 'puente-una-pierna': 'puenteUna', 'patada-gluteo': 'patada', hollow: 'hollow', 'toques-hombro': 'toques',
  'jalon-pecho': 'jalon', 'remo-polea': 'remoPolea', 'triceps-polea': 'triceps', 'curl-polea': 'curlPolea', 'face-pull': 'facePull',
  'prensa-piernas': 'prensa', 'extension-cuadriceps': 'extension', 'curl-femoral': 'femoral', 'press-pecho-maquina': 'pressMaquina',
  'press-inclinado-mancuernas': 'inclinado', 'curl-martillo': 'martillo', 'subida-cajon': 'cajon', 'press-frances': 'frances',
  'zancada-atras': 'zancadaAtras', 'sentadilla-sumo': 'sumo', 'buenos-dias': 'buenos', 'puente-isquios': 'puenteIsquios',
  'elevaciones-laterales': 'laterales', 'fondos-paralelas': 'fondos', 'zancada-mancuernas': 'zancada', 'gemelos-maquina': 'gemelos', contractora: 'contractora',
  'estiramiento-isquios': 'mIsquios', 'estiramiento-cuadriceps': 'mCuadriceps', 'circulos-brazos': 'mCirculos', 'postura-nino': 'mNino', 'estiramiento-flexores': 'mFlexores',
  'estiramiento-pecho': 'mPecho', 'estiramiento-hombro': 'mHombro', 'estiramiento-triceps': 'mTriceps', 'estiramiento-dorsal': 'mDorsal', 'estiramiento-gemelos': 'mGemelos',
  'estiramiento-gluteo': 'mGluteo', 'rodillas-pecho': 'mRodillas', cobra: 'mCobra', 'balanceo-piernas': 'mBalanceo', gusano: 'mGusano',
  'sentadilla-salto': 'jSentadilla', burpees: 'jBurpee', 'rodillas-altas': 'jRodillas', 'talones-gluteo': 'jTalones', 'zancada-salto': 'jZancada', 'saltos-tijera': 'jTijera',
  'boxeo-sombra': 'jBoxeo', 'saltos-rodillas-pecho': 'jPecho', sprawl: 'jSprawl', 'saltos-cajon': 'jCajon', 'kettlebell-swing': 'jSwing',
  'saltar-comba': 'jComba', 'cuerdas-batalla': 'jCuerdas', 'remo-ergometro': 'jRemo', 'bici-estatica': 'jBici', 'cinta-correr': 'jCinta',
  'remo-mochila': 'hRemoMochila', 'remo-goma': 'hRemoGoma', 'jalon-goma': 'hJalonGoma', 'aperturas-goma': 'hAperturas', 'remo-mesa': 'hRemoMesa', 'remo-trx': 'hRemoTrx',
  'curl-mochila': 'hCurlMochila', 'curl-goma': 'hCurlGoma', 'curl-toalla': 'hCurlToalla', 'flexiones-pies-alto': 'hPiesAlto', 'flexiones-manos-alto': 'hManosAlto', 'flexiones-mochila': 'hFlexMochila',
  'press-goma': 'hPressGoma', 'laterales-garrafas': 'hLaterales', 'sentadilla-mochila': 'hSentadillaMochila', 'sentadilla-silla': 'hSentadillaSilla', 'curl-femoral-toalla': 'hFemoralToalla', 'paso-lateral-banda': 'hPasoLateral',
  'puente-minibanda': 'hPuenteMini', 'gemelo-escalon': 'hGemeloEscalon', 'plancha-lateral': 'hPlanchaLateral', 'rueda-abdominal': 'hRueda', 'plancha-fitball': 'hFitball', 'paseo-garrafas': 'hPaseo', cuerpo: 'cuerpo',
};
// Punto del recorrido (0 inicio, 1 final, −1 final con el otro lado) al empezar cada fase. Lo normal es ir y volver
const PASOS = { plancha: [1, 1], 'plancha-lateral': [1, 1], 'sentadilla-pared': [1, 1], hollow: [1, 1], 'bird-dog': [0, 1, 0, 1], 'dead-bug': [0, 1, 0, -1], 'toques-hombro': [0, 1, 0, -1], gusano: [0, .5, 1, .5],
  // con null no se para en esa fase: sigue de largo hasta la siguiente
  'sentadilla-salto': [0, .5, 1, .6], burpees: [0, 1, 2, 1, -1, .35], 'rodillas-altas': [1, -1], 'talones-gluteo': [1, -1], 'zancada-salto': [1, null, -1, null], 'boxeo-sombra': [0, 1, 0, -1],
  'saltos-rodillas-pecho': [0, 1, null, .14], sprawl: [0, 1, 2, 1], 'saltos-cajon': [0, 1, null, 2, 3], 'remo-ergometro': [0, null, 2, null] };
const FIN = { 'saltos-cajon': 4 }; // la última fase no vuelve por donde vino
const GIRA = new Set(['circulos-brazos', 'saltar-comba', 'cuerdas-batalla', 'bici-estatica', 'cinta-correr', 'paseo-garrafas']); // da la vuelta entera a ritmo constante, sin ir y volver
const ALTERNA = new Set(['zancada', 'zancada-atras', 'zancada-mancuernas', 'paso-lateral-banda']); // cada repetición, una pierna

export const quiere3D = () => store.get().figure !== '2d';
export const clave3D = id => M[id] || null;
export const TODOS_3D = Object.keys(M);

// El cuerpo de pie, para el mapa y las fichas de los músculos: se comporta como un ejercicio que no se mueve
export const CUERPO = { id: 'cuerpo', name: 'Tu cuerpo', equip: [], primary: [], secondary: [], anim: null };
// Músculos de la figura que forman cada grupo de la app, y colores del mapa según el nivel (0–4) de cada grupo
export const ZONA = { pecho: ['pecho_sup', 'pecho'], hombros: ['delt_ant', 'delt_lat', 'delt_post', 'manguito'], espalda: ['trap_sup', 'trap_med', 'dorsal'], biceps: ['biceps'], triceps: ['triceps'], core: ['recto', 'oblicuos', 'serrato'], lumbares: ['lumbares'], piernas: ['cuadriceps'], gluteos: ['gluteo', 'gluteo_med'], isquios: ['isquios'], gemelos: ['gemelos', 'soleo'] };
export const tinte = niveles => ({ mapa: true, m: Object.fromEntries(Object.entries(niveles).flatMap(([k, n]) => (ZONA[k] || []).map(g => [g, n / 4]))) });

// Punto del recorrido en un instante de la animación. dir: hacia dónde va (para la intensidad del músculo)
export function recorrido(id, clip, t, reps = 0) {
  const fr = clip.frames, n = fr.length, P = PASOS[id] || [0, 1];
  let i = n - 1; while (i > 0 && fr[i].t0 > t) i--;
  if (GIRA.has(id)) return { t: t / (fr[n - 1].t0 + fr[n - 1].hold + fr[n - 1].d), a: 0, b: 1, quieto: false, i };
  let j = i, e = i + 1; while (P[j % P.length] === null) j--; while (e < n && P[e % P.length] === null) e++;
  const u = t - fr[j].t0, d = (e < n ? fr[e].t0 : fr[n - 1].t0 + fr[n - 1].hold + fr[n - 1].d) - fr[j].t0 - fr[j].hold, a = P[j % P.length], b = e < n ? P[e % P.length] : FIN[id] ?? P[0], k = u < fr[j].hold ? 0 : Math.min(1, (u - fr[j].hold) / d);
  const s = ALTERNA.has(id) && reps % 2 ? -1 : 1;
  return { t: (a + (b - a) * (.5 - .5 * Math.cos(Math.PI * k))) * s, a, b, quieto: a === b, i };
}
// Imagen fija de un ejercicio para las listas
export const imagen3D = (id, tono) => `img/figuras/${tono}/${id}.webp`;
