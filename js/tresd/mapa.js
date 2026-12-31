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
  'estiramiento-isquios': 'mIsquios', 'estiramiento-cuadriceps': 'mCuadriceps', 'circulos-brazos': 'mCirculos', 'postura-nino': 'mNino', 'estiramiento-flexores': 'mFlexores',
  'estiramiento-pecho': 'mPecho', 'estiramiento-hombro': 'mHombro', 'estiramiento-triceps': 'mTriceps', 'estiramiento-dorsal': 'mDorsal', 'estiramiento-gemelos': 'mGemelos',
  'estiramiento-gluteo': 'mGluteo', 'rodillas-pecho': 'mRodillas', cobra: 'mCobra', 'balanceo-piernas': 'mBalanceo', gusano: 'mGusano',
};
// Punto del recorrido (0 inicio, 1 final, −1 final con el otro lado) al empezar cada fase. Lo normal es ir y volver
const PASOS = { plancha: [1, 1], 'sentadilla-pared': [1, 1], hollow: [1, 1], 'bird-dog': [0, 1, 0, 1], 'dead-bug': [0, 1, 0, -1], 'toques-hombro': [0, 1, 0, -1], gusano: [0, .5, 1, .5] };
const GIRA = new Set(['circulos-brazos']); // da la vuelta entera a ritmo constante, sin ir y volver
const ALTERNA = new Set(['zancada', 'zancada-atras']); // cada repetición, una pierna

export const quiere3D = () => store.get().figure !== '2d';
export const clave3D = id => M[id] || null;
export const TODOS_3D = Object.keys(M);

// Punto del recorrido en un instante de la animación. dir: hacia dónde va (para la intensidad del músculo)
export function recorrido(id, clip, t, reps = 0) {
  const fr = clip.frames, n = fr.length, P = PASOS[id] || [0, 1];
  let i = n - 1; while (i > 0 && fr[i].t0 > t) i--;
  if (GIRA.has(id)) return { t: t / (fr[n - 1].t0 + fr[n - 1].hold + fr[n - 1].d), a: 0, b: 1, quieto: false, i };
  const u = t - fr[i].t0, a = P[i % P.length], b = P[(i + 1) % n % P.length], k = u < fr[i].hold ? 0 : Math.min(1, (u - fr[i].hold) / fr[i].d);
  const s = ALTERNA.has(id) && reps % 2 ? -1 : 1;
  return { t: (a + (b - a) * (.5 - .5 * Math.cos(Math.PI * k))) * s, a, b, quieto: a === b, i };
}
// Imagen fija de un ejercicio para las listas
export const imagen3D = (id, tono) => `img/figuras/${tono}/${id}.webp`;
