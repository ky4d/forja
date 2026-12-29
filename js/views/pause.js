// Pausa (#pausa): parar unos días por vacaciones o enfermedad. El plan se alarga y sigue donde lo
// dejaste, la racha no se rompe y la vuelta es más suave.
import { WHY, currentPause, pastPauses, pausedOn, daysOff, savePause, removePause, backToday, lighter } from '../logic/pause.js';
import { store } from '../logic/store.js';
import { planEnd, planStart, goalInfo } from '../logic/planner.js';
import { weekStreaks } from '../logic/stats.js';
import { ICON } from './icons.js';
import { esc, $, $$, iso, parseISO, today, addDays } from '../util.js';

let F = null, old = null, msg = '', err = '';
const dm = s => parseISO(s).toLocaleDateString('es-ES', { day: 'numeric', month: 'long' });
const days = n => `${n} ${n === 1 ? 'día' : 'días'}`;

// «Del 3 al 17 de agosto, de vacaciones»
export function pauseText(p) {
  const same = p.to && p.to.slice(0, 7) === p.from.slice(0, 7), why = WHY[p.why]?.text;
  const when = !p.to ? `Desde el ${dm(p.from)}, sin fecha de vuelta` : p.to === p.from ? `El ${dm(p.from)}` : `Del ${same ? parseISO(p.from).getDate() : dm(p.from)} al ${dm(p.to)}`;
  return when + (why ? `, ${why}` : '');
}
// Aviso corto para las pantallas del plan
export function pauseNote() {
  const p = currentPause(); if (!p) return '';
  return `<p class="gnote pnote2"><b>${pausedOn(today()) ? 'Plan en pausa' : 'Pausa prevista'}.</b> ${esc(pauseText(p))}. <a href="#pausa">Cambiar</a></p>`;
}
// Botón «Ya estoy de vuelta» [data-back]
export function bindBack(root, done) { $$('[data-back]', root).forEach(b => b.onclick = () => { backToday(); done(); }); }

export function render(app) { F = null; old = null; msg = err = ''; draw(app); return () => { F = null; }; }

function draw(app) {
  const cur = currentPause(), on = !!pausedOn(today()), past = pastPauses().slice(0, 8);
  if (!cur && !F) F = { why: 'viaje', from: iso(today()), to: iso(addDays(today(), 6)), open: false };
  app.innerHTML = `<section class="wrap pad pausepage">
    <header class="phead2"><span class="ctype">Vacaciones, enfermedad…</span><h1>Pausa</h1></header>
    ${msg ? `<div class="toast" role="status"><span>${esc(msg)}</span></div>` : ''}
    ${cur && !F ? `<section class="card2 pnow"><header><h2>${on ? 'Estás en pausa' : 'Pausa prevista'}</h2></header>
      <p class="pbig">${esc(pauseText(cur))}</p>
      <p class="muted">${on ? `Llevas ${days(Math.round((today() - parseISO(cur.from)) / 864e5) + 1)}.` : `Son ${days(daysOff(cur))}.`} ${effects(cur)}</p>
      <div class="actions">${on ? `<button class="btn primary" type="button" data-back>${ICON.check}Ya estoy de vuelta</button>` : ''}<button class="btn" type="button" id="pedit">Cambiar fechas</button>${on ? '' : '<button class="btn" type="button" id="pdel">Quitar la pausa</button>'}</div>
      ${on && cur.why === 'salud' ? '<p class="muted small">Si has tenido fiebre, espera a llevar un par de días sin ella y sin síntomas antes de volver. Si es una lesión o algo que no mejora, consulta con un profesional.</p>' : ''}</section>`
    : `<p class="lead">Para unos días sin perder nada: el plan te espera, la racha se conserva y la vuelta es más suave.</p>${form()}`}
    ${past.length ? `<h2>Pausas anteriores</h2><div class="card2"><ul class="wlist">${past.map((p, i) => `<li class="wrow"><span class="tx"><strong>${esc(pauseText(p))}</strong><span>${days(daysOff(p))}</span></span><button class="link small" type="button" data-rm="${i}" aria-label="Borrar la pausa: ${esc(pauseText(p))}">Borrar</button></li>`).join('')}</ul></div>
      <p class="muted small">Si borras una, esos días vuelven a contar para tu racha y tu plan.</p>` : ''}
  </section>`;
  msg = '';
  bindBack(app, () => { msg = '¡Qué bien tenerte de vuelta! El plan sigue donde lo dejaste.'; draw(app); });
  $('#pedit', app)?.addEventListener('click', () => { old = cur; F = { why: cur.why, from: cur.from, to: cur.to || iso(today()), open: !cur.to }; draw(app); });
  $('#pdel', app)?.addEventListener('click', () => { removePause(cur); msg = 'Pausa quitada.'; draw(app); });
  $$('[data-rm]', app).forEach(b => b.onclick = () => { removePause(past[+b.dataset.rm]); msg = 'Pausa borrada.'; draw(app); });
  bindForm(app);
}

