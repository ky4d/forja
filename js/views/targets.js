// Metas por ejercicio (#metas; #metas=ID abre el formulario con ese ejercicio): una
// marca y una fecha, el camino semana a semana y un aviso si te quedas atrás.
import { EX, EXERCISES } from '../data/exercises.js';
import { TYPES } from '../data/catalog.js';
import { isWeighted } from '../logic/stats.js';
import { all, addTarget, removeTarget, patchTarget, startSet, valueOf, goalText, markText, status, STATUS, weekWork, weeksOf, pace, expectedAt, targetSession, checkTargets, dayBests, nf } from '../logic/targets.js';
import { store } from '../logic/store.js';
import { startWorkout } from './player.js';
import { ICON } from './icons.js';
import { esc, $, $$, iso, parseISO, today, addDays, mondayOf } from '../util.js';

const exlink = e => `<a class="exl" href="#ejercicio=${e.id}">${esc(e.name)}</a>`;
let F = null, msg = '', openId = null, asked = null;
const dshort = s => parseISO(s).toLocaleDateString('es-ES', { day: 'numeric', month: 'long', year: parseISO(s).getFullYear() === today().getFullYear() ? undefined : 'numeric' });
const unit = ex => isWeighted(ex) ? 'kg de 1RM estimado' : EX[ex].mode === 'time' ? 's' : 'reps';

export function render(app, arg) {
  F = null; msg = ''; openId = null; asked = null;
  if (EX[arg]) { const t = all().find(x => x.ex === arg && !x.done); if (t) openId = t.id; else F = form(arg); }
  else if (arg === 'nueva') F = form('');
  const won = checkTargets();
  if (won.length) msg = `¡Meta conseguida! ${EX[won[0].ex].name}: ${goalText(won[0])}.`;
  draw(app);
}
function form(ex) {
  const s = ex ? startSet(ex) : null, W = ex && isWeighted(ex), f = { ex, date: iso(addDays(today(), 84)), cur: s ? { ...s.set } : null };
  if (!ex) return f;
  if (W) { f.goal = { kg: s ? Math.ceil(s.v * 1.08 / 2.5) * 2.5 : EX[ex].load?.kg ?? '', reps: 1 }; f.cur ??= { kg: '', reps: 5 }; }
  else { const k = EX[ex].mode === 'time' ? 'secs' : 'reps'; f.goal = { [k]: s ? Math.ceil(s.v * 1.3) : '' }; f.cur ??= { [k]: '' }; }
  f.known = !!s;
  return f;
}
const fields = (id, ex, v) => isWeighted(ex)
  ? `<label class="nf"><span>Kilos</span><input id="${id}kg" type="number" inputmode="decimal" min="1" max="600" step="0.5" value="${v.kg ?? ''}" required></label><label class="nf"><span>Repeticiones</span><input id="${id}reps" type="number" inputmode="numeric" min="1" max="12" value="${v.reps ?? 1}" required></label>`
  : EX[ex].mode === 'time' ? `<label class="nf"><span>Segundos</span><input id="${id}secs" type="number" inputmode="numeric" min="1" max="7200" value="${v.secs ?? ''}" required></label>`
    : `<label class="nf"><span>Repeticiones</span><input id="${id}reps" type="number" inputmode="numeric" min="1" max="500" value="${v.reps ?? ''}" required></label>`;

