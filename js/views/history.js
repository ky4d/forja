// Historial (#historial): todos los entrenos por meses. Al tocar uno se puede corregir
// (series, pesos, fecha, duración), borrar o convertir en imagen. También se añaden
// entrenos que hiciste sin el móvil. #historial=N abre el N.º del historial; =nuevo, uno en blanco.
import { EX, EXERCISES } from '../data/exercises.js';
import { TYPES } from '../data/catalog.js';
import { SESSIONS, SESS } from '../data/routines.js';
import { store } from '../logic/store.js';
import { plannedFor, buildSteps, totalSecs } from '../logic/workout.js';
import { isWeighted, lastKg } from '../logic/stats.js';
import { syncAchievements } from '../logic/achievements.js';
import { checkTargets } from '../logic/targets.js';
import { KINDS as CARDIO } from '../logic/cardio.js';
import { cardioSub } from '../logic/intervals.js';
import { scoreText } from '../logic/formats.js';
import { RPE } from '../logic/adapt.js';
import { setTag } from '../logic/special.js';
import { matches } from '../logic/search.js';
import { openCard, cardOfEntry } from './card.js';
import { candidates } from '../logic/compare.js';
import { MAX_NOTE, cleanNote } from './diary.js';
import { navigate } from '../nav.js';
import { ICON } from './icons.js';
import { esc, $, $$, iso, parseISO, today, addDays, fmtMin } from '../util.js';

let q = '', noted = false, shown = 40, msg = '', undo = null, E = null, ask = false;
const num = v => parseFloat(String(v).replace(',', '.')) || 0;
const cap = s => s.charAt(0).toUpperCase() + s.slice(1);
const subOf = h => h.cardio ? cardioSub(h)
  : h.fmt ? scoreText(h.fmt.kind, h.fmt.score, h.fmt.per) : `${h.sets || 0} ${h.sets === 1 ? 'serie' : 'series'}`;
export const historyIcon = h => h.cardio ? ICON.heart : h.fmt ? ICON.bolt : ICON.dumbbell;

export function render(app, arg) {
  E = null; ask = false; msg = ''; undo = null; q = ''; noted = false; shown = 40;
  if (arg === 'nuevo') E = blank();
  else if (/^\d+$/.test(arg || '')) { const h = store.get().history[+arg]; if (h) E = edit(h); }
  draw(app);
  return () => { E = null; };
}
const blank = () => ({ orig: null, date: iso(addDays(today(), -1)), name: 'Entreno', id: 'manual', mins: 45, rpe: null, note: '', log: [] });
const edit = h => ({ orig: h, date: h.date, name: h.name, id: h.id, mins: Math.max(1, Math.round((h.secs || 0) / 60)), rpe: h.rpe || null, note: h.note || '', log: (h.log || []).map(s => ({ ...s })), km: h.cardio?.km ?? null });
const draw = app => E ? editor(app) : list(app);

