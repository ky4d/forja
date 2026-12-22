// Series especiales: la última serie de un ejercicio se alarga (descendente o
// descanso-pausa) o se lleva al fallo. Los trozos extra se apuntan con mini: true,
// para que no cambien el peso que se propone la próxima vez.
import { EX } from '../data/exercises.js';
import { isWeighted } from './stats.js';

export const SPECIAL = {
  drop: { name: 'Descendente', part: 'Bajada', desc: 'Al acabar la última serie bajas el peso un 20 % y sigues sin descansar, dos veces.', weighted: true },
  fail: { name: 'Al fallo', desc: 'En la última serie haces todas las repeticiones que puedas con buena técnica.' },
  pause: { name: 'Descanso-pausa', part: 'Tramo', desc: 'Al acabar la última serie descansas 15 segundos y sacas unas pocas más, dos veces.' },
};
export const specialName = id => SPECIAL[id]?.name || '';
export const canSpecial = (exId, id) => EX[exId]?.mode === 'reps' && EX[exId].type !== 'movilidad' && !!SPECIAL[id] && (!SPECIAL[id].weighted || isWeighted(exId));
// Con barra o en banca conviene tener ayuda o los topes puestos
export const needsSpotter = exId => EX[exId].equip.includes('barra');

// Pasos que se añaden tras la última serie: [{ rest }] | [{ reps, factor }]
export function extraParts(id, reps) {
  if (id === 'drop') return [{ reps: Math.max(4, Math.round(reps * .7)), factor: .8 }, { reps: Math.max(4, Math.round(reps * .7)), factor: .6 }];
  if (id === 'pause') { const r = Math.max(2, Math.round(reps * .35)); return [{ rest: 15 }, { reps: r, factor: 1 }, { rest: 15 }, { reps: r, factor: 1 }]; }
  return [];
}
const stepOf = id => EX[id].equip.some(e => e === 'barra' || e === 'polea' || e === 'maquina') ? 2.5 : 1;
export const dropKg = (exId, kg, factor) => factor === 1 ? kg : Math.max(stepOf(exId), Math.floor(kg * factor / stepOf(exId) + 1e-6) * stepOf(exId));

// Etiqueta de una serie apuntada
export const setTag = s => s.tech ? (s.mini ? specialName(s.tech).toLowerCase() : s.tech === 'fail' ? 'al fallo' : '') : '';
