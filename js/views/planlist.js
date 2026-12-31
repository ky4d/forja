// Lista de todos los ejercicios del entreno guiado: pantalla de antes de empezar y ventana que se
// abre en cualquier momento del entreno. Tocar un ejercicio enseña su ficha.
import { closeSheet } from '../anim/motion.js';
import { EX } from '../data/exercises.js';
import { EQUIP } from '../data/catalog.js';
import { overview } from '../logic/overview.js';
import { totalSecs } from '../logic/workout.js';
import { specialName } from '../logic/special.js';
import { mountCanvases, openExercise } from './ui.js';
import { ICON } from './icons.js';
import { safety } from '../logic/casa.js';
import { homeGear } from '../logic/kit.js';
import { esc, $, $$, fmtMin } from '../util.js';

const nf = n => n.toLocaleString('es-ES');
const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;
function dose(x, kg) {
  const n = x.round ? plural(x.of, 'vuelta', 'vueltas') : plural(x.of, 'serie', 'series');
  return `${n} de ${x.mode === 'reps' ? plural(x.reps, 'repetición', 'repeticiones') : `${x.secs} s`}${kg ? ` · ${nf(kg)} kg` : ''}`;
}
// kgOf(id): peso previsto; can: grupos que se pueden hacer ahora mismo
function listHTML(items, kgOf, can = []) {
  const out = []; let block = null; const seen = new Set();
  for (const x of items) {
    if (x.block !== block) { if (block !== null) out.push('</ol></section>'); block = x.block; out.push(`<section class="card2 plsec"><header><h2>${esc(block)}</h2></header><ol class="pllist">`); }
    const st = { now: x.done ? `Ahora · ${x.done} de ${x.of}` : 'Ahora', done: 'Hecho', skip: x.done ? `${x.done} de ${x.of}` : 'Saltado', todo: x.done ? `${x.done} de ${x.of}` : '' }[x.state];
    const go = can.includes(x.group) && !seen.has(x.group); seen.add(x.group);
    out.push(`<li class="plrow ${x.state}"${x.now ? ' aria-current="step"' : ''}><button class="plopen" type="button" data-pl="${x.ex}"><canvas data-ex="${x.ex}" aria-hidden="true"></canvas>
      <span class="tx"><strong>${esc(EX[x.ex].name)}</strong><span>${esc(dose(x, kgOf(x.ex)))}${x.tech ? ` · ${esc(specialName(x.tech).toLowerCase())}` : ''}</span>${x.painFrom ? `<small>En lugar de ${esc(EX[x.painFrom].name)}, por tu molestia</small>` : x.up ? `<small>Subes de nivel: ya dominas ${esc(EX[x.up].name)}</small>` : x.homeFrom ? `<small>En lugar de ${esc(EX[x.homeFrom].name)}</small>` : ''}${x.slow ? '<small>Baja contando tres</small>' : ''}</span></button>
      ${st ? `<span class="plst">${x.state === 'done' ? ICON.check : ''}${st}</span>` : ''}${go ? `<button class="btn small plgo" type="button" data-plgo="${x.group}">Hacer ahora</button>` : ''}</li>`);
  }
  if (block !== null) out.push('</ol></section>');
  return out.join('');
}
const bind = root => $$('[data-pl]', root).forEach(b => b.onclick = () => openExercise(EX[b.dataset.pl], { plain: true }));

// Pantalla de antes de empezar. Devuelve cómo desmontarla
export function planIntro(app, { session, steps, kgOf, onStart, onCancel }) {
  const items = overview(steps, 0, [], false), nEx = new Set(items.map(x => x.ex)).size, nSets = items.reduce((t, x) => t + x.of, 0);
  const cuida = safety([...new Set(items.map(x => x.ex))], session.home);
  const kit = [...new Set(items.flatMap(x => session.home ? homeGear(x.ex) : EX[x.ex].equip))].filter(q => q !== 'corporal').map(q => EQUIP[q]);
  app.innerHTML = `<section class="wrap pad plpage icx"><button class="link exback" type="button" id="plback">‹ Volver</button>
    <header class="phead2"><span class="ctype">${fmtMin(totalSecs(steps))}, ${nEx} ${nEx === 1 ? 'ejercicio' : 'ejercicios'} y ${nSets} ${items.every(x => x.round) ? 'intervalos' : 'series'}</span><h1>${esc(session.name)}</h1></header>
    ${kit.length ? `<p class="muted plkit"><b>Necesitas:</b> ${esc(kit.join(', ').toLowerCase())}.</p>` : ''}
    ${cuida.length ? `<section class="cuida" aria-label="Antes de empezar"><h2>Antes de empezar</h2><ul>${cuida.map(t => `<li>${esc(t)}</li>`).join('')}</ul></section>` : ''}
    ${listHTML(items, kgOf)}
    <div class="pldock"><button class="btn primary wide" type="button" id="plgo">Empezar</button></div></section>`;
  const views = mountCanvases(app); bind(app);
  $('#plgo', app).onclick = onStart; $('#plback', app).onclick = onCancel;
  return () => views.forEach(v => v.destroy());
}

// Ventana durante el entreno. get(): { steps, idx, marks, can, line, left }; se repinta al cambiar de paso
export function planDialog({ name, get, kgOf, onGo, onKeep, onClose }) {
  const d = document.createElement('dialog'); d.id = 'pldlg'; d.className = 'icx'; d.setAttribute('aria-label', 'Ejercicios del entreno');
  document.body.append(d);
  let views = [], at = -1;
  let told = false;
  const tell = () => { if (!told) { told = true; onClose(); } };
  const leave = () => { if (told) return; tell(); closeSheet(d); }; // el entreno sigue ya, mientras la lista baja
  const line = () => { const l = $('#plline', d), t = get().line; if (l && l.textContent !== t) l.textContent = t; };
  const draw = () => {
    const g = get(), items = overview(g.steps, g.idx, g.marks), n = items.reduce((t, x) => t + x.of, 0), ok = items.reduce((t, x) => t + x.done, 0), top = $('.plbody', d)?.scrollTop;
    views.forEach(v => v.destroy()); at = g.idx;
    d.innerHTML = `<div class="plhead"><div><span class="ctype">${esc(name)}</span><h2>Ejercicios</h2><p class="muted small">${ok} de ${n} series hechas · quedan ${fmtMin(g.left)}</p></div><button class="pround" type="button" data-x aria-label="Cerrar la lista">${ICON.x}</button></div>
      <div class="plbody">${listHTML(items, kgOf, g.can)}</div>
      <div class="plfoot"><p class="small" id="plline"></p><button class="btn primary wide" type="button" id="plkeep">Seguir entrenando</button></div>`;
    views = mountCanvases(d); bind(d); line();
    $$('[data-x]', d).forEach(b => b.onclick = () => leave());
    $('#plkeep', d).onclick = () => { onKeep(); leave(); };
    $$('[data-plgo]', d).forEach(b => b.onclick = () => { onGo(b.dataset.plgo); leave(); });
    if (top != null) $('.plbody', d).scrollTop = top; else requestAnimationFrame(() => { const c = $('.plrow.now', d); if (c) $('.plbody', d).scrollTop = Math.max(0, c.offsetTop - 90); });
  };
  d.onclick = e => { if (e.target === d) leave(); };
  let live = true;
  const kill = () => { if (!live) return false; live = false; views.forEach(v => v.destroy()); d.remove(); return true; };
  d.addEventListener('close', () => { if (kill()) tell(); });
  draw(); d.showModal();
  return { tick() { if (!live) return; if (get().idx !== at) draw(); else line(); }, destroy: kill };
}
