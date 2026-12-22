// Tests de forma: tres pruebas cortas que se repiten cada 4 semanas para ver cuánto mejoras.
// store.tests: [{ date, id, v, var? }]. Solo se comparan intentos de la misma variante.
import { store } from './store.js';
import { iso, today, parseISO, addDays } from '../util.js';

export const EVERY = 28;
export const TESTS = [
  { id: 'flexiones', name: 'Flexiones seguidas', unit: 'reps', kind: 'libre', vars: [{ id: 'flexiones', name: 'Completas' }, { id: 'flexiones-rodillas', name: 'Con rodillas' }], how: 'Todas las que puedas sin parar y con buena técnica: el pecho baja cerca del suelo y el cuerpo va en bloque. Termina cuando te pares o pierdas la postura.' },
  { id: 'plancha', name: 'Plancha', unit: 's', kind: 'crono', vars: [{ id: 'plancha', name: 'Antebrazos' }], how: 'Aguanta con la espalda recta. Para el cronómetro cuando la cadera se hunda o suba.' },
  { id: 'sentadillas', name: 'Sentadillas en un minuto', unit: 'reps', kind: 'minuto', vars: [{ id: 'sentadilla', name: 'Sin peso' }], how: 'Todas las que puedas en 60 segundos. Baja hasta que el muslo quede paralelo al suelo.' },
];
export const TEST = Object.fromEntries(TESTS.map(t => [t.id, t]));
const all = () => store.get().tests || [];
export const varOf = e => e.var || TEST[e.id].vars[0].id;

export const listOf = (id, v = null) => all().filter(e => e.id === id && (!v || varOf(e) === v)).sort((a, b) => a.date < b.date ? -1 : 1);
// Un resultado por día, prueba y variante: si repites el mismo día, vale el mejor
export function addTest(id, variant, v, date = iso(today())) {
  const same = e => e.id === id && e.date === date && varOf(e) === variant, prev = all().find(same);
  store.set({ tests: [...all().filter(e => !same(e)), { date, id, var: variant, v: prev ? Math.max(prev.v, v) : v }] });
}
export const removeTest = (id, variant, date) => store.set({ tests: all().filter(e => !(e.id === id && e.date === date && varOf(e) === variant)) });

// { last, due: Date, days } de una prueba (days < 0: ya toca)
export function nextOf(id) {
  const last = listOf(id).at(-1);
  if (!last) return { last: null, due: null, days: null };
  const due = addDays(parseISO(last.date), EVERY);
  return { last, due, days: Math.round((due - today()) / 864e5) };
}
// Pruebas que ya hiciste alguna vez y toca repetir
export const dueTests = () => TESTS.filter(t => { const n = nextOf(t.id); return n.last && n.days <= 0; });
