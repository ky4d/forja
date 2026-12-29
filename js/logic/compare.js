// Comparar dos entrenos: qué ha subido y qué ha bajado, ejercicio a ejercicio y en total.
import { EX } from '../data/exercises.js';
import { metricOf } from './stats.js';
import { KINDS as CARDIO, paceOf, better } from './cardio.js';
import { avgLap } from './intervals.js';
import { parseISO } from '../util.js';

const idsOf = h => [...new Set((h.log || []).filter(s => !s.warm && EX[s.ex]).map(s => s.ex))];
export const comparable = h => !!h.cardio || idsOf(h).length > 0;
const sameKind = (a, b) => !!a.cardio === !!b.cardio && (!a.cardio || a.cardio.kind === b.cardio.kind);
const same = (a, b) => sameKind(a, b) && (a.cardio ? a.cardio.int?.key === b.cardio.int?.key : a.id === b.id && a.id !== 'libre' && a.id !== 'manual' || a.name === b.name);

// Entrenos con los que se puede comparar uno: primero los mismos, luego los que comparten ejercicios
export function candidates(hist, a) {
  const ids = new Set(idsOf(a)), eq = [], some = [];
  for (const h of hist) {
    if (h === a || !comparable(h) || !sameKind(a, h)) continue;
    if (same(a, h)) eq.push(h); else if (a.cardio) some.push({ h, n: 1 }); else { const n = idsOf(h).filter(x => ids.has(x)).length; if (n) some.push({ h, n }); }
  }
  return { eq, some: some.sort((x, y) => y.n - x.n).map(x => x.h) };
}
// Con cuál se compara si no eliges: el mismo entreno de hace unas 4 semanas (o el más parecido)
export function suggest(hist, a) {
  const { eq, some } = candidates(hist, a), t = parseISO(a.date), gap = h => (t - parseISO(h.date)) / 864e5;
  const pick = l => l.filter(h => gap(h) >= 0 && hist.indexOf(h) > hist.indexOf(a)).sort((x, y) => Math.abs(gap(x) - 28) - Math.abs(gap(y) - 28))[0];
  return pick(eq) || pick(some) || eq[0] || some[0] || null;
}

const volOf = l => l.reduce((t, s) => t + (s.kg ? s.kg * (s.reps || 0) : s.reps || s.secs || 0), 0);
// a: el entreno que miras; b: con cuál se compara
export function compare(a, b) {
  const rows = [];
  for (const id of [...new Set([...idsOf(a), ...idsOf(b)])]) {
    const f = h => (h.log || []).filter(s => s.ex === id && !s.warm), A = f(a), B = f(b), m = metricOf(id);
    const top = l => Math.max(0, ...l.map(s => m.of(s) || 0)), va = top(A), vb = top(B), wa = volOf(A), wb = volOf(B);
    const d = !A.length || !B.length ? null : Math.abs(va - vb) > Math.max(va, vb) * .004 ? Math.sign(va - vb) : Math.abs(wa - wb) > 1e-6 ? Math.sign(wa - wb) : 0;
    rows.push({ id, m, A, B, va, vb, wa, wb, dir: d, by: va !== vb && d && Math.sign(va - vb) === d && Math.abs(va - vb) > Math.max(va, vb) * .004 ? 'top' : 'vol' });
  }
  const kg = h => (h.log || []).filter(s => !s.warm).reduce((t, s) => t + (s.kg || 0) * (s.reps || 0), 0);
  const both = rows.filter(r => r.dir != null);
  const lap = a.cardio?.int && b.cardio?.int && a.cardio.int.key === b.cardio.int.key ? [avgLap(a.cardio.int), avgLap(b.cardio.int)] : null;
  const cardio = a.cardio && b.cardio ? (() => {
    const k = a.cardio.kind, pa = a.cardio.int ? null : paceOf(k, a.secs, a.cardio.km), pb = b.cardio.int ? null : paceOf(k, b.secs, b.cardio.km);
    return { kind: k, name: CARDIO[k].name, pa, pb, lap: lap?.[0] && lap[1] ? lap : null, faster: lap?.[0] && lap[1] ? Math.sign(Math.round((lap[1] - lap[0]) * 2)) : pa != null && pb != null && Math.abs(pa - pb) > .005 ? better(k, pa, pb) ? 1 : -1 : 0 };
  })() : null;
  return { rows, up: both.filter(r => r.dir > 0).length, down: both.filter(r => r.dir < 0).length, eq: both.filter(r => r.dir === 0).length, kg: [kg(a), kg(b)], cardio };
}
