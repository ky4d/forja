// Yo: una lista con tus datos, medidas (con su fecha y evolución), enlaces y ajustes.
// Cada apartado se abre al tocarlo; #perfil=medidas, =copia, =hoy… lo abre directamente.
import { gl } from './gloss.js';
import { fold, linkRow } from './fold.js';
import { HOME_CARDS, pinned, setPinned } from '../logic/homecards.js';
import { daysSinceBackup } from '../logic/backup.js';
import { painZones, ZONES } from '../logic/pain.js';
import { currentPause } from '../logic/pause.js';
import { goalInfo } from '../logic/planner.js';
import { aim } from '../nav.js';
import { ICON } from './icons.js';
import { store } from '../logic/store.js';
import { METRICS, METRIC, series, saveMeasures, deleteEntry, measureDates, age, bmi, bmiLabel } from '../logic/profile.js';
import { lineChart } from './charts.js';
import { backupHTML, bindBackup, resetBackup } from './backup.js';
import { estado, busca, descarga } from '../version.js';
import { motivo3D } from '../tresd/figura.js';
import { THEMES, themePref, setTheme } from '../theme.js';
import { savedSwaps, removeSwap } from '../logic/swap.js';
import { EX } from '../data/exercises.js';
import { esc, $, $$, iso, parseISO, today } from '../util.js';
import { hayCuentas } from '../cuenta/api.js';
import { lineaCuenta } from './cuenta.js';

let sel = 'peso', msg = '', pmsg = '';
// Al pie: qué versión hay guardada, si está completa y, si el 3D ha fallado, por qué
function version(caja) {
  const p = $('p', caja), b = $('button', caja); if (!navigator.serviceWorker) { caja.hidden = true; return; }
  const di = s => { const m = motivo3D(); p.textContent = s + (m ? ` La figura 3D ha fallado: ${m}` : ''); };
  di('Mirando la versión…');
  estado().then(e => di(!e ? 'Esta copia aún no está guardada en el móvil.' : `Versión ${e.version.slice(0, 6)}. ${e.faltan ? `Faltan ${e.faltan} archivos por guardar: abre Kovat con conexión.` : 'Guardada entera para usarla sin conexión.'}`));
  b.onclick = async () => {
    b.disabled = true; di('Buscando…'); const r = await busca(); b.disabled = false;
    if (r === 'nueva') { descarga(); return; }
    di({ igual: 'Ya tienes la última versión.', sin: 'No se ha podido buscar. Comprueba la conexión.' }[r]);
  };
}
const nf = (n, d = 1) => (+n).toLocaleString('es-ES', { maximumFractionDigits: d });
const dshort = d => d.toLocaleDateString('es-ES', { day: 'numeric', month: 'short', year: d.getFullYear() !== today().getFullYear() ? 'numeric' : undefined });
const signed = (n, d = 1) => (n > 0 ? '+' : n < 0 ? '−' : '±') + nf(Math.abs(n), d);
const SEX = [['mujer', 'Mujer'], ['hombre', 'Hombre'], ['', 'Prefiero no decirlo']];

export function render(app, arg) {
  draw(app);
  if (/^[a-z]+$/.test(arg || '')) aim('#pf-' + arg);
  const onTheme = () => { const y = scrollY; draw(app); scrollTo(0, y); };
  document.addEventListener('forja:theme', onTheme);
  return () => { msg = ''; pmsg = ''; resetBackup(); document.removeEventListener('forja:theme', onTheme); };
}

