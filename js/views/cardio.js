// Cardio (#cardio): apuntar carrera, bici, remo… con tiempo y distancia, ver el
// ritmo, los récords y la evolución. Incluye un cronómetro para la cinta o la bici.
import { KINDS, paceOf, paceText, fmtPace, kmText, durText, saveCardio, deleteCardio, cardioList, cardioRecords, weeklyKm, favouriteKind } from '../logic/cardio.js';
import { cardioSub } from '../logic/intervals.js';
import { intervalActive } from './intervals.js';
import { cleanNote } from './diary.js';
import { ICON } from './icons.js';
import { barChart, lineChart } from './charts.js';
import { esc, $, $$, iso, today, parseISO, fmtTime } from '../util.js';

const CLOCK = 'forja.cardioClock';
let kind = null, msg = '', confirmDel = null, form = null;
const nf = (n, d = 1) => n.toLocaleString('es-ES', { maximumFractionDigits: d });
const dshort = d => d.toLocaleDateString('es-ES', { day: 'numeric', month: 'short' });
const clock = () => { try { return JSON.parse(sessionStorage.getItem(CLOCK)); } catch { return null; } };
const table = (head, rows) => `<details class="tview"><summary>Ver como tabla</summary><div class="scroll"><table>
  <thead><tr>${head.map(h => `<th>${esc(h)}</th>`).join('')}</tr></thead>
  <tbody>${rows.map(r => `<tr>${r.map(c => `<td>${esc(c)}</td>`).join('')}</tr>`).join('')}</tbody></table></div></details>`;

export function render(app) {
  kind ??= favouriteKind();
  form ??= { date: iso(today()), min: '', sec: '', dist: '' };
  draw(app);
  const t = setInterval(() => { const c = clock(), o = $('#cclock', app); if (c?.start && o) o.textContent = fmtTime((Date.now() - c.start) / 1000); }, 500);
  return () => { clearInterval(t); msg = ''; confirmDel = null; };
}

