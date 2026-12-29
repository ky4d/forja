// Pantalla «Temporizador de descanso»: un anillo grande con la cuenta atrás,
// tiempos rápidos, ±15 s y un contador de series.
import { an, pulse, POP } from '../anim/motion.js';
import { store } from '../logic/store.js';
import { PRESETS, restState, startRest, choose, pauseRest, resumeRest, addTime, stopRest, resetSets, clearDone } from '../logic/rest.js';
import { $, $$, fmtTime } from '../util.js';
import { voiceOn, setVoice, voiceSupported } from '../logic/voice.js';

const label = s => s < 60 ? `${s} s` : s % 60 ? `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}` : `${s / 60} min`;
const R0 = 46, C = 2 * Math.PI * R0;

export function render(app) {
  app.innerHTML = `<section class="wrap pad rest">
    <h1>Descanso</h1>
    <p class="lead">Para cuando entrenas por tu cuenta: al acabar cada serie, pulsa «Empezar descanso». Te avisa con pitidos cuando toca la siguiente.</p>
    <div class="restbox" id="rbox">
      <div class="ring" id="rring">
        <svg viewBox="0 0 100 100" aria-hidden="true"><circle class="track" cx="50" cy="50" r="${R0}"/><circle class="arc" id="rarc" cx="50" cy="50" r="${R0}" stroke-dasharray="${C}" transform="rotate(-90 50 50)"/></svg>
        <div class="ringtxt"><span class="rstate" id="rstate"></span><b id="rtime" role="timer" aria-live="off"></b><span class="rsets" id="rsets"></span></div>
      </div>
      <div class="rctl">
        <button class="btn round" id="rminus" type="button" aria-label="Quitar 15 segundos">−15</button>
        <button class="btn primary big" id="rmain" type="button"></button>
        <button class="btn round" id="rplus" type="button" aria-label="Añadir 15 segundos">+15</button>
      </div>
      <button class="link rstop" id="rstop" type="button" hidden>Terminar descanso</button>
    </div>
    <h2>Tiempo de descanso</h2>
    <div class="chips" id="rpre">${PRESETS.map(s => `<button type="button" class="chip" data-secs="${s}">${label(s)}</button>`).join('')}</div>
    <p class="muted small">Orientativo: 1–2 min para hipertrofia, 2–5 min para fuerza con cargas altas y 30–60 s en circuitos o resistencia.</p>
    <div class="rfoot">
      <button class="btn small" id="rsound" type="button"></button>
      <button class="btn small" id="rvoice" type="button" hidden></button>
      <button class="btn small" id="rreset" type="button">Poner series a 0</button>
    </div>
    <p class="muted small">Mantén Forja abierta: con el móvil bloqueado el sistema no deja sonar el aviso. Mientras cuenta, la pantalla no se apaga.</p>
  </section>`;

  let last = null;
  const paint = () => {
    const s = restState(), sec = s.remaining, at = Math.ceil(sec);
    if (s.running && at !== last && at <= 3 && at > 0) pulse($('#rtime', app), 1.25, 420);
    if (s.done && last !== 'done') an($('#rbox', app), [{ transform: 'scale(.96)' }, { transform: 'none' }], 420, { easing: POP });
    last = s.done ? 'done' : at;
    const paused = !s.running && s.left != null, idle = !s.running && !paused;
    $('#rtime', app).textContent = fmtTime(sec);
    $('#rstate', app).textContent = s.done ? '¡A por la siguiente serie!' : s.running ? 'Descansando' : paused ? 'En pausa' : 'Listo';
    $('#rsets', app).textContent = s.sets ? `${s.sets} ${s.sets === 1 ? 'serie hecha' : 'series hechas'}` : '';
    $('#rarc', app).style.strokeDashoffset = String(C * (1 - (idle ? 1 : sec / s.total)));
    $('#rbox', app).classList.toggle('done', s.done);
    $('#rbox', app).classList.toggle('running', s.running);
    $('#rmain', app).textContent = s.running ? 'Pausa' : paused ? 'Seguir' : s.done ? 'Descansar otra vez' : 'Empezar descanso';
    $('#rstop', app).hidden = idle;
    $$('#rpre [data-secs]', app).forEach(b => { const on = +b.dataset.secs === s.total; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); });
    $('#rsound', app).textContent = store.get().sound ? 'Sonido: sí' : 'Sonido: no';
    $('#rreset', app).hidden = !s.sets;
    const rv = $('#rvoice', app); rv.hidden = !voiceSupported(); rv.textContent = voiceOn() ? 'Voz: sí' : 'Voz: no'; rv.setAttribute('aria-pressed', voiceOn());
  };

  $('#rmain', app).onclick = () => {
    const s = restState();
    if (s.running) pauseRest(); else if (s.left != null) resumeRest(); else startRest();
  };
  $('#rminus', app).onclick = () => addTime(-15);
  $('#rplus', app).onclick = () => addTime(15);
  $('#rstop', app).onclick = () => stopRest();
  $('#rreset', app).onclick = () => resetSets();
  $('#rsound', app).onclick = () => { store.set({ sound: !store.get().sound }); paint(); };
  $('#rvoice', app).onclick = () => { setVoice(!voiceOn()); paint(); };
  $$('#rpre [data-secs]', app).forEach(b => b.onclick = () => choose(+b.dataset.secs));
  $('#rring', app).onclick = () => clearDone();

  paint();
  document.addEventListener('forja:rest', paint);
  return () => document.removeEventListener('forja:rest', paint);
}