function draw(app) {
  const st = store.get(), p = st.profile || {};
  const kg = series('peso').at(-1)?.v, imc = bmi(kg), yrs = age(p);
  const withData = METRICS.filter(m => series(m.id).length);
  if (!series(sel).length && withData.length) sel = withData[0].id;
  const dates = measureDates(), zones = painZones(), bk = daysSinceBackup(), nPin = HOME_CARDS.filter(([id]) => pinned(id)).length;
  const lastM = withData.find(m => series(m.id).at(-1).date === dates[0]);

  app.innerHTML = `<section class="wrap pad profile">
    <article class="pfhero">
      <div class="pfwho"><h1>${p.name ? esc(p.name) : 'Yo'}</h1><p>${[yrs != null ? `${yrs} años` : '', p.height ? `${nf(p.height, 0)} cm` : '', kg ? `${nf(kg)} kg` : ''].filter(Boolean).join(', ') || 'Añade tus datos para personalizar tus planes'}</p></div>
    </article>
    <div class="folds">
      ${linkRow('objetivo', { icon: ICON.target, title: 'Mi objetivo', sub: st.goal ? esc(goalInfo(st.goal).name) : 'Elige uno y te creamos el plan' })}
      ${linkRow('molestias', { icon: ICON.alert, title: 'Molestias', sub: zones.length ? esc(zones.map(k => ZONES[k].name).join(' · ')) : 'Ninguna marcada' })}
      ${linkRow('fotos', { icon: ICON.image, title: 'Fotos de progreso', cls: 'phlink', sub: (st.photos || []).length ? `${st.photos.length} ${st.photos.length === 1 ? 'foto' : 'fotos'} · la última del ${esc(new Date([...st.photos].sort((a, b) => a.date < b.date ? 1 : -1)[0].date + 'T12:00').toLocaleDateString('es-ES', { day: 'numeric', month: 'long' }))}` : 'Compara el antes y el después' })}
      ${linkRow('pausa', { icon: ICON.pause, title: 'Pausa', sub: currentPause() ? 'Tienes una apuntada' : 'Vacaciones o enfermedad, sin perder la racha' })}
    </div>

    <h2>Mis datos</h2>
    <div class="folds">
      ${hayCuentas ? linkRow('cuenta', { icon: ICON.shield, title: 'Cuenta', sub: esc(lineaCuenta()) }) : ''}
      ${fold('pf-datos', { icon: ICON.user, title: 'Datos personales', sub: 'Nombre, nacimiento, altura y sexo', body: `
      <form id="pform">
        <div class="pfgrid">
          <label class="fl"><span>Nombre</span><input id="pname" maxlength="40" value="${esc(p.name || '')}" placeholder="Opcional" autocomplete="given-name"></label>
          <label class="fl"><span>Fecha de nacimiento</span><input id="pbirth" type="date" value="${esc(p.birth || '')}" max="${iso(today())}"></label>
          <label class="fl"><span>Altura (cm)</span><input id="pheight" type="number" inputmode="decimal" min="100" max="250" step="1" value="${esc(p.height || '')}" placeholder="175"></label>
          <div class="fl"><span>Sexo</span><div class="seg" id="psex">${SEX.map(([v, n]) => `<button type="button" data-sex="${v}" class="${(p.sex || '') === v ? 'on' : ''}">${n}</button>`).join('')}</div></div>
        </div>
        <div class="actions"><button class="btn primary">Guardar datos</button><span class="muted small" role="status">${esc(pmsg)}</span></div>
      </form>
` })}
      ${fold('pf-medidas', { icon: ICON.scale, title: 'Medidas y evolución', sub: lastM ? `${nf(series(lastM.id).at(-1).v)} ${lastM.unit} · ${esc(dshort(parseISO(dates[0])))}` : 'Peso, grasa, músculo y perímetros', body: `
    <p class="muted">Rellena solo las que quieras. Si ya hay medidas en esa fecha, se sustituyen.</p>
    <form id="mform" class="mform">
      <label class="fl mdate"><span>Fecha</span><input type="date" id="mdate" value="${iso(today())}" max="${iso(today())}"></label>
      <div class="mgrid">${METRICS.map(m => {
        const l = series(m.id).at(-1);
        return `<label class="fl"><span>${esc(m.name)} <small>(${m.unit})</small></span><input type="number" inputmode="decimal" data-m="${m.id}" min="${m.min}" max="${m.max}" step="${m.step}" placeholder="${l ? nf(l.v) : ''}" aria-describedby="h-${m.id}"><small class="muted" id="h-${m.id}">${esc(m.hint)}</small></label>`;
      }).join('')}</div>
      <div class="actions"><button class="btn primary">Guardar medidas</button><span class="muted small" role="status" id="mmsg">${esc(msg)}</span></div>
    </form>

    <h3>Tu evolución</h3>
      <dl class="pfsum">
        <div><dt>${ICON.cake}Edad</dt><dd>${yrs != null ? `${yrs}<small> años</small>` : '—'}</dd></div>
        <div><dt>${ICON.ruler}Altura</dt><dd>${p.height ? `${nf(p.height, 0)}<small> cm</small>` : '—'}</dd></div>
        <div><dt>${ICON.scale}Peso</dt><dd>${kg ? `${nf(kg)}<small> kg</small>` : '—'}</dd></div>
        <div><dt>${ICON.target}${gl('imc', 'IMC')}</dt><dd>${imc ? `${nf(imc)} <small>${bmiLabel(imc)}</small>` : '—'}</dd></div>
      </dl>
    <p class="muted small pfnote">${imc ? 'El IMC es orientativo: no distingue músculo de grasa. Con mucha masa muscular puede salir alto sin que sobre grasa.' : 'Añade tu altura y tu peso para calcular el índice de masa corporal (IMC).'} Cada medida se guarda con su fecha para que veas cómo evoluciona.</p>
    ${withData.length ? `<div class="mcards">${METRICS.map(m => card(m)).join('')}${imcCard(p)}</div>
      ${detail(METRIC[sel])}
      <details class="tview alldates"><summary>Ver todas las medidas por fecha</summary>
        <div class="tscroll"><table><thead><tr><th>Fecha</th>${METRICS.map(m => `<th>${esc(m.name)}</th>`).join('')}</tr></thead>
        <tbody>${dates.map(d => `<tr><td>${esc(dshort(parseISO(d)))}</td>${METRICS.map(m => { const e = series(m.id).find(x => x.date === d); return `<td>${e ? `${nf(e.v)} ${m.unit}` : '—'}</td>`; }).join('')}</tr>`).join('')}</tbody></table></div>
      </details>`
      : '<p class="empty">Aún no has registrado ninguna medida. Empieza por tu peso: es la más fácil de seguir.</p>'}` })}
      ${fold('pf-copia', { icon: ICON.down, title: 'Copia de seguridad', sub: bk == null ? 'Aún no has hecho ninguna' : bk === 0 ? 'La última, hoy' : bk === 1 ? 'La última, ayer' : `La última, hace ${bk} días`, body: backupHTML() })}
    </div>

    <h2>Ajustes</h2>
    <div class="folds">
      ${fold('pf-hoy', { icon: ICON.sliders, title: 'Qué ves en Hoy', sub: nPin ? `${nPin} siempre a la vista` : 'Todo recogido', body: `<p class="muted">Lo que actives se queda siempre abierto en Hoy. Lo demás sale en una fila y se abre al tocarla.</p>
        ${HOME_CARDS.map(([id, name, desc]) => `<label class="pinrow"><span class="tx"><strong>${name}</strong><span>${desc}</span></span><input type="checkbox" role="switch" data-pin="${id}" ${pinned(id) ? 'checked' : ''}></label>`).join('')}` })}
      ${fold('pf-aspecto', { icon: ICON.moon, title: 'Apariencia', sub: THEMES.find(([v]) => v === themePref())?.[1] || '', cls: 'appearance', body: `
      <p class="muted">En automático, Kovat usa el modo claro u oscuro de tu móvil y cambia sola cuando él cambia.</p>
      <div class="seg" id="ptheme" role="group" aria-label="Apariencia">${THEMES.map(([v, n]) => `<button type="button" data-theme-pick="${v}" class="${themePref() === v ? 'on' : ''}" aria-pressed="${themePref() === v}">${n}</button>`).join('')}</div>
      <h3 class="figh">Figura de los ejercicios</h3>
      <p class="muted">La 3D enseña los músculos que trabajan y se puede girar con el dedo. Si tu móvil va lento o se calienta, usa la sencilla.</p>
      <div class="seg" role="group" aria-label="Figura de los ejercicios">${[['3d', '3D'], ['2d', 'Sencilla']].map(([v, n]) => `<button type="button" data-fig-pick="${v}" class="${(store.get().figure === '2d' ? '2d' : '3d') === v ? 'on' : ''}" aria-pressed="${(store.get().figure === '2d' ? '2d' : '3d') === v}">${n}</button>`).join('')}</div>
      <p class="muted small figcred">Figura 3D adaptada de <a href="https://github.com/Z-Anatomy/Models-of-human-anatomy" target="_blank" rel="noopener">Z-Anatomy</a> (<a href="https://creativecommons.org/licenses/by-sa/4.0/deed.es" target="_blank" rel="noopener">CC BY-SA 4.0</a>), basada en BodyParts3D, © The Database Center for Life Science (CC BY-SA 2.1 Japón). La versión adaptada se comparte con licencia CC BY-SA 4.0.</p>` })}
      ${Object.keys(savedSwaps()).length ? fold('pf-cambiados', { icon: ICON.swap, title: 'Ejercicios cambiados', sub: `${Object.keys(savedSwaps()).length} para siempre`, cls: 'swaps', body: `
      <p class="muted">Los que elegiste cambiar siempre. Se aplican en todas tus sesiones y en tu plan.</p>
      <ul class="swaplist">${Object.entries(savedSwaps()).filter(([a, b]) => EX[a] && EX[b]).map(([a, b]) => `<li><span><b>${esc(EX[b].name)}</b> en lugar de ${esc(EX[a].name)}</span><button class="btn small" type="button" data-unswap="${a}">Deshacer</button></li>`).join('')}</ul>` }) : ''}
      ${linkRow('glosario', { icon: ICON.list, title: 'Glosario', sub: 'Qué significan RPE, 1RM, descarga…' })}
    </div>
    <div class="appver" id="appver"><p class="muted small" role="status"></p><button class="btn small" type="button">Buscar versión nueva</button></div>
  </section>`;
  bind(app); version($('#appver', app));
  $$('[data-pin]', app).forEach(b => b.onchange = () => { setPinned(b.dataset.pin, b.checked); const n = HOME_CARDS.filter(([id]) => pinned(id)).length; $('#pf-hoy summary .tx span', app).textContent = n ? `${n} siempre a la vista` : 'Todo recogido'; });
  bindBackup(app, () => { const y = scrollY; draw(app); scrollTo(0, y); });
  $$('[data-unswap]', app).forEach(b => b.onclick = () => { removeSwap(b.dataset.unswap); const y = scrollY; draw(app); scrollTo(0, y); });
  $$('[data-fig-pick]', app).forEach(b => b.onclick = () => { store.set({ figure: b.dataset.figPick }); const y = scrollY; draw(app); scrollTo(0, y); });
  $$('[data-theme-pick]', app).forEach(b => b.onclick = () => { setTheme(b.dataset.themePick); const y = scrollY; draw(app); scrollTo(0, y); });
}