function list(app) {
  const all = store.get().history, t = q.trim().toLowerCase();
  const hit = h => (!noted || h.note) && (!t || matches(t, (h.note || '') + ' ' + h.name + ' ' + [...new Set((h.log || []).map(s => EX[s.ex]?.name || ''))].join(' ')));
  const found = all.map((h, i) => ({ h, i })).filter(x => hit(x.h)), page = found.slice(0, shown), by = new Map();
  page.forEach(x => { const k = x.h.date.slice(0, 7); if (!by.has(k)) by.set(k, []); by.get(k).push(x); });
  app.innerHTML = `<section class="wrap pad histpage">
    <header class="phead2"><span class="ctype">${all.length} ${all.length === 1 ? 'entreno guardado' : 'entrenos guardados'}</span><h1>Historial</h1></header>
    <p class="lead">Toca un entreno para corregirlo, borrarlo o compartirlo como imagen.</p>
    ${msg ? `<div class="toast" role="status"><span>${esc(msg)}</span>${undo ? '<button class="btn small" type="button" id="hundo">Deshacer</button>' : ''}</div>` : ''}
    <div class="actions"><button class="btn primary" type="button" id="hnew">${ICON.plus}Añadir un entreno</button>${all.length > 1 ? `<a class="btn" href="#comparar">${ICON.swap}Comparar dos</a>` : ''}</div>
    ${all.length > 5 ? `<label class="searchbar">${ICON.search}<input id="hq" type="search" value="${esc(q)}" placeholder="Buscar por nombre o ejercicio" autocomplete="off" aria-label="Buscar en el historial"></label>` : ''}
    ${all.some(h => h.note) ? `<div class="chips"><button type="button" id="hnoted" class="${noted ? 'on' : ''}" aria-pressed="${noted}">Con nota <small>${all.filter(h => h.note).length}</small></button></div>` : ''}
    ${[...by].map(([k, xs]) => `<h2 class="hmonth">${esc(cap(parseISO(k + '-01').toLocaleDateString('es-ES', { month: 'long', year: 'numeric' })))}</h2>
      <div class="card2 ilist">${xs.map(({ h, i }) => `<button class="irow2" type="button" data-h="${i}"><span class="ic">${historyIcon(h)}</span><span class="tx"><strong>${esc(h.name)}</strong><span>${esc(parseISO(h.date).toLocaleDateString('es-ES', { weekday: 'short', day: 'numeric', month: 'short' }))} · ${fmtMin(h.secs)} · ${esc(subOf(h))}</span>${h.note ? `<span class="hnote">«${esc(h.note)}»</span>` : ''}</span><span class="chev" aria-hidden="true">›</span></button>`).join('')}</div>`).join('')
      || `<p class="empty">${t ? 'Ningún entreno coincide con la búsqueda.' : 'Aún no hay entrenos. Cuando termines uno aparecerá aquí, o añade a mano los que ya hiciste.'}</p>`}
    ${found.length > shown ? `<button class="btn wide" type="button" id="hmore">Ver más antiguos</button>` : ''}</section>`;
  msg = '';
  $('#hnew', app).onclick = () => { E = blank(); draw(app); scrollTo(0, 0); };
  $$('[data-h]', app).forEach(b => b.onclick = () => { E = edit(store.get().history[+b.dataset.h]); draw(app); scrollTo(0, 0); });
  $('#hnoted', app)?.addEventListener('click', () => { noted = !noted; shown = 40; list(app); $('#hnoted', app)?.focus({ preventScroll: true }); });
  $('#hmore', app)?.addEventListener('click', () => { shown += 60; const y = scrollY; list(app); scrollTo(0, y); });
  $('#hundo', app)?.addEventListener('click', () => { store.addHistory(undo); undo = null; msg = 'Entreno recuperado.'; list(app); });
  const i = $('#hq', app); if (i) i.oninput = () => { q = i.value; shown = 40; const p = i.selectionStart; list(app); const n = $('#hq', app); n?.focus(); n?.setSelectionRange(p, p); };
}

