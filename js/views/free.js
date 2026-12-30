// Entreno libre: apuntas cada serie (ejercicio, repeticiones, kilos o segundos)
// mientras entrenas por tu cuenta. Al guardar una serie empieza el descanso.
// El entreno en curso se guarda al momento, así que no se pierde si cierras la app.
import { rise, flash, drawPath, playRecord, TICK } from '../anim/motion.js';
import { EX, EXERCISES } from '../data/exercises.js';
import { TYPES } from '../data/catalog.js';
import { AnimationView } from '../anim/view.js';
import { store } from '../logic/store.js';
import { isWeighted, lastKg, loggedExercises, newRecords } from '../logic/stats.js';
import { stepOf, backKg } from '../logic/adapt.js';
import { startRest, restState, stopRest } from '../logic/rest.js';
import { warmupHTML } from './warmup.js';
import { noteWidget } from './note.js';
import { overrideKg } from '../logic/plateau.js';
import { stretchCardHTML, stretchFromLog } from './stretchcard.js';
import { startWorkout } from './player.js';
import { voiceOn, setVoice, voiceSupported } from '../logic/voice.js';
import { plateHTML, usesBar } from '../logic/plates.js';
import { syncAchievements } from '../logic/achievements.js';
import { celebrateHTML } from './achievements.js';
import { openExercise, muscleList } from './ui.js';
import { ghostHTML } from '../logic/ghost.js';
import { hurts, safeAlt, ZONES } from '../logic/pain.js';
import { favs } from '../logic/favs.js';
import { SPECIAL, canSpecial, extraParts, dropKg, setTag, specialName } from '../logic/special.js';
import { checkTargets, goalText } from '../logic/targets.js';
import { openCard, cardOfEntry } from './card.js';
import { diaryHTML, bindDiary } from './diary.js';
import { bestSet, recordHTML, newRecordHTML } from '../logic/record.js';
import { gl } from './gloss.js';
import { ICON } from './icons.js';
import { esc, $, $$, iso, today, fmtTime } from '../util.js';

let tech = '', picking = false, query = '', type = '', done = null, confirmEnd = '', msg = '';
const MAX_SECS = 4 * 3600;
const nf = n => (Math.round(n * 10) / 10).toLocaleString('es-ES');
const F = () => store.get().free;
const save = f => store.set({ free: f });
const elapsed = f => Math.min(MAX_SECS, Math.max(0, Math.round((Date.now() - f.start) / 1000)));
const restOf = ex => ex.def?.rest || 90;

export const freeActive = () => !!F();

// Valores con los que se rellena la siguiente serie: lo último de hoy o de otro día
function defaults(id) {
  const ex = EX[id], f = F();
  if (f?.sp?.ex === id) { const p = f.sp.parts[f.sp.k]; return { reps: p.reps, kg: f.sp.kg ? dropKg(id, f.sp.kg, p.factor) : 0 }; } // bajada o tramo pendiente
  const last = [...(f?.log || [])].reverse().find(s => s.ex === id && !s.warm && !s.mini)
    || store.get().history.flatMap(h => [...(h.log || [])].reverse()).find(s => s.ex === id && !s.mini);
  if (ex.mode === 'time') return { secs: last?.secs || ex.def?.secs || 30 };
  const ov = isWeighted(id) && !(f?.log || []).some(s => s.ex === id && !s.warm) ? overrideKg(store.get().history, id) ?? backKg(store.get().history, id)?.kg : null;
  return { reps: last?.reps || ex.def?.reps || 10, kg: isWeighted(id) ? (ov ?? last?.kg ?? lastKg(store.get().history, id)) : (last?.kg || 0) };
}

