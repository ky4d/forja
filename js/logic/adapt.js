// Plan que se adapta: ajusta cargas, volumen y recomendaciones a lo que de verdad
// haces (series completadas, cómo te resultan las sesiones, sesiones perdidas y peso).
import { EX } from '../data/exercises.js';
import { lastKg, isWeighted } from './stats.js';
import { homeOnly, maxKg, configured } from './kit.js';
import { store } from './store.js';
import { overrideKg } from './plateau.js';
import { series } from './profile.js';
import { planStart, planEnd, planDay, plannedBetween, weekPhase, goalsOf, daysOf, GOAL } from './planner.js';
import { comeback, backAdjust, shiftAt, toPlan } from './pause.js';
import { iso, parseISO, addDays, mondayOf } from '../util.js';

export const RPE = [
  { v: 1, name: 'Fácil', desc: 'Me ha sobrado energía' },
  { v: 2, name: 'Bien', desc: 'Exigente pero llevadero' },
  { v: 3, name: 'Muy duro', desc: 'Me ha costado terminar' },
];
const nf = n => (+n).toLocaleString('es-ES', { maximumFractionDigits: 1 });
const days = (a, b) => Math.round((b - a) / 864e5);

// --- Carga por ejercicio (sobrecarga progresiva) ----------------------------
export const stepOf = id => EX[id].equip.some(e => e === 'barra' || e === 'polea' || e === 'maquina') ? 2.5 : EX[id].equip.includes('kettlebell') ? 4 : EX[id].equip.includes('garrafas') ? 1 : 2;
const roundTo = (n, s) => Math.max(s, Math.round(n / s) * s);

// Sesiones recientes con ese ejercicio en las que se registró peso y objetivo de reps
function lastSessions(hist, id, n = 2) {
  const out = [];
  for (const h of hist) {
    const sets = (h.log || []).filter(s => s.ex === id && s.kg && s.target);
    if (sets.length) out.push(Object.assign(sets, { date: h.date }));
    if (out.length >= n) break;
  }
  return out;
}
const completed = sets => sets.every(s => s.reps >= s.target);
const missed = sets => sets.filter(s => s.reps < s.target).length * 2 >= sets.length;

// Primera vez con un ejercicio tras una pausa: { kg, why } con el peso rebajado, o null
export function backKg(hist, id) {
  const c = comeback(); if (!c) return null;
  const last = hist.find(h => (h.log || []).some(s => s.ex === id && s.kg && !s.mini));
  if (!last || last.date >= c.p.from) return null;
  const kg = lastKg(hist, id), low = roundTo(kg * (1 - c.pct / 100), stepOf(id));
  return low < kg ? { kg: low, dir: -1, why: `Un ${c.pct} % menos: es la primera vez que lo haces desde la pausa de ${c.days} días` } : null;
}

// Lo que haces en casa y en el gimnasio va por separado: con menos peso en casa no baja el del gimnasio
function placeHist(hist, id, home) {
  if (homeOnly(id) || !hist.some(h => h.home)) return hist;
  const mine = hist.filter(h => !!h.home === home);
  return mine.some(h => (h.log || []).some(s => s.ex === id && s.kg)) ? mine : hist;
}
// Peso propuesto para la próxima vez: { kg, dir: 1 | 0 | -1 | null, why }. home: hoy entrenas en casa
export function suggestKg(hist, id, home = false) {
  const r = suggest(placeHist(hist, id, home), id), here = home || homeOnly(id) || (configured() && store.get().goal?.equip === 'casa');
  const top = here && isWeighted(id) ? maxKg(id) : null;
  return top && r.kg > top ? { kg: top, dir: 0, why: `${nf(top)} kg es lo máximo que tienes en casa: haz más repeticiones o baja más despacio` } : r;
}
function suggest(hist, id) {
  const ov = overrideKg(hist, id);
  if (ov) return { kg: ov, dir: -1, why: 'Un 10 % menos para volver a subir, como elegiste para salir del estancamiento' };
  const back = backKg(hist, id);
  if (back) return back;
  const ss = lastSessions(hist, id), base = lastKg(hist, id);
  if (!ss.length) return { kg: base, dir: null, why: '' };
  const top = Math.max(...ss[0].map(s => s.kg)), stp = stepOf(id);
  // Ya de vuelta: se recupera el peso de antes de la pausa en una o dos veces, no de 2,5 en 2,5
  const c = comeback(), old = c && ss[1] && ss[0].date > c.p.to && ss[1].date < c.p.from ? Math.max(...ss[1].map(s => s.kg)) : 0;
  if (old > top + stp && completed(ss[0])) return { kg: old <= top * 1.13 ? old : roundTo((old + top) / 2, stp), dir: 1, why: `Vas recuperando: antes de la pausa hacías ${nf(old)} kg` };
  if (completed(ss[0])) return { kg: Math.round((top + stp) * 10) / 10, dir: 1, why: `+${nf(stp)} kg: la última vez completaste todas las repeticiones` };
  if (ss.length > 1 && missed(ss[0]) && missed(ss[1])) return { kg: roundTo(top * .9, stp), dir: -1, why: 'Un 10 % menos: dos sesiones seguidas sin llegar a las repeticiones' };
  return { kg: top, dir: 0, why: 'Mismo peso: cuando completes todas las repeticiones, subirá' };
}

