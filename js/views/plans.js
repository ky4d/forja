// Planes semanales y programas mensuales.
import { srcOf } from '../logic/moves.js';
import { toReal } from '../logic/pause.js';
import { WEEKLY, MONTHLY, SESS, WEEK, MONTH } from '../data/routines.js';
import { LEVELS } from '../data/catalog.js';
import { buildSteps, totalSecs } from '../logic/workout.js';
import { store } from '../logic/store.js';
import { setMyWeekDay } from '../logic/custom.js';
import { SESSIONS } from '../data/routines.js';
import { startWorkout } from './player.js';
import { levelDots } from './ui.js';
import { ICON } from './icons.js';
import { esc, $, $$, fmtMin, DAYS, DAYS_SHORT, today, addDays, mondayOf, iso, parseISO } from '../util.js';

let selWeek = null, selMonth = null;
export const showWeek = id => { selWeek = id; };
export const showMonth = id => { selMonth = id; };

const dayCell = (sid, i, mod, extra = '') => {
  const s = sid && SESS[sid];
  return s
    ? `<button class="day" data-sid="${sid}" ${extra}><span class="dname">${DAYS[i]}</span><strong>${esc(s.name)}</strong><span class="muted">${fmtMin(totalSecs(buildSteps(s, mod)))}</span></button>`
    : `<div class="day rest" ${extra}><span class="dname">${DAYS[i]}</span><strong>Descanso</strong><span class="muted">Recupera</span></div>`;
};

// Semanal y Mensual comparten la ficha «Planes»: se cambia de uno a otro aquí
const planHead = (on, title) => `<header class="listhead"><h1>${title}</h1><a class="btn small" href="#crear">${ICON.plus}Crear</a></header>
    <nav class="planpick" aria-label="Tipo de plan">${[['semanal', 'Semanal'], ['mensual', 'Mensual']].map(([r, t]) => `<a href="#${r}"${r === on ? ' aria-current="page"' : ''}>${t}</a>`).join('')}</nav>`;

export function renderWeekly(app) {
  const st = store.get();
  selWeek ??= st.weekly;
  const p = WEEK[selWeek];
  const sessions = p.days.filter(Boolean).length;
  const mins = p.days.reduce((t, sid) => t + (sid ? totalSecs(buildSteps(SESS[sid])) : 0), 0);
  app.innerHTML = `<section class="wrap pad">
    ${planHead('semanal', 'Plan semanal')}
    <p class="lead">Qué sesión toca cada día de la semana. El plan activo decide lo que ves en Inicio.</p>
    ${st.goal ? '<p class="gnote">Tienes un plan de objetivo activo: mientras dure, decide lo que toca cada día. <a href="#objetivo">Ver mi objetivo</a></p>' : ''}
    <div class="chips scroll" role="tablist">${WEEKLY.map(w => `<button role="tab" data-w="${w.id}" class="${w.id === selWeek ? 'on' : ''}">${esc(w.name)}${w.id === st.weekly ? ' · activo' : ''}</button>`).join('')}</div>
    <div class="phead">
      <div><h2>${esc(p.name)}</h2><p>${esc(p.desc)}</p>
        <div class="kpis small"><div><b>${sessions}</b><span>sesiones</span></div><div><b>${fmtMin(mins)}</b><span>por semana</span></div><div><b>${levelDots(p.level)}</b><span>${LEVELS[p.level]}</span></div></div></div>
      ${p.id === st.weekly && !st.monthly ? '<span class="badge">Plan activo</span>' : `<button class="btn primary" id="use">Usar este plan</button>`}
    </div>
    ${p.custom ? `<p class="muted">Elige la sesión de cada día. Las que crees en «Crear» también aparecen aquí.</p>
    <div class="week edit">${p.days.map((sid, i) => `<label class="day${sid ? '' : ' rest'}"><span class="dname">${DAYS[i]}</span>
      <select data-wd="${i}" aria-label="Sesión del ${DAYS[i]}"><option value="">Descanso</option>${SESSIONS.map(s => `<option value="${s.id}" ${s.id === sid ? 'selected' : ''}>${esc(s.name)}${s.custom ? ' (mía)' : ''}</option>`).join('')}</select>
      <span class="muted">${sid ? fmtMin(totalSecs(buildSteps(SESS[sid]))) : 'Recupera'}</span></label>`).join('')}</div>`
      : `<div class="week">${p.days.map((sid, i) => dayCell(sid, i, null)).join('')}</div>`}
  </section>`;
  $$('[data-w]', app).forEach(b => b.onclick = () => { selWeek = b.dataset.w; renderWeekly(app); });
  $('#use', app)?.addEventListener('click', () => { store.set({ weekly: p.id, monthly: null, monthlyStart: null }); renderWeekly(app); });
  $$('[data-sid]', app).forEach(b => b.onclick = () => startWorkout(SESS[b.dataset.sid]));
  $$('[data-wd]', app).forEach(s => s.onchange = () => { setMyWeekDay(+s.dataset.wd, s.value); renderWeekly(app); });
}

