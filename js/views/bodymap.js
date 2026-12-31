// Mapa del cuerpo: silueta de frente y de espaldas coloreada por las series que
// recibe cada músculo (o por los días que lleva descansando). Una sola gama de
// rojo, de claro (poco) a oscuro (mucho), con la misma escala que «Constancia».
import { MUSCLES } from '../data/catalog.js';
import { muscleLoad, lastTrained } from '../logic/stats.js';
import { AnimationView } from '../anim/view.js';
import { CUERPO, tinte, quiere3D } from '../tresd/mapa.js';
import { falla3D, escena3D } from '../tresd/figura.js';
import { MUSC } from '../tresd/nombres.js';
import { esc, $, $$, parseISO, today } from '../util.js';

const nf = n => (Math.round(n * 10) / 10).toLocaleString('es-ES');

// Formas de cada músculo (viewBox 120 × 260 por figura)
const E = (cx, cy, rx, ry) => `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}"/>`;
const pair = (f, ...a) => f(60 - a[0], ...a.slice(1)) + f(60 + a[0], ...a.slice(1));
const PE = (dx, cy, rx, ry) => E(dx, cy, rx, ry);
const FRONT = {
  hombros: pair(PE, 26, 62, 10, 9),
  pecho: '<path d="M59 54 L41 57 Q35 70 42 81 L59 83 Z"/><path d="M61 54 L79 57 Q85 70 78 81 L61 83 Z"/>',
  biceps: pair(PE, 32, 92, 6.5, 15),
  core: '<rect x="48" y="87" width="24" height="46" rx="8"/>',
  piernas: pair(PE, 11, 180, 10.5, 30),
};
const BACK = {
  hombros: pair(PE, 26, 62, 10, 9),
  espalda: '<path d="M60 50 L40 58 Q35 86 48 108 L60 111 L72 108 Q85 86 80 58 Z"/>',
  triceps: pair(PE, 32, 92, 6.5, 15),
  lumbares: '<rect x="50" y="113" width="20" height="20" rx="6"/>',
  gluteos: pair(PE, 10, 147, 10.5, 12),
  isquios: pair(PE, 11, 187, 9.5, 24),
  gemelos: pair(PE, 11, 232, 7, 15),
};
export const BASE = `<g class="bmbase"><circle cx="60" cy="22" r="14"/><rect x="54" y="34" width="12" height="14" rx="4"/>
  <rect x="36" y="48" width="48" height="92" rx="16"/><rect x="18" y="54" width="16" height="96" rx="8"/><rect x="86" y="54" width="16" height="96" rx="8"/>
  <rect x="38" y="132" width="21" height="124" rx="9"/><rect x="61" y="132" width="21" height="124" rx="9"/></g>`;

export const MODES = {
  semana: { name: 'Esta semana' },
  media: { name: '4 semanas' },
  recup: { name: 'Recuperación' },
};
const SERIES_BINS = [[0, 'Ninguna'], [1, '1–4'], [5, '5–9'], [10, '10–19'], [20, '20 o más']];
const binSeries = v => v >= 20 ? 4 : v >= 10 ? 3 : v >= 5 ? 2 : v > 0 ? 1 : 0;
const RECUP_BINS = ['Más de 7 días o nunca', '5–7 días', '3–4 días', 'Hace 2 días', 'Hoy o ayer'];
const binRecup = d => d == null || d > 7 ? 0 : d >= 5 ? 1 : d >= 3 ? 2 : d === 2 ? 3 : 4;

// Datos por músculo según el modo: { m: { lvl, text } }
export function bodyData(hist, mode) {
  const out = {};
  if (mode === 'recup') {
    const last = lastTrained(hist), t = today();
    for (const m of Object.keys(MUSCLES)) {
      if (m === 'cardio') continue;
      const d = last[m] ? Math.round((t - parseISO(last[m])) / 864e5) : null;
      out[m] = { lvl: binRecup(d), days: d,
        text: d == null ? 'sin entrenar todavía' : d === 0 ? 'entrenado hoy' : d === 1 ? 'entrenado ayer' : `hace ${d} días`,
        state: d == null || d >= 3 ? 'listo' : d === 2 ? 'casi listo' : 'recuperando' };
    }
  } else {
    const load = Object.fromEntries(muscleLoad(hist, mode === 'media' ? 28 : 7));
    for (const m of Object.keys(MUSCLES)) {
      if (m === 'cardio') continue;
      const v = (load[m] || 0) / (mode === 'media' ? 4 : 1);
      out[m] = { lvl: binSeries(v), v, text: `${nf(v)} series${mode === 'media' ? ' a la semana' : ' en 7 días'}`,
        state: v >= 20 ? 'por encima de lo habitual (10–20)' : v >= 10 ? 'en el rango recomendado (10–20)' : v > 0 ? 'por debajo de 10' : 'sin trabajar' };
    }
  }
  return out;
}