function draw(app) {
  const list = all(), act = list.filter(t => !t.done), done = list.filter(t => t.done);
  app.innerHTML = `<section class="wrap pad tgpage">
    <header class="phead2"><span class="ctype">Tu camino</span><h1>Metas</h1></header>
    <p class="lead">Pon una marca y una fecha. Verás qué toca cada semana y te avisaremos si te quedas atrás.</p>
    ${msg ? `<p class="sugg up" role="status">${esc(msg)}</p>` : ''}
    ${F ? formHTML() : `<div class="actions"><button class="btn ${act.length ? '' : 'primary'}" type="button" id="tgnew">${ICON.plus}Nueva meta</button></div>`}
    ${act.map(card).join('') || (F ? '' : `<p class="empty">Aún no tienes ninguna meta. Por ejemplo: 100 kg en press de banca para junio, o 10 dominadas seguidas.</p>`)}
    ${done.length ? `<h2 class="hmonth">Conseguidas</h2><div class="card2 ilist">${done.map(t => `<div class="irow2"><span class="ic">${ICON.check}</span><span class="tx"><strong>${exlink(EX[t.ex])} · ${esc(goalText(t))}</strong><span>El ${esc(dshort(t.done))}</span></span><button class="pround" type="button" data-rm="${t.id}" aria-label="Quitar de la lista">${ICON.x}</button></div>`).join('')}</div>` : ''}
  </section>`;
  msg = '';
  act.forEach(t => path($(`[data-path="${t.id}"]`, app), t));
  $('#tgnew', app)?.addEventListener('click', () => { F = form(''); draw(app); $('#tgex', app).focus(); });
  if (F) bindForm(app);
  $$('[data-go]', app).forEach(b => b.onclick = () => { const s = targetSession(all().find(t => t.id === b.dataset.go)); startWorkout(s); });
  $$('[data-weeks]', app).forEach(b => b.onclick = () => { openId = openId === b.dataset.weeks ? null : b.dataset.weeks; const y = scrollY; draw(app); scrollTo(0, y); });
  $$('[data-rm]', app).forEach(b => b.onclick = () => { if (asked !== b.dataset.rm && !all().find(t => t.id === b.dataset.rm).done) { asked = b.dataset.rm; const y = scrollY; draw(app); scrollTo(0, y); return; } removeTarget(b.dataset.rm); asked = null; draw(app); });
  $$('[data-keep]', app).forEach(b => b.onclick = () => { asked = null; const y = scrollY; draw(app); scrollTo(0, y); });
  $$('[data-late]', app).forEach(b => b.onclick = () => { patchTarget(b.dataset.late, { date: b.dataset.date }); msg = `Nueva fecha: ${dshort(b.dataset.date)}.`; draw(app); scrollTo(0, 0); });
}

function card(t) {
  const s = status(t), w = weekWork(t, mondayOf(today()), s.cur), un = isWeighted(t.ex) ? 'kg' : EX[t.ex].mode === 'time' ? 's' : 'reps', weeks = Math.max(0, Math.ceil(s.left / 7));
  const slow = s.k === 'behind' || s.k === 'late' ? pace(t.ex, s.cur || t.start.v, t.v, t.date) : null;
  const why = { behind: `Hoy tocaría ir por ${nf(s.exp)} ${un} y tu mejor serie de las últimas 3 semanas da ${nf(s.cur || 0)}. Hemos bajado el trabajo de esta semana para que vuelvas al camino.`, late: 'La fecha ya ha pasado. Puedes darte más tiempo.', nodata: 'Llevas 3 semanas sin apuntar series de este ejercicio.', ahead: 'Mejoras más rápido de lo previsto.', try: `Tus series dicen que ya podrías con ${goalText(t)}. Inténtalo un día que llegues descansado${isWeighted(t.ex) ? ', con topes o ayuda' : ''}.` }[s.k];
  return `<article class="card2 tgcard" id="t-${t.id}">
    <header><h2>${exlink(EX[t.ex])}</h2><span class="tgst ${s.k}">${STATUS[s.k]}</span></header>
    <p class="tggoal"><b>${esc(goalText(t))}</b><span>para el ${esc(dshort(t.date))}${s.left > 0 ? ` · ${weeks === 1 ? 'última semana' : `quedan ${weeks} semanas`}` : ''}</span></p>
    <div class="tgbar"><i style="width:${Math.round(s.prog * 100)}%"></i></div>
    ${why ? `<p class="sugg ${s.k === 'ahead' || s.k === 'try' ? 'up' : 'down'}">${why}</p>` : ''}
    ${slow && (!slow.ok || s.k === 'late') ? `<button class="btn small" type="button" data-late="${t.id}" data-date="${slow.date}">Pasar la fecha al ${esc(dshort(slow.date))}</button>` : ''}
    <div class="tgweek"><div><span class="ctype">Esta semana toca</span><strong>${esc(w.text)}</strong><small>Marca de la semana: ${esc(w.mark)}</small></div><button class="btn primary" type="button" data-go="${t.id}">${ICON.play}Entrenarla</button></div>
    <div class="chart tgpath" data-path="${t.id}"></div>
    <button class="link" type="button" data-weeks="${t.id}" aria-expanded="${openId === t.id}">${openId === t.id ? 'Ocultar' : 'Ver'} el camino semana a semana</button>
    ${openId === t.id ? weeksTable(t) : ''}
    ${asked === t.id ? `<div class="bkconfirm" role="alert"><p>¿Quitar esta meta? Tus entrenos no se borran.</p><div class="actions"><button class="btn primary" type="button" data-rm="${t.id}">Sí, quitar</button><button class="btn" type="button" data-keep>No</button></div></div>` : `<button class="link tgrm" type="button" data-rm="${t.id}">Quitar meta</button>`}
  </article>`;
}
function weeksTable(t) {
  const now = +mondayOf(today()), hist = dayBests(t.ex);
  return `<div class="tablewrap"><table class="tgtable"><thead><tr><th>Semana del</th><th>Trabajo</th><th>Marca</th><th>Hiciste</th></tr></thead><tbody>${weeksOf(t).map(w => {
    const a = iso(w.d), b = iso(addDays(w.d, 6)), got = Math.max(0, ...hist.filter(h => h.date >= a && h.date <= b).map(h => h.y));
    return `<tr class="${+w.d === now ? 'now' : ''}"><td>${w.d.toLocaleDateString('es-ES', { day: 'numeric', month: 'short' })}</td><td>${esc(w.text)}</td><td>${esc(w.mark)}</td><td>${got ? `${nf(got)}${got >= w.exp * .97 ? ' ✓' : ''}` : +w.d > now ? '' : '—'}</td></tr>`; }).join('')}</tbody></table></div>
    <p class="muted small">«Hiciste» es tu mejor marca de esa semana en ${unit(t.ex)}.</p>`;
}

