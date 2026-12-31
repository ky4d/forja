// Convierte una sesión en la lista de pasos que sigue el reproductor,
// aplicando la progresión semanal (mod) si la hay.
import { EX } from '../data/exercises.js';
import { CIRC, SESS, WEEK, MONTH } from '../data/routines.js';
import { secPerRep } from '../anim/view.js';
import { store } from './store.js';
import { parseISO, dayIndex } from '../util.js';
import { planDay, goalsOf, goalInfo } from './planner.js';
import { adjustFor, withAdjust, makeup } from './adapt.js';
import { pausedOn, shiftAt, backAdjust } from './pause.js';
import { applySwaps } from './swap.js';
import { applyPain } from './pain.js';
import { srcOf } from './moves.js';
import { canSpecial, extraParts } from './special.js';
import { applyOrder } from './order.js';
import { today as todayOf, iso as isoOf } from '../util.js';

const scale = (n, mod) => mod ? Math.max(1, Math.round(n * mod.reps)) : n;
const sets = (n, mod) => mod ? Math.max(1, n + mod.sets) : n;

// Paso: { kind:'work'|'rest', ex, mode:'reps'|'time', reps?, secs?, set, of, block, round?, rounds?, next? }
// extra: cambios solo para este entrenamiento ({ ejercicio: sustituto }), además de los guardados
// techs: series especiales elegidas hoy ({ ejercicio: 'drop' | 'fail' | 'pause' | '' })
// order: unidades en el orden elegido hoy (ver order.js)
export function buildSteps(session, mod = null, extra = null, techs = null, order = null) {
  session = applyPain(applySwaps(session, extra));
  let steps = [], u = '', fix = false; // u: unidad a la que pertenece el paso; fix: no se mueve de sitio
  const add = s => steps.push({ ...s, u, ...(fix ? { fix } : {}) });
  const work = s => add({ kind: 'work', ...s });
  const rest = (secs, block) => { if (secs > 0) add({ kind: 'rest', secs, block }); };
  session.blocks.forEach((b, bi) => {
    u = String(bi); fix = !!(b.warm || b.cool || !b.circuit && b.items.every(it => EX[it.ex].type === 'movilidad'));
    if (b.circuit) {
      const c = b.def || CIRC[b.circuit];
      if (!c) return;
      const rounds = sets(c.rounds, mod), w = scale(c.work, mod);
      for (let r = 1; r <= rounds; r++) {
        c.items.forEach((id, i) => {
          work({ ex: id, mode: 'time', secs: w, set: r, of: rounds, block: `${b.name} · ${c.name}`, round: true, per: c.items.length });
          if (i < c.items.length - 1) rest(c.rest, b.name);
        });
        if (r < rounds) rest(c.roundRest, b.name);
      }
      rest(60, b.name);
    } else {
      // Ejercicios unidos (pair) se hacen alternando, sin descanso entre ellos: biserie, triserie…
      for (const [gi, g] of groupItems(b.items).entries()) {
        const label = groupName(g.length), block = g.length > 1 ? `${b.name} · ${label}` : b.name;
        const ns = g.map(it => sets(it.sets, mod)), max = Math.max(...ns);
        for (let s = 1; s <= max; s++) {
          u = `${bi}.${gi}.${s}`;
          const members = g.filter((_, k) => ns[k] >= s);
          members.forEach(it => {
            const k = g.indexOf(it), n = ns[k];
            const ss = { ...(g.length > 1 ? { superset: { k, n: g.length, label } } : {}), ...(it.painFrom ? { painFrom: it.painFrom, painZone: it.painZone } : it.homeFrom ? { homeFrom: it.homeFrom, up: it.up } : {}), ...(it.slow ? { slow: true } : {}) };
            work(it.reps ? { ex: it.ex, mode: 'reps', reps: scale(it.reps, mod), set: s, of: n, block, ...ss }
              : { ex: it.ex, mode: 'time', secs: scale(it.secs, mod), set: s, of: n, block, ...ss });
          });
          const last = members.at(-1);
          const it = g[0], tech = techs?.[it.ex] ?? it.tech;
          if (g.length === 1 && s === max && it.reps && canSpecial(it.ex, tech)) {
            const main = steps.at(-1), parts = extraParts(tech, main.reps), of = parts.filter(p => p.reps).length;
            main.tech = tech; if (tech === 'fail') main.amap = true;
            let k = 0;
            for (const p of parts) add(p.rest ? { kind: 'rest', secs: p.rest, block, mini: true }
              : { kind: 'work', ex: it.ex, mode: 'reps', reps: p.reps, set: ++k, of, block, tech, mini: true, amap: true, factor: p.factor });
          }
          rest(last.rest ?? EX[last.ex].def.rest, b.name);
        }
      }
    }
  });
  steps = applyOrder(steps, order);
  while (steps.length && steps.at(-1).kind === 'rest') steps.pop();
  steps.forEach((s, i) => { if (s.kind === 'rest') s.next = steps.slice(i + 1).find(x => x.kind === 'work')?.ex; });
  return steps;
}

