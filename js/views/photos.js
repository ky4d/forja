// Fotos de progreso (#fotos): añadir con fecha y postura, comparar dos fechas
// (lado a lado o deslizando) y galería con visor.
import { store } from '../logic/store.js';
import { POSES, POSE, photoList, addPhoto, deletePhoto, setPose, urlOf, releaseUrls, photosAvailable, prunePhotos } from '../logic/photos.js';
import { syncAchievements } from '../logic/achievements.js';
import { esc, $, $$, iso, parseISO, today } from '../util.js';

let pose = 'frente', cmpPose = null, beforeId = null, afterId = null, mode = 'lado', msg = '', busy = false, viewing = null, confirmDel = false, date = null;

const nf = n => n.toLocaleString('es-ES', { maximumFractionDigits: 1 });
const dlong = d => parseISO(d).toLocaleDateString('es-ES', { day: 'numeric', month: 'long', year: 'numeric' });
const dmed = d => parseISO(d).toLocaleDateString('es-ES', { day: 'numeric', month: 'short', year: 'numeric' });
const dshort = d => parseISO(d).toLocaleDateString('es-ES', { day: 'numeric', month: 'short', year: '2-digit' });

// Peso anotado más cercano a una fecha (hasta 7 días de diferencia)
function weightNear(d) {
  const t = parseISO(d);
  let best = null;
  for (const b of store.get().bodyWeight || []) {
    const diff = Math.abs(parseISO(b.date) - t) / 864e5;
    if (diff <= 7 && (!best || diff < best.diff)) best = { kg: b.kg, diff };
  }
  return best?.kg ?? null;
}
function between(a, b) {
  const days = Math.round((parseISO(b) - parseISO(a)) / 864e5);
  if (days < 14) return `${days} ${days === 1 ? 'día' : 'días'}`;
  if (days < 70) return `${Math.round(days / 7)} semanas`;
  const m = Math.round(days / 30.4);
  return `${m} ${m === 1 ? 'mes' : 'meses'}`;
}
const img = (id, alt, cls = '') => `<img data-photo="${id}" alt="${esc(alt)}" class="${cls}" decoding="async">`;

export function render(app) {
  let alive = true;
  date ??= iso(today());
  photosAvailable().then(ok => {
    if (!alive) return;
    if (!ok) { app.innerHTML = `<section class="wrap pad"><h1>Fotos de progreso</h1><div class="panel emptyp"><h3>Aquí no se pueden guardar fotos</h3><p>Este navegador no deja guardar imágenes en el dispositivo (pasa en algunas vistas incrustadas o en modo privado). Abre Forja desde su web o desde la app instalada en tu pantalla de inicio.</p></div></section>`; return; }
    prunePhotos().then(() => alive && draw(app));
  });
  app.innerHTML = '<p class="wrap pad">Cargando fotos…</p>';
  return () => { alive = false; releaseUrls(); viewing = null; confirmDel = false; msg = ''; busy = false; };
}

