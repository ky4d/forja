// Mi objetivo: eliges objetivo y plazo, y la app genera el plan completo
// (sesiones, días de descanso, fases y progresión). Si ya hay un plan, muestra su panel.
import { gl } from './gloss.js';
import { LEVELS } from '../data/catalog.js';
import { buildSteps, totalSecs, plannedFor } from '../logic/workout.js';
import { adjustFor, recommendations, applyRec, dismissRec, matcher, adherence } from '../logic/adapt.js';
import { store } from '../logic/store.js';
import { pausedOn, toReal } from '../logic/pause.js';
import { pauseNote } from './pause.js';
import { GOALS, MAX_GOALS, WEEK_OPTIONS, EQUIP_SETS, goalsOf, goalInfo, personal, nutrition, autoDays, daysOf, weekPlan, weekPhase, planStart, planEnd, planWeek, planDay, plannedBetween, advice } from '../logic/planner.js';
import { startWorkout } from './player.js';
import { blockHTML } from './routines.js';
import { bindOpen } from './ui.js';
import { navigate } from '../nav.js';
import { latest, saveMeasures, age as ageOf } from '../logic/profile.js';
import { esc, $, $$, fmtMin, iso, parseISO, today, addDays, mondayOf, dayIndex, DAYS, DAYS_SHORT } from '../util.js';

let editing = false;   // mostrando el asistente aunque haya plan
let W = null;          // borrador del asistente
let selSess = null;    // sesión desplegada en el panel

const lastKg = () => latest('peso')?.v ?? '';
const fmtD = (d, o = { day: 'numeric', month: 'long' }) => d.toLocaleDateString('es-ES', o);
const GOAL_NAME = id => GOALS.find(x => x.id === id).name.toLowerCase();
const startOf = which => which === 'lunes' ? addDays(mondayOf(today()), 7) : which === 'keep' ? parseISO(store.get().goal.start) : today();

function draft() {
  const g = store.get().goal, pf = store.get().profile || {};
  const me = { sex: pf.sex || '', birth: pf.birth || '', height: pf.height || '' };
  if (g) return { ...g, ...me, goals: goalsOf(g), startWhen: 'keep', currentKg: lastKg() || g.currentKg || '' };
  return { ...me, goals: [], weeks: 12, level: 0, days: null, equip: 'gimnasio', startWhen: dayIndex(today()) >= 4 ? 'lunes' : 'hoy', currentKg: lastKg(), targetKg: '' };
}
const wantsKg = goals => goals.includes('grasa') || goals.includes('musculo');
const paramsOf = d => ({ goal: goalsOf(d)[0], goals: goalsOf(d), sex: d.sex || '', age: ageOf({ birth: d.birth }) || '', height: +d.height || '', bodyKg: +d.currentKg || '', weeks: d.weeks, level: d.level, days: d.days, equip: d.equip, start: iso(startOf(d.startWhen)),
  ...(wantsKg(d.goals) && +d.currentKg > 0 && +d.targetKg > 0 ? { currentKg: +d.currentKg, targetKg: +d.targetKg } : {}) });

const weekMins = (p, w) => weekPlan(p, w).reduce((t, s) => t + (s && !s.optional ? totalSecs(buildSteps(s, weekPhase(p, w))) : 0), 0);
const sessCount = (p, w) => weekPlan(p, w).filter(s => s && !s.optional).length;

export function render(app) {
  W ??= draft();
  const g = store.get().goal;
  if (g && !editing) dashboard(app, g); else wizard(app);
  bindOpen(app);
  return () => { editing = false; W = null; selSess = null; };
}

