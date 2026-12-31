// Biblioteca de ejercicios con filtros por tipo, músculo, material y búsqueda.
import { EXERCISES } from '../data/exercises.js';
import { TYPES, MUSCLES, EQUIP } from '../data/catalog.js';
import { exerciseCard, mountCanvases, bindOpen } from './ui.js';
import { ICON } from './icons.js';
import { favs, favFirst, isFav } from '../logic/favs.js';
import { canHome, kitSet } from '../logic/kit.js';
import { matches } from '../logic/search.js';
import { esc, $, $$ } from '../util.js';

const TICON = { todos: ICON.grid, fav: ICON.star, fuerza: ICON.dumbbell, cardio: ICON.heart, core: ICON.core, movilidad: ICON.stretch };

const f = { type: 'todos', muscle: '', equip: '', q: '' };

export function render(app, arg) {
  if (arg === 'casa') Object.assign(f, { type: 'todos', muscle: '', equip: 'casa', q: '' });
  app.innerHTML = `<section class="wrap pad">
    <header class="phead2"><span class="ctype">${EXERCISES.length} movimientos, con su figura y su técnica</span><h1>Ejercicios</h1></header>
    <label class="searchbar">${ICON.search}<input id="fq" type="search" placeholder="Buscar: sentadilla, plancha, comba…" autocomplete="off" aria-label="Buscar ejercicio"></label>
    <div class="typetiles scroll" role="group" aria-label="Tipo">
      ${[{ id: 'todos', name: 'Todos' }, { id: 'fav', name: 'Favoritos' }, ...TYPES].map(t => `<button type="button" data-type="${t.id}" class="${f.type === t.id ? 'on' : ''}" ${t.desc ? `title="${esc(t.desc)}"` : ''}><span class="ic">${TICON[t.id] || ICON.grid}</span><strong>${esc(t.name)}</strong><span>${t.id === 'todos' ? EXERCISES.length : t.id === 'fav' ? favs('ex').length : EXERCISES.filter(e => e.type === t.id).length}</span></button>`).join('')}
    </div>
    <div class="frow2">
      <label class="pillsel"><span>Músculo</span><select id="fmuscle"><option value="">Todos</option>${Object.entries(MUSCLES).map(([k, v]) => `<option value="${k}">${esc(v)}</option>`).join('')}</select></label>
      <label class="pillsel"><span>Material</span><select id="fequip"><option value="">Todo</option><option value="casa">Puedo hacerlo en casa</option>${Object.entries(EQUIP).map(([k, v]) => `<option value="${k}">${esc(v)}</option>`).join('')}</select></label>
      <span class="rcount" id="rcount" role="status"></span>
    </div>
    <div class="grid exgrid" id="grid"></div>
  </section>`;
  $('#fmuscle', app).value = f.muscle;
  $('#fequip', app).value = f.equip;
  $('#fq', app).value = f.q;

  const grid = $('#grid', app);
  const draw = () => {
    const have = kitSet(), list = favFirst(EXERCISES, 'ex').filter(e =>
      (f.type === 'todos' || (f.type === 'fav' ? isFav('ex', e.id) : e.type === f.type)) &&
      (!f.muscle || e.primary.includes(f.muscle) || e.secondary.includes(f.muscle)) &&
      (!f.equip || (f.equip === 'casa' ? canHome(e.id, have) : e.equip.includes(f.equip))) &&
      matches(f.q, e.name + ' ' + e.desc));
    $('#rcount', app).textContent = `${list.length} ${list.length === 1 ? 'ejercicio' : 'ejercicios'}`;
    grid.innerHTML = list.length ? list.map(exerciseCard).join('') : `<p class="empty">${f.type === 'fav' && !favs('ex').length ? 'Aún no tienes favoritos. Abre un ejercicio y toca la estrella para tenerlo aquí.' : 'Ningún ejercicio coincide con estos filtros.'}</p>`;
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
  // Si marcas o quitas un favorito desde la ficha, la lista se pone al día
  const onFav = () => { $('[data-type="fav"] > span:last-child', app).textContent = favs('ex').length; draw(); };
  document.addEventListener('forja:fav', onFav);
  return () => document.removeEventListener('forja:fav', onFav);
}
