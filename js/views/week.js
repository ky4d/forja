// Organiza tu semana (#semana): cambia una sesión de día intercambiándola con otro.
import { plannedFor, buildSteps, totalSecs } from '../logic/workout.js';
import { swapDays, resetWeek, weekHasMoves, isMoved, srcOf } from '../logic/moves.js';
import { loadOfSession } from '../logic/stretch.js';
import { MUSCLES } from '../data/catalog.js';
import { store } from '../logic/store.js';
import { currentPause } from '../logic/pause.js';
import { pauseNote } from './pause.js';
import { ICON } from './icons.js';
import { esc, $, $$, iso, parseISO, today, addDays, mondayOf, fmtMin, DAYS } from '../util.js';

let sel = null, msg = '';

export function render(app) { sel = null; msg = ''; draw(app); }

function days(mon) {
  const t = today(), done = new Set(store.get().history.map(h => h.date + '|' + h.id));
  return [...Array(7)].map((_, i) => {
    // makeup: «recuperar sesión perdida» es una propuesta de hoy, no el plan de ese día
    const d = addDays(mon, i), p = plannedFor(d), s = p.makeup ? null : p.session;
    return { d, k: iso(d), s, p, past: d < t, isT: iso(d) === iso(t), ok: !!s && done.has(iso(d) + '|' + s.id), moved: isMoved(d) };
  });
}
// ¿Se pueden intercambiar? Una sesión pasada sin hacer solo puede ir a un día libre
const free = x => !x.s || x.p.optional;
const canPick = x => !x.ok && x.s && (!x.past || !x.p.optional);
function canSwap(a, b) {
  if (a.p.paused || b.p.paused || a.k === b.k || a.ok || b.ok || a.p.source !== b.p.source) return false;
  if (b.past || a.past && !free(b)) return false;
  return true;
}
// Aviso si dos días seguidos cargan mucho los mismos músculos
function clash(list) {
  const top = x => { if (!x.s || x.p.optional) return []; const l = Object.entries(loadOfSession(x.s)).sort((a, b) => b[1] - a[1]); return l.slice(0, 2).filter(([, v]) => v >= 6).map(([m]) => m); };
  for (let i = 0; i < list.length - 1; i++) {
    if (!list[i].moved && !list[i + 1].moved || list[i].past) continue;
    const m = top(list[i]).filter(x => top(list[i + 1]).includes(x));
    if (m.length) return `El ${DAYS[i].toLowerCase()} y el ${DAYS[i + 1].toLowerCase()} trabajan seguidos ${m.map(x => MUSCLES[x].toLowerCase()).join(' y ')}. Si puedes, deja un día en medio para recuperar.`;
  }
  return '';
}

function draw(app) {
  const mon0 = mondayOf(today()), weeks = [0, 1].map(w => addDays(mon0, w * 7)).map(mon => ({ mon, list: days(mon) }));
  const picked = sel && weeks.flatMap(w => w.list).find(x => x.k === sel);
  const row = (x, i, list) => {
    const target = picked && list.includes(picked) && canSwap(picked, x), on = sel === x.k;
    const sub = x.ok ? 'Hecha' : x.s ? `${x.p.optional ? 'Opcional · ' : ''}${x.past ? 'Sin hacer · ' : ''}${fmtMin(totalSecs(buildSteps(x.s, x.p.mod)))}` : x.p.paused ? 'En pausa' : 'Día libre';
    const act = on ? 'Cancelar' : target ? 'Poner aquí' : !picked && canPick(x) ? 'Mover' : '';
    return `<li class="wrow${x.isT ? ' today' : ''}${x.s ? '' : ' rest'}${on ? ' on' : ''}${target ? ' target' : ''}${x.ok ? ' done' : ''}">
      <span class="wday"><b>${DAYS[i].slice(0, 3)}</b>${x.d.getDate()}</span>
      <span class="tx"><strong>${x.s ? esc(x.s.name) : 'Descanso'}</strong><span>${esc(sub)}${x.moved ? ` · <em>era del ${esc(srcOf(x.d).toLocaleDateString('es-ES', { weekday: 'long' }))}</em>` : ''}</span></span>
      ${act ? `<button class="btn small${target ? ' primary' : ''}" type="button" data-day="${x.k}" aria-label="${act}: ${esc(x.s ? x.s.name : 'descanso')}, ${DAYS[i].toLowerCase()} ${x.d.getDate()}">${act}</button>` : x.ok ? `<span class="wok">${ICON.check}</span>` : ''}</li>`;
  };
  app.innerHTML = `<section class="wrap pad weekplan">
    <header class="phead2"><span class="ctype">${esc(plannedFor(today()).source)}</span><h1>Organiza tu semana</h1></header>
    <p class="lead">${picked ? `Elige a qué día pasas «${esc(picked.s.name)}». Lo que hubiera ese día se cambia por esto.` : 'Toca «Mover» en una sesión y luego el día donde la quieres. Las dos se intercambian, así no pierdes ninguna.'}</p>
    ${msg ? `<div class="toast" role="status"><span>${esc(msg)}</span></div>` : ''}
    ${currentPause() ? '' : `<a class="btn small" href="#pausa">${ICON.pause}Voy a parar unos días</a>`}
    ${pauseNote()}
    ${weeks.map((w, wi) => { const c = clash(w.list); return `<section class="card2" aria-label="${wi ? 'Semana que viene' : 'Esta semana'}">
      <header><h2>${wi ? 'Semana que viene' : 'Esta semana'}</h2>${weekHasMoves(w.mon) ? `<button class="link" type="button" data-reset="${iso(w.mon)}">Dejarla como estaba</button>` : ''}</header>
      <ul class="wlist">${w.list.map(row).join('')}</ul>
      ${c ? `<p class="sugg down">${esc(c)}</p>` : ''}</section>`; }).join('')}
  </section>`;
  $$('[data-day]', app).forEach(b => b.onclick = () => {
    const k = b.dataset.day;
    if (!sel) { sel = k; msg = ''; } else if (sel === k) sel = null;
    else {
      const x = weeks.flatMap(w => w.list).find(y => y.k === k), name = picked.s.name;
      if (swapDays(parseISO(sel), parseISO(k))) msg = `«${name}» pasa al ${x.d.toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric' })}.`;
      sel = null;
    }
    draw(app);
    const f = $(sel ? '.wrow.on button' : '.toast', app); f?.focus?.();
  });
  $$('[data-reset]', app).forEach(b => b.onclick = () => { resetWeek(parseISO(b.dataset.reset)); sel = null; msg = 'La semana vuelve a estar como en tu plan.'; draw(app); });
}
