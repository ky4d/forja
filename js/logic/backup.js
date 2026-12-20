// Copias de seguridad: exportar todos los datos a un archivo JSON y restaurarlos.
// Sirve para no perderlos al cambiar de móvil o borrar la app.
import { store, DEFAULTS } from './store.js';
import { syncCustom } from './custom.js';
import { iso, today } from '../util.js';

const APP = 'forja', FORMAT = 1;

export const backupName = () => `forja-copia-${iso(today())}.json`;

export function backupText() {
  const { lastBackup, ...data } = store.get();
  return JSON.stringify({ app: APP, format: FORMAT, exported: new Date().toISOString(), data }, null, 1);
}

export function markBackup() { store.set({ lastBackup: iso(today()) }); }

// Cuántas cosas hay en unos datos (para enseñar qué se va a guardar o restaurar)
export function summary(d) {
  const measures = Object.values(d.measures || {}).reduce((t, a) => t + (Array.isArray(a) ? a.length : 0), 0) + (d.bodyWeight?.length || 0);
  return {
    workouts: d.history?.length || 0,
    measures,
    custom: (d.mySessions?.length || 0) + (d.myCircuits?.length || 0),
    goal: !!d.goal,
    name: d.profile?.name || '',
  };
}

export function summaryText(s) {
  const n = (v, one, many) => `${v} ${v === 1 ? one : many}`;
  return [
    n(s.workouts, 'entrenamiento', 'entrenamientos'),
    n(s.measures, 'medida', 'medidas'),
    n(s.custom, 'rutina propia', 'rutinas propias'),
    s.goal ? 'plan de objetivo activo' : 'sin plan de objetivo',
  ].join(' · ');
}

// Lee y comprueba una copia. Devuelve { data, exported } o lanza un Error con un mensaje claro.
export function parseBackup(text) {
  let o;
  try { o = JSON.parse(String(text).trim()); } catch { throw new Error('No es una copia de Forja válida.'); }
  const d = o && o.app === APP && o.data ? o.data : o; // también acepta los datos sin envoltorio
  if (!d || typeof d !== 'object' || Array.isArray(d)) throw new Error('No es una copia de Forja válida.');
  if (o.format > FORMAT) throw new Error('Esta copia es de una versión más nueva de Forja. Actualiza la app y vuelve a intentarlo.');
  const known = Object.keys(DEFAULTS).filter(k => k in d);
  if (!known.length) throw new Error('No contiene datos de Forja.');
  const lists = ['history', 'mySessions', 'myCircuits', 'bodyWeight'];
  for (const k of lists) if (k in d && !Array.isArray(d[k])) throw new Error('La copia está dañada: faltan datos o tienen otro formato.');
  const data = {};
  for (const k of known) data[k] = d[k];
  return { data, exported: o.exported || null };
}

export function restore(data) {
  store.replace({ ...data, lastBackup: iso(today()) });
  syncCustom();
}

// Días desde la última copia (null si nunca se hizo)
export function daysSinceBackup() {
  const b = store.get().lastBackup;
  if (!b) return null;
  return Math.round((today() - new Date(b + 'T00:00')) / 864e5);
}