function card(m) {
  const s = series(m.id);
  if (!s.length) return `<button class="mcard off" data-sel="${m.id}" disabled><span>${esc(m.name)}</span><b>—</b><small>Sin datos</small></button>`;
  const l = s.at(-1), f = s[0], d = l.v - f.v;
  const tone = s.length > 1 && m.better && Math.abs(d) >= m.step ? (Math.sign(d) === m.better ? 'good' : 'bad') : '';
  return `<button class="mcard${m.id === sel ? ' on' : ''}" data-sel="${m.id}" aria-pressed="${m.id === sel}"><span>${esc(m.name)}</span><b>${nf(l.v)} <small>${m.unit}</small></b>
    <small class="${tone}">${s.length > 1 ? `${signed(d)} ${m.unit} desde el ${esc(dshort(parseISO(f.date)))}` : `${esc(dshort(parseISO(l.date)))} · 1 registro`}</small></button>`;
}

function imcCard(p) {
  const s = series('peso'), l = s.at(-1), v = l && bmi(l.v, p.height);
  return v ? `<div class="mcard static"><span>IMC</span><b>${nf(v)}</b><small>${bmiLabel(v)}</small></div>` : '';
}

function detail(m) {
  const s = series(m.id);
  if (!s.length) return '';
  const rows = [...s].reverse();
  return `<div class="mdetail">
    <h3>${esc(m.name)}</h3>
    ${s.length > 1 ? '<div id="mchart"></div>' : '<p class="muted">Con dos registros o más verás aquí la gráfica de evolución.</p>'}
    <div class="list mhist">${rows.map((e, i) => {
      const prev = rows[i + 1];
      return `<div class="row static"><strong>${nf(e.v)} ${m.unit}</strong><span>${esc(parseISO(e.date).toLocaleDateString('es-ES', { weekday: 'short', day: 'numeric', month: 'long', year: 'numeric' }))}${prev ? ` · ${signed(e.v - prev.v)} ${m.unit}` : ''}</span>
        <button class="link" data-del="${e.date}" aria-label="Borrar el registro del ${esc(dshort(parseISO(e.date)))}">Borrar</button></div>`;
    }).join('')}</div>
  </div>`;
}