// --- Cumplimiento: casa sesiones planificadas con las hechas en la misma semana ----
export function matcher(hist) {
  const cnt = new Map();
  hist.forEach(h => { const k = iso(mondayOf(parseISO(h.date))) + '|' + h.id; cnt.set(k, (cnt.get(k) || 0) + 1); });
  return (date, id) => {
    const k = iso(mondayOf(parseISO(date))) + '|' + id, n = cnt.get(k) || 0;
    if (n > 0) { cnt.set(k, n - 1); return true; }
    return false;
  };
}
export function adherence(p, hist, from, to) {
  const s = planStart(p);
  if (to < s) return { planned: 0, hit: 0, pct: null };
  const list = plannedBetween(p, from < s ? s : from, to), hit = matcher(hist);
  const n = list.filter(x => hit(x.date, x.session.id)).length;
  return { planned: list.length, hit: n, pct: list.length ? n / list.length : null };
}

// --- Volumen según cómo te resultan las sesiones ---------------------------
// Mira las 3 últimas sesiones valoradas (últimos 21 días)
export function autoAdjust(hist, today) {
  const from = iso(addDays(today, -21));
  const rated = hist.filter(h => h.rpe && h.date >= from).slice(0, 3);
  if (rated.length >= 2 && rated.filter(h => h.rpe === 3).length >= 2)
    return { sets: -1, kind: 'down', note: 'Has marcado tus últimas sesiones como muy duras: una serie menos por ejercicio hasta que te resulten más llevaderas.' };
  if (rated.length >= 3 && rated.every(h => h.rpe === 1))
    return { sets: 1, kind: 'up', note: 'Tus últimas sesiones te han resultado fáciles: una serie más por ejercicio.' };
  return null;
}
// Ajuste que toca un día: la vuelta de una pausa manda sobre lo demás
export const adjustFor = (hist, today, date = today) => backAdjust(date) || autoAdjust(hist, today);
export function withAdjust(mod, adj) {
  if (!adj) return mod;
  mod ||= { sets: 0, reps: 1, note: '' };
  return { ...mod, sets: mod.sets + adj.sets, note: `${mod.note} ${adj.note}`.trim(), adjusted: adj };
}

// --- Sesión perdida: se ofrece en el siguiente día libre de la misma semana ---
export function makeup(p, hist, date) {
  const mon = mondayOf(date), s = planStart(p);
  if (date > planEnd(p) || date < s) return null;
  const from = mon < s ? s : mon, yesterday = addDays(date, -1);
  if (yesterday < from) return null;
  const hit = matcher(hist);
  const todayKey = iso(date);
  // Ya se hizo hoy una sesión del plan: nada que recuperar
  if (hist.some(h => h.date === todayKey && h.id.startsWith('obj-'))) return null;
  const miss = plannedBetween(p, from, yesterday).filter(x => !hit(x.date, x.session.id));
  if (!miss.length) return null;
  const m = miss.at(-1);
  return { session: m.session, from: m.date, mod: planDay(p, parseISO(m.date)).mod, count: miss.length };
}

// --- Recomendaciones (se aplican con un botón) ------------------------------
function trend(points) { // kg por semana con regresión lineal
  const t0 = parseISO(points[0].date);
  const xs = points.map(p => days(t0, parseISO(p.date)) / 7), ys = points.map(p => p.v);
  const mx = xs.reduce((a, b) => a + b) / xs.length, my = ys.reduce((a, b) => a + b) / ys.length;
  const num = xs.reduce((t, x, i) => t + (x - mx) * (ys[i] - my), 0), den = xs.reduce((t, x) => t + (x - mx) ** 2, 0);
  return den ? num / den : 0;
}

