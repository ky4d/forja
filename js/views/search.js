// Buscador general (#buscar): una sola caja para ejercicios, sesiones y planes, entrenos hechos y
// apartados de la app. Sin nada escrito, enseña las últimas búsquedas y todos los apartados.
import { EX } from '../data/exercises.js';
import { SECTIONS, buildIndex, search, reason, parts, recent, remember, forget } from '../logic/search.js';
import { historyIcon } from './history.js';
import { showWeek, showMonth } from './plans.js';
import { showKind } from './formats.js';
import { openExercise, mountCanvases } from './ui.js';
import { openTerm } from './gloss.js';
import { jump } from '../nav.js';
import { ICON } from './icons.js';
import { esc, $, $$, fmtMin, parseISO } from '../util.js';

const GROUPS = { sec: 'Apartados', ex: 'Ejercicios', ses: 'Sesiones y planes', past: 'Entrenos hechos', term: 'Glosario' };
const FEW = 4, PAGE = 40;
let q = '', only = '', shown = PAGE, y = 0;
// Abrir desde la lupa empieza una búsqueda nueva; volver atrás desde un resultado conserva la anterior
export const fresh = () => { q = ''; only = ''; shown = PAGE; y = 0; };

const row = (attr, icon, name, sub) => `<button class="irow2" type="button" ${attr}>${icon}<span class="tx"><strong>${name}</strong><span>${esc(sub)}</span></span><span class="chev" aria-hidden="true">›</span></button>`;
const ic = i => `<span class="ic">${i}</span>`;

