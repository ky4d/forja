// Progreso: resumen, actividad semanal, constancia, evolución por ejercicio,
// músculos trabajados, récords, peso corporal y copia de seguridad.
import { EX } from '../data/exercises.js';
import { MUSCLES } from '../data/catalog.js';
import { store } from '../logic/store.js';
import { syncCustom } from '../logic/custom.js';
import { demoData } from '../logic/demo.js';
import { weekly, dayMinutes, weekStreaks, totals, exerciseSeries, loggedExercises, records, muscleLoad, metricOf, isWeighted } from '../logic/stats.js';
import { barChart, lineChart, heatmap } from './charts.js';
import { navigate } from '../nav.js';
import { esc, $, $$, iso, parseISO, today, addDays, mondayOf, DAYS } from '../util.js';

let demo = false, metric = 'mins', exSel = null, importing = false, msg = '';

const nf = n => n.toLocaleString('es-ES', { maximumFractionDigits: 1 });
const dshort = d => d.toLocaleDateString('es-ES', { day: 'numeric', month: 'short' });
const pct = (a, b) => b ? Math.round((a - b) / b * 100) : null;
const table = (head, rows) => `<details class="tview"><summary>Ver como tabla</summary><div class="scroll"><table>
  <thead><tr>${head.map(h => `<th>${esc(h)}</th>`).join('')}</tr></thead>
  <tbody>${rows.map(r => `<tr>${r.map(c => `<td>${esc(c)}</td>`).join('')}</tr>`).join('')}</tbody></table></div></details>`;

const METRICS = {
  mins: { name: 'Minutos', unit: 'min', of: w => w.mins },
  sessions: { name: 'Sesiones', unit: 'sesiones', of: w => w.sessions },
  sets: { name: 'Series', unit: 'series', of: w => w.sets },
};

export function render(app) {
  draw(app);
  return () => { demo = false; importing = false; };
}

