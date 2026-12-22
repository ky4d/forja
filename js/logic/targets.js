// Metas por ejercicio: una marca y una fecha. El camino va en línea recta desde lo
// que haces ahora; de ahí salen la marca que toca cada semana y el peso de trabajo.
// store.targets = [{ id, ex, kg?, reps?, v, date, start: { date, v }, done? }]
import { EX } from '../data/exercises.js';
import { store } from './store.js';
import { isWeighted, e1rm, allSets } from './stats.js';
import { stepOf } from './adapt.js';
import { newId } from './custom.js';
import { iso, parseISO, today, addDays, mondayOf } from '../util.js';

const days = (a, b) => Math.round((b - a) / 864e5);
const r1 = n => Math.round(n * 10) / 10;
export const nf = n => (Math.round(n * 10) / 10).toLocaleString('es-ES', { maximumFractionDigits: 1 });
export const all = () => (store.get().targets || []).filter(t => EX[t.ex]);
export const targetFor = ex => all().find(t => t.ex === ex && !t.done) || null;
const set = list => store.set({ targets: list });

// Valor con el que se compara: 1RM estimado con peso, repeticiones o segundos sin él
// (una sola repetición no se estima: vale lo que pesa)
export const valueOf = (ex, s) => isWeighted(ex) ? (s.kg && s.reps ? (+s.reps === 1 ? +s.kg : e1rm(+s.kg, +s.reps)) : null) : EX[ex].mode === 'time' ? +s.secs : +s.reps;
export function markText(ex, s) {
  return isWeighted(ex) ? `${nf(s.kg)} kg${s.reps > 1 ? ` × ${s.reps}` : ''}` : EX[ex].mode === 'time' ? `${s.secs} s` : `${s.reps} reps`;
}
export const goalText = t => markText(t.ex, t);

// Mejor serie entre dos fechas: { v, set, date } o null
export function bestSet(ex, from = '', to = '9999', hist = store.get().history) {
  let best = null;
  for (const s of allSets(hist)) {
    if (s.ex !== ex || s.warm || s.date < from || s.date > to) continue;
    const v = valueOf(ex, s);
    if (v > 0 && (!best || v > best.v)) best = { v, set: s, date: s.date };
  }
  return best;
}
// Mejor marca de cada día, en orden: [{ date, y }]
export function dayBests(ex, hist = store.get().history) {
  const by = {};
  for (const s of allSets(hist)) if (s.ex === ex && !s.warm) { const v = valueOf(ex, s); if (v > 0) by[s.date] = Math.max(by[s.date] || 0, v); }
  return Object.keys(by).sort().map(date => ({ date, y: r1(by[date]) }));
}
// Día en que la hiciste de verdad: ese peso y esas repeticiones, no una estimación
const doneOn = t => allSets(store.get().history).filter(s => s.ex === t.ex && !s.warm && s.date >= t.start.date && (isWeighted(t.ex) ? s.kg >= t.kg && s.reps >= t.reps : valueOf(t.ex, s) >= t.v)).map(s => s.date).sort()[0] || null;
// De dónde partes: lo mejor de las últimas 6 semanas o, si no hay, tu mejor marca
export const startSet = (ex, now = today()) => bestSet(ex, iso(addDays(now, -42)), iso(now)) || bestSet(ex);

export function addTarget({ ex, kg, reps, secs, date, start }) {
  const goal = isWeighted(ex) ? { kg: +kg, reps: +reps || 1 } : EX[ex].mode === 'time' ? { secs: +secs } : { reps: +reps };
  const t = { id: newId('meta'), ex, ...goal, v: valueOf(ex, goal), date, start: { date: iso(today()), v: start } };
  set([t, ...all().filter(x => x.ex !== ex || x.done)]);
  return t;
}
export const removeTarget = id => set(all().filter(t => t.id !== id));
export const patchTarget = (id, patch) => set(all().map(t => t.id === id ? { ...t, ...patch } : t));

// Lo que deberías poder hacer un día concreto
export function expectedAt(t, d) {
  const a = parseISO(t.start.date), b = parseISO(t.date), f = Math.max(0, Math.min(1, days(a, d) / Math.max(1, days(a, b))));
  return t.start.v + (t.v - t.start.v) * f;
}

