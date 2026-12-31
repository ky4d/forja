// Preferencias e historial guardados en este navegador (localStorage).
const KEY = 'forja.v1';
export const DEFAULTS = { weekly: 'principiante-3', monthly: null, monthlyStart: null, history: [], sound: true,
  mySessions: [], myCircuits: [], bodyWeight: [], goal: null,
  profile: { name: '', sex: '', birth: '', height: '' }, measures: {}, myWeek: [null, null, null, null, null, null, null], theme: 'auto', figure: '3d', restSecs: 90, free: null, freeAutoRest: true, swaps: {}, ach: null, achLevel: 0, photos: [], plates: null, notes: {}, plateau: {}, intake: {}, pain: {}, gym: false,
  moves: null, favs: {}, tempo: '', myFormats: [], tests: [], targets: [], weekSets: 10, searches: [], pauses: [], myIntervals: [], home: {}, casa: {} };

function load() {
  try { return { ...DEFAULTS, ...JSON.parse(localStorage.getItem(KEY) || '{}') }; }
  catch { return { ...DEFAULTS }; }
}
let st = load();
let oye = null; // avisa a la cuenta de que hay algo que subir
let failed = false; // el navegador no ha podido guardar (memoria llena o bloqueada)
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(st)); failed = false; } catch { failed = true; } oye?.(); };
// Pone un entreno en su sitio por fecha (el historial va del más reciente al más antiguo)
const place = (list, e) => { const h = [...list], i = h.findIndex(x => x.date <= e.date); h.splice(i < 0 ? h.length : i, 0, e); return h; };

export const store = {
  get: () => st,
  set(patch) { Object.assign(st, patch); save(); },
  // Sustituye todos los datos (al restaurar una copia de seguridad)
  replace(data) { st = { ...DEFAULTS, ...data }; save(); },
  // El historial se guarda entero: no se borra ningún entreno antiguo
  addHistory(entry) { st.history = place(st.history, entry); save(); },
  // Cambia un entreno por otro (o lo borra, si next es null)
  editHistory(entry, next) {
    const i = st.history.indexOf(entry); if (i < 0) return false;
    if (next && next.date === entry.date) st.history = st.history.map((x, k) => k === i ? next : x);
    else { const rest = st.history.filter((_, k) => k !== i); st.history = next ? place(rest, next) : rest; }
    save(); return true;
  },
  saveFailed: () => failed,
  alGuardar(f) { oye = f; },
};
