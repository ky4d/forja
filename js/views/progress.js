// Progreso: resumen, actividad semanal, constancia, evolución por ejercicio,
// músculos trabajados, récords y peso corporal.
import { EX } from '../data/exercises.js';
import { MUSCLES } from '../data/catalog.js';
import { store } from '../logic/store.js';
import { demoData } from '../logic/demo.js';
import { weekly, dayMinutes, weekStreaks, totals, exerciseSeries, loggedExercises, records, metricOf, isWeighted } from '../logic/stats.js';
import { barChart, lineChart, heatmap } from './charts.js';
import { bodyMapHTML, bindBodyMap, MODES as BMODES, guardaGiro } from './bodymap.js';
import { plateaus, plateauText, ACTIONS as PL_ACTIONS, choosePlateau } from '../logic/plateau.js';
import { navigate, aim } from '../nav.js';
import { gl } from './gloss.js';
import { ICON } from './icons.js';
import { fold } from './fold.js';
import { esc, $, $$, iso, parseISO, today, addDays, mondayOf, DAYS } from '../util.js';

let demo = false, bmode = 'semana', metric = 'mins', exSel = null, msg = '';

const nf = n => n.toLocaleString('es-ES', { maximumFractionDigits: 1 });
const dshort = d => d.toLocaleDateString('es-ES', { day: 'numeric', month: 'short' });
const pct = (a, b) => b ? Math.round((a - b) / b * 100) : null;
const table = (head, rows) => `<details class="tview"><summary>Ver como tabla</summary><div class="scroll"><table>
  <thead><tr>${head.map(h => `<th>${esc(h)}</th>`).join('')}</tr></thead>
  <tbody>${rows.map(r => `<tr>${r.map(c => `<td>${esc(c)}</td>`).join('')}</tr>`).join('')}</tbody></table></div></details>`;

const METRICS = {
  mins: { name: 'Minutos', uno: 'minuto', muchos: 'minutos', of: w => w.mins },
  sessions: { name: 'Sesiones', uno: 'sesión', muchos: 'sesiones', of: w => w.sessions },
  sets: { name: 'Series', uno: 'serie', muchos: 'series', of: w => w.sets },
};

export function render(app, arg) {
  draw(app);
  if (arg === 'estanc') aim('#estanc'); // desde el aviso de Hoy
  return () => { demo = false; };
}

