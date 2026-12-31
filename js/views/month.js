// Resumen del mes: lo entrenado, récords, logros, reto, músculos, cuerpo y plan,
// comparado con el mes anterior. Se puede ir hacia atrás mes a mes y compartir.
import { EX } from '../data/exercises.js';
import { MUSCLES } from '../data/catalog.js';
import { store } from '../logic/store.js';
import { recordEvents, isWeighted } from '../logic/stats.js';
import { series, METRICS } from '../logic/profile.js';
import { ACH, monthChallenge, tierName } from '../logic/achievements.js';
import { adherence } from '../logic/adapt.js';
import { planStart, planEnd } from '../logic/planner.js';
import { medal } from './achievements.js';
import { esc, $, $$, iso, parseISO, today, addDays, dayIndex, DAYS_SHORT } from '../util.js';

let key = null, msg = '';

const nf = n => n.toLocaleString('es-ES', { maximumFractionDigits: 1 });
const keyOf = d => iso(d).slice(0, 7);
const first = k => parseISO(k + '-01');
const last = k => { const d = first(k); return new Date(d.getFullYear(), d.getMonth() + 1, 0); };
const shift = (k, n) => { const d = first(k); return keyOf(new Date(d.getFullYear(), d.getMonth() + n, 1)); };
const monthName = (k, year = true) => first(k).toLocaleDateString('es-ES', { month: 'long', ...(year ? { year: 'numeric' } : {}) });
const cap = s => s.charAt(0).toUpperCase() + s.slice(1);
const inMonth = (k, d) => d.slice(0, 7) === k;

function stats(hist, k) {
  const hs = hist.filter(h => inMonth(k, h.date));
  const sets = hs.flatMap(h => (h.log || []).filter(s => EX[s.ex]));
  return {
    hs, days: new Set(hs.map(h => h.date)).size, sessions: hs.length,
    mins: Math.round(hs.reduce((t, h) => t + (h.secs || 0), 0) / 60),
    sets: hs.reduce((t, h) => t + (h.sets || 0), 0),
    volume: Math.round(sets.reduce((t, s) => t + (s.kg || 0) * (s.reps || 0), 0)),
    log: sets,
  };
}
let vsTxt = 'mes anterior';
const delta = (a, b, unit = '') => {
  if (!b) return '';
  const d = a - b;
  if (!d) return `<small class="muted">Igual que ${vsTxt}</small>`;
  return `<small class="${d > 0 ? 'up' : 'down'}">${d > 0 ? '+' : '−'}${nf(Math.abs(d))}${unit} vs. ${vsTxt}</small>`;
};

// Medidas: valor al principio y al final del mes (la última anterior al mes vale de inicio)
function bodyChanges(st, k) {
  const from = k + '-01', to = iso(last(k));
  return METRICS.map(m => {
    const s = series(m.id, st), inside = s.filter(e => e.date >= from && e.date <= to);
    if (!inside.length) return null;
    const before = s.filter(e => e.date < from).at(-1) || inside[0];
    return { m, start: before.v, end: inside.at(-1).v, n: inside.length };
  }).filter(Boolean);
}

export function render(app) {
  const st = store.get(), now = keyOf(today());
  const months = [...new Set([...st.history.map(h => h.date.slice(0, 7)), now])].sort();
  if (!key) {
    // Los primeros días del mes interesa más el mes que acaba de terminar
    const prev = shift(now, -1);
    key = today().getDate() <= 7 && months.includes(prev) ? prev : now;
  }
  draw(app, months);
  return () => { key = null; msg = ''; };
}