// --- Asistente ---------------------------------------------------------------
function wizard(app) {
  const has = !!store.get().goal;
  app.innerHTML = `<section class="wrap pad goalw">
    <h1>${has ? 'Cambiar mi objetivo' : 'Mi objetivo'}</h1>
    <p class="lead">Elige qué quieres conseguir y en cuánto tiempo. La app crea tu plan completo: qué entrenar cada día, cuándo descansar y cómo progresar semana a semana.</p>
    <h2 class="step"><span>1</span>¿Qué quieres conseguir? <small>puedes combinar hasta ${MAX_GOALS}</small></h2>
    <div class="goals" role="group" aria-label="Objetivos">${GOALS.map(x => `<button role="checkbox" aria-checked="${W.goals.includes(x.id)}" class="gcard${W.goals.includes(x.id) ? ' on' : ''}" data-goal="${x.id}">
      <i class="gchk" aria-hidden="true"></i><strong>${esc(x.name)}</strong><span>${esc(x.desc)}</span></button>`).join('')}</div>
    <p class="gcombo" id="gcombo" role="status"></p>
    <h2 class="step"><span>2</span>¿En cuánto tiempo?</h2>
    <div class="seg weeks" role="radiogroup" aria-label="Plazo">${WEEK_OPTIONS.map(w => `<button role="radio" aria-checked="${w === W.weeks}" class="${w === W.weeks ? 'on' : ''}" data-weeks="${w}"><b>${w}</b> semanas</button>`).join('')}</div>
    <p class="muted" id="weekshint"></p>
    <h2 class="step"><span>3</span>Sobre ti <small>adaptan el plan y calculan tus calorías; se guardan en «Mi perfil»</small></h2>
    <div class="gset aboutyou">
      <div><span class="lbl">Sexo</span><div class="seg" data-k="sex">${[['mujer', 'Mujer'], ['hombre', 'Hombre'], ['', 'Prefiero no decirlo']].map(([v, n]) => `<button class="${(W.sex || '') === v ? 'on' : ''}" data-v="${v}">${n}</button>`).join('')}</div></div>
      <label class="fl"><span>Fecha de nacimiento</span><input type="date" data-f="birth" value="${esc(W.birth)}" max="${iso(today())}"></label>
      <label class="fl"><span>Altura (cm)</span><input type="number" inputmode="numeric" min="100" max="250" step="1" data-f="height" value="${esc(W.height)}" placeholder="170"></label>
      <label class="fl"><span>Peso actual (kg)</span><input type="number" inputmode="decimal" step="0.1" min="30" max="300" data-kg="currentKg" value="${esc(W.currentKg)}" placeholder="70"></label>
    </div>
    <h2 class="step"><span>4</span>Ajustes <small>tienen valores automáticos; cámbialos si quieres</small></h2>
    <div class="gset">
      <div><span class="lbl">Tu nivel</span><div class="seg" data-k="level">${LEVELS.map((l, i) => `<button class="${i === W.level ? 'on' : ''}" data-v="${i}">${esc(l)}</button>`).join('')}</div></div>
      <div><span class="lbl">Días por semana</span><div class="seg" data-k="days"><button class="${W.days == null ? 'on' : ''}" data-v="">Auto</button>${[2, 3, 4, 5, 6].map(n => `<button class="${n === W.days ? 'on' : ''}" data-v="${n}">${n}</button>`).join('')}</div></div>
      <div><span class="lbl">Dónde entrenas</span><div class="seg" data-k="equip">${Object.entries(EQUIP_SETS).map(([k, e]) => `<button class="${k === W.equip ? 'on' : ''}" data-v="${k}" title="${esc(e.desc)}">${esc(e.name)}</button>`).join('')}</div></div>
      <div><span class="lbl">Empezar</span><div class="seg" data-k="startWhen">${has ? `<button class="${W.startWhen === 'keep' ? 'on' : ''}" data-v="keep">Mantener (${esc(fmtD(parseISO(store.get().goal.start), { day: 'numeric', month: 'short' }))})</button>` : ''}<button class="${W.startWhen === 'hoy' ? 'on' : ''}" data-v="hoy">Hoy</button><button class="${W.startWhen === 'lunes' ? 'on' : ''}" data-v="lunes">El lunes ${addDays(mondayOf(today()), 7).getDate()}</button></div></div>
      <div id="kgrow" class="kgrow"><label class="fl"><span>Peso objetivo (kg)</span><input type="number" inputmode="decimal" step="0.1" min="30" max="300" data-kg="targetKg" value="${esc(W.targetKg)}" placeholder="Opcional"></label></div>
    </div>
    <div id="preview"></div>
    <div class="actions gacts">
      <button class="btn primary" id="create">${has ? 'Guardar los cambios' : 'Crear mi plan'}</button>
      ${has ? '<button class="btn" id="cancel">Cancelar</button>' : ''}
    </div>
  </section>`;

  const refresh = () => {
    const ok = W.goals.length > 0;
    $('#create', app).disabled = !ok;
    $('#kgrow', app).hidden = !wantsKg(W.goals);
    const g = ok && goalInfo(W);
    $$('[data-goal]', app).forEach(x => { const on = W.goals.includes(x.dataset.goal); x.classList.toggle('on', on); x.setAttribute('aria-checked', on); x.classList.toggle('dim', !on && W.goals.length >= MAX_GOALS); });
    $('#gcombo', app).innerHTML = !ok ? '' : g.secondary
      ? `<b>${esc(g.name)}.</b> ${esc(g.desc)} <span class="muted">El plan se basa en «${esc(GOAL_NAME(g.primary))}» y lo ajusta para «${esc(GOAL_NAME(g.secondary))}».</span>`
      : `<span class="muted">Puedes añadir un segundo objetivo; por ejemplo, perder grasa y ganar músculo a la vez.</span>`;
    $('#weekshint', app).textContent = `Terminarías el ${fmtD(addDays(mondayOf(startOf(W.startWhen)), W.weeks * 7 - 1), { day: 'numeric', month: 'long', year: 'numeric' })}.${g ? ` Recomendado para «${g.short.toLowerCase()}»: ${g.minWeeks} semanas o más.` : ''}`;
    const autoBtn = $('[data-k=days] [data-v=""]', app);
    autoBtn.textContent = g ? `Auto (${autoDays(W.goals, W.level)})` : 'Auto';
    $('#preview', app).innerHTML = ok ? preview(paramsOf(W)) : '<p class="empty">Elige un objetivo para ver tu plan.</p>';
  };

  app.onclick = e => {
    const b = e.target.closest('button');
    if (!b) return;
    if (b.dataset.goal) {
      const id = b.dataset.goal;
      // Al pasar del máximo se sustituye el último elegido
      W.goals = W.goals.includes(id) ? W.goals.filter(x => x !== id) : [...W.goals.slice(0, MAX_GOALS - 1), id];
    }
    else if (b.dataset.weeks) { W.weeks = +b.dataset.weeks; $$('[data-weeks]', app).forEach(x => { x.classList.toggle('on', x === b); x.setAttribute('aria-checked', x === b); }); }
    else if (b.dataset.v != null && b.parentElement.dataset.k) {
      const k = b.parentElement.dataset.k, v = b.dataset.v;
      W[k] = k === 'level' ? +v : k === 'days' ? (v ? +v : null) : v;
      $$('button', b.parentElement).forEach(x => x.classList.toggle('on', x === b));
    } else if (b.id === 'create') {
      const p = paramsOf(W), pf = store.get().profile || {};
      store.set({ profile: { ...pf, sex: W.sex || '', birth: W.birth || pf.birth || '', height: +W.height >= 100 && +W.height <= 250 ? +W.height : pf.height || '' } });
      if (+W.currentKg >= 25 && +W.currentKg !== +lastKg()) saveMeasures(iso(today()), { peso: W.currentKg });
      store.set({ goal: { ...p, created: iso(today()) } });
      editing = false; W = null;
      navigate('objetivo');
      return;
    } else if (b.id === 'cancel') { editing = false; W = null; navigate('objetivo'); return; }
    else return;
    refresh();
  };
  app.oninput = e => { const k = e.target.dataset.kg || e.target.dataset.f; if (k) { W[k] = e.target.value; refresh(); } };
  refresh();
}

