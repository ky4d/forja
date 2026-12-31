// Reproductor de sesiones en tiempo real: animación guía, contador de repeticiones,
// temporizadores de trabajo y descanso, avisos sonoros y resumen final.
import { an, count, rise, pulse, flash, drawPath, playRecord, TICK, POP } from '../anim/motion.js';
import { ICON } from './icons.js';
import { fold } from './fold.js';
import { EX } from '../data/exercises.js';
import { SESSIONS, CIRCUITS } from '../data/routines.js';
import { AnimationView, roomFor } from '../anim/view.js';
import { buildSteps, totalSecs, circuitSession, plannedFor, mainOf, exercisesOf } from '../logic/workout.js';
import { mountCanvases } from './ui.js';
import { store } from '../logic/store.js';
import { isWeighted, newRecords } from '../logic/stats.js';
import { suggestKg, RPE } from '../logic/adapt.js';
import { navigate } from '../nav.js';
import { esc, $, $$, fmtTime, fmtMin, iso, today } from '../util.js';
import { alternatives, equipText, saveSwap } from '../logic/swap.js';
import { warmupHTML } from './warmup.js';
import { noteWidget } from './note.js';
import { plateaus } from '../logic/plateau.js';
import { canRepeat, repeatSession } from '../logic/repeat.js';
import { tailorCool, stretchSession, loadOfLog, stretchMinutes } from '../logic/stretch.js';
import { tailorWarm } from '../logic/warmplan.js';
import { stretchCardHTML, stretchFromLog } from './stretchcard.js';
import { say, voiceOn, setVoice, voiceSupported, unlockVoice, kgWords, secsWords } from '../logic/voice.js';
import { plateHTML, usesBar } from '../logic/plates.js';
import { syncAchievements, evaluate } from '../logic/achievements.js';
import { celebrateHTML, levelGainHTML, playLevel } from './achievements.js';
import { ghostHTML, monthAgo } from '../logic/ghost.js';
import { ZONES } from '../logic/pain.js';
import { gymPref, gymLook, setGym } from '../logic/gym.js';
import { todaySession } from '../logic/short.js';
import { safety } from '../logic/casa.js';
import { placePick, bindPlacePick } from './place.js';
import { timePick, bindTimePick } from './timepick.js';
import { favs, favFirst } from '../logic/favs.js';
import { tempoPref, setTempoPref, nextTempo, canTempo } from '../logic/tempo.js';
import { tempoBar } from './tempobar.js';
import { formatActive } from './formats.js';
import { intervalActive } from './intervals.js';
import { gl } from './gloss.js';
import { SPECIAL, canSpecial, dropKg, needsSpotter, specialName } from '../logic/special.js';
import { checkTargets, goalText } from '../logic/targets.js';
import { openCard, cardOfEntry } from './card.js';
import { pending, doNow, doLast } from '../logic/order.js';
import { markOf } from '../logic/overview.js';
import { planIntro, planDialog } from './planlist.js';
import { bestSet, recordHTML, newRecordHTML } from '../logic/record.js';
import { diaryHTML, bindDiary } from './diary.js';
import { candidates } from '../logic/compare.js';

let W = null;      // entrenamiento activo
let audio = null;

export const activeWorkout = () => W && !W.done ? W : null;

// La sesión guiada en curso se guarda en el móvil a cada paso: si iOS cierra la app
// o se recarga, al volver se retoma donde estaba (en pausa).
const LIVE = 'forja.live';
export function persist() {
  try {
    const s = W && !W.done ? snapshot() : null;
    if (s) localStorage.setItem(LIVE, JSON.stringify(s)); else localStorage.removeItem(LIVE);
  } catch {}
}
export function loadLive() { try { return JSON.parse(localStorage.getItem(LIVE)); } catch { return null; } }
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') persist(); });

export function startWorkout(session, mod = null) {
  if (!session.fitted) session = tailorWarm(tailorCool(session)); // recortada: ya viene con todo a medida
  // kg0: pesos ya decididos (los de una meta); techs: series especiales elegidas hoy
  // marks: series apuntadas; intro: antes de empezar se enseñan todos los ejercicios; from: a dónde volver si no empiezas
  W = { session, mod, swaps: {}, techs: {}, order: null, marks: [], intro: false, from: location.hash.slice(1), steps: buildSteps(session, mod), idx: 0, elapsed: 0, remaining: 0, reps: 0, running: true, done: false, auto: true, log: [], kg: { ...(session.kg0 || {}) }, sugg: {} };
  W.intro = new Set(W.steps.filter(s => s.kind === 'work').map(s => s.ex)).size > 1 || safety(exercisesOf(session), session.home).length > 0;
  enter(0);
  unlockAudio();
  setVoice(false); W.announce = true;
  navigate('entrenar');
}

// Estado para conservar el entrenamiento si la página se recarga con una versión nueva
export const snapshot = () => W ? { session: W.session, mod: W.mod, idx: W.idx, elapsed: W.elapsed, remaining: W.remaining, done: W.done, auto: W.auto, log: W.log, kg: W.kg, cur: W.cur, prs: W.prs, doneSets: W.doneSets, sugg: W.sugg, rpe: W.rpe, entryDate: W.entryDate, swaps: W.swaps, techs: W.techs, order: W.order, marks: W.marks, intro: W.intro, from: W.from, goals: W.goals, ach: W.ach } : null;
export function restore(s) {
  if (!s?.session) return;
  W = { log: [], kg: {}, sugg: {}, swaps: {}, techs: {}, ...s, steps: buildSteps(s.session, s.mod, s.swaps, s.techs, s.order), reps: 0, running: false };
}

function enter(i) {
  W.idx = Math.max(0, Math.min(i, W.steps.length - 1));
  const s = W.steps[W.idx];
  W.remaining = s.kind === 'rest' || s.mode === 'time' ? s.secs : 0;
  W.reps = 0;
  // Lo que se registrará de esta serie (editable): reps hechas y peso
  W.cur = s.kind === 'work' && s.mode === 'reps'
    ? { reps: s.reps, kg: isWeighted(s.ex) ? (W.kg[s.ex] ?? (W.sugg[s.ex] ??= suggestKg(store.get().history, s.ex, !!W.session.home)).kg) : null }
    : null;
  if (s.mini && W.cur?.kg) W.cur.kg = dropKg(s.ex, W.cur.kg, s.factor);
  persist();
}

