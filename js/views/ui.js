// Piezas de interfaz compartidas: tarjetas, chips, lienzos animados y ficha de ejercicio.
import { EX } from '../data/exercises.js';
import { MUSCLES, EQUIP, LEVELS, TYPES } from '../data/catalog.js';
import { AnimationView, reducedMotion } from '../anim/view.js';
import { esc, $, $$ } from '../util.js';
import { startWorkout } from './player.js';
import { exerciseSession } from '../logic/workout.js';
import { alternatives, equipText } from '../logic/swap.js';
import { noteWidget } from './note.js';
import { hurts, ZONES } from '../logic/pain.js';

export const typeName = id => TYPES.find(t => t.id === id)?.name ?? id;
export const levelDots = n => `<span class="lvl" title="${LEVELS[n]}" aria-label="Nivel ${LEVELS[n]}">${[0, 1, 2].map(i => `<i class="${i <= n ? 'on' : ''}"></i>`).join('')}</span>`;
export const muscleList = ids => ids.map(m => MUSCLES[m]).join(', ');
export const prescription = it => it.reps ? `${it.sets} × ${it.reps}` : `${it.sets} × ${it.secs} s`;

// Monta un AnimationView en cada <canvas data-ex="id"> dentro de root
export function mountCanvases(root, opts = {}) {
  return $$('canvas[data-ex]', root).map(c => new AnimationView(c, EX[c.dataset.ex], { at: +(c.dataset.at ?? .35), ...opts }));
}

export function exerciseCard(ex) {
  return `<button class="card ex" data-open="${ex.id}">
    <canvas data-ex="${ex.id}" aria-hidden="true"></canvas>
    <span class="cbody">
      <span class="ctype">${esc(typeName(ex.type))}</span>
      <strong>${esc(ex.name)}</strong>
      <span class="cmeta">${esc(muscleList(ex.primary))}</span>
      <span class="crow">${levelDots(ex.level)}<span>${esc(ex.equip.map(e => EQUIP[e]).join(' · '))}</span></span>
    </span>
  </button>`;
}

// Abre la ficha al pulsar cualquier [data-open] dentro de root
export function bindOpen(root) {
  if (root.__open) return;
  root.__open = true;
  root.addEventListener('click', e => {
    const b = e.target.closest('[data-open]');
    if (b && root.contains(b)) { e.preventDefault(); openExercise(EX[b.dataset.open]); }
  });
}

const SPEEDS = [.25, .5, 1];
const speedName = s => s === 1 ? 'Normal' : s === .5 ? 'Lenta' : 'Muy lenta';

function altHTML(ex) {
  const alts = alternatives(ex.id, 5);
  return alts.length ? `<h3>Alternativas</h3><p class="small muted">Si no tienes el material o está ocupado. Puedes cambiarlo durante el entrenamiento.</p>
    <ul class="alts">${alts.map(a => `<li><button class="link" data-alt="${a.ex.id}">${esc(a.ex.name)}</button> <small>${esc(a.why)} · ${esc(equipText(a.ex))}</small></li>`).join('')}</ul>` : '';
}

