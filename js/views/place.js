// «¿Dónde entrenas hoy?»: gimnasio o casa, solo para la sesión de hoy (Hoy y Entrenar).
import { setHomeToday } from '../logic/casa.js';
import { EX } from '../data/exercises.js';
import { esc, $$ } from '../util.js';

const list = a => a.join(', ').replace(/, ([^,]*)$/, ' y $1');
function what({ changes, gone }) {
  const n = changes.length, up = changes.filter(c => c.up).length;
  if (!n && !gone.length) return 'Puedes hacerla entera en casa, sin cambiar nada.';
  return [n ? `${n === 1 ? 'Cambia 1 ejercicio' : `Cambian ${n} ejercicios`} por otros que puedes hacer con lo que tienes.` : '', up ? `${up === 1 ? 'Subes de nivel en uno.' : `Subes de nivel en ${up}.`}` : '', gone.length ? `Hoy sin ${list(gone.map(id => esc(EX[id].name.toLowerCase())))}: con lo que tienes no hay con qué cambiarlo.` : ''].filter(Boolean).join(' ');
}
export function placePick({ choice, home }, short = false) {
  if (!choice) return '';
  return `<div class="timepick placepick"><span>¿Dónde entrenas hoy?</span>
    <div role="group" aria-label="Dónde entrenas hoy">${[['0', 'Gimnasio'], ['1', 'En casa']].map(([v, t]) => `<button type="button" data-place="${v}" aria-pressed="${!!home === (v === '1')}" class="${!!home === (v === '1') ? 'on' : ''}">${t}</button>`).join('')}</div>
    ${home && !short ? `<p role="status">${what(home)} <a href="#casa">Mi material</a></p>` : ''}</div>`;
}
export const bindPlacePick = (app, redraw) => $$('[data-place]', app).forEach(b => b.onclick = () => { setHomeToday(b.dataset.place === '1'); redraw(); app.querySelector(`[data-place="${b.dataset.place}"]`)?.focus({ preventScroll: true }); });