function draw(app) {
  const list = photoList(), st = store.get();
  // Comparación: postura con al menos dos fotos
  const byPose = Object.fromEntries(POSES.map(p => [p.id, list.filter(x => x.pose === p.id).reverse()])); // antiguas primero
  const cmpPoses = POSES.filter(p => byPose[p.id].length >= 2);
  if (!cmpPoses.some(p => p.id === cmpPose)) cmpPose = cmpPoses[0]?.id || null;
  const pl = cmpPose ? byPose[cmpPose] : [];
  if (!pl.some(p => p.id === beforeId)) beforeId = pl[0]?.id;
  if (!pl.some(p => p.id === afterId) || afterId === beforeId) afterId = pl.at(-1)?.id;
  const A = pl.find(p => p.id === beforeId), B = pl.find(p => p.id === afterId);
  const kA = A && weightNear(A.date), kB = B && weightNear(B.date);

  // Galería agrupada por fecha
  const groups = [];
  for (const p of list) { const g = groups.at(-1); if (g?.date === p.date) g.items.push(p); else groups.push({ date: p.date, items: [p] }); }
  const days = groups.length;

  const v = viewing && list.find(p => p.id === viewing);
  const vi = v ? list.indexOf(v) : -1;

  app.innerHTML = `<section class="wrap pad photopage">
    <header class="phead2"><h1>Fotos de progreso</h1></header>
    <p class="lead">El espejo engaña y la báscula no lo cuenta todo: una foto cada 2 a 4 semanas enseña los cambios que no ves día a día. <b>Las fotos se quedan solo en este móvil</b>; no se suben a ningún sitio. <a href="#perfil=medidas">Mis medidas</a></p>
    ${msg ? `<div class="toast" role="status"><span>${esc(msg)}</span></div>` : ''}

    <div class="panel phadd">
      <h3>Añadir una foto</h3>
      <div class="phrow">
        <label class="nf"><span>Fecha</span><input type="date" id="phdate" value="${esc(date)}" max="${iso(today())}"></label>
        <div class="nf"><span>Postura</span><div class="seg" role="group" aria-label="Postura">${POSES.map(p => `<button type="button" data-pose="${p.id}" class="${p.id === pose ? 'on' : ''}" aria-pressed="${p.id === pose}">${esc(p.name)}</button>`).join('')}</div></div>
      </div>
      <div class="actions"><label class="btn primary${busy ? ' disabled' : ''}" for="phfile">${busy ? 'Guardando…' : 'Hacer o elegir foto'}</label><input type="file" id="phfile" accept="image/*" hidden ${busy ? 'disabled' : ''}></div>
      <details class="phtips"><summary>Consejos para que se puedan comparar</summary>
        <ul><li>Misma hora (mejor por la mañana, antes de comer) y mismo sitio.</li><li>Misma luz, de frente a la ventana o con la misma lámpara.</li><li>Misma distancia y altura del móvil: apóyalo en algo o usa el temporizador.</li><li>Misma ropa ajustada y postura relajada, sin apretar.</li><li>Haz las tres posturas el mismo día.</li></ul>
      </details>
    </div>

    ${list.length >= 2 ? `<h2>Comparar</h2>
    ${cmpPose ? `<div class="phcmpbar">
      <div class="seg" role="group" aria-label="Postura a comparar">${cmpPoses.map(p => `<button data-cpose="${p.id}" class="${p.id === cmpPose ? 'on' : ''}" aria-pressed="${p.id === cmpPose}">${esc(p.name)}</button>`).join('')}</div>
      <div class="seg" role="group" aria-label="Modo">${[['lado', 'Lado a lado'], ['deslizar', 'Deslizar']].map(([k, n]) => `<button data-mode="${k}" class="${k === mode ? 'on' : ''}" aria-pressed="${k === mode}">${n}</button>`).join('')}</div>
    </div>
    <div class="phsel">
      <label class="nf"><span>Antes</span><select id="phA">${pl.map(p => `<option value="${p.id}" ${p.id === beforeId ? 'selected' : ''}>${esc(dmed(p.date))}</option>`).join('')}</select></label>
      <label class="nf"><span>Después</span><select id="phB">${pl.map(p => `<option value="${p.id}" ${p.id === afterId ? 'selected' : ''}>${esc(dmed(p.date))}</option>`).join('')}</select></label>
    </div>
    <p class="phdiff">${esc(A.date <= B.date ? between(A.date, B.date) : between(B.date, A.date))} entre una y otra${kA && kB ? ` · <b>${kB - kA > 0 ? '+' : kB - kA < 0 ? '−' : ''}${nf(Math.abs(kB - kA))} kg</b> (${nf(kA)} → ${nf(kB)} kg)` : ''}</p>
    ${mode === 'lado' ? `<div class="phside">
      <figure>${img(A.id, `Antes, ${dlong(A.date)}`)}<figcaption>${esc(dshort(A.date))}${kA ? ` · ${nf(kA)} kg` : ''}</figcaption></figure>
      <figure>${img(B.id, `Después, ${dlong(B.date)}`)}<figcaption>${esc(dshort(B.date))}${kB ? ` · ${nf(kB)} kg` : ''}</figcaption></figure>
    </div>` : `<div class="phslide" style="--x:50%;aspect-ratio:${B.w} / ${B.h}">
      ${img(B.id, `Después, ${dlong(B.date)}`, 'after')}${img(A.id, `Antes, ${dlong(A.date)}`, 'before')}
      <span class="phlab l">${esc(dshort(A.date))}</span><span class="phlab r">${esc(dshort(B.date))}</span>
      <i class="phhandle" aria-hidden="true"></i>
      <input type="range" id="phx" min="0" max="100" value="50" aria-label="Deslizar entre antes y después">
    </div>`}`
    : `<p class="muted">Para comparar necesitas dos fotos de la misma postura en fechas distintas.</p>`}` : ''}

    <h2>Galería</h2>
    ${list.length ? `<p class="muted small">${list.length} ${list.length === 1 ? 'foto' : 'fotos'} en ${days} ${days === 1 ? 'día' : 'días'}.</p>
      ${groups.map(g => `<h3 class="phday">${esc(dlong(g.date))}${weightNear(g.date) ? ` <small>${nf(weightNear(g.date))} kg</small>` : ''}</h3>
      <div class="phgrid">${g.items.map(p => `<button class="phthumb" data-view="${p.id}" aria-label="Ver foto ${esc(POSE[p.pose]?.name || '')} del ${esc(dlong(p.date))}">${img(p.id, '')}<span>${esc(POSE[p.pose]?.name || '')}</span></button>`).join('')}</div>`).join('')}`
      : '<p class="empty">Aún no tienes fotos. Haz la primera hoy: dentro de unas semanas te alegrarás de tenerla.</p>'}
  </section>
  ${v ? `<div class="phviewer" role="dialog" aria-modal="true" aria-label="Foto del ${esc(dlong(v.date))}">
    <div class="phvtop"><span><b>${esc(dlong(v.date))}</b> · ${esc(POSE[v.pose]?.name || '')}</span><button class="btn small light" id="phclose">Cerrar</button></div>
    <div class="phvimg">${vi > 0 ? '<button class="phnav prev" id="phprev" aria-label="Foto anterior">‹</button>' : ''}${img(v.id, `Foto del ${dlong(v.date)}`)}${vi < list.length - 1 ? '<button class="phnav next" id="phnext" aria-label="Foto siguiente">›</button>' : ''}</div>
    <div class="phvbar">
      <div class="seg" role="group" aria-label="Cambiar postura">${POSES.map(p => `<button data-vpose="${p.id}" class="${p.id === v.pose ? 'on' : ''}" aria-pressed="${p.id === v.pose}">${esc(p.name)}</button>`).join('')}</div>
      ${confirmDel ? `<span class="phconfirm">¿Borrar esta foto? <button class="btn small" id="phdelyes">Borrar</button><button class="btn small light" id="phdelno">No</button></span>` : '<button class="btn small" id="phdel">Borrar</button>'}
    </div>
  </div>` : ''}`;

  // Cargar imágenes
  $$('img[data-photo]', app).forEach(async el => { const u = await urlOf(el.dataset.photo); if (u) el.src = u; else el.classList.add('missing'); });

  $('#phdate', app).onchange = e => { date = e.target.value || iso(today()); };
  $$('[data-pose]', app).forEach(b => b.onclick = () => { pose = b.dataset.pose; draw(app); });
  $('#phfile', app).onchange = async e => {
    const f = e.target.files?.[0]; if (!f) return;
    busy = true; msg = ''; draw(app);
    try {
      const m = await addPhoto(f, date, pose);
      msg = `Foto guardada (${POSE[pose].name.toLowerCase()}, ${dlong(m.date)}).`;
      const next = POSES[(POSES.findIndex(p => p.id === pose) + 1) % POSES.length];
      if (next.id !== 'frente') { pose = next.id; msg += ` ¿Hacemos ahora la ${next.name.toLowerCase()}?`; }
      syncAchievements();
    } catch (err) {
      msg = err?.name === 'QuotaExceededError' ? 'No queda espacio para guardar más fotos en este dispositivo.' : (err?.message?.startsWith('No se') ? err.message : 'No se ha podido guardar la foto.');
    }
    busy = false; draw(app);
  };
  $$('[data-cpose]', app).forEach(b => b.onclick = () => { cmpPose = b.dataset.cpose; beforeId = afterId = null; draw(app); });
  $$('[data-mode]', app).forEach(b => b.onclick = () => { mode = b.dataset.mode; draw(app); });
  $('#phA', app)?.addEventListener('change', e => { beforeId = e.target.value; if (beforeId === afterId) afterId = null; draw(app); });
  $('#phB', app)?.addEventListener('change', e => { afterId = e.target.value; if (afterId === beforeId) beforeId = null; draw(app); });
  $('#phx', app)?.addEventListener('input', e => e.target.parentElement.style.setProperty('--x', e.target.value + '%'));
  $$('[data-view]', app).forEach(b => b.onclick = () => { viewing = b.dataset.view; confirmDel = false; draw(app); $('#phclose', app)?.focus(); });

  if (!v) return;
  const close = () => { const id = viewing; viewing = null; confirmDel = false; draw(app); $(`[data-view="${id}"]`, app)?.focus(); };
  $('#phclose', app).onclick = close;
  $('.phviewer', app).onkeydown = e => { if (e.key === 'Escape') close(); if (e.key === 'ArrowLeft') $('#phprev', app)?.click(); if (e.key === 'ArrowRight') $('#phnext', app)?.click(); };
  $('#phprev', app)?.addEventListener('click', () => { viewing = list[vi - 1].id; confirmDel = false; draw(app); $('#phclose', app).focus(); });
  $('#phnext', app)?.addEventListener('click', () => { viewing = list[vi + 1].id; confirmDel = false; draw(app); $('#phclose', app).focus(); });
  $$('[data-vpose]', app).forEach(b => b.onclick = () => { setPose(v.id, b.dataset.vpose); draw(app); });
  $('#phdel', app)?.addEventListener('click', () => { confirmDel = true; draw(app); $('#phdelno', app).focus(); });
  $('#phdelno', app)?.addEventListener('click', () => { confirmDel = false; draw(app); });
  $('#phdelyes', app)?.addEventListener('click', async () => {
    await deletePhoto(v.id).catch(() => {});
    viewing = null; confirmDel = false; msg = 'Foto borrada.'; draw(app);
  });
}
