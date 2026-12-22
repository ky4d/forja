// Tu año en Forja: todo lo que sale en el resumen anual, calculado del historial.
import { EX } from '../data/exercises.js';
import { MUSCLES } from '../data/catalog.js';
import { store } from './store.js';
import { recordEvents, exerciseSeries, metricOf, loggedExercises } from './stats.js';
import { ACH } from './achievements.js';
import { iso, parseISO, today, addDays, mondayOf } from '../util.js';

export const years = (hist = store.get().history) => [...new Set(hist.map(h => +h.date.slice(0, 4)))].sort((a, b) => b - a);
// En enero todavía interesa el año que acaba de terminar
export function defaultYear(now = today(), hist = store.get().history) {
  const y = now.getFullYear(), ys = years(hist);
  return now.getMonth() === 0 && ys.includes(y - 1) ? y - 1 : ys.includes(y) || !ys.length ? y : ys[0];
}

const COMPARE = [[150000, 'una ballena azul', 'ballenas azules'], [12000, 'un autobús', 'autobuses'], [6000, 'un elefante', 'elefantes'], [1300, 'un coche', 'coches'], [450, 'un piano de cola', 'pianos de cola'], [80, 'una persona', 'personas']];
export function compareKg(kg) {
  const c = COMPARE.find(([w]) => kg >= w * 1.5) || COMPARE.at(-1), n = Math.round(kg / c[0]);
  return n < 1 ? '' : `Como levantar ${n === 1 ? c[1] : `${n.toLocaleString('es-ES')} ${c[2]}`}.`;
}

export function yearStats(y, st = store.get()) {
  const all = st.history, hs = all.filter(h => +h.date.slice(0, 4) === y);
  const log = hs.flatMap(h => (h.log || []).filter(s => EX[s.ex] && !s.warm));
  const dates = [...new Set(hs.map(h => h.date))].sort(), months = Array(12).fill(0);
  dates.forEach(d => months[+d.slice(5, 7) - 1]++);
  // Mejor racha: semanas seguidas con algún entreno
  const weeks = [...new Set(dates.map(d => iso(mondayOf(parseISO(d)))))].sort();
  let streak = 0, run = 0, prev = null;
  for (const w of weeks) { run = prev && iso(addDays(parseISO(prev), 7)) === w ? run + 1 : 1; streak = Math.max(streak, run); prev = w; }
  // Ejercicio favorito: el que más días hiciste (sin contar movilidad)
  const exDays = {};
  hs.forEach(h => new Set((h.log || []).map(s => s.ex)).forEach(id => { if (EX[id] && EX[id].type !== 'movilidad') exDays[id] = (exDays[id] || 0) + 1; }));
  const fav = Object.entries(exDays).sort((a, b) => b[1] - a[1])[0];
  const favSets = fav ? log.filter(s => s.ex === fav[0]) : [];
  // Mayor mejora: primera marca frente a la mejor del año, con 3 días o más
  let gain = null;
  for (const id of loggedExercises(hs)) {
    const ser = exerciseSeries(hs, id); if (ser.length < 3 || EX[id].type === 'movilidad') continue;
    const best = Math.max(...ser.map(s => s.y)), p = (best - ser[0].y) / ser[0].y;
    if (p > 0 && (!gain || p > gain.pct)) gain = { id, pct: p, from: ser[0].y, to: best, metric: metricOf(id) };
  }
  const recs = recordEvents(all).filter(r => +r.date.slice(0, 4) === y);
  const load = {};
  log.filter(s => !s.mini).forEach(s => EX[s.ex].primary.forEach(m => { if (m !== 'cardio' && EX[s.ex].type !== 'movilidad') load[m] = (load[m] || 0) + 1; }));
  const muscles = Object.entries(load).sort((a, b) => b[1] - a[1]).map(([m, n]) => ({ m, name: MUSCLES[m], n }));
  const wd = Array(7).fill(0); dates.forEach(d => wd[(parseISO(d).getDay() + 6) % 7]++);
  const top = months.indexOf(Math.max(...months));
  return {
    y, open: y === today().getFullYear(), sessions: hs.length, days: dates.length, months, topMonth: top, topMonthDays: months[top],
    secs: hs.reduce((t, h) => t + (h.secs || 0), 0), sets: hs.reduce((t, h) => t + (h.sets || 0), 0),
    volume: Math.round(log.reduce((t, s) => t + (s.kg || 0) * (s.reps || 0), 0)), reps: log.reduce((t, s) => t + (s.reps || 0), 0),
    km: Math.round(hs.reduce((t, h) => t + (h.cardio?.km || 0), 0) * 10) / 10, streak, weekday: wd.indexOf(Math.max(...wd)),
    fav: fav ? { id: fav[0], days: fav[1], sets: favSets.filter(s => !s.mini).length, reps: favSets.reduce((t, s) => t + (s.reps || 0), 0), secs: favSets.reduce((t, s) => t + (s.secs || 0), 0) } : null,
    gain, records: recs.length, recordEx: new Set(recs.map(r => r.id)).size, muscles,
    ach: Object.entries(st.ach || {}).filter(([id, x]) => ACH[id] && +x.d.slice(0, 4) === y).map(([id, x]) => ({ a: ACH[id], tier: x.t })),
    exercises: new Set(log.map(s => s.ex)).size, first: dates[0] || null,
  };
}