// Gráfica del camino: línea prevista (discontinua), tus días (puntos) y la meta
function path(box, t) {
  const W = Math.max(260, box.clientWidth), H = 190, m = { t: 22, r: 14, b: 24, l: 40 };
  const pts = dayBests(t.ex).filter(p => p.date >= t.start.date).map(p => ({ x: +parseISO(p.date), y: p.y, d: p.date }));
  const a = +parseISO(t.start.date), b = Math.max(+parseISO(t.date), +today()), vs = [t.start.v, t.v, ...pts.map(p => p.y)], sp = Math.max(1, Math.max(...vs) - Math.min(...vs)), lo = Math.min(...vs) - sp * .15, hi = Math.max(...vs) + sp * .15;
  const X = v => m.l + (W - m.l - m.r) * (v - a) / Math.max(1, b - a), Y = v => H - m.b - (H - m.t - m.b) * (v - lo) / (hi - lo), n = +today();
  box.innerHTML = `<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-label="Camino previsto de ${nf(t.start.v)} a ${nf(t.v)}; hoy tocaría ${nf(expectedAt(t, today()))}">
    <g class="grid">${[t.start.v, t.v].map(v => `<line x1="${m.l}" x2="${W - m.r}" y1="${Y(v)}" y2="${Y(v)}"/><text x="${m.l - 6}" y="${Y(v) + 4}" text-anchor="end">${nf(v)}</text>`).join('')}</g>
    <path class="plan" d="M${X(a)},${Y(t.start.v)}L${X(+parseISO(t.date))},${Y(t.v)}"/>
    ${n > a && n < b ? `<line class="now" x1="${X(n)}" x2="${X(n)}" y1="${m.t - 6}" y2="${H - m.b}"/><text class="xl" x="${X(n)}" y="${m.t - 10}" text-anchor="${X(n) > W - 60 ? 'end' : X(n) < 70 ? 'start' : 'middle'}">hoy</text>` : ''}
    ${pts.length > 1 ? `<path class="line" d="${pts.map((p, i) => `${i ? 'L' : 'M'}${X(p.x)},${Y(p.y)}`).join('')}"/>` : ''}
    ${pts.map(p => `<circle class="dot" cx="${X(p.x)}" cy="${Y(p.y)}" r="4"><title>${esc(dshort(p.d))}: ${nf(p.y)} ${esc(unit(t.ex))}</title></circle>`).join('')}
    <circle class="goal" cx="${X(+parseISO(t.date))}" cy="${Y(t.v)}" r="6"/>
    <text class="xl" x="${m.l}" y="${H - 6}">${esc(parseISO(t.start.date).toLocaleDateString('es-ES', { day: 'numeric', month: 'short' }))}</text><text class="xl" x="${W - m.r}" y="${H - 6}" text-anchor="end">${esc(new Date(b).toLocaleDateString('es-ES', { day: 'numeric', month: 'short' }))}</text></svg>
    <p class="tgleg" aria-hidden="true"><span><i class="pl"></i>Camino</span><span><i class="yo"></i>Tus días</span><span><i class="go"></i>Meta</span></p>`;
}

