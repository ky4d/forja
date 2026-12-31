// «En casa»: entreno rápido, la sesión de hoy adaptada y el material que tienes.
import { EX } from '../data/exercises.js';
import { GEAR, GEAR_NAME, LOADS, kit, toggleGear, setLoad, casa, configured } from '../logic/kit.js';
import { QUICK, quickSession } from '../logic/casa.js';
import { todaySession } from '../logic/short.js';
import { buildSteps, totalSecs, plannedFor } from '../logic/workout.js';
import { placePick, bindPlacePick } from './place.js';
import { linkRow } from './fold.js';
import { startWorkout } from './player.js';
import { canHome, kitSet } from '../logic/kit.js';
import { esc, $, $$, today, fmtMin } from '../util.js';

const st = { mins: 20, quiet: false, seed: null };

export function render(app) {
  st.seed ??= today().getDate();
  const p = plannedFor(today()), ts = p.session ? todaySession(p) : null;
  app.innerHTML = `<section class="wrap pad casapage">
    <header class="phead2"><span class="ctype">Entrena con lo que tengas a mano</span><h1>En casa</h1></header>
    <section aria-labelledby="c-rap"><h2 id="c-rap">Entreno rápido</h2>
      <div class="chips" role="group" aria-label="Duración">${Object.keys(QUICK).map(m => `<button type="button" data-q="${m}">${m} min</button>`).join('')}</div>
      <label class="lrow csw"><span class="tx"><strong>Sin saltos</strong><span>Para no molestar a quien vive debajo</span></span><input type="checkbox" role="switch" id="cquiet"></label>
      <p class="clist" id="clist" role="status"></p>
      <div class="cact"><button class="btn primary" type="button" id="cgo">Empezar</button><button class="btn" type="button" id="cotra">Otra combinación</button></div>
    </section>
    ${ts?.choice ? `<section aria-labelledby="c-hoy"><h2 id="c-hoy">Tu sesión de hoy</h2><p class="muted">${esc(p.session.name)}. Elige casa y solo cambia hoy: el resto de tu plan sigue igual.</p>${placePick(ts)}</section>` : ''}
    <section aria-labelledby="c-tit" id="c-mat"><h2 id="c-tit">Mi material</h2>
      <p class="muted">${configured() ? 'Toca lo que tienes. Se guarda solo.' : 'Hemos marcado lo que hay en casi todas las casas. Toca para poner o quitar.'}</p>
      ${GEAR.map(([t, ids]) => `<h3>${t}</h3><div class="chips gear" role="group" aria-label="${t}">${ids.map(id => `<button type="button" data-g="${id}">${GEAR_NAME[id]}</button>`).join('')}</div>`).join('')}
      <div id="cload"></div>
      <p class="muted" id="ccount" role="status"></p>
    </section>
    <div class="folds">${linkRow('ejercicios=casa', { icon: '', title: 'Ejercicios que puedes hacer', sub: 'Con su figura, su técnica y sus niveles' })}</div>
  </section>`;

  let s;
  const quick = () => {
    s = quickSession(st.mins, st.quiet, st.seed);
    $$('[data-q]', app).forEach(b => { const on = +b.dataset.q === st.mins; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); });
    const d = s.blocks.find(b => b.circuit).def;
    $('#clist', app).innerHTML = `<b>${fmtMin(totalSecs(buildSteps(s)))}, ${d.rounds} vueltas.</b> ${d.items.map(id => esc(EX[id].name)).join(', ')}.`;
  };
  const gear = () => {
    const k = kit();
    $$('[data-g]', app).forEach(b => { const on = k.includes(b.dataset.g); b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); });
    const n = Object.keys(EX).filter(id => canHome(id, kitSet()) && EX[id].type !== 'movilidad').length;
    $('#ccount', app).textContent = `Con esto puedes hacer ${n} ejercicios, además de los estiramientos.`;
  };
  const loads = () => {
    const w = kit().filter(id => LOADS[id]);
    $('#cload', app).innerHTML = w.length ? `<h3>Cuánto pesa</h3>${w.map(id => `<label class="cload"><span class="tx"><strong>${GEAR_NAME[id]}</strong><span>${LOADS[id]}</span></span><span class="cnum"><input type="number" inputmode="decimal" min="0" max="200" step="0.5" data-kg="${id}" value="${casa().kg?.[id] ?? ''}" placeholder="–" aria-label="Kilos: ${GEAR_NAME[id]}"> kg</span></label>`).join('')}` : '';
    $$('[data-kg]', app).forEach(i => i.oninput = () => { const v = +i.value.replace(',', '.'); setLoad(i.dataset.kg, v > 0 && v <= 200 ? v : 0); quick(); });
  };
  $('#cquiet', app).checked = st.quiet;
  $('#cquiet', app).onchange = e => { st.quiet = e.target.checked; quick(); };
  $$('[data-q]', app).forEach(b => b.onclick = () => { st.mins = +b.dataset.q; quick(); });
  $('#cotra', app).onclick = () => { st.seed++; quick(); };
  $('#cgo', app).onclick = () => startWorkout(s);
  const redraw = () => { const y = scrollY; render(app); scrollTo(0, y); };
  $$('[data-g]', app).forEach(b => b.onclick = () => {
    const id = b.dataset.g; toggleGear(id);
    if (ts?.home) { redraw(); app.querySelector(`[data-g="${id}"]`).focus({ preventScroll: true }); return; } // la sesión de hoy también cambia
    gear(); if (LOADS[id]) loads(); quick();
  });
  bindPlacePick(app, redraw);
  quick(); gear(); loads();
}