function figure(shapes, data, title) {
  return `<figure class="bmfig"><svg viewBox="0 0 120 260" role="group" aria-label="${title}">${BASE}
    ${Object.entries(shapes).map(([m, s]) => `<g class="bm h${data[m].lvl}" data-m="${m}" data-s="${esc(data[m].state)}" tabindex="0" role="img" aria-label="${esc(MUSCLES[m])}: ${esc(data[m].text)}">${s}</g>`).join('')}
  </svg><figcaption>${title}</figcaption></figure>`;
}

let ultimos = null; // lo que enseña el mapa ahora
const planas = data => figure(FRONT, data, 'Delante') + figure(BACK, data, 'Detrás');
export function bodyMapHTML(hist, mode) {
  const data = ultimos = bodyData(hist, mode);
  const legend = mode === 'recup'
    ? RECUP_BINS.map((l, i) => `<span><i class="h${i}"></i>${l}</span>`).join('')
    : SERIES_BINS.map(([, l], i) => `<span><i class="h${i}"></i>${l}</span>`).join('');
  const rows = Object.entries(data).sort((a, b) => mode === 'recup' ? (a[1].days ?? 999) - (b[1].days ?? 999) : b[1].v - a[1].v);
  let hint;
  if (mode === 'recup') {
    const tired = rows.filter(([, d]) => d.lvl === 4).map(([m]) => MUSCLES[m]), almost = rows.filter(([, d]) => d.lvl === 3).map(([m]) => MUSCLES[m]);
    hint = tired.length || almost.length
      ? `${tired.length ? `Aún recuperando: ${tired.join(', ')}. ` : ''}${almost.length ? `Casi listos: ${almost.join(', ')}. ` : ''}Un músculo suele necesitar 48–72 h.`
      : 'Todos tus músculos han tenido al menos 48 h de descanso.';
  } else {
    const low = rows.filter(([, d]) => d.v < 10).map(([m]) => MUSCLES[m]);
    hint = low.length === rows.length ? 'Lo habitual para ganar músculo son 10–20 series por músculo a la semana.'
      : low.length ? `Por debajo de 10 series a la semana: ${low.join(', ')}.` : 'Todos los músculos en 10 series o más a la semana.';
  }
  return `<div class="bodymap" data-mode="${mode}">
    ${quiere3D() && !falla3D() ? '<div class="bm3 fo-fig"><canvas id="bmcv" role="img" aria-label="Tu cuerpo, con cada músculo coloreado. Los mismos datos están en la tabla."></canvas></div>' : `<div class="bmfigs">${planas(data)}</div>`}
    <p class="bminfo" id="bminfo" aria-live="polite">${esc(hint)}</p>
    <div class="hleg bmleg"><span class="t">${mode === 'recup' ? 'Último entreno:' : 'Series por semana:'}</span>${legend}</div>
    <details class="tview"><summary>Ver como tabla</summary><div class="scroll"><table>
      <thead><tr><th>Músculo</th><th>${mode === 'recup' ? 'Último entreno' : 'Series'}</th><th>Estado</th></tr></thead>
      <tbody>${rows.map(([m, d]) => `<tr><td>${esc(MUSCLES[m])}</td><td>${esc(d.text)}</td><td>${esc(d.state)}</td></tr>`).join('')}</tbody></table></div></details>
  </div>`;
}

// Al cambiar de semana a recuperación, la figura sigue girada como estaba
let giro = null;
export const guardaGiro = () => { if ($('.bm3 .fig3d')) giro = escena3D()?.angulo() ?? null; };

// Tocar o pasar por encima de un músculo muestra su detalle
export function bindBodyMap(root) {
  const box = $('.bodymap', root); if (!box) return;
  const cv = $('#bmcv', box);
  if (cv) { // la figura se carga al abrir el apartado, no antes
    const data = ultimos, f = box.closest('details'), abre = () => {
      if (f && !f.open || cv.__av || !cv.isConnected) return;
      const v = new AnimationView(cv, CUERPO, { autoplay: false, live: true, touch: true, mas: { tinta: tinte(Object.fromEntries(Object.entries(data).map(([m, d]) => [m, d.lvl]))), giro, papel: g => MUSC[g].de ? data[MUSC[g].de].text : 'No se cuenta aparte',
        sin3d() { this.destroy(); const d = Object.assign(document.createElement('div'), { className: 'bmfigs', innerHTML: planas(data) }); cv.parentElement.replaceWith(d); bindBodyMap(root); } } });
    };
    abre(); f?.addEventListener('toggle', abre); return;
  }
  const info = $('#bminfo', box), def = info.textContent;
  const show = g => {
    $$('.bm.sel', box).forEach(x => x.classList.toggle('sel', x.dataset.m === g?.dataset.m));
    if (!g) { info.textContent = def; return; }
    $$(`.bm[data-m="${g.dataset.m}"]`, box).forEach(x => x.classList.add('sel'));
    info.innerHTML = `<b>${esc(MUSCLES[g.dataset.m])}</b>: ${esc(g.getAttribute('aria-label').split(': ')[1])} · ${esc(g.dataset.s)}`;
  };
  $$('.bm', box).forEach(g => {
    g.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') show(g); });
    g.addEventListener('focus', () => show(g));
    g.addEventListener('click', () => show(g));
  });
  box.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse') show(null); });
}