function draw(app, months) {
  const st = store.get(), hist = st.history, now = keyOf(today());
  const isNow = key === now;
  vsTxt = isNow ? `${monthName(shift(key, -1), false)} a día ${today().getDate()}` : monthName(shift(key, -1), false);
  // El mes en curso se compara con el anterior hasta el mismo día
  const cur = stats(hist, key), prev = stats(isNow ? hist.filter(h => +h.date.slice(8) <= today().getDate()) : hist, shift(key, -1));
  const prs = recordEvents(hist).filter(r => inMonth(key, r.date));
  const bestPr = new Map();
  for (const r of prs) if (!bestPr.has(r.id) || r.value > bestPr.get(r.id).value) bestPr.set(r.id, { ...r, prev: bestPr.get(r.id)?.prev ?? r.prev });
  const achs = Object.entries(st.ach || {}).filter(([id, x]) => ACH[id] && inMonth(key, x.d)).map(([id, x]) => ({ a: ACH[id], tier: x.t }));
  const ch = monthChallenge(key);

  // Músculos y ejercicios
  const load = {}, exN = {};
  for (const s of cur.log) {
    EX[s.ex].primary.forEach(m => load[m] = (load[m] || 0) + 1);
    exN[s.ex] = (exN[s.ex] || 0) + 1;
  }
  const loadL = Object.entries(load).sort((a, b) => b[1] - a[1]), lmax = loadL[0]?.[1] || 1;
  const topEx = Object.entries(exN).sort((a, b) => b[1] - a[1]).slice(0, 5);
  const missing = Object.keys(MUSCLES).filter(m => m !== 'cardio' && !load[m]);

  // Plan
  let plan = null;
  const p = st.goal;
  if (p?.start) {
    const from = first(key) < planStart(p) ? planStart(p) : first(key);
    const endM = isNow ? today() : last(key), to = endM > planEnd(p) ? planEnd(p) : endM;
    if (from <= to) plan = adherence(p, hist, from, to);
  }
  const body = bodyChanges(st, key);

  // Calendario
  const f = first(key), nDays = last(key).getDate(), pad = dayIndex(f);
  const byDay = {};
  for (const h of cur.hs) (byDay[h.date] ||= []).push(h);

  const idx = months.indexOf(key);
  const hasPrev = idx > 0, hasNext = idx < months.length - 1;

  app.innerHTML = `<section class="wrap pad monthpage">
    <div class="mhead">
      <button class="btn small" id="mprev" ${hasPrev ? '' : 'disabled'} aria-label="Mes anterior">‹</button>
      <div><span class="ctype">Resumen del mes${isNow ? ' · en curso' : ''}</span><h1>${esc(cap(monthName(key)))}</h1></div>
      <button class="btn small" id="mnext" ${hasNext ? '' : 'disabled'} aria-label="Mes siguiente">›</button>
    </div>
    ${msg ? `<div class="toast" role="status"><span>${esc(msg)}</span></div>` : ''}
    ${!cur.sessions ? `<div class="panel emptyp"><h3>${isNow ? 'Este mes aún no has entrenado' : 'Este mes no hay entrenamientos'}</h3><p>${isNow ? 'Cuando completes tu primera sesión del mes, aquí verás el resumen.' : 'Usa las flechas para ver otros meses.'}</p>${isNow ? '<div class="actions"><a class="btn primary" href="#entrenar">Entrenar</a></div>' : ''}</div>` : `
    <div class="stats mstats">
      <div><b>${cur.days}</b><span>${cur.days === 1 ? 'día entrenado' : 'días entrenados'}</span>${delta(cur.days, prev.days)}</div>
      <div><b>${nf(cur.mins / 60)} h</b><span>entrenando</span>${delta(Math.round(cur.mins / 6) / 10, Math.round(prev.mins / 6) / 10, ' h')}</div>
      <div><b>${cur.sets}</b><span>series</span>${delta(cur.sets, prev.sets)}</div>
      <div><b>${cur.volume >= 1000 ? nf(cur.volume / 1000) + ' t' : cur.volume + ' kg'}</b><span>levantados</span>${delta(Math.round(cur.volume / 100) / 10, Math.round(prev.volume / 100) / 10, ' t')}</div>
    </div>

    <div class="two">
      <div>
        <h2>Días entrenados</h2>
        <div class="mcal" role="table" aria-label="Calendario de ${esc(monthName(key))}">
          ${DAYS_SHORT.map(d => `<span class="mdh" role="columnheader">${d}</span>`).join('')}
          ${'<i></i>'.repeat(pad)}
          ${[...Array(nDays)].map((_, i) => {
            const d = iso(addDays(f, i)), hs = byDay[d], fut = d > iso(today());
            return `<span class="mday${hs ? ' on' : ''}${fut ? ' fut' : ''}${d === iso(today()) ? ' today' : ''}" role="cell" title="${hs ? esc(hs.map(h => h.name).join(', ')) : ''}" aria-label="${i + 1}${hs ? ': ' + esc(hs.map(h => h.name).join(', ')) : ''}">${i + 1}</span>`;
          }).join('')}
        </div>
        <p class="muted small">${cur.sessions} ${cur.sessions === 1 ? 'sesión' : 'sesiones'}${cur.sessions > cur.days ? ` (algún día entrenaste dos veces)` : ''}.</p>
      </div>
      <div>
        <h2>Reto del mes</h2>
        <div class="panel achall${ch.done ? ' done' : ''}"><h3>${esc(ch.name)}</h3>
          <div class="abar"><i style="width:${Math.round(ch.value / ch.target * 100)}%"></i></div>
          <p>${ch.done ? '<b>¡Superado!</b>' : `${ch.value} de ${ch.target} ${esc(ch.unit)}${isNow ? '' : ' · no superado'}`}</p></div>
        ${plan?.planned ? `<h2>Tu plan</h2><p class="mplan"><b>${plan.hit} de ${plan.planned}</b> sesiones planificadas hechas${isNow ? ' hasta hoy' : ''} (${Math.round(plan.pct * 100)} %). ${plan.pct >= .9 ? '¡Impecable!' : plan.pct >= .7 ? 'Buen mes.' : 'El mes que viene, a por más.'}</p>` : ''}
      </div>
    </div>

    <div class="two">
      <div><h2>Récords del mes</h2>
        ${bestPr.size ? `<div class="list">${[...bestPr.values()].map(r => `<div class="row static"><strong>${esc(EX[r.id].name)}</strong><span>${nf(r.value)} ${r.metric.unit}${r.metric.key === 'rm' ? ' (1RM est.)' : ''} · antes ${nf(r.prev)}</span></div>`).join('')}</div>`
          : '<p class="empty">Este mes no has batido ningún récord.</p>'}
      </div>
      <div><h2>Logros del mes</h2>
        ${achs.length ? `<div class="macha">${achs.map(x => `<div>${medal(x.a, x.tier, 44)}<span><b>${esc(x.a.name)}</b>${esc(tierName(x.a, x.tier))}</span></div>`).join('')}</div>`
          : '<p class="empty">Ningún logro nuevo este mes.</p>'}
        <p class="small"><a class="link" href="#logros">Todos mis logros ›</a></p>
      </div>
    </div>

    <div class="two">
      <div><h2>Músculos trabajados</h2>
        <p class="muted small">Series por músculo principal.</p>
        <div class="mbars big">${loadL.map(([m, v]) => `<div><span>${esc(MUSCLES[m])}</span><i style="width:${v / lmax * 100}%"></i><em>${v}</em></div>`).join('')}</div>
        ${missing.length && missing.length < 6 ? `<p class="small muted">Sin trabajar este mes: ${esc(missing.map(m => MUSCLES[m]).join(', '))}.</p>` : ''}
      </div>
      <div><h2>Lo que más hiciste</h2>
        <div class="list">${topEx.map(([id, n]) => `<div class="row static"><strong>${esc(EX[id].name)}</strong><span>${n} ${n === 1 ? 'serie' : 'series'}${isWeighted(id) ? ` · hasta ${nf(Math.max(...cur.log.filter(s => s.ex === id).map(s => s.kg || 0)))} kg` : ''}</span></div>`).join('')}</div>
      </div>
    </div>`}

    <h2>Tu cuerpo este mes</h2>
    ${body.length ? `<div class="list">${body.map(b => { const d = Math.round((b.end - b.start) * 10) / 10, good = b.m.better ? Math.sign(d) === b.m.better : null;
      return `<div class="row static"><strong>${esc(b.m.name)}</strong><span>${nf(b.end)} ${b.m.unit}${d ? ` · <b class="${good == null ? '' : good ? 'up' : 'down'}">${d > 0 ? '+' : '−'}${nf(Math.abs(d))} ${b.m.unit}</b>` : ' · sin cambios'}</span></div>`; }).join('')}</div>`
      : `<p class="empty">No anotaste medidas este mes. <a class="link" href="#perfil=medidas">Anotarlas en Mi perfil ›</a></p>`}
    ${(() => { const n = (st.photos || []).filter(p => inMonth(key, p.date)).length; return n ? `<p><a class="link" href="#fotos">${n} ${n === 1 ? 'foto de progreso' : 'fotos de progreso'} este mes ›</a></p>` : ''; })()}

    ${cur.sessions ? `<div class="actions"><button class="btn primary" id="mshare">Compartir resumen</button></div>` : ''}
  </section>`;

  $('#mprev', app).onclick = () => { key = months[idx - 1]; msg = ''; draw(app, months); };
  $('#mnext', app).onclick = () => { key = months[idx + 1]; msg = ''; draw(app, months); };
  $('#mshare', app)?.addEventListener('click', async () => {
    const lines = [`Mi ${monthName(key, false)} en Kovat`,
      `${cur.days} días entrenados · ${nf(cur.mins / 60)} h · ${cur.sets} series${cur.volume ? ` · ${cur.volume >= 1000 ? nf(cur.volume / 1000) + ' t' : cur.volume + ' kg'} levantados` : ''}`,
      ...(bestPr.size ? [`Récords: ${[...bestPr.values()].map(r => `${EX[r.id].name} ${nf(r.value)} ${r.metric.unit}`).join(', ')}`] : []),
      ...(achs.length ? [`Logros: ${achs.map(x => x.a.name).join(', ')}`] : []),
      `Reto del mes: ${ch.name}${ch.done ? ' ✔' : ` (${ch.value}/${ch.target})`}`];
    const text = lines.join('\n');
    try {
      if (navigator.share) { await navigator.share({ text }); return; }
      await navigator.clipboard.writeText(text); msg = 'Resumen copiado. Pégalo donde quieras.';
    } catch (e) { if (e?.name === 'AbortError') return; msg = 'No se ha podido compartir.'; }
    draw(app, months);
  });
}
