// Reproductor de sesiones en tiempo real: animación guía, contador de repeticiones,
// temporizadores de trabajo y descanso, avisos sonoros y resumen final.
import { EX } from '../data/exercises.js';
import { SESSIONS, CIRCUITS } from '../data/routines.js';
import { AnimationView } from '../anim/view.js';
import { buildSteps, totalSecs, circuitSession, plannedFor } from '../logic/workout.js';
import { store } from '../logic/store.js';
import { isWeighted, newRecords } from '../logic/stats.js';
import { suggestKg, RPE } from '../logic/adapt.js';
import { navigate } from '../nav.js';
import { esc, $, $$, fmtTime, fmtMin, iso, today } from '../util.js';

let W = null;      // entrenamiento activo
let audio = null;

export const activeWorkout = () => W && !W.done ? W : null;

export function startWorkout(session, mod = null) {
  W = { session, mod, steps: buildSteps(session, mod), idx: 0, elapsed: 0, remaining: 0, reps: 0, running: true, done: false, auto: true, log: [], kg: {}, sugg: {} };
  enter(0);
  try { audio ??= new AudioContext(); audio.resume?.(); } catch { audio = null; }
  navigate('entrenar');
}

// Estado para conservar el entrenamiento si la página se recarga con una versión nueva
export const snapshot = () => W ? { session: W.session, mod: W.mod, idx: W.idx, elapsed: W.elapsed, remaining: W.remaining, done: W.done, auto: W.auto, log: W.log, kg: W.kg, cur: W.cur, prs: W.prs, doneSets: W.doneSets, sugg: W.sugg, rpe: W.rpe, entryDate: W.entryDate } : null;
export function restore(s) {
  if (!s?.session) return;
  W = { log: [], kg: {}, sugg: {}, ...s, steps: buildSteps(s.session, s.mod), reps: 0, running: false };
}

function enter(i) {
  W.idx = Math.max(0, Math.min(i, W.steps.length - 1));
  const s = W.steps[W.idx];
  W.remaining = s.kind === 'rest' || s.mode === 'time' ? s.secs : 0;
  W.reps = 0;
  // Lo que se registrará de esta serie (editable): reps hechas y peso
  W.cur = s.kind === 'work' && s.mode === 'reps'
    ? { reps: s.reps, kg: isWeighted(s.ex) ? (W.kg[s.ex] ?? (W.sugg[s.ex] ??= suggestKg(store.get().history, s.ex)).kg) : null }
    : null;
}

function record() {
  const s = W.steps[W.idx];
  if (s.kind !== 'work') return;
  if (s.mode === 'time') W.log.push({ ex: s.ex, secs: Math.max(1, Math.round(s.secs - Math.max(0, W.remaining))) });
  else {
    W.log.push({ ex: s.ex, reps: W.cur.reps, target: s.reps, ...(W.cur.kg ? { kg: W.cur.kg } : {}) });
    if (W.cur.kg) W.kg[s.ex] = W.cur.kg;
  }
}

function beep(freq = 880, dur = .12) {
  if (!audio || !store.get().sound) return;
  try {
    const o = audio.createOscillator(), g = audio.createGain();
    o.frequency.value = freq; o.connect(g); g.connect(audio.destination);
    g.gain.setValueAtTime(.18, audio.currentTime);
    g.gain.exponentialRampToValueAtTime(.001, audio.currentTime + dur);
    o.start(); o.stop(audio.currentTime + dur);
  } catch { /* sin audio */ }
}

export function render(app) {
  if (!W) return renderPicker(app);
  if (W.done) return renderSummary(app);
  return renderLive(app);
}

