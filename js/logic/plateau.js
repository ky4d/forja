// Detector de estancamiento: ejercicios que llevan 3 sesiones o más sin mejorar
// su mejor marca, a lo largo de al menos 2 semanas. Propone qué hacer y recuerda
// lo que elegiste (store.plateau = { ejercicio: { action, date, n, kg? } }).
import { EX } from '../data/exercises.js';
import { store } from './store.js';
import { exerciseSeries, loggedExercises, metricOf, isWeighted, lastKg } from './stats.js';
import { comeback } from './pause.js';
import { iso, parseISO, today } from '../util.js';

const days = (a, b) => Math.round((b - a) / 864e5);
const nf = n => (+n).toLocaleString('es-ES', { maximumFractionDigits: 1 });
const sessionsWith = (hist, id) => hist.filter(h => (h.log || []).some(s => s.ex === id && !s.warm)).length;
const stepOf = id => EX[id].equip.some(e => e === 'barra' || e === 'polea' || e === 'maquina') ? 2.5 : EX[id].equip.includes('kettlebell') ? 4 : EX[id].equip.includes('garrafas') ? 1 : 2;

export function plateaus(hist, acts = store.get().plateau || {}, now = today()) {
  const out = [];
  if (comeback(now)) return out; // recién vuelto de una pausa es normal estar por debajo de tu marca
  for (const id of loggedExercises(hist)) {
    if (['movilidad', 'cardio'].includes(EX[id].type)) continue; // calentar, estirar o hacer intervalos no se mide por marcas
    const ser = exerciseSeries(hist, id);
    if (ser.length < 4) continue;
    let best = -Infinity, bi = -1;
    ser.forEach((s, i) => { if (bi < 0 || s.y > best * 1.005) { best = Math.max(best, s.y); bi = i; } });
    const since = ser.slice(bi + 1), last = ser.at(-1);
    if (since.length < 3) continue;
    if (metricOf(id).key === 'secs' && since.every(s => s.y === best)) continue; // siempre los segundos que marca la sesión
    const span = days(parseISO(ser[bi].date), parseISO(last.date));
    if (span < 14 || days(parseISO(last.date), now) > 21) continue;
    // Ya elegiste qué hacer: no se vuelve a avisar hasta 3 sesiones después
    const a = acts[id];
    if (a && sessionsWith(hist, id) - (a.n || 0) < 3) continue;
    out.push({ id, n: since.length, best, bestDate: ser[bi].date, last: last.y, metric: metricOf(id), weeks: Math.max(2, Math.round(span / 7)), weighted: isWeighted(id) });
  }
  return out.sort((a, b) => b.n - a.n);
}

// Peso rebajado tras elegir «Bajar un 10 %»: vale hasta que vuelvas a hacer el ejercicio
export function overrideKg(hist, id, acts = store.get().plateau || {}) {
  const a = acts[id];
  return a?.kg && sessionsWith(hist, id) === a.n ? a.kg : null;
}

export const ACTIONS = {
  bajar: { name: 'Bajar un 10 % y volver a subir', only: 'weighted' },
  rango: { name: 'Cambiar el rango de repeticiones' },
  descarga: { name: 'Hacer una semana de descarga' },
  ok: { name: 'Ahora no' },
};

// Guarda la elección y devuelve el consejo que hay que mostrar
export function choosePlateau(id, action) {
  const st = store.get(), hist = st.history, ex = EX[id];
  const rec = { action, date: iso(today()), n: sessionsWith(hist, id) };
  let msg;
  if (action === 'bajar') {
    const top = lastKg(hist, id) || 0, stp = stepOf(id);
    rec.kg = Math.max(stp, Math.round(top * .9 / stp) * stp);
    msg = `La próxima vez en ${ex.name} te propondremos ${nf(rec.kg)} kg (un 10 % menos). Completa todas las repeticiones y ve subiendo: en unas semanas superarás tu marca.`;
  } else if (action === 'rango') {
    msg = isWeighted(id)
      ? `Durante 3–4 semanas cambia el estímulo en ${ex.name}: si sueles hacer 8–12 repeticiones, haz 5–6 con más peso (o al revés, 12–15 con menos). Luego vuelve a tu rango habitual.`
      : `Durante 3–4 semanas haz ${ex.name} más lento (3 s al bajar y 1 s de pausa) o prueba una variante más difícil. Luego vuelve a la versión normal.`;
  } else if (action === 'descarga') {
    msg = 'Esta semana haz la mitad de series y, con peso, más o menos un 60 % de lo habitual. Descansa y duerme bien: la semana siguiente sueles rendir más.';
  } else msg = 'De acuerdo. No te lo volveré a decir hasta dentro de 3 sesiones de este ejercicio.';
  store.set({ plateau: { ...(st.plateau || {}), [id]: rec } });
  return msg;
}

export const plateauText = p => `${p.n} sesiones sin superar tu mejor marca (${nf(p.best)} ${p.metric.unit}${p.metric.key === 'rm' ? ' de 1RM estimado' : ''}) en ${p.weeks} semanas`;
