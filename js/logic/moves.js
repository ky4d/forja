// Mover sesiones dentro de la semana. No toca el plan: guarda qué día «presta» su
// sesión a cada fecha (store.moves.map: { fecha: fecha de origen }). Siempre es un
// intercambio entre dos días de la misma semana, así que no se pierde ninguna sesión.
import { store } from './store.js';
import { iso, parseISO, mondayOf, addDays } from '../util.js';

// Si cambias de plan, los cambios hechos para el anterior dejan de valer
export function planSig(st = store.get()) {
  const g = st.goal;
  if (g) return `obj|${g.start}|${[].concat(g.goals?.length ? g.goals : g.goal).join('+')}`;
  return `sem|${st.weekly}|${st.monthly || ''}|${st.monthlyStart || ''}`;
}
const current = () => { const m = store.get().moves; return m?.map && m.sig === planSig() ? m.map : {}; };

// Día del plan cuya sesión toca en esa fecha (la misma fecha si no se ha movido)
export function srcOf(date) {
  const s = current()[iso(date)];
  return s ? parseISO(s) : date;
}
export const isMoved = date => !!current()[iso(date)];
export const weekHasMoves = mon => [...Array(7)].some((_, i) => isMoved(addDays(mon, i)));

function save(map) {
  const old = iso(addDays(mondayOf(new Date()), -70)); // se guardan unas 10 semanas para el cumplimiento
  store.set({ moves: { sig: planSig(), map: Object.fromEntries(Object.entries(map).filter(([k, v]) => k !== v && k >= old)) } });
}
export function swapDays(a, b) {
  if (iso(mondayOf(a)) !== iso(mondayOf(b))) return false;
  const map = { ...current() }, sa = iso(srcOf(a)), sb = iso(srcOf(b));
  map[iso(a)] = sb; map[iso(b)] = sa;
  save(map);
  return true;
}
export function resetWeek(mon) {
  const map = { ...current() };
  for (let i = 0; i < 7; i++) delete map[iso(addDays(mon, i))];
  save(map);
}
