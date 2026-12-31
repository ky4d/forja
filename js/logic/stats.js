// Estadísticas a partir del historial: actividad semanal, constancia,
// evolución por ejercicio, récords y reparto muscular.
import { EX } from '../data/exercises.js';
import { addDays, mondayOf, iso, parseISO, today } from '../util.js';
import { pausedWeek } from './pause.js';

export const WEIGHTED = new Set(['barra', 'mancuernas', 'kettlebell', 'polea', 'maquina', 'mochila', 'garrafas']);
export const isWeighted = id => EX[id]?.equip.some(e => WEIGHTED.has(e));
const KG0 = { barra: 20, mancuernas: 8, kettlebell: 12, mochila: 6, garrafas: 5 };
export const e1rm = (kg, reps) => kg * (1 + Math.min(reps, 12) / 30); // Epley, fiable hasta ~12 reps
const round1 = n => Math.round(n * 10) / 10;

// Todas las series registradas, con su fecha
export const allSets = hist => hist.flatMap(h => (h.log || []).map(s => ({ ...s, date: h.date })));

// Último peso usado en un ejercicio (o uno inicial razonable)
export function lastKg(hist, id) {
  for (const h of hist) for (const s of [...(h.log || [])].reverse()) if (s.ex === id && s.kg && !s.mini) return s.kg;
  const eq = EX[id].equip.find(e => KG0[e]);
  return eq ? KG0[eq] : 0;
}

export function weekly(hist, weeks = 12) {
  const m0 = mondayOf(today());
  return [...Array(weeks)].map((_, i) => {
    const start = addDays(m0, (i - weeks + 1) * 7), keys = new Set([...Array(7)].map((_, d) => iso(addDays(start, d))));
    const hs = hist.filter(h => keys.has(h.date));
    return { start, sessions: hs.length, mins: Math.round(hs.reduce((t, h) => t + h.secs, 0) / 60), sets: hs.reduce((t, h) => t + (h.sets || 0), 0) };
  });
}

export function dayMinutes(hist) {
  const m = {};
  for (const h of hist) m[h.date] = (m[h.date] || 0) + h.secs / 60;
  return m;
}

// Semanas consecutivas con al menos un entrenamiento (la actual cuenta si ya hay alguno).
// Las semanas en pausa sin entrenar no suman, pero tampoco rompen la racha
export function weekStreaks(hist) {
  const days = new Set(hist.map(h => h.date));
  const has = m => [...Array(7)].some((_, d) => days.has(iso(addDays(m, d))));
  let cur = 0, m = mondayOf(today());
  if (!has(m)) m = addDays(m, -7);
  for (; has(m) || pausedWeek(m); m = addDays(m, -7)) if (has(m)) cur++;
  let best = 0, run = 0;
  const first = hist.length ? mondayOf(parseISO(hist.reduce((a, h) => h.date < a ? h.date : a, hist[0].date))) : mondayOf(today());
  for (let w = first; w <= today(); w = addDays(w, 7)) { run = has(w) ? run + 1 : pausedWeek(w) ? run : 0; best = Math.max(best, run); }
  return { cur, best };
}

export function totals(hist) {
  const sets = allSets(hist);
  return {
    sessions: hist.length,
    secs: hist.reduce((t, h) => t + h.secs, 0),
    sets: hist.reduce((t, h) => t + (h.sets || 0), 0),
    volume: Math.round(sets.reduce((t, s) => t + (s.kg || 0) * (s.reps || 0), 0)),
  };
}

// Métrica de un ejercicio en una serie: 1RM estimado si lleva peso, reps o segundos si no
export function metricOf(id) {
  if (isWeighted(id)) return { key: 'rm', name: '1RM estimado', unit: 'kg', of: s => s.kg && s.reps ? round1(e1rm(s.kg, s.reps)) : null };
  if (EX[id].mode === 'time') return { key: 'secs', name: 'Mejor tiempo', unit: 's', of: s => s.secs ?? null };
  return { key: 'reps', name: 'Máximo de reps', unit: 'reps', of: s => s.reps ?? null };
}