function draw(app) {
  const st = store.get();
  const data = demo ? demoData() : { history: st.history, bodyWeight: st.bodyWeight };
  const hist = data.history;

  if (!hist.length && !demo) {
    app.innerHTML = `<section class="wrap pad"><h1>Progreso</h1>
      <div class="panel emptyp"><h3>Aún no hay entrenamientos registrados</h3>
      <p>Cuando completes series en el modo Entrenar, aquí verás tu actividad semanal, tu constancia, cómo sube el peso en cada ejercicio y tus récords.</p>
      <div class="actions"><button class="btn primary" id="go">Empezar a entrenar</button><a class="btn" href="#historial=nuevo">Añadir un entreno que ya hice</a><button class="btn" id="demo">Ver un ejemplo con datos ficticios</button></div></div>
      ${bodyAndBackup(st, data)}</section>`;
    $('#go', app).onclick = () => navigate('entrenar');
    $('#demo', app).onclick = () => { demo = true; draw(app); };
    bindBody(app, data);
    return;
  }

  const t = totals(hist), sk = weekStreaks(hist);
  const wk = weekly(hist, 12), M = METRICS[metric];
  const thisW = M.of(wk.at(-1)), prev = wk.slice(0, -1).filter(w => w.sessions), avg = prev.length ? prev.reduce((a, w) => a + M.of(w), 0) / prev.length : 0;
  const delta = pct(thisW, avg);

  const exs = loggedExercises(hist);
  if (!exs.includes(exSel)) exSel = exs.find(isWeighted) || exs[0] || null;
  const ser = exSel ? exerciseSeries(hist, exSel) : [];
  const em = exSel ? metricOf(exSel) : null;
  const gain = ser.length > 1 ? ser.at(-1).y - ser[0].y : 0;

  const plats = plateaus(hist, demo ? {} : undefined);
  const recs = records(hist).sort((a, b) => b.date < a.date ? -1 : 1);

  const dm = dayMinutes(hist), m0 = addDays(mondayOf(today()), -15 * 7), k0 = iso(m0);
  const days16 = Object.keys(dm).filter(k => k >= k0 && dm[k] > 0).length;
  const lastBw = [...data.bodyWeight].sort((a, b) => a.date < b.date ? -1 : 1).at(-1);

  app.innerHTML = `<section class="wrap pad">
    <header class="phead2"><h1>Progreso</h1></header>
    ${demo ? `<div class="toast demo"><span>Datos de ejemplo, inventados para que veas cómo queda. No se guardan.</span><button class="btn small" id="real">Ver mis datos</button></div>` : ''}
    ${msg ? `<div class="toast" role="status"><span>${esc(msg)}</span></div>` : ''}
    <div class="prnum"><b class="l${String(thisW).length}">${thisW}</b><strong>${thisW === 1 ? M.uno : M.muchos} esta semana</strong><span>${!wk.at(-1).sessions ? 'Aún no has entrenado' : delta == null ? 'Tu primera semana' : delta === 0 ? 'Igual que tu media' : `Un ${Math.abs(delta)} % ${delta > 0 ? 'más' : 'menos'} que tu media`}</span></div>
    <div class="seg txt" role="group" aria-label="Métrica">${Object.entries(METRICS).map(([k, v]) => `<button type="button" data-metric="${k}" class="${k === metric ? 'on' : ''}" aria-pressed="${k === metric}">${v.name}</button>`).join('')}</div>
    <div id="cweek" aria-label="${M.name} por semana, últimas 12 semanas"></div>
    ${table(['Semana del', M.name], wk.map(w => [dshort(w.start), M.of(w)]))}
    <h2>En total</h2>
    <div class="stats stats2">
      <div><b>${t.sessions}</b><span>sesiones</span></div>
      <div><b>${nf(t.secs / 3600)} h</b><span>entrenando</span></div>
      <div><b>${t.volume >= 1000 ? nf(t.volume / 1000) + ' t' : t.volume + ' kg'}</b><span>levantados</span></div>
      <div><b>${sk.cur}</b><span>${sk.cur === 1 ? 'semana seguida' : 'semanas seguidas'}, la mejor racha ${sk.best}</span></div>
    </div>

    <div class="folds">
      ${plats.length ? fold('estanc', { icon: ICON.gauge, title: 'Estancamientos', sub: `${plats.length} ${plats.length === 1 ? 'ejercicio' : 'ejercicios'}: ${esc(EX[plats[0].id].name)}${plats.length > 1 ? '…' : ''}`, body: `
      <p class="muted small">Ejercicios que llevan 3 sesiones o más sin superar tu mejor marca, durante 2 semanas o más. Es normal: elige cómo desatascarte.</p>
      <div class="plats">${plats.map(p => `<div class="plcard" data-pl="${p.id}"><span class="ctype">Estancado</span><strong>${esc(EX[p.id].name)}</strong><p>${esc(plateauText(p))}.</p>
        ${demo ? '' : `<div class="actions">${Object.entries(PL_ACTIONS).filter(([, a]) => !a.only || p.weighted).map(([k, a]) => `<button class="btn small${k === (p.weighted ? 'bajar' : 'rango') ? ' primary' : ''}" type="button" data-plact="${k}">${esc(a.name)}</button>`).join('')}</div>`}</div>`).join('')}</div>` }) : ''}
      ${fold('pr-ex', { icon: ICON.trend, title: 'Progreso por ejercicio', sub: exSel ? `${esc(EX[exSel].name)} · ${nf(ser.at(-1).y)} ${em.unit}` : 'Cómo sube cada uno', body: `
    ${exSel ? `<div class="exhead">
      <label class="nf wide"><span>Ejercicio</span><select id="exsel">${exs.map(id => `<option value="${id}" ${id === exSel ? 'selected' : ''}>${esc(EX[id].name)}</option>`).join('')}</select></label>
      <div class="kpis small dark">
        <div><b>${nf(ser.at(-1).y)} ${em.unit}</b><span>${esc(em.name)} (último)</span></div>
        <div><b>${nf(Math.max(...ser.map(s => s.y)))} ${em.unit}</b><span>mejor marca</span></div>
        <div><b class="${gain >= 0 ? 'up' : 'down'}">${gain >= 0 ? '+' : ''}${nf(gain)} ${em.unit}</b><span>desde la primera sesión</span></div>
        <div><b>${ser.length}</b><span>sesiones</span></div>
      </div></div>
      ${isWeighted(exSel) ? `<p class="muted small">${gl('1rm', '1RM')} estimado: el peso máximo que podrías levantar una vez, calculado con la fórmula de Epley a partir de tu mejor serie de cada día.</p>` : ''}
      <div id="cex"></div>
      <p><a class="btn small" href="#ejercicio=${exSel}">Ver el historial completo ›</a></p>
      ${table(['Fecha', em.name, ...(isWeighted(exSel) ? ['Peso máx.', 'Volumen'] : []), 'Series'], ser.map(s => [dshort(parseISO(s.date)), `${nf(s.y)} ${em.unit}`, ...(isWeighted(exSel) ? [`${s.kg} kg`, `${Math.round(s.vol)} kg`] : []), s.sets]))}`
      : '<p class="empty">Las sesiones guardadas antes de esta versión no tienen series registradas. Entrena una sesión y aparecerá aquí.</p>'}
      ` })}
      ${fold('pr-rec', { icon: ICON.star, title: 'Récords personales', sub: recs.length ? `El último: ${esc(EX[recs[0].id].name)}, ${nf(recs[0].best)} ${recs[0].metric.unit}` : 'Aún no hay récords', body: `
        ${recs.length ? `<div class="list">${recs.slice(0, 8).map(r => `<button class="row" data-ex="${r.id}"><strong>${esc(EX[r.id].name)}</strong>
          <span>${nf(r.best)} ${r.metric.unit}${r.metric.key === 'rm' ? ` (1RM est.) · hasta ${nf(r.maxKg)} kg` : ''} · ${esc(dshort(parseISO(r.date)))}</span></button>`).join('')}</div>` : '<p class="empty">Aún no hay récords.</p>'}
      ` })}
      ${fold('pr-const', { icon: ICON.cal, title: 'Constancia', sub: `${days16} ${days16 === 1 ? 'día' : 'días'} de entreno en 16 semanas`, body: `
    <p class="muted small">Cada casilla es un día de las últimas 16 semanas; cuanto más oscura, más minutos entrenaste.</p>
    <div id="cheat"></div>
    <div class="hleg" aria-hidden="true"><span>Menos</span><i class="h0"></i><i class="h1"></i><i class="h2"></i><i class="h3"></i><i class="h4"></i><span>Más</span></div>
      ` })}
      ${fold('pr-mapa', { icon: ICON.user, title: 'Mapa del cuerpo', sub: 'Qué has trabajado y qué descansa', body: `
        <div class="seg mini" role="group" aria-label="Qué muestra el mapa">${Object.entries(BMODES).map(([k, v]) => `<button data-bmode="${k}" class="${k === bmode ? 'on' : ''}" aria-pressed="${k === bmode}">${v.name}</button>`).join('')}</div>
        <p class="muted small">${bmode === 'recup' ? 'Días desde que cada músculo trabajó como principal. Más rojo: más reciente, aún recuperando.' : 'Series por músculo (las de músculo secundario cuentan la mitad). Más rojo: más trabajo.'} Gira la figura y toca un músculo para ver el detalle.</p>
        ${bodyMapHTML(hist, bmode)}
      ` })}
      ${fold('pr-peso', { icon: ICON.scale, title: 'Peso corporal', sub: lastBw ? `${nf(lastBw.kg)} kg · ${esc(dshort(parseISO(lastBw.date)))}` : 'Anótalo para ver la tendencia', body: `
        ${bodyAndBackup(st, data)}
      ` })}
    </div>
  </section>`;

  barChart($('#cweek', app), wk.map((w, i) => ({
    label: dshort(w.start), value: M.of(w),
    tip: [i === wk.length - 1 ? 'Esta semana' : `Semana del ${dshort(w.start)}`, `${w.mins} min · ${w.sessions} sesiones · ${w.sets} series`],
  })), { fmt: v => nf(v) });

  heatmap($('#cheat', app), [...Array(16)].map((_, c) => [...Array(7)].map((_, r) => {
    const d = addDays(m0, c * 7 + r);
    if (d > today()) return null;
    const v = dm[iso(d)] || 0;
    return { level: v === 0 ? 0 : v < 15 ? 1 : v < 30 ? 2 : v < 50 ? 3 : 4, tip: [d.toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', month: 'short' }), v ? `${Math.round(v)} min` : 'Sin entrenar'] };
  })), DAYS.map(d => d.slice(0, 3)));

  if (exSel) lineChart($('#cex', app), ser.map(s => ({
    t: parseISO(s.date), y: s.y,
    tip: [dshort(parseISO(s.date)), `${em.name}: ${nf(s.y)} ${em.unit}`, ...(isWeighted(exSel) ? [`Hasta ${s.kg} kg · ${s.reps} reps`] : []), `${s.sets} series`],
  })), { fmt: v => nf(v) });

  $('#real', app)?.addEventListener('click', () => { demo = false; draw(app); });
  $$('[data-metric]', app).forEach(b => b.onclick = () => { metric = b.dataset.metric; draw(app); });
  $$('[data-plact]', app).forEach(b => b.onclick = () => { msg = choosePlateau(b.closest('[data-pl]').dataset.pl, b.dataset.plact); draw(app); scrollTo({ top: 0, behavior: 'smooth' }); });
  $$('[data-bmode]', app).forEach(b => b.onclick = () => { guardaGiro(); bmode = b.dataset.bmode; draw(app); $(`[data-bmode="${bmode}"]`, app)?.focus(); });
  bindBodyMap(app);
  $('#exsel', app)?.addEventListener('change', e => { exSel = e.target.value; draw(app); });
  $$('[data-ex]', app).forEach(b => b.onclick = () => { exSel = b.dataset.ex; draw(app); $('#pr-ex', app).open = true; $('#exsel', app)?.scrollIntoView({ block: 'center' }); });
  bindBody(app, data);
  msg = '';
}

// --- Peso corporal y copia de seguridad --------------------------------------
function bodyAndBackup(st, data) {
  const bw = [...data.bodyWeight].sort((a, b) => a.date < b.date ? -1 : 1);
  const last = bw.at(-1), first = bw[0];
  return `<div class="sechead"><h2>Peso corporal</h2><span class="seclinks"><a href="#fotos">Fotos de progreso ›</a><a href="#perfil=medidas">Todas mis medidas ›</a></span></div>
    ${bw.length ? `<p class="muted">${bw.length > 1 ? `${nf(last.kg)} kg ahora · ${last.kg - first.kg >= 0 ? '+' : ''}${nf(last.kg - first.kg)} kg desde el ${esc(dshort(parseISO(first.date)))}` : `${nf(last.kg)} kg el ${esc(dshort(parseISO(last.date)))}`}</p>` : '<p class="muted">Anota tu peso de vez en cuando (mejor a la misma hora) para ver la tendencia.</p>'}
    ${demo ? '' : `<form class="bwform" id="bwform">
      <label class="nf"><span>Fecha</span><input type="date" id="bwdate" value="${iso(today())}" max="${iso(today())}"></label>
      <label class="nf"><span>Peso (kg)</span><input type="number" id="bwkg" inputmode="decimal" step="0.1" min="25" max="300" value="${last ? last.kg : ''}" placeholder="75,0"></label>
      <button class="btn primary">Guardar peso</button></form>`}
    ${bw.length > 1 ? '<div id="cbw"></div>' : ''}
    ${bw.length ? table(['Fecha', 'Peso'], [...bw].reverse().map(b => [dshort(parseISO(b.date)), `${nf(b.kg)} kg`])) : ''}
    ${!demo && bw.length ? `<p class="small"><button class="link" id="bwundo">Borrar el último registro (${esc(dshort(parseISO(last.date)))}, ${nf(last.kg)} kg)</button></p>` : ''}
    ${demo ? '' : `<p class="small"><a class="link" href="#perfil=copia">Copia de seguridad de tus datos: en Yo ›</a></p>`}`;
}

function bindBody(app, data) {
  const bw = [...data.bodyWeight].sort((a, b) => a.date < b.date ? -1 : 1);
  const box = $('#cbw', app);
  if (box) lineChart(box, bw.map(b => ({ t: parseISO(b.date), y: b.kg, tip: [dshort(parseISO(b.date)), `${nf(b.kg)} kg`] })), { fmt: v => nf(v), height: 180 });
  if (demo) return;
  $('#bwform', app)?.addEventListener('submit', e => {
    e.preventDefault();
    const kg = parseFloat(String($('#bwkg', app).value).replace(',', '.')), date = $('#bwdate', app).value;
    if (!(kg >= 25 && kg <= 300) || !date) { $('#bwkg', app).focus(); return; }
    const list = store.get().bodyWeight.filter(b => b.date !== date);
    store.set({ bodyWeight: [...list, { date, kg: Math.round(kg * 10) / 10 }] });
    msg = 'Peso guardado.'; draw(app);
  });
  $('#bwundo', app)?.addEventListener('click', () => {
    const list = [...store.get().bodyWeight].sort((a, b) => a.date < b.date ? -1 : 1);
    list.pop(); store.set({ bodyWeight: list }); msg = 'Registro borrado.'; draw(app);
  });
}
