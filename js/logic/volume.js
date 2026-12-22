// Series que te faltan esta semana: cuántas series lleva cada músculo (de lunes a
// domingo), cuántas quedan en las sesiones previstas y con qué completar el resto.
// Principal = 1 y secundario = 0,5; el cardio y la movilidad no cuentan.
import { EX, EXERCISES } from '../data/exercises.js';
import { MUSCLES } from '../data/catalog.js';
import { store } from './store.js';
import { buildSteps, plannedFor } from './workout.js';
import { EQUIP_SETS } from './planner.js';
import { hurts } from './pain.js';
import { isFav } from './favs.js';
import { iso, today, addDays, mondayOf } from '../util.js';

export const AIMS = [
  { v: 6, name: 'Mantener', desc: 'Lo justo para no perder lo ganado.' },
  { v: 10, name: 'Progresar', desc: 'Lo recomendado para ganar fuerza y músculo.' },
  { v: 15, name: 'A por más', desc: 'Para quien lleva tiempo entrenando y recupera bien.' },
];
// Los músculos pequeños ya trabajan en los ejercicios grandes: necesitan menos
const SHARE = { biceps: .7, triceps: .7, gemelos: .7, core: .7, hombros: .8, lumbares: .4 };
export const LIST = Object.keys(MUSCLES).filter(m => m !== 'cardio');
export const aim = () => AIMS.some(a => a.v === store.get().weekSets) ? store.get().weekSets : 10;
export const goalOf = (m, base = aim()) => Math.max(2, Math.round(base * (SHARE[m] || 1)));

const counts = id => EX[id] && (EX[id].type === 'fuerza' || EX[id].type === 'core');
function add(load, id, n = 1) {
  if (!counts(id)) return;
  EX[id].primary.forEach(m => load[m] = (load[m] || 0) + n);
  EX[id].secondary.forEach(m => load[m] = (load[m] || 0) + n / 2);
}

// [{ m, goal, done, plan, miss, tired }] con miss = lo que faltará tras las sesiones previstas
export function weekVolume(hist = store.get().history, now = today()) {
  const mon = mondayOf(now), from = iso(mon), to = iso(now), done = {}, plan = {}, fresh = {};
  const yest = iso(addDays(now, -1)), keys = new Set();
  for (const h of hist) {
    if (h.date > to) continue;
    if (h.date < from && h.date < yest) break;
    if (h.date >= from) keys.add(h.date + '|' + h.id);
    for (const s of h.log || []) {
      if (s.warm || s.mini) continue; // una serie especial cuenta como una
      if (h.date >= from) add(done, s.ex);
      if (h.date >= yest && counts(s.ex)) EX[s.ex].primary.forEach(m => fresh[m] = (fresh[m] || 0) + 1);
    }
  }
  const next = [];
  for (let d = now; d <= addDays(mon, 6); d = addDays(d, 1)) {
    const p = plannedFor(d);
    if (!p.session || p.optional || keys.has(iso(d) + '|' + p.session.id)) continue;
    next.push({ d, name: p.session.name });
    for (const s of buildSteps(p.session, p.mod)) if (s.kind === 'work' && !s.mini) add(plan, s.ex);
  }
  const rows = LIST.map(m => {
    const goal = goalOf(m), dn = done[m] || 0, pl = plan[m] || 0;
    return { m, goal, done: dn, plan: pl, miss: Math.max(0, Math.ceil(goal - dn - pl - .01)), left: Math.max(0, goal - dn), tired: (fresh[m] || 0) >= 3 };
  });
  return { rows, next, short: rows.filter(r => r.miss > 0).sort((a, b) => b.miss / b.goal - a.miss / a.goal) };
}

// Ejercicios para un músculo con tu material, tu nivel y sin cargar zonas con molestias
export function suggestFor(m, n = 2, skip = [], hist = store.get().history) {
  const g = store.get().goal, equip = g && EQUIP_SETS[g.equip]?.set, level = g?.level ?? 1;
  const used = {};
  hist.slice(0, 60).forEach(h => (h.log || []).forEach(s => used[s.ex] = (used[s.ex] || 0) + 1));
  const primary = EXERCISES.filter(e => counts(e.id) && e.primary.includes(m)), pool = primary.length ? primary : EXERCISES.filter(e => counts(e.id) && e.secondary.includes(m));
  return pool.filter(e => !skip.includes(e.id) && !hurts(e.id) && e.level <= Math.max(1, level) && (!equip || e.equip.every(q => equip.includes(q))))
    .map(e => ({ e, s: (isFav('ex', e.id) ? 6 : 0) + Math.min(5, (used[e.id] || 0) / 4) + (e.primary[0] === m ? 3 : 0) - e.primary.length * .5 }))
    .sort((a, b) => b.s - a.s).slice(0, n).map(x => x.e);
}

// Sesión corta con lo que falta (hasta 4 ejercicios), dejando descansar lo entrenado ayer u hoy
export function completeSession(vol = weekVolume()) {
  const items = [], got = {};
  for (const r of vol.short.filter(x => !x.tired)) {
    if (items.length >= 4) break;
    const need = r.miss - (got[r.m] || 0);
    if (need <= 0) continue;
    const ex = suggestFor(r.m, 1, items.map(i => i.ex))[0];
    if (!ex) continue;
    const sets = Math.min(4, Math.max(2, Math.ceil(need)));
    items.push({ ex: ex.id, ...ex.def, sets });
    add(got, ex.id, sets);
  }
  return items.length ? { id: 'completar', name: 'Completar la semana', focus: 'Series que te faltaban', blocks: [{ name: 'Principal', items }] } : null;
}
