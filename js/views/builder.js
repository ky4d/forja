// Creador de rutinas: sesiones propias (bloques de ejercicios o circuitos) y circuitos propios.
import { closeSheet } from '../anim/motion.js';
import { SPECIAL, canSpecial } from '../logic/special.js';
import { EX, EXERCISES } from '../data/exercises.js';
import { SESSIONS, CIRCUITS, CIRC, SESS } from '../data/routines.js';
import { TYPES, MUSCLES, LEVELS } from '../data/catalog.js';
import { buildSteps, totalSecs, circuitSession, exercisesOf } from '../logic/workout.js';
import { store } from '../logic/store.js';
import {
  newId, normalizeSession, normalizeCircuit, saveSession, saveCircuit, deleteSession, deleteCircuit,
  restoreRemoved, sessionsUsing, LIMITS, MY_WEEK,
} from '../logic/custom.js';
import { startWorkout } from './player.js';
import { showWeek } from './plans.js';
import { mountCanvases, bindOpen, typeName, levelDots, prescription } from './ui.js';
import { navigate } from '../nav.js';
import { esc, $, $$, fmtMin } from '../util.js';
import { openShare } from './share.js';

let mode = 'list';   // 'list' | 'session' | 'circuit'
let draft = null;    // copia editable
let isNew = true;
let toast = null;    // { text, undo? }
let root = null;

const BLOCK_NAMES = ['Calentamiento', 'Principal', 'Accesorios', 'Circuito', 'Vuelta a la calma'];
const clone = o => JSON.parse(JSON.stringify(o));
const itemFrom = ex => ({ ex: ex.id, sets: ex.def.sets, ...(ex.def.reps ? { reps: ex.def.reps } : { secs: ex.def.secs }), rest: ex.def.rest });

// --- Entradas desde otras pantallas ---------------------------------------
export function editSession(s, copy = false) {
  draft = clone(s ?? { name: '', focus: '', level: 0, desc: '', blocks: [{ name: 'Principal', items: [] }] });
  delete draft.custom;
  isNew = copy || !s;
  if (isNew) { draft.id = newId('mi'); if (copy) draft.name = `${s.name} (copia)`; }
  draft.blocks = draft.blocks.map(b => b.circuit && b.def && !CIRC[b.circuit]
    ? { name: b.name, items: b.def.items.map(ex => ({ ex, sets: b.def.rounds, secs: b.def.work, rest: b.def.rest })) }
    : b.circuit ? { name: b.name, circuit: b.circuit } : { name: b.name, items: b.items.map(i => ({ ...i })) });
  delete draft.generated; delete draft.optional;
  mode = 'session'; navigate('crear');
}
export function editCircuit(c, copy = false) {
  draft = clone(c ?? { name: '', level: 0, desc: '', work: 40, rest: 20, rounds: 3, roundRest: 60, items: [] });
  delete draft.custom;
  isNew = copy || !c;
  if (isNew) { draft.id = newId('mic'); if (copy) draft.name = `${c.name} (copia)`; }
  mode = 'circuit'; navigate('crear');
}

export const snapshot = () => mode === 'list' ? null : { mode, draft, isNew };
export function restore(s) { if (s?.draft) ({ mode, draft, isNew } = s); }

export function render(app) {
  root = app;
  if (mode === 'session' && draft) return renderSession();
  if (mode === 'circuit' && draft) return renderCircuit();
  mode = 'list';
  return renderList();
}
const rerender = () => render(root);
const toList = t => { mode = 'list'; draft = null; toast = t || null; rerender(); scrollTo(0, 0); };