// Agrupa los ejercicios de un bloque: cada uno con pair:true va con el anterior
export function groupItems(items) {
  const out = [];
  items.forEach((it, i) => { if (it.pair && i > 0 && out.length) out.at(-1).push(it); else out.push([it]); });
  return out;
}
export const groupName = n => n === 2 ? 'Biserie' : n === 3 ? 'Triserie' : n > 3 ? 'Serie gigante' : '';

export const stepSecs = s => s.kind === 'rest' || s.mode === 'time' ? s.secs : s.reps * secPerRep(EX[s.ex]);
export const totalSecs = steps => steps.reduce((t, s) => t + stepSecs(s), 0);

// Los ejercicios de la parte principal, sin el calentamiento: para enseñar de qué va la sesión
export function mainOf(session) {
  const main = session.blocks?.filter(b => !b.warm) || [];
  const ids = exercisesOf(main.some(b => b.items?.some(i => EX[i.ex]?.type === 'fuerza')) ? { ...session, blocks: main } : session);
  return [...ids.filter(id => EX[id].type === 'fuerza'), ...ids.filter(id => EX[id].type !== 'fuerza' && EX[id].type !== 'movilidad'), ...ids.filter(id => EX[id].type === 'movilidad')];
}

export function exercisesOf(session) {
  session = applyPain(applySwaps(session));
  const ids = [];
  session.blocks.forEach(b => (b.circuit ? (b.def || CIRC[b.circuit])?.items ?? [] : b.items.map(i => i.ex)).forEach(id => ids.includes(id) || ids.push(id)));
  return ids;
}

// Sesiones "sintéticas" para entrenar un circuito o un ejercicio suelto
export const circuitSession = c => ({ id: 'circuito:' + c.id, name: c.name, focus: 'Circuito', blocks: [{ name: 'Circuito', circuit: c.id, def: c }] });
export const exerciseSession = ex => ({ id: 'ejercicio:' + ex.id, name: ex.name, focus: 'Práctica', blocks: [{ name: 'Práctica', items: [{ ex: ex.id, ...ex.def }] }] });

// ¿Qué toca un día concreto? Programa mensual activo > plan semanal activo
export function plannedFor(date) {
  const st = store.get(), off = pausedOn(date);
  if (off) return { session: null, mod: null, source: 'En pausa', paused: off };
  if (st.goal && goalsOf(st.goal).length) {
    const r = planDay(st.goal, date);
    if (r) {
      const t = todayOf(), src = `Objetivo: ${goalInfo(st.goal).short}`;
      if (date < t) return { ...r, source: src, goal: true };
      const adj = adjustFor(st.history, t, date);
      // Día libre (o solo recuperación opcional) con una sesión perdida esta semana: se ofrece hoy
      if (isoOf(date) === isoOf(t) && (!r.session || r.optional)) {
        const m = makeup(st.goal, st.history, date);
        if (m) return { ...r, session: m.session, mod: withAdjust(m.mod, adj), optional: false, makeup: m, source: src, goal: true };
      }
      return { ...r, mod: withAdjust(r.mod, adj), source: src, goal: true };
    }
  }
  const back = date >= todayOf() ? backAdjust(date) : null, real = date;
  date = srcOf(date); // plan semanal o mensual: el día puede tener la sesión de otro
  if (st.monthly && st.monthlyStart && MONTH[st.monthly]) {
    const s0 = parseISO(st.monthlyStart), diff = Math.round((date - s0) / 864e5) - shiftAt(real, s0);
    if (diff >= 0 && diff < 28) {
      const prog = MONTH[st.monthly], week = Math.floor(diff / 7);
      const sid = WEEK[prog.weekly].days[dayIndex(date)];
      return { session: sid ? SESS[sid] : null, mod: withAdjust(prog.weeks[week], back), week, source: prog.name };
    }
  }
  const plan = WEEK[st.weekly] || WEEK['principiante-3'];
  const sid = plan.days[dayIndex(date)];
  return { session: sid ? SESS[sid] : null, mod: withAdjust(null, back), source: plan.name };
}
