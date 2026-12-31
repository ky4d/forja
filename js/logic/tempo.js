// Ritmo de cada repetición: segundos frenando el peso, aguantando y haciendo fuerza
// (3-1-1 = 3 s de bajada controlada, 1 s de pausa y 1 s de subida).
import { store } from './store.js';

export const TEMPOS = [
  { id: '', name: 'Normal', desc: 'A tu aire: la animación va a su velocidad de siempre.' },
  { id: '3-1-1', name: '3-1-1', desc: 'Controlado: 3 s frenando el peso, 1 s de pausa y 1 s de fuerza. Bueno para aprender la técnica y ganar músculo.' },
  { id: '4-2-1', name: '4-2-1', desc: 'Muy lento: 4 s frenando, 2 s de pausa y 1 s de fuerza. Usa menos peso del habitual.' },
  { id: '2-0-1', name: '2-0-1', desc: 'Con energía: 2 s frenando, sin pausa y 1 s de fuerza.' },
];
// Ejercicios cuya animación empieza frenando el peso; los demás empiezan haciendo fuerza
const BRAKE_FIRST = new Set(['sentadilla', 'sentadilla-barra', 'zancada', 'flexiones', 'press-banca', 'fondos-banco', 'sentadilla-bulgara', 'peso-muerto-rumano', 'sentadilla-goblet', 'press-banca-mancuernas', 'extension-triceps', 'flexiones-rodillas', 'flexiones-diamante', 'flexiones-pica', 'fondos-suelo', 'prensa-piernas', 'press-inclinado-mancuernas', 'press-frances', 'zancada-atras', 'sentadilla-sumo', 'buenos-dias', 'fondos-paralelas', 'zancada-mancuernas', 'flexiones-pies-alto', 'flexiones-manos-alto', 'flexiones-mochila', 'sentadilla-mochila', 'sentadilla-silla', 'rueda-abdominal']);

export const tempoPref = () => TEMPOS.some(t => t.id === store.get().tempo) ? store.get().tempo : '';
export const setTempoPref = id => store.set({ tempo: id });
export const nextTempo = id => TEMPOS[(TEMPOS.findIndex(t => t.id === id) + 1) % TEMPOS.length].id;

// Solo tiene sentido en ejercicios por repeticiones de ida y vuelta (no saltos ni cardio)
export const canTempo = ex => ex.mode !== 'time' && ex.type !== 'cardio' && ex.type !== 'movilidad' && ex.anim.frames.length === 2;

// Fases en el orden en que ocurren: [{ k, name, secs }] o null
export function phasesOf(ex, id) {
  if (!id || !canTempo(ex)) return null;
  const [brake, hold, force] = id.split('-').map(Number);
  const b = { k: 'frena', name: 'Frena', secs: brake }, h = { k: 'aguanta', name: 'Aguanta', secs: hold }, f = { k: 'fuerza', name: 'Fuerza', secs: force };
  return BRAKE_FIRST.has(ex.id) ? [b, h, f] : [f, h, b];
}

// La misma animación con esos tiempos
export function retime(clip, phases) {
  if (!phases) return clip;
  const [a, h, b] = phases.map(p => p.secs), [f0, f1] = clip.frames;
  return { ...clip, frames: [{ ...f0, hold: 0, d: a, t0: 0 }, { ...f1, hold: h, d: b, t0: a }], total: a + h + b };
}
// Fase en un instante de la repetición: { i, left, frac }
export function phaseAt(phases, t) {
  let t0 = 0;
  for (let i = 0; i < phases.length; i++) {
    const s = phases[i].secs;
    if (s && t < t0 + s) return { i, left: Math.max(1, Math.ceil(t0 + s - t - 1e-6)), frac: (t - t0) / s };
    t0 += s;
  }
  return { i: 2, left: 1, frac: 1 };
}