function record() {
  const s = W.steps[W.idx];
  if (s.kind !== 'work') return;
  if (W.marks && !s.mini) { const m = markOf(W.steps, W.idx); if (!W.marks.includes(m)) W.marks.push(m); }
  if (s.mode === 'time') W.log.push({ ex: s.ex, secs: Math.max(1, Math.round(s.secs - Math.max(0, W.remaining))) });
  else {
    // Los trozos de una serie especial van sin objetivo y no cambian el peso de la próxima vez
    if (s.mini) { if (W.cur.reps) W.log.push({ ex: s.ex, reps: W.cur.reps, ...(W.cur.kg ? { kg: W.cur.kg } : {}), tech: s.tech, mini: true }); }
    else {
      W.log.push({ ex: s.ex, reps: W.cur.reps, target: s.reps, ...(W.cur.kg ? { kg: W.cur.kg } : {}), ...(s.tech ? { tech: s.tech } : {}) });
      if (W.cur.kg) W.kg[s.ex] = W.cur.kg;
    }
  }
  persist();
}

export function unlockAudio() { try { audio ??= new (window.AudioContext || window.webkitAudioContext)(); audio.resume?.(); } catch { audio = null; } }
export function beep(freq = 880, dur = .12) {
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
  if (W.done) { renderSummary(app); return () => { finView?.destroy(); finView = null; }; }
  return W.intro ? renderIntro(app) : renderLive(app);
}
const kgOf = id => isWeighted(id) ? W.kg[id] ?? (W.sugg[id] ??= suggestKg(store.get().history, id, !!W.session.home)).kg : null;

function renderIntro(app) {
  gymLook(gymPref());
  const off = planIntro(app, {
    session: W.session, steps: W.steps, kgOf,
    onStart: () => { unlockAudio(); W.intro = false; W.running = true; persist(); navigate('entrenar'); },
    onCancel: () => { const to = W.from || 'inicio'; W = null; persist(); navigate(to); },
  });
  return () => { off(); gymLook(false); };
}

function renderPicker(app) {
  const p = plannedFor(today()), ts = p.session ? todaySession(p) : null;
  const fex = favs('ex').filter(id => EX[id]), fses = SESSIONS.filter(s => favs('ses').includes(s.id)), fcir = CIRCUITS.filter(c => favs('circ').includes(c.id));
  const lastH = store.get().history.find(h => (h.log || []).some(s => EX[s.ex] && EX[s.ex].type !== 'movilidad'));
  const stretchS = stretchSession(lastH ? loadOfLog(lastH.log) : {});
  const stretchLabel = lastH ? `${stretchMinutes(stretchS)} min para lo que trabajaste en «${lastH.name}».` : `${stretchMinutes(stretchS)} min de vuelta a la calma guiada.`;
  const recent = [], seen = new Set();
  for (const h of store.get().history) { if (recent.length >= 3) break; if (!seen.has(h.name) && canRepeat(h)) { seen.add(h.name); recent.push(h); } }
  const item = (attr, icon, name, sub) => `<button class="irow2" type="button" ${attr}><span class="ic">${icon}</span><span class="tx"><strong>${esc(name)}</strong><span>${esc(sub)}</span></span><span class="chev" aria-hidden="true">›</span></button>`;
  // Lo que está a medias no se esconde: sale arriba hasta que lo termines
  const ivCard = `<a class="restcard" href="#intervalos"><span class="ic">${ICON.trend}</span><span><strong>Intervalos</strong><span>${intervalActive() ? 'Tienes unos en pausa: sigue' : 'Cardio fuerte y suave, con pitidos'}</span></span></a>`;
  const fmCard = `<a class="restcard" href="#formatos"><span class="ic">${ICON.bolt}</span><span><strong>Formatos</strong><span>${formatActive() ? 'Tienes uno en pausa: sigue' : 'EMOM, AMRAP y Tabata con récord'}</span></span></a>`;
  const going = [...(intervalActive() ? [ivCard] : []), ...(formatActive() ? [fmCard] : [])];
  app.innerHTML = `<section class="wrap pad trainhub">
    <header class="phead2"><h1>Entrenar</h1></header>
    ${p.session ? `<article class="todaymini config"><canvas data-ex="${mainOf(ts.session)[0]}" aria-hidden="true"></canvas><div><div class="hoyq"><strong>${esc(p.session.name)}</strong><span>Hoy, ${fmtMin(ts.secs)}</span></div>${placePick(ts, true)}${timePick(ts)}</div><button class="btn primary" type="button" data-today>Empezar</button></article>` : ''}
    ${going.length ? `<div class="restcards hub two2">${going.join('')}</div>` : ''}
    <h2>Por tu cuenta</h2>
    <div class="restcards hub two2">
      <a class="restcard" href="#libre"><span class="ic">${ICON.dumbbell}</span><span><strong>Entreno libre</strong><span>Series, reps y kilos a tu aire</span></span></a>
      <a class="restcard" href="#cardio"><span class="ic">${ICON.heart}</span><span><strong>Cardio</strong><span>Tiempo, distancia y ritmo</span></span></a>
      <a class="restcard" href="#casa"><span class="ic">${ICON.bolt}</span><span><strong>En casa</strong><span>Entrenos de 10, 20 y 30 min con lo que tengas</span></span></a>
    </div>
    ${recent.length ? `<h2>Repetir</h2>
    <div class="card2 ilist">${recent.map((h, i) => item(`data-rep="${i}"`, ICON.repeat, h.name, `${new Date(h.date + 'T12:00').toLocaleDateString('es-ES', { weekday: 'short', day: 'numeric', month: 'short' })} · ${h.sets} series`)).join('')}</div>` : ''}
    ${fex.length + fses.length + fcir.length ? `<h2>Favoritos</h2>
    <div class="card2 ilist">${fses.map(s => item(`data-s="${s.id}"`, ICON.star, s.name, `Sesión · ${fmtMin(totalSecs(buildSteps(s)))}`)).join('')}${fcir.map(c => item(`data-c="${c.id}"`, ICON.star, c.name, `Circuito · ${fmtMin(totalSecs(buildSteps(circuitSession(c))))}`)).join('')}${fex.map(id => item(`data-fx="${id}"`, ICON.star, EX[id].name, 'Ejercicio · historial y práctica')).join('')}</div>` : ''}
    <h2>Todo lo demás</h2>
    <div class="folds">
      ${fold('en-ses', { icon: ICON.list, title: 'Sesiones', sub: `${SESSIONS.length} entrenos completos para elegir`, body: `<div class="ilist">${favFirst(SESSIONS, 'ses').map(s => item(`data-s="${s.id}"`, ICON.dumbbell, s.name, `${s.focus} · ${fmtMin(totalSecs(buildSteps(s)))}`)).join('')}</div>` })}
      ${fold('en-circ', { icon: ICON.circuit, title: 'Circuitos', sub: `${CIRCUITS.length} por tiempo, con vueltas`, body: `<div class="ilist">${favFirst(CIRCUITS, 'circ').map(c => item(`data-c="${c.id}"`, ICON.circuit, c.name, `${c.work}/${c.rest} s · ${c.rounds} vueltas · ${fmtMin(totalSecs(buildSteps(circuitSession(c))))}`)).join('')}</div>` })}
      ${fold('en-mas', { icon: ICON.grid, title: 'Más herramientas', sub: 'Estirar, descanso, discos, intervalos, formatos y tests', body: `<div class="restcards hub two2">
        <button class="restcard" type="button" data-stretchall><span class="ic">${ICON.stretch}</span><span><strong>Estirar</strong><span>${esc(stretchLabel)}</span></span></button>
        <a class="restcard" href="#descanso"><span class="ic">${ICON.timer}</span><span><strong>Descanso</strong><span>Cuenta atrás con aviso</span></span></a>
        <a class="restcard" href="#discos"><span class="ic">${ICON.disc}</span><span><strong>Discos</strong><span>Qué poner en la barra</span></span></a>
        ${intervalActive() ? '' : ivCard}
        ${formatActive() ? '' : fmCard}
        <a class="restcard" href="#tests"><span class="ic">${ICON.gauge}</span><span><strong>Tests de forma</strong><span>Mide cuánto mejoras</span></span></a>
      </div>` })}
      <label class="lrow gympick"><span class="ic">${ICON.moon}</span><span class="tx"><strong>Modo gimnasio</strong><span>Pantalla oscura y siempre encendida, con botones grandes</span></span><input type="checkbox" role="switch" id="gympref" ${gymPref() ? 'checked' : ''}></label>
    </div>
  </section>`;
  mountCanvases(app);
  app.querySelector('[data-today]')?.addEventListener('click', () => startWorkout(ts.session, ts.mod));
  bindPlacePick(app, () => { const y = scrollY; renderPicker(app); scrollTo(0, y); });
  bindTimePick(app, () => { const y = scrollY; renderPicker(app); scrollTo(0, y); });
  app.querySelectorAll('[data-fx]').forEach(b => b.onclick = () => navigate('ejercicio=' + b.dataset.fx));
  app.querySelector('[data-stretchall]').onclick = () => startWorkout(stretchS);
  app.querySelector('#gympref').onchange = e => setGym(e.target.checked);
  app.querySelectorAll('[data-rep]').forEach(b => b.onclick = () => { const s = repeatSession(recent[+b.dataset.rep]); if (s) startWorkout(s); });
  app.querySelectorAll('[data-s]').forEach(b => b.onclick = () => startWorkout(SESSIONS.find(s => s.id === b.dataset.s)));
  app.querySelectorAll('[data-c]').forEach(b => b.onclick = () => startWorkout(circuitSession(CIRCUITS.find(c => c.id === b.dataset.c))));
}

