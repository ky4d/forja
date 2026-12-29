// Cardio con distancia: carrera, caminata, bici, remo, elíptica y natación.
// Cada sesión se guarda en el historial como un entreno más (cuenta para rachas,
// logros y resúmenes) con { cardio: { kind, secs, km } } y sin series.
import { store } from './store.js';
import { iso, today, parseISO, addDays, mondayOf } from '../util.js';

const nf = (n, d = 1) => n.toLocaleString('es-ES', { maximumFractionDigits: d });
const mmss = m => { const s = Math.round(m * 60); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };

// pace: cómo se mide el ritmo. per = km por unidad (1 km, 0,5 km, 0,1 km); speed = km/h
export const KINDS = {
  correr: { name: 'Correr', verb: 'carrera', pace: 'per', per: 1, unit: 'min/km', step: .1, quick: [3, 5, 8, 10] },
  caminar: { name: 'Caminar', verb: 'caminata', pace: 'per', per: 1, unit: 'min/km', step: .1, quick: [2, 4, 6, 8] },
  bici: { name: 'Bici', verb: 'bici', pace: 'speed', unit: 'km/h', step: .5, quick: [10, 15, 20, 30] },
  remo: { name: 'Remo', verb: 'remo', pace: 'per', per: .5, unit: 'min/500 m', step: .1, quick: [1, 2, 5, 6] },
  eliptica: { name: 'Elíptica', verb: 'elíptica', pace: 'speed', unit: 'km/h', step: .1, quick: [3, 5, 8, 10] },
  senderismo: { name: 'Senderismo', verb: 'ruta', pace: 'per', per: 1, unit: 'min/km', step: .1, quick: [5, 8, 12, 15] },
  patinar: { name: 'Patinar', verb: 'patinaje', pace: 'speed', unit: 'km/h', step: .5, quick: [5, 10, 15, 20] },
  nadar: { name: 'Nadar', verb: 'natación', pace: 'per', per: .1, unit: 'min/100 m', step: .05, quick: [.5, 1, 1.5, 2] },
};

// Ritmo en minutos por unidad (per) o velocidad en km/h (speed). null si no hay distancia
export function paceOf(kind, secs, km) {
  const k = KINDS[kind]; if (!k || !km || !secs) return null;
  return k.pace === 'speed' ? km / (secs / 3600) : (secs / 60) / (km / k.per);
}
export function paceText(kind, secs, km) {
  const v = paceOf(kind, secs, km); if (v == null) return '';
  return KINDS[kind].pace === 'speed' ? `${nf(v)} km/h` : `${mmss(v)} ${KINDS[kind].unit}`;
}
export const fmtPace = (kind, v) => KINDS[kind].pace === 'speed' ? nf(v) : mmss(v);
// ¿Es mejor a que b? (ritmo: menor es mejor; velocidad: mayor)
export const better = (kind, a, b) => KINDS[kind].pace === 'speed' ? a > b : a < b;
export const kmText = km => km < 1 ? `${Math.round(km * 1000)} m` : `${nf(km, 2)} km`;
export function durText(secs) {
  const h = Math.floor(secs / 3600), m = Math.floor(secs % 3600 / 60), s = Math.round(secs % 60);
  return h ? `${h} h ${String(m).padStart(2, '0')} min` : s ? `${m}:${String(s).padStart(2, '0')} min` : `${m} min`;
}

export const cardioList = (hist = store.get().history) => hist.filter(h => h.cardio && KINDS[h.cardio.kind]);

// int: datos de los intervalos (ver intervals.js); note: nota del diario
export function saveCardio({ kind, secs, km, date = iso(today()), int = null, name = '', note = '' }) {
  const k = KINDS[kind];
  const entry = { date, id: 'cardio:' + kind, name: name || k.name, secs: Math.round(secs), sets: 0, log: [], cardio: { kind, secs: Math.round(secs), km: km > 0 ? Math.round(km * 1000) / 1000 : 0, ...(int ? { int } : {}) }, ...(note ? { note } : {}) };
  const before = cardioRecords(kind);
  store.addHistory(entry);
  const after = cardioRecords(kind), news = [];
  if (after.pace && (!before.pace || better(kind, after.pace.v, before.pace.v)) && after.pace.e === entry) news.push(`${KINDS[kind].pace === 'speed' ? 'Velocidad media' : 'Ritmo'} más rápido: ${paceText(kind, entry.secs, entry.cardio.km)}`);
  if (after.far && entry.cardio.km && (!before.far || entry.cardio.km > before.far.e.cardio.km)) news.push(`Distancia más larga: ${kmText(entry.cardio.km)}`);
  if (!before.long || entry.secs > before.long.e.secs) news.push(`Sesión más larga: ${durText(entry.secs)}`);
  return { entry, records: cardioList().filter(x => x.cardio.kind === kind).length > 1 ? news : [] };
}
export function deleteCardio(entry) {
  store.set({ history: store.get().history.filter(h => h !== entry && !(h.cardio && h.date === entry.date && h.secs === entry.secs && h.cardio.kind === entry.cardio.kind && h.cardio.km === entry.cardio.km)) });
}

// Récords: ritmo más rápido (solo con 1 km o más; en natación, 400 m), distancia y duración.
// Los intervalos no cuentan para el ritmo: su media mezcla lo fuerte y lo suave
export function cardioRecords(kind, hist = store.get().history) {
  const list = cardioList(hist).filter(h => h.cardio.kind === kind);
  const minKm = kind === 'nadar' ? .4 : kind === 'remo' ? 1 : 1;
  let pace = null, far = null, long = null;
  for (const e of list) {
    const v = e.cardio.km >= minKm && !e.cardio.int ? paceOf(kind, e.secs, e.cardio.km) : null;
    if (v != null && (!pace || better(kind, v, pace.v))) pace = { v, e };
    if (e.cardio.km && (!far || e.cardio.km > far.e.cardio.km)) far = { e };
    if (!long || e.secs > long.e.secs) long = { e };
  }
  return { pace, far, long, n: list.length };
}

// Kilómetros por semana (últimas n semanas) de un tipo, o de todos con kind = null
export function weeklyKm(kind, n = 12, hist = store.get().history) {
  const m0 = addDays(mondayOf(today()), -(n - 1) * 7);
  const weeks = [...Array(n)].map((_, i) => ({ start: addDays(m0, i * 7), km: 0, secs: 0, n: 0 }));
  for (const e of cardioList(hist)) {
    if (kind && e.cardio.kind !== kind) continue;
    const i = Math.floor((parseISO(e.date) - m0) / (7 * 864e5));
    if (i >= 0 && i < n) { weeks[i].km += e.cardio.km || 0; weeks[i].secs += e.secs; weeks[i].n++; }
  }
  return weeks;
}

// Tipo usado más a menudo (para abrir la pantalla en él)
export function favouriteKind(hist = store.get().history) {
  const c = {}; cardioList(hist).forEach(e => c[e.cardio.kind] = (c[e.cardio.kind] || 0) + 1);
  return Object.keys(c).sort((a, b) => c[b] - c[a])[0] || 'correr';
}