// --- Lista de mis rutinas -------------------------------------------------
function renderList() {
  const st = store.get();
  const mine = st.mySessions.map(s => SESS[s.id]).filter(Boolean);
  const myC = st.myCircuits.map(c => CIRC[c.id]).filter(Boolean);
  const weekCount = st.myWeek.filter(id => id && SESS[id]).length;
  const row = (x, kind) => {
    const secs = totalSecs(buildSteps(kind === 's' ? x : circuitSession(x)));
    const n = kind === 's' ? exercisesOf(x).length : x.items.length;
    return `<div class="mrow">
      <div class="mthumbs">${(kind === 's' ? exercisesOf(x) : x.items).slice(0, 3).map(id => `<canvas data-ex="${id}" aria-hidden="true"></canvas>`).join('')}</div>
      <div class="minfo"><strong>${esc(x.name)}</strong><span class="muted">${kind === 's' ? esc(x.focus) + ' · ' : `${x.work}/${x.rest} s · ${x.rounds} vueltas · `}${n} ejercicios · ${fmtMin(secs)}</span></div>
      <div class="macts">
        <button class="btn small primary" data-act="train" data-k="${kind}" data-id="${x.id}">Entrenar</button>
        <button class="btn small" data-act="edit" data-k="${kind}" data-id="${x.id}">Editar</button>
        <button class="btn small" data-act="dup" data-k="${kind}" data-id="${x.id}">Duplicar</button>
        <button class="btn small" data-act="share" data-k="${kind}" data-id="${x.id}">Compartir</button>
        <button class="btn small" data-act="del" data-k="${kind}" data-id="${x.id}">Eliminar</button>
      </div></div>`;
  };
  root.innerHTML = `<section class="wrap pad">
    <h1>Crear rutinas</h1>
    <p class="lead">Arma tus propias sesiones y circuitos con los ejercicios de la biblioteca. Después puedes entrenarlas o ponerlas en tu semana.</p>
    ${toast ? `<div class="toast" role="status"><span>${esc(toast.text)}</span>${toast.undo ? '<button class="btn small" data-act="undo">Deshacer</button>' : ''}</div>` : ''}
    <div class="newrow">
      <button class="newcard" data-act="newS"><strong>Nueva sesión</strong><span>Bloques de ejercicios con series, repeticiones y descansos, o circuitos.</span></button>
      <button class="newcard" data-act="newC"><strong>Nuevo circuito</strong><span>Ejercicios por tiempo, uno tras otro, en varias vueltas.</span></button>
      <div class="newcard plain"><label for="tpl"><strong>Partir de una plantilla</strong><span>Copia una sesión o un circuito y adáptalo.</span></label>
        <div class="tplrow"><select id="tpl"><optgroup label="Sesiones">${SESSIONS.map(s => `<option value="s:${s.id}">${esc(s.name)}</option>`).join('')}</optgroup>
          <optgroup label="Circuitos">${CIRCUITS.map(c => `<option value="c:${c.id}">${esc(c.name)}</option>`).join('')}</optgroup></select>
          <button class="btn" data-act="tpl">Copiar</button></div></div>
    </div>
    <h2>Mis sesiones</h2>
    ${mine.length ? `<div class="mlist">${mine.map(s => row(s, 's')).join('')}</div>` : '<p class="empty">Todavía no has creado ninguna sesión.</p>'}
    <h2>Mis circuitos</h2>
    ${myC.length ? `<div class="mlist">${myC.map(c => row(c, 'c')).join('')}</div>` : '<p class="empty">Todavía no has creado ningún circuito.</p>'}
    <div class="banner dark"><div><span class="ctype">Mi semana</span><strong>${weekCount ? `${weekCount} ${weekCount === 1 ? "día" : "días"} con sesión` : 'Organiza tu semana'}</strong></div>
      <button class="btn light" data-act="week">${weekCount ? 'Editar mi semana' : 'Elegir qué toca cada día'}</button></div>
  </section>`;
  mountCanvases(root, { autoplay: false });
  root.onclick = e => {
    const b = e.target.closest('[data-act]'); if (!b) return;
    const { act, k, id } = b.dataset;
    const obj = k === 's' ? SESS[id] : CIRC[id];
    if (act === 'newS') editSession(null);
    else if (act === 'newC') editCircuit(null);
    else if (act === 'tpl') { const [t, tid] = $('#tpl', root).value.split(':'); t === 's' ? editSession(SESS[tid], true) : editCircuit(CIRC[tid], true); }
    else if (act === 'train') startWorkout(k === 's' ? obj : circuitSession(obj));
    else if (act === 'edit') k === 's' ? editSession(obj) : editCircuit(obj);
    else if (act === 'dup') k === 's' ? editSession(obj, true) : editCircuit(obj, true);
    else if (act === 'share') openShare(k, obj);
    else if (act === 'del') {
      const used = k === 'c' ? sessionsUsing(id).length : 0;
      const removed = k === 's' ? deleteSession(id) : deleteCircuit(id);
      toList({ text: `«${obj.name}» eliminado${used ? `. Lo usaban ${used} de tus sesiones` : ''}.`, undo: removed });
    }
    else if (act === 'undo' && toast?.undo) { restoreRemoved(toast.undo); toList({ text: 'Recuperado.' }); }
    else if (act === 'week') { showWeek(MY_WEEK); navigate('semanal'); }
  };
}

