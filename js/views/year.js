// Tu año en Forja (#ano; #ano=2025): pantallas que se pasan una a una, tocando o
// deslizando. Al final, una imagen para compartir.
import { EX } from '../data/exercises.js';
import { yearStats, defaultYear, years, compareKg } from '../logic/year.js';
import { AnimationView } from '../anim/view.js';
import { openCard } from './card.js';
import { ICON } from './icons.js';
import { store } from '../logic/store.js';
import { esc, $, $$, fmtMin, parseISO } from '../util.js';

const MON = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
const WD = ['lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábados', 'domingos'].map((d, i) => i < 5 ? 'los ' + d : 'los ' + d);
// Horas si es más de una hora: «17.949 min» no dice nada
const dur = s => s >= 5400 ? `${n0(s / 3600)} h` : fmtMin(s);
const n0 = n => Math.round(n).toLocaleString('es-ES'), n1 = n => (Math.round(n * 10) / 10).toLocaleString('es-ES');
const pl = (n, a, b) => n === 1 ? a : b;
const PAL = { fig: '#ffffff', far: 'rgba(255,255,255,.4)', hl: '#ffd2a8', hlFar: 'rgba(255,210,168,.5)', plate: '#ffffff', hub: '#16181d', floor: 'rgba(255,255,255,.3)', prop: 'rgba(255,255,255,.3)', mat: 'rgba(255,255,255,.14)', shadow: 'rgba(0,0,0,.2)' };

