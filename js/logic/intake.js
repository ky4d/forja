// Proteína y agua del día (store.intake = { 'aaaa-mm-dd': { p: gramos, w: ml } }).
// Objetivos: la proteína de tu plan si tienes objetivo (1,4–1,8 g/kg); si no,
// 1,6 g por kilo. Agua: unos 35 ml por kilo, medio litro más los días que entrenas.
import { store } from './store.js';
import { latest } from './profile.js';
import { nutrition } from './planner.js';
import { plannedFor } from './workout.js';
import { iso, today, addDays } from '../util.js';

export const P_STEPS = [10, 20, 30];
export const W_STEPS = [250, 500];
const KEEP_DAYS = 90;

export function bodyKg() {
  const st = store.get();
  return +(latest('peso')?.v) || +st.goal?.currentKg || null;
}
export function trainsOn(d) {
  const k = iso(d);
  return store.get().history.some(h => h.date === k) || !!plannedFor(d).session;
}
export function targets(d = today()) {
  const kg = bodyKg(), st = store.get();
  const n = st.goal ? nutrition({ ...st.goal, bodyKg: kg || st.goal.bodyKg }) : null;
  const protein = n?.protein || (kg ? Math.round(kg * 1.6 / 5) * 5 : 120);
  const water = (kg ? Math.round(kg * 35 / 250) * 250 : 2000) + (trainsOn(d) ? 500 : 0);
  return { protein, water, known: !!kg, fromPlan: !!n?.protein, perKg: n?.perKg || 1.6, train: trainsOn(d) };
}

export const dayIntake = (k = iso(today())) => ({ p: 0, w: 0, ...(store.get().intake?.[k] || {}) });

// Suma (o resta, para deshacer) a hoy; guarda solo los últimos 90 días
export function addIntake(kind, amount, k = iso(today())) {
  const all = { ...(store.get().intake || {}) }, cur = dayIntake(k);
  cur[kind] = Math.max(0, Math.min(kind === 'p' ? 600 : 10000, cur[kind] + amount));
  all[k] = cur;
  const from = iso(addDays(today(), -KEEP_DAYS));
  for (const d of Object.keys(all)) if (d < from) delete all[d];
  store.set({ intake: all });
  return cur;
}

export function lastDays(n = 7) {
  return [...Array(n)].map((_, i) => {
    const d = addDays(today(), i - n + 1), t = targets(d);
    return { d, k: iso(d), ...dayIntake(iso(d)), tp: t.protein, tw: t.water };
  });
}