export function renderMonthly(app) {
  const st = store.get();
  selMonth ??= st.monthly || MONTHLY[0].id;
  const m = MONTH[selMonth], plan = WEEK[m.weekly];
  const active = st.monthly === m.id && st.monthlyStart;
  const start = active ? parseISO(st.monthlyStart) : addDays(mondayOf(today()), dayIndexToday() === 0 ? 0 : 7);
  const done = new Set(st.history.map(h => h.date + '|' + h.id));
  const t = iso(today());
  const maxF = Math.max(...m.weeks.map(w => w.reps * (1 + w.sets / 4)));

  app.innerHTML = `<section class="wrap pad">
    ${planHead('mensual', 'Programa mensual')}
    <p class="lead">Cuatro semanas sobre un plan semanal con progresión: el volumen sube y la última semana se ajusta para recuperar.</p>
    ${st.goal ? '<p class="gnote">Tienes un plan de objetivo activo: mientras dure, tiene prioridad sobre los programas mensuales. <a href="#objetivo">Ver mi objetivo</a></p>' : ''}
    <div class="chips scroll" role="tablist">${MONTHLY.map(x => `<button role="tab" data-m="${x.id}" class="${x.id === selMonth ? 'on' : ''}">${esc(x.name)}${x.id === st.monthly ? ' · activo' : ''}</button>`).join('')}</div>
    <div class="phead">
      <div><h2>${esc(m.name)}</h2><p>${esc(m.desc)}</p><p class="muted">Basado en el plan «${esc(plan.name)}»${active ? ` · empezó el ${esc(start.toLocaleDateString('es-ES', { day: 'numeric', month: 'long' }))}` : ''}.</p></div>
      ${active ? '<button class="btn" id="stop">Dejar el programa</button>' : `<button class="btn primary" id="go">Empezar el ${esc(start.toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', month: 'long' }))}</button>`}
    </div>
    <h3>Progresión</h3>
    <div class="prog">${m.weeks.map((w, i) => `<div class="pw"><span class="pl">Semana ${i + 1} · <b>${esc(w.name)}</b></span>
      <span class="pbarw"><i style="width:${(w.reps * (1 + w.sets / 4)) / maxF * 100}%"></i></span>
      <span class="pn">${w.sets > 0 ? '+' + w.sets + ' serie' : w.sets < 0 ? w.sets + ' serie' : 'series base'} · reps ×${w.reps}</span>
      <span class="muted pnote">${esc(w.note)}</span></div>`).join('')}</div>
    <h3>Calendario</h3>
    <div class="cal">
      <div class="crow head"><span></span>${DAYS_SHORT.map(d => `<span>${d}</span>`).join('')}</div>
      ${m.weeks.map((w, wi) => `<div class="crow"><span class="wk">S${wi + 1}</span>${plan.days.map((sid, di) => {
        const d0 = addDays(start, wi * 7 + di), d = active && !st.goal ? toReal(d0, start) : d0;
        if (active && !st.goal) sid = plan.days[(srcOf(d).getDay() + 6) % 7];
        const key = iso(d), s = sid && SESS[sid];
        const cls = ['cd', s ? '' : 'off', key === t ? 'today' : '', s && done.has(key + '|' + sid) ? 'done' : ''].join(' ');
        return s ? `<button class="${cls}" data-day="${sid}" data-wk="${wi}" title="${esc(s.name)}"><span class="num">${d.getDate()}</span><span class="ab">${esc(s.short)}</span><span class="full">${esc(s.name)}</span></button>`
          : `<span class="${cls}"><span class="num">${d.getDate()}</span></span>`;
      }).join('')}</div>`).join('')}
    </div>
    <p class="muted small">${Object.values(SESS).filter(s => plan.days.includes(s.id)).map(s => `<b>${esc(s.short)}</b> ${esc(s.name)}`).join(' · ')}. Las sesiones hechas aparecen marcadas.</p>
  </section>`;
  $$('[data-m]', app).forEach(b => b.onclick = () => { selMonth = b.dataset.m; renderMonthly(app); });
  $('#go', app)?.addEventListener('click', () => { store.set({ monthly: m.id, monthlyStart: iso(start), weekly: m.weekly }); renderMonthly(app); });
  $('#stop', app)?.addEventListener('click', () => { store.set({ monthly: null, monthlyStart: null }); renderMonthly(app); });
  $$('[data-day]', app).forEach(b => b.onclick = () => startWorkout(SESS[b.dataset.day], m.weeks[+b.dataset.wk]));
}

const dayIndexToday = () => (new Date().getDay() + 6) % 7;
