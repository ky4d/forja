// Mi material de casa: qué tienes, cuánto pesa y qué ejercicios puedes hacer con ello.
// Solo depende del almacén y de los ejercicios, para poder usarse desde el planificador.
import { EX } from '../data/exercises.js';
import { store } from './store.js';

export const GEAR = [
  ['Para entrenar', ['mancuernas', 'kettlebell', 'banco', 'comba', 'goma', 'minibanda', 'dominadas', 'rueda', 'fitball', 'trx']],
  ['De casa', ['mochila', 'garrafas', 'silla', 'mesa', 'escalon', 'toalla']],
];
export const GEAR_NAME = { mancuernas: 'Mancuernas', kettlebell: 'Kettlebell', banco: 'Banco', comba: 'Comba', goma: 'Gomas largas', minibanda: 'Minibandas', dominadas: 'Barra de puerta', rueda: 'Rueda abdominal', fitball: 'Fitball', trx: 'TRX', mochila: 'Mochila con libros', garrafas: 'Garrafas de agua', silla: 'Silla o sofá firme', mesa: 'Mesa resistente', escalon: 'Escalón', toalla: 'Toalla' };
// Material con peso: qué se apunta de cada uno
export const LOADS = { mancuernas: 'Cada mancuerna, lo más que puedes poner', kettlebell: 'La más pesada que tienes', mochila: 'Llena, con todo lo que cabe', garrafas: 'Cada garrafa llena: un litro es un kilo' };
// Lo que hay en casi cualquier casa, mientras no digas qué tienes. La mesa no: hay que comprobarla antes
const USUAL = ['mochila', 'garrafas', 'silla', 'toalla'];
const HOME_ONLY = ['mochila', 'garrafas'];
// Ejercicios de banco que se hacen igual con una silla firme
const CHAIR = new Set(['fondos-banco', 'sentadilla-bulgara', 'remo-mancuerna']);
// La barra de puerta queda demasiado alta para el remo invertido
const NO_HOME = new Set(['remo-invertido']);

export const casa = () => store.get().casa || {};
export const setCasa = patch => store.set({ casa: { ...casa(), ...patch } });
export const configured = () => Array.isArray(casa().kit);
export const kit = () => casa().kit || USUAL;
export const kitSet = () => new Set(['corporal', 'esterilla', ...kit()]);
export const kitKey = () => configured() ? 'k:' + [...kit()].sort().join() : '';
export function toggleGear(id) { const k = kit(); setCasa({ kit: k.includes(id) ? k.filter(x => x !== id) : [...k, id] }); }
export const setLoad = (id, kg) => { const m = { ...(casa().kg || {}) }; if (kg > 0) m[id] = kg; else delete m[id]; setCasa({ kg: m }); };

export const canHome = (id, have = kitSet()) => !!EX[id] && !NO_HOME.has(id) && EX[id].equip.every(q => have.has(q) || (q === 'banco' && have.has('silla') && CHAIR.has(id)));
// Lo que usas en casa para un ejercicio: la silla, si no hay banco
export const homeGear = id => EX[id].equip.map(q => q === 'banco' && !kitSet().has('banco') ? 'silla' : q);
// Peso máximo que tienes en casa para un ejercicio (null si no lo has dicho)
export function maxKg(id) {
  const q = EX[id].equip.find(x => LOADS[x]);
  return q ? casa().kg?.[q] || null : null;
}
// Con mochila o garrafas el tope vale siempre: en el gimnasio no se usan
export const homeOnly = id => !!EX[id]?.equip.some(q => HOME_ONLY.includes(q));