let finView = null;
function renderSummary(app, fresh = false) {
  finView?.destroy();
  const work = W.steps.filter(s => s.kind === 'work');
  const done = W.doneSets ?? work.filter(s => !s.mini).length;
  const vol = W.log.reduce((t, s) => t + (s.kg || 0) * (s.reps || 0), 0);
  const prs = W.prs || [], hist = store.get().history, entry = hist.find(x => x.date === W.entryDate && x.id === W.session.id);
  const canCmp = entry && (c => c.eq.length + c.some.length)(candidates(hist, entry));
  // La figura es el ejercicio al que más series le diste, con el número de series detrás
  const veces = {}; for (const s of W.log) if (!s.mini) veces[s.ex] = (veces[s.ex] || 0) + (EX[s.ex]?.type === 'fuerza' ? 10 : 1);
  const top = Object.keys(veces).sort((a, b) => veces[b] - veces[a])[0] || mainOf(W.session)[0], nEx = new Set(W.log.map(s => s.ex)).size;
  app.innerHTML = `<section class="fin"><div class="wrap">
    <div class="foco"><div class="fo-fig"><div class="vi-num"><b id="fnum" style="--n:${String(done).length}">${done}</b></div><canvas id="fincv" aria-hidden="true"></canvas></div>
      <div class="vi-txt"><h1>${esc(W.session.name)}</h1><p class="fo-sub">${done === 1 ? 'Una serie hecha' : `${done} series hechas`}. ¡Buen trabajo!</p></div></div>
    <div class="sumbox">
    <div class="kpis"><div><b>${fmtTime(W.elapsed)}</b><span>de entreno</span></div>
    <div><b>${nEx}</b><span>${nEx === 1 ? 'ejercicio' : 'ejercicios'}</span></div>
    ${vol ? `<div><b>${Math.round(vol).toLocaleString('es-ES')} kg</b><span>levantados</span></div>` : ''}</div>
    ${prs.length ? `<div class="prs"><strong>${prs.length === 1 ? 'Nuevo récord' : prs.length + ' récords nuevos'}</strong>${prs.map(p => `<span>${esc(EX[p.id].name)}: ${p.value.toLocaleString("es-ES")} ${p.metric.unit}${p.metric.key === "rm" ? " (1RM est.)" : ""}, antes ${p.prev.toLocaleString("es-ES")}</span>`).join('')}</div>` : ''}
    ${W.goals?.length ? `<div class="prs"><strong>¡Meta conseguida!</strong>${W.goals.map(t => `<span>${esc(EX[t.ex].name)}: ${esc(goalText(t))}</span>`).join('')}</div>` : ''}
    ${celebrateHTML(W.ach)}
    ${W.xp ? levelGainHTML(W.xp[0], W.xp[1]) : ''}
    ${W.session.id !== 'estiramientos' && !W.session.blocks.some(b => b.cool) ? stretchCardHTML(W.log) : ''}
    ${W.log.length && W.session.id !== 'estiramientos' ? `<div class="rpe"><strong>¿Cómo te ha resultado?</strong><span>Tu plan ajusta el volumen de las próximas sesiones según tu respuesta.</span>
      <div class="rpebtns" role="group" aria-label="Esfuerzo de la sesión">${RPE.map(r => `<button class="${W.rpe === r.v ? 'on' : ''}" data-rpe="${r.v}" aria-pressed="${W.rpe === r.v}"><b>${r.name}</b><small>${r.desc}</small></button>`).join('')}</div>
      ${W.rpe ? `<span role="status">${W.rpe === 1 ? 'Anotado. Si sigues encontrándolas fáciles, el plan subirá el volumen.' : W.rpe === 3 ? 'Anotado. Si se repite, el plan bajará el volumen para que recuperes.' : 'Anotado. Vas en el punto justo.'}</span>` : ''}</div>` : ''}
    ${entry ? diaryHTML(entry) : ''}
    <div class="actions"><button class="btn primary" id="home">Volver al inicio</button>${W.log.length ? `<button class="btn" type="button" id="simg">Imagen para compartir</button>` : ''}${canCmp ? '<button class="btn" type="button" id="scmp">Comparar con otro día</button>' : ''}<button class="btn" id="prog">Ver mi progreso</button><button class="btn" id="again">Repetir</button></div></div>
  </div></section>`;
  finView = new AnimationView($('#fincv', app), EX[top], { autoplay: true, live: true, touch: true, crop: true });
  // Recién terminado: las cifras suben una detrás de otra
  if (fresh) {
    const k = $$('.fin .kpis > div', app), to = [W.elapsed, nEx, Math.round(vol)];
    k.forEach((x, i) => { rise(x, i * 220); count($('b', x), 0, to[i], 650, i === 0 ? fmtTime : i === 2 ? v => `${Math.round(v).toLocaleString('es-ES')} kg` : v => String(Math.round(v)), i * 220); });
    [...$('.sumbox', app).children].filter(x => !x.matches('.kpis')).forEach((x, i) => rise(x, k.length * 220 + Math.min(i, 4) * 90));
    if (W.xp) playLevel($('.lvgain .lvring', app), W.xp[0], W.xp[1], k.length * 220 + 500);
  }
  $('#simg', app)?.addEventListener('click', () => openCard(cardOfEntry(store.get().history.find(x => x.date === W.entryDate && x.id === W.session.id) || { date: W.entryDate || iso(today()), name: W.session.name, secs: W.elapsed, sets: done, log: W.log }, prs)));
  bindDiary(app, entry);
  $('#scmp', app)?.addEventListener('click', () => { const i = store.get().history.indexOf(entry); W = null; persist(); navigate('comparar=' + i); });
  $('#again', app).onclick = () => startWorkout(W.session, W.mod);
  $('[data-stretch]', app)?.addEventListener('click', () => startWorkout(stretchFromLog(W.log)));
  $$('[data-rpe]', app).forEach(b => b.onclick = () => {
    W.rpe = +b.dataset.rpe;
    const h = store.get().history, e = h.find(x => x.date === W.entryDate && x.id === W.session.id);
    if (e) { e.rpe = W.rpe; store.set({ history: h }); }
    renderSummary(app);
  });
  $('#home', app).onclick = () => { W = null; persist(); navigate('inicio'); };
  $('#prog', app).onclick = () => { W = null; persist(); navigate('progreso'); };
}