function preview(p) {
  const days = daysOf(p);
  let total = 0, mins = 0;
  for (let w = 0; w < p.weeks; w++) { total += sessCount(p, w); mins += weekMins(p, w); }
  const first = weekPlan(p, 0), m0 = weekPhase(p, 0);
  const adv = advice(p);
  const startD = planStart(p), mon = mondayOf(startD);
  return `<div class="gprev">
    <h2>Tu plan</h2>
    <div class="kpis small"><div><b>${p.weeks}</b><span>semanas</span></div><div><b>${days}</b><span>entrenamientos por semana</span></div><div><b>${total}</b><span>sesiones en total</span></div><div><b>${fmtMin(mins / total)}</b><span>de media por sesión</span></div></div>
    ${adv.map(a => `<p class="gnote${a.warn ? ' alert' : ''}">${esc(a.text)}</p>`).join('')}
    ${forYou(p, true)}
    <h3>Fases</h3>${phaseBar(p)}
    <h3>Primera semana</h3>
    <div class="week">${first.map((s, i) => {
      const d = addDays(mon, i), before = d < startD;
      return s && !before
        ? `<div class="day${s.optional ? ' opt' : ''}"><span class="dname">${DAYS[i]} ${d.getDate()}</span><strong>${esc(s.name)}</strong><span class="muted">${s.optional ? 'Opcional · ' : ''}${fmtMin(totalSecs(buildSteps(s, m0)))}</span></div>`
        : `<div class="day rest"><span class="dname">${DAYS[i]} ${d.getDate()}</span><strong>${before ? '—' : 'Descanso'}</strong><span class="muted">${before ? 'Antes del inicio' : 'Recupera'}</span></div>`;
    }).join('')}</div>
  </div>`;
}