function draw(app) {
  const st = store.get();
  const data = demo ? demoData() : { history: st.history, bodyWeight: st.bodyWeight };
  const hist = data.history;

  if (!hist.length && !demo) {
    app.innerHTML = `<section class="wrap pad"><h1>Progreso</h1>
      <div class="panel emptyp"><h3>Aún no hay entrenamientos registrados</h3>
      <p>Cuando completes series en el modo Entrenar, aquí verás tu actividad semanal, tu constancia, cómo sube el peso en cada ejercicio y tus récords.</p>
      <div class="actions"><button class="btn primary" id="go">Empezar a entrenar</button><button class="btn" id="demo">Ver un ejemplo con datos ficticios</button></div></div>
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

  const load = muscleLoad(hist, 30), lmax = load[0]?.[1] || 1;
  const recs = records(hist).sort((a, b) => b.date < a.date ? -1 : 1);

  app.innerHTML = `<section class="wrap pad">
    <h1>Progreso</h1>
    ${demo ? `<div class="toast demo"><span>Datos de ejemplo, inventados para que veas cómo queda. No se guardan.</span><button class="btn small" id="real">Ver mis datos</button></div>` : ''}
    ${msg ? `<div class="toast" role="status"><span>${esc(msg)}</span></div>` : ''}
    <div class="stats">
      <div><b>${t.sessions}</b><span>sesiones</span></div>
      <div><b>${nf(t.secs / 3600)} h</b><span>entrenando</span></div>
      <div><b>${t.volume >= 1000 ? nf(t.volume / 1000) + ' t' : t.volume + ' kg'}</b><span>levantados en total</span></div>
      <div><b>${sk.cur}</b><span>semanas seguidas · mejor racha ${sk.best}</span></div>
    </div>

    <div class="sechead"><h2>${wk.at(-1).sessions ? `Esta semana: ${thisW} ${M.unit}` : `Esta semana aún no has entrenado`}${delta != null && wk.at(-1).sessions ? `<small class="${delta >= 0 ? 'up' : 'down'}"> ${delta >= 0 ? '+' : ''}${delta} % frente a tu media</small>` : ''}</h2>
      <div class="seg" role="group" aria-label="Métrica">${Object.entries(METRICS).map(([k, v]) => `<button data-metric="${k}" class="${k === metric ? 'on' : ''}">${v.name}</button>`).join('')}</div></div>
    <p class="muted small">${M.name} por semana, últimas 12 semanas. La barra de la derecha es la semana actual.</p>
    <div id="cweek"></div>
    ${table(['Semana del', M.name], wk.map(w => [dshort(w.start), M.of(w)]))}

    <h2>Constancia</h2>
    <p class="muted small">Cada casilla es un día de las últimas 16 semanas; cuanto más oscura, más minutos entrenaste.</p>
    <div id="cheat"></div>
    <div class="hleg" aria-hidden="true"><span>Menos</span><i class="h0"></i><i class="h1"></i><i class="h2"></i><i class="h3"></i><i class="h4"></i><span>Más</span></div>

    <h2>Progreso por ejercicio</h2>
    ${exSel ? `<div class="exhead">
      <label class="nf wide"><span>Ejercicio</span><select id="exsel">${exs.map(id => `<option value="${id}" ${id === exSel ? 'selected' : ''}>${esc(EX[id].name)}</option>`).join('')}</select></label>
      <div class="kpis small dark">
        <div><b>${nf(ser.at(-1).y)} ${em.unit}</b><span>${esc(em.name)} (último)</span></div>
        <div><b>${nf(Math.max(...ser.map(s => s.y)))} ${em.unit}</b><span>mejor marca</span></div>
        <div><b class="${gain >= 0 ? 'up' : 'down'}">${gain >= 0 ? '+' : ''}${nf(gain)} ${em.unit}</b><span>desde la primera sesión</span></div>
        <div><b>${ser.length}</b><span>sesiones</span></div>
      </div></div>
      ${isWeighted(exSel) ? '<p class="muted small">1RM estimado: el peso máximo que podrías levantar una vez, calculado con la fórmula de Epley a partir de tu mejor serie de cada día.</p>' : ''}
      <div id="cex"></div>
      ${table(['Fecha', em.name, ...(isWeighted(exSel) ? ['Peso máx.', 'Volumen'] : []), 'Series'], ser.map(s => [dshort(parseISO(s.date)), `${nf(s.y)} ${em.unit}`, ...(isWeighted(exSel) ? [`${s.kg} kg`, `${Math.round(s.vol)} kg`] : []), s.sets]))}`
      : '<p class="empty">Las sesiones guardadas antes de esta versión no tienen series registradas. Entrena una sesión y aparecerá aquí.</p>'}

    <div class="two">
      <div><h2>Músculos, últimos 30 días</h2>
        <p class="muted small">Series por grupo muscular (las de músculo secundario cuentan la mitad).</p>
        ${load.length ? `<div class="mbars big">${load.map(([m, v]) => `<div><span>${esc(MUSCLES[m])}</span><i style="width:${v / lmax * 100}%"></i><em>${nf(v)}</em></div>`).join('')}</div>` : '<p class="empty">Sin series en los últimos 30 días.</p>'}
      </div>
      <div><h2>Récords personales</h2>
        ${recs.length ? `<div class="list">${recs.slice(0, 8).map(r => `<button class="row" data-ex="${r.id}"><strong>${esc(EX[r.id].name)}</strong>
          <span>${nf(r.best)} ${r.metric.unit}${r.metric.key === 'rm' ? ` (1RM est.) · hasta ${r.maxKg} kg` : ''} · ${esc(dshort(parseISO(r.date)))}</span></button>`).join('')}</div>` : '<p class="empty">Aún no hay récords.</p>'}
      </div>
    </div>
    ${bodyAndBackup(st, data)}
  </section>`;

  barChart($('#cweek', app), wk.map((w, i) => ({
    label: dshort(w.start), value: M.of(w),
    tip: [i === wk.length - 1 ? 'Esta semana' : `Semana del ${dshort(w.start)}`, `${w.mins} min · ${w.sessions} sesiones · ${w.sets} series`],
  })), { fmt: v => nf(v) });

  const dm = dayMinutes(hist), m0 = addDays(mondayOf(today()), -15 * 7);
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
  $('#exsel', app)?.addEventListener('change', e => { exSel = e.target.value; draw(app); });
  $$('[data-ex]', app).forEach(b => b.onclick = () => { exSel = b.dataset.ex; draw(app); $('#exsel', app)?.scrollIntoView({ block: 'center' }); });
  bindBody(app, data);
  msg = '';
}

// --- Peso corporal y copia de seguridad --------------------------------------
function bodyAndBackup(st, data) {
  const bw = [...data.bodyWeight].sort((a, b) => a.date < b.date ? -1 : 1);
  const last = bw.at(-1), first = bw[0];
  return `<div class="sechead"><h2>Peso corporal</h2><a href="#perfil">Todas mis medidas ›</a></div>
    ${bw.length ? `<p class="muted">${bw.length > 1 ? `${nf(last.kg)} kg ahora · ${last.kg - first.kg >= 0 ? '+' : ''}${nf(last.kg - first.kg)} kg desde el ${esc(dshort(parseISO(first.date)))}` : `${nf(last.kg)} kg el ${esc(dshort(parseISO(last.date)))}`}</p>` : '<p class="muted">Anota tu peso de vez en cuando (mejor a la misma hora) para ver la tendencia.</p>'}
    ${demo ? '' : `<form class="bwform" id="bwform">
      <label class="nf"><span>Fecha</span><input type="date" id="bwdate" value="${iso(today())}" max="${iso(today())}"></label>
      <label class="nf"><span>Peso (kg)</span><input type="number" id="bwkg" inputmode="decimal" step="0.1" min="25" max="300" value="${last ? last.kg : ''}" placeholder="75,0"></label>
      <button class="btn primary">Guardar peso</button></form>`}
    ${bw.length > 1 ? '<div id="cbw"></div>' : ''}
    ${bw.length ? table(['Fecha', 'Peso'], [...bw].reverse().map(b => [dshort(parseISO(b.date)), `${nf(b.kg)} kg`])) : ''}
    ${!demo && bw.length ? `<p class="small"><button class="link" id="bwundo">Borrar el último registro (${esc(dshort(parseISO(last.date)))}, ${nf(last.kg)} kg)</button></p>` : ''}
    ${demo ? '' : `<h2>Copia de seguridad</h2>
    <p class="muted">Tus datos solo están en este navegador. Copia la copia de seguridad y guárdala donde quieras; para recuperarla, pégala aquí.</p>
    <div class="actions"><button class="btn" id="bkcopy">Copiar mis datos</button><button class="btn" id="bkopen">${importing ? 'Cancelar' : 'Restaurar una copia'}</button></div>
    <textarea id="bktext" class="bk" rows="5" ${importing ? '' : 'hidden'} placeholder="Pega aquí tu copia de seguridad"></textarea>
    ${importing ? '<button class="btn primary" id="bkdo">Reemplazar mis datos por esta copia</button>' : ''}
    <p class="muted small" id="bkmsg" role="status"></p>`}`;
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
  const out = $('#bkmsg', app), ta = $('#bktext', app);
  $('#bkcopy', app).onclick = async () => {
    const json = JSON.stringify({ app: 'forja', version: 1, ...store.get() });
    try { await navigator.clipboard.writeText(json); out.textContent = 'Copiado. Pégalo en una nota o un archivo para guardarlo.'; }
    catch { ta.hidden = false; ta.value = json; ta.select(); out.textContent = 'No se pudo copiar automáticamente: selecciona el texto de arriba y cópialo.'; }
  };
  $('#bkopen', app).onclick = () => { importing = !importing; draw(app); };
  $('#bkdo', app)?.addEventListener('click', () => {
    try {
      const d = JSON.parse(ta.value);
      if (d.app !== 'forja' || !Array.isArray(d.history)) throw new Error();
      const { app: _a, version: _v, ...rest } = d;
      store.set(rest); syncCustom(); importing = false;
      msg = `Copia restaurada: ${d.history.length} sesiones.`; draw(app);
    } catch { out.textContent = 'Ese texto no es una copia de seguridad de Forja válida.'; }
  });
}