// Cuánto hay que mejorar por semana y si es razonable (según tu nivel)
export function pace(ex, from, to, date, now = today()) {
  const weeks = Math.max(1, days(now, parseISO(date)) / 7), level = store.get().goal?.level ?? 1;
  const lim = (isWeighted(ex) ? [1.5, .9, .5] : [5, 3.5, 2.5])[level], pct = (Math.pow(to / from, 1 / weeks) - 1) * 100;
  const need = Math.max(2, Math.ceil(Math.log(to / from) / Math.log(1 + lim / 100)));
  return { pct, lim, ok: pct <= lim * 1.05, date: iso(addDays(now, need * 7)), weeks: need };
}

export function status(t, now = today()) {
  const since = bestSet(t.ex, t.start.date, iso(now)), recent = bestSet(t.ex, iso(addDays(now, -21)), iso(now));
  const exp = expectedAt(t, now), age = days(parseISO(t.start.date), now), left = days(now, parseISO(t.date));
  const cur = recent?.v ?? null, reached = doneOn(t);
  const prog = Math.max(0, Math.min(1, ((since ? Math.max(since.v, t.start.v) : t.start.v) - t.start.v) / Math.max(.1, t.v - t.start.v)));
  const k = t.done || reached ? 'done' : left < 0 ? 'late' : cur >= t.v ? 'try' : age < 7 ? 'new' : cur == null ? 'nodata' : cur < exp * .97 ? 'behind' : cur > exp * 1.015 ? 'ahead' : 'ok';
  return { k, exp, cur, best: since, reached, left, age, prog };
}
export const STATUS = {
  done: 'Conseguida', late: 'Fuera de plazo', new: 'Recién empezada', nodata: 'Sin series recientes', behind: 'Vas por detrás', ahead: 'Vas por delante', try: 'Ya puedes intentarla', ok: 'En camino',
};

// Marca y trabajo de una semana. Si vas por detrás se parte de lo que haces de verdad.
export function weekWork(t, monday = mondayOf(today()), cur = null) {
  const end = addDays(monday, 6), exp = expectedAt(t, end), base = cur != null ? Math.min(exp, cur * 1.025) : exp;
  if (isWeighted(t.ex)) {
    const heavy = days(end, parseISO(t.date)) <= 28 && t.reps <= 3, reps = heavy ? 3 : 5, sets = heavy ? 4 : 3, stp = stepOf(t.ex);
    const down = v => Math.max(stp, Math.floor(v / stp + 1e-6) * stp);
    // Dos repeticiones de margen: es trabajo, no un intento de récord
    const kg = down(base / (1 + (reps + 2) / 30)), mark = { kg: down(exp / (1 + 5 / 30)), reps: 5 };
    return { exp, sets, reps, kg, text: `${sets} × ${reps} con ${nf(kg)} kg`, mark: `${mark.reps} × ${nf(mark.kg)} kg` };
  }
  if (EX[t.ex].mode === 'time') { const secs = Math.max(5, Math.round(base * .75 / 5) * 5); return { exp, sets: 3, secs, text: `3 × ${secs} s`, mark: `${Math.round(exp)} s` }; }
  const reps = Math.max(1, Math.round(base * .7));
  return { exp, sets: 4, reps, text: `4 × ${reps}`, mark: `${Math.round(exp)} reps` };
}
export function weeksOf(t) {
  const out = [];
  for (let d = mondayOf(parseISO(t.start.date)); d <= parseISO(t.date) && out.length < 80; d = addDays(d, 7)) out.push({ d, ...weekWork(t, d) });
  return out;
}
// Sesión para entrenar la meta hoy
export function targetSession(t) {
  const w = weekWork(t, undefined, status(t).cur), ex = EX[t.ex];
  return { id: 'meta:' + t.ex, name: `Meta: ${ex.name}`, focus: 'Tu meta', kg0: w.kg ? { [t.ex]: w.kg } : null,
    blocks: [{ name: 'Meta', items: [{ ex: t.ex, sets: w.sets, ...(w.secs ? { secs: w.secs } : { reps: w.reps }), rest: isWeighted(t.ex) ? 180 : 90 }] }] };
}

// Marca como conseguidas las que ya lo están y las devuelve
export function checkTargets() {
  const hit = [];
  for (const t of all()) if (!t.done) { const s = status(t); if (s.reached) { hit.push(t); patchTarget(t.id, { done: s.reached }); } }
  return hit;
}
export const lagging = () => all().filter(t => !t.done).map(t => ({ t, s: status(t) })).filter(x => x.s.k === 'behind' && x.s.age >= 14 || x.s.k === 'late');
export const round1 = r1;