// Lo que el plan ha adaptado a la persona y la alimentación orientativa
function forYou(p, compact) {
  const me = personal(p), n = nutrition(p), nfmt = x => x.toLocaleString('es-ES');
  const missing = [!me.age && 'tu fecha de nacimiento', !me.height && 'tu altura', !me.kg && 'tu peso'].filter(Boolean);
  const food = n ? `<p class="kcal"><b>${nfmt(n.kcal)} kcal</b> al día <span class="muted">· ${esc(n.why)}${n.extra ? ` (con tu ajuste de ${n.extra > 0 ? '+' : '−'}${Math.abs(n.extra)} kcal)` : ''}</span></p>
      <p class="kcal"><b>${n.protein} g de proteína</b> al día <span class="muted">· ${String(n.perKg).replace('.', ',')} g por kg</span></p>
      <p class="muted small">Tu gasto estimado es de unas ${nfmt(n.maint)} kcal con ${daysOf(p)} entrenamientos por semana (fórmula de Mifflin-St Jeor${n.sexKnown ? '' : ', sin sexo indicado'}). Es un punto de partida: si en 2 o 3 semanas tu peso no va como esperas, sube o baja 100–200 kcal. Si tienes alguna condición médica, consulta con un profesional.</p>`
    : me.youth ? '<p class="muted">Para menores de 16 años no calculamos calorías: lo mejor es comer variado y suficiente, y consultar dudas con un profesional.</p>'
    : `<p class="muted">Añade ${missing.join(', ').replace(/, ([^,]*)$/, ' y $1')} para calcular tus calorías y tu proteína diarias.</p>`;
  return `<div class="two foryou${compact ? ' compact' : ''}">
    <div class="panel"><h3>Ajustado a ti</h3>${me.notes.length ? `<ul class="tips">${me.notes.map(t => `<li>${esc(t)}</li>`).join('')}</ul>` : '<p class="muted">Con tu edad, altura y peso el plan se adapta a ti: sin saltos si conviene, descansos más largos con la edad y un ritmo realista para tu objetivo.</p>'}</div>
    <div class="panel"><h3>Alimentación orientativa</h3>${food}</div>
  </div>`;
}

