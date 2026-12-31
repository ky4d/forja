// Calentamiento a medida: movilidad para las articulaciones que vas a usar ese día.
// Siempre empieza subiendo pulsaciones; luego añade movilidad y una activación ligera
// según los músculos de la sesión (misma carga que la vuelta a la calma).
import { loadOfSession } from './stretch.js';

const UPPER = ['pecho', 'hombros', 'espalda', 'biceps', 'triceps'], LOWER = ['piernas', 'gluteos', 'isquios', 'gemelos'];

export function warmItems(load) {
  const v = m => load[m] || 0, sum = ms => ms.reduce((t, m) => t + v(m), 0);
  // Una zona cuenta si tiene trabajo de verdad y no es un simple añadido de la otra
  const U = sum(UPPER), L = sum(LOWER), up = U >= 2 && U >= L * .3, low = L >= 2 && L >= U * .3;
  const items = [{ ex: 'rodillas-altas', sets: 1, secs: 45, rest: 10 }];
  if (up || !low) items.push({ ex: 'circulos-brazos', sets: 1, secs: 30, rest: 10 });
  if (low) items.push({ ex: 'balanceo-piernas', sets: 2, secs: 20, rest: 5 });
  if (up && low) items.push({ ex: 'gusano', sets: 1, reps: 4, rest: 15 });
  // Activación: una serie fácil del movimiento principal del día
  if (up && v('pecho') + v('triceps') >= 2) items.push({ ex: 'flexiones-rodillas', sets: 1, reps: 8, rest: 30 });
  if (up && v('espalda') >= 2) items.push({ ex: 'elevaciones-y', sets: 1, reps: 8, rest: 20 });
  if (low && v('piernas') >= 2) items.push({ ex: 'sentadilla', sets: 1, reps: 10, rest: 30 });
  else if (low && v('gluteos') + v('isquios') >= 2) items.push({ ex: 'puente-gluteos', sets: 1, reps: 10, rest: 20 });
  if (v('lumbares') >= 2 && items.length < 6) items.push({ ex: 'bird-dog', sets: 1, reps: 6, rest: 20 });
  return items.slice(0, 6);
}

// Cambia el calentamiento fijo de una sesión (bloque warm) por uno a medida de su parte principal
export function tailorWarm(session) {
  const i = session.blocks.findIndex(b => b.warm);
  if (i < 0 || session.blocks[i].fixed) return session;
  const main = session.blocks.filter(b => !b.warm && !b.cool);
  const blocks = session.blocks.slice(); blocks[i] = { ...blocks[i], name: 'Calentamiento a medida', items: warmItems(loadOfSession({ blocks: main })), tailored: true };
  return { ...session, blocks };
}
