// «Hoy tengo 30 minutos»: recorta una sesión al tiempo disponible. Quita primero lo
// menos importante (estiramientos, accesorios del final, series de más) y deja los
// ejercicios principales, que van al principio.
import { buildSteps, totalSecs } from './workout.js';
import { tailorWarm } from './warmplan.js';
import { tailorCool } from './stretch.js';
import { applySwaps } from './swap.js';
import { applyPain } from './pain.js';
import { homeSession, homeToday, homeChoice } from './casa.js';
import { CIRC } from '../data/routines.js';
import { EX } from '../data/exercises.js';
import { iso, today } from '../util.js';

export const TIMES = [15, 20, 30, 45, 60];
// Minutos elegidos para hoy (null = sesión completa). Solo valen hoy y no se guardan.
let pick = null;
export const todayMins = () => pick?.k === iso(today()) ? pick.mins : null;
export const setTodayMins = mins => { pick = mins ? { k: iso(today()), mins } : null; };
// Sesión de hoy tal como se va a hacer: { session, mod, secs, fit }
// home: qué se ha cambiado por entrenar hoy en casa (null si no); choice: si tiene sentido elegir
export function todaySession(p) {
  const choice = homeChoice(p), home = choice && homeToday() ? homeSession(p.session) : null;
  if (home) p = { ...p, session: home.session };
  const full = fullSecs(p.session, p.mod), opts = TIMES.filter(m => m * 60 < full - 150);
  const mins = opts.includes(todayMins()) ? todayMins() : null, fit = mins ? fitSession(p.session, p.mod, mins) : null;
  return { session: fit ? fit.session : p.session, mod: fit ? null : p.mod, secs: fit ? fit.secs : totalSecs(buildSteps(p.session, p.mod)), fit, opts, mins, full, choice, home };
}
const secsOf = s => totalSecs(buildSteps(s));

// Sesión con sus series, repeticiones y tiempos finales (la progresión ya aplicada)
function bake(session, mod) {
  const s = applyPain(applySwaps(tailorWarm(tailorCool(session))));
  const sc = n => mod ? Math.max(1, Math.round(n * mod.reps)) : n, st = n => mod ? Math.max(1, n + mod.sets) : n;
  return { ...s, blocks: s.blocks.map(b => {
    if (b.circuit) { const c = b.def || CIRC[b.circuit]; return c ? { ...b, def: { ...c, rounds: st(c.rounds), work: sc(c.work) } } : null; }
    return { ...b, items: b.items.map(it => ({ ...it, rest: it.rest ?? EX[it.ex].def.rest, sets: st(it.sets), ...(it.reps ? { reps: sc(it.reps) } : { secs: sc(it.secs) }) })) };
  }).filter(Boolean) };
}
export const fullSecs = (session, mod) => secsOf(bake(session, mod));

// { session, secs, cuts: [texto], fits }
export function fitSession(session, mod, mins) {
  const s = bake(session, mod), target = mins * 60 + 30;
  const main = () => s.blocks.filter(b => !b.warm && !b.cool);
  const items = () => main().flatMap(b => b.circuit ? [] : b.items.map(it => ({ b, it })));
  const before = items().map(x => x.it.ex), sets0 = items().reduce((t, x) => t + x.it.sets, 0);
  const rounds0 = main().reduce((t, b) => t + (b.circuit ? b.def.rounds : 0), 0);
  const warm = s.blocks.find(b => b.warm), cool = s.blocks.find(b => b.cool);
  const cool0 = cool?.items?.length || 0, warm0 = warm?.items?.length || 0;
  let restCut = false;
  const drop = () => { const l = items(), x = l.at(-1), i = x.b.items.indexOf(x.it); x.b.items = x.b.items.filter((_, k) => k !== i); s.blocks = s.blocks.filter(b => b.circuit || b.items.length); return true; };
  // Quita una serie al ejercicio con más series (si empatan, al que va más tarde)
  const lessSets = min => {
    const x = items().filter(y => y.it.sets > min).sort((a, b) => b.it.sets - a.it.sets || items().findIndex(z => z.it === b.it) - items().findIndex(z => z.it === a.it))[0];
    if (!x) return false;
    x.it.sets--; return true;
  };
  const lessRounds = min => { const b = main().filter(y => y.circuit && y.def.rounds > min).sort((a, c) => c.def.rounds - a.def.rounds)[0]; if (!b) return false; b.def.rounds--; return true; };
  const units = () => items().length + main().filter(b => b.circuit).length;
  const steps = [
    () => cool?.items?.length > 2 && !!(cool.items = cool.items.slice(0, -1)),
    () => items().length && units() > 5 && drop(),
    () => lessSets(3) || lessRounds(3),
    () => items().length && units() > 4 && drop(),
    () => warm?.items?.length > 2 && !!(warm.items = warm.items.slice(0, -1)),
    () => items().length && units() > 3 && drop(),
    () => !restCut && (restCut = true) && (items().forEach(({ it }) => { it.rest = it.rest > 45 ? Math.max(45, Math.round(it.rest * .7 / 5) * 5) : it.rest; }), true),
    () => lessSets(2) || lessRounds(2),
    () => cool && s.blocks.includes(cool) && ((s.blocks = s.blocks.filter(b => b !== cool)), true),
    () => items().length && units() > 2 && drop(),
    () => lessRounds(1),
    () => warm?.items?.length > 1 && !!(warm.items = warm.items.slice(0, -1)),
  ];
  const full = secsOf(s);
  for (let guard = 0; guard < 200 && secsOf(s) > target; guard++) if (!steps.some(f => f())) break;
  const left = items().map(x => x.it.ex), gone = before.filter(id => !left.includes(id)), cuts = [];
  if (gone.length) cuts.push(`sin ${gone.map(id => EX[id].name.toLowerCase()).join(', ').replace(/, ([^,]*)$/, ' ni $1')}`);
  const keep = items().reduce((t, x) => t + x.it.sets, 0);
  if (!gone.length && keep < sets0) cuts.push(`${sets0 - keep} ${sets0 - keep === 1 ? 'serie menos' : 'series menos'}`);
  else if (gone.length && items().some(x => x.it.sets < 3)) cuts.push('menos series en el resto');
  const r = main().reduce((t, b) => t + (b.circuit ? b.def.rounds : 0), 0);
  if (r < rounds0) cuts.push(`${rounds0 - r} ${rounds0 - r === 1 ? 'vuelta menos' : 'vueltas menos'}`);
  if (restCut) cuts.push('descansos más cortos');
  const coolNow = s.blocks.includes(cool) ? cool.items.length : 0;
  if (cool0 && !coolNow) cuts.push('sin estiramientos'); else if (coolNow < cool0) cuts.push('menos estiramientos');
  if ((warm?.items?.length || 0) < warm0) cuts.push('calentamiento más corto');
  const secs = secsOf(s);
  return { session: { ...s, fitted: mins }, secs, full, cuts, fits: secs <= target };
}