// Barra de fases: un segmento por semana, coloreado por tipo de semana
function phaseBar(p, cur = -1) {
  const ws = [...Array(p.weeks)].map((_, w) => weekPhase(p, w));
  const kinds = [...new Map(ws.map(x => [x.kind, x.name])).entries()];
  return `<div class="phases" role="img" aria-label="${esc(ws.map((x, i) => `Semana ${i + 1}: ${x.name}`).join(', '))}">${ws.map((x, i) => `<i class="ph-${x.kind}${i === cur ? ' cur' : ''}" title="Semana ${i + 1}: ${esc(x.name)}"></i>`).join('')}</div>
    <div class="phleg">${kinds.map(([k, n]) => `<span class="key ph-${k}">${esc(n)}</span>`).join('')}</div>`;
}

// --- Panel del plan activo ---------------------------------------------------
function dashboard(app, p) {
  const g = goalInfo(p), t = today(), tk = iso(t);
  const start = planStart(p), end = planEnd(p), mon0 = mondayOf(start);
  const hist = store.get().history;
  const done = new Set(hist.map(h => h.date + '|' + h.id));
  const notYet = t < start, over = t > end;
  const wNow = Math.min(p.weeks - 1, Math.max(0, planWeek(p, t)));
  const ph = weekPhase(p, wNow);
  const totalDays = Math.round((end - start) / 864e5) + 1;
  const elapsed = Math.min(totalDays, Math.max(0, Math.round((t - start) / 864e5) + 1)), offNow = pausedOn(t);
  // Adherencia: sesiones planificadas hasta ayer más la de hoy si ya está hecha
  const past = notYet ? [] : plannedBetween(p, start, addDays(over ? end : t, -1));
  const todayP = notYet || over ? null : plannedFor(t);
  const todayDone = todayP?.session && done.has(tk + '|' + todayP.session.id);
  if (todayDone && !todayP.optional && !todayP.makeup) past.push({ date: tk, session: todayP.session });
  const match = matcher(hist), hit = past.filter(x => match(x.date, x.session.id)).length;
  const allPlanned = plannedBetween(p, start, end).length;
  const pct = past.length ? Math.round(hit / past.length * 100) : null;
  const wMon = notYet ? mon0 : mondayOf(over ? end : t);
  const s = todayP?.session;

  app.innerHTML = `<section class="hero goalhero">
    <div class="wrap">
      <span class="ctype">Mi objetivo · ${esc(EQUIP_SETS[p.equip].name)} · ${esc(LEVELS[p.level])} · ${daysOf(p)} días por semana</span>
      <h1>${esc(g.name)}${p.targetKg ? ` · ${String(p.targetKg).replace('.', ',')} kg` : ''}</h1>
      <p>${notYet ? `Tu plan empieza el ${esc(fmtD(start, { weekday: 'long', day: 'numeric', month: 'long' }))}.` : over ? `Terminaste el plan de ${p.weeks} semanas el ${esc(fmtD(end))}.` : `Semana ${wNow + 1} de ${p.weeks} · <b>${offNow ? 'En pausa' : esc(ph.name)}</b>. ${offNow ? 'El plan espera y se alarga: no pierdes ninguna fase.' : esc(ph.note)}`}</p>
      <div class="tbar" role="progressbar" aria-label="Tiempo del plan" aria-valuemin="0" aria-valuemax="${totalDays}" aria-valuenow="${elapsed}"><i style="width:${elapsed / totalDays * 100}%"></i></div>
      <div class="kpis"><div><b>${elapsed}/${totalDays}</b><span>días del plan</span></div><div><b>${hit}</b><span>de ${allPlanned} sesiones hechas</span></div><div><b>${pct == null ? '—' : pct + ' %'}</b><span>${gl('adherencia', 'cumplimiento')} hasta hoy</span></div><div><b>${esc(fmtD(end, { day: 'numeric', month: 'short' }))}</b><span>fecha objetivo</span></div></div>
      <div class="todaybox">
        ${s ? `<div><span class="ctype">Hoy${todayP.optional ? ' · opcional' : todayP.makeup ? ' · sesión pendiente de la semana' : ''}</span><strong>${esc(s.name)}</strong><span>${esc(s.focus)} · ${fmtMin(totalSecs(buildSteps(s, todayP.mod)))}${todayDone ? ' · hecha' : ''}</span></div>
          <button class="btn light" id="today">${todayDone ? 'Repetir' : 'Empezar'}</button>`
        : `<div><span class="ctype">Hoy</span><strong>${notYet ? 'Aún no ha empezado' : over ? 'Plan terminado' : todayP.paused ? 'Plan en pausa' : 'Descanso'}</strong><span>${notYet ? 'Mientras tanto, prueba la técnica de los ejercicios.' : over ? 'Revisa tu progreso y elige un nuevo objetivo.' : todayP.paused ? 'Seguirás donde lo dejaste cuando vuelvas.' : 'Recuperar también es entrenar.'}</span></div>`}
      </div>
    </div>
  </section>
  <section class="wrap pad">
    <div class="sechead"><h2>${notYet ? 'Primera semana' : over ? 'Última semana' : 'Esta semana'}</h2><span class="seclinks"><span class="muted">Semana ${wNow + 1} · ${esc(ph.name)}</span>${notYet || over ? '' : '<a href="#semana">Mover sesiones ›</a>'}</span></div>
    ${pauseNote()}
    <div class="week">${DAYS.map((_, i) => {
      const d = addDays(wMon, i), k = iso(d), out = d < start, off = pausedOn(d), x = planDay(p, d)?.session, ph = weekPhase(p, Math.min(p.weeks - 1, Math.max(0, planWeek(p, d))));
      if (!x || out) return `<div class="day rest${k === tk ? ' today' : ''}"><span class="dname">${DAYS[i]} ${d.getDate()}</span><strong>${out ? '—' : off ? 'En pausa' : 'Descanso'}</strong><span class="muted">${out ? 'Antes del inicio' : off ? 'No cuenta' : 'Recupera'}</span></div>`;
      const ok = done.has(k + '|' + x.id);
      return `<button class="day${k === tk ? ' today' : ''}${ok ? ' done' : ''}${x.optional ? ' opt' : ''}" data-k="${k}"><span class="dname">${DAYS[i]} ${d.getDate()}</span><strong>${esc(x.name)}</strong><span class="muted">${ok ? 'Hecha' : (x.optional ? 'Opcional · ' : '') + fmtMin(totalSecs(buildSteps(x, ph)))}</span></button>`;
    }).join('')}</div>

    ${adaptHTML(p, todayP, notYet || over)}

    <h2>Fases del plan</h2>
    <p class="muted">Bloques de 4 semanas: tres de ${gl('sobrecarga', 'carga creciente')} y una de ${gl('descarga', 'descarga')} para recuperar. La intensidad se ajusta sola cada semana.</p>
    ${phaseBar(p, notYet ? -1 : wNow)}

    <h2>Calendario completo</h2>
    <div class="cal gcal">
      <div class="crow head"><span></span>${DAYS_SHORT.map(d => `<span>${d}</span>`).join('')}</div>
      ${[...Array(p.weeks)].map((_, w) => {
        const mod = weekPhase(p, w), ds = DAYS.map((_, i) => toReal(addDays(mon0, w * 7 + i), start));
        return `<div class="crow${w === wNow && !notYet && !over ? ' curw' : ''}"><span class="wk" title="${esc(mod.name)}">S${w + 1}<i class="ph-${mod.kind}"></i></span>${ds.map((d, i) => {
          const x = planDay(p, d)?.session, k = iso(d), out = d < start, jump = d > addDays(w || i ? toReal(addDays(mon0, w * 7 + i - 1), start) : d, 1);
          const cls = ['cd', !x || out ? 'off' : '', x?.optional ? 'opt' : '', k === tk ? 'today' : '', x && done.has(k + '|' + x.id) ? 'done' : ''].join(' ');
          return x && !out ? `<button class="${cls}" data-k="${k}" title="${esc(x.name)} · ${esc(fmtD(d))}"><span class="num">${d.getDate()}${d.getDate() === 1 || (w === 0 && i === 0) || out || jump ? ' ' + esc(fmtD(d, { month: 'short' })) : ''}</span><span class="ab">${esc(x.short)}</span><span class="full">${esc(x.name)}</span></button>`
            : `<span class="${cls}"><span class="num">${d.getDate()}</span></span>`;
        }).join('')}</div>`;
      }).join('')}
    </div>
    <p class="muted small">Las sesiones con borde discontinuo son de recuperación activa: opcionales y suaves. El domingo siempre es de descanso.</p>

    <h2>Tus sesiones</h2>
    <p class="muted">Los ejercicios principales no cambian durante todo el plan para que puedas medir tu progreso; los accesorios rotan cada 4 semanas. Pulsa un ejercicio para ver cómo se hace.</p>
    ${sessionsHTML(p, Math.floor(wNow / 4), ph)}

    <div class="two gtips">
      <div class="panel"><h3>Claves para «${esc(g.short.toLowerCase())}»</h3><ul class="tips">${g.keys.map(k => `<li>${esc(k)}</li>`).join('')}</ul></div>
      <div class="panel"><h3>Revisiones</h3><ul class="tips">${[...Array(Math.ceil(p.weeks / 4))].map((_, i) => {
        const w = Math.min(p.weeks, (i + 1) * 4), d = toReal(addDays(mon0, w * 7 - 1), start);
        return `<li class="${d < t ? 'past' : ''}"><b>${esc(fmtD(d, { day: 'numeric', month: 'short' }))}</b> · semana ${w}: ${w === p.weeks ? 'revisión final: compara tus marcas y tu peso con los del inicio.' : 'mira tus gráficas y anota tu peso y medidas.'}</li>`;
      }).join('')}</ul><div class="actions"><a class="btn" href="#perfil=medidas">Anotar medidas</a><a class="btn" href="#progreso">Ver mi progreso</a></div></div>
    </div>
    ${advice(p).map(a => `<p class="gnote${a.warn ? ' alert' : ''}">${esc(a.text)}</p>`).join('')}
    ${forYou(p)}

    <div class="actions gacts">
      ${notYet || over ? '' : '<a class="btn" href="#pausa">Pausar el plan</a>'}
      <button class="btn" id="change">Cambiar objetivo o plazo</button>
      <button class="btn" id="drop">Dejar el plan</button>
    </div>
  </section>`;

  const at = k => { const r = planDay(p, parseISO(k)); return r?.session && startWorkout(r.session, r.mod); };
  app.onclick = e => {
    const b = e.target.closest('button');
    if (!b) return;
    if (b.id === 'today') startWorkout(s, todayP.mod);
    else if (b.dataset.k) at(b.dataset.k);
    else if (b.dataset.sess) { selSess = selSess === b.dataset.sess ? null : b.dataset.sess; dashboard(app, p); }
    else if (b.dataset.go) { const x = uniq(p, Math.floor(wNow / 4)).find(y => y.id === b.dataset.go); if (x) startWorkout(x, ph); }
    else if (b.id === 'change') { editing = true; W = draft(); wizard(app); scrollTo(0, 0); }
    else if (b.dataset.rec) {
      const r = recommendations(p, hist, t).find(x => x.id === b.dataset.rec);
      if (r) { store.set({ goal: applyRec(p, r, t) }); dashboard(app, store.get().goal); }
    }
    else if (b.dataset.skip) { store.set({ goal: dismissRec(p, b.dataset.skip, t) }); dashboard(app, store.get().goal); }
    else if (b.id === 'drop') {
      if (!confirm('¿Dejar el plan? Tu historial y tu progreso se conservan.')) return;
      store.set({ goal: null }); W = null; navigate('objetivo');
    }
  };
}

