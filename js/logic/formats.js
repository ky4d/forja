// Formatos de circuito con marca propia: EMOM (cada minuto una serie), AMRAP (todas las
// rondas que puedas) y Tabata (20 s a tope, 10 s de pausa). El tiempo se calcula con la
// hora real, así que no se desajusta si la pantalla se apaga un momento.
import { EX, EXERCISES } from '../data/exercises.js';
import { store } from './store.js';
import { hurts, safeAlt } from './pain.js';

export const KINDS = {
  emom: { name: 'EMOM', full: 'Cada minuto, una serie', desc: 'Al empezar cada minuto haces las repeticiones. Lo que te sobre del minuto es tu descanso.' },
  amrap: { name: 'AMRAP', full: 'Todas las rondas que puedas', desc: 'Repites la lista de ejercicios sin parar hasta que se acabe el tiempo. Cuentan las rondas.' },
  tabata: { name: 'Tabata', full: '20 s a tope, 10 s de pausa', desc: 'Ocho intervalos: 4 minutos en total. Cuentan las repeticiones que sumes.' },
};
const it = (ex, reps) => ({ ex, reps });
export const FORMATS = [
  { id: 'emom-base', kind: 'emom', name: 'Diez minutos en punto', mins: 10, items: [it('sentadilla', 12), it('flexiones-rodillas', 8)] },
  { id: 'emom-fuerte', kind: 'emom', name: 'Reloj de piernas y pecho', mins: 12, items: [it('sentadilla', 15), it('flexiones', 10), it('zancada', 12)] },
  { id: 'emom-core', kind: 'emom', name: 'Minuto de core', mins: 8, items: [it('crunch', 15), it('puente-gluteos', 15)] },
  { id: 'amrap-base', kind: 'amrap', name: 'Ocho minutos seguidos', mins: 8, items: [it('sentadilla', 10), it('flexiones-rodillas', 6), it('puente-gluteos', 10)] },
  { id: 'amrap-fuerte', kind: 'amrap', name: 'Quince sin parar', mins: 15, items: [it('flexiones', 8), it('sentadilla', 15), it('crunch', 12), it('zancada', 10)] },
  { id: 'tabata-piernas', kind: 'tabata', name: 'Tabata de piernas', mins: 4, items: [it('sentadilla')] },
  { id: 'tabata-pulso', kind: 'tabata', name: 'Tabata de pulsaciones', mins: 4, items: [it('saltos-tijera'), it('mountain-climbers')] },
  { id: 'tabata-mixto', kind: 'tabata', name: 'Tabata sin saltos', mins: 4, items: [it('flexiones-rodillas'), it('sentadilla')] },
];
export const allFormats = () => [...FORMATS, ...(store.get().myFormats || [])].filter(f => KINDS[f.kind] && f.items.every(i => EX[i.ex]));
export const formatById = id => allFormats().find(f => f.id === id);

// Ejercicios que se pueden elegir al crear uno: por repeticiones en EMOM y AMRAP; en Tabata, también cardio
export const choices = kind => EXERCISES.filter(e => e.type !== 'movilidad' && (kind === 'tabata' ? !e.equip.includes('maquina') && (e.mode !== 'time' || e.type === 'cardio') : e.mode !== 'time'));

export const saveFormat = f => store.set({ myFormats: [...(store.get().myFormats || []).filter(x => x.id !== f.id), f] });
export const removeFormat = id => store.set({ myFormats: (store.get().myFormats || []).filter(x => x.id !== id) });

// Cambia los ejercicios que cargan una zona con molestias (o los quita si no hay sustituto)
export function safeItems(f) {
  const items = f.items.map(i => { if (!hurts(i.ex)) return i; const to = safeAlt(i.ex); return to ? { ...i, ex: to } : null; }).filter(Boolean);
  return { ...f, items, changed: items.length !== f.items.length || items.some((x, k) => x.ex !== f.items[k].ex) };
}

export const ROUNDS = 8, WORK = 20, PAUSE = 10;
export const lengthOf = f => f.kind === 'tabata' ? ROUNDS * (WORK + PAUSE) - PAUSE : f.mins * 60;

// Dónde estás a los e segundos
export function at(f, e) {
  const total = lengthOf(f), n = f.items.length;
  if (e >= total) return { over: true, total };
  if (f.kind === 'emom') { const k = Math.floor(e / 60); return { k, of: f.mins, item: f.items[k % n], next: k + 1 < f.mins ? f.items[(k + 1) % n] : null, left: 60 - e % 60, span: 60, work: true, total }; }
  if (f.kind === 'tabata') {
    const k = Math.floor(e / (WORK + PAUSE)), u = e % (WORK + PAUSE), work = u < WORK, next = k + 1 < ROUNDS ? f.items[(k + 1) % n] : null;
    return { k, of: ROUNDS, item: f.items[k % n], next, work, left: work ? WORK - u : WORK + PAUSE - u, span: work ? WORK : PAUSE, total };
  }
  return { left: total - e, span: total, work: true, total };
}

export const repsPerRound = f => f.items.reduce((t, i) => t + (i.reps || 0), 0);
// Puntuación comparable entre intentos y su texto
export function scoreText(kind, score, per) {
  if (kind === 'emom') return `${score} ${score === 1 ? 'minuto cumplido' : 'minutos cumplidos'}`;
  if (kind === 'tabata') return `${score} ${score === 1 ? 'rep' : 'reps'}`;
  const r = Math.floor(score / per), x = score % per;
  return `${r} ${r === 1 ? 'ronda' : 'rondas'}${x ? ` + ${x} ${x === 1 ? 'rep' : 'reps'}` : ''}`;
}
export function attempts(id, hist = store.get().history) { return hist.filter(h => h.fmt?.id === id); }
export function best(id, hist) { return attempts(id, hist).reduce((b, h) => !b || h.fmt.score > b.fmt.score ? h : b, null); }
