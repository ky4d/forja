// Biblioteca de ejercicios con filtros por tipo, músculo, material y búsqueda.
import { EXERCISES } from '../data/exercises.js';
import { TYPES, MUSCLES, EQUIP } from '../data/catalog.js';
import { exerciseCard, mountCanvases, bindOpen } from './ui.js';
import { esc, $, $$ } from '../util.js';

const f = { type: 'todos', muscle: '', equip: '', q: '' };

export function render(app) {
  app.innerHTML = `<section class="wrap pad">
    <h1>Ejercicios</h1>
    <p class="lead">${EXERCISES.length} ejercicios con su animación y su técnica paso a paso. Pulsa uno para verlo en grande.</p>
    <div class="types">${TYPES.map(t => `<div class="tcard t-${t.id}"><strong>${esc(t.name)}</strong><span>${esc(t.desc)}</span><em>${EXERCISES.filter(e => e.type === t.id).length} ejercicios</em></div>`).join('')}</div>
    <div class="filters">
      <div class="chips scroll" role="group" aria-label="Tipo">
        ${[{ id: 'todos', name: 'Todos' }, ...TYPES].map(t => `<button data-type="${t.id}" class="${f.type === t.id ? 'on' : ''}">${esc(t.name)}</button>`).join('')}
      </div>
      <div class="frow">
        <label>Músculo<select id="fmuscle"><option value="">Todos</option>${Object.entries(MUSCLES).map(([k, v]) => `<option value="${k}">${esc(v)}</option>`).join('')}</select></label>
        <label>Material<select id="fequip"><option value="">Todo</option>${Object.entries(EQUIP).map(([k, v]) => `<option value="${k}">${esc(v)}</option>`).join('')}</select></label>
        <label class="grow">Buscar<input id="fq" type="search" placeholder="Sentadilla, plancha…" autocomplete="off"></label>
      </div>
    </div>
    <div class="grid" id="grid"></div>
  </section>`;
  $('#fmuscle', app).value = f.muscle;
  $('#fequip', app).value = f.equip;
  $('#fq', app).value = f.q;

  const grid = $('#grid', app);
  const draw = () => {
    const q = f.q.trim().toLowerCase();
    const list = EXERCISES.filter(e =>
      (f.type === 'todos' || e.type === f.type) &&
      (!f.muscle || e.primary.includes(f.muscle) || e.secondary.includes(f.muscle)) &&
      (!f.equip || e.equip.includes(f.equip)) &&
      (!q || (e.name + ' ' + e.desc).toLowerCase().includes(q)));
    grid.innerHTML = list.length ? list.map(exerciseCard).join('') : '<p class="empty">Ningún ejercicio coincide con estos filtros.</p>';
    mountCanvases(grid);
  };
  $$('[data-type]', app).forEach(b => b.onclick = () => {
    f.type = b.dataset.type;
    $$('[data-type]', app).forEach(x => x.classList.toggle('on', x === b));
    draw();
  });
  $('#fmuscle', app).onchange = e => { f.muscle = e.target.value; draw(); };
  $('#fequip', app).onchange = e => { f.equip = e.target.value; draw(); };
  $('#fq', app).oninput = e => { f.q = e.target.value; draw(); };
  bindOpen(grid);
  draw();
}