let optsOpen = false; // «Opciones» abiertas durante el entreno
function renderLive(app) {
  const tog = (id, ic, label) => `<button class="ptog" id="${id}" type="button" aria-pressed="false" aria-label="${label}" title="${label}">${ICON[ic]}<span>${label}</span></button>`;
  app.innerHTML = `<section class="vivo"><div class="wrap">
    <div class="foco vi-foco">
      <div class="vi-top">
        <button class="fi-b" id="pmin" type="button" aria-label="Salir sin terminar (el entreno queda guardado)" title="Salir sin terminar">${ICON.down}</button>
        <span class="vi-set" id="pset"></span>
        <span class="vi-clock" id="pclock" title="Tiempo total"></span>
        <button class="fi-b" id="popt" type="button" aria-label="Opciones del entreno" title="Opciones" aria-expanded="${optsOpen}" aria-controls="popts">${ICON.sliders}</button>
      </div>
      <div class="vi-bar" aria-hidden="true"><i id="pprog"></i></div>
      <div class="popts" id="popts" role="group" aria-label="Opciones del entreno"${optsOpen ? '' : ' hidden'}>
        ${tog('psound', 'sound', 'Sonido')}${tog('pvoice', 'mic', 'Voz')}${tog('pauto', 'auto', 'Avance auto')}${tog('pgym', 'bolt', 'Modo gimnasio')}<button class="ptog ptempo" id="ptempo" type="button" aria-pressed="false">${ICON.gauge}<span></span></button>
        <button class="ptog" id="pprev" type="button">${ICON.prev}<span>Paso anterior</span></button><button class="ptog" id="pskip" type="button">${ICON.next}<span>Saltar sin guardar</span></button><button class="ptog" id="pend" type="button">${ICON.check}<span>Terminar entreno</span></button>
      </div>
      <div class="fo-fig" id="pstage"><div class="vi-num" id="pcount" aria-live="polite"></div><canvas id="pcanvas"></canvas><div class="tempobar" id="ptbar" hidden aria-hidden="true"></div></div>
      <div class="vi-txt" id="ptxt">
        <h1 id="pname"></h1>
        <p class="fo-sub" id="psub"></p>
        <button class="fo-sub vi-edit" id="pedit" type="button" aria-controls="plog"><span></span>${ICON.pencil}</button>
        <div id="pnew"></div>
        <div class="logrow" id="plog" hidden></div>
      </div>
    </div>
    <div class="vi-mas">
      <div class="pswap panel" id="pswap" hidden></div>
      <div id="prec"></div>
      <div id="pghost"></div>
      <p class="vi-hint" id="phint"></p>
      <p class="vi-hint" id="pup"></p>
      <div class="notebox" id="pnote"></div>
    </div>
    <div class="pdock vi-dock">
      <button class="btn primary" id="pextra"></button>
      <div class="vi-row"><button id="pplay" type="button"></button><button id="pnext" type="button"></button><button id="plist" type="button" aria-haspopup="dialog">Lista</button></div>
    </div>
  </div></section>`;
  document.documentElement.classList.add('inlive');

  const el = id => $('#' + id, app);
  const recs = {}; // mejor serie de cada ejercicio (se recalcula al apuntar otra)
  let shown = -1; // paso que se ve ahora (-1: aún ninguno)
  let beaten = null, recNow = ''; // récord recién batido, a la vista durante el descanso
  // El récord recién batido va a la vista; la marca a superar, en los detalles
  const setRec = h => { if (recNow !== h) { recNow = h; const nuevo = h && h === beaten?.html; el('pnew').innerHTML = nuevo ? h : ''; el('prec').innerHTML = nuevo ? '' : h; if (nuevo) playRecord(el('pnew')); } };
  const ghosts = {}; // «hace un mes» de cada ejercicio, calculado una vez
  let tbar = null;
  const view = new AnimationView(el('pcanvas'), EX[W.steps.find(s => s.kind === 'work').ex], {
    autoplay: true, live: true, touch: true, crop: true, room: roomFor(null, el('ptbar')), onTick: () => tbar?.(),
    onRep: n => {
      const s = W.steps[W.idx];
      if (s.kind !== 'work' || s.mode !== 'reps') return;
      W.reps = s.amap ? n : Math.min(n, s.reps); // al fallo se sigue contando y la terminas tú
      paint();
      if (s.amap) { if (n === s.reps) beep(1320, .2); say(String(n), { ifIdle: true }); return; }
      if (W.reps < s.reps) say(String(W.reps), { ifIdle: true });
      if (W.reps >= s.reps && W.auto) { beep(1320, .2); setTimeout(() => { if (W && W.steps[W.idx] === s) next(); }, 600); }
    },
  });

  tbar = tempoBar(el('ptbar'), view, ph => beep(ph.k === 'fuerza' ? 990 : ph.k === 'aguanta' ? 760 : 560, .06));

  function show() {
    const s = W.steps[W.idx], from = shown; shown = W.idx;
    view.setTempo(s.kind === 'work' && s.mode === 'reps' ? tempoPref() || (s.slow ? '3-1-1' : '') : '');
    const exId = s.kind === 'work' ? s.ex : s.next;
    if (exId && view.ex.id !== exId) view.set(EX[exId]);
    view.restart();
    view.speed = s.kind === 'rest' ? .6 : 1;
    el('pstage').classList.toggle('resting', s.kind === 'rest');
    el('pswap').hidden = true;
    if (exId) noteWidget(el('pnote'), exId); else el('pnote').innerHTML = '';
    anota(!!(W.cur && (s.mini || s.amap))); // en las series al fallo hay que apuntar cuántas
    el('plog').innerHTML = W.cur ? `<div class="stepper"><span>Reps hechas</span><button class="icon sm" data-adj="reps" data-d="-1" aria-label="Una rep menos">−</button><b id="lreps"></b><button class="icon sm" data-adj="reps" data-d="1" aria-label="Una rep más">+</button></div>
      ${W.cur.kg != null ? `<div class="stepper"><span>Peso</span><button class="icon sm" data-adj="kg" data-d="-1" aria-label="Menos peso">−</button><b id="lkg"></b><button class="icon sm" data-adj="kg" data-d="1" aria-label="Más peso">+</button></div>` : ''}
      ${W.cur.kg != null && usesBar(s.ex) ? '<div id="pplates"></div>' : ''}
      ${s.mini ? `<p class="sugg">${s.tech === 'drop' ? 'Baja el peso y sigue sin descansar.' : 'Mismo peso.'} Haz las que puedas con buena técnica y apunta cuántas.</p>` : s.tech ? `<p class="sugg">${s.tech === 'fail' ? 'Hoy esta serie va al fallo: sigue hasta que no salga otra bien hecha y apunta cuántas.' : `Serie especial: ${specialName(s.tech).toLowerCase()}. Al guardarla viene lo mejor.`}</p>` : ''}
      ${!s.mini && W.cur.kg != null && W.kg[s.ex] == null && W.sugg[s.ex]?.why ? `<p class="sugg${W.sugg[s.ex].dir > 0 ? ' up' : W.sugg[s.ex].dir < 0 ? ' down' : ''}">${esc(W.sugg[s.ex].why)}</p>` : ''}
      ${s.set === 1 && !s.mini && W.sugg[s.ex]?.dir !== -1 && (W.plats ??= plateaus(store.get().history)).some(p => p.id === s.ex) ? `<p class="sugg">Llevas ${W.plats.find(p => p.id === s.ex).n} sesiones sin superar tu marca aquí. En Progreso tienes ideas para desatascarte.</p>` : ''}
      ${W.cur.kg && s.set === 1 && !s.mini ? warmupHTML(s.ex, W.cur.kg, s.reps) : ''}` : '';
    $$('[data-warm]', app).forEach(b => b.onclick = () => { b.classList.toggle('on'); b.textContent = b.classList.contains('on') ? 'Hecha ✓' : 'Hecha'; });
    paint();
    // Cada paso entra desde su lado: el siguiente por la derecha, el anterior por la izquierda
    if (from >= 0 && from !== shown) an(el('ptxt'), [{ transform: `translateX(${from < shown ? 44 : -44}px)`, opacity: 0 }, { transform: 'none', opacity: 1 }], 300);
  }

  // Repeticiones y peso de la serie: se abren al tocar «8 repeticiones con 62,5 kg»
  function anota(on) { el('plog').hidden = !on || !W.cur; el('pedit').setAttribute('aria-expanded', !el('plog').hidden); }

  // Lo que se puede cambiar en este paso
  const canSwap = s => s.kind === 'work' && !s.round && !s.mini;
  const otras = (s, now) => { const b = [canSwap(s) && ['swap', 'Otro ejercicio'], canSwap(s) && techable(s) && ['tech', techOf(s.ex) ? specialName(techOf(s.ex)) : 'Serie especial'], pending(W.steps, W.idx) && ['ord', 'El orden']].filter(Boolean); return b.length > 1 ? `<div class="vi-otras" role="group" aria-label="Qué cambiar">${b.map(([k, t]) => `<button type="button" data-otra="${k}" aria-pressed="${k === now}">${esc(t)}</button>`).join('')}</div>` : ''; };
  const ABRE = { swap: () => openSwap(), tech: () => openTech(), ord: () => openOrder() };
  function abreCaja(box) {
    box.hidden = false; box.scrollIntoView({ block: 'start', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
    $('#pswapno', box).onclick = () => { box.hidden = true; scrollTo(0, 0); };
    $$('[data-otra]', box).forEach(b => b.onclick = () => ABRE[b.dataset.otra]());
  }

  // Serie especial en la última serie del ejercicio actual (solo para hoy)
  const items0 = W.session.blocks.flatMap(b => b.items || []);
  const techOf = id => W.steps.find(x => x.ex === id && x.tech)?.tech || '';
  const techable = s => s.mode === 'reps' && !s.superset && !s.round && !s.mini && canSpecial(s.ex, 'fail');
  function openTech() {
    const s = W.steps[W.idx], box = el('pswap'), now = techOf(s.ex);
    W.running = false; paint();
    box.innerHTML = `${otras(s, 'tech')}<div class="fpickhead"><strong>Última serie de ${esc(EX[s.ex].name)}</strong><button class="btn small" id="pswapno" type="button">Cancelar</button></div>
      <p class="small muted">Para exprimir la última serie. Con una por ejercicio basta, y mejor no a diario. ¿Qué es cada una? ${['drop', 'fail', 'pause'].filter(k => canSpecial(s.ex, k)).map(k => gl({ drop: 'descendente', fail: 'fallo', pause: 'descansopausa' }[k])).join(' · ')}.${needsSpotter(s.ex) ? ' Con barra, usa los topes de seguridad o pide que te ayuden.' : ''}</p>
      <div class="list">${[['', { name: 'Normal', desc: 'Las repeticiones previstas y listo.' }], ...Object.entries(SPECIAL).filter(([k]) => canSpecial(s.ex, k))].map(([k, t]) => `<button class="row${k === now ? ' on' : ''}" type="button" data-tech="${k}" aria-pressed="${k === now}"><strong>${esc(t.name)}</strong><span>${esc(t.desc)}</span></button>`).join('')}</div>`;
    abreCaja(box);
    $$('[data-tech]', box).forEach(b => b.onclick = () => {
      const cur = W.cur;
      W.techs = { ...W.techs, [s.ex]: b.dataset.tech };
      W.steps = buildSteps(W.session, W.mod, W.swaps, W.techs, W.order);
      enter(W.idx); if (cur) W.cur = cur; show(); scrollTo(0, 0);
    });
  }
  // Cambiar el orden: adelantar otro ejercicio o dejar este para el final
  function openOrder() {
    const s = W.steps[W.idx], p = pending(W.steps, W.idx), box = el('pswap'); if (!p) return;
    const nm = g => g.rounds ? 'Circuito' : g.exs.map(id => EX[id].name).join(' + '), left = g => g.rounds ? `${g.left} ${g.left === 1 ? 'vuelta' : 'vueltas'}` : `${g.left} ${g.left === 1 ? 'serie' : 'series'}`;
    if (s.kind === 'work') { W.running = false; paint(); }
    box.innerHTML = `${otras(s, 'ord')}<div class="fpickhead"><strong>¿Qué haces ${s.kind === 'rest' ? 'después del descanso' : 'ahora'}?</strong><button class="btn small" id="pswapno" type="button">Cancelar</button></div>
      <p class="small muted">Si la máquina está ocupada, haz otro ejercicio antes. ${esc(nm(p.now))} se queda para después: no pierdes ninguna serie.</p>
      <div class="list">${p.list.map(g => `<button class="row" type="button" data-ord="${g.key}"><strong>${esc(nm(g))}</strong><span>${left(g)}</span></button>`).join('')}
      <button class="row" type="button" data-ord="last"><strong>Dejar ${esc(nm(p.now))} para el final</strong><span>${left(p.now)}${p.now.left < 2 ? '' : ' pendientes'}</span></button></div>`;
    abreCaja(box);
    $$('[data-ord]', box).forEach(b => b.onclick = () => {
      reorder(b.dataset.ord === 'last' ? doLast(W.steps, W.idx) : doNow(W.steps, W.idx, b.dataset.ord));
    });
  }
  function reorder(order) {
    W.order = order;
    W.steps = buildSteps(W.session, W.mod, W.swaps, W.techs, W.order);
    const rem = W.remaining; enter(W.idx);
    if (W.steps[W.idx].kind === 'rest') W.remaining = rem; // el descanso sigue por donde iba
    persist(); show(); announce(); scrollTo(0, 0);
  }
  // Todos los ejercicios, en cualquier momento. El descanso sigue contando; la serie se pausa
  let plan = null;
  function openPlan() {
    if (plan) return;
    let was = W.running;
    if (W.steps[W.idx].kind === 'work') { W.running = false; paint(); }
    plan = planDialog({
      name: W.session.name, kgOf,
      get: () => {
        const s = W.steps[W.idx], p = pending(W.steps, W.idx);
        return { steps: W.steps, idx: W.idx, marks: W.marks, can: p ? p.list.map(g => g.key) : [],
          left: totalSecs(W.steps.slice(W.idx + 1)) + (s.kind === 'rest' || s.mode === 'time' ? W.remaining : 0),
          line: s.kind === 'rest' ? `Descanso: ${fmtTime(W.remaining)}` : was ? 'El ejercicio está en pausa mientras miras la lista.' : 'El entreno está en pausa.' };
      },
      onKeep: () => { was = true; },
      onGo: key => { was = true; reorder(doNow(W.steps, W.idx, key)); },
      onClose: () => { plan = null; if (W && !W.done) { W.running = was; paint(); } el('plist').focus({ preventScroll: true }); },
    });
  }
  el('plist').onclick = openPlan;
  const cierra = () => { optsOpen = false; el('popts').hidden = true; el('popt').setAttribute('aria-expanded', false); };
  el('popt').onclick = () => { if (optsOpen) return cierra(); optsOpen = true; el('popts').hidden = false; el('popt').setAttribute('aria-expanded', true); an(el('popts'), [{ opacity: 0, transform: 'translateY(-8px)' }, { opacity: 1, transform: 'none' }], 180); };
  $('.vivo', app).addEventListener('click', e => { if (optsOpen && !e.target.closest('#popts,#popt')) cierra(); });
  // Ejercicio previsto en la sesión, si hoy lo has cambiado por otro
  function origOf(id) {
    const back = Object.fromEntries(Object.entries(W.swaps || {}).map(([a, b]) => [b, a]));
    let o = id; for (let i = 0; i < 3 && back[o] && back[o] !== id && !items0.some(x => x.ex === o); i++) o = back[o];
    return o;
  }

  // Cambiar el ejercicio actual por una alternativa (solo hoy o siempre)
  function openSwap() {
    const s = W.steps[W.idx], box = el('pswap'), alts = alternatives(s.ex, 6);
    W.running = false; paint();
    const orig = origOf(s.ex);
    box.innerHTML = `${otras(s, 'swap')}<div class="fpickhead"><strong>Cambiar ${esc(EX[s.ex].name)}</strong><button class="btn small" id="pswapno" type="button">Cancelar</button></div>
      ${orig && orig !== s.ex ? `<p class="small muted">Hoy lo haces en lugar de ${esc(EX[orig].name)}.</p>` : s.painFrom ? `<p class="small muted">Va en lugar de ${esc(EX[s.painFrom].name)}, por tu molestia en ${esc(ZONES[s.painZone].de)}.</p>` : ''}
      <p class="small muted">Si la máquina está ocupada o no tienes el material. Se cambia en todas las series que quedan de este ejercicio.</p>
      <div class="list">${alts.map(a => `<button class="row" type="button" data-swap="${a.ex.id}"><strong>${esc(a.ex.name)}</strong><span>${esc(a.why)} · ${esc(equipText(a.ex))}</span></button>`).join('')}</div>
      <label class="fauto"><input type="checkbox" id="pswapall"><span>Usarlo siempre en lugar de ${esc(EX[s.ex].name)}, en todas mis sesiones</span></label>`;
    abreCaja(box);
    $$('[data-swap]', box).forEach(b => b.onclick = () => {
      const to = b.dataset.swap, from = s.ex;
      W.swaps = { ...W.swaps, [from]: to };
      if ($('#pswapall', box).checked) saveSwap(from, to);
      // Sin historial del nuevo ejercicio: peso equivalente aproximado (barra ↔ mancuernas)
      const kg0 = W.cur?.kg, hasHist = store.get().history.some(h => (h.log || []).some(x => x.ex === to && x.kg));
      if (kg0 && isWeighted(to) && !hasHist && W.kg[to] == null) {
        const bar = x => EX[x].equip.includes('barra'), f = bar(from) && !bar(to) ? .4 : !bar(from) && bar(to) ? 2.4 : 1;
        const stp = bar(to) ? 2.5 : 1;
        W.kg[to] = Math.max(stp, Math.round(kg0 * f / stp) * stp);
      }
      W.steps = buildSteps(W.session, W.mod, W.swaps, W.techs, W.order);
      enter(W.idx); show(); scrollTo(0, 0);
    });
  }

  // Manos libres: qué toca ahora, dicho en voz alta
  function announce() {
    if (!voiceOn()) return;
    const s = W.steps[W.idx];
    if (s.kind === 'rest') {
      const nx = W.steps[W.idx + 1], ex = nx && EX[nx.ex];
      return say(`Descanso, ${secsWords(s.secs)}.${ex ? ` Después, ${ex.name}${nx.mode === 'reps' ? `, ${nx.reps} repeticiones` : ''}.` : ''}`);
    }
    const ex = EX[s.ex];
    if (s.mini) return say(`${SPECIAL[s.tech].part} ${s.set} de ${s.of}. ${s.tech === 'drop' && W.cur?.kg ? `Baja a ${kgWords(W.cur.kg)} y sigue.` : 'Mismo peso.'} Las que puedas.`);
    const what = s.mode === 'reps' ? `${s.reps} repeticiones${W.cur?.kg ? `, con ${kgWords(W.cur.kg)}` : ''}${s.amap ? '. Al fallo: haz todas las que puedas' : ''}` : `${secsWords(s.secs).replace(/^u/, 'U')}. ¡Ya!`;
    say(`${ex.name}. ${s.round ? 'Vuelta' : 'Serie'} ${s.set} de ${s.of}${s.superset ? `, ${s.superset.label.toLowerCase()}` : ''}. ${what}`);
  }

  // El número gigante de detrás de la figura: repeticiones o segundos
  let dicho = '';
  const numero = x => { x = String(x); if (dicho === x) return; dicho = x; el('pcount').innerHTML = `<b style="--n:${x.length}">${x}</b>`; };
  const cuenta = s => { const t = Math.max(0, Math.ceil(s)); return t < 60 ? t : fmtTime(t); };

  function paint() {
    const s = W.steps[W.idx], ex = EX[s.kind === 'work' ? s.ex : s.next];
    view.playing = W.running;
    el('pprog').style.width = (W.idx / W.steps.length * 100) + '%';
    el('pclock').textContent = fmtTime(W.elapsed);
    const press = (id, on) => { el(id).setAttribute('aria-pressed', !!on); el(id).classList.toggle('on', !!on); };
    press('psound', store.get().sound); press('pauto', W.auto); press('pgym', gymPref());
    el('pvoice').hidden = !voiceSupported(); press('pvoice', voiceOn());
    { const t = tempoPref(), can = s.kind !== 'work' || (s.mode === 'reps' && canTempo(ex)), b = el('ptempo'); press('ptempo', t && can); b.hidden = !can; b.lastChild.textContent = t || 'Ritmo'; b.setAttribute('aria-label', `Ritmo de las repeticiones: ${t || 'normal'}. Toca para cambiar`); b.title = 'Ritmo de las repeticiones: frenar, aguantar y hacer fuerza'; }
    el('pplay').textContent = W.running ? 'Pausa' : 'Seguir';
    const cambia = canSwap(s) || !!pending(W.steps, W.idx);
    el('pnext').textContent = s.kind === 'rest' ? 'Saltar' : cambia ? 'Cambiar' : 'Saltar'; el('pnext').dataset.k = s.kind === 'rest' || !cambia ? 'salta' : 'cambia';
    el('pskip').hidden = s.kind === 'rest'; el('pstage').classList.toggle('parado', !W.running);
    el('pplay').classList.toggle('paused', !W.running);
    el('pprev').disabled = W.idx === 0;
    if (W.cur) { $('#lreps', app).textContent = W.cur.reps; const k = $('#lkg', app); if (k) k.textContent = `${W.cur.kg.toLocaleString('es-ES')} kg`; const pp = $('#pplates', app); if (pp) pp.innerHTML = plateHTML(W.cur.kg); }
    if (s.kind === 'rest') {
      const nx = W.steps[W.idx + 1];
      el('pset').textContent = nx && !nx.mini && nx.set > 1 ? `Viene la ${nx.round ? 'vuelta' : 'serie'} ${nx.set} de ${nx.of}` : 'Siguiente ejercicio';
      el('pname').textContent = s.mini ? 'Descanso-pausa' : 'Descansa';
      el('psub').textContent = ex && nx ? `Después, ${ex.name}: ${nx.mode === 'reps' ? `${nx.reps} repeticiones` : `${nx.secs} segundos`}` : '';
      el('pedit').hidden = true; el('psub').hidden = false;
      numero(cuenta(W.remaining));
      el('phint').textContent = ''; el('pup').textContent = '';
      el('pextra').textContent = '15 s más';
      el('pextra').className = 'btn';
      el('pghost').innerHTML = ''; setRec(beaten?.at === W.idx ? beaten.html : '');
    } else {
      const rk = s.ex + W.log.length, now = W.cur ? { reps: W.cur.reps, kg: W.cur.kg } : { secs: s.secs };
      const rh = s.round || s.mini ? '' : recordHTML(s.ex, now, rk in recs ? recs[rk] : recs[rk] = bestSet(s.ex, W.log));
      setRec(rh);
      const gh = s.mini ? '' : ghostHTML(s.ex, s.set, W.cur ? { reps: W.cur.reps, kg: W.cur.kg } : null, ghosts[s.ex] ??= monthAgo(s.ex));
      if (el('pghost').innerHTML !== gh) el('pghost').innerHTML = gh;
      el('pset').textContent = s.mini ? `${SPECIAL[s.tech].part} ${s.set} de ${s.of} · ${specialName(s.tech)}` : `${s.round ? 'Vuelta' : 'Serie'} ${s.set} de ${s.of}${s.superset ? ` · ${s.superset.label}, ejercicio ${s.superset.k + 1} de ${s.superset.n}` : ''}${s.tech ? ` · ${specialName(s.tech)}` : ''}`;
      el('pname').textContent = ex.name;
      numero(s.mode === 'reps' ? W.reps : cuenta(W.remaining));
      el('pedit').hidden = !W.cur; el('psub').hidden = !!W.cur;
      if (W.cur) el('pedit').firstElementChild.textContent = `${W.cur.reps}${s.amap ? ' o más' : ''} ${W.cur.reps === 1 && !s.amap ? 'repetición' : 'repeticiones'}${W.cur.kg ? ` con ${W.cur.kg.toLocaleString('es-ES')} kg` : ''}`;
      else el('psub').textContent = `${s.secs} segundos`;
      el('phint').textContent = ex.tips[0] || '';
      el('pextra').innerHTML = s.mode === 'reps' ? 'Serie hecha' : 'Terminar ya';
      el('pextra').className = 'btn primary';
    }
    if (s.kind === 'work') {
      const up = W.steps.slice(W.idx + 1).find(x => x.kind === 'work'), direct = W.steps[W.idx + 1]?.kind === 'work' && !W.steps[W.idx + 1].round;
      const upTxt = up ? `${direct ? 'Sin descanso, después' : 'Después'}: ${EX[up.ex].name}${up.mini ? ` (${SPECIAL[up.tech].part.toLowerCase()} ${up.set})` : ''}, ${up.mode === 'reps' ? up.reps + ' repeticiones' : up.secs + ' segundos'}` : 'Es el último paso de la sesión';
      if (el('pup').textContent !== upTxt) el('pup').textContent = upTxt;
    }
  }

  function next(log = true, timeUp = false) {
    const s = W.steps[W.idx], saved = log && s.kind === 'work', best = saved && !s.round && !s.mini ? bestSet(s.ex, W.log) : null, n = W.log.length;
    if (log) record();
    if (W.idx >= W.steps.length - 1) return finish();
    enter(W.idx + 1);
    const set = W.log[n], html = best && set ? newRecordHTML(s.ex, set, best) : '';
    beaten = html ? { at: W.idx, html } : null;
    beep(W.steps[W.idx].kind === 'work' ? 990 : 660, .18);
    show(); announce();
    if (saved) doneFx();
    else if (timeUp) goFx();
  }
  // Serie guardada: marca de hecho sobre el botón
  function doneFx() {
    const b = el('pextra'), f = flash($('.pdock', app), 'okfx', TICK, 380);
    if (f) { f.style.cssText = `left:${b.offsetLeft}px;top:${b.offsetTop}px;width:${b.offsetWidth}px;height:${b.offsetHeight}px`; drawPath($('.tick path', f), 260); }
    an(b, [{ transform: 'none' }, { transform: 'scale(.95)' }, { transform: 'none' }], 240);
  }
  // Se acaba el descanso: el texto se enciende un momento para verla desde lejos
  function goFx() {
    const s = W.steps[W.idx]; if (s.kind !== 'work') return;
    const f = flash(el('ptxt'), 'gofx', `<strong>${s.mini ? '¡Sigue!' : s.round ? `¡A por la vuelta ${s.set}!` : s.set === 1 ? `¡Vamos con ${esc(EX[s.ex].name)}!` : `¡A por la serie ${s.set}!`}</strong>`, 900);
    an(f?.firstChild, [{ transform: 'scale(.8)' }, { transform: 'none' }], 380, { easing: POP });
  }
  function finish() {
    say('Entrenamiento terminado. ¡Buen trabajo!');
    W.done = true;
    W.doneSets = W.log.filter(s => !s.mini).length;
    const entry = { date: iso(today()), id: W.session.id, name: W.session.name, secs: Math.round(W.elapsed), sets: W.doneSets, log: W.log, ...(W.session.home ? { home: true } : {}) };
    W.prs = newRecords(entry, store.get().history);
    W.entryDate = entry.date; W.rpe = null;
    // Unos estiramientos justo después de otro entreno no cuentan como otra sesión
    const extra = W.session.id === 'estiramientos' && store.get().history.some(h => h.date === entry.date);
    const xp0 = evaluate().xp;
    if (W.log.length && !extra) store.addHistory(entry);
    W.goals = checkTargets();
    W.ach = W.log.length ? syncAchievements() : null;
    W.xp = W.log.length && !extra ? [xp0, evaluate().xp] : null;
    persist();
    clearInterval(timer);
    gymLook(false);
    document.documentElement.classList.remove('inlive');
    renderSummary(app, true);
  }

  el('pplay').onclick = () => { W.running = !W.running; paint(); };
  el('pnext').onclick = () => { if (el('pnext').dataset.k === 'salta') next(false); else if (!el('pswap').hidden) { el('pswap').hidden = true; scrollTo(0, 0); } else ABRE[canSwap(W.steps[W.idx]) ? 'swap' : 'ord'](); };
  el('pskip').onclick = () => { cierra(); next(false); };
  el('pedit').onclick = () => { anota(el('plog').hidden); if (!el('plog').hidden) rise(el('plog'), 0, 8); };
  el('plog').onclick = e => {
    const b = e.target.closest('[data-adj]'); if (!b || !W.cur) return;
    const d = +b.dataset.d;
    if (b.dataset.adj === 'reps') W.cur.reps = Math.max(0, Math.min(100, W.cur.reps + d));
    else {
      const stp = EX[W.steps[W.idx].ex].equip.some(q => q === 'barra' || q === 'polea' || q === 'maquina') ? 2.5 : 1; W.cur.kg = Math.max(0, Math.round((W.cur.kg + d * stp) * 10) / 10);
      const wb = $('#fwarm', app), st = W.steps[W.idx];
      if (wb && st.set === 1) { wb.outerHTML = warmupHTML(st.ex, W.cur.kg, st.reps, wb.open); $$('[data-warm]', app).forEach(x => x.onclick = () => { x.classList.toggle('on'); x.textContent = x.classList.contains('on') ? 'Hecha ✓' : 'Hecha'; }); }
    }
    paint();
  };
  el('pprev').onclick = () => { cierra(); enter(W.idx - 1); show(); announce(); };
  el('pend').onclick = finish;
  el('ptempo').onclick = () => { setTempoPref(nextTempo(tempoPref())); const s = W.steps[W.idx]; if (s.kind === 'work') view.setTempo(tempoPref()); paint(); };
  el('pmin').onclick = () => { W.running = false; persist(); navigate('inicio'); };
  el('psound').onclick = () => { store.set({ sound: !store.get().sound }); paint(); };
  el('pvoice').onclick = () => { setVoice(!voiceOn()); paint(); if (voiceOn()) setTimeout(announce, 900); };
  el('pauto').onclick = () => { W.auto = !W.auto; paint(); };
  el('pgym').onclick = () => { const on = !gymPref(); setGym(on); gymLook(on); paint(); if (on) announce(); };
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
      if (after !== before && after <= 3 && after > 0) { pulse(el('pcount'), 1.35, 420); if (voiceOn()) say(String(after)); else beep(740, .1); }
      else if (after !== before && after === 10 && s.secs > 20) say('Diez segundos');
      else if (after !== before && s.kind === 'work' && s.secs >= 30 && after === Math.ceil(s.secs / 2)) say('Mitad');
      // Si estabas mirando la lista cuando acaba el descanso, el ejercicio te espera en pausa
      if (W.remaining <= 0) { next(true, s.kind === 'rest'); if (plan && !W.done) { W.running = false; paint(); } plan?.tick(); return; }
    }
    paint(); plan?.tick();
  }, 200);

  gymLook(gymPref());
  show();
  if (W.announce) { W.announce = false; announce(); }
  return () => { clearInterval(timer); plan?.destroy(); plan = null; finView?.destroy(); finView = null; gymLook(false); document.documentElement.classList.remove('inlive'); if (W && !W.done) W.running = false; };
}
