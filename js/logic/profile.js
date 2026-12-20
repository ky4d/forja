// Perfil personal: datos fijos (nombre, sexo, nacimiento, altura) y medidas con fecha.
// El peso se guarda en store.bodyWeight (lo usan también Progreso y Mi objetivo);
// el resto de medidas en store.measures = { clave: [{ date, v }] }.
import { store } from './store.js';
import { today, parseISO } from '../util.js';

export const METRICS = [
  { id: 'peso', name: 'Peso', unit: 'kg', min: 25, max: 300, step: .1, better: 0, hint: 'Mejor por la mañana, en ayunas y a la misma hora.' },
  { id: 'grasa', name: 'Grasa corporal', unit: '%', min: 3, max: 70, step: .1, better: -1, hint: 'De una báscula de bioimpedancia o una medición con plicómetro.' },
  { id: 'musculo', name: 'Masa muscular', unit: 'kg', min: 10, max: 150, step: .1, better: 1, hint: 'Lo que indique tu báscula de bioimpedancia.' },
  { id: 'cintura', name: 'Cintura', unit: 'cm', min: 40, max: 200, step: .5, better: -1, hint: 'A la altura del ombligo, sin apretar y tras soltar el aire.' },
  { id: 'cadera', name: 'Cadera', unit: 'cm', min: 50, max: 200, step: .5, better: 0, hint: 'Por la parte más ancha de los glúteos.' },
  { id: 'pecho', name: 'Pecho', unit: 'cm', min: 50, max: 200, step: .5, better: 0, hint: 'A la altura de los pezones, brazos relajados.' },
  { id: 'brazo', name: 'Brazo', unit: 'cm', min: 15, max: 70, step: .5, better: 1, hint: 'Por la parte más ancha del bíceps, en relajación.' },
  { id: 'muslo', name: 'Muslo', unit: 'cm', min: 30, max: 100, step: .5, better: 0, hint: 'Por la parte más ancha, de pie y relajado.' },
];
export const METRIC = Object.fromEntries(METRICS.map(m => [m.id, m]));

const byDate = (a, b) => a.date < b.date ? -1 : a.date > b.date ? 1 : 0;

// Serie ordenada por fecha: [{ date, v }]
export function series(id, st = store.get()) {
  if (id === 'peso') return st.bodyWeight.map(b => ({ date: b.date, v: b.kg })).sort(byDate);
  return [...(st.measures?.[id] || [])].sort(byDate);
}
export const latest = id => series(id).at(-1) ?? null;

// Guarda varias medidas con la misma fecha (si ya había una ese día, la sustituye)
export function saveMeasures(date, values) {
  const st = store.get(), measures = { ...(st.measures || {}) };
  let bodyWeight = st.bodyWeight, n = 0;
  for (const [id, raw] of Object.entries(values)) {
    const m = METRIC[id], v = Math.round(+raw / m.step) * m.step;
    if (!(v >= m.min && v <= m.max)) continue;
    const val = Math.round(v * 10) / 10;
    if (id === 'peso') bodyWeight = [...bodyWeight.filter(b => b.date !== date), { date, kg: val }];
    else measures[id] = [...(measures[id] || []).filter(e => e.date !== date), { date, v: val }];
    n++;
  }
  store.set({ measures, bodyWeight });
  return n;
}

export function deleteEntry(id, date) {
  const st = store.get();
  if (id === 'peso') store.set({ bodyWeight: st.bodyWeight.filter(b => b.date !== date) });
  else store.set({ measures: { ...st.measures, [id]: (st.measures[id] || []).filter(e => e.date !== date) } });
}

// Todas las fechas con alguna medida, de la más reciente a la más antigua
export function measureDates() {
  const s = new Set();
  METRICS.forEach(m => series(m.id).forEach(e => s.add(e.date)));
  return [...s].sort().reverse();
}

export function age(p = store.get().profile) {
  if (!p?.birth) return null;
  const b = parseISO(p.birth), t = today();
  return t.getFullYear() - b.getFullYear() - (t < new Date(t.getFullYear(), b.getMonth(), b.getDate()) ? 1 : 0);
}

// Índice de masa corporal con la altura del perfil
export function bmi(kg, cm = store.get().profile?.height) {
  return kg > 0 && cm > 0 ? kg / (cm / 100) ** 2 : null;
}
export function bmiLabel(v) {
  return v < 18.5 ? 'Bajo peso' : v < 25 ? 'Peso normal' : v < 30 ? 'Sobrepeso' : 'Obesidad';
}