export function render(app) {
  let tick = 0, view = null, recHTML = '';
  const draw = () => {
    clearInterval(tick); view?.destroy(); view = null;
    const f = F();
    app.innerHTML = f ? live(f) : intro();
    bind();
    if (f) {
      tick = setInterval(() => { const c = $('#fclock', app); if (c) c.textContent = fmtTime(elapsed(F() || f)); }, 1000);
      const cv = $('#fcanvas', app);
      if (cv && f.cur) view = new AnimationView(cv, EX[f.cur], { live: true });
    }
  };

  function intro() {
    return `<section class="wrap pad free">
      ${done ? summary(done) : ''}
      <h1>Entreno libre</h1>
      <p class="lead">Para cuando entrenas por tu cuenta: eliges el ejercicio, apuntas cada serie y al guardarla empieza el descanso. Cuenta para tu progreso, tus récords y tus logros.</p>
      <div class="actions"><button class="btn primary big" id="fstart" type="button">Empezar entreno libre</button><a class="btn" href="#descanso">Solo el temporizador</a></div>
    </section>`;
  }

  function summary(e) {
    const vol = e.log.reduce((t, s) => t + (s.kg || 0) * (s.reps || 0), 0);
    return `<div class="banner dark fsum"><div><span class="ctype">Entreno guardado</span><br><strong>${e.sets} ${e.sets === 1 ? 'serie' : 'series'} · ${((n) => n + (n === 1 ? ' ejercicio' : ' ejercicios'))(new Set(e.log.map(s => s.ex)).size)} · ${fmtTime(e.secs)}</strong>
      ${vol ? `<p>${Math.round(vol).toLocaleString('es-ES')} kg levantados en total.</p>` : ''}
      ${e.prs.length ? `<p><b>${e.prs.length === 1 ? 'Nuevo récord' : e.prs.length + ' récords nuevos'}:</b> ${e.prs.map(p => `${esc(EX[p.id].name)} ${nf(p.value)} ${p.metric.unit}`).join(' · ')}</p>` : ''}</div>
      ${e.goals?.length ? `<p><b>¡Meta conseguida!</b> ${e.goals.map(t => `${esc(EX[t.ex].name)}: ${esc(goalText(t))}`).join(' · ')}</p>` : ''}
      ${celebrateHTML(e.ach)}${stretchCardHTML(e.log, { dark: true })}${diaryHTML(e.entry)}</div>
      <div class="actions fsumact"><button class="btn light" type="button" id="fimg">${ICON.image}Imagen para compartir</button><a class="btn primary" href="#progreso">Ver mi progreso</a></div></div>`;
  }

  function live(f) {
    const work = f.log.filter(s => !s.warm && !s.mini), ids = [...new Set(f.log.map(s => s.ex))], vol = f.log.filter(s => !s.warm).reduce((t, s) => t + (s.kg || 0) * (s.reps || 0), 0);
    const cur = f.cur && EX[f.cur];
    return `<section class="wrap pad free">
      <div class="fhead"><div><span class="ctype">Entreno libre · en curso</span><h1>Entreno libre</h1></div>
        <div class="actions"><button class="btn primary" id="fend" type="button">Terminar</button><button class="btn" id="fdiscard" type="button">Descartar</button></div></div>
      ${confirmEnd ? `<div class="bkconfirm" role="alert"><p>${confirmEnd === 'discard' ? '¿Descartar este entreno? Se borrarán las series que has apuntado.' : 'Aún no has apuntado ninguna serie. ¿Salir sin guardar?'}</p>
        <div class="actions"><button class="btn primary" id="fyes" type="button">Sí, descartar</button><button class="btn" id="fno" type="button">Seguir entrenando</button></div></div>` : ''}
      <div class="kpis fk"><div><b id="fclock">${fmtTime(elapsed(f))}</b><span>tiempo</span></div><div><b>${work.length}</b><span>series</span></div><div><b>${new Set(work.map(s => s.ex)).size}</b><span>ejercicios</span></div>${vol ? `<div><b>${Math.round(vol).toLocaleString('es-ES')}</b><span>kg en total</span></div>` : ''}</div>

      ${recHTML}
      ${cur && !picking ? current(cur) : picker()}

      ${f.log.length ? `<h2>Series de hoy</h2><div class="flog">${ids.map(id => `<div class="fgroup"><strong>${esc(EX[id].name)}</strong><ol>${f.log.map((s, i) => [s, i]).filter(([s]) => s.ex === id).map(([s, i]) => `<li><span>${s.secs ? `${s.secs} s` : `${s.reps} reps${s.kg ? ` × ${nf(s.kg)} kg` : ''}`}${s.warm ? ' <small>(aproximación)</small>' : setTag(s) ? ` <small>(${esc(setTag(s))})</small>` : ''}</span><button class="link" data-del="${i}" type="button" aria-label="Borrar esta serie">Borrar</button></li>`).join('')}</ol></div>`).join('')}</div>` : ''}
      ${msg ? `<p class="small bkmsg" role="status">${esc(msg)}</p>` : ''}
    </section>`;
  }

  function current(ex) {
    const d = defaults(ex.id), time = ex.mode === 'time', w = isWeighted(ex.id), rest = restOf(ex);
    const r = restState();
    const sp = F()?.sp?.ex === ex.id ? F().sp : null, techs = Object.keys(SPECIAL).filter(k => canSpecial(ex.id, k));
    return `<div class="fcur panel">
      <div class="fcurtop"><canvas id="fcanvas" aria-hidden="true"></canvas>
        <div><span class="ctype">${esc(muscleList(ex.primary))}</span><h2>${esc(ex.name)}</h2>
        <div class="actions"><button class="btn small" id="fchange" type="button">Cambiar ejercicio</button><button class="btn small" id="ftech" type="button">Ver técnica</button></div></div></div>
      <div class="notebox" id="fnote"></div>
      ${(() => { const z = hurts(ex.id), alt = z && safeAlt(ex.id); return z ? `<p class="sugg down">Marcaste molestia en ${esc(ZONES[z].de)} y este ejercicio la carga.${alt ? ` <button class="link" type="button" data-pick="${alt}">Cambiar por ${esc(EX[alt].name)}</button>` : ''}</p>` : ''; })()}
      ${ghostHTML(ex.id, (F()?.log || []).filter(s => s.ex === ex.id && !s.warm && !s.mini).length + 1)}
      <div id="prec"></div>
      ${w && !sp ? warmupHTML(ex.id, d.kg, d.reps) : ''}
      ${sp ? `<div class="spnow" role="status"><strong>${esc(specialName(sp.tech))} · ${SPECIAL[sp.tech].part.toLowerCase()} ${sp.k + 1} de ${sp.parts.length}</strong><span>${sp.tech === 'drop' ? `Baja a ${nf(d.kg)} kg y sigue sin descansar.` : 'Descansa 15 segundos y sigue con el mismo peso.'} Haz las que puedas.</span><button class="btn small" type="button" id="fspend">Dejarlo aquí</button></div>` : ''}
      <div class="fin">
        ${time ? stepper('fsecs', 'Segundos', d.secs, 5, 's') : stepper('freps', 'Repeticiones', d.reps, 1, '')}
        ${!time ? stepper('fkg', w ? 'Peso (kg)' : 'Lastre (kg)', d.kg, stepOf(ex.id), 'kg', !w) : ''}
      </div>
      ${usesBar(ex.id) ? `<div id="fplates">${plateHTML(d.kg)}</div>` : ''}
      ${!sp && techs.length ? `<div class="spick"><span>Tipo de serie${tech ? ` · ${gl({ drop: 'descendente', fail: 'fallo', pause: 'descansopausa' }[tech], '¿qué es?')}` : ''}</span><div class="chips" role="group" aria-label="Tipo de serie"><button type="button" data-sp="" class="${tech ? '' : 'on'}" aria-pressed="${!tech}">Normal</button>${techs.map(k => `<button type="button" data-sp="${k}" class="${tech === k ? 'on' : ''}" aria-pressed="${tech === k}">${SPECIAL[k].name}</button>`).join('')}</div>${tech ? `<p class="muted small">${SPECIAL[tech].desc}</p>` : ''}</div>` : ''}
      <button class="btn primary big fsave" id="fsave" type="button">${sp ? `Guardar ${SPECIAL[sp.tech].part.toLowerCase()}` : 'Guardar serie'}</button>
      <label class="fauto"><input type="checkbox" id="fauto" ${store.get().freeAutoRest ? 'checked' : ''}><span>Empezar descanso de ${fmtTime(rest)} al guardar${r.running ? ` <span class="muted">(ahora quedan ${fmtTime(r.remaining)})</span>` : ''}</span></label>
      ${voiceSupported() ? `<label class="fauto"><input type="checkbox" id="fvoice" ${voiceOn() ? 'checked' : ''}><span>Avisos por voz (manos libres)</span></label>` : ''}
    </div>`;
  }

  function stepper(id, label, v, step, unit, optional = false) {
    return `<div class="fstep${optional ? ' opt' : ''}"><span>${label}${optional ? ' <small>opcional</small>' : ''}</span>
      <div><button class="btn round" type="button" data-step="${id}" data-d="${-step}" aria-label="Menos">−</button>
      <input id="${id}" type="number" inputmode="decimal" min="0" step="${step}" value="${v || (optional ? '' : 0)}" ${optional ? 'placeholder="0"' : ''} aria-label="${label}">
      <button class="btn round" type="button" data-step="${id}" data-d="${step}" aria-label="Más">+</button></div></div>`;
  }

  function picker() {
    const q = query.trim().toLowerCase(), f = F(), fav = favs('ex').filter(id => EX[id]);
    const recent = [...new Set([...(f?.log || []).map(s => s.ex).reverse(), ...loggedExercises(store.get().history)])].filter(id => EX[id]).slice(0, 6);
    const list = EXERCISES.filter(e => (!type || e.type === type) && (!q || (e.name + ' ' + muscleList(e.primary)).toLowerCase().includes(q)));
    const row = e => `<button class="row" type="button" data-pick="${e.id}"><strong>${esc(e.name)}</strong><span>${esc(muscleList(e.primary))}</span></button>`;
    return `<div class="fpick panel">
      <div class="fpickhead"><h2>${f?.cur ? 'Cambiar ejercicio' : 'Elige un ejercicio'}</h2>${f?.cur ? '<button class="btn small" id="fpickno" type="button">Cancelar</button>' : ''}</div>
      <input id="fq" type="search" placeholder="Buscar: press, sentadilla, espalda…" value="${esc(query)}" aria-label="Buscar ejercicio" autocomplete="off">
      <div class="chips scroll" id="ftypes"><button type="button" data-type="" class="${!type ? 'on' : ''}">Todos</button>${TYPES.map(t => `<button type="button" data-type="${t.id}" class="${type === t.id ? 'on' : ''}">${esc(t.name)}</button>`).join('')}</div>
      ${!q && !type && fav.length ? `<h3>Favoritos</h3><div class="list">${fav.map(id => row(EX[id])).join('')}</div>` : ''}
      ${!q && !type && recent.length ? `<h3>Recientes</h3><div class="list">${recent.map(id => row(EX[id])).join('')}</div>` : ''}${!q && !type && (recent.length || fav.length) ? '<h3>Todos</h3>' : ''}
      <div class="list" id="flist">${list.map(row).join('') || '<p class="muted">No hay ejercicios con ese nombre.</p>'}</div>
    </div>`;
  }

  function refreshWarm() {
    const box = $('#fwarm', app), f = F();
    if (!box || !f?.cur) return;
    const kg = parseFloat(String($('#fkg', app).value).replace(',', '.')) || 0;
    box.outerHTML = warmupHTML(f.cur, kg, parseInt($('#freps', app)?.value) || 0, box.open);
    const pb = $('#fplates', app); if (pb) pb.innerHTML = plateHTML(kg);
    bindWarm();
  }
  function bindWarm() {
    $$('[data-warm]', app).forEach(b => b.onclick = () => {
      const f = F(); const [reps, kg] = b.dataset.warm.split('|').map(Number);
      f.log.push({ ex: f.cur, reps, kg, warm: true }); save(f);
      msg = 'Serie de aproximación apuntada.'; draw();
      const w = $('#fwarm', app); if (w) w.open = true;
    });
  }

  // Récord a la vista con lo que hay puesto en los campos
  function paintRec() {
    const box = $('#prec', app), f = F(); if (!box || !f?.cur) return;
    const v = id => parseFloat(String($('#' + id, app)?.value || '').replace(',', '.')) || 0;
    box.innerHTML = f.sp?.ex === f.cur ? '' : recordHTML(f.cur, EX[f.cur].mode === 'time' ? { secs: v('fsecs') } : { reps: v('freps'), kg: v('fkg') }, bestSet(f.cur, f.log));
  }
  function bind() {
    paintRec(); bindDiary(app, done?.entry);
    $$('#fsecs,#freps,#fkg', app).forEach(i => i.addEventListener('input', paintRec));
    $('[data-stretch]', app)?.addEventListener('click', () => { const l = done?.log; done = null; stopRest(); startWorkout(stretchFromLog(l)); });
    $('#fstart', app)?.addEventListener('click', () => { done = null; setVoice(false); save({ start: Date.now(), date: iso(today()), log: [], cur: null }); picking = true; draw(); });
    $('#fchange', app)?.addEventListener('click', () => { picking = true; query = ''; draw(); });
    $('#fpickno', app)?.addEventListener('click', () => { picking = false; draw(); });
    $('#ftech', app)?.addEventListener('click', () => openExercise(EX[F().cur]));
    $$('[data-pick]', app).forEach(b => b.onclick = () => { const f = F(); f.cur = b.dataset.pick; delete f.sp; tech = ''; save(f); picking = false; query = ''; msg = ''; draw(); scrollTo(0, 0); });
    $$('[data-type]', app).forEach(b => b.onclick = () => { type = b.dataset.type; draw(); });
    const fq = $('#fq', app);
    if (fq) fq.oninput = () => {
      query = fq.value;
      const pos = fq.selectionStart; draw();
      const n = $('#fq', app); n.focus(); n.setSelectionRange(pos, pos);
    };
    $$('[data-step]', app).forEach(b => b.onclick = () => {
      const i = $('#' + b.dataset.step, app), d = +b.dataset.d;
      i.value = String(Math.max(0, Math.round(((parseFloat(String(i.value).replace(',', '.')) || 0) + d) * 10) / 10)); paintRec();
    });
    $$('[data-sp]', app).forEach(b => b.onclick = () => { const v = ['freps', 'fkg'].map(i => $('#' + i, app)?.value); tech = b.dataset.sp; const y = scrollY; draw(); ['freps', 'fkg'].forEach((i, k) => { const n = $('#' + i, app); if (n && v[k] != null) n.value = v[k]; }); refreshWarm(); paintRec(); scrollTo(0, y); });
    $('#fspend', app)?.addEventListener('click', () => { const f = F(), ex = EX[f.cur]; delete f.sp; save(f); if (store.get().freeAutoRest) startRest(restOf(ex)); draw(); });
    $('#fimg', app)?.addEventListener('click', () => openCard(cardOfEntry(store.get().history.find(h => h.date === done.date && h.id === 'libre') || done, done.prs)));
    $('#fkg', app)?.addEventListener('input', () => refreshWarm());
    $$('[data-step="fkg"]', app).forEach(b => b.addEventListener('click', () => refreshWarm()));
    $('#fauto', app)?.addEventListener('change', e => store.set({ freeAutoRest: e.target.checked }));
    $('#fvoice', app)?.addEventListener('change', e => setVoice(e.target.checked));
    $('#fsave', app)?.addEventListener('click', () => {
      const f = F(), ex = EX[f.cur], num = id => parseFloat(String($('#' + id, app)?.value || '').replace(',', '.')) || 0;
      let set;
      if (ex.mode === 'time') { const s = Math.round(num('fsecs')); if (!s) return $('#fsecs', app).focus(); set = { ex: ex.id, secs: s }; }
      else {
        const reps = Math.round(num('freps')), kg = Math.round(num('fkg') * 10) / 10;
        if (!reps) return $('#freps', app).focus();
        set = { ex: ex.id, reps, ...(kg ? { kg } : {}) };
      }
      let wait = store.get().freeAutoRest ? restOf(ex) : 0;
      if (f.sp?.ex === ex.id) { // trozo de una serie especial
        Object.assign(set, { tech: f.sp.tech, mini: true });
        if (++f.sp.k >= f.sp.parts.length) delete f.sp; else wait = f.sp.tech === 'pause' ? 15 : 0;
      } else if (tech && canSpecial(ex.id, tech)) {
        set.tech = tech;
        const parts = extraParts(tech, set.reps).filter(p => p.reps);
        if (parts.length) { f.sp = { ex: ex.id, tech, k: 0, kg: set.kg || 0, parts }; wait = tech === 'pause' ? 15 : 0; }
        tech = '';
      }
      const best = bestSet(set.ex, f.log);
      f.log.push(set); save(f); recHTML = best ? newRecordHTML(set.ex, set, best) : '';
      if (wait) startRest(wait);
      msg = set.mini ? `${SPECIAL[set.tech].part} de ${ex.name} guardada.`.replace(/^(Tramo.*)guardada/, '$1guardado') : `Serie ${f.log.filter(s => s.ex === ex.id && !s.mini).length} de ${ex.name} guardada.`;
      draw(); recHTML = '';
      playRecord($('.free', app));
      const li = $$('.flog li', app).find(x => $('[data-del]', x)?.dataset.del === String(f.log.length - 1)); rise(li);
      const b = $('#fsave', app), fx = b && flash(b, 'okfx', TICK, 380); if (fx) drawPath($('.tick path', fx), 260);
    });
    $$('[data-del]', app).forEach(b => b.onclick = () => { const f = F(); f.log.splice(+b.dataset.del, 1); save(f); msg = 'Serie borrada.'; draw(); });
    bindWarm();
    { const nb = $('#fnote', app), f = F(); if (nb && f?.cur) noteWidget(nb, f.cur); }
    $('#fend', app)?.addEventListener('click', () => {
      const f = F();
      if (!f.log.filter(s => !s.warm).length) { confirmEnd = 'empty'; return draw(); }
      const log = f.log.filter(s => !s.warm).map(({ warm, ...s }) => s);
      const entry = { date: f.date, id: 'libre', name: 'Entreno libre', secs: elapsed(f), sets: log.filter(s => !s.mini).length, log };
      const prs = newRecords(entry, store.get().history);
      store.addHistory(entry);
      store.set({ free: null });
      done = { ...entry, entry, prs, goals: checkTargets(), ach: syncAchievements() }; tech = ''; msg = ''; picking = false;
      document.dispatchEvent(new CustomEvent('forja:workout', { detail: entry }));
      draw(); scrollTo(0, 0);
    });
    $('#fdiscard', app)?.addEventListener('click', () => { confirmEnd = 'discard'; draw(); });
    $('#fyes', app)?.addEventListener('click', () => { store.set({ free: null }); confirmEnd = ''; msg = ''; draw(); });
    $('#fno', app)?.addEventListener('click', () => { confirmEnd = ''; draw(); });
  }

  draw();
  return () => { clearInterval(tick); view?.destroy(); picking = false; query = ''; confirmEnd = ''; msg = ''; done = null; };
}

