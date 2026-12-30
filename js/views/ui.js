// Piezas de interfaz compartidas: tarjetas, chips, lienzos animados y ficha de ejercicio.
import { closeSheet } from '../anim/motion.js';
import { EX } from '../data/exercises.js';
import { MUSCLES, EQUIP, LEVELS, TYPES } from '../data/catalog.js';
import { AnimationView, roomFor, reducedMotion } from '../anim/view.js';
import { esc, $, $$ } from '../util.js';
import { startWorkout } from './player.js';
import { exerciseSession } from '../logic/workout.js';
import { alternatives, equipText } from '../logic/swap.js';
import { noteWidget } from './note.js';
import { hurts, ZONES } from '../logic/pain.js';
import { ICON } from './icons.js';
import { favButton, bindFavs } from './fav.js';
import { isFav } from '../logic/favs.js';
import { TEMPOS, tempoPref, setTempoPref, canTempo } from '../logic/tempo.js';
import { tempoBar } from './tempobar.js';
import { navigate } from '../nav.js';
import { store } from '../logic/store.js';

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
    <canvas data-ex="${ex.id}" aria-hidden="true"></canvas>${isFav('ex', ex.id) ? `<span class="favmark" title="Favorito">${ICON.star}</span>` : ''}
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
  return alts.length ? `<section class="dsec"><h3><span class="dic">${ICON.swap}</span>Alternativas</h3><p class="small muted">Si no tienes el material o está ocupado. Puedes cambiarlo durante el entrenamiento.</p>
    <div class="ilist dalts">${alts.map(a => `<button class="irow2" type="button" data-alt="${a.ex.id}"><span class="tx"><strong>${esc(a.ex.name)}</strong><span>${esc(a.why)} · ${esc(equipText(a.ex))}</span></span><span class="chev" aria-hidden="true">›</span></button>`).join('')}</div></section>` : '';
}

