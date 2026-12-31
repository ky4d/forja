// Cambiar un ejercicio por otro equivalente: alternativas del mismo patrón de
// movimiento (o que trabajan los mismos músculos) y sustituciones guardadas
// («usar siempre X en lugar de Y»), que se aplican a todas las sesiones.
import { EX, EXERCISES } from '../data/exercises.js';
import { CIRC } from '../data/routines.js';
import { EQUIP } from '../data/catalog.js';
import { SLOTS } from './planner.js';
import { store } from './store.js';
import { isWeighted } from './stats.js';

export const savedSwaps = () => store.get().swaps || {};

// A qué ejercicio se cambia uno (siguiendo como mucho 3 cambios encadenados)
export function swapOf(id, extra = null, saved = savedSwaps()) {
  const map = { ...saved, ...(extra || {}) };
  let cur = id;
  for (let i = 0; i < 3 && map[cur] && EX[map[cur]] && map[cur] !== id; i++) cur = map[cur];
  return cur;
}

// Ajusta la prescripción si el nuevo ejercicio va por tiempo y el viejo por reps (o al revés)
export function swapItem(it, to) {
  if (to === it.ex) return it;
  const ex = EX[to], out = { ...it, ex: to, from: it.ex };
  if (ex.mode === 'time' && it.reps != null) { delete out.reps; out.secs = ex.def.secs || 30; }
  if (ex.mode === 'reps' && it.secs != null && it.reps == null) { delete out.secs; out.reps = ex.def.reps || 10; }
  return out;
}

// Sesión con las sustituciones aplicadas (no modifica la original)
// En una sesión ya adaptada a casa no cuentan los cambios guardados: son para el gimnasio
export function applySwaps(session, extra = null) {
  const saved = session.home ? {} : savedSwaps(), map = { ...saved, ...(extra || {}) };
  if (!Object.keys(map).length) return session;
  return {
    ...session,
    blocks: session.blocks.map(b => {
      if (b.circuit) {
        const c = b.def || CIRC[b.circuit];
        if (!c) return b;
        const items = c.items.map(id => swapOf(id, extra, saved));
        return items.some((id, i) => id !== c.items[i]) ? { ...b, def: { ...c, items, from: c.items } } : b;
      }
      return { ...b, items: b.items.map(it => swapItem(it, swapOf(it.ex, extra, saved))) };
    }),
  };
}

const slotsOf = id => Object.entries(SLOTS).filter(([, ids]) => ids.includes(id)).map(([k]) => k);
export const equipText = ex => ex.equip.filter(e => e !== 'corporal').map(e => EQUIP[e]).join(', ') || 'Sin material';

// Alternativas ordenadas: primero las del mismo patrón, luego las que comparten músculo principal
export function alternatives(id, max = 8) {
  const ex = EX[id];
  if (!ex) return [];
  const same = new Set(slotsOf(id).flatMap(s => SLOTS[s]));
  same.delete(id);
  const score = e => {
    let sc = 0;
    if (same.has(e.id)) sc += 10;
    sc += e.primary.filter(m => ex.primary.includes(m)).length * 3;
    if (e.type === ex.type) sc += 2;
    if (e.mode === ex.mode) sc += 1;
    if (isWeighted(e.id) === isWeighted(ex.id)) sc += 4; // material parecido primero
    sc += e.equip.filter(q => q !== 'corporal' && ex.equip.includes(q)).length;
    sc -= Math.abs(e.level - ex.level) * .5;
    return sc;
  };
  return EXERCISES
    .filter(e => e.id !== id && (same.has(e.id) || (e.type === ex.type && e.primary.some(m => ex.primary.includes(m)))))
    .map(e => ({ ex: e, score: score(e), why: same.has(e.id) ? 'Mismo movimiento' : 'Trabaja los mismos músculos' }))
    .sort((a, b) => b.score - a.score)
    .slice(0, max);
}

export function saveSwap(from, to) {
  const m = { ...savedSwaps() };
  if (!to || to === from) delete m[from]; else m[from] = to;
  for (const k of Object.keys(m)) if (m[k] === k) delete m[k];
  store.set({ swaps: m });
}
export const removeSwap = from => saveSwap(from, null);
