// Vuelta a la calma a medida: estiramientos para los músculos que has trabajado.
// Cuenta las series de cada músculo (principal = 1, secundario = 0,5), toma los
// más trabajados y elige un estiramiento para cada uno, sin repetir.
import { EX } from '../data/exercises.js';
import { CIRC } from '../data/routines.js';

// Estiramientos por músculo, del preferido al alternativo
export const STRETCH_FOR = {
  pecho: ['estiramiento-pecho'],
  hombros: ['estiramiento-hombro', 'estiramiento-pecho'],
  biceps: ['estiramiento-pecho'],
  triceps: ['estiramiento-triceps'],
  espalda: ['estiramiento-dorsal', 'postura-nino'],
  lumbares: ['rodillas-pecho', 'postura-nino'],
  core: ['cobra'],
  piernas: ['estiramiento-cuadriceps', 'estiramiento-flexores'],
  gluteos: ['estiramiento-gluteo'],
  isquios: ['estiramiento-isquios'],
  gemelos: ['estiramiento-gemelos'],
};
// Los que se hacen por lados llevan 2 series (una por lado)
const SIDES = new Set(['estiramiento-hombro', 'estiramiento-triceps', 'estiramiento-gemelos', 'estiramiento-gluteo', 'estiramiento-cuadriceps', 'estiramiento-flexores']);
// Orden cómodo: de pie, luego en el suelo
const ORDER = ['estiramiento-pecho', 'estiramiento-hombro', 'estiramiento-triceps', 'estiramiento-dorsal', 'estiramiento-gemelos', 'estiramiento-cuadriceps', 'estiramiento-isquios', 'estiramiento-flexores', 'estiramiento-gluteo', 'rodillas-pecho', 'cobra', 'postura-nino'];

// Carga por músculo a partir de una lista de ejercicios (con las series de cada uno)
export function loadOf(items) {
  const load = {};
  for (const { ex, sets = 1 } of items) {
    const e = EX[ex]; if (!e || e.type === 'movilidad') continue;
    e.primary.forEach(m => load[m] = (load[m] || 0) + sets);
    e.secondary.forEach(m => load[m] = (load[m] || 0) + sets / 2);
  }
  delete load.cardio;
  return load;
}
export const loadOfLog = log => loadOf((log || []).filter(s => !s.warm).map(s => ({ ex: s.ex, sets: 1 })));
export const loadOfSession = s => loadOf(s.blocks.flatMap(b => b.circuit ? ((b.def || CIRC[b.circuit])?.items || []).map(ex => ({ ex, sets: (b.def || CIRC[b.circuit])?.rounds || 1 })) : b.items || []));

// Elige hasta `max` estiramientos para los músculos más trabajados
export function pickStretches(load, max = 6) {
  const muscles = Object.entries(load).filter(([, v]) => v > 0).sort((a, b) => b[1] - a[1]).map(([m]) => m);
  const picked = [], covered = [];
  for (const m of muscles) {
    if (picked.length >= max) break;
    const id = (STRETCH_FOR[m] || []).find(x => !picked.includes(x) && EX[x]);
    if (id) { picked.push(id); covered.push(m); }
    else if ((STRETCH_FOR[m] || []).some(x => picked.includes(x))) covered.push(m);
  }
  // Sin datos (o solo cardio): una vuelta a la calma general
  if (!picked.length) picked.push('estiramiento-cuadriceps', 'estiramiento-isquios', 'estiramiento-pecho', 'postura-nino');
  picked.sort((a, b) => ORDER.indexOf(a) - ORDER.indexOf(b));
  return { ids: picked, muscles: covered };
}

export function stretchItems(ids, secs = 30) {
  return ids.map(id => ({ ex: id, sets: SIDES.has(id) ? 2 : 1, secs, rest: SIDES.has(id) ? 5 : 10 }));
}
export function stretchSession(load, { secs = 30, max = 6 } = {}) {
  const { ids, muscles } = pickStretches(load, max);
  return { id: 'estiramientos', name: 'Estiramientos', focus: 'Vuelta a la calma', muscles, blocks: [{ name: 'Estiramientos', cool: true, items: stretchItems(ids, secs) }] };
}

// Cambia la vuelta a la calma fija de una sesión por una a medida de sus ejercicios
export function tailorCool(session) {
  const i = session.blocks.findIndex(b => b.cool);
  if (i < 0) return session;
  const { ids } = pickStretches(loadOfSession({ blocks: session.blocks.filter(b => !b.cool) }), 4);
  const blocks = session.blocks.slice(); blocks[i] = { ...blocks[i], items: stretchItems(ids) };
  return { ...session, blocks };
}

export const stretchMinutes = s => Math.max(1, Math.round(s.blocks[0].items.reduce((t, it) => t + it.sets * (it.secs + it.rest), 0) / 60));