function editor(app) {
  const o = E.orig, cardio = o?.cardio, fmt = o?.fmt, fixed = cardio || fmt, ids = [...new Set(E.log.map(s => s.ex))].filter(id => EX[id]);
  const canCmp = o && (c => c.eq.length + c.some.length)(candidates(store.get().history, o));
  const plan = !o && E.date <= iso(today()) ? plannedFor(parseISO(E.date)).session : null;
  const row = (s, i, n) => `<li class="hset"><span class="hn">${s.warm ? 'Aprox.' : s.mini ? '+' : n}</span>
    ${s.secs != null ? `<label><input data-i="${i}" data-f="secs" type="number" inputmode="numeric" min="0" value="${s.secs}" aria-label="Segundos"><span>s</span></label>`
      : `<label><input data-i="${i}" data-f="reps" type="number" inputmode="numeric" min="0" value="${s.reps ?? ''}" aria-label="Repeticiones"><span>reps</span></label>
         <label><input data-i="${i}" data-f="kg" type="number" inputmode="decimal" min="0" step="0.5" value="${s.kg ?? ''}" placeholder="0" aria-label="Kilos"><span>kg</span></label>`}
    ${setTag(s) ? `<small>${esc(setTag(s))}</small>` : ''}
    <button class="pround" type="button" data-del="${i}" aria-label="Quitar esta serie">${ICON.x}</button></li>`;
  app.innerHTML = `<section class="wrap pad histpage"><button class="link exback" type="button" id="hback">‹ Historial</button>
    <header class="phead2"><span class="ctype">${o ? 'Corregir' : 'Añadir'}</span><h1>${o ? esc(o.name) : 'Un entreno pasado'}</h1></header>
    ${msg ? `<p class="sugg down" role="alert">${esc(msg)}</p>` : ''}
    <form id="hform" class="hform">
      <section class="card2 hmeta">
        <label class="nf"><span>Nombre</span><input id="hname" maxlength="60" value="${esc(E.name)}"></label>
        <label class="nf"><span>Fecha</span><input id="hdate" type="date" max="${iso(today())}" value="${E.date}" required></label>
        <label class="nf"><span>Duración (min)</span><input id="hmins" type="number" inputmode="numeric" min="1" max="600" value="${E.mins}"></label>
        ${cardio ? `<label class="nf"><span>Distancia (km) · ${esc(CARDIO[cardio.kind].name)}</span><input id="hkm" type="number" inputmode="decimal" min="0" step="0.01" value="${E.km || ''}"></label>` : ''}
        ${fixed ? '' : `<div class="nf"><span>¿Cómo te resultó?</span><div class="seg" role="group" aria-label="Esfuerzo">${RPE.map(r => `<button type="button" data-rpe="${r.v}" class="${E.rpe === r.v ? 'on' : ''}" aria-pressed="${E.rpe === r.v}">${r.name}</button>`).join('')}</div></div>`}
        <label class="nf wide hnotef"><span>Nota</span><textarea id="hnote" rows="2" maxlength="${MAX_NOTE}" placeholder="Ej.: dormí mal, cambié el agarre…">${esc(E.note)}</textarea></label>
      </section>
      ${!o && !E.log.length ? `<section class="card2"><header><h2>¿Qué hiciste?</h2></header><p class="muted small">Parte de una sesión y ajusta las series, o añade los ejercicios uno a uno.</p>
        ${plan ? `<button class="btn" type="button" id="hplan">Lo que tocaba ese día: ${esc(plan.name)}</button>` : ''}
        <label class="nf wide"><span>Otra sesión</span><select id="hsess"><option value="">Elegir…</option>${SESSIONS.map(s => `<option value="${esc(s.id)}">${esc(s.name)}</option>`).join('')}</select></label></section>` : ''}
      ${fmt ? `<section class="card2"><p><b>${esc(scoreText(fmt.kind, fmt.score, fmt.per))}</b></p><p class="muted small">La marca de un formato no se cambia desde aquí. Si está mal, borra el entreno.</p></section>` : ''}
      ${fixed ? '' : ids.map(id => { let n = 0; return `<section class="card2 hex"><header><h2>${esc(EX[id].name)}</h2><button class="link" type="button" data-rmex="${id}">Quitar</button></header>
        <ul class="hsets">${E.log.map((s, i) => s.ex === id ? row(s, i, s.warm || s.mini ? 0 : ++n) : '').join('')}</ul>
        <button class="btn small" type="button" data-add="${id}">${ICON.plus}Serie</button></section>`; }).join('')}
      ${fixed ? '' : `<label class="nf wide hadd"><span>Añadir un ejercicio</span><select id="haddex"><option value="">Elegir…</option>${TYPES.map(t => `<optgroup label="${esc(t.name)}">${EXERCISES.filter(e => e.type === t.id && !ids.includes(e.id)).map(e => `<option value="${e.id}">${esc(e.name)}</option>`).join('')}</optgroup>`).join('')}</select></label>`}
      <div class="actions"><button class="btn primary" type="submit">${ICON.check}${o ? 'Guardar cambios' : 'Guardar entreno'}</button>
        ${o ? `${canCmp ? `<button class="btn" type="button" id="hcmp">${ICON.swap}Comparar</button>` : ''}<button class="btn" type="button" id="himg">${ICON.image}Imagen</button><button class="btn danger" type="button" id="hdel">Borrar entreno</button>` : ''}</div>
      ${ask ? `<div class="bkconfirm" role="alert"><p>¿Borrar «${esc(o.name)}» del ${esc(parseISO(o.date).toLocaleDateString('es-ES', { day: 'numeric', month: 'long' }))}? Dejará de contar para tu progreso y tus récords.</p>
        <div class="actions"><button class="btn primary" type="button" id="hyes">Sí, borrar</button><button class="btn" type="button" id="hno">No</button></div></div>` : ''}
    </form></section>`;
  msg = '';

  const read = () => {
    E.note = $('#hnote', app).value; E.name = $('#hname', app).value.trim() || E.name; E.date = $('#hdate', app).value || E.date;
    E.mins = Math.min(600, Math.max(1, Math.round(num($('#hmins', app).value)) || 1));
    if ($('#hkm', app)) E.km = num($('#hkm', app).value);
    $$('[data-f]', app).forEach(i => { const s = E.log[+i.dataset.i], f = i.dataset.f; const v = Math.max(0, f === 'kg' ? Math.round(num(i.value) * 100) / 100 : Math.round(num(i.value)));
      if (f === 'kg' && !v) delete s.kg; else s[f] = Math.min(f === 'secs' ? 7200 : 999, v); });
  };
  const again = () => { read(); const y = scrollY; editor(app); scrollTo(0, y); };
  const on = (sel, fn) => $(sel, app)?.addEventListener('click', fn);
  on('#hback', () => { E = null; ask = false; draw(app); scrollTo(0, 0); });
  $('#hdate', app).onchange = () => { if (!o && !E.log.length) again(); };
  $$('[data-rpe]', app).forEach(b => b.onclick = () => { read(); E.rpe = E.rpe === +b.dataset.rpe ? null : +b.dataset.rpe; again(); });
  $$('[data-del]', app).forEach(b => b.onclick = () => { read(); E.log.splice(+b.dataset.del, 1); const y = scrollY; editor(app); scrollTo(0, y); });
  $$('[data-rmex]', app).forEach(b => b.onclick = () => { read(); E.log = E.log.filter(s => s.ex !== b.dataset.rmex); const y = scrollY; editor(app); scrollTo(0, y); });
  $$('[data-add]', app).forEach(b => b.onclick = () => { read(); addSet(b.dataset.add); const y = scrollY; editor(app); scrollTo(0, y); });
  $('#haddex', app)?.addEventListener('change', e => { if (!e.target.value) return; read(); addSet(e.target.value); editor(app); $$('.hex', app).at(-1)?.scrollIntoView({ block: 'center' }); });
  const fill = s => { read(); const steps = buildSteps(s); E.name = s.name; E.id = s.id; E.mins = Math.round(totalSecs(steps) / 60);
    E.log = steps.filter(x => x.kind === 'work').map(x => x.mode === 'time' ? { ex: x.ex, secs: x.secs } : { ex: x.ex, reps: x.reps, target: x.reps, ...(isWeighted(x.ex) ? { kg: lastKg(store.get().history, x.ex) } : {}), ...(x.tech ? { tech: x.tech } : {}), ...(x.mini ? { mini: true } : {}) });
    editor(app); };
  on('#hplan', () => fill(plan));
  $('#hsess', app)?.addEventListener('change', e => SESS[e.target.value] && fill(SESS[e.target.value]));
  on('#hcmp', () => navigate('comparar=' + store.get().history.indexOf(o)));
  on('#himg', () => openCard(cardOfEntry(o)));
  on('#hdel', () => { read(); ask = true; editor(app); $('#hyes', app).focus(); });
  on('#hno', () => { ask = false; again(); });
  on('#hyes', () => { store.editHistory(o, null); undo = o; msg = 'Entreno borrado.'; E = null; ask = false; draw(app); scrollTo(0, 0); });
  $('#hform', app).onsubmit = e => {
    e.preventDefault(); read();
    if (E.date > iso(today())) { msg = 'La fecha no puede ser futura.'; editor(app); scrollTo(0, 0); return; }
    const log = E.log.filter(s => s.secs > 0 || s.reps > 0), had = o ? (o.log || []).length : 0;
    if (!fixed && !log.length && (!o || had)) { msg = o ? 'No queda ninguna serie. Si no hiciste este entreno, bórralo.' : 'Añade al menos una serie.'; editor(app); scrollTo(0, 0); return; }
    const secs = o && E.mins === Math.max(1, Math.round((o.secs || 0) / 60)) ? o.secs : E.mins * 60;
    const next = { ...(o || { id: E.id }), date: E.date, name: E.name, secs };
    if (!fixed) { next.log = log; if (log.length) next.sets = log.filter(s => !s.warm && !s.mini).length; if (E.rpe) next.rpe = E.rpe; else delete next.rpe; }
    if (cleanNote(E.note)) next.note = cleanNote(E.note); else delete next.note;
    if (cardio) next.cardio = { ...cardio, secs, km: Math.round((E.km || 0) * 1000) / 1000 };
    if (o) store.editHistory(o, next); else store.addHistory(next);
    syncAchievements(); checkTargets();
    msg = store.saveFailed() ? 'No se ha podido guardar: el móvil no deja más espacio a la app.' : o ? 'Cambios guardados. Tus récords y gráficas ya están al día.' : 'Entreno añadido.';
    undo = null; E = null; draw(app); scrollTo(0, 0);
  };
}
// Serie nueva: copia la última de ese ejercicio, o la prescripción habitual. Va detrás de las suyas.
function addSet(id) {
  let k = -1; E.log.forEach((s, i) => { if (s.ex === id) k = i; });
  const ex = EX[id], last = k >= 0 ? E.log[k] : null;
  const s = last ? (last.secs != null ? { ex: id, secs: last.secs } : { ex: id, reps: last.reps, ...(last.kg ? { kg: last.kg } : {}) })
    : ex.mode === 'time' ? { ex: id, secs: ex.def.secs || 30 } : { ex: id, reps: ex.def.reps || 10, ...(isWeighted(id) ? { kg: lastKg(store.get().history, id) } : {}) };
  E.log.splice(k < 0 ? E.log.length : k + 1, 0, s);
}
