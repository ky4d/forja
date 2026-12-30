// Inicio: la sesión de hoy con su animación, la semana y el historial.
import { an, pop, drawPath, whenSeen, seen, TICK } from '../anim/motion.js';
import { EX } from '../data/exercises.js';
import { SESS } from '../data/routines.js';
import { AnimationView, roomFor, ON_RED } from '../anim/view.js';
import { quiere3D, clave3D } from '../tresd/mapa.js';
import { buildSteps, totalSecs, exercisesOf, plannedFor } from '../logic/workout.js';
import { store } from '../logic/store.js';
import { goalInfo, planStart } from '../logic/planner.js';
import { startWorkout, activeWorkout } from './player.js';
import { navigate } from '../nav.js';
import { daysSinceBackup } from '../logic/backup.js';
import { evaluate } from '../logic/achievements.js';
import { plateaus, plateauText } from '../logic/plateau.js';
import { canRepeat, repeatSession } from '../logic/repeat.js';
import { intakeCard, intakeLine } from './intake.js';
import { fold, linkRow } from './fold.js';
import { pinned } from '../logic/homecards.js';
import { cardioSub } from '../logic/intervals.js';
import { painZones, ZONES } from '../logic/pain.js';
import { todayChanges } from './pain.js';
import { ICON } from './icons.js';
import { todaySession } from '../logic/short.js';
import { timePick, bindTimePick } from './timepick.js';
import { dueTests } from '../logic/tests.js';
import { lagging, status, weekWork, all as targets } from '../logic/targets.js';
import { weekVolume } from '../logic/volume.js';
import { historyIcon } from './history.js';
import { currentPause, pausedOn } from '../logic/pause.js';
import { bindBack, pauseText } from './pause.js';
import { esc, $, $$, fmtMin, fmtDate, today, addDays, mondayOf, iso, parseISO, DAYS } from '../util.js';