// Qué va a pasar con esta pausa
function effects(p) {
  const g = store.get().goal, out = [], pct = lighter(p);
  if (g?.start && planEnd(g) >= parseISO(p.from)) out.push(p.to ? `Tu plan de «${esc(goalInfo(g).short.toLowerCase())}» terminará el ${dm(iso(planEnd(g)))}.` : `Tu plan se alargará lo que dure la pausa.`);
  if (pct) out.push(`Al volver, la primera semana tendrá una serie menos por ejercicio y los pesos bajarán un ${pct} % la primera vez.`);
  return out.join(' ');
}
function form() {
  const p = { from: F.from, to: F.open ? null : F.to, why: F.why }, n = p.to && p.to >= p.from ? daysOff(p) : 0;
  const g = store.get().goal, plan = g?.start && planStart(g) <= addDays(today(), 60), wk = Math.round(n / 7), sk = weekStreaks(store.get().history).cur;
  return `<form class="card2 pform" id="pform" novalidate>
    <div class="nf"><span>Motivo</span><div class="seg" role="group" aria-label="Motivo">${Object.entries(WHY).map(([k, w]) => `<button type="button" data-why="${k}" class="${k === F.why ? 'on' : ''}" aria-pressed="${k === F.why}">${w.name}</button>`).join('')}</div></div>
    <div class="pdates"><label class="nf"><span>Primer día sin entrenar</span><input type="date" id="pfrom" value="${F.from}" min="${iso(addDays(today(), -90))}" required></label>
      ${F.open ? '' : `<label class="nf"><span>Último día</span><input type="date" id="pto" value="${F.to}" min="${F.from}"></label>`}</div>
    <label class="fauto"><input type="checkbox" id="popen" ${F.open ? 'checked' : ''}><span>Aún no sé cuándo vuelvo</span></label>
    <ul class="marks ok peff">
      <li>${ICON.check}<span>${F.open ? 'El plan se para y sigue donde lo dejaste cuando avises de que has vuelto.' : wk ? `${plan ? 'Tu plan se alarga' : 'Si sigues un programa, se alarga'} ${wk} ${wk === 1 ? 'semana' : 'semanas'} y sigue donde lo dejaste.` : 'Son pocos días, así que las fechas del plan no se mueven. Podrás recuperar esas sesiones en tus días libres.'}</span></li>
      <li>${ICON.check}<span>${sk > 1 ? `Tu racha de ${sk} semanas no se rompe.` : 'Estos días no rompen tu racha.'}</span></li>
      <li>${ICON.check}<span>${F.open || n >= 5 ? `La vuelta es más suave: una serie menos la primera semana y menos peso la primera vez${n ? ` (un ${lighter(p)} %)` : ''}.` : 'Con tan pocos días vuelves con tus pesos de siempre.'}</span></li></ul>
    ${err ? `<p class="sugg down" role="alert">${esc(err)}</p>` : ''}
    <div class="actions"><button class="btn primary" type="submit">${old ? 'Guardar cambios' : F.to < iso(today()) && !F.open ? 'Apuntar la pausa' : 'Poner la pausa'}</button>${old ? '<button class="btn" type="button" id="pno">Cancelar</button>' : ''}</div></form>`;
}
function bindForm(app) {
  const f = $('#pform', app); if (!f) return;
  const read = () => { F.from = $('#pfrom', app).value || F.from; if ($('#pto', app)) F.to = $('#pto', app).value || F.to; F.open = $('#popen', app).checked; };
  const again = () => { read(); err = ''; const id = document.activeElement?.id, y = scrollY; draw(app); scrollTo(0, y); if (id) $('#' + id, app)?.focus({ preventScroll: true }); };
  $$('[data-why]', app).forEach(b => b.onclick = () => { F.why = b.dataset.why; again(); });
  ['#pfrom', '#pto', '#popen'].forEach(s => { const i = $(s, app); if (i) i.onchange = () => { read(); if (s === '#pfrom' && F.to < F.from) F.to = iso(addDays(parseISO(F.from), 6)); if ($('#pto', app)) $('#pto', app).value = F.to; again(); }; });
  $('#pno', app)?.addEventListener('click', () => { F = old = null; err = ''; draw(app); });
  f.onsubmit = e => {
    e.preventDefault(); read();
    err = savePause({ from: F.from, to: F.open ? null : F.to, why: F.why }, old);
    if (err) return draw(app);
    msg = old ? 'Pausa actualizada.' : 'Pausa guardada.'; F = old = null; draw(app); scrollTo(0, 0);
  };
}