function bind(app) {
  const st = store.get();
  let sex = st.profile?.sex || '';
  $$('[data-sex]', app).forEach(b => b.onclick = () => { sex = b.dataset.sex; $$('[data-sex]', app).forEach(x => x.classList.toggle('on', x === b)); });
  $('#pform', app).onsubmit = e => {
    e.preventDefault();
    const h = +$('#pheight', app).value;
    store.set({ profile: { name: $('#pname', app).value.trim(), birth: $('#pbirth', app).value, height: h >= 100 && h <= 250 ? h : '', sex } });
    pmsg = 'Datos guardados.'; draw(app);
  };
  $('#mform', app).onsubmit = e => {
    e.preventDefault();
    const date = $('#mdate', app).value || iso(today());
    const vals = Object.fromEntries($$('[data-m]', app).filter(i => i.value !== '').map(i => [i.dataset.m, String(i.value).replace(',', '.')]));
    const bad = $$('[data-m]', app).find(i => i.value !== '' && !i.checkValidity());
    if (bad) { bad.reportValidity(); return; }
    if (!Object.keys(vals).length) { $('#mmsg', app).textContent = 'Escribe al menos una medida.'; return; }
    const n = saveMeasures(date, vals);
    if (vals[sel] == null) sel = Object.keys(vals)[0];
    msg = `${n === 1 ? 'Medida guardada' : `${n} medidas guardadas`} con fecha ${dshort(parseISO(date))}.`;
    draw(app);
  };
  $$('[data-sel]', app).forEach(b => b.onclick = () => { sel = b.dataset.sel; draw(app); $('.mdetail', app)?.scrollIntoView({ block: 'nearest' }); });
  $$('[data-del]', app).forEach(b => b.onclick = () => {
    if (!confirm('¿Borrar este registro?')) return;
    deleteEntry(sel, b.dataset.del); msg = ''; draw(app);
  });
  const box = $('#mchart', app), m = METRIC[sel];
  if (box) lineChart(box, series(sel).map(e => ({ t: parseISO(e.date), y: e.v, tip: [dshort(parseISO(e.date)), `${nf(e.v)} ${m.unit}`] })), { fmt: v => nf(v), height: 220 });
}