export function render(app) {
  const index = buildIndex();
  let res = null;
  app.innerHTML = `<section class="wrap pad searchpage">
    <h1 class="sr">Buscar</h1>
    <form class="searchbar" role="search" action="#">${ICON.search}<input id="gq" type="search" enterkeyhint="search" placeholder="Ejercicios, entrenos, ajustes…" autocomplete="off" autocapitalize="off" spellcheck="false" aria-label="Buscar en toda la app"><button class="sclear" type="button" id="gclear" aria-label="Borrar lo escrito" hidden>${ICON.x}</button></form>
    <p class="sr" role="status" id="gstat"></p>
    <div id="gout"></div></section>`;
  const input = $('#gq', app), out = $('#gout', app);
  input.value = q;

  const hl = name => parts(name, res.fuzzy ? [] : res.toks).map(([t, on]) => on ? `<mark>${esc(t)}</mark>` : esc(t)).join('');
  const item = (g, it, n) => {
    const at = `data-g="${g}" data-n="${n}"`, why = reason(it, res.toks);
    if (it.kind === 'ex') return row(at, `<canvas class="sthumb" data-ex="${it.id}" aria-hidden="true"></canvas>`, hl(it.name), why || it.sub);
    if (it.kind === 'ses') return row(at, ic(ICON[it.icon]), hl(it.name), `${it.what} · ${why || it.meta}`);
    if (it.kind === 'term') return row(at, ic(ICON.bulb), hl(it.name), it.sub);
    if (it.kind === 'past') return row(at, ic(historyIcon(it.h)), hl(it.name), `${parseISO(it.h.date).toLocaleDateString('es-ES', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' })} · ${why || fmtMin(it.h.secs || 0)}`);
    return row(at, ic(ICON[it.icon]), hl(it.name), it.sub);
  };

  function idle() {
    const last = recent();
    out.innerHTML = `${last.length ? `<div class="shead"><h2>Búsquedas recientes</h2><button class="link small" type="button" id="gforget">Borrar</button></div>
      <div class="chips srecent">${last.map((s, i) => `<button type="button" data-r="${i}">${esc(s)}</button>`).join('')}</div>` : ''}
      ${SECTIONS.map(([name], g) => `<h2>${esc(name)}</h2><div class="card2 ilist">${index.sec.filter(s => s.group === SECTIONS[g][0]).map(s => row(`data-sec="${index.sec.indexOf(s)}"`, ic(ICON[s.icon]), esc(s.name), s.sub)).join('')}</div>`).join('')}`;
    $('#gstat', app).textContent = '';
    $('#gforget', app)?.addEventListener('click', () => { forget(); draw(); });
    $$('[data-r]', out).forEach(b => b.onclick = () => { q = input.value = last[+b.dataset.r]; only = ''; shown = PAGE; draw(); scrollTo(0, 0); });
    $$('[data-sec]', out).forEach(b => b.onclick = () => open(index.sec[+b.dataset.sec]));
  }

  function draw() {
    res = search(index, q);
    $('#gclear', app).hidden = !input.value;
    if (!res) return idle();
    if (only && !res.groups.some(g => g.id === only)) only = '';
    const gs = only ? res.groups.filter(g => g.id === only) : res.groups;
    $('#gstat', app).textContent = res.total ? `${res.total} ${res.total === 1 ? 'resultado' : 'resultados'}` : 'Sin resultados';
    out.innerHTML = !res.total
      ? `<div class="snone"><p><strong>No hay nada con «${esc(q.trim())}»</strong></p><p class="muted">Prueba con un músculo («espalda»), un material («mancuernas»), un día («martes») o lo que quieres hacer («copia de seguridad»).</p></div>`
      : `${res.groups.length > 1 ? `<div class="chips scroll sfilter" role="group" aria-label="Qué mostrar">${[['', 'Todo', res.total], ...res.groups.map(g => [g.id, GROUPS[g.id], g.hits.length])].map(([id, n, c]) => `<button type="button" data-only="${id}" class="${only === id ? 'on' : ''}" aria-pressed="${only === id}">${n} <small>${c}</small></button>`).join('')}</div>` : ''}
      ${res.fuzzy ? `<p class="muted sfuzzy">Nada coincide exactamente con «${esc(q.trim())}». Quizá buscabas:</p>` : ''}
      ${gs.map(g => { const max = only || gs.length === 1 ? shown : FEW, n = g.hits.length;
        // Si solo queda uno por enseñar, se enseña: el botón ocuparía lo mismo
        const cut = n - max === 1 ? n : max;
        return `<section><h2>${GROUPS[g.id]}</h2><div class="card2 ilist">${g.hits.slice(0, cut).map((it, i) => item(g.id, it, i)).join('')}</div>
        ${n > cut ? `<button class="btn wide smore" type="button" data-more="${g.id}">${only || gs.length === 1 ? 'Ver más' : `Ver los ${n}`}</button>` : ''}</section>`; }).join('')}`;
    mountCanvases(out, { autoplay: false });
    $$('[data-only]', out).forEach(b => b.onclick = () => { only = b.dataset.only; shown = PAGE; draw(); $(`[data-only="${only}"]`, out)?.focus({ preventScroll: true }); });
    $$('[data-more]', out).forEach(b => b.onclick = () => { if (only || gs.length === 1) { shown += PAGE; const at = scrollY; draw(); scrollTo(0, at); } else { only = b.dataset.more; shown = PAGE; draw(); scrollTo(0, 0); } });
    $$('[data-g]', out).forEach(b => b.onclick = () => open(res.groups.find(g => g.id === b.dataset.g).hits[+b.dataset.n]));
  }

  function open(it) {
    remember(q); y = scrollY;
    if (it.kind === 'ex') return openExercise(EX[it.id]);
    if (it.kind === 'term') return openTerm(it.id);
    if (it.kind === 'past') return jump(`historial=${it.i}`);
    if (it.week) showWeek(it.week);
    if (it.month) showMonth(it.month);
    if (it.route === 'formatos') showKind('todos');
    jump(it.route, it.at);
  }

  input.oninput = () => { q = input.value; shown = PAGE; y = 0; draw(); scrollTo(0, 0); };
  $('form', app).onsubmit = e => { e.preventDefault(); remember(q); input.blur(); };
  $('#gclear', app).onclick = () => { fresh(); input.value = ''; draw(); input.focus(); };
  draw();
  if (y) { const to = y; y = 0; requestAnimationFrame(() => scrollTo(0, to)); }
}
