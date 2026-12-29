// Cardio por intervalos: tramos fuertes por tiempo (s) o por distancia (m), con recuperación
// entre ellos y calentamiento y vuelta a la calma opcionales. Se guarda como una sesión de cardio
// con { cardio: { …, int: { key, label, work, laps } } }.
import { store } from './store.js';
import { cardioList, kmText, paceText } from './cardio.js';

const rep = (n, w, r) => Array.from({ length: n }, () => ({ ...w, r }));
// for: tipos de cardio en los que se ofrece (sin for, en todos)
export const PRESETS = [
  { id: 'primer', name: 'Para empezar', desc: 'Un minuto alegre y uno suave. Perfecto si nunca has hecho intervalos.', level: 'Suave', work: rep(6, { s: 60 }, 60), warm: 5, cool: 5 },
  { id: 'minutos', name: 'Minutos fuertes', desc: 'El clásico para mejorar el fondo en media hora.', level: 'Medio', work: rep(8, { s: 60 }, 60), warm: 8, cool: 5 },
  { id: 'treinta', name: '30-30', desc: 'Medio minuto rápido y medio suave: se pasa volando.', level: 'Medio', work: rep(12, { s: 30 }, 30), warm: 8, cool: 5 },
  { id: 'piramide', name: 'Pirámide', desc: 'Subes de 1 a 3 minutos y vuelves a bajar.', level: 'Medio', work: [60, 120, 180, 120, 60].map(s => ({ s, r: 90 })), warm: 8, cool: 5 },
  { id: 'cuatro', name: 'Cuatro por cuatro', desc: 'Cuatro minutos exigentes con tres de recuperación: de lo mejor para la resistencia.', level: 'Duro', work: rep(4, { s: 240 }, 180), warm: 10, cool: 5 },
  { id: 'sprints', name: 'Sprints cortos', desc: 'Veinte segundos muy rápidos y mucha recuperación. Calienta bien antes.', level: 'Duro', work: rep(8, { s: 20 }, 100), warm: 10, cool: 5 },
  { id: 'd400', name: 'Vueltas a la pista', desc: 'Intenta que todas salgan al mismo ritmo.', level: 'Medio', for: ['correr'], work: rep(6, { m: 400 }, 90), warm: 10, cool: 5 },
  { id: 'd1000', name: 'Miles', desc: 'Kilómetros rápidos para preparar un 5K o un 10K.', level: 'Duro', for: ['correr'], work: rep(4, { m: 1000 }, 120), warm: 10, cool: 5 },
  { id: 'd200', name: 'Doscientos rápidos', desc: 'Cortos y con chispa, cuidando la zancada.', level: 'Medio', for: ['correr'], work: rep(8, { m: 200 }, 60), warm: 10, cool: 5 },
  { id: 'r500', name: 'Quinientos de remo', desc: 'La distancia de referencia en el remo.', level: 'Duro', for: ['remo'], work: rep(5, { m: 500 }, 120), warm: 5, cool: 5 },
  { id: 'r250', name: 'Remo corto', desc: 'Tramos rápidos cuidando la técnica.', level: 'Medio', for: ['remo'], work: rep(8, { m: 250 }, 60), warm: 5, cool: 5 },
  { id: 'n50', name: 'Largos rápidos', desc: 'Cincuentas con descanso en el borde.', level: 'Medio', for: ['nadar'], work: rep(8, { m: 50 }, 30), warm: 5, cool: 5 },
  { id: 'b1000', name: 'Kilómetros de bici', desc: 'Un kilómetro fuerte y recuperar pedaleando suave.', level: 'Medio', for: ['bici'], work: rep(6, { m: 1000 }, 90), warm: 8, cool: 5 },
];
const mine = () => (store.get().myIntervals || []).filter(x => x.work?.length);
export const allFor = kind => [...PRESETS.filter(p => !p.for || p.for.includes(kind)), ...mine().filter(p => p.kind === kind)];
export const saveMine = x => store.set({ myIntervals: [...mine().filter(y => y.id !== x.id), x] });
export const removeMine = id => store.set({ myIntervals: mine().filter(x => x.id !== id) });

