// Pausas por vacaciones o enfermedad (store.pauses = [{ from, to, why }], de la más antigua a la
// más reciente; to = null si aún no sabes cuándo vuelves). Durante la pausa no toca nada, la racha
// no se rompe y el plan sigue después donde lo dejaste. Solo hay una actual o futura a la vez.
import { store } from './store.js';
import { iso, parseISO, today, addDays, mondayOf } from '../util.js';

export const WHY = {
  viaje: { name: 'Vacaciones', text: 'de vacaciones' },
  salud: { name: 'Enfermedad o lesión', text: 'por enfermedad o lesión' },
  otro: { name: 'Otro motivo', text: '' },
};
const list = () => store.get().pauses || [];
const span = (a, b) => Math.round((b - a) / 864e5) + 1;
// Último día: si no hay fecha de vuelta, la pausa llega (al menos) hasta hoy
const endOf = p => p.to ? parseISO(p.to) : new Date(Math.max(today(), parseISO(p.from)));
export const daysOff = p => span(parseISO(p.from), endOf(p));

export function pausedOn(date) {
  const k = iso(date);
  return list().find(p => k >= p.from && (!p.to || k <= p.to)) || null;
}
export const currentPause = (t = today()) => list().find(p => !p.to || p.to >= iso(t)) || null;
export const pastPauses = (t = today()) => list().filter(p => p.to && p.to < iso(t)).reverse();
export const pausedWeek = mon => [...Array(7)].some((_, i) => pausedOn(addDays(mon, i)));

// Semanas que se alarga el plan por cada pausa, contando solo los días dentro del plan
// (menos de 4 días no lo mueven: esas sesiones se recuperan en los días libres)
function weeksOff(p, start) {
  const a = parseISO(p.from), from = a < start ? start : a, end = endOf(p);
  return end < from ? 0 : Math.round(span(from, end) / 7);
}
// Días que va retrasado el plan en una fecha: las pausas que ya han terminado para entonces
export function shiftAt(date, start) {
  const k = iso(date);
  return 7 * list().filter(p => p.to && p.to < k).reduce((t, p) => t + weeksOff(p, start), 0);
}
// Días que se alarga en total, con las pausas que empiezan antes de que el plan acabe
export function shiftTotal(start, end) {
  let e = end, s = 0;
  for (const p of list()) if (parseISO(p.from) <= e) { const d = 7 * weeksOff(p, start); s += d; e = addDays(e, d); }
  return s;
}
// Fecha del plan que corresponde a un día real (en pausa se queda en el día en que paró)
export function toPlan(date, start) {
  const p = pausedOn(date), d = p ? parseISO(p.from) : date;
  return addDays(d, -shiftAt(d, start));
}
// Día real en que cae una fecha del plan
export function toReal(date, start) {
  let d = date;
  for (const p of list()) if (d >= parseISO(p.from)) d = addDays(d, 7 * weeksOff(p, start));
  return d;
}

// --- Vuelta suave -----------------------------------------------------------
// Tras 5 días parado o más: menos peso la primera vez y una serie menos la primera semana
export function lighter(p) {
  const n = daysOff(p); if (n < 5) return 0;
  return (n < 14 ? 10 : n < 28 ? 15 : 20) + (p.why === 'salud' ? 5 : 0);
}
export function comeback(date = today()) {
  const k = iso(date), p = list().filter(x => x.to && x.to < k).at(-1);
  if (!p || !lighter(p)) return null;
  const since = span(parseISO(p.to), date) - 1; // 1 = primer día de vuelta
  return since <= 28 ? { p, since, days: daysOff(p), pct: lighter(p) } : null;
}
export const backAdjust = date => {
  const c = comeback(date);
  return c && c.since <= 7 ? { sets: -1, kind: 'back', note: `Vuelves después de ${c.days} días: esta semana, una serie menos por ejercicio y pesos más suaves.` } : null;
};

// --- Guardar ----------------------------------------------------------------
const save = l => store.set({ pauses: l.sort((a, b) => a.from < b.from ? -1 : 1) });
// Devuelve un texto con el problema, o '' si se ha guardado. old: la pausa que se cambia
export function savePause({ from, to, why }, old = null) {
  to = to || null;
  if (!from) return 'Pon el primer día de la pausa.';
  if (to && to < from) return 'El último día no puede ser anterior al primero.';
  const rest = list().filter(p => p !== old);
  if (rest.some(p => from <= (p.to || '9999') && (to || '9999') >= p.from)) return 'Esas fechas se pisan con otra pausa que ya tienes.';
  if ((!to || to >= iso(today())) && currentPause() && currentPause() !== old) return 'Ya tienes una pausa puesta. Cámbiala o quítala antes de poner otra.';
  save([...rest, { from, to, why: WHY[why] ? why : 'otro' }]);
  return '';
}
export const removePause = p => save(list().filter(x => x !== p));
// «Ya estoy de vuelta»: la pausa termina ayer (si empezaba hoy, se quita)
export function backToday(p = currentPause()) {
  if (!p) return;
  const y = iso(addDays(today(), -1));
  if (p.from > y) removePause(p); else save(list().map(x => x === p ? { ...p, to: y } : x));
}