function renderPicker(app) {
  const p = plannedFor(today());
  app.innerHTML = `<section class="wrap pad">
    <h1>Entrenar</h1>
    <p class="lead">Elige qué quieres hacer. La animación te marca el ritmo y el temporizador lleva las series y los descansos.</p>
    ${p.session ? `<div class="banner"><div><span class="ctype">Hoy toca · ${esc(p.source)}</span><strong>${esc(p.session.name)}</strong></div><button class="btn primary" data-today>Empezar</button></div>` : ''}
    <div class="restcards"><a class="restcard" href="#libre"><span><strong>Entreno libre</strong><span>¿Entrenas por tu cuenta? Apunta cada serie con sus kilos; al guardarla empieza el descanso.</span></span><span aria-hidden="true">›</span></a>
    <a class="restcard" href="#descanso"><span><strong>Temporizador de descanso</strong><span>Solo la cuenta atrás entre series, con aviso al acabar.</span></span><span aria-hidden="true">›</span></a></div>
    <h2>Sesiones</h2>
    <div class="list">${SESSIONS.map(s => `<button class="row" data-s="${s.id}"><strong>${esc(s.name)}</strong><span>${esc(s.focus)} · ${fmtMin(totalSecs(buildSteps(s)))}</span></button>`).join('')}</div>
    <h2>Circuitos</h2>
    <div class="list">${CIRCUITS.map(c => `<button class="row" data-c="${c.id}"><strong>${esc(c.name)}</strong><span>${c.work}/${c.rest} s · ${c.rounds} vueltas · ${fmtMin(totalSecs(buildSteps(circuitSession(c))))}</span></button>`).join('')}</div>
  </section>`;
  app.querySelector('[data-today]')?.addEventListener('click', () => startWorkout(p.session, p.mod));
  app.querySelectorAll('[data-s]').forEach(b => b.onclick = () => startWorkout(SESSIONS.find(s => s.id === b.dataset.s)));
  app.querySelectorAll('[data-c]').forEach(b => b.onclick = () => startWorkout(circuitSession(CIRCUITS.find(c => c.id === b.dataset.c))));
}

function renderSummary(app) {
  const work = W.steps.filter(s => s.kind === 'work');
  const done = W.doneSets ?? work.length;
  const vol = W.log.reduce((t, s) => t + (s.kg || 0) * (s.reps || 0), 0);
  const prs = W.prs || [];
  app.innerHTML = `<section class="hero"><div class="wrap hgrid one">
    <div><span class="ctype">Sesión completada</span><h1>${esc(W.session.name)}</h1>
    <div class="kpis"><div><b>${fmtTime(W.elapsed)}</b><span>tiempo total</span></div>
    <div><b>${done}</b><span>series hechas</span></div>
    <div><b>${new Set(W.log.map(s => s.ex)).size}</b><span>ejercicios</span></div>
    ${vol ? `<div><b>${Math.round(vol).toLocaleString('es-ES')} kg</b><span>volumen levantado</span></div>` : ''}</div>
    ${prs.length ? `<div class="prs"><strong>${prs.length === 1 ? 'Nuevo récord' : prs.length + ' récords nuevos'}</strong>${prs.map(p => `<span>${esc(EX[p.id].name)}: ${p.value} ${p.metric.unit}${p.metric.key === 'rm' ? ' (1RM est.)' : ''}, antes ${p.prev}</span>`).join('')}</div>` : ''}
    ${W.log.length ? `<div class="rpe"><strong>¿Cómo te ha resultado?</strong><span>Tu plan ajusta el volumen de las próximas sesiones según tu respuesta.</span>
      <div class="rpebtns" role="group" aria-label="Esfuerzo de la sesión">${RPE.map(r => `<button class="${W.rpe === r.v ? 'on' : ''}" data-rpe="${r.v}" aria-pressed="${W.rpe === r.v}"><b>${r.name}</b><small>${r.desc}</small></button>`).join('')}</div>
      ${W.rpe ? `<span role="status">${W.rpe === 1 ? 'Anotado. Si sigues encontrándolas fáciles, el plan subirá el volumen.' : W.rpe === 3 ? 'Anotado. Si se repite, el plan bajará el volumen para que recuperes.' : 'Anotado. Vas en el punto justo.'}</span>` : ''}</div>` : ''}
    <div class="actions"><button class="btn light" id="again">Repetir</button><button class="btn ghost" id="prog">Ver mi progreso</button><button class="btn ghost" id="home">Volver al inicio</button></div></div>
  </div></section>`;
  $('#again', app).onclick = () => startWorkout(W.session, W.mod);
  $$('[data-rpe]', app).forEach(b => b.onclick = () => {
    W.rpe = +b.dataset.rpe;
    const h = store.get().history, e = h.find(x => x.date === W.entryDate && x.id === W.session.id);
    if (e) { e.rpe = W.rpe; store.set({ history: h }); }
    renderSummary(app);
  });
  $('#home', app).onclick = () => { W = null; navigate('inicio'); };
  $('#prog', app).onclick = () => { W = null; navigate('progreso'); };
}

