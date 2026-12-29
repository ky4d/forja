// Glosario (#glosario) y palabras que se pueden tocar en cualquier pantalla: gl('rpe', 'RPE')
// pinta la palabra subrayada y al tocarla se abre su explicación.
import { closeSheet } from '../anim/motion.js';
import { TERMS, TERM } from '../logic/glossary.js';
import { matches } from '../logic/search.js';
import { ICON } from './icons.js';
import { esc, $, $$ } from '../util.js';

export const gl = (id, text = TERM[id].name) => `<button class="gl" type="button" data-gl="${id}" aria-haspopup="dialog">${esc(text)}</button>`;

export function openTerm(id) {
  const t = TERM[id]; if (!t) return;
  let d = $('#gldlg');
  if (!d) { d = document.createElement('dialog'); d.id = 'gldlg'; d.className = 'icx'; document.body.append(d); }
  d.setAttribute('aria-label', t.name);
  d.innerHTML = `<div class="glhead"><h2>${esc(t.name)}</h2><button class="pround" type="button" data-x aria-label="Cerrar">${ICON.x}</button></div>
    <p class="gls">${esc(t.short)}</p>${t.more ? `<p class="muted">${esc(t.more)}</p>` : ''}
    <div class="actions">${t.to ? `<a class="btn primary" href="#${t.to[0]}" data-x>${esc(t.to[1])}</a>` : ''}<a class="btn" href="#glosario" data-x>Todo el glosario</a></div>`;
  $$('[data-x]', d).forEach(b => b.addEventListener('click', () => closeSheet(d)));
  d.onclick = e => { if (e.target === d) closeSheet(d); };
  if (!d.open) d.showModal();
}
// Un solo oyente para toda la app (se adelanta al de la pantalla, para no activar lo que haya debajo)
export function initGloss() {
  document.addEventListener('click', e => { const b = e.target.closest?.('[data-gl]'); if (b) { e.preventDefault(); e.stopPropagation(); openTerm(b.dataset.gl); } }, true);
}

export function render(app, arg) {
  let q = '';
  app.innerHTML = `<section class="wrap pad glpage icx"><header class="phead2"><span class="ctype">${TERMS.length} palabras</span><h1>Glosario</h1></header>
    <p class="lead">Qué significa cada palabra. En el resto de la app, toca las que veas subrayadas con puntos.</p>
    <label class="searchbar">${ICON.search}<input id="glq" type="search" placeholder="RPE, descarga, biserie…" autocomplete="off" aria-label="Buscar una palabra"></label>
    <p class="sr" role="status" id="glst"></p><dl class="card2 gllist" id="gll"></dl></section>`;
  const draw = () => {
    const l = [...TERMS].filter(t => !q.trim() || matches(q, `${t.name} ${t.alias || ''} ${t.short}`)).sort((a, b) => a.name.localeCompare(b.name, 'es', { numeric: true }));
    $('#gll', app).innerHTML = l.map(t => `<div id="gl-${t.id}"><dt>${esc(t.name)}</dt><dd>${esc(t.short)}${t.more ? ` <span class="muted">${esc(t.more)}</span>` : ''}${t.to ? ` <a href="#${t.to[0]}">${esc(t.to[1])}</a>` : ''}</dd></div>`).join('') || '<p class="muted">Esa palabra no está. Prueba con otra parecida.</p>';
    $('#glst', app).textContent = q ? `${l.length} ${l.length === 1 ? 'palabra' : 'palabras'}` : '';
  };
  draw();
  $('#glq', app).oninput = e => { q = e.target.value; draw(); };
  if (arg && TERM[arg]) requestAnimationFrame(() => $('#gl-' + arg, app)?.scrollIntoView({ block: 'center' }));
}
