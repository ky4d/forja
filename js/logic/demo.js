// Historial ficticio para ver la pantalla de Progreso sin datos propios.
// Nunca se guarda: solo se muestra mientras el usuario lo pide.
import { SESS } from '../data/routines.js';
import { EX } from '../data/exercises.js';
import { buildSteps, totalSecs } from './workout.js';
import { addDays, iso, mondayOf, today } from '../util.js';

const BASE = { 'press-banca': 50, 'sentadilla-barra': 65, 'peso-muerto': 80, 'remo-barra': 45, 'press-militar': 12, 'curl-biceps': 10, 'kettlebell-swing': 16 };

export function demoData(weeks = 10) {
  let seed = 7;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const plan = ['torso', 'pierna', null, 'torso', 'pierna', 'hiit', null];
  const history = [], bodyWeight = [];
  const m0 = addDays(mondayOf(today()), -(weeks - 1) * 7);
  for (let w = 0; w < weeks; w++) {
    for (let d = 0; d < 7; d++) {
      const date = addDays(m0, w * 7 + d);
      if (date > today()) break;
      if (d === 0) bodyWeight.push({ date: iso(date), kg: Math.round((79.4 - w * .32 + (rnd() - .5) * .6) * 10) / 10 });
      const sid = plan[d];
      if (!sid || rnd() < .18) continue;
      const s = SESS[sid], steps = buildSteps(s);
      const log = steps.filter(x => x.kind === 'work').map(x => {
        if (x.mode === 'time') return { ex: x.ex, secs: x.secs };
        const kg0 = BASE[x.ex];
        const reps = Math.max(1, x.reps - (rnd() < .25 ? 1 : 0) + (EX[x.ex].primary.includes('core') ? Math.floor(w / 3) : 0));
        return kg0 ? { ex: x.ex, reps, kg: Math.round(kg0 * (1 + w * .022) / 2.5) * 2.5 } : { ex: x.ex, reps: x.reps + Math.floor(w / 3) };
      });
      history.unshift({ date: iso(date), id: s.id, name: s.name, secs: Math.round(totalSecs(steps) * (.9 + rnd() * .2)), sets: log.length, log });
    }
  }
  return { history, bodyWeight: bodyWeight.reverse() };
}