function slides(s) {
  const out = [], add = (cls, top, big, txt, extra = '') => out.push({ cls, html: `<p class="ytop">${top}</p>${big ? `<p class="ybig">${big}</p>` : ''}<div class="ytxt">${txt}</div>${extra}` });
  add('a', `Forja · ${s.y}`, s.open ? 'Tu año,<br>hasta hoy' : 'Tu año<br>en Forja', `<p>${s.sessions === 1 ? 'Un entreno' : `${n0(s.sessions)} entrenos`}, de principio a fin. Toca para pasar.</p>`);
  const mx = Math.max(...s.months);
  add('b', 'Has entrenado', `<b>${n0(s.days)}</b> ${pl(s.days, 'día', 'días')}`, `<p>Tu mejor mes fue <strong>${MON[s.topMonth]}</strong>, con ${s.topMonthDays} ${pl(s.topMonthDays, 'día', 'días')}. Lo tuyo son <strong>${WD[s.weekday]}</strong>.</p>`,
    `<div class="ybars" role="img" aria-label="${esc(s.months.map((v, i) => `${MON[i]}: ${v}`).join(', '))}">${s.months.map((v, i) => `<span><em>${v || ''}</em><i class="${i === s.topMonth ? 'top' : ''}" style="height:${mx ? Math.max(v ? 5 : 2, v / mx * 100) : 2}%"></i><small>${MON[i][0].toUpperCase()}</small></span>`).join('')}</div>`);
  add('c', 'Tiempo en movimiento', s.secs >= 5400 ? `<b>${n0(s.secs / 3600)}</b> horas` : `<b>${Math.max(1, Math.round(s.secs / 60))}</b> min`, `<p>En total, <strong>${n0(s.sets)} ${pl(s.sets, 'serie', 'series')}</strong>${s.reps ? ` y ${n0(s.reps)} repeticiones` : ''}.${s.km ? ` Y <strong>${n1(s.km)} km</strong> de cardio.` : ''}</p>`);
  if (s.volume >= 100) add('d', 'Has levantado', s.volume >= 10000 ? `<b>${n1(s.volume / 1000)}</b> toneladas` : `<b>${n0(s.volume)}</b> kg`, `<p>${compareKg(s.volume)}</p>`);
  if (s.fav) add('e', 'Tu ejercicio favorito', `<span class="yname">${esc(EX[s.fav.id].name)}</span>`, `<p>Lo hiciste <strong>${s.fav.days} ${pl(s.fav.days, 'día', 'días')}</strong>: ${n0(s.fav.sets)} ${pl(s.fav.sets, 'serie', 'series')}${s.fav.reps ? ` y ${n0(s.fav.reps)} repeticiones` : s.fav.secs ? ` y ${dur(s.fav.secs)}` : ''}.</p>`, `<canvas class="yfig" data-ex="${s.fav.id}" aria-hidden="true"></canvas>`);
  if (s.records || s.gain) add('f', 'Tus marcas', s.records ? `<b>${n0(s.records)}</b> ${pl(s.records, 'récord', 'récords')}` : `<b>+${n0(s.gain.pct * 100)}</b> %`,
    `${s.records ? `<p>Batidos en ${s.recordEx} ${pl(s.recordEx, 'ejercicio', 'ejercicios')}.</p>` : ''}${s.gain ? `<p>Donde más has mejorado: <strong>${esc(EX[s.gain.id].name)}</strong>, de ${n1(s.gain.from)} a ${n1(s.gain.to)} ${s.gain.metric.unit}${s.records ? ` (+${n0(s.gain.pct * 100)} %)` : ''}.</p>` : ''}`);
  if (s.streak > 1) add('a', 'Tu mejor racha', `<b>${s.streak}</b> semanas seguidas`, '<p>Sin fallar ni una. La constancia es lo que más cuenta.</p>');
  if (s.muscles.length > 2) { const m = s.muscles.slice(0, 5), t = m[0].n; add('b', 'Lo que más has trabajado', `<span class="yname">${esc(m[0].name)}</span>`, '', `<ul class="ymus">${m.map(x => `<li><span>${esc(x.name)}</span><i><b style="width:${x.n / t * 100}%"></b></i><em>${n0(x.n)}</em></li>`).join('')}</ul>`); }
  if (s.ach.length) add('c', 'Logros', `<b>${s.ach.length}</b> ${pl(s.ach.length, 'logro', 'logros')}`, `<p>Entre ellos: ${esc(s.ach.slice(-3).reverse().map(x => x.a.name).join(', '))}.</p>`);
  out.push({ cls: 'z', html: `<p class="ytop">Resumen de ${s.y}</p><div class="ysum"><div><b>${n0(s.days)}</b><span>${pl(s.days, 'día', 'días')}</span></div><div><b>${s.volume >= 1000 ? n1(s.volume / 1000) + ' t' : n0(s.volume) + ' kg'}</b><span>levantados</span></div><div><b>${n0(s.records)}</b><span>${pl(s.records, 'récord', 'récords')}</span></div><div><b>${s.streak}</b><span>${pl(s.streak, 'semana', 'semanas')} de racha</span></div></div>
    <div class="ytxt"><p>${s.open ? 'El año aún no ha terminado: esto se actualiza con cada entreno.' : `Y ahora, a por ${s.y + 1}.`}</p></div><div class="yact"><button class="btn light" type="button" id="yshare">${ICON.share}Crear imagen</button><button class="btn ghostw" type="button" id="yagain">Volver a verlo</button></div>` });
  return out;
}

