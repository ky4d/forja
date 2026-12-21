// Inicio: la sesión de hoy con su animación, la semana y el historial.
import { EX } from '../data/exercises.js';
import { SESS } from '../data/routines.js';
import { AnimationView, ON_RED } from '../anim/view.js';
import { buildSteps, totalSecs, exercisesOf, plannedFor } from '../logic/workout.js';
import { store } from '../logic/store.js';
import { goalInfo, planStart } from '../logic/planner.js';
import { startWorkout, activeWorkout } from './player.js';
import { navigate } from '../nav.js';
import { daysSinceBackup } from '../logic/backup.js';
import { evaluate } from '../logic/achievements.js';
import { plateaus, plateauText } from '../logic/plateau.js';
import { canRepeat, repeatSession } from '../logic/repeat.js';
import { intakeCard } from './intake.js';
import { kmText, paceText } from '../logic/cardio.js';
import { painZones, ZONES } from '../logic/pain.js';
import { todayChanges } from './pain.js';
import { esc, $, $$, fmtMin, fmtDate, today, addDays, mondayOf, iso, parseISO, DAYS } from '../util.js';

// Iconos de línea (24 × 24)
const sv = d => `<svg viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
const ICON = {
  clock: sv('<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>'),
  list: sv('<path d="M9 6h11M9 12h11M9 18h11M4.5 6h.01M4.5 12h.01M4.5 18h.01"/>'),
  layers: sv('<path d="m12 3 9 5-9 5-9-5z"/><path d="m3 13 9 5 9-5"/>'),
  play: '<svg viewBox="0 0 24 24" aria-hidden="true" style="fill:currentColor;stroke:none"><path d="M8 5.5v13l11-6.5z"/></svg>',
  dumbbell: sv('<path d="M6.5 6.5v11M17.5 6.5v11M3.5 9v6M20.5 9v6M6.5 12h11"/>'),
  heart: sv('<path d="M12 20s-7.5-4.6-7.5-10.2A4.3 4.3 0 0 1 12 7a4.3 4.3 0 0 1 7.5 2.8C19.5 15.4 12 20 12 20z"/><path d="M7 12h2.5l1.5-2.5 2 5 1.5-2.5H17"/>'),
  target: sv('<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.2"/>'),
  cal: sv('<rect x="3.5" y="5" width="17" height="15.5" rx="3"/><path d="M8 3v4M16 3v4M3.5 10h17"/>'),
  alert: sv('<path d="M12 9v4M12 17h.01"/><path d="M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z"/>'),
  trend: sv('<path d="M3 17l6-6 4 4 8-8"/><path d="M15 7h6v6"/>'),
  shield: sv('<path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z"/><path d="m9 12 2 2 4-4"/>'),
  user: sv('<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 3.6-7 8-7s8 3 8 7"/>'),
};

export function render(app) {
  const st = store.get();
  const d0 = today(), p = plannedFor(d0);
  const s = p.session || SESS['movilidad'];
  const steps = buildSteps(s, p.mod);
  const ids = exercisesOf(s).filter(id => EX[id].type !== 'movilidad' || !p.session);
  const live = activeWorkout();

  const mon = mondayOf(d0);
  const week = [...Array(7)].map((_, i) => { const d = addDays(mon, i); return { d, ...plannedFor(d) }; });
  const weekKeys = week.map(w => iso(w.d));
  const hist = st.history;
  const thisWeek = hist.filter(h => weekKeys.includes(h.date));
  const doneKeys = new Set(hist.map(h => h.date + '|' + h.id));
  let streak = 0;
  for (let i = 0; i < 365; i++) { const k = iso(addDays(d0, -i)); if (hist.some(h => h.date === k)) streak++; else if (i > 0) break; }

  const ev = evaluate(), L = ev.level, ch = ev.challenge, lp = (L.xp - L.from) / (L.to - L.from);

  // Anillos de la semana: sesiones, minutos y días seguidos
  const planned = week.filter(w => w.session && !w.optional);
  const goalS = planned.length || 3, goalMin = Math.max(30, Math.round(planned.reduce((t, w) => t + totalSecs(buildSteps(w.session, w.mod)), 0) / 60));
  const doneS = new Set(thisWeek.map(h => h.date)).size, doneMin = Math.round(thisWeek.reduce((t, h) => t + h.secs, 0) / 60);
  const pct = (a, b) => Math.min(100, b ? a / b * 100 : 0).toFixed(1);
  const ring = (r, cls, v) => `<circle class="t" cx="60" cy="60" r="${r}"/>${+v > 0 ? `<circle class="${cls}" cx="60" cy="60" r="${r}" pathLength="100" stroke-dasharray="${v} 100"/>` : ''}`;

  // Próximas sesiones de la semana (de hoy en adelante, sin hacer)
  const next = week.map((w, i) => ({ ...w, i })).filter(w => w.session && iso(w.d) >= iso(d0) && !doneKeys.has(iso(w.d) + '|' + w.session.id)).slice(0, 3);
  const name = st.profile?.name?.trim().split(/\s+/)[0] || '';
  const h0 = new Date().getHours(), hi = h0 < 6 ? 'Buenas noches' : h0 < 14 ? 'Buenos días' : h0 < 21 ? 'Buenas tardes' : 'Buenas noches';

  // Avisos: cada uno con su icono, una línea y una acción
  const notes = [];
  if (st.history.length >= 3 && (daysSinceBackup() ?? 99) > 30) notes.push(`<div class="note2 bkremind"><span class="ni">${ICON.shield}</span><span class="nt"><strong>Copia de seguridad</strong><span>${daysSinceBackup() == null ? 'Aún no has guardado una copia de tus datos.' : `Tu última copia es de hace ${daysSinceBackup()} días.`} La necesitarás si cambias de móvil.</span></span><a class="btn small" href="#perfil">Hacer copia</a></div>`);
  if (st.goal) { if (planStart(st.goal) > d0) notes.push(`<div class="note2 banner"><span class="ni">${ICON.target}</span><span class="nt"><strong>${esc(goalInfo(st.goal).name)}</strong><span>Tu plan empieza el ${esc(fmtDate(planStart(st.goal)))}. Hasta entonces sigues con tu plan actual.</span></span><a class="btn small" href="#objetivo">Ver plan</a></div>`); }
  else notes.push(`<div class="note2 hot banner"><span class="ni">${ICON.target}</span><span class="nt"><strong>¿Tienes un objetivo?</strong><span>Dinos qué quieres conseguir y en cuánto tiempo, y te creamos el plan completo.</span></span><a class="btn small" href="#objetivo">Elegir</a></div>`);
  if (d0.getDate() <= 7 && hist.some(h => h.date.slice(0, 7) === iso(addDays(d0, -d0.getDate())).slice(0, 7))) notes.push(`<div class="note2 banner"><span class="ni">${ICON.cal}</span><span class="nt"><strong>Tu resumen de ${esc(addDays(d0, -d0.getDate()).toLocaleDateString('es-ES', { month: 'long' }))}</strong><span>Días entrenados, récords, logros y cómo ha cambiado tu cuerpo.</span></span><a class="btn small" href="#resumen">Ver</a></div>`);
  { const z = painZones(); if (z.length) { const c = todayChanges(); notes.push(`<div class="note2 banner"><span class="ni">${ICON.alert}</span><span class="nt"><strong>Molestias: ${esc(z.map(k => ZONES[k].name).join(' · '))}</strong><span>${c.length ? `Hoy cambiamos ${c.length} ${c.length === 1 ? 'ejercicio' : 'ejercicios'} para no cargar esa zona.` : 'Tu sesión de hoy no la carga.'} ¿Sigue molestando?</span></span><a class="btn small" href="#molestias">Revisar</a></div>`); } }
  { const pl = plateaus(hist)[0]; if (pl) notes.push(`<div class="note2 banner"><span class="ni">${ICON.trend}</span><span class="nt"><strong>Estancamiento: ${esc(EX[pl.id].name)}</strong><span>${esc(plateauText(pl))}.</span></span><a class="btn small" href="#progreso">Ver qué hacer</a></div>`); }

  app.innerHTML = `<section class="wrap home">
    <header class="hello">
      <div><span class="ctype">${esc(fmtDate(d0))}</span><h1>${esc(hi)}${name ? `, ${esc(name)}` : ''}</h1></div>
      <a class="avatar" href="#perfil" aria-label="Mi perfil">${name ? esc(name[0].toUpperCase()) : ICON.user}</a>
    </header>

    <article class="todaycard" aria-label="Sesión de hoy">
      <span class="tc-tag"><i></i>Hoy · ${esc(p.source)}${p.week != null ? ` · semana ${p.week + 1}` : ''}</span>
      <figure class="tc-stage"><canvas id="hcanvas" aria-label="Animación del ejercicio"></canvas><figcaption id="hcap"></figcaption></figure>
      <div class="tc-text">
        <h2>${p.session ? esc(s.name) + (p.optional ? ' <small>(opcional)</small>' : '') : 'Hoy toca descanso'}</h2>
        <p>${p.session ? esc(p.goal ? (p.makeup ? `Te saltaste esta sesión el ${parseISO(p.makeup.from).toLocaleDateString('es-ES', { weekday: 'long' })}. Hoy tienes el día libre: buen momento para recuperarla.` : p.optional ? 'Hoy es día de descanso. Si te apetece, haz esta sesión suave de 15 minutos para recuperar mejor.' : `${s.focus}. ${p.mod.note}`) : s.desc) : 'Recuperar también es entrenar. Si te apetece moverte, prueba la sesión de movilidad.'}</p>
        <div class="tc-meta"><span>${ICON.clock}${fmtMin(totalSecs(steps))}</span><span>${ICON.list}${exercisesOf(s).length} ejercicios</span><span>${ICON.layers}${steps.filter(x => x.kind === 'work').length} series</span></div>
      </div>
      <div class="tc-actions">
        ${live ? `<button class="btn light" id="resume">${ICON.play}Continuar «${esc(live.session.name)}»</button>` : ''}
        <button class="btn ${live ? 'ghost' : 'light'}" id="start">${live ? '' : ICON.play}${p.session ? 'Empezar sesión' : 'Hacer movilidad'}</button>
        <a class="btn ghost" href="#sesiones" aria-label="Ver todas las sesiones">Sesiones</a>
      </div>
    </article>

    ${notes.length ? `<div class="notes2">${notes.join('')}</div>` : ''}

    <div class="hgrid2">
      <section class="card2" aria-labelledby="h-week">
        <header><h2 id="h-week">Esta semana</h2><a href="#${st.goal && week.some(w => w.goal) ? 'objetivo' : st.monthly ? 'mensual' : 'semanal'}">${esc(p.source)} ›</a></header>
        <div class="wstrip">${week.map((w, i) => {
          const k = iso(w.d), isT = k === iso(d0), ok = w.session && doneKeys.has(k + '|' + w.session.id) || (!w.session && hist.some(h => h.date === k));
          const cls = `wd${isT ? ' today' : ''}${ok ? ' done' : ''}${w.session ? ' plan' : ' rest'}`;
          const t = w.session ? `${DAYS[i]} ${w.d.getDate()}: ${w.session.name}${ok ? ', hecha' : ''}` : `${DAYS[i]} ${w.d.getDate()}: descanso`;
          return w.session
            ? `<button class="${cls}" data-i="${i}" type="button" aria-label="${esc(t)}" title="${esc(w.session.name)}"><span class="l">${DAYS[i].slice(0, 1)}</span><span class="n">${w.d.getDate()}</span><span class="s"></span></button>`
            : `<div class="${cls}" aria-label="${esc(t)}"><span class="l">${DAYS[i].slice(0, 1)}</span><span class="n">${w.d.getDate()}</span><span class="s"></span></div>`;
        }).join('')}</div>
        ${next.length ? `<ul class="wnext">${next.map(w => `<li><button type="button" data-i="${w.i}"><span class="ic">${esc(DAYS[w.i].slice(0, 2))}</span><span class="tx"><strong>${esc(w.session.name)}</strong><span>${iso(w.d) === iso(d0) ? 'Hoy' : esc(w.d.toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric' }))} · ${w.optional ? 'opcional · ' : ''}${fmtMin(totalSecs(buildSteps(w.session, w.mod)))}</span></span><span class="chev" aria-hidden="true">›</span></button></li>`).join('')}</ul>`
          : `<p class="muted small" style="margin:12px 0 0">No te quedan sesiones esta semana. ¡Buen trabajo!</p>`}
      </section>

      <section class="card2" aria-labelledby="h-rings">
        <header><h2 id="h-rings">Tu actividad</h2><a href="#progreso">Progreso ›</a></header>
        <div class="rings">
          <svg viewBox="0 0 120 120" aria-hidden="true">${ring(52, 'r1', pct(doneS, goalS))}${ring(39, 'r2', pct(doneMin, goalMin))}${ring(26, 'r3', pct(Math.min(streak, 7), 7))}</svg>
          <div class="rlegend">
            <div><i style="background:#f2401f"></i><b>${doneS}<small> / ${goalS}</small></b><span>sesiones esta semana</span></div>
            <div><i style="background:#ff9f1c"></i><b>${doneMin}<small> / ${goalMin} min</small></b><span>minutos entrenados</span></div>
            <div><i style="background:#7c5cff"></i><b>${streak}<small> ${streak === 1 ? 'día' : 'días'}</small></b><span>seguidos entrenando</span></div>
          </div>
        </div>
        <div class="stats" hidden><div><b>${thisWeek.length}</b><span>sesiones esta semana</span></div><div><b>${hist.length}</b><span>sesiones en total</span></div></div>
      </section>
    </div>

    <div id="intake"></div>

    <a class="achstrip" href="#logros">
      <div class="lvring" aria-hidden="true"><svg viewBox="0 0 120 120"><circle class="bg" cx="60" cy="60" r="52"/><circle class="fg" cx="60" cy="60" r="52" pathLength="100" stroke-dasharray="${(lp * 100).toFixed(1)} 100"/></svg><b>${L.n}</b></div>
      <div><strong>Nivel ${L.n} · ${esc(L.title)}</strong><span>Reto del mes: ${esc(ch.name)} · ${ch.done ? '¡superado!' : `${ch.value} de ${ch.target}`}</span><div class="abar" aria-hidden="true"><i style="width:${Math.round(ch.value / ch.target * 100)}%"></i></div></div>
      <em>Logros ›</em>
    </a>

    <section class="card2" style="margin-top:14px" aria-labelledby="h-last">
      <header><h2 id="h-last">Últimos entrenamientos</h2><a href="#progreso">Ver todo ›</a></header>
      ${hist.length ? `<ul class="hist2">${hist.slice(0, 4).map((h, i) => `<li class="hrow"><span class="ic">${h.cardio ? ICON.heart : ICON.dumbbell}</span><span class="tx"><strong>${esc(h.name)}</strong><span>${esc(new Date(h.date + 'T12:00').toLocaleDateString('es-ES', { weekday: 'short', day: 'numeric', month: 'short' }))} · ${fmtMin(h.secs)} · ${h.cardio ? (h.cardio.km ? `${kmText(h.cardio.km)} · ${paceText(h.cardio.kind, h.secs, h.cardio.km)}` : 'cardio') : `${h.sets} series`}</span></span>${!live && canRepeat(h) ? `<button class="btn small" type="button" data-rep="${i}" aria-label="Repetir ${esc(h.name)} del ${esc(new Date(h.date + 'T12:00').toLocaleDateString('es-ES', { day: 'numeric', month: 'long' }))}">Repetir</button>` : ''}</li>`).join('')}</ul>`
        : '<p class="muted small" style="margin:0">Aún no hay entrenamientos. Cuando termines tu primera sesión aparecerá aquí.</p>'}
    </section>
  </section>`;

  // Animación de la portada: recorre los ejercicios de la sesión de hoy
  let k = 0;
  const cap = $('#hcap', app);
  const label = () => { cap.textContent = `${EX[ids[k]].name} · ${k + 1} de ${ids.length}`; };
  const v = new AnimationView($('#hcanvas', app), EX[ids[0]], {
    palette: ON_RED,
    onRep: n => { if (n % 2 === 0) { k = (k + 1) % ids.length; v.set(EX[ids[k]]); label(); } },
  });
  label();

  $('#start', app).onclick = () => startWorkout(s, p.mod);
  $('#resume', app)?.addEventListener('click', () => navigate('entrenar'));
  $$('[data-i]', app).forEach(b => b.onclick = () => { const w = week[+b.dataset.i]; startWorkout(w.session, w.mod); });
  intakeCard($('#intake', app));
  $$('[data-rep]', app).forEach(b => b.onclick = () => { const s = repeatSession(hist[+b.dataset.rep]); if (s) startWorkout(s); });
}