export function recommendations(p, hist, today) {
  const out = [], ids = goalsOf(p), lose = ids.includes('grasa'), gain = ids.includes('musculo');
  const start = planStart(p), weeksIn = (days(start, today) - shiftAt(today, start)) / 7, dismissed = p.dismissed || {};
  const fresh = id => !dismissed[id] || days(parseISO(dismissed[id]), today) >= 14;
  if (weeksIn < 2) return out;

  // 1. Peso: ¿va al ritmo previsto?
  const bw = series('peso').filter(e => e.date >= iso(addDays(start, -7)));
  if (bw.length >= 3 && days(parseISO(bw[0].date), parseISO(bw.at(-1).date)) >= 14) {
    const kg = bw.at(-1).v, wk = trend(bw), pct = wk / kg * 100, kcal = p.kcalAdj || 0;
    if (lose && !gain) {
      if (pct > -.25 && fresh('kcal-down')) out.push({ id: 'kcal-down', text: `${Math.abs(wk) < .05 ? 'Tu peso se mantiene estable' : `Tu peso ${wk >= 0 ? 'sube' : 'baja solo'} ${nf(Math.abs(wk))} kg por semana`}: más lento de lo previsto para perder grasa. Te recomiendo comer unas 150 kcal menos al día.`, patch: { kcalAdj: kcal - 150 }, label: 'Bajar 150 kcal' });
      if (pct < -1.2 && fresh('kcal-up')) out.push({ id: 'kcal-up', text: `Bajas ${nf(-wk)} kg por semana (${nf(-pct)} % de tu peso): demasiado rápido, podrías perder músculo. Te recomiendo comer unas 150 kcal más al día.`, patch: { kcalAdj: kcal + 150 }, label: 'Subir 150 kcal' });
    }
    if (gain && !lose) {
      if (wk <= 0 && weeksIn >= 4 && fresh('kcal-up')) out.push({ id: 'kcal-up', text: 'Tu peso no sube: para ganar músculo hace falta un pequeño superávit. Te recomiendo comer unas 150 kcal más al día.', patch: { kcalAdj: kcal + 150 }, label: 'Subir 150 kcal' });
      if (wk * 4.33 > [1, .7, .4][p.level] * 1.3 && fresh('kcal-down')) out.push({ id: 'kcal-down', text: `Subes ${nf(wk * 4.33)} kg al mes: más rápido de lo que se gana músculo, así que parte será grasa. Te recomiendo comer unas 150 kcal menos al día.`, patch: { kcalAdj: kcal - 150 }, label: 'Bajar 150 kcal' });
    }
    if (lose && gain && pct > .25 && fresh('kcal-down')) out.push({ id: 'kcal-down', text: `En recomposición el peso debería mantenerse, pero sube ${nf(Math.max(wk, .1))} kg por semana. Te recomiendo comer unas 100 kcal menos al día.`, patch: { kcalAdj: kcal - 100 }, label: 'Bajar 100 kcal' });
  }

  // 2. Cumplimiento de las dos últimas semanas
  const ad = adherence(p, hist, addDays(today, -14), addDays(today, -1)), d = daysOf(p);
  if (ad.planned >= 4 && ad.pct < .6 && d > 2 && fresh('days-down'))
    out.push({ id: 'days-down', text: `En las dos últimas semanas has hecho ${ad.hit} de ${ad.planned} sesiones. Un plan de ${d - 1} días que cumplas da más resultado que uno de ${d} que no puedas seguir.`, patch: { days: d - 1 }, structural: true, label: `Pasar a ${d - 1} días` });

  // 3. Nivel según cómo te resultan
  const rated = hist.filter(h => h.rpe && h.date >= iso(addDays(today, -21)));
  if (p.level < 2 && weeksIn >= 4 && ad.pct >= .9 && rated.length >= 4 && rated.slice(0, 4).every(h => h.rpe === 1) && fresh('level-up'))
    out.push({ id: 'level-up', text: 'Cumples todas las sesiones y te resultan fáciles: estás listo para el siguiente nivel (más series y ejercicios más exigentes).', patch: { level: p.level + 1 }, structural: true, label: 'Subir de nivel' });
  if (p.level > 0 && rated.length >= 3 && rated.slice(0, 3).every(h => h.rpe === 3) && fresh('level-down'))
    out.push({ id: 'level-down', text: 'Tus últimas sesiones te han resultado muy duras. Bajar un nivel te ayudará a progresar sin acumular cansancio.', patch: { level: p.level - 1 }, structural: true, label: 'Bajar de nivel' });
  return out;
}

// Aplica una recomendación. Los cambios de estructura (días, nivel) empiezan el
// lunes siguiente; las semanas anteriores conservan cómo eran.
export function applyRec(p, rec, today) {
  const next = { ...p, applied: [...(p.applied || []), { date: iso(today), text: rec.label }] };
  if (rec.structural) {
    const until = iso(toPlan(addDays(mondayOf(today), 7), planStart(p))); // en fechas del plan, sin contar pausas
    const keep = Object.fromEntries(Object.keys(rec.patch).map(k => [k, p[k] ?? null]));
    next.segments = [...(p.segments || []), { until, params: keep }];
  }
  return { ...next, ...rec.patch };
}
export const dismissRec = (p, id, today) => ({ ...p, dismissed: { ...(p.dismissed || {}), [id]: iso(today) } });

export const goalName = p => GOAL[goalsOf(p)[0]]?.name;
