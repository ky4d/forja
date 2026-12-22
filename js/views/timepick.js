// «¿Cuánto tiempo tienes?»: botones para recortar la sesión de hoy (Inicio y Entrenar).
import { setTodayMins } from '../logic/short.js';
import { esc, $$ } from '../util.js';

export function timePick({ opts, mins, fit }) {
  if (!opts.length) return '';
  return `<div class="timepick"><span>¿Cuánto tiempo tienes?</span>
    <div role="group" aria-label="Tiempo disponible hoy">${opts.map(m => `<button type="button" data-mins="${m}" aria-pressed="${m === mins}" class="${m === mins ? 'on' : ''}">${m} min</button>`).join('')}<button type="button" data-mins="0" aria-pressed="${!mins}" class="${mins ? '' : 'on'}">Completa</button></div>
    ${fit ? `<p role="status">${fit.cuts.length ? `Recortada: ${esc(fit.cuts.join(', '))}.` : ''}${fit.fits ? '' : ' Es lo más corta que puede quedar.'}</p>` : ''}</div>`;
}
export const bindTimePick = (app, redraw) => $$('[data-mins]', app).forEach(b => b.onclick = () => { setTodayMins(+b.dataset.mins || null); redraw(); app.querySelector(`[data-mins="${b.dataset.mins}"]`)?.focus({ preventScroll: true }); });