export function render(app) {
  const st = store.get();
  const d0 = today(), p = plannedFor(d0);
  const ts = p.session ? todaySession(p) : null; // recortada si hoy tienes menos tiempo
  const s = ts ? ts.session : SESS['movilidad'], mod = ts ? ts.mod : p.mod;
  const steps = buildSteps(s, mod);
  const ids = exercisesOf(s).filter(id => EX[id].type !== 'movilidad' || !p.session);
  const live = activeWorkout();

  const mon = mondayOf(d0);
  const week = [...Array(7)].map((_, i) => { const d = addDays(mon, i); return { d, ...plannedFor(d) }; });
  const weekKeys = week.map(w => iso(w.d));
  const hist = st.history;
  const thisWeek = hist.filter(h => weekKeys.includes(h.date));
  const doneKeys = new Set(hist.map(h => h.date + '|' + h.id));
  const okDay = w => { const k = iso(w.d); return w.session ? doneKeys.has(k + '|' + w.session.id) : hist.some(h => h.date === k); };
  const doneD = week.filter(okDay).length, justDone = week.some(w => iso(w.d) === iso(d0) && okDay(w)) && seen('hoy', iso(d0)) !== iso(d0);
  let streak = 0;
  for (let i = 0; i < 365; i++) { const k = iso(addDays(d0, -i)); if (hist.some(h => h.date === k)) streak++; else if (i > 0 && !pausedOn(addDays(d0, -i))) break; }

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

  // Avisos, del más importante al menos. Los fijos salen siempre; de los demás, solo el primero
  // si no hay ninguno fijo, y el resto se pliega (o salen todos, si así se elige en Yo)
  const fixed = [], notes = [], off = p.paused, soon = !off && currentPause();
  if (store.saveFailed()) fixed.push(`<div class="note2 hot banner"><span class="ni">${ICON.alert}</span><span class="nt"><strong>No se está guardando</strong><span>El móvil no deja más espacio a la app. Haz una copia de tus datos ahora.</span></span><a class="btn small" href="#perfil=copia">Hacer copia</a></div>`);
  { const z = painZones(); if (z.length) { const c = todayChanges(); fixed.push(`<div class="note2 banner"><span class="ni">${ICON.alert}</span><span class="nt"><strong>Molestias: ${esc(z.map(k => ZONES[k].name).join(' · '))}</strong><span>${c.length ? `Hoy cambiamos ${c.length} ${c.length === 1 ? 'ejercicio' : 'ejercicios'} para no cargar esa zona.` : 'Tu sesión de hoy no la carga.'} ¿Sigue molestando?</span></span><a class="btn small" href="#molestias">Revisar</a></div>`); } }
  if (soon) notes.push(`<div class="note2 banner"><span class="ni">${ICON.pause}</span><span class="nt"><strong>Pausa prevista</strong><span>${esc(pauseText(soon))}. El plan te espera.</span></span><a class="btn small" href="#pausa">Ver</a></div>`);
  if (st.history.length >= 3 && (daysSinceBackup() ?? 99) > 30) notes.push(`<div class="note2 bkremind"><span class="ni">${ICON.shield}</span><span class="nt"><strong>Copia de seguridad</strong><span>${daysSinceBackup() == null ? 'Aún no has guardado una copia de tus datos.' : `Tu última copia es de hace ${daysSinceBackup()} días.`} La necesitarás si cambias de móvil.</span></span><a class="btn small" href="#perfil=copia">Hacer copia</a></div>`);
  if (st.goal) { if (planStart(st.goal) > d0) notes.push(`<div class="note2 banner"><span class="ni">${ICON.target}</span><span class="nt"><strong>${esc(goalInfo(st.goal).name)}</strong><span>Tu plan empieza el ${esc(fmtDate(planStart(st.goal)))}. Hasta entonces sigues con tu plan actual.</span></span><a class="btn small" href="#objetivo">Ver plan</a></div>`); }
  else notes.push(`<div class="note2 hot banner"><span class="ni">${ICON.target}</span><span class="nt"><strong>¿Tienes un objetivo?</strong><span>Dinos qué quieres conseguir y en cuánto tiempo, y te creamos el plan completo.</span></span><a class="btn small" href="#objetivo">Elegir</a></div>`);
  { const l = off ? null : lagging()[0]; if (l) notes.push(`<div class="note2 hot banner"><span class="ni">${ICON.target}</span><span class="nt"><strong>${l.s.k === 'late' ? 'Se pasó la fecha de tu meta' : 'Vas por detrás en tu meta'}: ${esc(EX[l.t.ex].name)}</strong><span>${l.s.k === 'late' ? 'Dale una fecha nueva o cámbiala.' : `Esta semana toca ${esc(weekWork(l.t, undefined, l.s.cur).text)}.`}</span></span><a class="btn small" href="#metas">Ver</a></div>`); }
  { const pl = off ? null : plateaus(hist)[0]; if (pl) notes.push(`<div class="note2 banner"><span class="ni">${ICON.trend}</span><span class="nt"><strong>Estancamiento: ${esc(EX[pl.id].name)}</strong><span>${esc(plateauText(pl))}.</span></span><a class="btn small" href="#progreso=estanc">Ver qué hacer</a></div>`); }
  { const dt = off ? [] : dueTests(); if (dt.length) notes.push(`<div class="note2 banner"><span class="ni">${ICON.gauge}</span><span class="nt"><strong>Toca repetir ${dt.length === 1 ? 'un test' : 'tus tests'} de forma</strong><span>${esc(dt.map(t => t.name).join(' · '))}. Mira cuánto has mejorado en 4 semanas.</span></span><a class="btn small" href="#tests">Hacer</a></div>`); }
  if (d0.getDate() <= 7 && hist.some(h => h.date.slice(0, 7) === iso(addDays(d0, -d0.getDate())).slice(0, 7))) notes.push(`<div class="note2 banner"><span class="ni">${ICON.cal}</span><span class="nt"><strong>Tu resumen de ${esc(addDays(d0, -d0.getDate()).toLocaleDateString('es-ES', { month: 'long' }))}</strong><span>Días entrenados, récords, logros y cómo ha cambiado tu cuerpo.</span></span><a class="btn small" href="#resumen">Ver</a></div>`);
  { const m = d0.getMonth(), y = m === 0 ? d0.getFullYear() - 1 : d0.getFullYear(); if ((m === 0 || (m === 11 && d0.getDate() >= 15)) && new Set(hist.filter(h => h.date.startsWith(y + '-')).map(h => h.date)).size >= 5) notes.push(`<div class="note2 banner"><span class="ni">${ICON.star}</span><span class="nt"><strong>Tu ${y} en Forja</strong><span>Días, toneladas, récords y tu ejercicio favorito del año.</span></span><a class="btn small" href="#ano=${y}">Ver</a></div>`); }
  const show = pinned('notes') ? [...fixed, ...notes] : fixed.length ? fixed : notes.slice(0, 1), rest = pinned('notes') ? [] : fixed.length ? notes : notes.slice(1);

  // Tarjetas que se pliegan en una fila con su resumen, salvo las que se eligen en Yo
  const rings = `        <div class="rings">
          <svg viewBox="0 0 120 120" aria-hidden="true">${ring(52, 'r1', pct(doneS, goalS))}${ring(39, 'r2', pct(doneMin, goalMin))}${ring(26, 'r3', pct(Math.min(streak, 7), 7))}</svg>
          <div class="rlegend">
            <div><i style="background:#f2401f"></i><b>${doneS}<small> / ${goalS}</small></b><span>sesiones esta semana</span></div>
            <div><i style="background:#ff9f1c"></i><b>${doneMin}<small> / ${goalMin} min</small></b><span>minutos entrenados</span></div>
            <div><i style="background:#7c5cff"></i><b>${streak}<small> ${streak === 1 ? 'día' : 'días'}</small></b><span>seguidos entrenando</span></div>
          </div>
        </div>
        <div class="stats" hidden><div><b>${thisWeek.length}</b><span>sesiones esta semana</span></div><div><b>${hist.length}</b><span>sesiones en total</span></div></div>`;
  const strip = `    <a class="achstrip" href="#logros">
      <div class="lvring" aria-hidden="true"><svg viewBox="0 0 120 120"><circle class="bg" cx="60" cy="60" r="52"/><circle class="fg" cx="60" cy="60" r="52" pathLength="100" stroke-dasharray="${(lp * 100).toFixed(1)} 100"/></svg><b>${L.n}</b></div>
      <div><strong>Nivel ${L.n} · ${esc(L.title)}</strong><span>Reto del mes: ${esc(ch.name)} · ${ch.done ? '¡superado!' : `${ch.value} de ${ch.target}`}</span><div class="abar" aria-hidden="true"><i style="width:${Math.round(ch.value / ch.target * 100)}%"></i></div></div>
      <em>Logros ›</em>
    </a>`;
  const last = `      ${hist.length ? `<ul class="hist2">${hist.slice(0, 4).map((h, i) => `<li class="hrow"><span class="ic">${historyIcon(h)}</span><span class="tx"><strong><a href="#historial=${i}">${esc(h.name)}</a></strong><span>${esc(new Date(h.date + 'T12:00').toLocaleDateString('es-ES', { weekday: 'short', day: 'numeric', month: 'short' }))} · ${fmtMin(h.secs)} · ${h.cardio ? cardioSub(h) : `${h.sets} series`}</span></span>${!live && canRepeat(h) ? `<button class="btn small" type="button" data-rep="${i}" aria-label="Repetir ${esc(h.name)} del ${esc(new Date(h.date + 'T12:00').toLocaleDateString('es-ES', { day: 'numeric', month: 'long' }))}">Repetir</button>` : ''}</li>`).join('')}</ul>`
        : '<p class="muted small" style="margin:0">Aún no hay entrenamientos. Cuando termines tu primera sesión aparecerá aquí.</p>'}`;
  const h1 = hist[0];
  const CARDS = [
    { id: 'intake', full: '<div id="intake"></div>', row: fold('hy-intake', { icon: ICON.heart, title: 'Proteína y agua', sub: intakeLine(), body: '<div id="intake"></div>' }) },
    { id: 'act', full: `<section class="card2" aria-labelledby="h-rings"><header><h2 id="h-rings">Tu actividad</h2><a href="#progreso">Progreso ›</a></header>${rings}</section>`,
      row: fold('hy-act', { icon: ICON.trend, title: 'Tu actividad', sub: `${doneS} de ${goalS} sesiones · ${doneMin} min esta semana`, body: `${rings}<a class="btn small" href="#progreso">Ver mi progreso ›</a>` }) },
    { id: 'level', full: strip, row: linkRow('logros', { icon: ICON.star, title: `Nivel ${L.n} · ${esc(L.title)}`, sub: `Reto del mes: ${esc(ch.name)} · ${ch.done ? '¡superado!' : `${ch.value} de ${ch.target}`}` }) },
    { id: 'last', full: `<section class="card2" aria-labelledby="h-last"><header><h2 id="h-last">Últimos entrenamientos</h2><a href="#historial">Ver todo ›</a></header>${last}</section>`,
      row: fold('hy-last', { icon: ICON.list, title: 'Últimos entrenamientos', sub: h1 ? `${esc(h1.name)} · ${esc(new Date(h1.date + 'T12:00').toLocaleDateString('es-ES', { weekday: 'short', day: 'numeric', month: 'short' }))}` : 'Aún no hay ninguno', body: `${last}${h1 ? '<a class="btn small" href="#historial">Ver todo ›</a>' : ''}` }) },
  ];

  app.innerHTML = `<section class="wrap home">
    <header class="hello">
      <div><span class="ctype">${esc(fmtDate(d0))}</span><h1>${esc(hi)}${name ? `, ${esc(name)}` : ''}</h1></div>
      <a class="avatar" href="#perfil" aria-label="Mi perfil">${name ? esc(name[0].toUpperCase()) : ICON.user}</a>
    </header>

    <article class="todaycard" aria-label="Sesión de hoy">
      <span class="tc-tag"><i></i>Hoy · ${esc(p.source)}${p.week != null ? ` · semana ${p.week + 1}` : ''}</span>
      <figure class="tc-stage"><canvas id="hcanvas" aria-label="Animación del ejercicio"></canvas><figcaption id="hcap"></figcaption></figure>
      <div class="tc-text">
        <h2>${p.session ? esc(s.name) + (p.optional ? ' <small>(opcional)</small>' : '') : off ? 'Plan en pausa' : 'Hoy toca descanso'}</h2>
        <p>${p.session ? esc(p.goal ? (p.makeup ? `Te saltaste esta sesión el ${parseISO(p.makeup.from).toLocaleDateString('es-ES', { weekday: 'long' })}. Hoy tienes el día libre: buen momento para recuperarla.` : p.optional ? 'Hoy es día de descanso. Si te apetece, haz esta sesión suave de 15 minutos para recuperar mejor.' : `${s.focus}. ${p.mod.note}`) : p.mod?.adjusted ? p.mod.adjusted.note : s.desc) : off ? `${esc(pauseText(off))}. Descansa: tu racha está a salvo y el plan seguirá donde lo dejaste.` : 'Recuperar también es entrenar. Si te apetece moverte, prueba la sesión de movilidad.'}</p>
        <div class="tc-meta"><span>${ICON.clock}${fmtMin(ts ? ts.secs : totalSecs(steps))}</span><span>${ICON.list}${exercisesOf(s).length} ejercicios</span><span>${ICON.layers}${steps.filter(x => x.kind === 'work').length} series</span></div>
        ${ts ? timePick(ts) : ''}
      </div>
      <div class="tc-actions">
        ${live ? `<button class="btn light" id="resume">${ICON.play}Continuar «${esc(live.session.name)}»</button>` : ''}
        ${off ? `<button class="btn light" type="button" data-back>${ICON.check}Ya estoy de vuelta</button>` : ''}
        <button class="btn ${live || off ? 'ghost' : 'light'}" id="start">${live ? '' : ICON.play}${p.session ? 'Empezar sesión' : 'Hacer movilidad'}</button>
        ${off ? '<a class="btn ghost" href="#pausa">Cambiar la pausa</a>' : '<a class="btn ghost" href="#sesiones" aria-label="Ver todas las sesiones">Sesiones</a>'}
      </div>
    </article>

    ${show.length ? `<div class="notes2">${show.join('')}${rest.length ? `<details class="fold morenotes" id="hy-notes"><summary>Ver ${rest.length} ${rest.length === 1 ? 'aviso' : 'avisos'} más<span class="chev" aria-hidden="true">›</span></summary><div class="notes2">${rest.join('')}</div></details>` : ''}</div>` : ''}

    <div class="hgrid2">
      <section class="card2" aria-labelledby="h-week">
        <header><h2 id="h-week">Esta semana${doneD ? ` <small class="wcount"><b>${doneD}</b> ${doneD === 1 ? 'día hecho' : 'días hechos'}</small>` : ''}</h2><a href="#${st.goal && week.some(w => w.goal) ? 'objetivo' : st.monthly ? 'mensual' : 'semanal'}">${esc(p.source)} ›</a></header>
        <div class="wstrip">${week.map((w, i) => {
          const k = iso(w.d), isT = k === iso(d0), ok = okDay(w);
          const cls = `wd${isT ? ' today' : ''}${ok ? ' done' : ''}${w.session ? ' plan' : ' rest'}${w.paused ? ' off' : ''}`;
          const t = w.session ? `${DAYS[i]} ${w.d.getDate()}: ${w.session.name}${ok ? ', hecha' : ''}` : `${DAYS[i]} ${w.d.getDate()}: ${w.paused ? 'en pausa' : 'descanso'}`;
          return w.session
            ? `<button class="${cls}" data-i="${i}" type="button" aria-label="${esc(t)}" title="${esc(w.session.name)}"><span class="l">${DAYS[i].slice(0, 1)}</span><span class="n">${w.d.getDate()}</span><span class="s">${ok ? TICK : ''}</span></button>`
            : `<div class="${cls}" aria-label="${esc(t)}"><span class="l">${DAYS[i].slice(0, 1)}</span><span class="n">${w.d.getDate()}</span><span class="s">${ok ? TICK : ''}</span></div>`;
        }).join('')}</div>
        <a class="btn small wmove" href="#semana">${ICON.swap}Mover sesiones</a>
        ${(() => { const v = weekVolume(), n = v.short.length; return `<a class="btn small wmove" href="#series">${ICON.layers}${n ? `${n} ${n === 1 ? 'músculo corto' : 'músculos cortos'}` : 'Series por músculo'}</a>`; })()}
        ${(() => { const t = targets().find(x => !x.done); return t ? `<a class="wgoal" href="#metas"><span class="ic">${ICON.target}</span><span class="tx"><strong>Meta: ${esc(EX[t.ex].name)}</strong><span>Esta semana: ${esc(weekWork(t, undefined, status(t).cur).text)}</span></span><span class="chev" aria-hidden="true">›</span></a>` : ''; })()}
        ${next.length ? `<ul class="wnext">${next.map(w => `<li><button type="button" data-i="${w.i}"><span class="ic">${esc(DAYS[w.i].slice(0, 2))}</span><span class="tx"><strong>${esc(w.session.name)}</strong><span>${iso(w.d) === iso(d0) ? 'Hoy' : esc(w.d.toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric' }))} · ${w.optional ? 'opcional · ' : ''}${fmtMin(totalSecs(buildSteps(w.session, w.mod)))}</span></span><span class="chev" aria-hidden="true">›</span></button></li>`).join('')}</ul>`
          : `<p class="muted small" style="margin:12px 0 0">${off ? 'El plan está en pausa: esta semana no toca nada.' : 'No te quedan sesiones esta semana. ¡Buen trabajo!'}</p>`}
      </section>

      <div class="hside">
        ${CARDS.filter(c => pinned(c.id)).map(c => c.full).join('')}
        <div class="folds">
          ${CARDS.filter(c => !pinned(c.id)).map(c => c.row).join('')}
          ${linkRow('perfil=hoy', { icon: ICON.sliders, title: 'Elegir qué se ve aquí', sub: 'Deja siempre abierto lo que uses a diario', cls: 'quiet' })}
        </div>
      </div>
    </div>
  </section>`;

  // Animación de la portada: recorre los ejercicios de la sesión de hoy
  let k = 0;
  const cap = $('#hcap', app);
  // En la portada salen los que tienen figura 3D; si no hay ninguno, todos con la sencilla
  const con3d = quiere3D() ? ids.filter(clave3D) : [], lista = con3d.length ? con3d : ids;
  const label = () => { cap.textContent = EX[lista[k]].name + (lista === ids ? ` · ${k + 1} de ${ids.length}` : ''); };
  const v = new AnimationView($('#hcanvas', app), EX[lista[0]], {
    palette: ON_RED, live: true, tone: 'blanco', room: roomFor(null, cap),
    onRep: n => { if (n % 2 === 0) { k = (k + 1) % lista.length; v.set(EX[lista[k]]); label(); } },
  });
  label();

  // Al volver de entrenar, el día de hoy se marca delante de ti
  if (justDone) {
    const c = $('.wd.today', app), n = $('.wcount b', app);
    whenSeen(c, [pop($('.n', c), 460, 250), drawPath($('.tick path', c), 300, 550), an(n, [{ transform: 'translateY(100%)', opacity: 0 }, { transform: 'none', opacity: 1 }], 280, { delay: 600 })]);
  }
  $('#start', app).onclick = () => startWorkout(s, mod);
  bindBack(app, () => { v.destroy(); render(app); scrollTo(0, 0); });
  bindTimePick(app, () => { const y = scrollY; v.destroy(); render(app); scrollTo(0, y); });
  $('#resume', app)?.addEventListener('click', () => navigate('entrenar'));
  $$('[data-i]', app).forEach(b => b.onclick = () => { const w = week[+b.dataset.i]; startWorkout(w.session, w.mod); });
  intakeCard($('#intake', app), () => { const x = $('#hy-intake summary .tx span', app); if (x) x.textContent = intakeLine(); });
  $$('[data-rep]', app).forEach(b => b.onclick = () => { const s = repeatSession(hist[+b.dataset.rep]); if (s) startWorkout(s); });
}

