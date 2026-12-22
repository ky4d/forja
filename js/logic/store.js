// Preferencias e historial guardados en este navegador (localStorage).
const KEY = 'forja.v1';
export const DEFAULTS = { weekly: 'principiante-3', monthly: null, monthlyStart: null, history: [], sound: true,
  mySessions: [], myCircuits: [], bodyWeight: [], goal: null,
  profile: { name: '', sex: '', birth: '', height: '' }, measures: {}, myWeek: [null, null, null, null, null, null, null], theme: 'auto', restSecs: 90, free: null, freeAutoRest: true, swaps: {}, ach: null, achLevel: 0, photos: [], plates: null, notes: {}, plateau: {}, intake: {}, pain: {}, gym: false,
  moves: null, favs: {}, tempo: '', myFormats: [], tests: [] };

function load() {
  try { return { ...DEFAULTS, ...JSON.parse(localStorage.getItem(KEY) || '{}') }; }
  catch { return { ...DEFAULTS }; }
}
let st = load();
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(st)); } catch { /* sin almacenamiento */ } };

export const store = {
  get: () => st,
  set(patch) { Object.assign(st, patch); save(); },
  // Sustituye todos los datos (al restaurar una copia de seguridad)
  replace(data) { st = { ...DEFAULTS, ...data }; save(); },
  addHistory(entry) { st.history = [entry, ...st.history].slice(0, 300); save(); },
};