// --- Piezas comunes del editor --------------------------------------------
const num = (f, v, label, k) => `<label class="nf"><span>${label}</span><input type="number" inputmode="numeric" data-f="${f}" value="${v}" min="${LIMITS[k][0]}" max="${LIMITS[k][1]}"></label>`;
const iconBtns = (prefix, first, last) => `<div class="iact">
  <button class="icon sm" data-act="${prefix}up" aria-label="Subir" ${first ? 'disabled' : ''}>↑</button>
  <button class="icon sm" data-act="${prefix}down" aria-label="Bajar" ${last ? 'disabled' : ''}>↓</button>
  <button class="icon sm" data-act="${prefix}del" aria-label="Quitar">✕</button></div>`;
const move = (arr, i, d) => { const j = i + d; if (j < 0 || j >= arr.length) return; [arr[i], arr[j]] = [arr[j], arr[i]]; };

function headFields(kind) {
  return `<div class="fields">
    <label class="grow2"><span>Nombre</span><input id="fname" data-f="name" value="${esc(draft.name)}" placeholder="${kind === 's' ? 'Mi sesión de pierna' : 'Mi circuito'}" maxlength="60"></label>
    ${kind === 's' ? `<label><span>Objetivo</span><input id="ffocus" data-f="focus" value="${esc(draft.focus)}" placeholder="Fuerza, cardio…" maxlength="40"></label>` : ''}
    <label><span>Nivel</span><select id="flevel" data-f="level">${LEVELS.map((l, i) => `<option value="${i}" ${+draft.level === i ? 'selected' : ''}>${l}</option>`).join('')}</select></label>
    <label class="full"><span>Descripción</span><textarea id="fdesc" data-f="desc" rows="2" maxlength="240" placeholder="Para qué es esta rutina">${esc(draft.desc)}</textarea></label>
  </div>`;
}

function summaryHTML(session, warnings) {
  const steps = buildSteps(session);
  const sets = steps.filter(s => s.kind === 'work');
  const load = {};
  for (const s of sets) {
    EX[s.ex].primary.forEach(m => load[m] = (load[m] || 0) + 1);
    EX[s.ex].secondary.forEach(m => load[m] = (load[m] || 0) + .5);
  }
  const top = Object.entries(load).sort((a, b) => b[1] - a[1]).slice(0, 7);
  const max = top[0]?.[1] || 1;
  return `<div class="kpis small"><div><b>${sets.length ? fmtMin(totalSecs(steps)) : '0 min'}</b><span>duración</span></div>
      <div><b>${sets.length}</b><span>series</span></div><div><b>${exercisesOf(session).length}</b><span>ejercicios</span></div></div>
    <h4>Músculos trabajados</h4>
    ${top.length ? `<div class="mbars">${top.map(([m, v]) => `<div><span>${esc(MUSCLES[m])}</span><i style="width:${v / max * 100}%"></i></div>`).join('')}</div>` : '<p class="muted small">Añade ejercicios para verlo.</p>'}
    ${warnings.length ? `<ul class="warn">${warnings.map(w => `<li>${esc(w)}</li>`).join('')}</ul>` : ''}
    <div class="sacts">
      <button class="btn primary" data-act="save" ${sets.length ? '' : 'disabled'}>Guardar</button>
      <button class="btn" data-act="try" ${sets.length ? '' : 'disabled'}>Probar ahora</button>
      <button class="btn" data-act="cancel">Cancelar</button>
    </div>`;
}

function editorShell(title, body) {
  root.innerHTML = `<section class="wrap pad">
    <button class="link back" data-act="cancel">‹ Mis rutinas</button>
    <h1>${title}</h1>
    <div class="bgrid"><div class="bmain">${body}</div><aside class="bside" id="bsum"></aside></div>
  </section>`;
  mountCanvases(root, { autoplay: false });
  bindOpen(root);
}

