// «Tu yo de hace un mes»: lo que hiciste en un ejercicio hace unas 4 semanas
// (la sesión entre 21 y 42 días atrás más cercana a los 28 días), serie a serie.
import { store } from './store.js';
import { parseISO, today, esc } from '../util.js';

const nf = n => (Math.round(n * 10) / 10).toLocaleString('es-ES');

export function monthAgo(id, hist = store.get().history, d0 = today()) {
  let best = null;
  for (const h of hist) {
    const days = Math.round((d0 - parseISO(h.date)) / 864e5);
    if (days < 21 || days > 42) continue;
    const sets = (h.log || []).filter(s => s.ex === id && !s.warm && !s.mini);
    if (!sets.length) continue;
    if (!best || Math.abs(days - 28) < Math.abs(best.days - 28)) best = { date: h.date, days, sets };
  }
  return best;
}

// La serie n (1, 2…) de aquel día; si ese día hiciste menos, la última
export const ghostSet = (g, n) => g && (g.sets[n - 1] || g.sets.at(-1));

export const setText = s => s.secs ? `${s.secs} s` : `${s.reps} reps${s.kg ? ` × ${nf(s.kg)} kg` : ''}`;

// ¿La serie de ahora (reps, kg, secs) supera a la de entonces?
export function beats(now, then) {
  if (!then || !now) return false;
  if (then.secs) return (now.secs || 0) > then.secs;
  const kg = now.kg || 0, tk = then.kg || 0;
  return kg > tk || (kg === tk && (now.reps || 0) > (then.reps || 0));
}

export function ghostHTML(id, n, now = null, g = monthAgo(id)) {
  const s = ghostSet(g, n);
  if (!s) return '';
  const when = parseISO(g.date).toLocaleDateString('es-ES', { day: 'numeric', month: 'short' });
  const won = beats(now, s);
  return `<p class="ghost${won ? ' won' : ''}"><span class="ghicon" aria-hidden="true">↺</span><span><b>Hace ${Math.round(g.days / 7)} semanas</b> (${esc(when)}), serie ${Math.min(n, g.sets.length)}: ${esc(setText(s))}${won ? ' · <strong>¡Lo estás superando!</strong>' : ''}</span></p>`;
}