// Cómo se adapta el plan: ajustes activos, sesión a recuperar y recomendaciones
function adaptHTML(p, todayP, inactive) {
  const t = today(), hist = store.get().history;
  const adj = inactive ? null : adjustFor(hist, t), recs = inactive ? [] : recommendations(p, hist, t);
  const ad = adherence(p, hist, addDays(t, -14), addDays(t, -1));
  const live = [];
  if (todayP?.makeup) live.push(`Te saltaste «${esc(todayP.makeup.session.name)}» el ${esc(fmtD(parseISO(todayP.makeup.from), { weekday: 'long', day: 'numeric' }))}: hoy tienes el día libre, así que te la propongo para hoy.`);
  if (adj) live.push(esc(adj.note));
  if (ad.pct != null) live.push(`Cumplimiento de las dos últimas semanas: ${ad.hit} de ${ad.planned} sesiones (${Math.round(ad.pct * 100)} %).`);
  return `<h2>Cómo se adapta tu plan</h2>
    <p class="muted">El plan aprende de lo que haces: sube el peso cuando completas todas las repeticiones, ajusta las series según cómo valoras cada sesión, te recoloca las sesiones perdidas y te propone cambios según tu peso y tu constancia.</p>
    <div class="adapt">${live.length ? live.map(x => `<p class="gnote">${x}</p>`).join('') : '<p class="gnote">Aún no hay ajustes: entrena, valora cada sesión al terminar y anota tu peso en «Mi perfil», y el plan empezará a adaptarse.</p>'}</div>
    ${recs.length ? `<h3>Recomendaciones</h3><div class="recs">${recs.map(r => `<div class="rec"><p>${esc(r.text)}${r.structural ? ' <span class="muted">Se aplica desde el lunes; las semanas anteriores no cambian.</span>' : ''}</p>
      <div class="actions"><button class="btn primary small" data-rec="${r.id}">${esc(r.label)}</button><button class="btn small" data-skip="${r.id}">Ahora no</button></div></div>`).join('')}</div>` : ''}
    ${p.applied?.length ? `<details class="tview"><summary>Cambios aplicados (${p.applied.length})</summary><ul class="applied">${[...p.applied].reverse().map(a => `<li>${esc(fmtD(parseISO(a.date), { day: 'numeric', month: 'short' }))}: ${esc(a.text)}</li>`).join('')}</ul></details>` : ''}`;
}

// Sesiones distintas del bloque actual, en orden de aparición
function uniq(p, blk) {
  const seen = new Map();
  for (let w = blk * 4; w < Math.min(p.weeks, blk * 4 + 4); w++) weekPlan(p, w).forEach(x => { if (x && !seen.has(x.id)) seen.set(x.id, x); });
  return [...seen.values()];
}

function sessionsHTML(p, blk, mod) {
  return `<div class="list gsess">${uniq(p, blk).map(x => {
    const open = selSess === x.id;
    return `<div class="gs${open ? ' open' : ''}">
      <button class="row" data-sess="${x.id}" aria-expanded="${open}"><strong>${esc(x.name)}${x.optional ? ' <em>opcional</em>' : ''}</strong><span>${esc(x.focus)} · ${fmtMin(totalSecs(buildSteps(x, mod)))} ${open ? '▴' : '▾'}</span></button>
      ${open ? `<div class="gsbody">${x.blocks.map(blockHTML).join('')}<p class="muted small">Series y repeticiones base; la app las ajusta a la fase de cada semana.</p><button class="btn primary small" data-go="${x.id}">Hacer esta sesión</button></div>` : ''}
    </div>`;
  }).join('')}</div>`;
}