function renderLive(app) {
  app.innerHTML = `<section class="play">
    <div class="wrap">
      <div class="ptop">
        <div><span class="ctype" id="pblock"></span><strong>${esc(W.session.name)}</strong></div>
        <div class="ptools">
          <span class="clock" id="pclock" title="Tiempo total"></span>
          <button class="btn small" id="psound"></button>
          <button class="btn small" id="pauto"></button>
          <button class="btn small" id="pend">Terminar</button>
        </div>
      </div>
      <div class="pbar" aria-hidden="true"><i id="pprog"></i></div>
      <div class="pgrid">
        <div class="stage big" id="pstage"><canvas id="pcanvas"></canvas><p class="phase" id="pphase" aria-live="polite"></p><span class="tag" id="ptag"></span></div>
        <div class="pside">
          <p class="pset" id="pset"></p>
          <h1 id="pname"></h1>
          <div class="count" id="pcount" aria-live="polite"></div>
          <div class="logrow" id="plog"></div>
          <p class="hint" id="phint"></p>
          <div class="ctrls">
            <button class="btn" id="pprev" aria-label="Paso anterior">Anterior</button>
            <button class="btn primary" id="pplay"></button>
            <button class="btn" id="pnext" aria-label="Siguiente paso">Siguiente</button>
          </div>
          <button class="btn wide" id="pextra"></button>
          <p class="upnext" id="pup"></p>
        </div>
      </div>
    </div>
  </section>`;

  const el = id => $('#' + id, app);
  const view = new AnimationView(el('pcanvas'), EX[W.steps.find(s => s.kind === 'work').ex], {
    autoplay: true,
    onLabel: l => { el('pphase').textContent = l; },
    onRep: n => {
      const s = W.steps[W.idx];
      if (s.kind !== 'work' || s.mode !== 'reps') return;
      W.reps = Math.min(n, s.reps);
      paint();
      if (W.reps >= s.reps && W.auto) { beep(1320, .2); setTimeout(() => { if (W && W.steps[W.idx] === s) next(); }, 600); }
    },
  });

  function show() {
    const s = W.steps[W.idx];
    const exId = s.kind === 'work' ? s.ex : s.next;
    if (exId && view.ex.id !== exId) view.set(EX[exId]);
    view.restart();
    view.speed = s.kind === 'rest' ? .6 : 1;
    el('pstage').classList.toggle('resting', s.kind === 'rest');
    el('ptag').textContent = s.kind === 'rest' ? 'Siguiente' : '';
    el('plog').innerHTML = W.cur ? `<div class="stepper"><span>Reps hechas</span><button class="icon sm" data-adj="reps" data-d="-1" aria-label="Una rep menos">−</button><b id="lreps"></b><button class="icon sm" data-adj="reps" data-d="1" aria-label="Una rep más">+</button></div>
      ${W.cur.kg != null ? `<div class="stepper"><span>Peso</span><button class="icon sm" data-adj="kg" data-d="-1" aria-label="Menos peso">−</button><b id="lkg"></b><button class="icon sm" data-adj="kg" data-d="1" aria-label="Más peso">+</button></div>` : ''}
      ${W.cur.kg != null && W.kg[s.ex] == null && W.sugg[s.ex]?.why ? `<p class="sugg${W.sugg[s.ex].dir > 0 ? ' up' : W.sugg[s.ex].dir < 0 ? ' down' : ''}">${esc(W.sugg[s.ex].why)}</p>` : ''}` : '';
    paint();
  }

  function paint() {
    const s = W.steps[W.idx], ex = EX[s.kind === 'work' ? s.ex : s.next];
    view.playing = W.running;
    el('pblock').textContent = s.block;
    el('pprog').style.width = (W.idx / W.steps.length * 100) + '%';
    el('pclock').textContent = fmtTime(W.elapsed);
    el('psound').textContent = store.get().sound ? 'Sonido: sí' : 'Sonido: no';
    el('pauto').textContent = W.auto ? 'Avance auto: sí' : 'Avance auto: no';
    el('pplay').textContent = W.running ? 'Pausa' : 'Seguir';
    el('pprev').disabled = W.idx === 0;
    if (W.cur) { $('#lreps', app).textContent = W.cur.reps; const k = $('#lkg', app); if (k) k.textContent = `${W.cur.kg.toLocaleString('es-ES')} kg`; }
    if (s.kind === 'rest') {
      el('pset').textContent = 'Descanso';
      el('pname').textContent = fmtTime(W.remaining);
      el('pcount').textContent = '';
      el('phint').textContent = ex ? `Prepárate: ${ex.name}` : '';
      el('pextra').textContent = '+15 s de descanso';
    } else {
      el('pset').textContent = `${s.round ? 'Vuelta' : 'Serie'} ${s.set} de ${s.of}`;
      el('pname').textContent = ex.name;
      el('pcount').innerHTML = s.mode === 'reps' ? `<b>${W.reps}</b><span>/ ${s.reps} reps</span>` : `<b>${fmtTime(W.remaining)}</b><span>restante</span>`;
      el('phint').textContent = ex.tips[0] || '';
      el('pextra').textContent = s.mode === 'reps' ? 'Serie hecha y guardar' : 'Terminar intervalo';
    }
    const up = W.steps.slice(W.idx + 1).find(x => x.kind === 'work');
    el('pup').textContent = up ? `Después: ${EX[up.ex].name} · ${up.mode === 'reps' ? up.reps + ' reps' : up.secs + ' s'}` : 'Último paso de la sesión';
  }

  function next(log = true) {
    if (log) record();
    if (W.idx >= W.steps.length - 1) return finish();
    enter(W.idx + 1);
    beep(W.steps[W.idx].kind === 'work' ? 990 : 660, .18);
    show();
  }
  function finish() {
    W.done = true;
    W.doneSets = W.log.length;
    const entry = { date: iso(today()), id: W.session.id, name: W.session.name, secs: Math.round(W.elapsed), sets: W.doneSets, log: W.log };
    W.prs = newRecords(entry, store.get().history);
    W.entryDate = entry.date; W.rpe = null;
    if (W.log.length) store.addHistory(entry);
    clearInterval(timer);
    renderSummary(app);
  }

  el('pplay').onclick = () => { W.running = !W.running; paint(); };
  el('pnext').onclick = () => next(false);
  el('plog').onclick = e => {
    const b = e.target.closest('[data-adj]'); if (!b || !W.cur) return;
    const d = +b.dataset.d;
    if (b.dataset.adj === 'reps') W.cur.reps = Math.max(0, Math.min(100, W.cur.reps + d));
    else { const stp = EX[W.steps[W.idx].ex].equip.includes('barra') ? 2.5 : 1; W.cur.kg = Math.max(0, Math.round((W.cur.kg + d * stp) * 10) / 10); }
    paint();
  };
  el('pprev').onclick = () => { enter(W.idx - 1); show(); };
  el('pend').onclick = finish;
  el('psound').onclick = () => { store.set({ sound: !store.get().sound }); paint(); };
  el('pauto').onclick = () => { W.auto = !W.auto; paint(); };
  el('pextra').onclick = () => {
    const s = W.steps[W.idx];
    if (s.kind === 'rest') { W.remaining += 15; paint(); } else next(true);
  };

  let lastT = performance.now();
  const timer = setInterval(() => {
    const now = performance.now(), dt = (now - lastT) / 1000; lastT = now;
    if (!W || W.done || !W.running) return;
    W.elapsed += dt;
    const s = W.steps[W.idx];
    if (s.kind === 'rest' || s.mode === 'time') {
      const before = Math.ceil(W.remaining);
      W.remaining -= dt;
      const after = Math.ceil(W.remaining);
      if (after !== before && after <= 3 && after > 0) beep(740, .1);
      if (W.remaining <= 0) { next(); return; }
    }
    paint();
  }, 200);

  show();
  return () => { clearInterval(timer); if (W && !W.done) W.running = false; };
}