export const secsText = s => s < 60 || s % 60 && s < 120 ? `${s} s` : s % 60 ? `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')} min` : `${s / 60} min`;
export const metersText = m => m >= 1000 && m % 500 === 0 ? `${(m / 1000).toLocaleString('es-ES')} km` : `${m} m`;
export const workText = w => w.m ? metersText(w.m) : secsText(w.s);
const equal = work => work.every(w => w.s === work[0].s && w.m === work[0].m);
// «6 × 400 m», «1-2-3-2-1 min»
export const label = work => equal(work) ? `${work.length} × ${workText(work[0])}` : work.every(w => w.s && w.s % 60 === 0) ? `${work.map(w => w.s / 60).join('-')} min` : work.map(workText).join(', ');
export const keyOf = work => work.map(w => (w.m ? 'm' + w.m : 's' + w.s)).join('-');
export const recovery = work => { const r = [...new Set(work.slice(0, -1).map(w => w.r))]; return r.length === 1 ? secsText(r[0]) : 'variable'; };

// Tramos de la sesión: { k: 'warm'|'work'|'rest'|'cool', s | m, n }
export function segments(x) {
  const out = [], add = (k, o) => out.push({ k, ...o });
  if (x.warm) add('warm', { s: x.warm * 60 });
  x.work.forEach((w, n) => { add('work', w.m ? { m: w.m, n } : { s: w.s, n }); if (n < x.work.length - 1 && w.r) add('rest', { s: w.r, n }); });
  if (x.cool) add('cool', { s: x.cool * 60 });
  return out;
}
// Segundos aproximados por metro, para calcular cuánto dura (solo orientativo)
const PER_M = { correr: .33, caminar: .65, bici: .12, remo: .25, eliptica: .4, senderismo: .8, patinar: .2, nadar: 1.3 };
export const guess = (seg, kind) => seg.s ?? seg.m * (PER_M[kind] || .33);
export const totalGuess = (x, kind) => segments(x).reduce((t, s) => t + guess(s, kind), 0);

// --- Resultados -------------------------------------------------------------
const mean = l => l.reduce((a, b) => a + b, 0) / l.length;
// Media por tramo, si todos eran de la misma distancia y se hicieron completos
export function avgLap(int) {
  const l = (int?.laps || []).filter(Boolean);
  return int?.m && l.length ? mean(l) : null;
}
export const attempts = (kind, key, hist = store.get().history) => cardioList(hist).filter(h => h.cardio.kind === kind && h.cardio.int?.key === key);
export function bestAvg(kind, key, hist) {
  return attempts(kind, key, hist).filter(h => avgLap(h.cardio.int) && h.cardio.int.laps.length === h.cardio.int.n).sort((a, b) => avgLap(a.cardio.int) - avgLap(b.cardio.int))[0] || null;
}
export const intOf = (x, laps) => ({ key: keyOf(x.work), label: label(x.work), n: x.work.length, laps, ...(equal(x.work) && x.work[0].m ? { m: x.work[0].m } : {}) });
export const lapText = s => `${Math.floor(Math.round(s) / 60)}:${String(Math.round(s) % 60).padStart(2, '0')}`;
export const intText = int => { const a = avgLap(int); return a ? `media de ${lapText(a)} por ${metersText(int.m)}` : `${int.laps.length} de ${int.n} tramos`; };
// Línea de resumen de una sesión de cardio (con o sin intervalos)
export function cardioSub(h) {
  const c = h.cardio;
  if (c.int) return `${intText(c.int)}${c.km ? ` · ${kmText(c.km)}` : ''}`;
  return c.km ? `${kmText(c.km)} · ${paceText(c.kind, h.secs, c.km)}` : 'cardio';
}
