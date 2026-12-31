// Zonas con molestias: marcas una articulación (hombro, rodilla…) y las sesiones
// cambian solas los ejercicios que la cargan por alternativas que no la cargan.
// Los ejercicios de movilidad no se tocan (son suaves y suelen venir bien).
import { EX, EXERCISES } from '../data/exercises.js';
import { CIRC } from '../data/routines.js';
import { store } from './store.js';
import { alternatives, swapItem } from './swap.js';
import { parseISO, today, iso } from '../util.js';

export const ZONES = {
  hombro: { name: 'Hombro', de: 'el hombro' },
  codo: { name: 'Codo y muñeca', de: 'el codo o la muñeca' },
  lumbar: { name: 'Zona lumbar', de: 'la zona lumbar' },
  cadera: { name: 'Cadera', de: 'la cadera' },
  rodilla: { name: 'Rodilla', de: 'la rodilla' },
  tobillo: { name: 'Tobillo', de: 'el tobillo' },
};

const JUMPS = /salto|burpees|rodillas-altas|zancada-salto|saltos|comba|sprawl|talones-gluteo|cinta-correr/;
export const jumps = id => JUMPS.test(id);

// Zonas que carga un ejercicio, deducidas de sus músculos, material y tipo de movimiento
export function zonesOf(id) {
  const e = EX[id];
  if (!e || e.type === 'movilidad') return [];
  const pri = new Set(e.primary), all = new Set([...e.primary, ...e.secondary]), z = new Set();
  const bar = e.equip.includes('barra') || e.equip.includes('kettlebell');
  if (id === 'paseo-garrafas') return ['hombro', 'lumbar'];
  if (all.has('hombros') || pri.has('pecho') || pri.has('triceps') || /dominadas|jalon|fondos/.test(id)) z.add('hombro');
  if (pri.has('biceps') || pri.has('triceps') || /flexiones|fondos|plancha|toques|mountain|burpees/.test(id)) z.add('codo');
  if (all.has('lumbares') || (bar && ['piernas', 'isquios', 'gluteos'].some(m => pri.has(m)))) z.add('lumbar');
  if (pri.has('gluteos') || pri.has('isquios')) z.add('cadera');
  if (pri.has('piernas') || JUMPS.test(id)) z.add('rodilla');
  if (pri.has('gemelos') || JUMPS.test(id)) z.add('tobillo');
  return [...z];
}

export const painZones = () => Object.keys(store.get().pain || {}).filter(z => ZONES[z]);
export const hurts = (id, zones = painZones()) => zonesOf(id).find(z => zones.includes(z)) || null;

export function togglePain(zone) {
  const p = { ...(store.get().pain || {}) };
  if (p[zone]) delete p[zone]; else p[zone] = iso(today());
  store.set({ pain: p });
}
export const painSince = zone => { const d = store.get().pain?.[zone]; return d ? Math.round((today() - parseISO(d)) / 864e5) : null; };

// Mejor sustituto que no cargue ninguna zona marcada (null si no hay)
// Solo con el material de la sesión (o sin material) y que trabaje alguno de sus músculos;
// si no hay ninguno así (p. ej. empujes con el hombro tocado), mejor quitar el ejercicio.
export function safeAlt(id, zones = painZones()) {
  const e = EX[id], gear = new Set([...e.equip, 'corporal', 'esterilla']);
  const ok = x => !hurts(x.id, zones) && x.equip.every(q => gear.has(q));
  const alt = alternatives(id, 30).map(a => a.ex).find(ok);
  if (alt) return alt.id;
  const mus = new Set([...e.primary, ...e.secondary]);
  return EXERCISES.find(x => x.type === e.type && x.mode === e.mode && x.id !== id && ok(x) && x.primary.some(m => mus.has(m)))?.id || null;
}

// Sesión con los cambios por molestias aplicados; cada ejercicio cambiado lleva painFrom y painZone.
// Si un ejercicio no tiene sustituto seguro, se quita de la sesión.
export function applyPain(session, zones = painZones()) {
  if (!zones.length) return session;
  const blocks = session.blocks.map(b => {
    if (b.circuit) {
      const c = b.def || CIRC[b.circuit];
      if (!c) return b;
      const items = c.items.map(id => hurts(id, zones) ? safeAlt(id, zones) : id).filter(Boolean);
      return items.join() === c.items.join() ? b : { ...b, def: { ...c, items, from: c.from || c.items } };
    }
    const items = b.items.map(it => {
      const z = hurts(it.ex, zones);
      if (!z) return it;
      const to = safeAlt(it.ex, zones);
      return to ? { ...swapItem(it, to), painFrom: it.ex, painZone: z } : null;
    }).filter(Boolean);
    return { ...b, items };
  }).filter(b => b.circuit ? ((b.def || CIRC[b.circuit])?.items.length) : b.items.length);
  return { ...session, blocks };
}

// Cuántos ejercicios de la biblioteca se evitan con las zonas marcadas
export const avoided = (zones = painZones()) => EXERCISES.filter(e => hurts(e.id, zones));