function draw(app) {
  const k = KINDS[kind], swim = kind === 'nadar', rec = cardioRecords(kind);
  const list = cardioList().filter(e => e.cardio.kind === kind);
  const wk = weeklyKm(kind, 12), withKm = [...list].reverse().filter(e => !e.cardio.int && e.cardio.km >= (swim ? .1 : .5));
  const c = clock();
  app.innerHTML = `<section class="wrap pad cardio">
    <h1>Cardio</h1>
    <p class="lead">Apunta tus sesiones de cinta, bici, remo o al aire libre con su tiempo y distancia. Forja calcula el ritmo y guarda tus récords.</p>
    ${msg ? `<div class="toast" role="status"><span>${msg}</span></div>` : ''}
    <div class="chips scroll" role="group" aria-label="Tipo de cardio">${Object.entries(KINDS).map(([id, x]) => `<button type="button" data-kind="${id}" class="${id === kind ? 'on' : ''}" aria-pressed="${id === kind}">${esc(x.name)}</button>`).join('')}</div>

    ${kind === 'senderismo' ? '' : `<a class="restcard ivlink" href="#intervalos" data-iv><span class="ic">${ICON.timer}</span><span><strong>Hacer intervalos</strong><span>${intervalActive() ? 'Tienes unos en pausa: sigue' : '6 × 400 m, 8 × 1 min… con pitidos'}</span></span></a>`}
    <form class="panel cform" id="cform" novalidate>
      <div class="cclockrow">${c?.start
        ? `<div><span class="lbl">Cronómetro</span><b id="cclock" role="timer">${fmtTime((Date.now() - c.start) / 1000)}</b></div><button class="btn primary" type="button" id="cstop">Parar y apuntar</button><button class="link small" type="button" id="cdrop">Descartar</button>`
        : `<span class="muted small">¿Vas a empezar ahora? Usa el cronómetro y al acabar se rellena la duración.</span><button class="btn" type="button" id="cstart">Cronometrar</button>`}</div>
      <div class="cgrid">
        <label class="nf"><span>Fecha</span><input type="date" id="cdate" value="${form.date}" max="${iso(today())}" required></label>
        <div class="nf"><span id="cdurl">Duración</span><div class="cdur" role="group" aria-labelledby="cdurl">
          <input id="cmin" type="number" inputmode="numeric" min="0" max="600" placeholder="0" value="${form.min}" aria-label="Minutos"><span>min</span>
          <input id="csec" type="number" inputmode="numeric" min="0" max="59" placeholder="0" value="${form.sec}" aria-label="Segundos"><span>s</span></div></div>
        <label class="nf"><span>Distancia (${swim ? 'metros' : 'km'})</span><input id="cdist" type="number" inputmode="decimal" min="0" step="${swim ? 25 : k.step}" placeholder="${swim ? 'Opcional, p. ej. 1000' : 'Opcional, p. ej. 5'}" value="${form.dist}"></label>
      </div>
      <div class="chips" aria-label="Distancias rápidas">${k.quick.map(q => `<button type="button" data-dq="${swim ? q * 1000 : q}">${swim ? q * 1000 + ' m' : nf(q) + ' km'}</button>`).join('')}</div>
      <label class="nf wide"><span>Nota (opcional)</span><input id="cnote" maxlength="500" autocomplete="off" placeholder="Ej.: con viento, buenas sensaciones" value="${esc(form.note || '')}"></label>
      <p class="cpace" id="cpace" aria-live="polite"></p>
      <button class="btn primary big" type="submit">Guardar ${esc(k.verb)}</button>
    </form>

    <h2>Récords de ${esc(k.verb)}</h2>
    ${rec.n ? `<div class="stats">
      <div><b>${rec.pace ? `${fmtPace(kind, rec.pace.v)}` : '—'}</b><span>${k.pace === 'speed' ? 'km/h de media, la más rápida' : `${k.unit}, el ritmo más rápido`}${rec.pace ? ` · ${dshort(parseISO(rec.pace.e.date))}` : ''}</span></div>
      <div><b>${rec.far ? kmText(rec.far.e.cardio.km) : '—'}</b><span>la distancia más larga${rec.far ? ` · ${dshort(parseISO(rec.far.e.date))}` : ''}</span></div>
      <div><b>${durText(rec.long.e.secs)}</b><span>la sesión más larga · ${dshort(parseISO(rec.long.e.date))}</span></div>
      <div><b>${rec.n}</b><span>${rec.n === 1 ? 'sesión' : 'sesiones'} en total</span></div>
    </div>${kind !== 'nadar' ? `<p class="muted small">El ritmo récord cuenta desde ${kind === 'remo' ? '1 km' : '1 km'} de distancia.</p>` : '<p class="muted small">El ritmo récord cuenta desde 400 m.</p>'}` : `<p class="empty">Aún no has apuntado ninguna sesión de ${esc(k.verb)}.</p>`}

    ${list.length ? `<h2>Kilómetros por semana</h2>
      <p class="muted small">${esc(k.name)}, últimas 12 semanas. La barra de la derecha es la semana actual.</p>
      <div id="cweek"></div>
      ${table(['Semana del', 'Distancia', 'Tiempo', 'Sesiones'], wk.map(w => [dshort(w.start), kmText(w.km), durText(w.secs), w.n]))}
      ${withKm.length >= 2 ? `<h2>${k.pace === 'speed' ? 'Velocidad media' : 'Ritmo'}</h2>
        <p class="muted small">${k.pace === 'speed' ? 'En km/h: cuanto más alto, más rápido.' : `En ${k.unit}: cuanto más bajo, más rápido.`}</p>
        <div id="cpacechart"></div>
        ${table(['Fecha', 'Distancia', 'Tiempo', k.pace === 'speed' ? 'Velocidad' : 'Ritmo'], withKm.map(e => [dshort(parseISO(e.date)), kmText(e.cardio.km), durText(e.secs), paceText(kind, e.secs, e.cardio.km)]))}` : ''}
      <h2>Últimas sesiones</h2>
      <div class="list">${list.slice(0, 12).map((e, i) => `<div class="row static hrow"><div><strong>${e.cardio.int ? esc(e.cardio.int.label) : (e.cardio.km ? kmText(e.cardio.km) + ' · ' : '') + durText(e.secs)}</strong><span>${esc(parseISO(e.date).toLocaleDateString('es-ES', { weekday: 'short', day: 'numeric', month: 'short' }))}${e.cardio.int ? ` · ${durText(e.secs)} · ${esc(cardioSub(e))}` : e.cardio.km ? ' · ' + esc(paceText(kind, e.secs, e.cardio.km)) : ''}</span>${e.note ? `<span class="hnote">«${esc(e.note)}»</span>` : ''}</div>
        ${confirmDel === i ? `<span class="cdel"><button class="btn small" type="button" data-delyes="${i}">Borrar</button><button class="btn small" type="button" data-delno>No</button></span>` : `<button class="link small" type="button" data-del="${i}" aria-label="Borrar la sesión del ${esc(dshort(parseISO(e.date)))}">Borrar</button>`}</div>`).join('')}</div>` : ''}
  </section>`;

  const readForm = () => {
    const secs = (+$('#cmin', app).value || 0) * 60 + (+$('#csec', app).value || 0);
    let km = parseFloat(String($('#cdist', app).value).replace(',', '.')) || 0;
    if (swim) km /= 1000;
    return { secs, km, date: $('#cdate', app).value || iso(today()), note: cleanNote($('#cnote', app).value) };
  };
  const keep = () => { form = { date: $('#cdate', app).value, min: $('#cmin', app).value, sec: $('#csec', app).value, dist: $('#cdist', app).value, note: $('#cnote', app).value }; };
  const preview = () => {
    const { secs, km } = readForm(), p = $('#cpace', app);
    p.textContent = secs && km ? `${k.pace === 'speed' ? 'Velocidad media' : 'Ritmo'}: ${paceText(kind, secs, km)}` : secs ? 'Añade la distancia para ver el ritmo.' : '';
  };
  ['#cmin', '#csec', '#cdist', '#cdate', '#cnote'].forEach(s => $(s, app).addEventListener('input', () => { keep(); preview(); }));
  preview();

  $$('[data-kind]', app).forEach(b => b.onclick = () => { keep(); kind = b.dataset.kind; msg = ''; confirmDel = null; form.dist = ''; draw(app); $(`[data-kind="${kind}"]`, app)?.focus(); });
  $$('[data-dq]', app).forEach(b => b.onclick = () => { $('#cdist', app).value = b.dataset.dq; keep(); preview(); });
  $('#cstart', app)?.addEventListener('click', () => { sessionStorage.setItem(CLOCK, JSON.stringify({ start: Date.now(), kind })); keep(); draw(app); });
  $('#cdrop', app)?.addEventListener('click', () => { sessionStorage.removeItem(CLOCK); draw(app); });
  $('#cstop', app)?.addEventListener('click', () => {
    const s = Math.round((Date.now() - clock().start) / 1000); sessionStorage.removeItem(CLOCK);
    keep(); form.min = String(Math.floor(s / 60)); form.sec = String(s % 60); form.date = iso(today());
    msg = 'Duración apuntada. Añade la distancia (la ves en la máquina) y guarda.'; draw(app); $('#cdist', app).focus();
  });
  $('#cform', app).onsubmit = e => {
    e.preventDefault();
    const f = readForm();
    if (f.secs < 30) { msg = 'Pon cuánto ha durado (al menos 1 minuto).'; draw(app); return $('#cmin', app).focus(); }
    if (f.date > iso(today())) f.date = iso(today());
    const r = saveCardio({ kind, ...f });
    msg = `Guardado: ${esc(k.verb)} de ${durText(f.secs)}${f.km ? ` y ${kmText(f.km)} (${esc(paceText(kind, f.secs, f.km))})` : ''}.${r.records.length ? ` <b>¡Récord!</b> ${r.records.map(esc).join(' · ')}.` : ''}`;
    form = { date: iso(today()), min: '', sec: '', dist: '' };
    draw(app);
  };
  $$('[data-del]', app).forEach(b => b.onclick = () => { confirmDel = +b.dataset.del; draw(app); $('[data-delyes]', app)?.focus(); });
  $('[data-delno]', app)?.addEventListener('click', () => { confirmDel = null; draw(app); });
  $('[data-delyes]', app)?.addEventListener('click', () => { deleteCardio(list[confirmDel]); confirmDel = null; msg = 'Sesión borrada.'; draw(app); });

  if ($('#cweek', app)) barChart($('#cweek', app), wk.map((w, i) => ({
    label: dshort(w.start), value: Math.round(w.km * 10) / 10,
    tip: [i === wk.length - 1 ? 'Esta semana' : `Semana del ${dshort(w.start)}`, `${kmText(w.km)} · ${durText(w.secs)} · ${w.n} ${w.n === 1 ? 'sesión' : 'sesiones'}`],
  })), { fmt: v => nf(v) });
  if ($('#cpacechart', app)) lineChart($('#cpacechart', app), withKm.map(e => ({
    t: parseISO(e.date), y: paceOf(kind, e.secs, e.cardio.km),
    tip: [dshort(parseISO(e.date)), `${paceText(kind, e.secs, e.cardio.km)} · ${kmText(e.cardio.km)} en ${durText(e.secs)}`],
  })), { fmt: v => fmtPace(kind, v), height: 200 });
}
