// Formatos (#formatos): EMOM, AMRAP y Tabata con tu récord en cada uno, y crear los tuyos.
import { openCard, cardOfEntry } from './card.js';
import { EX } from '../data/exercises.js';
import { AnimationView } from '../anim/view.js';
import { KINDS, allFormats, formatById, choices, saveFormat, removeFormat, safeItems, lengthOf, at, repsPerRound, scoreText, attempts, best, ROUNDS, WORK } from '../logic/formats.js';
import { store } from '../logic/store.js';
import { newId } from '../logic/custom.js';
import { syncAchievements } from '../logic/achievements.js';
import { keepAwake } from '../logic/gym.js';
import { celebrateHTML } from './achievements.js';
import { startWorkout, beep, unlockAudio } from './player.js';
import { stretchCardHTML, stretchFromLog } from './stretchcard.js';
import { gl } from './gloss.js';
import { diaryHTML, bindDiary } from './diary.js';
import { ICON } from './icons.js';
import { esc, $, $$, fmtTime, iso, today, parseISO } from '../util.js';

const KEY = 'forja.formato';
const PREP = 5;
let R = null;      // en curso: { f, acc, t0, fails, idx, reps, cue }
let done = null;   // recién terminado
let draft = null;  // creando uno
let kind = 'todos';
export const showKind = k => { kind = k; };
try { R = JSON.parse(localStorage.getItem(KEY)); if (R && !(R.f?.items?.length && R.f.items.every(i => EX[i.ex]))) R = null; if (R) R.t0 = null; } catch { R = null; }

// Segundos desde el inicio (negativos durante la cuenta atrás)
const el = () => R.acc + (R.t0 ? (Date.now() - R.t0) / 1000 : 0);
const persist = () => { try { if (R) localStorage.setItem(KEY, JSON.stringify({ ...R, acc: el(), t0: null })); else localStorage.removeItem(KEY); } catch {} };
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden' && R) persist(); });
const itemText = (f, i) => f.kind === 'tabata' ? EX[i.ex].name : `${i.reps} × ${EX[i.ex].name}`;
const perOf = f => repsPerRound(f);

