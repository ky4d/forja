// Sesiones diarias y circuitos.
import { ICON } from './icons.js';
import { SESSIONS, CIRCUITS, CIRC, SESS } from '../data/routines.js';
import { EX } from '../data/exercises.js';
import { LEVELS } from '../data/catalog.js';
import { buildSteps, totalSecs, circuitSession, exercisesOf, groupItems, groupName } from '../logic/workout.js';
import { startWorkout } from './player.js';
import { editSession, editCircuit } from './builder.js';
import { bindOpen, mountCanvases, prescription, levelDots } from './ui.js';
import { esc, fmtMin } from '../util.js';
import { swapOf, swapItem } from '../logic/swap.js';
import { favFirst } from '../logic/favs.js';
import { favButton, bindFavs } from './fav.js';

const exLink = (id, from) => `<button class="link" data-open="${id}">${esc(EX[id].name)}</button>${from && from !== id ? ` <small class="swapped" title="Lo cambiaste por este">en lugar de ${esc(EX[from].name)}</small>` : ''}`;

export function blockHTML(b) {
  if (b.circuit) {
    const c = b.def || CIRC[b.circuit];
    if (!c) return `<div class="blk"><h4>${esc(b.name)}</h4><p class="muted">Este circuito ya no existe.</p></div>`;
    return `<div class="blk"><h4>${esc(b.name)} · ${esc(c.name)}</h4><p class="muted">${c.rounds} vueltas · ${c.work} s trabajo / ${c.rest} s pausa</p>
      <ul class="items">${c.items.map(id => `<li>${exLink(swapOf(id), id)}<span>${c.work} s</span></li>`).join('')}</ul></div>`;
  }
  return `<div class="blk"><h4>${esc(b.name)}</h4><ul class="items">${groupItems(b.items).map(g => {
    const lis = g.map(it0 => { const it = swapItem(it0, swapOf(it0.ex)); return `<li>${exLink(it.ex, it0.ex)}<span>${prescription(it)}</span></li>`; }).join('');
    return g.length > 1 ? `<li class="ssgroup"><span class="sslabel">${groupName(g.length)}: alterna sin descanso</span><ul class="items">${lis}</ul></li>` : lis;
  }).join('')}</ul></div>`;
}

export function renderSessions(app) {
  app.innerHTML = `<section class="wrap pad">
    <header class="listhead"><h1>Sesiones diarias</h1><a class="btn small" href="#crear">${ICON.plus}Crear</a></header>
    <p class="lead">Cada sesión es un entrenamiento de un día: calentamiento, bloque principal y vuelta a la calma. Pulsa un ejercicio para ver cómo se hace.</p>
    <div class="cards2">${favFirst(SESSIONS, 'ses').map(s => {
      const secs = totalSecs(buildSteps(s));
      const thumbs = exercisesOf(s).filter(id => EX[id].type !== 'movilidad').slice(0, 4);
      return `<article class="panel">
        <div class="thumbs">${thumbs.map(id => `<canvas data-ex="${id}" aria-hidden="true"></canvas>`).join('')}</div>
        <span class="ctype">${esc(s.focus)}</span>
        <div class="favrow"><h3>${esc(s.name)}</h3>${favButton('ses', s.id, s.name)}</div>
        <p class="muted">${levelDots(s.level)} ${LEVELS[s.level]} · ${fmtMin(secs)}</p>
        <p>${esc(s.desc)}</p>
        ${s.blocks.map(blockHTML).join('')}
        <div class="pacts"><button class="btn primary" data-start="${s.id}">Empezar sesión</button>
          ${s.custom ? `<button class="btn" data-edit="${s.id}">Editar</button>` : ''}<button class="btn" data-copy="${s.id}">${s.custom ? 'Duplicar' : 'Copiar y editar'}</button></div>
      </article>`;
    }).join('')}</div>
  </section>`;
  app.querySelectorAll('[data-start]').forEach(b => b.onclick = () => startWorkout(SESSIONS.find(s => s.id === b.dataset.start)));
  app.querySelectorAll('[data-edit]').forEach(b => b.onclick = () => editSession(SESS[b.dataset.edit]));
  app.querySelectorAll('[data-copy]').forEach(b => b.onclick = () => editSession(SESS[b.dataset.copy], true));
  bindOpen(app); bindFavs(app);
  mountCanvases(app, { autoplay: false });
}

export function renderCircuits(app) {
  app.innerHTML = `<section class="wrap pad">
    <header class="listhead"><h1>Circuitos</h1><a class="btn small" href="#crear">${ICON.plus}Crear</a></header>
    <p class="lead">Encadenas los ejercicios por tiempo, uno tras otro, y repites la vuelta. La barra muestra una vuelta: <span class="key w">trabajo</span> <span class="key r">pausa</span>.</p>
    <div class="cards2">${favFirst(CIRCUITS, 'circ').map(c => {
      const secs = totalSecs(buildSteps(circuitSession(c)));
      const roundLen = c.items.length * c.work + (c.items.length - 1) * c.rest;
      const bar = c.items.map((id, i) => `<i class="w" style="flex:${c.work}" title="${esc(EX[id].name)}"></i>${i < c.items.length - 1 ? `<i class="r" style="flex:${c.rest}"></i>` : ''}`).join('');
      return `<article class="panel">
        <span class="ctype">${levelDots(c.level)} ${LEVELS[c.level]}</span>
        <div class="favrow"><h3>${esc(c.name)}</h3>${favButton('circ', c.id, c.name)}</div>
        <div class="kpis small"><div><b>${c.work}/${c.rest}</b><span>s trabajo / pausa</span></div><div><b>${c.rounds}</b><span>vueltas</span></div><div><b>${fmtMin(secs)}</b><span>en total</span></div></div>
        <p>${esc(c.desc)}</p>
        <div class="tl" aria-label="Una vuelta dura ${Math.round(roundLen / 60 * 10) / 10} minutos">${bar}</div>
        <ol class="citems">${c.items.map(id => `<li><canvas data-ex="${id}" aria-hidden="true"></canvas>${exLink(id)}</li>`).join('')}</ol>
        <div class="pacts"><button class="btn primary" data-start="${c.id}">Empezar circuito</button>
          ${c.custom ? `<button class="btn" data-edit="${c.id}">Editar</button>` : ''}<button class="btn" data-copy="${c.id}">${c.custom ? 'Duplicar' : 'Copiar y editar'}</button></div>
      </article>`;
    }).join('')}</div>
  </section>`;
  app.querySelectorAll('[data-start]').forEach(b => b.onclick = () => startWorkout(circuitSession(CIRC[b.dataset.start])));
  app.querySelectorAll('[data-edit]').forEach(b => b.onclick = () => editCircuit(CIRC[b.dataset.edit]));
  app.querySelectorAll('[data-copy]').forEach(b => b.onclick = () => editCircuit(CIRC[b.dataset.copy], true));
  bindOpen(app); bindFavs(app);
  mountCanvases(app, { autoplay: false });
}
