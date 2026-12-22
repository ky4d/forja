// Repetir un entreno anterior. Si era una sesión o circuito que sigue existiendo y
// no cambiaste ejercicios, se vuelve a empezar tal cual. Si no (entreno libre,
// ejercicios cambiados o sesión borrada), se monta una sesión con lo que hiciste:
// mismos ejercicios y series, en el mismo orden. Los pesos los propone el entreno
// a partir de tu historial, así que salen ya actualizados.
import { EX } from '../data/exercises.js';
import { SESS, CIRC } from '../data/routines.js';
import { circuitSession, exercisesOf } from './workout.js';

function original(h) {
  if (h.id?.startsWith('circuito:')) { const c = CIRC[h.id.slice(9)]; return c ? circuitSession(c) : null; }
  if (h.id?.startsWith('ejercicio:')) return null;
  return SESS[h.id] || null;
}

export const canRepeat = h => !h.fmt && (h.log || []).some(s => EX[s.ex] && !s.warm);

export function repeatSession(h) {
  const log = (h.log || []).filter(s => EX[s.ex] && !s.warm);
  if (!log.length) return null;
  const orig = original(h);
  if (orig) {
    const ids = new Set(exercisesOf(orig));
    if (log.every(s => ids.has(s.ex))) return orig;
  }
  // Rest y orden de la sesión original cuando existe
  const restOf = {};
  orig?.blocks.forEach(b => (b.items || []).forEach(i => { restOf[i.ex] ??= i.rest; }));
  const by = new Map();
  for (const s of log) {
    if (s.mini) { const p = by.get(s.ex); if (p) p.tech = s.tech; continue; } // trozos de una serie especial
    const it = by.get(s.ex) || { ex: s.ex, sets: 0, reps: 0, secs: 0 };
    it.sets++; if (s.tech) it.tech = s.tech;
    if (s.secs != null) it.secs = Math.max(it.secs, s.secs); else it.reps = Math.max(it.reps, s.target || s.reps || 0);
    by.set(s.ex, it);
  }
  const items = [...by.values()].map(it => ({
    ex: it.ex, sets: Math.min(10, it.sets),
    ...(it.secs ? { secs: it.secs } : { reps: it.reps || EX[it.ex].def?.reps || 10 }),
    rest: restOf[it.ex] ?? EX[it.ex].def?.rest ?? 60, ...(it.tech ? { tech: it.tech } : {}),
  }));
  return { id: h.id || 'repetir', name: h.name, focus: 'Repetición', blocks: [{ name: 'Principal', items }] };
}