export function openExercise(ex) {
  const dlg = $('#dlg');
  const d = ex.def;
  dlg.innerHTML = `
    <div class="dhead">
      <div><span class="ctype">${esc(typeName(ex.type))}</span><h2>${esc(ex.name)}</h2></div>
      <button class="icon" id="dclose" aria-label="Cerrar">✕</button>
    </div>
    <div class="dgrid">
      <div class="dstage">
        <div class="stage"><canvas id="dcanvas" aria-label="Animación de ${esc(ex.name)}"></canvas>
          <p class="phase" id="dphase" aria-live="polite"></p></div>
        <div class="dctrl">
          <button class="btn" id="dplay"></button>
          <div class="seg" role="group" aria-label="Velocidad">${SPEEDS.map(s => `<button data-speed="${s}" class="${s === 1 ? 'on' : ''}" aria-pressed="${s === 1}" title="${speedName(s)}">${s.toLocaleString('es-ES')}×</button>`).join('')}</div>
          <span class="reps" id="dreps">0 reps</span>
        </div>
        <div class="dseek">
          <button class="icon sm" id="dprevph" type="button" aria-label="Fase anterior">‹</button>
          <input type="range" id="dseek" min="0" max="1000" value="0" aria-label="Momento del movimiento">
          <button class="icon sm" id="dnextph" type="button" aria-label="Fase siguiente">›</button>
        </div>
        <p class="small muted dseekhelp">Pausa y arrastra para ver cada momento del movimiento, o salta de fase en fase.</p>
      </div>
      <div class="dinfo">
        <p class="lead">${esc(ex.desc)}</p>
        ${hurts(ex.id) ? `<p class="sugg down">Marcaste molestia en ${esc(ZONES[hurts(ex.id)].de)} y este ejercicio la carga: en tus sesiones se cambia por una alternativa.</p>` : ''}
        <dl class="facts">
          <div><dt>Músculos principales</dt><dd>${esc(muscleList(ex.primary))}</dd></div>
          ${ex.secondary.length ? `<div><dt>Secundarios</dt><dd>${esc(muscleList(ex.secondary))}</dd></div>` : ''}
          <div><dt>Material</dt><dd>${esc(ex.equip.map(e => EQUIP[e]).join(', '))}</dd></div>
          <div><dt>Nivel</dt><dd>${levelDots(ex.level)} ${esc(LEVELS[ex.level])}</dd></div>
          <div><dt>Recomendado</dt><dd>${prescription(d)} · descanso ${d.rest} s</dd></div>
        </dl>
        <div id="dnote" class="notebox"></div>
        <h3>Cómo se hace</h3>
        <ol class="steps">${ex.steps.map(s => `<li>${esc(s)}</li>`).join('')}</ol>
        <h3>Consejos</h3>
        <ul class="tips">${ex.tips.map(s => `<li>${esc(s)}</li>`).join('')}</ul>
        <h3>Errores comunes</h3>
        <ul class="bad">${ex.mistakes.map(s => `<li>${esc(s)}</li>`).join('')}</ul>
        <h3>Respiración</h3>
        <p>${esc(ex.breath)}</p>
        ${altHTML(ex)}
        <button class="btn primary wide" id="dtrain">Practicar ahora · ${prescription(d)}</button>
      </div>
    </div>`;
  const seek = $('#dseek', dlg); let seeking = false;
  const phase = $('#dphase', dlg), reps = $('#dreps', dlg), play = $('#dplay', dlg);
  const v = new AnimationView($('#dcanvas', dlg), ex, {
    autoplay: true,
    onLabel: l => { phase.textContent = l; },
    onRep: n => { reps.textContent = `${n} ${n === 1 ? 'rep' : 'reps'}`; },
    onTick: f => { if (!seeking) seek.value = Math.round(f * 1000); },
  });
  const pause = () => { v.playing = false; sync(); };
  seek.addEventListener('pointerdown', () => { seeking = true; pause(); });
  seek.addEventListener('pointerup', () => { seeking = false; });
  seek.oninput = () => { pause(); v.seek(+seek.value / 1000); };
  $('#dprevph', dlg).onclick = () => { pause(); v.stepPhase(-1); };
  $('#dnextph', dlg).onclick = () => { pause(); v.stepPhase(1); };
  if (reducedMotion) v.speed = .75;
  const sync = () => { play.textContent = v.playing ? 'Pausa' : 'Reproducir'; };
  sync();
  play.onclick = () => { v.playing = !v.playing; sync(); };
  $$('[data-speed]', dlg).forEach(b => b.onclick = () => {
    v.speed = +b.dataset.speed;
    $$('[data-speed]', dlg).forEach(x => { x.classList.toggle('on', x === b); x.setAttribute('aria-pressed', x === b); });
    if (!v.playing) { v.playing = true; sync(); }
  });
  const close = () => { v.destroy(); dlg.close(); };
  $('#dclose', dlg).onclick = close;
  noteWidget($('#dnote', dlg), ex.id);
  dlg.onclick = e => { if (e.target === dlg) close(); };
  dlg.onclose = () => v.destroy();
  $('#dtrain', dlg).onclick = () => { close(); startWorkout(exerciseSession(ex)); };
  $$('[data-alt]', dlg).forEach(x => x.onclick = () => { v.destroy(); openExercise(EX[x.dataset.alt]); dlg.scrollTop = 0; });
  if (!dlg.open) dlg.showModal();
}