export function render(app) {
  let timer = 0;
  const draw = () => { clearInterval(timer); const on = !!R; document.documentElement.classList.toggle('infmt', on); document.documentElement.classList.toggle('inlive', on); keepAwake(on);
    R ? live() : done ? summary() : draft ? editor() : list(); };

  function list() {
    const fs = allFormats().filter(f => kind === 'todos' || f.kind === kind);
    app.innerHTML = `<section class="wrap pad formats">
      <header class="phead2"><span class="ctype">Contra el reloj</span><h1>Formatos</h1></header>
      <div class="seg fkinds" role="group" aria-label="Formato">${[['todos', 'Todos'], ...Object.entries(KINDS).map(([k, v]) => [k, v.name])].map(([k, n]) => `<button type="button" data-kind="${k}" class="${k === kind ? 'on' : ''}" aria-pressed="${k === kind}">${n}</button>`).join('')}</div>
      ${kind === 'todos' ? '<p class="lead">Entrenos cortos con marca: cada vez que repites uno, intentas superar la tuya. ¿Qué es ' + ['emom', 'amrap', 'tabata'].map(k => gl(k)).join(', ') + '?</p>' : `<p class="lead"><b>${esc(KINDS[kind].full)}.</b> ${esc(KINDS[kind].desc)}</p>`}
      <div class="fmgrid">${fs.map(f => { const b = best(f.id), n = attempts(f.id).length; return `<article class="card2 fmcard">
        <span class="fmk ${f.kind}">${KINDS[f.kind].name} · ${f.kind === 'tabata' ? 4 : f.mins} min</span><h2>${esc(f.name)}</h2>
        <p class="muted small">${esc(KINDS[f.kind].full)}</p>
        <ul class="fmitems">${f.items.map(i => `<li>${esc(itemText(f, i))}</li>`).join('')}</ul>
        <p class="fmbest">${b ? `${ICON.trend}<span>Tu récord: <b>${esc(scoreText(f.kind, b.fmt.score, b.fmt.per))}</b> · ${n} ${n === 1 ? 'vez' : 'veces'}</span>` : '<span class="muted">Aún sin marca</span>'}</p>
        <div class="actions"><button class="btn primary" type="button" data-start="${esc(f.id)}">${ICON.play}Empezar</button>${f.custom ? `<button class="btn" type="button" data-del="${esc(f.id)}">Borrar</button>` : ''}</div></article>`; }).join('')}
        <button class="newcard" type="button" id="fmnew"><strong>Crear el tuyo</strong><span>Elige formato, minutos y ejercicios.</span></button></div></section>`;
    $$('[data-kind]', app).forEach(b => b.onclick = () => { kind = b.dataset.kind; draw(); });
    $$('[data-start]', app).forEach(b => b.onclick = () => begin(formatById(b.dataset.start)));
    $$('[data-del]', app).forEach(b => b.onclick = () => { if (confirm('¿Borrar este entreno? Tus marcas se quedan en el historial.')) { removeFormat(b.dataset.del); draw(); } });
    $('#fmnew', app).onclick = () => { draft = { kind: kind === 'todos' ? 'amrap' : kind, name: '', mins: 10, items: [{ ex: 'sentadilla', reps: 12 }, { ex: 'flexiones', reps: 8 }] }; draw(); scrollTo(0, 0); };
  }

  function editor() {
    const d = draft, opts = choices(d.kind), tab = d.kind === 'tabata';
    d.items.forEach(i => { if (!opts.some(o => o.id === i.ex)) i.ex = opts[0].id; });
    app.innerHTML = `<section class="wrap pad formats"><button class="link exback" type="button" id="edno">‹ Formatos</button>
      <header class="phead2"><h1>Crear el tuyo</h1></header>
      <form class="card2 fmform" id="edf">
        <div class="seg" role="group" aria-label="Formato">${Object.entries(KINDS).map(([k, v]) => `<button type="button" data-k="${k}" class="${k === d.kind ? 'on' : ''}" aria-pressed="${k === d.kind}">${v.name}</button>`).join('')}</div>
        <p class="muted small">${esc(KINDS[d.kind].desc)}</p>
        <label class="nf wide"><span>Nombre</span><input id="edname" maxlength="40" value="${esc(d.name)}" placeholder="Ej.: Diez minutos de garaje"></label>
        ${tab ? '' : `<label class="nf"><span>Minutos</span><input id="edmins" type="number" inputmode="numeric" min="3" max="45" value="${d.mins}"></label>`}
        <div class="edrows">${d.items.map((i, k) => `<div class="edrow"><select data-ex="${k}" aria-label="Ejercicio ${k + 1}">${opts.map(o => `<option value="${o.id}" ${o.id === i.ex ? 'selected' : ''}>${esc(o.name)}</option>`).join('')}</select>
          ${tab ? '' : `<input data-reps="${k}" type="number" inputmode="numeric" min="1" max="100" value="${i.reps || 10}" aria-label="Repeticiones del ejercicio ${k + 1}"><span>reps</span>`}
          ${d.items.length > 1 ? `<button class="pround" type="button" data-rm="${k}" aria-label="Quitar ejercicio ${k + 1}">${ICON.x}</button>` : ''}</div>`).join('')}</div>
        ${d.items.length < (tab ? 4 : 6) ? `<button class="btn" type="button" id="edadd">${ICON.plus}Añadir ejercicio</button>` : ''}
        <button class="btn primary wide" type="submit">Guardar</button></form></section>`;
    const read = () => { d.name = $('#edname', app).value.trim(); if ($('#edmins', app)) d.mins = Math.min(45, Math.max(3, parseInt($('#edmins', app).value) || 10));
      $$('[data-ex]', app).forEach(s => d.items[+s.dataset.ex].ex = s.value); $$('[data-reps]', app).forEach(s => d.items[+s.dataset.reps].reps = Math.min(100, Math.max(1, parseInt(s.value) || 10))); };
    $('#edno', app).onclick = () => { draft = null; draw(); };
    $$('[data-k]', app).forEach(b => b.onclick = () => { read(); d.kind = b.dataset.k; if (d.kind === 'tabata') d.items = d.items.slice(0, 4); draw(); });
    $$('[data-rm]', app).forEach(b => b.onclick = () => { read(); d.items.splice(+b.dataset.rm, 1); draw(); });
    $('#edadd', app)?.addEventListener('click', () => { read(); d.items.push({ ex: 'crunch', reps: 10 }); draw(); });
    $('#edf', app).onsubmit = e => { e.preventDefault(); read();
      saveFormat({ id: newId('fmt'), custom: true, kind: d.kind, name: d.name || `Mi ${KINDS[d.kind].name}`, mins: d.kind === 'tabata' ? 4 : d.mins, items: d.items.map(i => d.kind === 'tabata' ? { ex: i.ex } : { ex: i.ex, reps: i.reps || 10 }) });
      kind = d.kind; draft = null; draw(); scrollTo(0, 0); };
  }

  function begin(f0) {
    const f = safeItems(f0);
    if (!f.items.length) { alert('Con tus molestias marcadas no queda ningún ejercicio seguro en este entreno.'); return; }
    unlockAudio(); done = null;
    R = { f, acc: -PREP, t0: Date.now(), fails: [], idx: 0, reps: [], cue: '' };
    persist(); draw(); scrollTo(0, 0);
  }

  function live() {
    const f = R.f, per = perOf(f), rec = best(f.id);
    app.innerHTML = `<section class="play live2 fmlive"><div class="wrap">
      <div class="ptop"><button class="pround" id="fmq" type="button" aria-label="Salir sin terminar (queda en pausa)">${ICON.down}</button>
        <div class="ptitle"><span class="ctype">${KINDS[f.kind].name}</span><strong>${esc(f.name)}</strong></div>
        <span class="clock" id="fmtot" title="Tiempo restante"></span><button class="btn small pendbtn" id="fmend" type="button">Terminar</button></div>
      <div class="pbar" aria-hidden="true"><i id="fmprog"></i></div>
      ${f.changed ? '<p class="sugg down">Hemos cambiado ejercicios que cargan la zona con molestias.</p>' : ''}
      <div class="pgrid"><div class="stage big" id="fmstage"><canvas id="fmcv"></canvas></div>
      <div class="pside"><div class="pcard"><div class="pmain"><p class="pset" id="fmset"></p><h1 id="fmname"></h1><p class="muted fmnext" id="fmnext"></p></div>
        <div class="pring"><svg viewBox="0 0 120 120" aria-hidden="true"><circle class="rt" cx="60" cy="60" r="52"/><circle class="rv" id="fmring" cx="60" cy="60" r="52" pathLength="100"/></svg><div class="count" id="fmcount"></div></div></div>
        ${f.kind === 'amrap' ? `<ul class="fmlist" id="fmlist">${f.items.map(i => `<li>${esc(itemText(f, i))}</li>`).join('')}</ul>` : ''}
        ${f.kind === 'tabata' ? `<div class="logrow"><div class="stepper"><span id="fmrl">Reps de esta ronda</span><button class="icon sm" type="button" data-r="-1" aria-label="Una menos">−</button><b id="fmr">0</b><button class="icon sm" type="button" data-r="1" aria-label="Una más">+</button></div></div>` : ''}
        ${rec ? `<p class="hint">Tu récord: ${esc(scoreText(f.kind, rec.fmt.score, rec.fmt.per))}</p>` : ''}
        <div class="pdock">${f.kind === 'tabata' ? '' : '<button class="btn primary wide" id="fmgo" type="button"></button>'}
          <div class="ctrls">${f.kind === 'amrap' ? `<button class="pround big" id="fmback" type="button" aria-label="Deshacer el último">${ICON.prev}</button>` : ''}<button class="pplay" id="fmplay" type="button"></button></div></div>
      </div></div></div></section>`;
    const $i = id => $('#' + id, app), n = f.items.length;
    const view = new AnimationView($i('fmcv'), EX[f.items[0].ex], { autoplay: true, live: true, touch: true });
    let slot = 0;
    const paint = () => {
      if (!R) return;
      const e = el(), prep = e < 0, s = prep ? at(f, 0) : at(f, e);
      if (s.over) return finish();
      const it = f.kind === 'amrap' ? f.items[R.idx % n] : s.item, playing = !!R.t0;
      if (view.ex.id !== it.ex) view.set(EX[it.ex]);
      view.playing = playing && !prep && s.work;
      $i('fmstage').classList.toggle('resting', !s.work);
      $i('fmtot').textContent = fmtTime(s.total - Math.max(0, e));
      $i('fmprog').style.width = Math.max(0, e) / s.total * 100 + '%';
      $i('fmplay').innerHTML = playing ? `${ICON.pause}<span>Pausa</span>` : `${ICON.play}<span>Seguir</span>`;
      $i('fmplay').classList.toggle('paused', !playing);
      const left = prep ? -e : s.left, big = f.kind === 'amrap' && !prep ? `<b>${Math.floor(R.idx / n)}</b><span>${Math.floor(R.idx / n) === 1 ? 'ronda' : 'rondas'}</span>` : `<b class="t">${fmtTime(left)}</b><span>${prep ? 'empieza en' : s.work ? (f.kind === 'emom' ? 'del minuto' : 'a tope') : 'pausa'}</span>`;
      if ($i('fmcount').innerHTML !== big) $i('fmcount').innerHTML = big;
      $i('fmring').style.strokeDasharray = `${Math.max(0, Math.min(1, prep ? left / PREP : left / s.span)) * 100} 100`;
      $i('fmset').textContent = prep ? 'Prepárate' : f.kind === 'emom' ? `Minuto ${s.k + 1} de ${s.of}` : f.kind === 'tabata' ? `${s.work ? 'Intervalo' : 'Pausa'} ${s.k + 1} de ${s.of}` : `Ronda ${Math.floor(R.idx / n) + 1}`;
      $i('fmname').textContent = itemText(f, it);
      const nx = f.kind === 'amrap' ? f.items[(R.idx + 1) % n] : s.next;
      $i('fmnext').textContent = nx && (n > 1 || !s.work) ? `Después: ${itemText(f, nx)}` : '';
      if (f.kind === 'emom') { const bad = R.fails.includes(s.k); $i('fmgo').disabled = prep; $i('fmgo').className = `btn wide ${bad ? 'primary' : 'light'}`; $i('fmgo').innerHTML = bad ? `${ICON.check}Sí, he llegado` : 'No he llegado en este minuto'; }
      if (f.kind === 'amrap') { $i('fmgo').disabled = prep; $i('fmgo').innerHTML = `${ICON.check}Hecho: ${esc(itemText(f, it))}`; $i('fmback').disabled = !R.idx;
        [...$i('fmlist').children].forEach((li, k) => { li.className = k < R.idx % n ? 'ok' : k === R.idx % n ? 'on' : ''; }); }
      if (f.kind === 'tabata') { slot = s.k; $i('fmr').textContent = R.reps[slot] ?? 0; $i('fmrl').textContent = `Reps del intervalo ${s.k + 1}`; }
      // Avisos: 3-2-1 y cambio de tramo
      const lc = Math.ceil(left), cue = `${prep ? 'p' : s.k ?? 'a'}${s.work ? 'w' : 'r'}`;
      if (playing && R.cue !== cue) { if (R.cue !== '' && !prep) beep(s.work ? 1200 : 600, .3); R.cue = cue; persist(); }
      if (playing && lc <= 3 && lc > 0 && R.tic !== cue + lc) { R.tic = cue + lc; beep(740, .1); }
    };
    paint(); timer = setInterval(paint, 100);
    const stop = () => { R.acc = el(); R.t0 = null; persist(); };
    $i('fmplay').onclick = () => { unlockAudio(); if (R.t0) stop(); else R.t0 = Date.now(); paint(); };
    $i('fmq').onclick = () => { stop(); location.hash = 'entrenar'; };
    $i('fmend').onclick = () => { if (el() < 10) { if (confirm('¿Salir sin guardar?')) { R = null; persist(); draw(); } } else finish(); };
    $i('fmgo')?.addEventListener('click', () => {
      if (f.kind === 'emom') { const k = at(f, Math.max(0, el())).k; R.fails = R.fails.includes(k) ? R.fails.filter(x => x !== k) : [...R.fails, k]; }
      else { R.idx++; if (R.idx % n === 0) beep(1320, .2); }
      persist(); paint();
    });
    $i('fmback')?.addEventListener('click', () => { R.idx = Math.max(0, R.idx - 1); persist(); paint(); });
    $$('[data-r]', app).forEach(b => b.onclick = () => { R.reps[slot] = Math.max(0, (R.reps[slot] ?? 0) + +b.dataset.r); persist(); paint(); });
  }

  // Al acabar se pueden corregir los datos antes de guardar
  function finish() {
    const f = R.f, e = Math.min(el(), lengthOf(f)), n = f.items.length;
    done = { f, secs: Math.round(e), fails: R.fails, idx: R.idx, reps: [...Array(ROUNDS)].map((_, i) => R.reps[i] ?? 0), extra: 0,
      slots: f.kind === 'emom' ? Math.floor(e / 60 + 1e-6) : f.kind === 'tabata' ? Math.min(ROUNDS, Math.floor((e + 10) / 30 + 1e-6)) : 0, n, saved: false };
    beep(500, .7); R = null; persist(); draw(); scrollTo(0, 0);
  }
  const partial = d => { let r = 0; for (let i = 0; i < d.idx; i++) r += d.f.items[i % d.n].reps; return r + d.extra; };
  const score = d => d.f.kind === 'emom' ? d.slots - d.fails.filter(k => k < d.slots).length : d.f.kind === 'tabata' ? d.reps.slice(0, d.slots).reduce((a, b) => a + b, 0) : partial(d);

  function save(d) {
    const f = d.f, log = [], sc = score(d), prev = best(f.id);
    if (f.kind === 'emom') for (let k = 0; k < d.slots; k++) { if (!d.fails.includes(k)) log.push({ ex: f.items[k % d.n].ex, reps: f.items[k % d.n].reps }); }
    if (f.kind === 'amrap') { for (let i = 0; i < d.idx; i++) log.push({ ex: f.items[i % d.n].ex, reps: f.items[i % d.n].reps }); if (d.extra) log.push({ ex: f.items[d.idx % d.n].ex, reps: d.extra }); }
    if (f.kind === 'tabata') for (let k = 0; k < d.slots; k++) { const ex = f.items[k % d.n].ex; if (EX[ex].mode === 'time') log.push({ ex, secs: WORK }); else if (d.reps[k]) log.push({ ex, reps: d.reps[k] }); }
    store.addHistory({ date: iso(today()), id: 'formato:' + f.id, name: f.name, secs: d.secs, sets: log.length, log, fmt: { id: f.id, kind: f.kind, score: sc, per: perOf(f) } });
    d.saved = true; d.prev = prev; d.score = sc; d.log = log; d.entry = attempts(f.id)[0]; d.ach = syncAchievements();
  }

  function summary() {
    const d = done, f = d.f, per = perOf(f), sc = d.saved ? d.score : score(d);
    const step = (id, label, v) => `<div class="stepper"><span>${esc(label)}</span><button class="icon sm" type="button" data-s="${id}" data-d="-1" aria-label="Una menos">−</button><b>${v}</b><button class="icon sm" type="button" data-s="${id}" data-d="1" aria-label="Una más">+</button></div>`;
    const past = attempts(f.id).slice(0, 5);
    app.innerHTML = `<section class="wrap pad formats"><header class="phead2"><span class="ctype">${KINDS[f.kind].name} · ${fmtTime(d.secs)}</span><h1>${esc(f.name)}</h1></header>
      <div class="todaymini fmres"><div><span class="ctype">Tu resultado</span><strong>${esc(scoreText(f.kind, sc, per))}</strong>
        ${d.saved ? `<span class="tm-meta">${!d.prev ? 'Primera marca: ya tienes algo que batir.' : sc > d.prev.fmt.score ? `¡Récord! Antes: ${esc(scoreText(f.kind, d.prev.fmt.score, d.prev.fmt.per))}` : sc === d.prev.fmt.score ? 'Igualas tu récord.' : `Tu récord sigue en ${esc(scoreText(f.kind, d.prev.fmt.score, d.prev.fmt.per))}`}</span>` : ''}</div></div>
      ${d.saved ? `${celebrateHTML(d.ach)}${stretchCardHTML(d.log, { dark: true })}<div class="card2 fmdiary">${diaryHTML(d.entry)}</div>
        ${past.length > 1 ? `<section class="card2"><header><h2>Tus intentos</h2></header><ul class="bestl">${past.map(h => `<li><span>${esc(parseISO(h.date).toLocaleDateString('es-ES', { day: 'numeric', month: 'short' }))}</span><b>${esc(scoreText(f.kind, h.fmt.score, h.fmt.per))}</b></li>`).join('')}</ul></section>` : ''}
        <div class="actions"><button class="btn primary" type="button" id="fmagain">Repetir</button><button class="btn" type="button" id="fmimg">${ICON.image}Imagen</button><button class="btn" type="button" id="fmlistb">Volver a Formatos</button></div>`
      : `<section class="card2"><header><h2>¿Es correcto?</h2></header>
        ${f.kind === 'amrap' ? `<p class="muted small">Si te quedaste a medias, suma las repeticiones sueltas de ${esc(EX[f.items[d.idx % d.n].ex].name.toLowerCase())}.</p>${step('extra', 'Reps sueltas', d.extra)}`
        : f.kind === 'tabata' ? `<p class="muted small">Apunta las repeticiones de cada intervalo.</p><div class="fmreps">${d.reps.slice(0, d.slots).map((v, k) => step(k, `${k + 1}. ${EX[f.items[k % d.n].ex].name}`, v)).join('')}</div>`
        : `<p class="muted small">Marca los minutos en los que no llegaste a tiempo.</p><div class="fmmins">${[...Array(d.slots)].map((_, k) => `<button type="button" class="${d.fails.includes(k) ? 'no' : 'ok'}" data-min="${k}" aria-pressed="${!d.fails.includes(k)}" aria-label="Minuto ${k + 1}: ${d.fails.includes(k) ? 'no cumplido' : 'cumplido'}">${k + 1}</button>`).join('')}</div>`}
        <div class="actions"><button class="btn primary" type="button" id="fmsave" ${sc ? '' : 'disabled'}>${ICON.check}Guardar</button><button class="btn" type="button" id="fmdrop">Descartar</button></div></section>`}</section>`;
    $$('[data-s]', app).forEach(b => b.onclick = () => { const k = b.dataset.s, x = +b.dataset.d;
      if (k === 'extra') d.extra = Math.max(0, Math.min(f.items[d.idx % d.n].reps - 1, d.extra + x)); else d.reps[k] = Math.max(0, d.reps[k] + x);
      const y = scrollY; draw(); scrollTo(0, y); $(`[data-s="${k}"][data-d="${x}"]`, app)?.focus({ preventScroll: true }); });
    $$('[data-min]', app).forEach(b => b.onclick = () => { const k = +b.dataset.min; d.fails = d.fails.includes(k) ? d.fails.filter(x => x !== k) : [...d.fails, k]; draw(); });
    $('#fmsave', app)?.addEventListener('click', () => { save(d); draw(); scrollTo(0, 0); });
    $('#fmdrop', app)?.addEventListener('click', () => { if (confirm('¿Descartar este resultado?')) { done = null; draw(); } });
    $('#fmimg', app)?.addEventListener('click', () => { const h = attempts(f.id)[0]; if (h) openCard(cardOfEntry(h)); });
    $('#fmagain', app)?.addEventListener('click', () => begin(formatById(f.id) || f));
    $('#fmlistb', app)?.addEventListener('click', () => { done = null; draw(); scrollTo(0, 0); });
    if (d.saved) bindDiary(app, d.entry);
    $('[data-stretch]', app)?.addEventListener('click', () => startWorkout(stretchFromLog(d.log)));
  }

  draw();
  return () => {
    clearInterval(timer);
    if (R?.t0) { R.acc = el(); R.t0 = null; }
    persist(); keepAwake(false); draft = null; if (done?.saved) done = null;
    document.documentElement.classList.remove('infmt', 'inlive');
  };
}
export const formatActive = () => !!R;