// --- Editor de sesión -----------------------------------------------------
function sessionWarnings() {
  const w = [];
  if (!draft.name.trim()) w.push('Ponle un nombre (si no, se llamará «Mi sesión»).');
  draft.blocks.forEach(b => { if (!b.circuit && !b.items.length) w.push(`El bloque «${b.name || 'sin nombre'}» está vacío y no se guardará.`); });
  return w;
}

function itemRow(it, bi, ii, n, next) {
  const ex = EX[it.ex], t = it.reps == null, solo = !(it.pair && ii > 0) && !next?.pair, techs = t || !solo ? [] : Object.keys(SPECIAL).filter(k => canSpecial(it.ex, k));
  return `${ii > 0 ? `<div class="pairwrap" data-b="${bi}" data-i="${ii}"><button class="pairbtn${it.pair ? ' on' : ''}" data-act="ipair" aria-pressed="${!!it.pair}">${it.pair ? 'Unido al anterior: sin descanso entre ellos · Separar' : '+ Unir con el anterior (biserie)'}</button></div>` : ''}<div class="irow${it.pair && ii > 0 ? ' paired' : ''}" data-b="${bi}" data-i="${ii}">
    <canvas data-ex="${ex.id}" aria-hidden="true"></canvas>
    <div class="iname"><button class="link" data-open="${ex.id}">${esc(ex.name)}</button><span class="muted small">${esc(typeName(ex.type))}</span></div>
    <div class="seg mini" role="group" aria-label="Medir por">
      <button data-act="imode" data-m="reps" class="${t ? '' : 'on'}">Reps</button><button data-act="imode" data-m="time" class="${t ? 'on' : ''}">Tiempo</button></div>
    <div class="nums">${num('sets', it.sets, 'Series', 'sets')}${t ? num('secs', it.secs, 'Segundos', 'secs') : num('reps', it.reps, 'Reps', 'reps')}${num('rest', it.rest, 'Descanso s', 'rest')}${techs.length ? `<label class="nf techsel"><span>Última serie</span><select data-f="tech"><option value="">Normal</option>${techs.map(k => `<option value="${k}" ${it.tech === k ? 'selected' : ''}>${SPECIAL[k].name}</option>`).join('')}</select></label>` : ''}</div>
    ${iconBtns('i', ii === 0, ii === n - 1)}
  </div>`;
}

function blockEditor(b, bi, n) {
  const circ = !!b.circuit;
  const c = circ && CIRC[b.circuit];
  return `<div class="bblk" data-b="${bi}">
    <div class="bbh">
      <input class="bname" data-f="bname" value="${esc(b.name)}" aria-label="Nombre del bloque" list="blocknames" maxlength="40">
      <div class="seg mini" role="group" aria-label="Tipo de bloque">
        <button data-act="bkind" data-m="items" class="${circ ? '' : 'on'}">Ejercicios</button><button data-act="bkind" data-m="circuit" class="${circ ? 'on' : ''}">Circuito</button></div>
      ${iconBtns('b', bi === 0, bi === n - 1)}
    </div>
    ${circ ? `<label class="nf wide"><span>Circuito</span><select data-f="circuit">${CIRCUITS.map(x => `<option value="${x.id}" ${x.id === b.circuit ? 'selected' : ''}>${esc(x.name)}${x.custom ? ' (mío)' : ''}</option>`).join('')}</select></label>
      ${c ? `<p class="muted small">${c.items.map(id => esc(EX[id].name)).join(' · ')} — ${c.rounds} vueltas de ${c.work}/${c.rest} s</p>` : ''}`
      : `${b.items.map((it, ii) => itemRow(it, bi, ii, b.items.length, b.items[ii + 1])).join('') || '<p class="muted small">Sin ejercicios todavía.</p>'}
      <button class="btn add" data-act="iadd">+ Añadir ejercicios</button>`}
  </div>`;
}

