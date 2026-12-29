// «Récord a la vista»: cuánto falta en la serie de ahora para batir tu mejor marca del ejercicio.
import { EX } from '../data/exercises.js';
import { store } from './store.js';
import { metricOf, isWeighted } from './stats.js';
import { stepOf } from './adapt.js';
import { esc } from '../util.js';

const nf = n => (Math.round(n * 10) / 10).toLocaleString('es-ES');
const reps = n => `${n} ${n === 1 ? 'repetición' : 'repeticiones'}`;

// Mejor serie hasta ahora, contando las de hoy: { v, s, today } o null si es la primera vez
export function bestSet(id, log = [], hist = store.get().history) {
  const m = metricOf(id); let best = null;
  const see = (s, now) => { if (s.ex !== id || s.warm) return; const v = m.of(s); if (v != null && (!best || v > best.v)) best = { v, s, today: now }; };
  for (const h of hist) for (const s of h.log || []) see(s, false);
  for (const s of log) see(s, true);
  return best;
}

// now: { reps, kg } o { secs }. Devuelve { won, text } o null
export function recordHint(id, now, best) {
  if (!best || EX[id].type === 'movilidad') return null;
  const m = metricOf(id), v = m.of(now), b = best.s;
  const mark = b.secs != null && m.key === 'secs' ? `${b.secs} s` : m.key === 'rm' ? `${nf(b.kg)} kg × ${b.reps}` : reps(b.reps);
  const tail = `Tu mejor serie${best.today ? ' (hoy)' : ''}: ${mark}.`;
  if (v != null && v > best.v) return { won: true, text: `<strong>¡Con esto bates tu récord!</strong> ${esc(tail)}` };
  if (m.key === 'secs') return now.secs ? { won: false, text: `A <b>${best.v - now.secs + 1} s</b> del récord. ${esc(tail)}` } : null;
  if (m.key === 'reps') return { won: false, text: `A <b>${reps(best.v - (now.reps || 0) + 1)}</b> del récord. ${esc(tail)}` };
  if (!now.kg) return { won: false, text: esc(tail) };
  // Con el peso de ahora: repeticiones que harían falta (la estimación vale hasta 12)
  let need = 0; for (let r = 1; r <= 12 && !need; r++) if (m.of({ kg: now.kg, reps: r }) > best.v) need = r;
  if (need && need - now.reps <= 4) return { won: false, text: `A <b>${reps(need - now.reps)}</b> del récord con ${nf(now.kg)} kg. ${esc(tail)}` };
  // O el peso que haría falta con estas repeticiones
  const st = stepOf(id); let kg = now.kg; const top = now.kg * 1.25 + st;
  while (now.reps && kg <= top && !(m.of({ kg, reps: now.reps }) > best.v)) kg += st;
  if (now.reps && kg <= top) return { won: false, text: `Con <b>${nf(kg)} kg × ${now.reps}</b> lo bates. ${esc(tail)}` };
  return { won: false, text: esc(tail) };
}
export const recordHTML = (id, now, best) => { const h = recordHint(id, now, best); return h ? `<p class="prec${h.won ? ' won' : ''}"><span class="pi" aria-hidden="true">★</span><span>${h.text}</span></p>` : ''; };
export const canRecord = id => isWeighted(id) || EX[id].type !== 'movilidad';
