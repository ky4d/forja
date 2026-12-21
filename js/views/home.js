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
  app.innerHTML = `<section class="hero">
    <div class="wrap hgrid">
      <div class="htext">
        <span class="ctype">${esc(fmtDate(d0))} · ${esc(p.source)}${p.week != null ? ` · semana ${p.week + 1}: ${esc(p.mod.name)}` : ''}</span>
        <h1>${p.session ? esc(s.name) + (p.optional ? ' <small>(opcional)</small>' : '') : 'Hoy toca descanso'}</h1>
        <p>${p.session ? esc(p.goal ? (p.makeup ? `Te saltaste esta sesión el ${parseISO(p.makeup.from).toLocaleDateString('es-ES', { weekday: 'long' })}. Hoy tienes el día libre: buen momento para recuperarla.` : p.optional ? 'Hoy es día de descanso. Si te apetece, haz esta sesión suave de 15 minutos para recuperar mejor.' : `${s.focus}. ${p.mod.note}`) : s.desc) : 'Recuperar también es entrenar. Si te apetece moverte, prueba la sesión de movilidad.'}</p>
        <div class="kpis"><div><b>${fmtMin(totalSecs(steps))}</b><span>duración</span></div><div><b>${exercisesOf(s).length}</b><span>ejercicios</span></div><div><b>${steps.filter(x => x.kind === 'work').length}</b><span>series</span></div></div>
        <div class="actions">
          ${live ? `<button class="btn light" id="resume">Continuar «${esc(live.session.name)}»</button>` : ''}
          <button class="btn ${live ? 'ghost' : 'light'}" id="start">${p.session ? 'Empezar sesión' : 'Hacer movilidad'}</button>
          <a class="btn ghost" href="#sesiones">Ver todas las sesiones</a>
        </div>
      </div>
      <figure class="hstage"><canvas id="hcanvas" aria-label="Animación del ejercicio"></canvas><figcaption id="hcap"></figcaption></figure>
    </div>
  </section>
  <section class="wrap pad">
    ${st.history.length >= 3 && (daysSinceBackup() ?? 99) > 30 ? `<div class="toast demo bkremind"><span>${daysSinceBackup() == null ? 'Aún no has guardado una copia de tus datos.' : `Tu última copia de seguridad es de hace ${daysSinceBackup()} días.`} Si cambias de móvil o borras la app, la necesitarás.</span><a class="btn small" href="#perfil">Hacer copia</a></div>` : ''}
    ${st.goal ? (planStart(st.goal) > d0 ? `<div class="banner"><div><span class="ctype">Mi objetivo</span><br><strong>${esc(goalInfo(st.goal).name)}</strong><p style="margin:.4em 0 0">Tu plan empieza el ${esc(fmtDate(planStart(st.goal)))}. Hasta entonces sigues con tu plan actual.</p></div><a class="btn primary" href="#objetivo">Ver mi plan</a></div>` : '') : `<div class="banner"><div><span class="ctype">Nuevo</span><br><strong>¿Tienes un objetivo?</strong><p style="margin:.4em 0 0">Dinos qué quieres conseguir y en cuánto tiempo, y te creamos el plan completo con descansos y progresión.</p></div><a class="btn primary" href="#objetivo">Elegir mi objetivo</a></div>`}
    ${d0.getDate() <= 7 && hist.some(h => h.date.slice(0, 7) === iso(addDays(d0, -d0.getDate())).slice(0, 7)) ? `<div class="banner"><div><span class="ctype">Ya está listo</span><br><strong>Tu resumen de ${esc(addDays(d0, -d0.getDate()).toLocaleDateString('es-ES', { month: 'long' }))}</strong><p style="margin:.4em 0 0">Días entrenados, récords, logros y cómo ha cambiado tu cuerpo.</p></div><a class="btn primary" href="#resumen">Ver resumen</a></div>` : ''}
    ${(() => { const z = painZones(); if (!z.length) return ''; const ch = todayChanges(); return `<div class="banner"><div><span class="ctype">Molestias</span><br><strong>${esc(z.map(k => ZONES[k].name).join(' · '))}</strong><p style="margin:.4em 0 0">${ch.length ? `Hoy cambiamos ${ch.length} ${ch.length === 1 ? 'ejercicio' : 'ejercicios'} para no cargar esa zona.` : 'Tu sesión de hoy no la carga.'} ¿Sigue molestando?</p></div><a class="btn" href="#molestias">Revisar</a></div>`; })()}
    ${(() => { const pl = plateaus(hist)[0]; return pl ? `<div class="banner"><div><span class="ctype">Estancamiento</span><br><strong>${esc(EX[pl.id].name)}</strong><p style="margin:.4em 0 0">${esc(plateauText(pl))}.</p></div><a class="btn" href="#progreso">Ver qué hacer</a></div>` : ''; })()}
    <div class="sechead"><h2>Esta semana</h2><a href="#${st.goal && week.some(w => w.goal) ? 'objetivo' : st.monthly ? 'mensual' : 'semanal'}">${esc(p.source)} ›</a></div>
    <div class="week">${week.map((w, i) => {
      const k = iso(w.d), isT = k === iso(d0), ok = w.session && doneKeys.has(k + '|' + w.session.id);
      return w.session
        ? `<button class="day${isT ? ' today' : ''}${ok ? ' done' : ''}${w.optional ? ' opt' : ''}" data-i="${i}"><span class="dname">${DAYS[i]} ${w.d.getDate()}</span><strong>${esc(w.session.name)}</strong><span class="muted">${ok ? 'Hecha' : (w.optional ? 'Opcional · ' : '') + fmtMin(totalSecs(buildSteps(w.session, w.mod)))}</span></button>`
        : `<div class="day rest${isT ? ' today' : ''}"><span class="dname">${DAYS[i]} ${w.d.getDate()}</span><strong>Descanso</strong><span class="muted">Recupera</span></div>`;
    }).join('')}</div>

    <div id="intake"></div>

    <div class="stats">
      <div><b>${thisWeek.length}</b><span>sesiones esta semana</span></div>
      <div><b>${Math.round(thisWeek.reduce((t, h) => t + h.secs, 0) / 60)}</b><span>minutos esta semana</span></div>
      <div><b>${streak}</b><span>días seguidos</span></div>
      <div><b>${hist.length}</b><span>sesiones en total</span></div>
    </div>
    <a class="achstrip" href="#logros">
      <div class="lvring" aria-hidden="true"><svg viewBox="0 0 120 120"><circle class="bg" cx="60" cy="60" r="52"/><circle class="fg" cx="60" cy="60" r="52" pathLength="100" stroke-dasharray="${(lp * 100).toFixed(1)} 100"/></svg><b>${L.n}</b></div>
      <div><strong>Nivel ${L.n} · ${esc(L.title)}</strong><span>Reto del mes: ${esc(ch.name)} · ${ch.done ? '¡superado!' : `${ch.value} de ${ch.target}`}</span><div class="abar" aria-hidden="true"><i style="width:${Math.round(ch.value / ch.target * 100)}%"></i></div></div>
      <em>Logros ›</em>
    </a>

    <div class="sechead"><h2>Últimos entrenamientos</h2><a href="#progreso">Ver mi progreso ›</a></div>
    ${hist.length ? `<div class="list">${hist.slice(0, 3).map((h, i) => `<div class="row static hrow"><div><strong>${esc(h.name)}</strong><span>${esc(new Date(h.date + 'T12:00').toLocaleDateString('es-ES', { weekday: 'short', day: 'numeric', month: 'short' }))} · ${fmtMin(h.secs)} · ${h.cardio ? (h.cardio.km ? `${kmText(h.cardio.km)} · ${paceText(h.cardio.kind, h.secs, h.cardio.km)}` : 'cardio') : `${h.sets} series`}</span></div>${!live && canRepeat(h) ? `<button class="btn small" type="button" data-rep="${i}" aria-label="Repetir ${esc(h.name)} del ${esc(new Date(h.date + 'T12:00').toLocaleDateString('es-ES', { day: 'numeric', month: 'long' }))}">Repetir</button>` : ''}</div>`).join('')}</div>`
      : '<p class="empty">Aún no hay entrenamientos. Cuando termines tu primera sesión aparecerá aquí.</p>'}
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