function renderSession() {
  editorShell(isNew ? 'Nueva sesión' : 'Editar sesión', `${headFields('s')}
    <datalist id="blocknames">${BLOCK_NAMES.map(n => `<option value="${n}">`).join('')}</datalist>
    ${draft.blocks.map((b, i) => blockEditor(b, i, draft.blocks.length)).join('')}
    <div class="addrow"><button class="btn" data-act="badd">+ Bloque de ejercicios</button><button class="btn" data-act="baddc">+ Bloque de circuito</button></div>`);
  const sum = () => { $('#bsum', root).innerHTML = summaryHTML(normalizeSession(draft), sessionWarnings()); };
  sum();

  root.oninput = e => {
    const f = e.target.dataset.f; if (!f) return;
    const bi = +e.target.closest('[data-b]')?.dataset.b, ii = +e.target.closest('[data-i]')?.dataset.i;
    if (['name', 'focus', 'desc', 'level'].includes(f)) draft[f] = e.target.value;
    else if (f === 'bname') draft.blocks[bi].name = e.target.value;
    else if (f === 'circuit') { draft.blocks[bi].circuit = e.target.value; return rerender(); }
    else draft.blocks[bi].items[ii][f] = e.target.value;
    sum();
  };
  root.onclick = e => {
    const b = e.target.closest('[data-act]'); if (!b) return;
    const act = b.dataset.act, bi = +b.closest('[data-b]')?.dataset.b, ii = +b.closest('[data-i]')?.dataset.i;
    const blk = draft.blocks[bi];
    switch (act) {
      case 'iup': move(blk.items, ii, -1); break;
      case 'idown': move(blk.items, ii, 1); break;
      case 'idel': blk.items.splice(ii, 1); break;
      case 'ipair': blk.items[ii].pair = !blk.items[ii].pair; break;
      case 'imode': {
        const it = blk.items[ii], ex = EX[it.ex];
        if (b.dataset.m === 'time') { delete it.reps; it.secs = ex.def.secs ?? 30; } else { delete it.secs; it.reps = ex.def.reps ?? 10; }
        break;
      }
      case 'iadd': return openPicker(id => blk.items.push(itemFrom(EX[id])));
      case 'bup': move(draft.blocks, bi, -1); break;
      case 'bdown': move(draft.blocks, bi, 1); break;
      case 'bdel': draft.blocks.splice(bi, 1); break;
      case 'bkind':
        if (b.dataset.m === 'circuit' && !blk.circuit) draft.blocks[bi] = { name: blk.name === 'Principal' ? 'Circuito' : blk.name, circuit: CIRCUITS[0].id };
        else if (b.dataset.m === 'items' && blk.circuit) draft.blocks[bi] = { name: blk.name, items: [] };
        break;
      case 'badd': draft.blocks.push({ name: draft.blocks.length ? 'Accesorios' : 'Principal', items: [] }); break;
      case 'baddc': draft.blocks.push({ name: 'Circuito', circuit: CIRCUITS[0].id }); break;
      case 'save': {
        const s = normalizeSession(draft); saveSession(s);
        return toList({ text: `«${s.name}» guardada. Ya aparece en Sesiones y Entrenar.` });
      }
      case 'try': return startWorkout(normalizeSession(draft));
      case 'cancel': return toList();
      default: return;
    }
    rerender();
  };
}