function formHTML() {
  const done = new Set(store.get().history.flatMap(h => (h.log || []).map(s => s.ex))), pool = EXERCISES.filter(e => e.type !== 'movilidad' && e.type !== 'cardio');
  const opt = e => `<option value="${e.id}" ${F.ex === e.id ? 'selected' : ''}>${esc(e.name)}</option>`, mine = pool.filter(e => done.has(e.id));
  return `<form class="card2 tgform" id="tgform"><header><h2>Nueva meta</h2></header>
    <label class="nf wide"><span>Ejercicio</span><select id="tgex" required><option value="">Elegir…</option>${mine.length ? `<optgroup label="Los que ya haces">${mine.map(opt).join('')}</optgroup>` : ''}${TYPES.filter(t => t.id === 'fuerza' || t.id === 'core').map(t => `<optgroup label="${t.name}">${pool.filter(e => e.type === t.id && !done.has(e.id)).map(opt).join('')}</optgroup>`).join('')}</select></label>
    ${F.ex ? `<fieldset><legend>Quiero llegar a</legend><div class="tgf">${fields('tg', F.ex, F.goal)}<label class="nf"><span>Fecha</span><input id="tgdate" type="date" min="${iso(addDays(today(), 14))}" value="${F.date}" required></label></div></fieldset>
      <fieldset><legend>${F.known ? 'Ahora hago (según tu historial)' : 'Ahora hago (una serie buena reciente)'}</legend><div class="tgf">${fields('tc', F.ex, F.cur)}</div></fieldset>
      <div id="tgcheck" role="status"></div>` : ''}
    <div class="actions">${F.ex ? `<button class="btn primary" type="submit">Guardar meta</button>` : ''}<button class="btn" type="button" id="tgcancel">Cancelar</button></div></form>`;
}
function bindForm(app) {
  const v = id => { const i = $('#' + id, app); return i ? parseFloat(i.value.replace(',', '.')) || 0 : undefined; };
  const read = () => { const g = p => { const o = {}; for (const k of ['kg', 'reps', 'secs']) { const x = v(p + k); if (x !== undefined) o[k] = x; } return o; };
    F.goal = g('tg'); F.cur = g('tc'); F.date = $('#tgdate', app).value; return { to: valueOf(F.ex, F.goal), from: valueOf(F.ex, F.cur) }; };
  const why = ({ to, from }) => !(to > 0) || !(from > 0) ? 'Rellena la meta y lo que haces ahora.' : to <= from ? 'La meta tiene que ser mejor que lo que ya haces.' : !F.date || F.date < iso(addDays(today(), 7)) ? 'Deja al menos una semana hasta la fecha.' : '';
  const check = () => { const x = read(), bad = why(x), box = $('#tgcheck', app); if (bad) { box.innerHTML = to0(x) ? '' : `<p class="muted small">${bad}</p>`; return; }
    const p = pace(F.ex, x.from, x.to, F.date), pct = p.pct.toLocaleString('es-ES', { maximumFractionDigits: 1 });
    box.innerHTML = p.ok ? `<p class="sugg up">Supone mejorar un ${pct} % por semana: es posible si eres constante.</p>`
      : `<p class="sugg down">Supone mejorar un ${pct} % por semana, y lo razonable para tu nivel es un ${p.lim.toLocaleString('es-ES')} %. Sería más realista para el ${esc(dshort(p.date))}.</p><button class="btn small" type="button" id="tgreal">Usar esa fecha</button>`;
    $('#tgreal', box)?.addEventListener('click', () => { $('#tgdate', app).value = p.date; check(); }); };
  const to0 = x => !(x.to > 0) && !(x.from > 0);
  $('#tgex', app).onchange = e => { F = form(e.target.value); draw(app); $('#tgex', app).focus(); };
  $('#tgcancel', app).onclick = () => { F = null; draw(app); };
  if (F.ex) { $('#tgform', app).addEventListener('input', e => { if (e.target.id !== 'tgex') check(); }); check(); }
  $('#tgform', app).onsubmit = e => { e.preventDefault(); if (!F.ex) return; const x = read(), bad = why(x);
    if (bad) { $('#tgcheck', app).innerHTML = `<p class="sugg down" role="alert">${bad}</p>`; return; }
    const t = addTarget({ ex: F.ex, ...F.goal, date: F.date, start: Math.round(x.from * 10) / 10 }); F = null; openId = null; msg = `Meta guardada: ${EX[t.ex].name}, ${goalText(t)}.`; draw(app); scrollTo(0, 0); };
}