// plain: solo consultar (desde la lista del entreno en curso), sin el botón de practicarlo
export function openExercise(ex, { plain = false } = {}) {
  const dlg = $('#dlg'); dlg.closingFx?.();
  const d = ex.def;
  const tile = (ic, t, v) => `<div><span class="dic">${ICON[ic]}</span><dt>${t}</dt><dd>${v}</dd></div>`;
  dlg.innerHTML = `
    <div class="dhead">
      <div class="dtitle"><span class="ctype">${esc(typeName(ex.type))}</span><h2>${esc(ex.name)}</h2>
        <div class="dpills"><span class="dpill">${levelDots(ex.level)} ${esc(LEVELS[ex.level])}</span><span class="dpill">${ICON.timer}${prescription(d)} · descanso ${d.rest} s</span></div></div>
      <div class="dbtns">${favButton('ex', ex.id, ex.name)}<button class="pround" id="dclose" type="button" aria-label="Cerrar">${ICON.x}</button></div>
    </div>
    <div class="dgrid">
      <div class="dstage">
        <div class="stage"><canvas id="dcanvas" aria-label="Animación de ${esc(ex.name)}"></canvas>
          <p class="phase" id="dphase" aria-live="polite"></p><span class="dreps" id="dreps">0 reps</span>${canTempo(ex) ? '<div class="tempobar" id="dtbar" hidden aria-hidden="true"></div>' : ''}</div>
        <div class="dctrl">
          <button class="pround big" id="dplay" type="button"></button>
          <div class="seg dspeed" role="group" aria-label="Velocidad">${SPEEDS.map(s => `<button data-speed="${s}" class="${s === 1 ? 'on' : ''}" aria-pressed="${s === 1}" title="${speedName(s)}">${s.toLocaleString('es-ES')}×</button>`).join('')}</div>
        </div>
        <div class="dseek">
          <button class="pround" id="dprevph" type="button" aria-label="Fase anterior">‹</button>
          <input type="range" id="dseek" min="0" max="1000" value="0" aria-label="Momento del movimiento">
          <button class="pround" id="dnextph" type="button" aria-label="Fase siguiente">›</button>
        </div>
        ${canTempo(ex) ? `<div class="dtempo"><span>Ritmo</span><div class="seg dspeed" role="group" aria-label="Ritmo de cada repetición">${TEMPOS.map(t => `<button type="button" data-tempo="${t.id}">${t.name}</button>`).join('')}</div><p class="small muted" id="dtdesc"></p></div>` : ''}
        <p class="small muted dseekhelp">Pausa y arrastra para ver cada momento del movimiento, o salta de fase en fase.</p>
      </div>
      <div class="dinfo">
        <p class="lead">${esc(ex.desc)}</p>
        ${hurts(ex.id) ? `<p class="sugg down">Marcaste molestia en ${esc(ZONES[hurts(ex.id)].de)} y este ejercicio la carga: en tus sesiones se cambia por una alternativa.</p>` : ''}
        <dl class="dfacts">
          ${tile('target', 'Músculos principales', esc(muscleList(ex.primary)))}
          ${ex.secondary.length ? tile('layers', 'Secundarios', esc(muscleList(ex.secondary))) : ''}
          ${tile('dumbbell', 'Material', esc(ex.equip.map(e => EQUIP[e]).join(', ')))}
          ${tile('timer', 'Recomendado', `${prescription(d)} · descanso ${d.rest} s`)}
        </dl>
        <button class="irow2 dhist" type="button" id="dhist"><span class="dic">${ICON.trend}</span><span class="tx"><strong>Tu historial</strong><span>${(n => n ? `${n} ${n === 1 ? 'sesión' : 'sesiones'}: evolución, mejores series y próxima marca` : 'Aún no lo has hecho')(store.get().history.filter(h => (h.log || []).some(s => s.ex === ex.id && !s.warm)).length)}</span></span><span class="chev" aria-hidden="true">›</span></button>
        <div id="dnote" class="notebox"></div>
        <section class="dsec"><h3><span class="dic">${ICON.list}</span>Cómo se hace</h3>
          <ol class="steps2">${ex.steps.map((s, i) => `<li><b>${i + 1}</b><span>${esc(s)}</span></li>`).join('')}</ol></section>
        <section class="dsec"><h3><span class="dic ok">${ICON.bulb}</span>Consejos</h3>
          <ul class="marks ok">${ex.tips.map(s => `<li>${ICON.check}<span>${esc(s)}</span></li>`).join('')}</ul></section>
        <section class="dsec"><h3><span class="dic no">${ICON.alert}</span>Errores comunes</h3>
          <ul class="marks no">${ex.mistakes.map(s => `<li>${ICON.x}<span>${esc(s)}</span></li>`).join('')}</ul></section>
        <section class="dsec"><h3><span class="dic">${ICON.wind}</span>Respiración</h3>
          <p class="dbreath">${esc(ex.breath)}</p></section>
        ${altHTML(ex)}
      </div>
    </div>
    <div class="dfoot">${plain ? '<button class="btn primary wide" id="dback">Volver a la lista</button>' : `<button class="btn primary wide" id="dtrain">${ICON.play}Practicar ahora · ${prescription(d)}</button>`}</div>`;
  const seek = $('#dseek', dlg); let seeking = false;
  const phase = $('#dphase', dlg), reps = $('#dreps', dlg), play = $('#dplay', dlg);
  let tbar = null;
  const v = new AnimationView($('#dcanvas', dlg), ex, {
    autoplay: true, live: true, touch: true, room: roomFor(phase, $('#dtbar', dlg)),
    onLabel: l => { phase.textContent = l; },
    onRep: n => { reps.textContent = `${n} ${n === 1 ? 'rep' : 'reps'}`; },
    onTick: f => { if (!seeking) seek.value = Math.round(f * 1000); tbar?.(); },
  });
  if (canTempo(ex)) {
    tbar = tempoBar($('#dtbar', dlg), v);
    const pick = id => { v.setTempo(id); tbar(); $$('[data-tempo]', dlg).forEach(x => { x.classList.toggle('on', x.dataset.tempo === id); x.setAttribute('aria-pressed', x.dataset.tempo === id); }); $('#dtdesc', dlg).textContent = TEMPOS.find(t => t.id === id).desc + (id ? ' También se usará en tus entrenos.' : ''); };
    pick(tempoPref());
    $$('[data-tempo]', dlg).forEach(b => b.onclick = () => { setTempoPref(b.dataset.tempo); pick(b.dataset.tempo); if (!v.playing) { v.playing = true; sync(); } });
  }
  const pause = () => { v.playing = false; sync(); };
  seek.addEventListener('pointerdown', () => { seeking = true; pause(); });
  seek.addEventListener('pointerup', () => { seeking = false; });
  seek.oninput = () => { pause(); v.seek(+seek.value / 1000); };
  $('#dprevph', dlg).onclick = () => { pause(); v.stepPhase(-1); };
  $('#dnextph', dlg).onclick = () => { pause(); v.stepPhase(1); };
  if (reducedMotion) v.speed = .75;
  const sync = () => { play.innerHTML = v.playing ? `${ICON.pause}<span class="vh">Pausa</span>` : `${ICON.play}<span class="vh">Reproducir</span>`; play.classList.toggle('paused', !v.playing); };
  sync();
  play.onclick = () => { v.playing = !v.playing; sync(); };
  $$('[data-speed]', dlg).forEach(b => b.onclick = () => {
    v.speed = +b.dataset.speed;
    $$('[data-speed]', dlg).forEach(x => { x.classList.toggle('on', x === b); x.setAttribute('aria-pressed', x === b); });
    if (!v.playing) { v.playing = true; sync(); }
  });
  const close = () => { v.destroy(); dlg.close(); }, slide = () => closeSheet(dlg);
  $('#dclose', dlg).onclick = slide;
  bindFavs(dlg);
  $('#dhist', dlg).onclick = () => { close(); navigate('ejercicio=' + ex.id); };
  noteWidget($('#dnote', dlg), ex.id);
  dlg.onclick = e => { if (e.target === dlg) slide(); };
  dlg.onclose = () => v.destroy();
  if (plain) $('#dback', dlg).onclick = slide; else $('#dtrain', dlg).onclick = () => { close(); startWorkout(exerciseSession(ex)); };
  $$('[data-alt]', dlg).forEach(x => x.onclick = () => { v.destroy(); openExercise(EX[x.dataset.alt], { plain }); dlg.scrollTop = 0; });
  if (!dlg.open) dlg.showModal();
}
