// Rutinas creadas por el usuario: se guardan en el store y se mezclan con las
// del catálogo (SESSIONS, CIRCUITS, WEEKLY) para que toda la app las vea igual.
import { SESSIONS, SESS, CIRCUITS, CIRC, WEEKLY, WEEK } from '../data/routines.js';
import { store } from './store.js';
import { canSpecial } from './special.js';

export const MY_WEEK = 'mi-semana';
export const newId = p => `${p}-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 5)}`;
const shortOf = name => (name.match(/\p{L}+/gu) || ['MI']).slice(0, 2).map(w => w[0]).join('').toUpperCase().padEnd(2, name[1]?.toUpperCase() || 'I');

export function syncCustom() {
  const st = store.get();
  for (const [arr, map, list] of [[SESSIONS, SESS, st.mySessions], [CIRCUITS, CIRC, st.myCircuits]]) {
    for (let i = arr.length - 1; i >= 0; i--) if (arr[i].custom) { delete map[arr[i].id]; arr.splice(i, 1); }
    [...list].reverse().forEach(x => { const o = { ...x, custom: true }; arr.unshift(o); map[o.id] = o; });
  }
  let w = WEEK[MY_WEEK];
  if (!w) {
    w = { id: MY_WEEK, name: 'Mi semana', level: 0, custom: true, desc: 'Tu propio plan: elige qué sesión toca cada día, incluidas las que has creado.', days: [] };
    WEEKLY.push(w); WEEK[MY_WEEK] = w;
  }
  w.days = st.myWeek.map(id => (id && SESS[id] ? id : null));
}

const clamp = (v, a, b, d) => { v = Math.round(+v); return Number.isFinite(v) ? Math.min(b, Math.max(a, v)) : d; };
export const LIMITS = { sets: [1, 10, 3], reps: [1, 100, 10], secs: [5, 600, 30], rest: [0, 600, 60], work: [5, 300, 40], crest: [0, 120, 20], rounds: [1, 10, 3], roundRest: [0, 300, 60] };
const lim = (k, v) => clamp(v, ...LIMITS[k]);

export function normalizeSession(d) {
  const name = d.name.trim() || 'Mi sesión';
  const blocks = d.blocks.map(b => b.circuit
    ? (CIRC[b.circuit] ? { name: b.name.trim() || 'Circuito', circuit: b.circuit } : null)
    : (b.items.length ? {
      name: b.name.trim() || 'Bloque',
      items: b.items.map((it, i) => ({ ex: it.ex, sets: lim('sets', it.sets), ...(it.reps != null ? { reps: lim('reps', it.reps) } : { secs: lim('secs', it.secs) }), rest: lim('rest', it.rest), ...(it.pair && i > 0 ? { pair: true } : {}), ...(it.reps != null && canSpecial(it.ex, it.tech) ? { tech: it.tech } : {}) })),
    } : null)).filter(Boolean);
  return { id: d.id, name, short: shortOf(name), focus: d.focus.trim() || 'Mi rutina', level: +d.level || 0, desc: d.desc.trim(), blocks };
}

export function normalizeCircuit(d) {
  const name = d.name.trim() || 'Mi circuito';
  return {
    id: d.id, name, level: +d.level || 0, desc: d.desc.trim(), items: [...d.items],
    work: lim('work', d.work), rest: lim('crest', d.rest), rounds: lim('rounds', d.rounds), roundRest: lim('roundRest', d.roundRest),
  };
}

function upsert(key, item) {
  const list = [...store.get()[key]];
  const i = list.findIndex(x => x.id === item.id);
  if (i >= 0) list[i] = item; else list.unshift(item);
  store.set({ [key]: list }); syncCustom();
}
function remove(key, id) {
  const list = [...store.get()[key]], index = list.findIndex(x => x.id === id);
  if (index < 0) return null;
  const [item] = list.splice(index, 1);
  store.set({ [key]: list }); syncCustom();
  return { key, item, index };
}

export const saveSession = s => upsert('mySessions', s);
export const saveCircuit = c => upsert('myCircuits', c);
export const deleteSession = id => remove('mySessions', id);
export const deleteCircuit = id => remove('myCircuits', id);
export function restoreRemoved({ key, item, index }) {
  const list = [...store.get()[key]];
  list.splice(Math.min(index, list.length), 0, item);
  store.set({ [key]: list }); syncCustom();
}
export function setMyWeekDay(i, sid) {
  const days = [...store.get().myWeek];
  days[i] = sid || null;
  store.set({ myWeek: days }); syncCustom();
}
// Sesiones propias que usan un circuito (para avisar antes de borrarlo)
export const sessionsUsing = cid => store.get().mySessions.filter(s => s.blocks.some(b => b.circuit === cid));