// --- Editor de circuito ---------------------------------------------------
function renderCircuit() {
  const n = draft.items.length;
  editorShell(isNew ? 'Nuevo circuito' : 'Editar circuito', `${headFields('c')}
    <div class="bblk">
      <h4>Tiempos</h4>
      <div class="nums">${num('work', draft.work, 'Trabajo s', 'work')}${num('rest', draft.rest, 'Pausa s', 'crest')}${num('rounds', draft.rounds, 'Vueltas', 'rounds')}${num('roundRest', draft.roundRest, 'Entre vueltas s', 'roundRest')}</div>
      <div class="tl" id="ctl" aria-hidden="true"></div>
    </div>
    <div class="bblk">
      <h4>Ejercicios, en orden</h4>
      ${draft.items.map((id, i) => `<div class="irow c" data-i="${i}"><canvas data-ex="${id}" aria-hidden="true"></canvas>
        <div class="iname"><button class="link" data-open="${id}">${esc(EX[id].name)}</button><span class="muted small">${esc(typeName(EX[id].type))}</span></div>
        ${iconBtns('i', i === 0, i === n - 1)}</div>`).join('') || '<p class="muted small">Sin ejercicios todavía.</p>'}
      <button class="btn add" data-act="iadd">+ Añadir ejercicios</button>
    </div>`);
  const sum = () => {
    const c = normalizeCircuit(draft);
    $('#ctl', root).innerHTML = c.items.map((id, i) => `<i class="w" style="flex:${c.work}"></i>${i < c.items.length - 1 ? `<i class="r" style="flex:${c.rest}"></i>` : ''}`).join('');
    $('#bsum', root).innerHTML = summaryHTML(circuitSession(c), draft.name.trim() ? [] : ['Ponle un nombre (si no, se llamará «Mi circuito»).']);
  };
  sum();
  root.oninput = e => {
    const f = e.target.dataset.f; if (!f) return;
    draft[f] = e.target.value; sum();
  };
  root.onclick = e => {
    const b = e.target.closest('[data-act]'); if (!b) return;
    const act = b.dataset.act, i = +b.closest('[data-i]')?.dataset.i;
    switch (act) {
      case 'iup': move(draft.items, i, -1); break;
      case 'idown': move(draft.items, i, 1); break;
      case 'idel': draft.items.splice(i, 1); break;
      case 'iadd': return openPicker(id => draft.items.push(id));
      case 'save': {
        const c = normalizeCircuit(draft); saveCircuit(c);
        return toList({ text: `«${c.name}» guardado. Ya aparece en Circuitos y puedes usarlo en tus sesiones.` });
      }
      case 'try': return startWorkout(circuitSession(normalizeCircuit(draft)));
      case 'cancel': return toList();
      default: return;
    }
    rerender();
  };
}

// --- Selector de ejercicios -----------------------------------------------
function openPicker(onAdd) {
  const dlg = $('#dlg');
  let type = 'todos', q = '', added = 0;
  dlg.innerHTML = `<div class="dhead"><div><h2>Añadir ejercicios</h2><p class="muted" id="pkcount">Pulsa los que quieras, en orden.</p></div>
      <button class="icon" data-x aria-label="Cerrar">✕</button></div>
    <div class="pkbar">
      <div class="chips scroll">${[{ id: 'todos', name: 'Todos' }, ...TYPES].map(t => `<button data-t="${t.id}" class="${t.id === type ? 'on' : ''}">${esc(t.name)}</button>`).join('')}</div>
      <input type="search" id="pkq" placeholder="Buscar ejercicio" aria-label="Buscar ejercicio" autocomplete="off">
    </div>
    <div class="pkgrid" id="pkg"></div>
    <div class="pkfoot"><button class="btn primary" data-x>Listo</button></div>`;
  const grid = $('#pkg', dlg);
  const draw = () => {
    const s = q.trim().toLowerCase();
    const list = EXERCISES.filter(e => (type === 'todos' || e.type === type) && (!s || e.name.toLowerCase().includes(s)));
    grid.innerHTML = list.map(e => `<button class="pk" data-add="${e.id}"><canvas data-ex="${e.id}" aria-hidden="true"></canvas>
      <strong>${esc(e.name)}</strong><span class="muted small">${levelDots(e.level)} ${esc(prescription(e.def))}</span><em class="pkn"></em></button>`).join('') || '<p class="empty">Nada coincide.</p>';
    mountCanvases(grid, { autoplay: false });
  };
  draw();
  $$('[data-t]', dlg).forEach(b => b.onclick = () => { type = b.dataset.t; $$('[data-t]', dlg).forEach(x => x.classList.toggle('on', x === b)); draw(); });
  $('#pkq', dlg).oninput = e => { q = e.target.value; draw(); };
  grid.onclick = e => {
    const b = e.target.closest('[data-add]'); if (!b) return;
    onAdd(b.dataset.add); added++;
    const n = b.querySelector('.pkn'); n.textContent = '+' + ((+n.textContent.slice(1) || 0) + 1);
    $('#pkcount', dlg).textContent = `${added} añadido${added === 1 ? '' : 's'}`;
  };
  dlg.onclick = e => { if (e.target === dlg || e.target.closest('[data-x]')) closeSheet(dlg); };
  dlg.onclose = () => { dlg.onclose = null; rerender(); };
  dlg.showModal();
}