// Mejor valor por sesión de un ejercicio, en orden cronológico
export function exerciseSeries(hist, id) {
  const m = metricOf(id), byDate = new Map();
  for (const s of allSets(hist)) {
    if (s.ex !== id) continue;
    const v = m.of(s);
    if (v == null) continue;
    const cur = byDate.get(s.date) || { date: s.date, y: -Infinity, sets: 0, vol: 0, kg: 0, reps: 0 };
    if (!s.mini) cur.sets++; cur.vol += (s.kg || 0) * (s.reps || 0);
    cur.kg = Math.max(cur.kg, s.kg || 0); cur.reps = Math.max(cur.reps, s.reps || 0);
    if (v > cur.y) cur.y = v;
    byDate.set(s.date, cur);
  }
  return [...byDate.values()].sort((a, b) => a.date < b.date ? -1 : 1);
}

// Ejercicios registrados, del más al menos frecuente
export function loggedExercises(hist) {
  const n = {};
  for (const s of allSets(hist)) n[s.ex] = (n[s.ex] || 0) + 1;
  return Object.keys(n).filter(id => EX[id]).sort((a, b) => n[b] - n[a]);
}

// Récords por ejercicio
export function records(hist) {
  return loggedExercises(hist).map(id => {
    const ser = exerciseSeries(hist, id), m = metricOf(id);
    if (!ser.length) return null;
    const best = ser.reduce((a, b) => b.y > a.y ? b : a);
    return { id, metric: m, best: best.y, date: best.date, maxKg: Math.max(...ser.map(s => s.kg)), first: ser[0].y, sessions: ser.length };
  }).filter(Boolean);
}

// Récords que bate una sesión nueva respecto al historial anterior
export function newRecords(entry, prevHist) {
  const out = [];
  const ids = [...new Set((entry.log || []).map(s => s.ex))];
  for (const id of ids) {
    const m = metricOf(id);
    const now = Math.max(...entry.log.filter(s => s.ex === id).map(s => m.of(s) ?? -Infinity));
    const before = allSets(prevHist).filter(s => s.ex === id).map(s => m.of(s)).filter(v => v != null);
    if (before.length && now > Math.max(...before)) out.push({ id, metric: m, value: now, prev: Math.max(...before) });
  }
  return out;
}

// Series por músculo en los últimos N días (principal = 1, secundario = 0,5)
export function muscleLoad(hist, days = 30) {
  const from = iso(addDays(today(), -days + 1)), load = {};
  for (const s of allSets(hist)) {
    if (s.date < from || s.mini || !EX[s.ex]) continue;
    EX[s.ex].primary.forEach(m => load[m] = (load[m] || 0) + 1);
    EX[s.ex].secondary.forEach(m => load[m] = (load[m] || 0) + .5);
  }
  return Object.entries(load).sort((a, b) => b[1] - a[1]);
}

// Cada récord batido, en orden: { date, id, metric, value, prev }
export function recordEvents(hist) {
  const best = {}, out = [];
  for (const h of [...hist].sort((a, b) => a.date < b.date ? -1 : a.date > b.date ? 1 : 0)) {
    const day = {};
    for (const s of h.log || []) {
      if (!EX[s.ex]) continue;
      const v = metricOf(s.ex).of(s);
      if (v != null) day[s.ex] = Math.max(day[s.ex] ?? -Infinity, v);
    }
    for (const [id, v] of Object.entries(day)) {
      if (best[id] != null && v > best[id]) out.push({ date: h.date, id, metric: metricOf(id), value: v, prev: best[id] });
      best[id] = Math.max(best[id] ?? -Infinity, v);
    }
  }
  return out;
}

// Último día en que cada músculo trabajó como principal: { musculo: 'aaaa-mm-dd' }
export function lastTrained(hist) {
  const out = {};
  for (const s of allSets(hist)) {
    if (s.warm || !EX[s.ex]) continue;
    EX[s.ex].primary.forEach(m => { if (!out[m] || s.date > out[m]) out[m] = s.date; });
  }
  return out;
}