export function render(app, arg) {
  const hist = store.get().history, y = /^\d{4}$/.test(arg || '') ? +arg : defaultYear(), s = yearStats(y), ys = years(hist);
  if (!s.sessions) {
    app.innerHTML = `<section class="wrap pad"><header class="phead2"><span class="ctype">Resumen anual</span><h1>Tu año en Forja</h1></header><p class="empty">Aún no hay entrenos en ${y}. Cuando termines el primero, aquí irá creciendo tu resumen.</p><a class="btn" href="#${ys.length ? 'ano=' + ys[0] : 'inicio'}">${ys.length ? 'Ver ' + ys[0] : 'Ir a Inicio'}</a></section>`;
    return;
  }
  const sl = slides(s); let i = 0, view = null;
  app.innerHTML = `<section class="year" aria-roledescription="carrusel" aria-label="Tu año en Forja ${y}"><div class="yprog" aria-hidden="true">${sl.map(() => '<i></i>').join('')}</div>
    <header class="yhead">${ys.length > 1 ? `<select id="yyear" aria-label="Año">${ys.map(v => `<option ${v === y ? 'selected' : ''}>${v}</option>`).join('')}</select>` : `<strong>${y}</strong>`}<button class="pround" type="button" id="yclose" aria-label="Cerrar">${ICON.x}</button></header>
    <div class="yslide" id="yslide" aria-live="polite"></div>
    <div class="ynav"><button class="pround" type="button" id="yprev" aria-label="Anterior">${ICON.prev}</button><span id="ycount"></span><button class="pround" type="button" id="ynext" aria-label="Siguiente">${ICON.next}</button></div></section>`;
  document.documentElement.classList.add('inlive');
  const box = $('.year', app);
  const go = k => {
    i = Math.max(0, Math.min(sl.length - 1, k));
    view?.destroy(); view = null;
    box.className = 'year y-' + sl[i].cls;
    $('#yslide', app).innerHTML = `<div class="yin">${sl[i].html}</div>`;
    $$('.yprog i', app).forEach((e, j) => e.classList.toggle('on', j <= i));
    $('#ycount', app).textContent = `${i + 1} de ${sl.length}`;
    $('#yprev', app).disabled = i === 0; $('#ynext', app).disabled = i === sl.length - 1;
    const c = $('canvas', box); if (c) view = new AnimationView(c, EX[c.dataset.ex], { palette: PAL, live: true, tone: 'blanco' });
    $('#yshare', app)?.addEventListener('click', () => openCard(cardOf(s)));
    $('#yagain', app)?.addEventListener('click', () => go(0));
  };
  $('#yprev', app).onclick = () => go(i - 1); $('#ynext', app).onclick = () => go(i + 1);
  $('#yclose', app).onclick = () => { if (history.length > 1) history.back(); else location.hash = '#inicio'; };
  $('#yyear', app)?.addEventListener('change', e => { location.hash = '#ano=' + e.target.value; });
  let x0 = null;
  const sld = $('#yslide', app);
  sld.onpointerdown = e => { x0 = e.clientX; };
  sld.onpointercancel = () => { x0 = null; };
  sld.onpointerup = e => { if (x0 == null || e.target.closest('button,a')) return; const d = e.clientX - x0; x0 = null; const r = sld.getBoundingClientRect(); go(Math.abs(d) > 40 ? i - Math.sign(d) : i + ((e.clientX - r.left) < r.width * .3 ? -1 : 1)); };
  const key = e => { if ($('#dlg').open) return; if (e.key === 'ArrowRight') go(i + 1); if (e.key === 'ArrowLeft') go(i - 1); if (e.key === 'Escape') $('#yclose', app).click(); };
  addEventListener('keydown', key);
  go(0);
  return () => { view?.destroy(); removeEventListener('keydown', key); document.documentElement.classList.remove('inlive'); };
}

const cardOf = s => ({ title: `Mi año ${s.y}`, sub: s.open ? 'Resumen hasta hoy' : 'Resumen del año', ex: s.fav?.id,
  kpis: [[n0(s.days), pl(s.days, 'día entrenado', 'días entrenados')], [s.volume >= 1000 ? `${n1(s.volume / 1000)} t` : `${n0(s.volume)} kg`, 'levantados'], [n0(s.records), pl(s.records, 'récord', 'récords')]],
  hero: s.streak > 1 ? { label: 'Mejor racha', val: `${s.streak} semanas seguidas entrenando` } : null,
  rows: [{ name: 'Entrenos', val: n0(s.sessions) }, { name: 'Tiempo', val: dur(s.secs) }, ...(s.km ? [{ name: 'Cardio', val: `${n1(s.km)} km` }] : []),
    ...(s.fav ? [{ name: 'Ejercicio favorito', val: EX[s.fav.id].name }] : []), { name: 'Mejor mes', val: MON[s.topMonth].replace(/^./, c => c.toUpperCase()) }, ...(s.gain ? [{ name: EX[s.gain.id].name, val: `+${n0(s.gain.pct * 100)} %`, pr: true }] : [])] });
